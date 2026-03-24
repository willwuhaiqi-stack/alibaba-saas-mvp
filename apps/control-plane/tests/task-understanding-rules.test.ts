import { describe, expect, it } from "vitest";

import { isConcreteBrowserTaskPrompt, understandNaturalLanguageTask } from "../src/runs/task_understanding";

describe("task understanding rules", () => {
  it("derives the correct deterministic semantics for the 163 homepage three-headlines prompt", () => {
    const prompt =
      "\u6253\u5f00 163.com \u9996\u9875\uff0c\u8bfb\u53d6\u5f53\u524d\u9996\u9875\u6700\u663e\u773c\u7684 3 \u6761\u65b0\u95fb\u6807\u9898\uff1b\u6bcf\u6761\u90fd\u7ed9\u51fa\u6807\u9898\u3001\u5bf9\u5e94\u94fe\u63a5\uff08\u5982\u679c\u9875\u9762\u53ef\u89c1\uff09\u3001\u4ee5\u53ca\u4e00\u53e5\u4e2d\u6587\u6458\u8981\u3002\u6574\u4e2a\u8fc7\u7a0b\u53ea\u8bfb\uff0c\u4e0d\u505a\u767b\u5f55\u3001\u4e0d\u505a\u5199\u5165\u3001\u4e0d\u70b9\u4f1a\u6539\u53d8\u72b6\u6001\u7684\u6309\u94ae\u3002";

    const task = understandNaturalLanguageTask(prompt);

    expect(task.startUrl).toMatch(/^https:\/\/(www\.)?163\.com\/?$/);
    expect(task.mode).toBe("read_only");
    expect(task.expectedOutput?.toLowerCase()).toContain("title");
    expect(task.expectedOutput?.toLowerCase()).toContain("link");
    expect(task.expectedOutput?.toLowerCase()).toContain("summary");
    expect(task.preferredSkills?.slice(0, 3)).toEqual(["open_page", "observe_page", "summarize_findings"]);
    expect(task.preferredSkills).not.toContain("search_keyword");
    expect(task.preferredSkills).not.toContain("read_table");
    expect(`${task.title} ${task.goal} ${task.expectedOutcome}`.toLowerCase()).not.toMatch(/\bmail\b|vip|email|service/);
  });

  it("recognizes concrete Chinese browsing prompts and derives a stable 163 task spec", () => {
    const prompt =
      "\u6253\u5f00 163.com \u9996\u9875\uff0c\u641c\u7d22 \u201c\u5168\u56fd\u4e24\u4f1a\u201d\uff0c\u8bfb\u53d6\u4e09\u6761\u65b0\u95fb\u6807\u9898\u5e76\u603b\u7ed3\u3002";

    expect(isConcreteBrowserTaskPrompt(prompt)).toBe(true);

    const task = understandNaturalLanguageTask(prompt);

    expect(task.startUrl).toBe("https://163.com");
    expect(task.allowedDomains).toEqual(["163.com"]);
    expect(task.mode).toBe("read_only");
    expect(task.searchKeywords).toEqual(["全国两会"]);
    expect(task.preferredSkills).toEqual(expect.arrayContaining(["open_page", "search_keyword", "summarize_findings"]));
    expect(task.preferredSkills).not.toContain("read_table");
  });

  it("keeps explicit ecommerce table intent routable to read_table", () => {
    const task = understandNaturalLanguageTask(
      "\u6253\u5f00\u6dd8\u5b9d\u5546\u5bb6\u540e\u53f0\uff0c\u67e5\u770b\u5546\u54c1\u5217\u8868\u548c\u5e93\u5b58\u62a5\u8868\uff0c\u5e76\u6838\u5bf9\u72b6\u6001\u3002",
    );

    expect(task.startUrl).toBe("https://seller.taobao.com");
    expect(task.allowedDomains).toEqual(["seller.taobao.com"]);
    expect(task.preferredSkills).toEqual(expect.arrayContaining(["open_page", "read_table", "verify_status"]));
  });

  it("keeps a non-empty title even when a Windows shell prompt degrades to question marks", () => {
    const task = understandNaturalLanguageTask("?? 163.com ????????????? 3 ??????????");

    expect(task.title.length).toBeGreaterThan(0);
    expect(task.startUrl).toBe("https://163.com");
  });
});
