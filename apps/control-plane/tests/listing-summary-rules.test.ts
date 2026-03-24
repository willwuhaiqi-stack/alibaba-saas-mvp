import path from "node:path";
import { fileURLToPath } from "node:url";

import { loadBrainConfig, type BrainState, type StepPlan, type StructuredPerception, type TaskSpec } from "@browser-brain/shared";
import iconv from "iconv-lite";
import { describe, expect, it } from "vitest";

import { createInitialBrainState } from "../../../packages/brain/src/graph/state";
import {
  buildDeterministicListingResults,
  buildDeterministicListingSummary,
  enrichListingItemsWithLinkedMetadata,
} from "../../../packages/brain/src/skills/browser/summarize_findings";
import { VerifierService } from "../../../packages/brain/src/verifier/verifier_service";

function createConfig() {
  const currentFile = fileURLToPath(import.meta.url);
  const workspaceRoot = path.resolve(path.dirname(currentFile), "../../..");
  return loadBrainConfig(workspaceRoot);
}

function buildNewsTask(): TaskSpec {
  return {
    taskId: "news-homepage",
    title: "读取163首页三条新闻",
    goal: "打开163首页，读取三条新闻标题、链接和摘要。",
    startUrl: "https://163.com",
    allowedDomains: ["163.com"],
    expectedOutcome: "返回三条新闻标题、链接和摘要。",
    expectedOutput: "title, link, summary",
    mode: "read_only",
    input: { targetCount: 3 },
  };
}

function buildGarbledNewsTaskWithStructuredHints(): TaskSpec {
  return {
    taskId: "news-homepage-garbled",
    title: "?? 163 ??????",
    goal: "?? 163.com ????????????? 3 ????????????????????????????????????",
    startUrl: "https://www.163.com",
    allowedDomains: ["163.com"],
    expectedOutcome: "?? 3 ??????????????????",
    expectedOutput: "3 items with title, link, and one-line summary.",
    mode: "read_only",
    preferredSkills: ["open_page", "observe_page", "summarize_findings"],
    input: { targetCount: 3 },
  };
}

function buildPerception(): StructuredPerception {
  return {
    url: "https://163.com",
    title: "网易",
    domSummary: ["网易新闻首页"],
    visibleTextBlocks: [
      "工体将迎5.5万球迷！北京警方发布文明观赛提示",
      "桥上突发！大雨中，红衣男子徒手按下几十公斤重钢板",
      "“1元购车”商家拒发货 法院驳回消费者诉请:合同不成立",
    ],
    linkSummaries: [
      {
        text: "工体将迎5.5万球迷！北京警方发布文明观赛提示",
        href: "https://www.163.com/news/article-1.html",
      },
      {
        text: "桥上突发！大雨中，红衣男子徒手按下几十公斤重钢板",
        href: "https://www.163.com/news/article-2.html",
      },
      {
        text: "“1元购车”商家拒发货 法院驳回消费者诉请:合同不成立",
        href: "https://www.163.com/news/article-3.html",
      },
    ],
    tableSummaries: [],
    formSummaries: [],
    controlSummaries: [],
    stateTags: [],
    navigationContext: [],
  };
}

function buildPerceptionWithUnlinkedHeadline(): StructuredPerception {
  return {
    ...buildPerception(),
    visibleTextBlocks: [
      "这是一个没有稳定链接、但文本很长很像标题的噪音块，用来测试必须带链接时的候选过滤。",
      ...buildPerception().visibleTextBlocks,
    ],
  };
}

function buildSummaryState(summary: string): BrainState {
  const taskSpec = buildNewsTask();
  const state = createInitialBrainState(taskSpec, "run-summary");
  const step: StepPlan = {
    stepId: "step-summarize",
    title: "Summarize findings",
    skillName: "summarize_findings",
    intent: "Summarize findings",
    expectedOutcome: "Summarize findings",
    riskLevel: "read_only",
    readOnly: true,
    input: {},
  };

  return {
    ...state,
    currentStep: step,
    currentSkill: "summarize_findings",
    lastPerception: buildPerception(),
    lastActionResult: {
      stepId: step.stepId,
      skillName: "summarize_findings",
      status: "success",
      summary,
      data: { summary },
      artifacts: [],
      startedAt: "2026-03-21T00:00:00.000Z",
      completedAt: "2026-03-21T00:00:01.000Z",
      durationMs: 1000,
    },
  };
}

