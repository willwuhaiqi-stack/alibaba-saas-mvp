import { nowIso } from "@browser-brain/shared";
import { appendStepRecord } from "../state";
export function createPlanNode(runtime) {
    return async function planNode(state) {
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
                },
            }),
        };
    };
}
//# sourceMappingURL=plan.js.map