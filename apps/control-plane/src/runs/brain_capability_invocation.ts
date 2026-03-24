import type {
  BrainConfig,
  CapabilityInvocationResult,
  CapabilityInvocationStepContract,
  Tracer,
} from "@browser-brain/shared";
import type { CapabilityInvocationContext, CapabilityInvoker } from "../../../../packages/brain/src/capabilities/base";

import { executeBackofficeOperationCapabilityV1 } from "./backoffice_operation_capability";

interface OperationCapabilitySummaryLike {
  capabilityId: string;
  capabilityType: string;
  moduleName: string;
  pageSurface: string;
  adapterSource: string;
  currentState: string;
  monitoringState: string;
  comparisonOutcome: string;
  blockerType: string;
  executionEligibility: string;
  baselineVersion: string;
  evidenceSources: string[];
  evidenceSummary: string[];
  nextEvaluationPath: {
    pathId: string;
    recommendedSurface: string;
    locatorWork: string;
    preconditionToVerify: string;
    whyThisIsMinimal: string;
  };
  guardrails: {
    readonlyOnly: boolean;
    dryRunAllowed: boolean;
    executionReadyEvaluationAllowed: boolean;
    realExecutionForbidden: boolean;
    conclusionWaiting: boolean;
    controlledReopenAllowed: boolean;
  };
  adapterContract?: Record<string, unknown> | null;
  stateEvidence?: Record<string, unknown>;
  nextStageAllowed: boolean;
  nextStageReason: string;
}

const SUPPORTED_READONLY_CAPABILITY_ID = "alibaba.data_insights.dashboard_readonly_monitor";
const SUPPORTED_TRADE_LIST_CAPABILITY_ID = "alibaba.trade_management.list_state_monitor";
const SUPPORTED_INQUIRY_LIST_CAPABILITY_ID = "alibaba.inquiry_communication.list_state_monitor";

function buildNotImplementedResult(contract: CapabilityInvocationStepContract): CapabilityInvocationResult {
  return {
    status: "blocked",
    capabilityId: contract.capabilityId,
    operation: contract.operation,
    result: {},
    evidence: {
      adapterSource: null,
      sources: [],
      summary: [`Capability ${contract.capabilityId} is not implemented by the control-plane invoker.`],
      debug: {
        selectionReason: contract.selectionReason,
      },
    },
    verification: {
      passed: false,
      reason: `Capability ${contract.capabilityId} is not implemented by the control-plane invoker.`,
      decision: "await_human_approval",
    },
    blocker: {
      type: "capability_not_implemented",
      summary: `Capability ${contract.capabilityId} is not implemented by the control-plane invoker.`,
    },
    nextAction: {
      decision: "await_human_approval",
      reason: "This capability has not been wired into the control-plane invoker yet. Keep the run paused instead of pretending it is supported.",
      pathId: null,
    },
  };
}

function buildReadonlyMonitorResult(
  contract: CapabilityInvocationStepContract,
  summary: OperationCapabilitySummaryLike,
): CapabilityInvocationResult {
  const passed =
    summary.executionEligibility === "readonly_only" &&
    (summary.currentState === "verified_readonly" || summary.currentState === "baseline_established");
  const reason = passed
    ? `Capability ${summary.capabilityId} returned ${summary.currentState} / ${summary.monitoringState} with readonly guardrails intact.`
    : `Capability ${summary.capabilityId} did not return a stable readonly-monitor state.`;

  return {
    status: passed ? "success" : "failed",
    capabilityId: contract.capabilityId,
    operation: contract.operation,
    result: {
      capabilityType: summary.capabilityType,
      moduleName: summary.moduleName,
      pageSurface: summary.pageSurface,
      currentState: summary.currentState,
      monitoringState: summary.monitoringState,
      comparisonOutcome: summary.comparisonOutcome,
      executionEligibility: summary.executionEligibility,
      baselineVersion: summary.baselineVersion,
    },
    evidence: {
      adapterSource: summary.adapterSource,
      sources: summary.evidenceSources,
      summary: summary.evidenceSummary,
      debug: {
        adapterContract: summary.adapterContract ?? null,
        stateEvidence: summary.stateEvidence ?? null,
        guardrails: summary.guardrails,
        nextStageAllowed: summary.nextStageAllowed,
        nextStageReason: summary.nextStageReason,
      },
    },
    verification: {
      passed,
      reason,
      decision: passed ? "finalize" : "replan",
    },
    blocker: passed
      ? null
      : {
          type: summary.blockerType || "readonly_monitor_not_verified",
          summary: reason,
        },
    nextAction: {
      decision: passed ? "finalize" : "replan",
      reason: passed
        ? "Finalize the run with the readonly dashboard monitoring result."
        : "Re-evaluate capability selection or inspect the dashboard readonly capability state.",
      pathId: summary.nextEvaluationPath?.pathId ?? null,
    },
  };
}

