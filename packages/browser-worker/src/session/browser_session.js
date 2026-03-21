import { promises as fs } from "node:fs";
import { chromium } from "playwright";
import { nowIso } from "@browser-brain/shared";
import { resolveProfilePaths } from "./profile_store";
async function pathExists(targetPath) {
    try {
        await fs.access(targetPath);
        return true;
    }
    catch {
        return false;
    }
}
async function readJsonFile(targetPath) {
    try {
        const content = await fs.readFile(targetPath, "utf8");
        return JSON.parse(content);
    }
    catch {
        return null;
    }
}
async function restoreCookiesIfPresent(context, cookieStatePath) {
    const cookies = await readJsonFile(cookieStatePath);
    if (!cookies?.length) {
        return;
    }
    await context.addCookies(cookies).catch(() => undefined);
}
async function detectLoginState(page, context, sessionConfig) {
    const cookies = await context.cookies();
    const check = sessionConfig?.loginCheck;
    const evidence = [];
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
        }
        else {
            evidence.push(`Matched cookies: ${check.cookieNames.join(", ")}`);
        }
    }
    if (check.urlIncludes?.length) {
        const currentUrl = page.url();
        const matchedUrl = check.urlIncludes.some((fragment) => currentUrl.includes(fragment));
        if (!matchedUrl) {
            passed = false;
            evidence.push(`URL ${currentUrl} did not match configured login fragments.`);
        }
        else {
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
        }
        else {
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
async function buildSessionInfo(context, page, profilePaths, persistent, sessionConfig) {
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
async function persistSessionState(context, page, profilePaths, persistent, sessionConfig) {
    await fs.mkdir(profilePaths.profileDir, { recursive: true });
    await context.storageState({ path: profilePaths.storageStatePath });
    const cookies = await context.cookies();
    await fs.writeFile(profilePaths.cookieStatePath, JSON.stringify(cookies, null, 2), "utf8");
    return buildSessionInfo(context, page, profilePaths, persistent, sessionConfig);
}
export async function launchBrowserSession(options) {
    const sessionConfig = options.sessionConfig;
    const persistent = sessionConfig?.persistProfile ?? options.persistProfile;
    const reuseCookies = sessionConfig?.reuseCookies ?? options.reuseCookies;
    const profilePaths = resolveProfilePaths(options.profilesDir, sessionConfig?.profileId ?? options.defaultProfileId, sessionConfig?.accountId ?? options.defaultAccountId, sessionConfig?.storageStatePath ?? options.storageStatePath);
    await fs.mkdir(profilePaths.profileDir, { recursive: true });
    let browser = null;
    let context;
    if (persistent) {
        context = await chromium.launchPersistentContext(profilePaths.profileDir, {
            headless: options.headless,
            executablePath: options.executablePath,
            channel: options.channel,
            slowMo: options.slowMoMs,
        });
    }
    else {
        browser = await chromium.launch({
            headless: options.headless,
            executablePath: options.executablePath,
            channel: options.channel,
            slowMo: options.slowMoMs,
        });
        context = await browser.newContext({
            storageState: reuseCookies && await pathExists(profilePaths.storageStatePath)
                ? profilePaths.storageStatePath
                : undefined,
        });
    }
    if (reuseCookies && (!persistent || await pathExists(profilePaths.cookieStatePath))) {
        await restoreCookiesIfPresent(context, profilePaths.cookieStatePath);
    }
    const page = context.pages()[0] ?? await context.newPage();
    page.setDefaultTimeout(options.timeoutMs);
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
            await persistSessionState(context, page, profilePaths, persistent, sessionConfig).catch(() => undefined);
            await context.close();
            if (browser) {
                await browser.close();
            }
        },
    };
}
//# sourceMappingURL=browser_session.js.map