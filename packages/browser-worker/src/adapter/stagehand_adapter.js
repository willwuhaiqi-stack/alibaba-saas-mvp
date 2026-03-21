import { BrowserWorkerError } from "@browser-brain/shared";
import { collectStructuredPerception } from "../extraction/perception";
import { persistScreenshot } from "../screenshots/store";
import { launchBrowserSession } from "../session/browser_session";
function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
export class StagehandAdapter {
    options;
    session = null;
    constructor(options) {
        this.options = options;
    }
    async initSession() {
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
    async openPage(url) {
        await this.initSession();
        await this.page.goto(url, { waitUntil: "domcontentloaded" });
        return this.getPageMeta();
    }
    async observe(_instruction) {
        await this.initSession();
        return collectStructuredPerception(this.page);
    }
    async extract(instruction, schema, mode = "generic") {
        await this.initSession();
        const capablePage = this.page;
        if (this.options.stagehandEnabled && capablePage.extract) {
            const extracted = await capablePage.extract(instruction, schema);
            return schema.parse(extracted);
        }
        const perception = await collectStructuredPerception(this.page);
        if (mode === "table") {
            return schema.parse(perception.tableSummaries);
        }
        if (mode === "form") {
            return schema.parse(perception.formSummaries);
        }
        return schema.parse(perception);
    }
    async act(instruction, action) {
        await this.initSession();
        const capablePage = this.page;
        if (this.options.stagehandEnabled && capablePage.act) {
            await capablePage.act(instruction);
            await this.waitForActionOutcome(action);
            return this.getPageMeta();
        }
        if (action.selector) {
            if (action.action === "click" || action.action === "submit") {
                await this.page.locator(action.selector).first().click();
            }
            else if (action.action === "fill" && action.formValues) {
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
            }
            else {
                await this.page.locator("button[type=submit], input[type=submit]").first().click();
            }
            await this.waitForActionOutcome(action);
            return this.getPageMeta();
        }
        throw new BrowserWorkerError(`Unsupported browser action: ${instruction}`, { action });
    }
    async screenshot(label) {
        await this.initSession();
        return persistScreenshot(this.page, this.options.screenshotsDir, label);
    }
    async getPageMeta() {
        await this.initSession();
        return {
            url: this.page.url(),
            title: await this.page.title(),
            loadState: "domcontentloaded",
        };
    }
    async getSessionInfo() {
        await this.initSession();
        return this.session.getSessionInfo();
    }
    async closeSession() {
        if (this.session) {
            await this.session.close();
            this.session = null;
        }
    }
    get page() {
        if (!this.session) {
            throw new BrowserWorkerError("Browser session is not initialized.");
        }
        return this.session.page;
    }
    async waitForActionOutcome(action) {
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
//# sourceMappingURL=stagehand_adapter.js.map