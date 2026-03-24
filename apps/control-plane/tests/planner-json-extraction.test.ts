import path from "node:path";
import { fileURLToPath } from "node:url";

import { loadBrainConfig, type TaskSpec } from "@browser-brain/shared";
import { describe, expect, it } from "vitest";

import { PlannerService } from "../../../packages/brain/src/planner/planner_service";

function getWorkspaceRoot() {
  const currentFile = fileURLToPath(import.meta.url);
  return path.resolve(path.dirname(currentFile), "../../..");
}

function createTaskSpec(): TaskSpec {
  return {
    taskId: "planner-json-regression",
    title: "Planner JSON regression",
    goal: "Verify planner JSON extraction remains stable.",
    startUrl: "https://example.com",
    allowedDomains: ["example.com"],
    expectedOutcome: "A valid skill-level step plan.",
    preferredSkills: ["open_page", "observe_page", "summarize_findings"],
    searchKeywords: ["Ready to ship"],
  };
}

function createPlannerResponse() {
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

function createPlannerService(response: string) {
  const config = loadBrainConfig(getWorkspaceRoot());
  const fakeRouter = {
    async invokeText() {
      return response;
    },
  };

  return new PlannerService(config, fakeRouter as never);
}

describe("planner JSON extraction", () => {
  it("parses pure valid JSON", async () => {
    const planner = createPlannerService(createPlannerResponse());
    const plan = await planner.buildPlan(createTaskSpec(), "planner-json-pure");

    expect(plan.map((step) => step.skillName)).toEqual(["open_page", "observe_page", "summarize_findings"]);
  });

  it("parses valid JSON with trailing characters", async () => {
    const planner = createPlannerService(`${createPlannerResponse()}\nTRAILING_TEXT`);
    const plan = await planner.buildPlan(createTaskSpec(), "planner-json-trailing");

    expect(plan[0]?.title).toBe("Open the page");
    expect(plan.map((step) => step.skillName)).toContain("observe_page");
  });

  it("parses valid JSON wrapped by surrounding explanation text", async () => {
    const response = `Planner draft follows:\n${createPlannerResponse()}\nUse the first valid block above.`;
    const planner = createPlannerService(response);
    const plan = await planner.buildPlan(createTaskSpec(), "planner-json-wrapped");

    expect(plan[0]?.stepId).toBe("step-open-page");
    expect(plan.map((step) => step.skillName)).toContain("summarize_findings");
  });

  it("parses JSON-like object literal output with bare keys and single quotes", async () => {
    const planner = createPlannerService(`{
      steps: [
        {
          stepId: 'step-open-page',
          title: 'Open the page',
          skillName: 'open_page',
          intent: 'Open the page',
          expectedOutcome: 'The page is loaded',
          readOnly: true,
          input: {
            url: 'https://example.com',
          },
        },
      ],
    }`);
    const plan = await planner.buildPlan(createTaskSpec(), "planner-jsonish-object");

    expect(plan.map((step) => step.skillName)).toEqual(["open_page", "observe_page", "summarize_findings"]);
  });

  it("parses tool-call style planner output into skill steps", async () => {
    const planner = createPlannerService(`
<minimax:tool_call>
<invoke name="open_page">
  <parameter name="url">https://example.com</parameter>
</invoke>
`);
    const plan = await planner.buildPlan(createTaskSpec(), "planner-json-tool-call");

    expect(plan.map((step) => step.skillName)).toEqual(["open_page", "observe_page", "summarize_findings"]);
  });

  it("parses bracket tool-call planner output into skill steps", async () => {
    const planner = createPlannerService(`
[TOOL_CALL]
{"name":"open_page","arguments":{"url":"https://example.com"}}
`);
    const plan = await planner.buildPlan(createTaskSpec(), "planner-json-bracket-tool-call");

    expect(plan.map((step) => step.skillName)).toEqual(["open_page", "observe_page", "summarize_findings"]);
  });

  it("parses tool_code planner output into skill steps", async () => {
    const planner = createPlannerService(`
I'll help you extract the top headlines.
<tool_code>
open_page
<url>"https://example.com"</url>
</tool_code>
[/tool_code]
`);
    const plan = await planner.buildPlan(createTaskSpec(), "planner-json-tool-code");

    expect(plan.map((step) => step.skillName)).toEqual(["open_page", "observe_page", "summarize_findings"]);
  });

  it("fails on invalid JSON without a recoverable tool call", async () => {
    const planner = createPlannerService('planner response: {"steps":[{"skillName":"open_page"');

    await expect(planner.buildPlan(createTaskSpec(), "planner-json-invalid")).rejects.toThrow(
      /Unable to parse planner JSON/,
    );
  });
});
