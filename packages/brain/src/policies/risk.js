export function requiresHumanApproval(state, config) {
    if (!state.currentStep) {
        return false;
    }
    if (state.currentStep.riskLevel === "high_risk_write") {
        return !config.execution.autoApproveHighRisk && !hasApprovalToken(state);
    }
    if (state.currentStep.riskLevel === "low_risk_write") {
        return !config.execution.autoApproveLowRisk && !hasApprovalToken(state);
    }
    return false;
}
function hasApprovalToken(state) {
    return (state.taskSpec.approvalTokens ?? []).includes(state.currentStep?.stepId ?? "");
}
//# sourceMappingURL=risk.js.map