import { describe, expect, it } from "vitest";

import type { StepPlan, TaskSpec } from "@browser-brain/shared";
import { createRetryOrReplanNode } from "../../../packages/brain/src/graph/nodes/retry_or_replan";
import { createInitialBrainState } from "../../../packages/brain/src/graph/state";

function buildStep(skillName: StepPlan["skillName"], index: number): StepPlan {
  return {
    stepId: `step-${skillName}-${index + 1}`,
    title: `${skillName} step ${index + 1}`,
    skillName,
    intent: `${skillName} step ${index + 1}`,
    expectedOutcome: `${skillName} step ${index + 1}`,
    riskLevel: "read_only",
    readOnly: true,
    input: {},
  };
}

describe("retry or replan rules", () => {
  it("skips repeated keyword-search retries on content pages when perception is already available", async () => {
    const taskSpec: TaskSpec = {
      taskId: "news-163-top3",
      title: "Read three headlines from 163 homepage",
      goal: "Open 163 homepage, read three visible headlines, and summarize them.",
      startUrl: "https://163.com",
      allowedDomains: ["163.com"],
      expectedOutcome: "A readonly summary of visible homepage headlines.",
      mode: "read_only",
      preferredSkills: ["open_page", "observe_page", "search_keyword", "summarize_findings"],
      searchKeywords: ["新闻"],
    };

    const searchStep = buildStep("search_keyword", 2);
    const summaryStep = buildStep("summarize_findings", 3);
    const state = {
      ...createInitialBrainState(taskSpec, "news-run"),
      stepQueue: [buildStep("open_page", 0), buildStep("observe_page", 1), searchStep, summaryStep],
      currentStep: searchStep,
      currentSkill: "search_keyword" as const,
      currentStepIndex: 2,
      lastPerception: {
        url: "https://163.com",
        title: "163",
        domSummary: ["news homepage"],
        visibleTextBlocks: ["头条新闻一", "头条新闻二", "头条新闻三"],
        tableSummaries: [],
        formSummaries: [],
        controlSummaries: [],
        stateTags: [],
        navigationContext: [],
      },
      verificationResult: {
        passed: false,
        reason: "No keyword match was found, but the page perception is available for direct summarization.",
        shouldRetry: false,
        shouldReplan: false,
        shouldInterrupt: false,
        nextHint: "Skip keyword search and summarize the visible listing content.",
        errorType: "no_keyword_match",
      },
    };

    const node = createRetryOrReplanNode({ config: { execution: { maxRetriesPerStep: 2 } } });
    const patch = await node(state);

    expect(patch.resumeNode).toBe("select_next_step");
    expect(patch.currentStepIndex).toBe(3);
    expect(patch.status).toBeUndefined();
  });
});
