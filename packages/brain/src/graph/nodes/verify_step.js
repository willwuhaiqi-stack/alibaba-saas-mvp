import { nowIso } from "@browser-brain/shared";
import { appendStepRecord } from "../state";
export function createVerifyStepNode(runtime) {
    return async function verifyStepNode(state) {
        const verification = await runtime.verifier.verify(state);
        const nextResumeNode = verification.passed
            ? state.currentStepIndex + 1 >= state.stepQueue.length
                ? "finalize"
                : "select_next_step"
            : "retry_or_replan";
        return {
            verificationResult: verification,
            retryCount: verification.passed ? 0 : state.retryCount,
            currentStepIndex: verification.passed ? state.currentStepIndex + 1 : state.currentStepIndex,
            needsHumanApproval: verification.shouldInterrupt,
            pendingHumanReason: verification.shouldInterrupt ? verification.reason : null,
            resumeNode: nextResumeNode,
            stepRecords: appendStepRecord(state, {
                stepId: state.currentStep?.stepId ?? "unknown-step",
                nodeName: "verify_step",
                status: verification.passed ? "completed" : verification.shouldInterrupt ? "waiting_human" : "failed",
                skillName: state.currentSkill ?? undefined,
                timestamp: nowIso(),
                details: { ...verification },
            }),
        };
    };
}
//# sourceMappingURL=verify_step.js.map