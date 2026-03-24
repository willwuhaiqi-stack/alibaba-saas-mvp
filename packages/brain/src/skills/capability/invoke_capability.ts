import { z } from "zod";

import { nowIso, type ActionResult, type CapabilityInvocationStepContract } from "@browser-brain/shared";

import type { SkillDefinition } from "../base";

const invokeCapabilityInputSchema = z.object({
  capabilityInvocation: z.object({
    capabilityId: z.string().min(1),
    operation: z.string().min(1),
    target: z.string().min(1),
    payload: z.record(z.unknown()),
    constraints: z.array(z.string().min(1)),
    expectedResult: z.string().min(1),
    verifierHints: z.array(z.string().min(1)),
    approvalRequirement: z.enum(["none", "human_before_execute"]),
    selectionReason: z.string().min(1),
  }),
});

function buildFailureResult(stepId: string, message: string): ActionResult {
  const startedAt = nowIso();
  return {
    stepId,
    skillName: "invoke_capability",
    status: "failed",
    summary: message,
    data: {
      errorType: "invalid_capability_invocation_input",
    },
    artifacts: [],
    startedAt,
    completedAt: nowIso(),
    durationMs: 0,
    error: {
      code: "INVALID_CAPABILITY_INVOCATION_INPUT",
      message,
    },
  };
}

export const invokeCapabilitySkill: SkillDefinition = {
  skillName: "invoke_capability",
  description: "Invoke a registered capability through the platform capability contract.",
  inputSchema: invokeCapabilityInputSchema,
  outputSchema: z.object({}).passthrough(),
  riskLevel: "read_only",
  readOnly: true,
  retryPolicy: {
    maxAttempts: 1,
  },
  async execute(input, context) {
    const startedAt = nowIso();
    const contract = (input.capabilityInvocation ?? null) as CapabilityInvocationStepContract | null;
    if (!contract) {
      return buildFailureResult(context.state.currentStep?.stepId ?? "invoke-capability", "Capability invocation contract is missing.");
    }

    const invocation = await context.capabilityInvoker.invoke(contract, {
      config: context.config,
      state: context.state,
      tracer: context.tracer,
    });

    const status: ActionResult["status"] =
      invocation.status === "success"
        ? "success"
        : invocation.status === "blocked"
          ? "blocked"
          : "failed";

    return {
      stepId: context.state.currentStep?.stepId ?? `step-${contract.capabilityId}`,
      skillName: "invoke_capability",
      status,
      summary: invocation.verification.reason,
      data: {
        capabilityInvocationResult: invocation,
        capabilityId: invocation.capabilityId,
        operation: invocation.operation,
        target: contract.target,
        selectionReason: contract.selectionReason,
        invocationStatus: invocation.status,
        result: invocation.result,
        evidenceSources: invocation.evidence.sources,
        evidenceSummary: invocation.evidence.summary,
        adapterDebug: invocation.evidence.debug ?? null,
        blockerType: invocation.blocker?.type ?? null,
        blockerSummary: invocation.blocker?.summary ?? null,
        verifierDecision: invocation.verification.decision,
        verificationReason: invocation.verification.reason,
        nextActionDecision: invocation.nextAction.decision,
        nextActionReason: invocation.nextAction.reason,
        nextActionPathId: invocation.nextAction.pathId,
      },
      artifacts: [],
      startedAt,
      completedAt: nowIso(),
      durationMs: 0,
      error:
        status === "failed"
          ? {
              code: invocation.blocker?.type ?? "CAPABILITY_INVOCATION_FAILED",
              message: invocation.verification.reason,
            }
          : undefined,
    };
  },
};