describe("listing summary rules", () => {
  it("builds deterministic listing items with bound links", () => {
    const items = buildDeterministicListingResults(buildNewsTask(), buildPerception());

    expect(items).toHaveLength(3);
    expect(items).toEqual(
      expect.arrayContaining([
        {
          title: "工体将迎5.5万球迷！北京警方发布文明观赛提示",
          href: "https://www.163.com/news/article-1.html",
          summary: 'This item focuses on "工体将迎5.5万球迷！北京警方发布文明观赛提示".',
        },
      ]),
    );
  });

  it("prefers linked candidates when the task explicitly requires links", () => {
    const items = buildDeterministicListingResults(buildNewsTask(), buildPerceptionWithUnlinkedHeadline());

    expect(items).toHaveLength(3);
    expect(items?.every((item) => Boolean(item.href))).toBe(true);
    expect(items?.[0]?.title).not.toContain("没有稳定链接");
  });

  it("builds a deterministic structured summary with visible links", () => {
    const summary = buildDeterministicListingSummary(buildNewsTask(), buildPerception());

    expect(summary).toContain("Captured 3 visible listing items:");
    expect(summary).toContain("1. title: 工体将迎5.5万球迷！北京警方发布文明观赛提示");
    expect(summary).toContain("link: https://www.163.com/news/article-1.html");
    expect(summary).toContain("2. title: 桥上突发！大雨中，红衣男子徒手按下几十公斤重钢板");
  });

  it("passes verification when the structured summary contains all required titles and links", async () => {
    const summary = buildDeterministicListingSummary(buildNewsTask(), buildPerception());
    const verifier = new VerifierService(createConfig(), {} as never);
    const result = await verifier.verify(buildSummaryState(summary ?? ""));

    expect(result.passed).toBe(true);
    expect(result.shouldRetry).toBe(false);
    expect(result.shouldReplan).toBe(false);
  });

  it("fails verification when link-required summary omits visible links", async () => {
    const incompleteSummary = [
      "Captured 3 visible listing items:",
      "",
      "1. title: 工体将迎5.5万球迷！北京警方发布文明观赛提示",
      "   link: No stable visible link extracted from current page perception.",
      '   summary: This item focuses on "工体将迎5.5万球迷！北京警方发布文明观赛提示".',
      "",
      "2. title: 桥上突发！大雨中，红衣男子徒手按下几十公斤重钢板",
      "   link: No stable visible link extracted from current page perception.",
      '   summary: This item focuses on "桥上突发！大雨中，红衣男子徒手按下几十公斤重钢板".',
      "",
      "3. title: “1元购车”商家拒发货 法院驳回消费者诉请:合同不成立",
      "   link: No stable visible link extracted from current page perception.",
      '   summary: This item focuses on "“1元购车”商家拒发货 法院驳回消费者诉请:合同不成立".',
    ].join("\n");

    const verifier = new VerifierService(createConfig(), {} as never);
    const result = await verifier.verify(buildSummaryState(incompleteSummary));

    expect(result.passed).toBe(false);
    expect(result.errorType).toBe("missing_links");
    expect(result.reason).toContain("required visible links");
  });
  it("still builds deterministic listing items when only structured hints survive provider text corruption", () => {
    const items = buildDeterministicListingResults(buildGarbledNewsTaskWithStructuredHints(), buildPerception());

    expect(items).toHaveLength(3);
    expect(items?.every((item) => Boolean(item.href))).toBe(true);
    expect(items?.[0]?.title?.length).toBeGreaterThan(10);
  });

  it("hydrates listing items from linked article metadata before they are written into the final report", async () => {
    const originalFetch = globalThis.fetch;
    const taskSpec = buildNewsTask();
    const rawItems = buildDeterministicListingResults(taskSpec, buildPerception());

    globalThis.fetch = async (input: string | URL | Request) => {
      const href = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      const body =
        href === "https://www.163.com/news/article-1.html"
          ? '<html><head><meta property="og:title" content="\u5de5\u4f53\u5c06\u8fce5.5\u4e07\u7403\u8ff7\uff01\u5317\u4eac\u8b66\u65b9\u53d1\u5e03\u6587\u660e\u89c2\u8d5b\u63d0\u793a" /><meta property="og:description" content="\u5317\u4eac\u8b66\u65b9\u53d1\u5e03\u89c2\u8d5b\u63d0\u793a\uff0c\u63d0\u9192\u7403\u8ff7\u6587\u660e\u89c2\u8d5b\u3002" /></head></html>'
          : href === "https://www.163.com/news/article-2.html"
            ? '<html><head><title>\u6865\u4e0a\u7a81\u53d1\uff01\u5927\u96e8\u4e2d\uff0c\u7ea2\u8863\u7537\u5b50\u5f92\u624b\u6309\u4e0b\u51e0\u5341\u516c\u65a4\u91cd\u94a2\u677f | \u7f51\u6613\u65b0\u95fb</title><meta name="description" content="\u7537\u5b50\u5728\u96e8\u4e2d\u7a33\u4f4f\u91cd\u94a2\u677f\uff0c\u907f\u514d\u6b21\u751f\u98ce\u9669\u3002" /></head></html>'
            : '<html><head><meta property="og:title" content="&quot;1\u5143\u8d2d\u8f66&quot;\u5546\u5bb6\u62d2\u53d1\u8d27\uff0c\u6cd5\u9662\u9a73\u56de\u6d88\u8d39\u8005\u8bc9\u8bf7" /><meta property="og:description" content="\u6cd5\u9662\u8ba4\u5b9a\u5408\u540c\u4e0d\u6210\u7acb\uff0c\u9a73\u56de\u6d88\u8d39\u8005\u8bc9\u8bf7\u3002" /></head></html>';

      return new Response(body, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
    };

    try {
      const items = await enrichListingItemsWithLinkedMetadata(taskSpec, rawItems);

      expect(items).toHaveLength(3);
      expect(items?.[0]).toEqual({
        title: "\u5de5\u4f53\u5c06\u8fce5.5\u4e07\u7403\u8ff7\uff01\u5317\u4eac\u8b66\u65b9\u53d1\u5e03\u6587\u660e\u89c2\u8d5b\u63d0\u793a",
        href: "https://www.163.com/news/article-1.html",
        summary: "\u5317\u4eac\u8b66\u65b9\u53d1\u5e03\u89c2\u8d5b\u63d0\u793a\uff0c\u63d0\u9192\u7403\u8ff7\u6587\u660e\u89c2\u8d5b\u3002",
      });
      expect(items?.[1]?.title).toContain("\u6865\u4e0a\u7a81\u53d1");
      expect(items?.[2]?.title).toContain("\u6cd5\u9662");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("decodes gb18030 article pages before extracting linked metadata", async () => {
    const originalFetch = globalThis.fetch;
    const taskSpec = buildNewsTask();
    const rawItems = buildDeterministicListingResults(taskSpec, buildPerception());

    globalThis.fetch = async () => {
      const html = '<html><head><meta charset="gbk" /><meta property="og:title" content="\u5de5\u4f53\u5c06\u8fce5.5\u4e07\u7403\u8ff7\uff01\u5317\u4eac\u8b66\u65b9\u53d1\u5e03\u6587\u660e\u89c2\u8d5b\u63d0\u793a" /><meta property="og:description" content="\u5317\u4eac\u8b66\u65b9\u53d1\u5e03\u89c2\u8d5b\u63d0\u793a\uff0c\u63d0\u9192\u7403\u8ff7\u6587\u660e\u89c2\u8d5b\u3002" /></head></html>';
      const body = new Uint8Array(iconv.encode(html, "gb18030"));
      return new Response(body, {
        status: 200,
        headers: { "Content-Type": "text/html" },
      });
    };

    try {
      const items = await enrichListingItemsWithLinkedMetadata(taskSpec, rawItems?.slice(0, 1) ?? null);

      expect(items).toHaveLength(1);
      expect(items?.[0]?.title).toBe("\u5de5\u4f53\u5c06\u8fce5.5\u4e07\u7403\u8ff7\uff01\u5317\u4eac\u8b66\u65b9\u53d1\u5e03\u6587\u660e\u89c2\u8d5b\u63d0\u793a");
      expect(items?.[0]?.summary).toBe("\u5317\u4eac\u8b66\u65b9\u53d1\u5e03\u89c2\u8d5b\u63d0\u793a\uff0c\u63d0\u9192\u7403\u8ff7\u6587\u660e\u89c2\u8d5b\u3002");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
