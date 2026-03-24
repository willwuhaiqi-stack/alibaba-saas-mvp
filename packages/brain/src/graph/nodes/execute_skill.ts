import { nowIso, type BrainState } from "@browser-brain/shared";

import type { BrainRuntime } from "../runtime";
import { appendStepRecord } from "../state";

export function createExecuteSkillNode(runtime: BrainRuntime) {
  return async function executeSkillNode(state: BrainState): Promise<Partial<BrainState>> {
    if (!state.currentStep || !state.currentSkill) {
      return {
        status: "failed",
        error: {
          code: "MISSING_CURRENT_STEP",
          message: "No current step selected before execute_skill.",
        },
      };
    }

    const skillInput =
      state.currentStep.stepType === "capability_invocation" && state.currentStep.capabilityInvocation
        ? {
            capabilityInvocation: state.currentStep.capabilityInvocation,
          }
        : state.currentStep.input;

    const result = await runtime.skills.execute(state.currentSkill, skillInput, {
      config: runtime.config,
      state,
      worker: runtime.worker,
      gateway: runtime.gateway,
      tracer: runtime.tracer,
      capabilityInvoker: runtime.capabilityInvoker,
    });
    const browserSession = await runtime.worker.getSessionInfo().catch(() => state.browserSession);

    const data = result.data ?? {};
    const perception = "perception" in data ? (data.perception as BrainState["lastPerception"]) : state.lastPerception;
    const currentUrl =
      typeof data.url === "string"
        ? data.url
        : perception?.url ?? state.currentUrl;

    return {
      currentUrl,
      browserSession: browserSession ?? null,
      lastPerception: perception ?? state.lastPerception,
      lastActionResult: result,
      resumeNode: "verify_step",
      artifacts: [...state.artifacts, ...result.artifacts],
      stepRecords: appendStepRecord(state, {
        stepId: state.currentStep.stepId,
        nodeName: "execute_skill",
        status: result.status === "success" ? "completed" : "failed",
        skillName: state.currentSkill,
        timestamp: nowIso(),
        details: {
          summary: result.summary,
          stepType: state.currentStep.stepType ?? "skill",
          browserProfileId: browserSession?.profileId,
          url: currentUrl,
          pageKind: typeof data.pageKind === "string" ? data.pageKind : undefined,
          pageLabel: typeof data.pageLabel === "string" ? data.pageLabel : undefined,
          finalSummary: typeof data.finalSummary === "string" ? data.finalSummary : undefined,
          visibleRowCount: typeof data.visibleRowCount === "number" ? data.visibleRowCount : undefined,
          columnHeaders: Array.isArray(data.columnHeaders) ? data.columnHeaders : undefined,
          items: Array.isArray(data.items) ? data.items : undefined,
          metrics: Array.isArray(data.metrics) ? data.metrics : undefined,
          keySignals: Array.isArray(data.keySignals) ? data.keySignals : undefined,
          capabilityId: typeof data.capabilityId === "string" ? data.capabilityId : state.currentStep.capabilityInvocation?.capabilityId,
          operation: typeof data.operation === "string" ? data.operation : state.currentStep.capabilityInvocation?.operation,
          target:
            typeof state.currentStep.capabilityInvocation?.target === "string"
              ? state.currentStep.capabilityInvocation.target
              : undefined,
          selectionReason:
            typeof state.currentStep.capabilityInvocation?.selectionReason === "string"
              ? state.currentStep.capabilityInvocation.selectionReason
              : undefined,
          invocationStatus: typeof data.invocationStatus === "string" ? data.invocationStatus : undefined,
          verifierDecision: typeof data.verifierDecision === "string" ? data.verifierDecision : undefined,
          nextActionDecision: typeof data.nextActionDecision === "string" ? data.nextActionDecision : undefined,
          nextActionReason: typeof data.nextActionReason === "string" ? data.nextActionReason : undefined,
          nextActionPathId: typeof data.nextActionPathId === "string" ? data.nextActionPathId : undefined,
          blockerType: typeof data.blockerType === "string" ? data.blockerType : undefined,
          blockerSummary: typeof data.blockerSummary === "string" ? data.blockerSummary : undefined,
          result:
            data.result && typeof data.result === "object" && !Array.isArray(data.result)
              ? (data.result as Record<string, unknown>)
              : undefined,
          evidenceSummary: Array.isArray(data.evidenceSummary) ? data.evidenceSummary : undefined,
          evidenceSources: Array.isArray(data.evidenceSources) ? data.evidenceSources : undefined,
          adapterDebug:
            data.adapterDebug && typeof data.adapterDebug === "object" && !Array.isArray(data.adapterDebug)
              ? (data.adapterDebug as Record<string, unknown>)
              : undefined,
        },
      }),
    };
  };
}
