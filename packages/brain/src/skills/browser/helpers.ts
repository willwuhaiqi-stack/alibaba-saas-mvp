import {
  actionResultSchema,
  BrowserWorkerError,
  type ActionArtifact,
  type ActionResult,
  type BrainState,
  type SkillName,
} from "@browser-brain/shared";

import type { SkillExecutionContext } from "../base";

function timestamp(): string {
  return new Date().toISOString();
}

function timestampAt(value: number): string {
  return new Date(value).toISOString();
}

export function buildActionResult(
  state: BrainState,
  skillName: SkillName,
  summary: string,
  data: Record<string, unknown>,
  artifacts: ActionArtifact[],
  startedAtMs = Date.now(),
): ActionResult {
  const completedAtMs = Date.now();
  return actionResultSchema.parse({
    stepId: state.currentStep?.stepId ?? "unknown-step",
    skillName,
    status: "success",
    summary,
    data,
    artifacts,
    startedAt: timestampAt(startedAtMs),
    completedAt: timestampAt(completedAtMs),
    durationMs: Math.max(0, completedAtMs - startedAtMs),
  });
}

export function buildFailedActionResult(
  state: BrainState,
  skillName: SkillName,
  error: Error,
  startedAtMs = Date.now(),
): ActionResult {
  const completedAtMs = Date.now();
  return actionResultSchema.parse({
    stepId: state.currentStep?.stepId ?? "unknown-step",
    skillName,
    status: "failed",
    summary: error.message,
    artifacts: [],
    startedAt: timestampAt(startedAtMs),
    completedAt: timestampAt(completedAtMs),
    durationMs: Math.max(0, completedAtMs - startedAtMs),
    error: {
      code: error.name || "SKILL_ERROR",
      message: error.message,
    },
  });
}

export function buildBlockedActionResult(
  state: BrainState,
  skillName: SkillName,
  message: string,
  startedAtMs = Date.now(),
): ActionResult {
  const completedAtMs = Date.now();
  return actionResultSchema.parse({
    stepId: state.currentStep?.stepId ?? "unknown-step",
    skillName,
    status: "blocked",
    summary: message,
    artifacts: [],
    startedAt: timestampAt(startedAtMs),
    completedAt: timestampAt(completedAtMs),
    durationMs: Math.max(0, completedAtMs - startedAtMs),
    error: {
      code: "ACTION_BLOCKED",
      message,
    },
  });
}

export function assertAllowedUrl(state: BrainState, targetUrl: string): void {
  const url = new URL(targetUrl);
  const allowedDomains = state.taskSpec.allowedDomains;

  if (url.protocol === "file:") {
    if (!allowedDomains.includes("file")) {
      throw new BrowserWorkerError(`Blocked navigation to ${targetUrl}: file URLs are not allowed by task policy.`);
    }
    return;
  }

  const host = url.hostname;
  const allowed = allowedDomains.some((allowedDomain) => host === allowedDomain || host.endsWith(`.${allowedDomain}`));
  if (!allowed) {
    throw new BrowserWorkerError(`Blocked navigation to ${targetUrl}: domain ${host} is not in the allowed list.`, {
      host,
      allowedDomains,
    });
  }
}

export async function withBrowserSpan<T>(
  context: SkillExecutionContext,
  skillName: SkillName,
  operationName: "observe" | "extract" | "act",
  input: Record<string, unknown>,
  operation: () => Promise<T>,
): Promise<T> {
  const startedAtMs = Date.now();
  const span = await context.tracer.startSpan(operationName, {
    taskId: context.state.taskId,
    runId: context.state.runId,
    stepId: context.state.currentStep?.stepId,
    nodeName: "execute_skill",
    skillName,
    promptVersion: context.config.langfuse.promptVersion,
  }, input);

  try {
    const result = await operation();
    await span.end({
      success: true,
      latency_ms: Date.now() - startedAtMs,
    });
    return result;
  } catch (error) {
    await span.end({
      success: false,
      error: (error as Error).message,
      latency_ms: Date.now() - startedAtMs,
    });
    throw error;
  }
}
