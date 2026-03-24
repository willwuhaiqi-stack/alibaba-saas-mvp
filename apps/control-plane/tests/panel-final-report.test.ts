import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { getRunFinalReport } from "../src/panel/run_status";

const FIRST_TITLE = "\u5de5\u4f53\u5c06\u8fce5.5\u4e07\u7403\u8ff7\uff01\u5317\u4eac\u8b66\u65b9\u53d1\u5e03\u6587\u660e\u89c2\u8d5b\u63d0\u793a";
const SECOND_TITLE = "\u6865\u4e0a\u7a81\u53d1\uff01\u5927\u96e8\u4e2d\uff0c\u7ea2\u8863\u7537\u5b50\u5f92\u624b\u6309\u4e0b\u51e0\u5341\u516c\u65a4\u91cd\u94a2\u677f";
const THIRD_TITLE = "\"1\u5143\u8d2d\u8f66\"\u5546\u5bb6\u62d2\u53d1\u8d27\uff0c\u6cd5\u9662\u9a73\u56de\u6d88\u8d39\u8005\u8bc9\u8bf7";

function createConfig(reportsDir: string) {
  return {
    app: {
      rootDir: reportsDir,
      reportsDir,
    },
  } as const;
}

describe("panel final-report api reader", () => {
  it("returns the real markdown deliverable content with three title/link/summary items", () => {
    const reportsDir = mkdtempSync(path.join(os.tmpdir(), "panel-final-report-"));
    const runId = "final-report-run";

    try {
      writeFileSync(
        path.join(reportsDir, `${runId}.json`),
        JSON.stringify(
          {
            runId,
            status: "completed",
            finalReport: {
              summary: "Captured 3 visible listing items with title, link, and summary.",
            },
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(
        path.join(reportsDir, `${runId}.md`),
        [
          "# \u8bfb\u53d6 163 \u9996\u9875\u4e09\u6761\u65b0\u95fb",
          "",
          "- summary: Captured 3 visible listing items with title, link, and summary.",
          "",
          "## Final Deliverable",
          `1. title: ${FIRST_TITLE}`,
          "   link: https://www.163.com/news/article-1.html",
          "   summary: \u5317\u4eac\u8b66\u65b9\u53d1\u5e03\u89c2\u8d5b\u63d0\u793a\uff0c\u63d0\u9192\u7403\u8ff7\u6587\u660e\u89c2\u8d5b\u3002",
          "",
          `2. title: ${SECOND_TITLE}`,
          "   link: https://www.163.com/news/article-2.html",
          "   summary: \u7537\u5b50\u5728\u96e8\u4e2d\u7a33\u4f4f\u91cd\u94a2\u677f\uff0c\u907f\u514d\u6b21\u751f\u98ce\u9669\u3002",
          "",
          `3. title: ${THIRD_TITLE}`,
          "   link: https://www.163.com/news/article-3.html",
          "   summary: \u6cd5\u9662\u8ba4\u5b9a\u5408\u540c\u4e0d\u6210\u7acb\uff0c\u9a73\u56de\u6d88\u8d39\u8005\u8bc9\u8bf7\u3002",
        ].join("\n"),
        "utf8",
      );

      const result = getRunFinalReport(createConfig(reportsDir) as never, runId);

      expect(result).not.toBeNull();
      expect(result?.finalSummary).toBe("Captured 3 visible listing items with title, link, and summary.");
      expect(result?.reportMarkdown).toContain("## Final Deliverable");
      expect(result?.reportMarkdown).toContain(FIRST_TITLE);
      expect(result?.reportMarkdown).toContain("https://www.163.com/news/article-3.html");
      expect(result?.reportMarkdown).toContain("\u6cd5\u9662\u8ba4\u5b9a\u5408\u540c\u4e0d\u6210\u7acb\uff0c\u9a73\u56de\u6d88\u8d39\u8005\u8bc9\u8bf7\u3002");
    } finally {
      rmSync(reportsDir, { recursive: true, force: true });
    }
  });

  it("returns the real multipage Alibaba backoffice markdown with visible audit sections", () => {
    const reportsDir = mkdtempSync(path.join(os.tmpdir(), "panel-final-report-alibaba-multipage-"));
    const runId = "alibaba-audit-run";

    try {
      writeFileSync(
        path.join(reportsDir, `${runId}.json`),
        JSON.stringify(
          {
            runId,
            status: "completed",
            finalReport: {
              summary: "Completed readonly audit across 3 backend pages.",
            },
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(
        path.join(reportsDir, `${runId}.md`),
        [
          "# Alibaba Seller Backoffice Multi-page Readonly Audit",
          "",
          "- summary: Completed readonly audit across 3 backend pages.",
          "",
          "## 后台首页",
          "- summary: Captured seller home dashboard signals.",
          "- metric: 近7日全店曝光 = 3021 (同行均值 14945)",
          "",
          "## 商品管理",
          "- summary: Detected backend product list page with 10 visible product rows.",
          "1. title: Antique Bronzed Sculpture Circle Iron Art Sculpture Home Decoration",
          "   link: No stable visible link extracted from current page perception.",
          "   summary: status: 审核不通过退回原因国别管控中(原因); price: US $305.00 - 395.00 / Piece; updated: 2026-03-22.",
          "",
          "## 数据参谋",
          "- summary: Captured seller data dashboard metrics including exposure, clicks, visitors, and response quality.",
          "- metric: 全店曝光次数 = 405 (较上周 -52.8%)",
        ].join("\n"),
        "utf8",
      );

      const result = getRunFinalReport(createConfig(reportsDir) as never, runId);

      expect(result).not.toBeNull();
      expect(result?.finalSummary).toBe("Completed readonly audit across 3 backend pages.");
      expect(result?.reportMarkdown).toContain("## 后台首页");
      expect(result?.reportMarkdown).toContain("## 商品管理");
      expect(result?.reportMarkdown).toContain("## 数据参谋");
      expect(result?.reportMarkdown).toContain("全店曝光次数 = 405");
    } finally {
      rmSync(reportsDir, { recursive: true, force: true });
    }
  });
});
