import { resolveModelCandidates } from "@browser-brain/model-gateway";
import { LangfuseTracer } from "@browser-brain/observability";
import type { BrainConfig } from "@browser-brain/shared";

import { understandNaturalLanguageTaskWithProvider } from "../runs/task_understanding";

interface TaskDraftRequest {
  taskPrompt?: string;
}

function isDraftablePrompt(taskPrompt: string): boolean {
  if (taskPrompt.length < 12) {
    return false;
  }

  return /page|site|url|form|table|search|read|observe|verify|summar|report|open|browser|页面|网址|表单|表格|搜索|读取|观察|验证|摘要|报告|打开/i.test(taskPrompt);
}

export async function buildTaskDraft(config: BrainConfig, request: TaskDraftRequest) {
  const taskPrompt = request.taskPrompt?.trim() ?? "";
  if (!taskPrompt) {
    throw new Error("taskPrompt must not be empty.");
  }

  if (!isDraftablePrompt(taskPrompt)) {
    throw new Error("taskPrompt is too vague to draft safely.");
  }

  const tracer = new LangfuseTracer(config);
  const runId = `task-draft-${Date.now()}`;
  const taskPayloadDraft = await understandNaturalLanguageTaskWithProvider(taskPrompt, config, tracer, {
    runId,
    taskId: "task-draft",
  });
  const plannerCandidate = resolveModelCandidates(config, "planner_model")[0];

  await tracer.flush();

  return {
    draftProvider: plannerCandidate?.provider ?? null,
    draftModel: plannerCandidate?.model ?? null,
    draftMode: plannerCandidate?.runtimeMode ?? null,
    taskPayloadDraft,
  };
}
