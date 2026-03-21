import { nowIso } from "@browser-brain/shared";
import { appendStepRecord } from "../state";
export function createRetryOrReplanNode(runtime) {
    return async function retryOrReplanNode(state) {
        if (!state.verificationResult) {
            return {
                status: "failed",
                resumeNode: "finalize",
                error: {
                    code: "MISSING_VERIFICATION",
                    message: "No verification result was available for retry_or_replan.",
                },
            };
        }
        if (state.verificationResult.shouldReplan) {
            return {
                retryCount: 0,
                currentStep: null,
                currentSkill: null,
                resumeNode: "plan",
                stepRecords: appendStepRecord(state, {
                    stepId: state.currentStep?.stepId ?? "unknown-step",
                    nodeName: "retry_or_replan",
                    status: "completed",
                    skillName: state.currentSkill ?? undefined,
                    timestamp: nowIso(),
                    details: {
                        action: "replan",
                        nextHint: state.verificationResult.nextHint,
                    },
                }),
            };
        }
        if (state.verificationResult.shouldRetry && state.retryCount < runtime.config.execution.maxRetriesPerStep) {
            return {
                retryCount: state.retryCount + 1,
                needsHumanApproval: false,
                pendingHumanReason: null,
                resumeNode: "execute_skill",
                stepRecords: appendStepRecord(state, {
                    stepId: state.currentStep?.stepId ?? "unknown-step",
                    nodeName: "retry_or_replan",
                    status: "completed",
                    skillName: state.currentSkill ?? undefined,
                    timestamp: nowIso(),
                    details: {
                        action: "retry",
                        retryCount: state.retryCount + 1,
                    },
                }),
            };
        }
        return {
            status: "failed",
            resumeNode: "finalize",
            error: {
                code: "STEP_FAILED",
                message: state.verificationResult.reason,
            },
            stepRecords: appendStepRecord(state, {
                stepId: state.currentStep?.stepId ?? "unknown-step",
                nodeName: "retry_or_replan",
                status: "failed",
                skillName: state.currentSkill ?? undefined,
                timestamp: nowIso(),
                details: {
                    action: "fail",
                },
            }),
        };
    };
}
//# sourceMappingURL=retry_or_replan.js.map