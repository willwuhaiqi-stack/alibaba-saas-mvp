import { promises as fs } from "node:fs";

import { chromium, type Browser, type BrowserContext, type Cookie, type Page } from "playwright";

import { nowIso, type BrowserSessionConfig, type BrowserSessionInfo, type LoginState } from "@browser-brain/shared";

import { resolveProfilePaths, type BrowserProfilePaths } from "./profile_store";

export interface BrowserSession {
  context: BrowserContext;
  page: Page;
  getSessionInfo(): Promise<BrowserSessionInfo>;
  saveState(): Promise<BrowserSessionInfo>;
  close(): Promise<void>;
}

export interface BrowserSessionOptions {
  executablePath?: string;
  channel?: string;
  headless: boolean;
  slowMoMs: number;
  timeoutMs: number;
  profilesDir: string;
  defaultProfileId: string;
  defaultAccountId?: string;
  persistProfile: boolean;
  reuseCookies: boolean;
  storageStatePath?: string;
  sessionConfig?: BrowserSessionConfig;
}

async function pathExists(targetPath: string): Promise<boolean> {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function readJsonFile<T>(targetPath: string): Promise<T | null> {
  try {
    const content = await fs.readFile(targetPath, "utf8");
    return JSON.parse(content) as T;
  } catch {
    return null;
  }
}

async function restoreCookiesIfPresent(context: BrowserContext, cookieStatePath: string): Promise<void> {
  const cookies = await readJsonFile<Cookie[]>(cookieStatePath);
  if (!cookies?.length) {
    return;
  }

  await context.addCookies(cookies).catch(() => undefined);
}

async function detectLoginState(
  page: Page,
  context: BrowserContext,
  sessionConfig?: BrowserSessionConfig,
): Promise<LoginState> {
  const cookies = await context.cookies();
  const check = sessionConfig?.loginCheck;
  const evidence: string[] = [];

  if (!check || (!check.cookieNames?.length && !check.urlIncludes?.length && !check.textIncludes?.length)) {
    if (cookies.length === 0) {
      return {
        isLoggedIn: false,
        detectionMode: "unknown",
        checkedAt: nowIso(),
        evidence: ["No login check configured."],
      };
    }

    return {
      isLoggedIn: true,
      detectionMode: "cookie_heuristic",
      checkedAt: nowIso(),
      evidence: [`Cookie heuristic matched ${cookies.length} cookies.`],
    };
  }

  let passed = true;

  if (check.cookieNames?.length) {
    const cookieNames = new Set(cookies.map((cookie) => cookie.name));
    const missingCookies = check.cookieNames.filter((cookieName) => !cookieNames.has(cookieName));
    if (missingCookies.length > 0) {
      passed = false;
      evidence.push(`Missing cookies: ${missingCookies.join(", ")}`);
    } else {
      evidence.push(`Matched cookies: ${check.cookieNames.join(", ")}`);
    }
  }

  if (check.urlIncludes?.length) {
    const currentUrl = page.url();
    const matchedUrl = check.urlIncludes.some((fragment) => currentUrl.includes(fragment));
    if (!matchedUrl) {
      passed = false;
      evidence.push(`URL ${currentUrl} did not match configured login fragments.`);
    } else {
      evidence.push(`URL matched login fragments.`);
    }
  }

  if (check.textIncludes?.length) {
    const pageText = page.url() === "about:blank"
      ? ""
      : await page.locator("body").innerText().catch(() => "");
    const missingText = check.textIncludes.filter((fragment) => !pageText.includes(fragment));
    if (missingText.length > 0) {
      passed = false;
      evidence.push(`Missing login text: ${missingText.join(", ")}`);
    } else {
      evidence.push(`Matched login text fragments.`);
    }
  }

  return {
    isLoggedIn: passed,
    detectionMode: "configured_check",
    checkedAt: nowIso(),
    evidence,
  };
}

async function buildSessionInfo(
  context: BrowserContext,
  page: Page,
  profilePaths: BrowserProfilePaths,
  persistent: boolean,
  sessionConfig?: BrowserSessionConfig,
): Promise<BrowserSessionInfo> {
  const cookies = await context.cookies();
  return {
    profileId: profilePaths.profileId,
    accountId: profilePaths.accountId,
    persistent,
    profileDir: profilePaths.profileDir,
    storageStatePath: profilePaths.storageStatePath,
    cookieStatePath: profilePaths.cookieStatePath,
    cookies: cookies.map((cookie) => cookie.name),
    loginState: await detectLoginState(page, context, sessionConfig),
  };
}

async function persistSessionState(
  context: BrowserContext,
  page: Page,
  profilePaths: BrowserProfilePaths,
  persistent: boolean,
  sessionConfig?: BrowserSessionConfig,
): Promise<BrowserSessionInfo> {
  await fs.mkdir(profilePaths.profileDir, { recursive: true });
  await context.storageState({ path: profilePaths.storageStatePath });
  const cookies = await context.cookies();
  await fs.writeFile(profilePaths.cookieStatePath, JSON.stringify(cookies, null, 2), "utf8");
  return buildSessionInfo(context, page, profilePaths, persistent, sessionConfig);
}

export async function launchBrowserSession(options: BrowserSessionOptions): Promise<BrowserSession> {
  const sessionConfig = options.sessionConfig;
  const persistent = sessionConfig?.persistProfile ?? options.persistProfile;
  const reuseCookies = sessionConfig?.reuseCookies ?? options.reuseCookies;
  const cdpEndpointUrl = sessionConfig?.cdpEndpointUrl?.trim();
  const profilePaths = resolveProfilePaths(
    options.profilesDir,
    sessionConfig?.profileId ?? options.defaultProfileId,
    sessionConfig?.accountId ?? options.defaultAccountId,
    sessionConfig?.storageStatePath ?? options.storageStatePath,
  );

  await fs.mkdir(profilePaths.profileDir, { recursive: true });

  let browser: Browser | null = null;
  let context: BrowserContext;
  let attachedOverCdp = false;

  if (cdpEndpointUrl) {
    browser = await chromium.connectOverCDP(cdpEndpointUrl);
    attachedOverCdp = true;
    context = browser.contexts()[0] ?? await browser.newContext();
  } else if (persistent) {
    context = await chromium.launchPersistentContext(profilePaths.profileDir, {
      headless: options.headless,
      executablePath: options.executablePath,
      channel: options.channel,
      slowMo: options.slowMoMs,
    });
  } else {
    browser = await chromium.launch({
      headless: options.headless,
      executablePath: options.executablePath,
      channel: options.channel,
      slowMo: options.slowMoMs,
    });

    context = await browser.newContext({
      storageState:
        reuseCookies && await pathExists(profilePaths.storageStatePath)
          ? profilePaths.storageStatePath
          : undefined,
    });
  }

  if (reuseCookies && (!persistent || await pathExists(profilePaths.cookieStatePath))) {
    await restoreCookiesIfPresent(context, profilePaths.cookieStatePath);
  }

  const page =
    context.pages().find((candidate) =>
      (sessionConfig?.attachUrlIncludes ?? []).some((fragment) => candidate.url().includes(fragment)),
    ) ??
    context.pages()[0] ??
    await context.newPage();
  page.setDefaultTimeout(options.timeoutMs);
  page.setDefaultNavigationTimeout(options.timeoutMs);

  return {
    context,
    page,
    async getSessionInfo() {
      return buildSessionInfo(context, page, profilePaths, persistent, sessionConfig);
    },
    async saveState() {
      return persistSessionState(context, page, profilePaths, persistent, sessionConfig);
    },
    async close() {
      await persistSessionState(context, page, profilePaths, persistent || attachedOverCdp, sessionConfig).catch(() => undefined);
      if (!attachedOverCdp) {
        await context.close();
      }
      if (browser) {
        await browser.close();
      }
    },
  };
}
