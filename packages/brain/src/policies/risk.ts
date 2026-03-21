import type { BrainConfig, BrainState } from "@browser-brain/shared";

export function requiresHumanApproval(state: BrainState, config: BrainConfig): boolean {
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

function hasApprovalToken(state: BrainState): boolean {
  return (state.taskSpec.approvalTokens ?? []).includes(state.currentStep?.stepId ?? "");
}

