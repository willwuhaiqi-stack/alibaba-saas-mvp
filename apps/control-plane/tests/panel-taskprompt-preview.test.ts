import path from "node:path";
import { fileURLToPath } from "node:url";

import { loadBrainConfig, type StepPlan } from "@browser-brain/shared";
import { describe, expect, it, vi } from "vitest";

const { mockedUnderstandTask, mockedPlannerResponse, mockedFlush } = vi.hoisted(() => ({
  mockedUnderstandTask: vi.fn(),
  mockedPlannerResponse: {
    value: "",
  },
  mockedFlush: vi.fn(),
}));

vi.mock("../src/runs/task_understanding", async () => {
  const actual = await vi.importActual<typeof import("../src/runs/task_understanding")>("../src/runs/task_understanding");
  return {
    ...actual,
    understandNaturalLanguageTaskWithProvider: mockedUnderstandTask,
  };
});

vi.mock("@browser-brain/model-gateway", () => ({
  LiteLLMRouter: class {
    async invokeText() {
      return mockedPlannerResponse.value;
    }
  },
  resolveModelCandidates() {
    return [
      {
        provider: "minimax",
        model: "MiniMax-M2.7",
        runtimeMode: "real_provider",
      },
    ];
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
      return mockedFlush();
    }
  },
}));

import { buildPlanPreview } from "../src/panel/plan_preview";
import { buildTaskDraft } from "../src/panel/task_draft";

function createPanelTestConfig() {
  const currentFile = fileURLToPath(import.meta.url);
  const workspaceRoot = path.resolve(path.dirname(currentFile), "../../..");
  return loadBrainConfig(workspaceRoot);
}

describe("panel taskPrompt preview semantics", () => {
  it("keeps the Chinese 163 headlines prompt on the homepage news-reading path through draft and preview", async () => {
    mockedUnderstandTask.mockResolvedValueOnce({
      taskId: "163-email-investigation-001",
      title: "Investigate 163.com Email Services Related to Query",
      goal:
        "Investigate and find information about 163.com email services, particularly any services or features related to the number 3.",
      startUrl: "https://mail.163.com",
      allowedDomains: ["163.com", "126.com", "yeah.net"],
      expectedOutcome: "Detailed information about 163.com email services and VIP tiers.",
      expectedOutput: "A structured report summarizing 163 email service findings.",
      constraints: ["Use official 163 email domains only."],
      mode: "read_only",
      preferredSkills: ["open_page", "search_keyword", "read_table", "summarize_findings"],
      searchKeywords: ["163邮箱", "163.com VIP", "163邮箱VIP3"],
    });

    mockedPlannerResponse.value = JSON.stringify({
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
            url: "https://www.163.com",
          },
        },
      ],
    });

    const taskPrompt =
      "\u6253\u5f00 163.com \u9996\u9875\uff0c\u8bfb\u53d6\u5f53\u524d\u9996\u9875\u6700\u663e\u773c\u7684 3 \u6761\u65b0\u95fb\u6807\u9898\uff1b\u6bcf\u6761\u90fd\u7ed9\u51fa\u6807\u9898\u3001\u5bf9\u5e94\u94fe\u63a5\uff08\u5982\u679c\u9875\u9762\u53ef\u89c1\uff09\u3001\u4ee5\u53ca\u4e00\u53e5\u4e2d\u6587\u6458\u8981\u3002\u6574\u4e2a\u8fc7\u7a0b\u53ea\u8bfb\uff0c\u4e0d\u505a\u767b\u5f55\u3001\u4e0d\u505a\u5199\u5165\u3001\u4e0d\u70b9\u4f1a\u6539\u53d8\u72b6\u6001\u7684\u6309\u94ae\u3002";

    const draft = await buildTaskDraft(createPanelTestConfig(), { taskPrompt });
    const preview = await buildPlanPreview(createPanelTestConfig(), {
      taskPayload: draft.taskPayloadDraft,
    });

    expect(draft.taskPayloadDraft.startUrl).toMatch(/^https:\/\/(www\.)?163\.com\/?$/);
    expect(draft.taskPayloadDraft.preferredSkills?.slice(0, 3)).toEqual(["open_page", "observe_page", "summarize_findings"]);
    expect(draft.taskPayloadDraft.preferredSkills).not.toContain("search_keyword");
    expect(preview.taskSummary.taskFile).toBeNull();
    expect(preview.taskSummary.goal.toLowerCase()).not.toMatch(/\bmail\b|vip|email|service/);
    expect(preview.planSteps.map((step) => step.tool)).toEqual(["open_page", "observe_page", "summarize_findings"]);
  });
});