function buildListStateMonitorResult(
  contract: CapabilityInvocationStepContract,
  summary: OperationCapabilitySummaryLike,
): CapabilityInvocationResult {
  const stateEvidence = summary.stateEvidence ?? {};
  const reachabilityState =
    typeof stateEvidence.reachabilityState === "string" ? stateEvidence.reachabilityState : null;
  const surfaceState = typeof stateEvidence.surfaceState === "string" ? stateEvidence.surfaceState : null;
  const recordCount =
    typeof stateEvidence.recordCount === "number" && Number.isFinite(stateEvidence.recordCount)
      ? stateEvidence.recordCount
      : null;
  const passed =
    summary.executionEligibility === "readonly_only" &&
    summary.currentState === "list_state_verified" &&
    (reachabilityState === "reachable_but_empty" || reachabilityState === "reachable_with_data");
  const listLabel = summary.moduleName || contract.capabilityId;
  const reason = passed
    ? reachabilityState === "reachable_but_empty"
      ? `Capability ${summary.capabilityId} confirmed that the ${listLabel} list is reachable but currently empty. This is a successful readonly business-state observation, not a technical failure.`
      : `Capability ${summary.capabilityId} confirmed that the ${listLabel} list is reachable with data under readonly guardrails.`
    : `Capability ${summary.capabilityId} did not return a stable list-state monitoring result.`;

  return {
    status: passed ? "success" : "failed",
    capabilityId: contract.capabilityId,
    operation: contract.operation,
    result: {
      capabilityType: summary.capabilityType,
      moduleName: summary.moduleName,
      pageSurface: summary.pageSurface,
      currentState: summary.currentState,
      monitoringState: summary.monitoringState,
      comparisonOutcome: summary.comparisonOutcome,
      executionEligibility: summary.executionEligibility,
      baselineVersion: summary.baselineVersion,
      surfaceState,
      reachabilityState,
      verificationStatus:
        typeof stateEvidence.verificationStatus === "string" ? stateEvidence.verificationStatus : null,
      dataState: typeof stateEvidence.dataState === "string" ? stateEvidence.dataState : null,
      recordCount,
    },
    evidence: {
      adapterSource: summary.adapterSource,
      sources: summary.evidenceSources,
      summary: summary.evidenceSummary,
      debug: {
        adapterContract: summary.adapterContract ?? null,
        stateEvidence,
        guardrails: summary.guardrails,
        nextStageAllowed: summary.nextStageAllowed,
        nextStageReason: summary.nextStageReason,
      },
    },
    verification: {
      passed,
      reason,
      decision: passed ? "finalize" : "replan",
    },
    blocker: passed
      ? null
      : {
          type: summary.blockerType || "list_state_monitor_not_verified",
          summary: reason,
        },
    nextAction: {
      decision: passed ? "finalize" : "replan",
      reason: passed
        ? "Finalize the run with the readonly list-state monitoring result."
        : "Re-evaluate capability selection or inspect the list-state capability state.",
      pathId: summary.nextEvaluationPath?.pathId ?? null,
    },
  };
}

export class ControlPlaneCapabilityInvoker implements CapabilityInvoker {
  constructor(
    private readonly reportsDir: string,
    private readonly logger?: Pick<Tracer, "startSpan">,
  ) {}

