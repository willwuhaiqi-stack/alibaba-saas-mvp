import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

function runRealSiteFixture() {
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
    '  async openPage(url) { return { url, title: "Web form", loadState: "domcontentloaded" }; }',
    "  async observe() {",
    "    return {",
    '      url: "https://www.selenium.dev/selenium/web/web-form.html",',
    '      title: "Web form",',
    '      domSummary: ["Public Selenium web form demo"],',
    '      visibleTextBlocks: ["Web form", "Text input", "Textarea", "Submit"],',
    "      tableSummaries: [],",
    '      formSummaries: [{ name: "web-form", fields: [{ label: "Text input", name: "my-text", type: "text", value: "" }, { label: "Password", name: "my-password", type: "password", value: "" }] }],',
    '      controlSummaries: [{ role: "button", text: "Submit", disabled: false }],',
    '      stateTags: ["has_form"],',
    "      navigationContext: [],",
    "    };",
    "  }",
    "  async extract(_instruction, _schema, mode) {",
    '    const perception = await this.observe("extract");',
    "    return mode === 'form' ? perception.formSummaries : perception.tableSummaries;",
    "  }",
    '  async act() { return { url: "https://www.selenium.dev/selenium/web/web-form.html", title: "Web form", loadState: "domcontentloaded" }; }',
    '  async screenshot() { return "memory://real-site"; }',
    '  async getPageMeta() { return { url: "https://www.selenium.dev/selenium/web/web-form.html", title: "Web form", loadState: "domcontentloaded" }; }',
    "  async getSessionInfo() {",
    "    return {",
    '      profileId: "selenium-public",',
    "      persistent: true,",
    '      profileDir: "memory://selenium-public",',
    '      storageStatePath: "memory://storage-state",',
    '      cookieStatePath: "memory://cookies",',
    "      cookies: [],",
    "      loginState: {",
    "        isLoggedIn: false,",
    '        detectionMode: "configured_check",',
    "        checkedAt: new Date().toISOString(),",
    '        evidence: ["URL matched login fragments.", "Matched login text fragments."],',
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
    '  taskId: "real-site-readonly",',
    '  title: "Selenium public form",',
    '  goal: "Open the live Selenium form page, observe it, read the form, verify expected text, and summarize findings.",',
    '  startUrl: "https://www.selenium.dev/selenium/web/web-form.html",',
    '  allowedDomains: ["www.selenium.dev", "selenium.dev"],',
    '  expectedOutcome: "A readonly report confirms the public form page was loaded and extracted.",',
    '  searchKeywords: ["Text input", "Submit"],',
    "  browserSession: {",
    '    profileId: "selenium-public",',
    "    persistProfile: true,",
    "    reuseCookies: true,",
    '    loginCheck: { urlIncludes: ["web-form.html"], textIncludes: ["Text input"] },',
    "  },",
    '  input: { expectedText: "Text input", expectedUrlIncludes: "web-form.html" },',
    "};",
    'const result = await orchestrator.runTask(task, { runId: "real-site-test-run" });',
    "console.log(JSON.stringify({",
    "  status: result.finalReport?.status ?? null,",
    "  verificationSummary: result.finalReport?.verificationSummary ?? null,",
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
    verificationSummary: string | null;
    profileId: string | null;
  };
}

describe("real-site readonly task", () => {
  it("plans and completes a live-site style readonly workflow", () => {
    const result = runRealSiteFixture();
    expect(result.status).toBe("completed");
    expect(result.verificationSummary).toContain("matched");
    expect(result.profileId).toBe("selenium-public");
  });
});
