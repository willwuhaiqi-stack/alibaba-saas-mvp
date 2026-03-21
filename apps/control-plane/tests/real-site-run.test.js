import { describe, expect, it } from "vitest";
import { createBrainOrchestrator } from "@browser-brain/brain";
import { LangfuseTracer } from "@browser-brain/observability";
import { loadBrainConfig } from "@browser-brain/shared";
class InMemoryCheckpointStore {
    state = null;
    async save(state) {
        this.state = state;
    }
    async load(_runId) {
        return this.state;
    }
}
class FakeBrowserWorker {
    async initSession() {
        return this.getSessionInfo();
    }
    async openPage(url) {
        return { url, title: "Web form", loadState: "domcontentloaded" };
    }
    async observe(_instruction) {
        return {
            url: "https://www.selenium.dev/selenium/web/web-form.html",
            title: "Web form",
            domSummary: ["Public Selenium web form demo"],
            visibleTextBlocks: ["Web form", "Text input", "Textarea", "Submit"],
            tableSummaries: [],
            formSummaries: [
                {
                    name: "web-form",
                    fields: [
                        { label: "Text input", name: "my-text", type: "text", value: "" },
                        { label: "Password", name: "my-password", type: "password", value: "" },
                    ],
                },
            ],
            controlSummaries: [
                { role: "button", text: "Submit", disabled: false },
            ],
            stateTags: ["has_form"],
            navigationContext: [],
        };
    }
    async extract(_instruction, _schema, mode) {
        const perception = await this.observe("extract");
        return (mode === "form" ? perception.formSummaries : perception.tableSummaries);
    }
    async act(_instruction, _action) {
        return { url: "https://www.selenium.dev/selenium/web/web-form.html", title: "Web form", loadState: "domcontentloaded" };
    }
    async screenshot(_label) {
        return "memory://real-site";
    }
    async getPageMeta() {
        return { url: "https://www.selenium.dev/selenium/web/web-form.html", title: "Web form", loadState: "domcontentloaded" };
    }
    async getSessionInfo() {
        return {
            profileId: "selenium-public",
            persistent: true,
            profileDir: "memory://selenium-public",
            storageStatePath: "memory://storage-state",
            cookieStatePath: "memory://cookies",
            cookies: [],
            loginState: {
                isLoggedIn: false,
                detectionMode: "configured_check",
                checkedAt: new Date().toISOString(),
                evidence: ["URL matched login fragments.", "Matched login text fragments."],
            },
        };
    }
    async closeSession() { }
}
describe("real-site readonly task", () => {
    it("plans and completes a live-site style readonly workflow", async () => {
        process.env.LITELLM_ENABLED = "false";
        process.env.BRAIN_DEFAULT_PROVIDER = "mock";
        process.env.BRAIN_ALLOW_MOCK_FALLBACK = "true";
        const config = loadBrainConfig("D:\\3.21agent");
        const tracer = new LangfuseTracer(config);
        const orchestrator = createBrainOrchestrator(config, new FakeBrowserWorker(), tracer, new InMemoryCheckpointStore());
        const task = {
            taskId: "real-site-readonly",
            title: "Selenium public form",
            goal: "Open the live Selenium form page, observe it, read the form, verify expected text, and summarize findings.",
            startUrl: "https://www.selenium.dev/selenium/web/web-form.html",
            allowedDomains: ["www.selenium.dev", "selenium.dev"],
            expectedOutcome: "A readonly report confirms the public form page was loaded and extracted.",
            searchKeywords: ["Text input", "Submit"],
            browserSession: {
                profileId: "selenium-public",
                persistProfile: true,
                reuseCookies: true,
                loginCheck: {
                    urlIncludes: ["web-form.html"],
                    textIncludes: ["Text input"],
                },
            },
            input: {
                expectedText: "Text input",
                expectedUrlIncludes: "web-form.html",
            },
        };
        const result = await orchestrator.runTask(task, { runId: "real-site-test-run" });
        expect(result.finalReport?.status).toBe("completed");
        expect(result.finalReport?.verificationSummary).toContain("matched");
        expect(result.browserSession?.profileId).toBe("selenium-public");
    });
});
//# sourceMappingURL=real-site-run.test.js.map