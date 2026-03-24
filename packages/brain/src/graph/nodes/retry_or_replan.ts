import { nowIso, type BrainState } from "@browser-brain/shared";

import { appendStepRecord } from "../state";

export function createRetryOrReplanNode(runtime: { config: { execution: { maxRetriesPerStep: number } } }) {
  return async function retryOrReplanNode(state: BrainState): Promise<Partial<BrainState>> {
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

    if (state.verificationResult.errorType === "no_keyword_match") {
      const nextStepIndex = state.currentStepIndex + 1;
      return {
        retryCount: 0,
        currentStepIndex: nextStepIndex,
        currentStep: null,
        currentSkill: null,
        resumeNode: nextStepIndex >= state.stepQueue.length ? "finalize" : "select_next_step",
        stepRecords: appendStepRecord(state, {
          stepId: state.currentStep?.stepId ?? "unknown-step",
          nodeName: "retry_or_replan",
          status: "completed",
          skillName: state.currentSkill ?? undefined,
          timestamp: nowIso(),
          details: {
            action: "skip_to_next_step",
            reason: state.verificationResult.reason,
          },
        }),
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
