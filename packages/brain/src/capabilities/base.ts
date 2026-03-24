import type { BrainConfig, BrainState, CapabilityInvocationResult, CapabilityInvocationStepContract, Tracer } from "@browser-brain/shared";

export interface CapabilityInvocationContext {
  config: BrainConfig;
  state: BrainState;
  tracer: Tracer;
}

export interface CapabilityInvoker {
  invoke(
    contract: CapabilityInvocationStepContract,
    context: CapabilityInvocationContext,
  ): Promise<CapabilityInvocationResult>;
}

export class UnsupportedCapabilityInvoker implements CapabilityInvoker {
  async invoke(contract: CapabilityInvocationStepContract): Promise<CapabilityInvocationResult> {
    return {
      status: "failed",
      capabilityId: contract.capabilityId,
      operation: contract.operation,
      result: {},
      evidence: {
        adapterSource: null,
        sources: [],
        summary: ["Capability invocation is not configured for this runtime."],
      },
      verification: {
        passed: false,
        reason: `Capability ${contract.capabilityId} is not configured for invocation.`,
        decision: "replan",
      },
      blocker: {
        type: "capability_invoker_unconfigured",
        summary: `Capability ${contract.capabilityId} is not configured for invocation.`,
      },
      nextAction: {
        decision: "replan",
        reason: "Configure a capability invoker before attempting this capability path.",
        pathId: null,
      },
    };
  }
}
