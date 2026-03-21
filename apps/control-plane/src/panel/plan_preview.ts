import { existsSync } from "node:fs";
import path from "node:path";

import { LiteLLMRouter, resolveModelCandidates } from "@browser-brain/model-gateway";
import { LangfuseTracer } from "@browser-brain/observability";
import { taskSpecSchema, type BrainConfig } from "@browser-brain/shared";
import { PlannerService } from "../../../../packages/brain/src/planner/planner_service";

import { loadTaskSpec } from "../runs/load_task";
import { createTaskFilePreviewScope, createTaskPayloadPreviewScope, issuePreviewToken } from "./preview_token_store";

interface PlanPreviewRequest {
  taskFile?: string;
  taskPayload?: unknown;
}

function resolvePreviewInput(config: BrainConfig, request: PlanPreviewRequest) {
  const taskFileInput = request.taskFile?.trim() ?? "";
  const hasTaskFile = taskFileInput.length > 0;
  const hasTaskPayload = request.taskPayload !== undefined;

  if (hasTaskFile === hasTaskPayload) {
    throw new Error("Provide exactly one of taskFile or taskPayload.");
  }

  if (hasTaskFile) {
    const taskFile = path.isAbsolute(taskFileInput)
      ? taskFileInput
      : path.resolve(config.app.rootDir, taskFileInput);

    if (!existsSync(taskFile)) {
      throw new Error(`Task file was not found: ${request.taskFile}`);
    }

    return {
      taskSpecPromise: loadTaskSpec(taskFile, config.app.rootDir),
      taskFile,
      previewScopeKey: createTaskFilePreviewScope(taskFile),
    };
  }

  const payloadResult = taskSpecSchema.safeParse(request.taskPayload);
  if (!payloadResult.success) {
    const issueSummary = payloadResult.error.issues
      .slice(0, 3)
      .map((issue) => `${issue.path.join(".") || "taskPayload"}: ${issue.message}`)
      .join("; ");
    throw new Error(`taskPayload is invalid: ${issueSummary}`);
  }

  return {
    taskSpecPromise: Promise.resolve(payloadResult.data),
    taskFile: null,
    previewScopeKey: createTaskPayloadPreviewScope(payloadResult.data),
  };
}

export async function buildPlanPreview(config: BrainConfig, request: PlanPreviewRequest) {
  const previewInput = resolvePreviewInput(config, request);
  const tracer = new LangfuseTracer(config);
  const router = new LiteLLMRouter(config, tracer);
  const planner = new PlannerService(config, router);
  const taskSpec = await previewInput.taskSpecPromise;
  const previewRunId = `plan-preview-${taskSpec.taskId}-${Date.now()}`;
  const steps = await planner.buildPlan(taskSpec, previewRunId);
  const plannerCandidate = resolveModelCandidates(config, "planner_model")[0];
  const previewTokenRecord = issuePreviewToken(previewInput.previewScopeKey);

  await tracer.flush();

  return {
    plannerProvider: plannerCandidate?.provider ?? null,
    plannerModel: plannerCandidate?.model ?? null,
    plannerMode: plannerCandidate?.runtimeMode ?? null,
    previewToken: previewTokenRecord.token,
    taskSummary: {
      taskId: taskSpec.taskId,
      title: taskSpec.title,
      goal: taskSpec.goal,
      mode: taskSpec.mode,
      taskFile: previewInput.taskFile,
    },
    planSteps: steps.map((step, index) => ({
      stepIndex: index + 1,
      title: step.title,
      kind: step.riskLevel,
      tool: step.skillName,
      summary: step.intent || step.expectedOutcome || step.title,
    })),
  };
}
