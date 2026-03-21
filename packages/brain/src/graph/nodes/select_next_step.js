import { nowIso } from "@browser-brain/shared";
import { requiresHumanApproval } from "../../policies/risk";
import { appendStepRecord } from "../state";
export function createSelectNextStepNode(runtime) {
    return async function selectNextStepNode(state) {
        const nextStep = state.stepQueue[state.currentStepIndex] ?? null;
        const approvalRequired = nextStep
            ? requiresHumanApproval({
                ...state,
                currentStep: nextStep,
            }, runtime.config)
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
                },
            }),
        };
    };
}
//# sourceMappingURL=select_next_step.js.map