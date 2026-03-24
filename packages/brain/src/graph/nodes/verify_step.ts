import { nowIso, type BrainState } from "@browser-brain/shared";

import type { BrainRuntime } from "../runtime";
import { appendStepRecord } from "../state";

export function createVerifyStepNode(runtime: BrainRuntime) {
  return async function verifyStepNode(state: BrainState): Promise<Partial<BrainState>> {
    const verification = await runtime.verifier.verify(state);
    const bridgeDecision = verification.passed
      ? "finalize"
      : verification.shouldInterrupt
        ? "await_human_approval"
        : verification.shouldRetry
          ? "retry"
          : "replan";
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
        details: {
          ...verification,
          stepType: state.currentStep?.stepType ?? "skill",
          capabilityId:
            typeof state.lastActionResult?.data?.capabilityId === "string"
              ? state.lastActionResult.data.capabilityId
              : state.currentStep?.capabilityInvocation?.capabilityId,
          operation:
            typeof state.lastActionResult?.data?.operation === "string"
              ? state.lastActionResult.data.operation
              : state.currentStep?.capabilityInvocation?.operation,
          selectionReason: state.currentStep?.capabilityInvocation?.selectionReason ?? null,
          invocationStatus:
            typeof state.lastActionResult?.data?.invocationStatus === "string"
              ? state.lastActionResult.data.invocationStatus
              : null,
          verifierDecision:
            typeof state.lastActionResult?.data?.verifierDecision === "string"
              ? state.lastActionResult.data.verifierDecision
              : null,
          bridgeDecision,
          nextActionDecision:
            typeof state.lastActionResult?.data?.nextActionDecision === "string"
              ? state.lastActionResult.data.nextActionDecision
              : null,
          nextActionReason:
            typeof state.lastActionResult?.data?.nextActionReason === "string"
              ? state.lastActionResult.data.nextActionReason
              : null,
        },
      }),
    };
  };
}
