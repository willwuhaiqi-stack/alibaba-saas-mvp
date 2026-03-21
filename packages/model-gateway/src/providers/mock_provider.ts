import type { BrainState, StepPlan, StructuredPerception, TaskSpec, VerificationResult } from "@browser-brain/shared";

function wantsTable(task: TaskSpec): boolean {
  return (
    /table|list|inventory|catalog|表格|库存/i.test(`${task.goal} ${task.expectedOutcome}`) ||
    (task.preferredSkills ?? []).includes("read_table")
  );
}

function wantsForm(task: TaskSpec): boolean {
  return (
    /form|field|input|表单|字段/i.test(`${task.goal} ${task.expectedOutcome}`) ||
    (task.preferredSkills ?? []).includes("read_form")
  );
}

function wantsReadonlyVerification(task: TaskSpec): boolean {
  return (
    /verify|confirm|check|验证|确认/i.test(`${task.goal} ${task.expectedOutcome}`) ||
    (task.preferredSkills ?? []).includes("verify_status")
  );
}

function buildSkillStep(stepId: string, skillName: StepPlan["skillName"], title: string, expectedOutcome: string, input: Record<string, unknown>, readOnly = true): StepPlan {
  return {
    stepId,
    skillName,
    title,
    intent: title,
    expectedOutcome,
    riskLevel: readOnly ? "read_only" : skillName === "submit_and_wait" ? "high_risk_write" : "low_risk_write",
    readOnly,
    input,
  };
}

export function buildMockPlan(task: TaskSpec, maxSteps: number): StepPlan[] {
  const steps: StepPlan[] = [
    buildSkillStep("step-open-page", "open_page", "Open the target page", "The target URL is loaded", {
      url: task.startUrl,
    }),
    buildSkillStep("step-observe-page", "observe_page", "Observe the page", "Structured perception is available", {}),
  ];

  if (wantsTable(task)) {
    steps.push(buildSkillStep("step-read-table", "read_table", "Read the visible table", "At least one table row is extracted", task.input ?? {}));
  }

  if (wantsForm(task)) {
    steps.push(buildSkillStep("step-read-form", "read_form", "Read the visible form", "At least one form field is extracted", task.input ?? {}));
  }

  for (const [index, keyword] of (task.searchKeywords ?? []).entries()) {
    steps.push(
      buildSkillStep(`step-search-${index + 1}`, "search_keyword", `Search keyword ${keyword}`, `The keyword ${keyword} is evaluated`, {
        keyword,
      }),
    );
  }

  const action = task.input?.action as { type?: string; selector?: string; targetText?: string; values?: Record<string, string> } | undefined;

  if (
    ((task.input?.expectedText as string | undefined) || (task.input?.expectedUrlIncludes as string | undefined)) &&
    action?.type !== "submit" &&
    wantsReadonlyVerification(task)
  ) {
    steps.push(
      buildSkillStep(
        "step-verify-readonly",
        "verify_status",
        "Verify the observed page state",
        "The expected text or URL fragment is confirmed.",
        task.input ?? {},
      ),
    );
  }

  if (action?.type === "click") {
    steps.push(buildSkillStep("step-click-action", "click_action", "Click the requested action", "The page reacts to the click", { selector: action.selector, targetText: action.targetText }, false));
  }
  if (action?.type === "fill") {
    steps.push(buildSkillStep("step-fill-form", "fill_form", "Fill the requested form", "Form fields are filled", { values: action.values ?? {} }, false));
  }
  if (action?.type === "submit") {
    steps.push(buildSkillStep("step-submit", "submit_and_wait", "Submit and wait", "The page shows the post-submit state", { selector: action.selector, targetText: action.targetText }, false));
    steps.push(buildSkillStep("step-verify", "verify_status", "Verify the submit result", "Expected status text is present", task.input ?? {}, false));
  }

  steps.push(buildSkillStep("step-summary", "summarize_findings", "Summarize findings", task.expectedOutcome, {}));
  return steps.slice(0, maxSteps);
}

export function buildMockVerification(state: BrainState): VerificationResult {
  const currentStep = state.currentStep;
  const lastResult = state.lastActionResult;

  if (!currentStep || !lastResult) {
    return {
      passed: false,
      reason: "No current step or action result was available.",
      shouldRetry: false,
      shouldReplan: true,
      shouldInterrupt: false,
      nextHint: "Rebuild the plan from the current page state.",
      errorType: "missing_context",
    };
  }

  if (lastResult.status !== "success") {
    return {
      passed: false,
      reason: lastResult.error?.message ?? lastResult.summary,
      shouldRetry: state.retryCount < 2,
      shouldReplan: state.retryCount >= 2,
      shouldInterrupt: currentStep.riskLevel === "high_risk_write",
      nextHint: currentStep.skillName === "click_action" ? "Try a selector-based click or ask for human approval." : "Retry the same step once more.",
      errorType: "action_failed",
    };
  }

  const data = lastResult.data ?? {};
  const passed =
    currentStep.skillName === "read_table"
        ? Number(data.rowCount ?? 0) > 0
      : currentStep.skillName === "read_form"
        ? Number(data.fieldCount ?? 0) > 0
        : currentStep.skillName === "search_keyword"
          ? Number(data.matchCount ?? 0) > 0
        : currentStep.skillName === "verify_status"
          ? Boolean(data.passed)
          : true;

  return {
    passed,
    reason: passed ? "The step outcome matched the expected structured result." : "The step outcome did not match the expected structured result.",
    shouldRetry: !passed && state.retryCount < 2,
    shouldReplan: !passed && state.retryCount >= 2,
    shouldInterrupt: currentStep.riskLevel === "high_risk_write" && !passed,
    nextHint: passed ? null : "Refresh perception and either retry or replan.",
    errorType: passed ? undefined : "expectation_mismatch",
  };
}

export function buildMockBrowserAssistSummary(perception: StructuredPerception): string {
  return [
    `Page "${perception.title}" was observed at ${perception.url}.`,
    `The page exposes ${perception.tableSummaries.length} tables, ${perception.formSummaries.length} forms, and ${perception.controlSummaries.length} interactive controls.`,
    `Visible highlights: ${perception.visibleTextBlocks.slice(0, 3).join(" | ") || "No notable text extracted."}`,
  ].join(" ");
}
