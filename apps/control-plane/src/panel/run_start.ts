import { existsSync } from "node:fs";
import path from "node:path";

import { resolveModelCandidates } from "@browser-brain/model-gateway";
import { taskSpecSchema, type BrainConfig, type TaskSpec } from "@browser-brain/shared";

import { runTask } from "../api/run_task";
import { writeRunReport } from "../reports/write_report";
import { loadTaskSpec } from "../runs/load_task";
import { createTaskFilePreviewScope, createTaskPayloadPreviewScope, validatePreviewToken } from "./preview_token_store";
import { getRunStatus } from "./run_status";

interface RunStartRequest {
  taskFile?: string;
  taskPayload?: unknown;
  previewToken?: string;
}

export async function startPanelRun(config: BrainConfig, request: RunStartRequest) {
  const taskFileInput = request.taskFile?.trim() ?? "";
  const hasTaskFile = taskFileInput.length > 0;
  const hasTaskPayload = request.taskPayload !== undefined;

  if (hasTaskFile === hasTaskPayload) {
    throw new Error("Provide exactly one of taskFile or taskPayload.");
  }

  let taskFile: string | null = null;
  let taskSpecPromise: Promise<TaskSpec>;
  let previewScopeKey: string;
  let previewSubjectLabel: string;

  if (hasTaskFile) {
    taskFile = path.isAbsolute(taskFileInput)
      ? taskFileInput
      : path.resolve(config.app.rootDir, taskFileInput);

    if (!existsSync(taskFile)) {
      throw new Error(`Task file was not found: ${request.taskFile}`);
    }

    taskSpecPromise = loadTaskSpec(taskFile, config.app.rootDir);
    previewScopeKey = createTaskFilePreviewScope(taskFile);
    previewSubjectLabel = `taskFile: ${taskFile}`;
  } else {
    const payloadResult = taskSpecSchema.safeParse(request.taskPayload);
    if (!payloadResult.success) {
      const issueSummary = payloadResult.error.issues
        .slice(0, 3)
        .map((issue) => `${issue.path.join(".") || "taskPayload"}: ${issue.message}`)
        .join("; ");
      throw new Error(`taskPayload is invalid: ${issueSummary}`);
    }

    taskSpecPromise = Promise.resolve(payloadResult.data);
    previewScopeKey = createTaskPayloadPreviewScope(payloadResult.data);
    previewSubjectLabel = "taskPayload";
  }

  const previewValidation = validatePreviewToken(previewScopeKey, request.previewToken, previewSubjectLabel);
  if (!previewValidation.ok) {
    throw new Error(previewValidation.message);
  }

  const startedAt = new Date().toISOString();
  const taskSpec = await taskSpecPromise;
  const state = await runTask(config, taskSpec);
  await writeRunReport(config.app.reportsDir, state);

  const runStatus = getRunStatus(config, state.runId);
  const plannerCandidate = resolveModelCandidates(config, "planner_model")[0];

  return {
    runId: state.runId,
    status: runStatus?.status ?? state.finalReport?.status ?? state.status,
    taskFile,
    startedAt: runStatus?.startedAt ?? startedAt,
    provider: runStatus?.provider ?? plannerCandidate?.provider ?? null,
    model: runStatus?.model ?? plannerCandidate?.model ?? null,
  };
}
