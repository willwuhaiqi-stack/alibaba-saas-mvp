import { nowIso } from "@browser-brain/shared";
import { appendStepRecord } from "./state";
export function applyHumanDecision(state, decision) {
    const note = decision.note ?? null;
    if (decision.decision === "approved") {
        return {
            ...state,
            status: "running",
            needsHumanApproval: false,
            humanDecision: "approved",
            humanDecisionAt: nowIso(),
            humanDecisionNote: note,
            pendingHumanReason: null,
            stepRecords: appendStepRecord(state, {
                stepId: state.currentStep?.stepId ?? "unknown-step",
                nodeName: "interrupt_for_human",
                status: "completed",
                skillName: state.currentSkill ?? undefined,
                timestamp: nowIso(),
                details: {
                    decision: "approved",
                    note,
                    resumeNode: state.resumeNode,
                },
            }),
        };
    }
    return {
        ...state,
        status: "failed",
        needsHumanApproval: false,
        humanDecision: "rejected",
        humanDecisionAt: nowIso(),
        humanDecisionNote: note,
        pendingHumanReason: null,
        resumeNode: "finalize",
        error: {
            code: "HUMAN_REJECTED",
            message: note ?? "Execution rejected during human approval.",
        },
        stepRecords: appendStepRecord(state, {
            stepId: state.currentStep?.stepId ?? "unknown-step",
            nodeName: "interrupt_for_human",
            status: "failed",
            skillName: state.currentSkill ?? undefined,
            timestamp: nowIso(),
            details: {
                decision: "rejected",
                note,
            },
        }),
    };
}
//# sourceMappingURL=human.js.map