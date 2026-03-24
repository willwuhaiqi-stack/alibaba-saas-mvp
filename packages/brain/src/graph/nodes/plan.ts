import { nowIso, type BrainState } from "@browser-brain/shared";

import type { BrainRuntime } from "../runtime";
import { appendStepRecord } from "../state";

export function createPlanNode(runtime: BrainRuntime) {
  return async function planNode(state: BrainState): Promise<Partial<BrainState>> {
    const steps = await runtime.planner.buildPlan(state.taskSpec, state.runId);
    return {
      stepQueue: steps,
      currentStepIndex: 0,
      currentStep: null,
      currentSkill: null,
      resumeNode: "select_next_step",
      stepRecords: appendStepRecord(state, {
        stepId: "plan",
        nodeName: "plan",
        status: "completed",
        timestamp: nowIso(),
        details: {
          stepCount: steps.length,
          skills: steps.map((step) => step.skillName),
          stepTypes: steps.map((step) => step.stepType ?? "skill"),
          capabilitySelections: steps
            .filter((step) => step.stepType === "capability_invocation" && step.capabilityInvocation)
            .map((step) => ({
              capabilityId: step.capabilityInvocation?.capabilityId,
              operation: step.capabilityInvocation?.operation,
              selectionReason: step.capabilityInvocation?.selectionReason,
            })),
        },
      }),
    };
  };
}
