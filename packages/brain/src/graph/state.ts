import { Annotation } from "@langchain/langgraph";

import type { BrainState, StepRecord, TaskSpec } from "@browser-brain/shared";

function overwrite<T>(left: T, right: T): T {
  return right ?? left;
}

export const BrainGraphAnnotation = Annotation.Root({
  taskId: Annotation<string>({ reducer: overwrite, default: () => "" }),
  runId: Annotation<string>({ reducer: overwrite, default: () => "" }),
  taskSpec: Annotation<TaskSpec>({
    reducer: overwrite,
    default: () =>
      ({
        taskId: "",
        title: "",
        goal: "",
        startUrl: "",
        allowedDomains: [],
        expectedOutcome: "",
      }) as TaskSpec,
  }),
  status: Annotation<BrainState["status"]>({ reducer: overwrite, default: () => "queued" }),
  currentUrl: Annotation<string>({ reducer: overwrite, default: () => "" }),
  pageSummary: Annotation<string[]>({ reducer: overwrite, default: () => [] }),
  stepQueue: Annotation<BrainState["stepQueue"]>({ reducer: overwrite, default: () => [] }),
  currentStep: Annotation<BrainState["currentStep"]>({ reducer: overwrite, default: () => null }),
  currentSkill: Annotation<BrainState["currentSkill"]>({ reducer: overwrite, default: () => null }),
  currentStepIndex: Annotation<number>({ reducer: overwrite, default: () => 0 }),
  lastPerception: Annotation<BrainState["lastPerception"]>({ reducer: overwrite, default: () => null }),
  lastActionResult: Annotation<BrainState["lastActionResult"]>({ reducer: overwrite, default: () => null }),
  verificationResult: Annotation<BrainState["verificationResult"]>({ reducer: overwrite, default: () => null }),
  retryCount: Annotation<number>({ reducer: overwrite, default: () => 0 }),
  riskLevel: Annotation<BrainState["riskLevel"]>({ reducer: overwrite, default: () => "read_only" }),
  needsHumanApproval: Annotation<boolean>({ reducer: overwrite, default: () => false }),
  humanDecision: Annotation<BrainState["humanDecision"]>({ reducer: overwrite, default: () => null }),
  humanDecisionAt: Annotation<BrainState["humanDecisionAt"]>({ reducer: overwrite, default: () => null }),
  humanDecisionNote: Annotation<BrainState["humanDecisionNote"]>({ reducer: overwrite, default: () => null }),
  pendingHumanReason: Annotation<BrainState["pendingHumanReason"]>({ reducer: overwrite, default: () => null }),
  browserSession: Annotation<BrainState["browserSession"]>({ reducer: overwrite, default: () => null }),
  resumeNode: Annotation<BrainState["resumeNode"]>({ reducer: overwrite, default: () => "intake" }),
  artifacts: Annotation<BrainState["artifacts"]>({ reducer: overwrite, default: () => [] }),
  stepRecords: Annotation<StepRecord[]>({ reducer: overwrite, default: () => [] }),
  finalReport: Annotation<BrainState["finalReport"]>({ reducer: overwrite, default: () => null }),
  error: Annotation<BrainState["error"]>({ reducer: overwrite, default: () => null }),
});

export type GraphState = typeof BrainGraphAnnotation.State;

export function createInitialBrainState(taskSpec: TaskSpec, runId: string): BrainState {
  return {
    taskId: taskSpec.taskId,
    runId,
    taskSpec,
    status: "queued",
    currentUrl: taskSpec.startUrl,
    pageSummary: [],
    stepQueue: [],
    currentStep: null,
    currentSkill: null,
    currentStepIndex: 0,
    lastPerception: null,
    lastActionResult: null,
    verificationResult: null,
    retryCount: 0,
    riskLevel: "read_only",
    needsHumanApproval: false,
    humanDecision: null,
    humanDecisionAt: null,
    humanDecisionNote: null,
    pendingHumanReason: null,
    browserSession: null,
    resumeNode: "intake",
    artifacts: [],
    stepRecords: [],
    finalReport: null,
    error: null,
  };
}

export function mergeState(state: BrainState, patch: Partial<BrainState>): BrainState {
  return {
    ...state,
    ...patch,
  };
}

export function appendStepRecord(state: BrainState, record: StepRecord): StepRecord[] {
  return [...state.stepRecords, record];
}
