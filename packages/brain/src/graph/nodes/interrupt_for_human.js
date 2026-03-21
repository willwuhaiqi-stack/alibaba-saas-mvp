import { nowIso } from "@browser-brain/shared";
import { appendStepRecord } from "../state";
export async function interruptForHumanNode(state) {
    return {
        status: "waiting_human",
        needsHumanApproval: true,
        humanDecision: null,
        stepRecords: appendStepRecord(state, {
            stepId: state.currentStep?.stepId ?? "unknown-step",
            nodeName: "interrupt_for_human",
            status: "waiting_human",
            skillName: state.currentSkill ?? undefined,
            timestamp: nowIso(),
            details: {
                reason: state.pendingHumanReason ?? state.verificationResult?.reason ?? "Risk policy requires human approval.",
                resumeNode: state.resumeNode,
            },
        }),
    };
}
//# sourceMappingURL=interrupt_for_human.js.map