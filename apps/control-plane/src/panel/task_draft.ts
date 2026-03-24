import { resolveModelCandidates } from "@browser-brain/model-gateway";
import { LangfuseTracer } from "@browser-brain/observability";
import type { BrainConfig } from "@browser-brain/shared";

import {
  isConcreteBrowserTaskPrompt,
  understandNaturalLanguageTask,
  understandNaturalLanguageTaskWithProvider,
} from "../runs/task_understanding";

interface TaskDraftRequest {
  taskPrompt?: string;
}

function isDraftablePrompt(taskPrompt: string): boolean {
  return isConcreteBrowserTaskPrompt(taskPrompt);
}

function looksLikeNewsHeadlinePrompt(taskPrompt: string): boolean {
  const prompt = taskPrompt.toLowerCase();
  return /163|网易/.test(prompt) &&
    /首页|home\s?page|homepage/.test(prompt) &&
    /news|headline|headlines|新闻|头条|标题/.test(prompt) &&
    /3|三/.test(prompt);
}

function shouldPreferDeterministicDraft(taskPrompt: string, providerDraft: ReturnType<typeof understandNaturalLanguageTask>): boolean {
  const combinedDraft = `${providerDraft.title} ${providerDraft.goal} ${providerDraft.expectedOutcome}`.toLowerCase();
  const wantsNewsHeadlines = looksLikeNewsHeadlinePrompt(taskPrompt);
  const providerUsesTable = (providerDraft.preferredSkills ?? []).includes("read_table");
  const providerUsesSearchKeyword = (providerDraft.preferredSkills ?? []).includes("search_keyword");
  const providerUsesGenericListingKeywords = (providerDraft.searchKeywords ?? []).some((keyword) =>
    /^(163|163\.com|网易|首页|新闻|头条|新闻标题|主要新闻)$/i.test(keyword.trim()),
  );
  const providerTitleTooGeneric = providerDraft.title.trim().length < 10;
  const providerLooksLikeMailOrVipDrift =
    /mail\.163\.com|email|mail|vip|service/.test(`${providerDraft.startUrl} ${combinedDraft}`.toLowerCase()) ||
    (providerDraft.searchKeywords ?? []).some((keyword) => /\bmail\b|email|vip|邮箱|服务/.test(keyword.toLowerCase()));

  if (wantsNewsHeadlines && !/news|headline|headlines|新闻|头条|标题/.test(combinedDraft)) {
    return true;
  }

  if (
    wantsNewsHeadlines &&
    (providerUsesTable || providerUsesSearchKeyword || providerUsesGenericListingKeywords || providerTitleTooGeneric || providerLooksLikeMailOrVipDrift)
  ) {
    return true;
  }

  return false;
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
  const deterministicDraft = understandNaturalLanguageTask(taskPrompt);
  const providerDraft = await understandNaturalLanguageTaskWithProvider(taskPrompt, config, tracer, {
    runId,
    taskId: "task-draft",
  }).catch(() => deterministicDraft);
  const taskPayloadDraft = shouldPreferDeterministicDraft(taskPrompt, providerDraft) ? deterministicDraft : providerDraft;
  const plannerCandidate = resolveModelCandidates(config, "planner_model")[0];

  await tracer.flush();

  return {
    draftProvider: plannerCandidate?.provider ?? null,
    draftModel: plannerCandidate?.model ?? null,
    draftMode: plannerCandidate?.runtimeMode ?? null,
    taskPayloadDraft,
  };
}
