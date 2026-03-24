import { cpSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { loadBrainConfig, type StepPlan } from "@browser-brain/shared";
import { describe, expect, it, vi } from "vitest";

const { mockPlannerResponse, mockPlannerCandidate } = vi.hoisted(() => ({
  mockPlannerResponse: {
    value: "",
  },
  mockPlannerCandidate: {
    provider: "minimax",
    model: "MiniMax-M2.1",
    runtimeMode: "real_provider",
  },
}));

vi.mock("@browser-brain/model-gateway", () => ({
  LiteLLMRouter: class {
    async invokeText() {
      return mockPlannerResponse.value;
    }
  },
  resolveModelCandidates() {
    return [mockPlannerCandidate];
  },
  buildPlannerPrompt() {
    return "mock planner prompt";
  },
  buildMockPlan() {
    const fallback: StepPlan[] = [
      {
        stepId: "fallback-open-page",
        title: "Fallback open page",
        skillName: "open_page",
        intent: "Fallback open page",
        expectedOutcome: "Fallback open page",
        riskLevel: "read_only",
        readOnly: true,
        input: {},
      },
    ];
    return fallback;
  },
}));

vi.mock("@browser-brain/observability", () => ({
  LangfuseTracer: class {
    async flush() {
      return undefined;
    }
  },
}));

import { buildPlanPreview } from "../src/panel/plan_preview";

function getWorkspaceRoot() {
  const currentFile = fileURLToPath(import.meta.url);
  return path.resolve(path.dirname(currentFile), "../../..");
}

function createPanelTestConfig(workspaceRoot: string, reportsDir: string) {
  const baseConfig = loadBrainConfig(workspaceRoot);
  return {
    ...baseConfig,
    app: {
      ...baseConfig.app,
      rootDir: workspaceRoot,
      reportsDir,
    },
  };
}

function createPlannerJsonResponse() {
  return JSON.stringify({
    steps: [
      {
        stepId: "step-open-page",
        title: "Open the page",
        skillName: "open_page",
        intent: "Open the page",
        expectedOutcome: "The page is loaded",
        riskLevel: "read_only",
        readOnly: true,
        input: {
          url: "https://example.com",
        },
      },
    ],
  });
}

function createValidTaskPayload() {
  return {
    taskId: "inline-panel-preview",
    title: "Inline panel preview",
    goal: "Open the target page, observe it, search Ready to ship, and summarize findings.",
    startUrl: "https://example.com",
    allowedDomains: ["example.com"],
    expectedOutcome: "Produce a readonly summary report.",
    expectedOutput: "A summary of observations and Ready to ship matches.",
    mode: "read_only" as const,
    preferredSkills: ["open_page", "observe_page", "search_keyword", "summarize_findings"] as const,
    searchKeywords: ["Ready to ship"],
  };
}

describe("panel plan preview robustness", () => {
  it("previews taskFile successfully from pure valid JSON", async () => {
    const workspaceRoot = getWorkspaceRoot();
    const tempDir = mkdtempSync(path.join(os.tmpdir(), "panel-plan-preview-"));

    try {
      const sourceTaskFile = path.join(workspaceRoot, "apps/control-plane/demo/real-site-readonly-task.json");
      const taskFile = path.join(tempDir, "real-site-readonly-task.json");
      cpSync(sourceTaskFile, taskFile);

      mockPlannerResponse.value = createPlannerJsonResponse();

      const preview = await buildPlanPreview(createPanelTestConfig(workspaceRoot, tempDir), { taskFile });

      expect(preview.previewToken).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      );
      expect(preview.taskSummary.taskFile).toBe(taskFile);
      expect(preview.planSteps.map((step) => step.tool)).toEqual([
        "open_page",
        "observe_page",
        "read_form",
        "verify_status",
        "summarize_findings",
      ]);
      expect(preview.planSteps[0]?.title).toBe("Open the page");
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it("previews taskPayload successfully when planner returns a balanced JSON block with trailing text", async () => {
    const workspaceRoot = getWorkspaceRoot();
    const tempDir = mkdtempSync(path.join(os.tmpdir(), "panel-plan-preview-"));

    try {
      mockPlannerResponse.value = `Planner draft follows:\n${createPlannerJsonResponse()}\nTRAILING_TEXT`;

      const preview = await buildPlanPreview(createPanelTestConfig(workspaceRoot, tempDir), {
        taskPayload: createValidTaskPayload(),
      });

      expect(preview.taskSummary.taskFile).toBeNull();
      expect(preview.taskSummary.taskId).toBe("inline-panel-preview");
      expect(preview.planSteps.map((step) => step.tool)).toEqual([
        "open_page",
        "observe_page",
        "search_keyword",
        "summarize_findings",
      ]);
      expect(preview.planSteps[0]?.tool).toBe("open_page");
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it("recovers from tool-call style planner text when invokes are valid skills", async () => {
    const workspaceRoot = getWorkspaceRoot();
    const tempDir = mkdtempSync(path.join(os.tmpdir(), "panel-plan-preview-"));

    try {
      const sourceTaskFile = path.join(workspaceRoot, "apps/control-plane/demo/real-site-readonly-task.json");
      const taskFile = path.join(tempDir, "real-site-readonly-task.json");
      cpSync(sourceTaskFile, taskFile);

      mockPlannerResponse.value = `I'll start by opening the page and then proceed with observation.\n<minimax:tool_call>\n<invoke name="open_page">\n<parameter name="url">https://www.selenium.dev/selenium/web/web-form.html</parameter>\n</invoke>`;

      const preview = await buildPlanPreview(createPanelTestConfig(workspaceRoot, tempDir), { taskFile });

      expect(preview.planSteps.map((step) => step.tool)).toEqual([
        "open_page",
        "observe_page",
        "read_form",
        "verify_status",
        "summarize_findings",
      ]);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
