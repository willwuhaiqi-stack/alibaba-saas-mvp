import path from "node:path";
import { fileURLToPath } from "node:url";

import { loadBrainConfig, taskSpecSchema } from "@browser-brain/shared";
import { describe, expect, it, vi } from "vitest";

const { mockedUnderstandTask, mockedFlush } = vi.hoisted(() => ({
  mockedUnderstandTask: vi.fn(),
  mockedFlush: vi.fn(),
}));

vi.mock("../src/runs/task_understanding", () => ({
  understandNaturalLanguageTaskWithProvider: mockedUnderstandTask,
}));

vi.mock("@browser-brain/observability", () => ({
  LangfuseTracer: class {
    async flush() {
      return mockedFlush();
    }
  },
}));

import { buildTaskDraft } from "../src/panel/task_draft";

function createPanelTestConfig() {
  const currentFile = fileURLToPath(import.meta.url);
  const workspaceRoot = path.resolve(path.dirname(currentFile), "../../..");
  return loadBrainConfig(workspaceRoot);
}

describe("panel task draft", () => {
  it("returns a validated taskPayloadDraft for a valid taskPrompt", async () => {
    mockedUnderstandTask.mockResolvedValueOnce({
      taskId: "draft-task",
      title: "Draft task",
      goal: "Open the target page and summarize findings.",
      startUrl: "https://example.com",
      allowedDomains: ["example.com"],
      expectedOutcome: "A readonly summary report.",
      expectedOutput: "A summary report.",
      mode: "read_only",
      preferredSkills: ["open_page", "observe_page", "summarize_findings"],
    });

    const result = await buildTaskDraft(createPanelTestConfig(), {
      taskPrompt: "Open the target page, observe it, and summarize findings.",
    });

    expect(taskSpecSchema.parse(result.taskPayloadDraft)).toMatchObject({
      taskId: "draft-task",
      title: "Draft task",
      mode: "read_only",
    });
    expect(result.draftProvider).toBeTruthy();
    expect(mockedFlush).toHaveBeenCalledTimes(1);
  });

  it("fails clearly for empty or too-vague taskPrompt", async () => {
    await expect(buildTaskDraft(createPanelTestConfig(), { taskPrompt: "" })).rejects.toThrow("taskPrompt must not be empty.");
    await expect(buildTaskDraft(createPanelTestConfig(), { taskPrompt: "帮我弄一下" })).rejects.toThrow("taskPrompt is too vague to draft safely.");
  });
});
