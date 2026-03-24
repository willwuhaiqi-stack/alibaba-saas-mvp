import path from "node:path";
import { fileURLToPath } from "node:url";

import { loadBrainConfig } from "@browser-brain/shared";
import { describe, expect, it, vi } from "vitest";

const { mockProviderResponse } = vi.hoisted(() => ({
  mockProviderResponse: {
    value: "",
  },
}));

vi.mock("@browser-brain/model-gateway", () => ({
  LiteLLMRouter: class {
    async invokeText() {
      return mockProviderResponse.value;
    }
  },
}));

import { understandNaturalLanguageTaskWithProvider } from "../src/runs/task_understanding";

function getWorkspaceRoot() {
  const currentFile = fileURLToPath(import.meta.url);
  return path.resolve(path.dirname(currentFile), "../../..");
}

describe("task understanding provider parsing", () => {
  it("parses JSON-like taskSpec object literals with single quotes and bare keys", async () => {
    const config = loadBrainConfig(getWorkspaceRoot());
    mockProviderResponse.value = `{
      taskId: 'draft-163-news',
      title: 'Read 163 homepage news',
      goal: 'Open 163.com, read three headlines, and summarize them.',
      startUrl: 'https://163.com',
      allowedDomains: ['163.com'],
      expectedOutcome: 'A readonly summary of three news headlines.',
      expectedOutput: 'Three headlines and a short summary.',
      constraints: [
        'Use skill-level planning only.',
      ],
      mode: 'read_only',
      preferredSkills: ['open_page', 'observe_page', 'search_keyword', 'summarize_findings'],
      searchKeywords: ['全国两会'],
      browserSession: {
        profileId: 'news-163',
        persistProfile: true,
        reuseCookies: true,
      },
      input: {
        expectedText: '全国两会',
        expectedUrlIncludes: '/',
      },
    }`;

    const task = await understandNaturalLanguageTaskWithProvider(
      "打开 163.com 首页，搜索“全国两会”，读取三条新闻标题并总结。",
      config,
      {} as never,
      { runId: "task-understanding-jsonish", taskId: "task-understanding" },
    );

    expect(task.taskId).toBe("draft-163-news");
    expect(task.startUrl).toBe("https://163.com");
    expect(task.allowedDomains).toEqual(["163.com"]);
    expect(task.mode).toBe("read_only");
    expect(task.preferredSkills).toEqual(
      expect.arrayContaining(["open_page", "observe_page", "search_keyword", "summarize_findings"]),
    );
  });

  it("falls back to heuristic strings when provider returns blank required fields", async () => {
    const config = loadBrainConfig(getWorkspaceRoot());
    mockProviderResponse.value = `{
      taskId: '',
      title: '',
      goal: '',
      startUrl: '',
      allowedDomains: ['163.com'],
      expectedOutcome: '',
      expectedOutput: '',
      constraints: ['Keep it readonly.'],
      mode: 'read_only',
      preferredSkills: ['open_page', 'observe_page', 'summarize_findings']
    }`;

    const task = await understandNaturalLanguageTaskWithProvider(
      "打开 163.com 首页，读取三条新闻标题并总结。",
      config,
      {} as never,
      { runId: "task-understanding-blank-required", taskId: "task-understanding" },
    );

    expect(task.title.length).toBeGreaterThan(0);
    expect(task.goal).toBe("打开 163.com 首页，读取三条新闻标题并总结。");
    expect(task.startUrl).toBe("https://163.com");
    expect(task.expectedOutcome.length).toBeGreaterThan(0);
    expect(task.expectedOutput?.length).toBeGreaterThan(0);
  });
});
