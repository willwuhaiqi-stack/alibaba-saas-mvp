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
        return { url, title: "Fake page", loadState: "domcontentloaded" };
    }
    async observe(_instruction) {
        return {
            url: "https://example.com",
            title: "Fake page",
            domSummary: ["Fake summary"],
            visibleTextBlocks: ["Ready to ship"],
            tableSummaries: [
                {
                    name: "inventory-table",
                    headers: ["SKU"],
                    rowCount: 1,
                    rows: [["A-100"]],
                },
            ],
            formSummaries: [
                {
                    name: "supplier-contact",
                    fields: [
                        {
                            label: "Buyer name",
                            name: "buyerName",
                            type: "text",
                            value: "Alice",
                        },
                    ],
                },
            ],
            controlSummaries: [
                {
                    role: "button",
                    text: "Review details",
                    disabled: false,
                },
            ],
            stateTags: ["has_table", "has_form"],
            navigationContext: [],
        };
    }
    async extract(_instruction, _schema, mode) {
        const perception = await this.observe("extract");
        return (mode === "form" ? perception.formSummaries : perception.tableSummaries);
    }
    async act(_instruction, _action) {
        return { url: "https://example.com", title: "Fake page", loadState: "domcontentloaded" };
    }
    async screenshot(_label) {
        return "memory://screenshot";
    }
    async getPageMeta() {
        return { url: "https://example.com", title: "Fake page", loadState: "domcontentloaded" };
    }
    async getSessionInfo() {
        return {
            profileId: "test-profile",
            accountId: "acct-a",
            persistent: true,
            profileDir: "memory://profile",
            storageStatePath: "memory://storage-state",
            cookieStatePath: "memory://cookies",
            cookies: ["sessionid"],
            loginState: {
                isLoggedIn: true,
                detectionMode: "cookie_heuristic",
                checkedAt: new Date().toISOString(),
                evidence: ["sessionid"],
            },
        };
    }
    async closeSession() { }
}
describe("brain orchestrator", () => {
    it("runs a structured read-only task end to end", async () => {
        process.env.LITELLM_ENABLED = "false";
        process.env.BRAIN_DEFAULT_PROVIDER = "mock";
        process.env.BRAIN_ALLOW_MOCK_FALLBACK = "true";
        const config = loadBrainConfig("D:\\3.21agent");
        const tracer = new LangfuseTracer(config);
        const orchestrator = createBrainOrchestrator(config, new FakeBrowserWorker(), tracer, new InMemoryCheckpointStore());
        const task = {
            taskId: "test-task",
            title: "Test task",
            goal: "Read the table and form and summarize findings.",
            startUrl: "https://example.com",
            allowedDomains: ["example.com"],
            expectedOutcome: "Summary completed.",
            searchKeywords: ["Ready to ship"],
        };
        const result = await orchestrator.runTask(task, { runId: "test-run" });
        expect(result.finalReport?.status).toBe("completed");
        expect(result.finalReport?.completedSteps.length).toBeGreaterThan(0);
        expect(result.browserSession?.profileId).toBe("test-profile");
    });
});
//# sourceMappingURL=demo-run.test.js.map