  async invoke(
    contract: CapabilityInvocationStepContract,
    _context: CapabilityInvocationContext,
  ): Promise<CapabilityInvocationResult> {
    if (
      contract.capabilityId !== SUPPORTED_READONLY_CAPABILITY_ID &&
      contract.capabilityId !== SUPPORTED_TRADE_LIST_CAPABILITY_ID &&
      contract.capabilityId !== SUPPORTED_INQUIRY_LIST_CAPABILITY_ID
    ) {
      return buildNotImplementedResult(contract);
    }

    const span = await this.logger?.startSpan?.("capability_invocation_control_plane", {
      taskId: _context.state.taskId,
      runId: _context.state.runId,
      stepId: _context.state.currentStep?.stepId,
      nodeName: "capability_invocation",
      skillName: "invoke_capability",
      promptVersion: _context.config.langfuse.promptVersion,
    });

    try {
      const capabilityRun = await executeBackofficeOperationCapabilityV1(this.reportsDir, {
        runVisibility: "internal_support",
        parentBrainRunId: _context.state.runId,
        supportReason: "brain_capability_invocation",
      });
      const summary = capabilityRun.report.capabilitySummaries.find(
        (item) => item.capabilityId === contract.capabilityId,
      ) as OperationCapabilitySummaryLike | undefined;

      if (!summary) {
        const result: CapabilityInvocationResult = {
          status: "failed",
          capabilityId: contract.capabilityId,
          operation: contract.operation,
          result: {},
          evidence: {
            adapterSource: null,
            sources: [capabilityRun.reportJsonPath, capabilityRun.manifestPath],
            summary: ["Capability report was generated, but the target capability summary was missing."],
          },
          verification: {
            passed: false,
            reason: `Capability ${contract.capabilityId} was not present in the generated capability report.`,
            decision: "replan",
          },
          blocker: {
            type: "capability_summary_missing",
            summary: `Capability ${contract.capabilityId} was not present in the generated capability report.`,
          },
          nextAction: {
            decision: "replan",
            reason: "Rebuild the capability report or choose a supported capability.",
            pathId: null,
          },
        };
        await span?.end({ success: false, error: result.verification.reason });
        return result;
      }

      const result =
        contract.capabilityId === SUPPORTED_READONLY_CAPABILITY_ID
          ? buildReadonlyMonitorResult(contract, summary)
          : buildListStateMonitorResult(contract, summary);
      result.evidence.sources = Array.from(
        new Set([capabilityRun.reportJsonPath, capabilityRun.reportMarkdownPath, capabilityRun.manifestPath, ...result.evidence.sources]),
      );
      result.evidence.summary = [
        ...result.evidence.summary,
        "supportArtifactVisibility=internal_support",
        `supportArtifactManifest=${capabilityRun.manifestPath}`,
      ];
      result.evidence.debug = {
        ...(result.evidence.debug ?? {}),
        supportArtifact: {
          runVisibility: "internal_support",
          parentBrainRunId: _context.state.runId,
          supportReason: "brain_capability_invocation",
          manifestPath: capabilityRun.manifestPath,
          reportJsonPath: capabilityRun.reportJsonPath,
          reportMarkdownPath: capabilityRun.reportMarkdownPath,
        },
      };
      await span?.end({ success: result.status === "success", error: result.status === "success" ? undefined : result.verification.reason });
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await span?.end({ success: false, error: message });
      return {
        status: "failed",
        capabilityId: contract.capabilityId,
        operation: contract.operation,
        result: {},
        evidence: {
          adapterSource: null,
          sources: [],
          summary: [message],
        },
        verification: {
          passed: false,
          reason: message,
          decision: "replan",
        },
        blocker: {
          type: "capability_invocation_failed",
          summary: message,
        },
        nextAction: {
          decision: "replan",
          reason: "The control-plane capability invoker failed. Replan after inspecting the generated error.",
          pathId: null,
        },
      };
    }
  }
}

export function createControlPlaneCapabilityInvoker(config: BrainConfig): CapabilityInvoker {
  return new ControlPlaneCapabilityInvoker(config.app.reportsDir);
}
