import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

function runDemoFixture() {
  const currentFile = fileURLToPath(import.meta.url);
  const workspaceRoot = path.resolve(path.dirname(currentFile), "../../..");
  const script = [
    'import { createBrainOrchestrator } from "./packages/brain/src/index.ts";',
    'import { LangfuseTracer } from "./packages/observability/src/index.ts";',
    'import { loadBrainConfig } from "./packages/shared/src/index.ts";',
    "",
    "class InMemoryCheckpointStore {",
    "  constructor() { this.state = null; }",
    "  async save(state) { this.state = state; }",
    "  async load() { return this.state; }",
    "}",
    "",
    "class FakeBrowserWorker {",
    "  async initSession() { return this.getSessionInfo(); }",
    '  async openPage(url) { return { url, title: "Fake page", loadState: "domcontentloaded" }; }',
    "  async observe() {",
    "    return {",
    '      url: "https://example.com",',
    '      title: "Fake page",',
    '      domSummary: ["Fake summary"],',
    '      visibleTextBlocks: ["Ready to ship"],',
    '      tableSummaries: [{ name: "inventory-table", headers: ["SKU"], rowCount: 1, rows: [["A-100"]] }],',
    '      formSummaries: [{ name: "supplier-contact", fields: [{ label: "Buyer name", name: "buyerName", type: "text", value: "Alice" }] }],',
    '      controlSummaries: [{ role: "button", text: "Review details", disabled: false }],',
    '      stateTags: ["has_table", "has_form"],',
    "      navigationContext: [],",
    "    };",
    "  }",
    "  async extract(_instruction, _schema, mode) {",
    '    const perception = await this.observe("extract");',
    "    return mode === 'form' ? perception.formSummaries : perception.tableSummaries;",
    "  }",
    '  async act() { return { url: "https://example.com", title: "Fake page", loadState: "domcontentloaded" }; }',
    '  async screenshot() { return "memory://screenshot"; }',
    '  async getPageMeta() { return { url: "https://example.com", title: "Fake page", loadState: "domcontentloaded" }; }',
    "  async getSessionInfo() {",
    "    return {",
    '      profileId: "test-profile",',
    '      accountId: "acct-a",',
    "      persistent: true,",
    '      profileDir: "memory://profile",',
    '      storageStatePath: "memory://storage-state",',
    '      cookieStatePath: "memory://cookies",',
    '      cookies: ["sessionid"],',
    "      loginState: {",
    "        isLoggedIn: true,",
    '        detectionMode: "cookie_heuristic",',
    "        checkedAt: new Date().toISOString(),",
    '        evidence: ["sessionid"],',
    "      },",
    "    };",
    "  }",
    "  async closeSession() {}",
    "}",
    "",
    `const baseConfig = loadBrainConfig(${JSON.stringify(workspaceRoot)});`,
    "const config = {",
    "  ...baseConfig,",
    "  litellm: {",
    "    ...baseConfig.litellm,",
    "    enabled: false,",
    '    defaultProvider: "mock",',
    "    allowMockFallback: true,",
    "    providers: {",
    "      ...baseConfig.litellm.providers,",
    "      minimax: { ...baseConfig.litellm.providers.minimax, enabled: false },",
    "      codexLocal: { ...baseConfig.litellm.providers.codexLocal, enabled: false },",
    "    },",
    "  },",
    "  langfuse: {",
    "    ...baseConfig.langfuse,",
    "    enabled: false,",
    "  },",
    "};",
    "const tracer = new LangfuseTracer(config);",
    "const orchestrator = createBrainOrchestrator(config, new FakeBrowserWorker(), tracer, new InMemoryCheckpointStore());",
    "const task = {",
    '  taskId: "test-task",',
    '  title: "Test task",',
    '  goal: "Read the table and form and summarize findings.",',
    '  startUrl: "https://example.com",',
    '  allowedDomains: ["example.com"],',
    '  expectedOutcome: "Summary completed.",',
    '  searchKeywords: ["Ready to ship"],',
    "};",
    'const result = await orchestrator.runTask(task, { runId: "test-run" });',
    "console.log(JSON.stringify({",
    "  status: result.finalReport?.status ?? null,",
    "  completedStepsLength: result.finalReport?.completedSteps.length ?? 0,",
    "  profileId: result.browserSession?.profileId ?? null,",
    "}));",
  ].join("\n");

  const stdout = execFileSync(process.execPath, ["--import", "tsx", "--eval", script], {
    cwd: workspaceRoot,
    env: process.env,
    encoding: "utf8",
  });

  return JSON.parse(stdout) as {
    status: string | null;
    completedStepsLength: number;
    profileId: string | null;
  };
}

describe("brain orchestrator", () => {
  it("runs a structured read-only task end to end", () => {
    const result = runDemoFixture();
    expect(result.status).toBe("completed");
    expect(result.completedStepsLength).toBeGreaterThan(0);
    expect(result.profileId).toBe("test-profile");
  });
});
