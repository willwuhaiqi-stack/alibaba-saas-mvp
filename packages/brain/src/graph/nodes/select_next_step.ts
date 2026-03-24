import { nowIso, type BrainState } from "@browser-brain/shared";

import { requiresHumanApproval } from "../../policies/risk";
import type { BrainRuntime } from "../runtime";
import { appendStepRecord } from "../state";

export function createSelectNextStepNode(runtime: BrainRuntime) {
  return async function selectNextStepNode(state: BrainState): Promise<Partial<BrainState>> {
    const nextStep = state.stepQueue[state.currentStepIndex] ?? null;
    const approvalRequired = nextStep
      ? requiresHumanApproval(
          {
            ...state,
            currentStep: nextStep,
          },
          runtime.config,
        )
      : false;

    return {
      currentStep: nextStep,
      currentSkill: nextStep?.skillName ?? null,
      riskLevel: nextStep?.riskLevel ?? "read_only",
      needsHumanApproval: approvalRequired,
      pendingHumanReason: approvalRequired ? `Risk policy blocked ${nextStep?.skillName}.` : null,
      resumeNode: nextStep ? "execute_skill" : "finalize",
      stepRecords: appendStepRecord(state, {
        stepId: nextStep?.stepId ?? "finalize",
        nodeName: "select_next_step",
        status: "completed",
        skillName: nextStep?.skillName,
        timestamp: nowIso(),
        details: {
          selectedStep: nextStep?.title ?? null,
          approvalRequired,
          stepType: nextStep?.stepType ?? "skill",
          selectedCapabilityId: nextStep?.capabilityInvocation?.capabilityId ?? null,
          selectedOperation: nextStep?.capabilityInvocation?.operation ?? null,
          selectionReason: nextStep?.capabilityInvocation?.selectionReason ?? null,
          approvalRequirement: nextStep?.capabilityInvocation?.approvalRequirement ?? null,
        },
      }),
    };
  };
}
