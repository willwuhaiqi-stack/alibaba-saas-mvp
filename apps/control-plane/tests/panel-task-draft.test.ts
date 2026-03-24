import path from "node:path";
import { fileURLToPath } from "node:url";

import { loadBrainConfig, taskSpecSchema } from "@browser-brain/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockedUnderstandTask, mockedFlush } = vi.hoisted(() => ({
  mockedUnderstandTask: vi.fn(),
  mockedFlush: vi.fn(),
}));

vi.mock("../src/runs/task_understanding", async () => {
  const actual = await vi.importActual<typeof import("../src/runs/task_understanding")>("../src/runs/task_understanding");
  return {
    ...actual,
    understandNaturalLanguageTaskWithProvider: mockedUnderstandTask,
  };
});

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
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("keeps the 163 three-headlines Chinese prompt on the news-reading path when provider drifts to mail/VIP semantics", async () => {
    mockedUnderstandTask.mockResolvedValueOnce({
      taskId: "163-email-investigation-001",
      title: "Investigate 163.com Email Services Related to Query",
      goal:
        "Investigate and find information about 163.com email services, particularly any services or features related to the number 3.",
      startUrl: "https://mail.163.com",
      allowedDomains: ["163.com", "126.com", "yeah.net"],
      expectedOutcome: "Detailed information about 163.com email services and VIP tiers.",
      expectedOutput: "A structured report summarizing 163 email service findings.",
      constraints: ["Use official 163 email domains only."],
      mode: "read_only",
      preferredSkills: ["open_page", "search_keyword", "read_table", "summarize_findings"],
      searchKeywords: ["163邮箱", "163.com VIP", "163邮箱VIP3"],
    });

    const result = await buildTaskDraft(createPanelTestConfig(), {
      taskPrompt:
        "\u6253\u5f00 163.com \u9996\u9875\uff0c\u8bfb\u53d6\u5f53\u524d\u9996\u9875\u6700\u663e\u773c\u7684 3 \u6761\u65b0\u95fb\u6807\u9898\uff1b\u6bcf\u6761\u90fd\u7ed9\u51fa\u6807\u9898\u3001\u5bf9\u5e94\u94fe\u63a5\uff08\u5982\u679c\u9875\u9762\u53ef\u89c1\uff09\u3001\u4ee5\u53ca\u4e00\u53e5\u4e2d\u6587\u6458\u8981\u3002\u6574\u4e2a\u8fc7\u7a0b\u53ea\u8bfb\uff0c\u4e0d\u505a\u767b\u5f55\u3001\u4e0d\u505a\u5199\u5165\u3001\u4e0d\u70b9\u4f1a\u6539\u53d8\u72b6\u6001\u7684\u6309\u94ae\u3002",
    });

    expect(taskSpecSchema.parse(result.taskPayloadDraft)).toBeTruthy();
    expect(result.taskPayloadDraft.startUrl).toMatch(/^https:\/\/(www\.)?163\.com\/?$/);
    expect(result.taskPayloadDraft.mode).toBe("read_only");
    expect(result.taskPayloadDraft.expectedOutput?.toLowerCase()).toContain("title");
    expect(result.taskPayloadDraft.expectedOutput?.toLowerCase()).toContain("link");
    expect(result.taskPayloadDraft.expectedOutput?.toLowerCase()).toContain("summary");
    expect(result.taskPayloadDraft.preferredSkills?.slice(0, 3)).toEqual(["open_page", "observe_page", "summarize_findings"]);
    expect(result.taskPayloadDraft.preferredSkills).not.toContain("search_keyword");
    expect(`${result.taskPayloadDraft.title} ${result.taskPayloadDraft.goal} ${result.taskPayloadDraft.expectedOutcome}`.toLowerCase()).not.toMatch(
      /\bmail\b|vip|email|service/,
    );
  });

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
    await expect(buildTaskDraft(createPanelTestConfig(), { taskPrompt: "help me" })).rejects.toThrow(
      "taskPrompt is too vague to draft safely.",
    );
  });

  it("falls back to deterministic drafting when provider drafting fails", async () => {
    mockedUnderstandTask.mockRejectedValueOnce(new Error("provider draft failed"));

    const result = await buildTaskDraft(createPanelTestConfig(), {
      taskPrompt: "打开 163.com 首页，读取三条新闻标题并总结。",
    });

    expect(result.taskPayloadDraft.title.length).toBeGreaterThan(0);
    expect(result.taskPayloadDraft.startUrl).toBe("https://163.com");
    expect(result.taskPayloadDraft.mode).toBe("read_only");
  });

  it("prefers deterministic draft for explicit news-reading prompts when provider draft gets too generic", async () => {
    mockedUnderstandTask.mockResolvedValueOnce({
      taskId: "generic-163-task",
      title: "Research 163.com - Find 3 Related Items",
      goal: "Research 163.com and find information about 3 related items, services, or features",
      startUrl: "https://www.163.com",
      allowedDomains: ["163.com"],
      expectedOutcome: "Identify and summarize 3 items found related to 163.com",
      expectedOutput: "A summary of 3 items related to 163.com including services, features, or offerings",
      mode: "read_only",
      preferredSkills: ["open_page", "observe_page", "summarize_findings"],
    });

    const result = await buildTaskDraft(createPanelTestConfig(), {
      taskPrompt: "打开 163.com 首页，读取三条新闻标题并总结。",
    });

    expect(result.taskPayloadDraft.goal).toContain("读取三条新闻标题");
    expect(result.taskPayloadDraft.startUrl).toBe("https://163.com");
  });

  it("prefers deterministic draft when provider news draft still routes through read_table and generic listing keywords", async () => {
    mockedUnderstandTask.mockResolvedValueOnce({
      taskId: "read-163-homepage-news",
      title: "读取163.com首页新闻标题",
      goal: "打开163.com首页，读取当前首页最显眼的3条新闻标题。",
      startUrl: "https://www.163.com",
      allowedDomains: ["163.com", "www.163.com"],
      expectedOutcome: "成功读取首页3条最显眼新闻的标题、链接和中文摘要",
      expectedOutput: "JSON格式，包含3条新闻的数组",
      mode: "read_only",
      preferredSkills: ["open_page", "observe_page", "read_table", "summarize_findings"],
      searchKeywords: ["163首页", "新闻标题", "主要新闻"],
    });

    const result = await buildTaskDraft(createPanelTestConfig(), {
      taskPrompt:
        "打开 163.com 首页，读取当前首页最显眼的 3 条新闻标题；每条都给出标题、对应链接（如果页面可见）、以及一句中文摘要。",
    });

    expect(result.taskPayloadDraft.preferredSkills).not.toContain("read_table");
    expect(result.taskPayloadDraft.preferredSkills).toEqual(expect.arrayContaining(["open_page", "observe_page", "summarize_findings"]));
  });
});
