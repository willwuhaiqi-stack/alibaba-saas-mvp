import type { Page } from "playwright";
import type { ZodTypeAny } from "zod";

import { BrowserWorkerError, type BrowserActionInstruction, type BrowserSessionConfig, type BrowserSessionInfo, type PageMeta } from "@browser-brain/shared";

import { collectStructuredPerception } from "../extraction/perception";
import { persistScreenshot } from "../screenshots/store";
import { launchBrowserSession, type BrowserSession } from "../session/browser_session";
import type { BrowserWorker } from "./browser_worker";

type StagehandCapablePage = Page & {
  act?: (instruction: string) => Promise<unknown>;
  extract?: <T>(instruction: string, schema: ZodTypeAny) => Promise<T>;
  observe?: (instruction: string) => Promise<unknown>;
};

export interface StagehandAdapterOptions {
  executablePath?: string;
  headless: boolean;
  slowMoMs: number;
  timeoutMs: number;
  stagehandEnabled: boolean;
  screenshotsDir: string;
  profilesDir: string;
  profileId: string;
  accountId?: string;
  persistProfile: boolean;
  reuseCookies: boolean;
  storageStatePath?: string;
  channel?: string;
  sessionConfig?: BrowserSessionConfig;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export class StagehandAdapter implements BrowserWorker {
  private session: BrowserSession | null = null;

  constructor(private readonly options: StagehandAdapterOptions) {}

  async initSession(): Promise<BrowserSessionInfo> {
    if (!this.session) {
      this.session = await launchBrowserSession({
        executablePath: this.options.executablePath,
        channel: this.options.channel,
        headless: this.options.headless,
        slowMoMs: this.options.slowMoMs,
        timeoutMs: this.options.timeoutMs,
        profilesDir: this.options.profilesDir,
        defaultProfileId: this.options.profileId,
        defaultAccountId: this.options.accountId,
        persistProfile: this.options.persistProfile,
        reuseCookies: this.options.reuseCookies,
        storageStatePath: this.options.storageStatePath,
        sessionConfig: this.options.sessionConfig,
      });
    }

    return this.session.getSessionInfo();
  }

  async openPage(url: string): Promise<PageMeta> {
    await this.initSession();
    const currentUrl = this.page.url();
    if (currentUrl === url) {
      await this.page.waitForTimeout(1500);
      return this.getPageMeta();
    }

    await this.page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: this.options.timeoutMs,
    });
    if (/\/prod\/product_manage|\/product\/manage_products|data\.alibaba\.com/i.test(url)) {
      await this.page.waitForTimeout(2000);
    }
    return this.getPageMeta();
  }

  async observe(_instruction: string) {
    await this.initSession();
    return collectStructuredPerception(this.page);
  }

  async extract<T>(instruction: string, schema: ZodTypeAny, mode: "table" | "form" | "generic" = "generic"): Promise<T> {
    await this.initSession();
    const capablePage = this.page as StagehandCapablePage;

    if (this.options.stagehandEnabled && capablePage.extract) {
      const extracted = await capablePage.extract<T>(instruction, schema);
      return schema.parse(extracted);
    }

    const perception = await collectStructuredPerception(this.page);
    if (mode === "table") {
      return schema.parse(perception.tableSummaries) as T;
    }
    if (mode === "form") {
      return schema.parse(perception.formSummaries) as T;
    }

    return schema.parse(perception) as T;
  }

  async act(instruction: string, action: BrowserActionInstruction): Promise<PageMeta> {
    await this.initSession();
    const capablePage = this.page as StagehandCapablePage;

    if (this.options.stagehandEnabled && capablePage.act) {
      await capablePage.act(instruction);
      await this.waitForActionOutcome(action);
      return this.getPageMeta();
    }

    if (action.selector) {
      if (action.action === "click" || action.action === "submit") {
        await this.page.locator(action.selector).first().click();
      } else if (action.action === "fill" && action.formValues) {
        for (const [field, value] of Object.entries(action.formValues)) {
          await this.page.locator(`${action.selector} [name="${field}"]`).first().fill(value);
        }
      }
      await this.waitForActionOutcome(action);
      return this.getPageMeta();
    }

    if (action.action === "click" && action.targetText) {
      await this.page.getByRole("button", { name: new RegExp(escapeRegExp(action.targetText), "i") }).first().click();
      await this.waitForActionOutcome(action);
      return this.getPageMeta();
    }

    if (action.action === "fill" && action.formValues) {
      for (const [field, value] of Object.entries(action.formValues)) {
        const byName = this.page.locator(`[name="${field}"]`).first();
        if (await byName.count()) {
          await byName.fill(value);
          continue;
        }

        await this.page.getByLabel(new RegExp(escapeRegExp(field), "i")).first().fill(value);
      }
      await this.waitForActionOutcome(action);
      return this.getPageMeta();
    }

    if (action.action === "submit") {
      if (action.targetText) {
        await this.page.getByRole("button", { name: new RegExp(escapeRegExp(action.targetText), "i") }).first().click();
      } else {
        await this.page.locator("button[type=submit], input[type=submit]").first().click();
      }
      await this.waitForActionOutcome(action);
      return this.getPageMeta();
    }

    throw new BrowserWorkerError(`Unsupported browser action: ${instruction}`, { action });
  }

  async screenshot(label: string): Promise<string> {
    await this.initSession();
    return persistScreenshot(this.page, this.options.screenshotsDir, label);
  }

  async getPageMeta(): Promise<PageMeta> {
    await this.initSession();
    return {
      url: this.page.url(),
      title: await this.page.title(),
      loadState: "domcontentloaded",
    };
  }

  async getSessionInfo(): Promise<BrowserSessionInfo> {
    await this.initSession();
    return this.session!.getSessionInfo();
  }

  async closeSession(): Promise<void> {
    if (this.session) {
      await this.session.close();
      this.session = null;
    }
  }

  private get page(): Page {
    if (!this.session) {
      throw new BrowserWorkerError("Browser session is not initialized.");
    }

    return this.session.page;
  }

  private async waitForActionOutcome(action: BrowserActionInstruction): Promise<void> {
    if (action.waitForUrlIncludes) {
      await this.page.waitForURL(new RegExp(escapeRegExp(action.waitForUrlIncludes), "i"));
    }

    if (action.waitForText) {
      await this.page.getByText(new RegExp(escapeRegExp(action.waitForText), "i")).first().waitFor();
      return;
    }

    await this.page.waitForTimeout(500);
  }
}
