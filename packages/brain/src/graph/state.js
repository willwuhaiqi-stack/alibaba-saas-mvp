import { Annotation } from "@langchain/langgraph";
function overwrite(left, right) {
    return right ?? left;
}
export const BrainGraphAnnotation = Annotation.Root({
    taskId: Annotation({ reducer: overwrite, default: () => "" }),
    runId: Annotation({ reducer: overwrite, default: () => "" }),
    taskSpec: Annotation({
        reducer: overwrite,
        default: () => ({
            taskId: "",
            title: "",
            goal: "",
            startUrl: "",
            allowedDomains: [],
            expectedOutcome: "",
        }),
    }),
    status: Annotation({ reducer: overwrite, default: () => "queued" }),
    currentUrl: Annotation({ reducer: overwrite, default: () => "" }),
    pageSummary: Annotation({ reducer: overwrite, default: () => [] }),
    stepQueue: Annotation({ reducer: overwrite, default: () => [] }),
    currentStep: Annotation({ reducer: overwrite, default: () => null }),
    currentSkill: Annotation({ reducer: overwrite, default: () => null }),
    currentStepIndex: Annotation({ reducer: overwrite, default: () => 0 }),
    lastPerception: Annotation({ reducer: overwrite, default: () => null }),
    lastActionResult: Annotation({ reducer: overwrite, default: () => null }),
    verificationResult: Annotation({ reducer: overwrite, default: () => null }),
    retryCount: Annotation({ reducer: overwrite, default: () => 0 }),
    riskLevel: Annotation({ reducer: overwrite, default: () => "read_only" }),
    needsHumanApproval: Annotation({ reducer: overwrite, default: () => false }),
    humanDecision: Annotation({ reducer: overwrite, default: () => null }),
    humanDecisionAt: Annotation({ reducer: overwrite, default: () => null }),
    humanDecisionNote: Annotation({ reducer: overwrite, default: () => null }),
    pendingHumanReason: Annotation({ reducer: overwrite, default: () => null }),
    browserSession: Annotation({ reducer: overwrite, default: () => null }),
    resumeNode: Annotation({ reducer: overwrite, default: () => "intake" }),
    artifacts: Annotation({ reducer: overwrite, default: () => [] }),
    stepRecords: Annotation({ reducer: overwrite, default: () => [] }),
    finalReport: Annotation({ reducer: overwrite, default: () => null }),
    error: Annotation({ reducer: overwrite, default: () => null }),
});
export function createInitialBrainState(taskSpec, runId) {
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
export function mergeState(state, patch) {
    return {
        ...state,
        ...patch,
    };
}
export function appendStepRecord(state, record) {
    return [...state.stepRecords, record];
}
//# sourceMappingURL=state.js.map