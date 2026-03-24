import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import type { BrainState, StructuredPerception, TaskSpec } from "@browser-brain/shared";

import { writeRunReport } from "../src/reports/write_report";
import { finalizeNode } from "../../../packages/brain/src/graph/nodes/finalize";
import { createInitialBrainState } from "../../../packages/brain/src/graph/state";

const FIRST_TITLE = "\u5de5\u4f53\u5c06\u8fce5.5\u4e07\u7403\u8ff7\uff01\u5317\u4eac\u8b66\u65b9\u53d1\u5e03\u6587\u660e\u89c2\u8d5b\u63d0\u793a";
const SECOND_TITLE = "\u6865\u4e0a\u7a81\u53d1\uff01\u5927\u96e8\u4e2d\uff0c\u7ea2\u8863\u7537\u5b50\u5f92\u624b\u6309\u4e0b\u51e0\u5341\u516c\u65a4\u91cd\u94a2\u677f";
const THIRD_TITLE = "\"1\u5143\u8d2d\u8f66\"\u5546\u5bb6\u62d2\u53d1\u8d27\uff0c\u6cd5\u9662\u9a73\u56de\u6d88\u8d39\u8005\u8bc9\u8bf7";
const PRODUCT_ONE = "Solar Garden Light";
const PRODUCT_TWO = "Portable Blender Bottle";
const PRODUCT_THREE = "Bamboo Laptop Stand";
const PRODUCT_FOUR = "Wireless Charging Pad";
const PRODUCT_FIVE = "Minimalist Desk Clock";
const AUDIT_PRODUCT = "Antique Bronzed Sculpture Circle Iron Art Sculpture Home Decoration";

function buildNewsTask(): TaskSpec {
  return {
    taskId: "news-final-report",
    title: "\u8bfb\u53d6 163 \u9996\u9875\u4e09\u6761\u65b0\u95fb",
    goal: "\u6253\u5f00 163 \u9996\u9875\uff0c\u8bfb\u53d6 3 \u6761\u65b0\u95fb\u6807\u9898\u3001\u94fe\u63a5\u548c\u4e00\u53e5\u6458\u8981\u3002",
    startUrl: "https://163.com",
    allowedDomains: ["163.com"],
    expectedOutcome: "\u8fd4\u56de 3 \u6761\u65b0\u95fb\u6807\u9898\u3001\u94fe\u63a5\u548c\u4e00\u53e5\u6458\u8981\u3002",
    expectedOutput: "3 items with title, link, and one-line summary.",
    mode: "read_only",
    preferredSkills: ["open_page", "observe_page", "summarize_findings"],
    input: { targetCount: 3 },
  };
}

function buildPerception(): StructuredPerception {
  return {
    url: "https://163.com",
    title: "\u7f51\u6613",
    domSummary: ["\u7f51\u6613\u65b0\u95fb\u9996\u9875"],
    visibleTextBlocks: [FIRST_TITLE, SECOND_TITLE, THIRD_TITLE],
    linkSummaries: [
      { text: FIRST_TITLE, href: "https://www.163.com/news/article-1.html" },
      { text: SECOND_TITLE, href: "https://www.163.com/news/article-2.html" },
      { text: THIRD_TITLE, href: "https://www.163.com/news/article-3.html" },
    ],
    tableSummaries: [],
    formSummaries: [],
    controlSummaries: [],
    stateTags: [],
    navigationContext: [],
  };
}

function buildCompletedListingState(): BrainState {
  const state = createInitialBrainState(buildNewsTask(), "final-report-listing-run");
  return {
    ...state,
    status: "running",
    currentUrl: "https://163.com",
    currentSkill: "observe_page",
    lastPerception: buildPerception(),
    lastActionResult: {
      stepId: "step-observe-page",
      skillName: "observe_page",
      status: "success",
      summary: "Collected structured page perception.",
      data: {
        items: [
          {
            title: FIRST_TITLE,
            href: "https://www.163.com/news/article-1.html",
            summary: "\u5317\u4eac\u8b66\u65b9\u53d1\u5e03\u89c2\u8d5b\u63d0\u793a\uff0c\u63d0\u9192\u7403\u8ff7\u6587\u660e\u89c2\u8d5b\u3002",
          },
          {
            title: SECOND_TITLE,
            href: "https://www.163.com/news/article-2.html",
            summary: "\u7537\u5b50\u5728\u96e8\u4e2d\u7a33\u4f4f\u91cd\u94a2\u677f\uff0c\u907f\u514d\u6b21\u751f\u98ce\u9669\u3002",
          },
          {
            title: THIRD_TITLE,
            href: "https://www.163.com/news/article-3.html",
            summary: "\u6cd5\u9662\u8ba4\u5b9a\u5408\u540c\u4e0d\u6210\u7acb\uff0c\u9a73\u56de\u6d88\u8d39\u8005\u8bc9\u8bf7\u3002",
          },
        ],
        perception: buildPerception(),
      },
      artifacts: [],
      startedAt: "2026-03-22T00:00:00.000Z",
      completedAt: "2026-03-22T00:00:01.000Z",
      durationMs: 1000,
    },
    verificationResult: {
      passed: true,
      reason: "Summary captured 3 visible listing headlines with visible links.",
      shouldRetry: false,
      shouldReplan: false,
      shouldInterrupt: false,
      nextHint: null,
    },
    stepRecords: [
      {
        stepId: "step-summarize",
        nodeName: "execute_skill",
        status: "completed",
        skillName: "summarize_findings",
        timestamp: "2026-03-22T00:00:00.500Z",
        details: {
          summary: [
            "Captured 3 visible listing items:",
            "",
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
        },
      },
      {
        stepId: "step-summarize",
        nodeName: "verify_step",
        status: "completed",
        timestamp: "2026-03-22T00:00:01.000Z",
        details: {},
      },
    ],
  };
}

function buildAlibabaProductTask(): TaskSpec {
  return {
    taskId: "alibaba-product-list-readonly",
    title: "Alibaba International Seller Center Product List Readonly Audit",
    goal: "Open the Alibaba International seller backend product list page and read only the visible product list information.",
    startUrl: "https://hz.my.alibaba.com/product/manage_products.htm",
    allowedDomains: ["hz.my.alibaba.com"],
    expectedOutcome:
      "Detect the backend product list page, return visible product rows and page-level columns, and confirm no write actions were executed.",
    expectedOutput:
      "Return a readonly structured result. Include pageType, visibleProductCount, columnHeaders, and at least the first 5 visible items with title, status, price, updatedAt, and link if visible.",
    constraints: [
      "Readonly only. Do not click any action button.",
      "Do not edit, publish, submit, or change product state.",
    ],
    mode: "read_only",
    preferredSkills: ["open_page", "observe_page", "read_table", "summarize_findings", "verify_status"],
    input: {
      targetCount: 5,
      expectedPageType: "backend_product_list",
      visibleRowMinimum: 5,
    },
  };
}

function buildCompletedAlibabaProductState(): BrainState {
  const state = createInitialBrainState(buildAlibabaProductTask(), "final-report-alibaba-run");
  const backendSummary =
    "Detected backend product list page with 6 visible product rows. Columns: Product, Status, Price, Updated, Actions. Read-only only; no write actions were executed.";

  return {
    ...state,
    status: "running",
    currentUrl: "https://hz.my.alibaba.com/product/manage_products.htm",
    currentSkill: "summarize_findings",
    lastActionResult: {
      stepId: "step-summarize",
      skillName: "summarize_findings",
      status: "success",
      summary: [
        "Detected backend product list page. Visible product rows: 6. Columns: Product, Status, Price, Updated, Actions. Read-only only. No write actions were executed.",
        "",
        `1. title: ${PRODUCT_ONE}`,
        "   link: https://hz.my.alibaba.com/product/sku-001",
        "   summary: status: Active; price: US $12.50; updated: 2026-03-21 09:12.",
        "",
        `2. title: ${PRODUCT_TWO}`,
        "   link: https://hz.my.alibaba.com/product/sku-002",
        "   summary: status: Active; price: US $18.90; updated: 2026-03-21 08:40.",
        "",
        `3. title: ${PRODUCT_THREE}`,
        "   link: https://hz.my.alibaba.com/product/sku-003",
        "   summary: status: Active; price: US $21.00; updated: 2026-03-20 19:05.",
        "",
        `4. title: ${PRODUCT_FOUR}`,
        "   link: https://hz.my.alibaba.com/product/sku-004",
        "   summary: status: Draft; price: US $9.80; updated: 2026-03-20 17:32.",
        "",
        `5. title: ${PRODUCT_FIVE}`,
        "   link: https://hz.my.alibaba.com/product/sku-005",
        "   summary: status: Active; price: US $15.20; updated: 2026-03-20 16:18.",
      ].join("\n"),
      data: {
        finalSummary: backendSummary,
        pageKind: "backend_product_list",
        visibleRowCount: 6,
        columnHeaders: ["Product", "Status", "Price", "Updated", "Actions"],
        items: [
          { title: PRODUCT_ONE, href: "https://hz.my.alibaba.com/product/sku-001", summary: "status: Active; price: US $12.50; updated: 2026-03-21 09:12." },
          { title: PRODUCT_TWO, href: "https://hz.my.alibaba.com/product/sku-002", summary: "status: Active; price: US $18.90; updated: 2026-03-21 08:40." },
          { title: PRODUCT_THREE, href: "https://hz.my.alibaba.com/product/sku-003", summary: "status: Active; price: US $21.00; updated: 2026-03-20 19:05." },
          { title: PRODUCT_FOUR, href: "https://hz.my.alibaba.com/product/sku-004", summary: "status: Draft; price: US $9.80; updated: 2026-03-20 17:32." },
          { title: PRODUCT_FIVE, href: "https://hz.my.alibaba.com/product/sku-005", summary: "status: Active; price: US $15.20; updated: 2026-03-20 16:18." },
        ],
      },
      artifacts: [],
      startedAt: "2026-03-22T00:00:00.000Z",
      completedAt: "2026-03-22T00:00:01.000Z",
      durationMs: 1000,
    },
    verificationResult: {
      passed: true,
      reason: "Detected backend product list page with 6 visible product rows.",
      shouldRetry: false,
      shouldReplan: false,
      shouldInterrupt: false,
      nextHint: null,
    },
    stepRecords: [
      {
        stepId: "step-summarize",
        nodeName: "execute_skill",
        status: "completed",
        skillName: "summarize_findings",
        timestamp: "2026-03-22T00:00:00.500Z",
        details: {
          summary: backendSummary,
        },
      },
      {
        stepId: "step-summarize",
        nodeName: "verify_step",
        status: "completed",
        timestamp: "2026-03-22T00:00:01.000Z",
        details: {
          passed: true,
          reason: "Detected backend product list page with 6 visible product rows.",
        },
      },
    ],
  };
}

function buildCompletedAlibabaMultipageAuditState(): BrainState {
  const state = createInitialBrainState(
    {
      taskId: "alibaba-backoffice-multipage-readonly",
      title: "Alibaba Seller Backoffice Multi-page Readonly Audit",
      goal: "Read the seller home, product list, and data dashboard pages and consolidate a readonly audit report.",
      startUrl: "https://i.alibaba.com/index.htm",
      allowedDomains: ["i.alibaba.com", "data.alibaba.com", "alibaba.com"],
      expectedOutcome: "A readonly consolidated backoffice audit report.",
      expectedOutput: "A multi-section readonly audit report.",
      mode: "read_only",
      preferredSkills: ["open_page", "observe_page", "summarize_findings"],
      input: {
        reportTemplate: "alibaba_backoffice_audit_v1",
      },
    },
    "final-report-alibaba-multipage-run",
  );

  return {
    ...state,
    status: "running",
    currentUrl: "https://data.alibaba.com/",
    currentSkill: "summarize_findings",
    lastActionResult: {
      stepId: "step-summary-data",
      skillName: "summarize_findings",
      status: "success",
      summary: "Captured readonly Alibaba seller dashboard audit.",
      data: {
        pageKind: "seller_data_dashboard",
        pageLabel: "数据参谋",
        finalSummary: "Captured seller data dashboard metrics including exposure, clicks, visitors, and response quality.",
        metrics: [
          { label: "全店曝光次数", value: "405", trend: "较上周 -52.8%" },
          { label: "全店点击次数", value: "7", trend: "较上周 -53.4%" },
          { label: "店铺访问人数", value: "6", trend: "较上周 -14.3%" },
          { label: "及时回复率", value: "100.00%", trend: null },
        ],
        keySignals: ["搜索曝光次数 359", "搜索点击次数 4", "平均回复时长 0.36"],
      },
      artifacts: [],
      startedAt: "2026-03-23T00:00:00.000Z",
      completedAt: "2026-03-23T00:00:01.000Z",
      durationMs: 1000,
    },
    verificationResult: {
      passed: true,
      reason: "Captured seller data dashboard metrics.",
      shouldRetry: false,
      shouldReplan: false,
      shouldInterrupt: false,
      nextHint: null,
    },
    stepRecords: [
      {
        stepId: "step-summary-home",
        nodeName: "execute_skill",
        status: "completed",
        skillName: "summarize_findings",
        timestamp: "2026-03-23T00:00:00.100Z",
        details: {
          summary: "Captured seller home dashboard signals.",
          pageKind: "seller_home_dashboard",
          pageLabel: "后台首页",
          finalSummary: "Captured seller home dashboard signals including store exposure warnings and optimization recommendations.",
          metrics: [
            { label: "近7日全店曝光", value: "3021", trend: "同行均值 14945" },
            { label: "审核不通过产品", value: "15", trend: null },
          ],
          keySignals: ["优化3个推荐商品", "打造10个优爆品", "产品关键词待优化0"],
        },
      },
      {
        stepId: "step-summary-product",
        nodeName: "execute_skill",
        status: "completed",
        skillName: "summarize_findings",
        timestamp: "2026-03-23T00:00:00.500Z",
        details: {
          summary: "Detected backend product list page with 10 visible product rows.",
          pageKind: "backend_product_list",
          pageLabel: "商品管理",
          finalSummary:
            "Detected backend product list page with 10 visible product rows. Columns: 营销品名, 商品类型&层级, 价格, 负责人, 更新时间, 质量分及整改项, 状态, 月曝光量, 操作. Read-only only; no write actions were executed.",
          visibleRowCount: 10,
          columnHeaders: ["营销品名", "商品类型&层级", "价格", "负责人", "更新时间", "质量分及整改项", "状态", "月曝光量", "操作"],
          items: [
            {
              title: AUDIT_PRODUCT,
              href: null,
              summary: "status: 审核不通过退回原因国别管控中(原因); price: US $305.00 - 395.00 / Piece; updated: 2026-03-22.",
            },
            {
              title: "Home Decoration Metal Wire Mesh Sculpture Antique Bronzed Hotel Art Sculpture",
              href: null,
              summary: "status: 审核不通过退回原因国别管控中(原因); price: US $393.00 - 445.00 / Piece; updated: 2026-03-22.",
            },
          ],
        },
      },
      {
        stepId: "step-summary-data",
        nodeName: "execute_skill",
        status: "completed",
        skillName: "summarize_findings",
        timestamp: "2026-03-23T00:00:01.000Z",
        details: {
          summary: "Captured seller data dashboard metrics.",
          pageKind: "seller_data_dashboard",
          pageLabel: "数据参谋",
          finalSummary: "Captured seller data dashboard metrics including exposure, clicks, visitors, and response quality.",
          metrics: [
            { label: "全店曝光次数", value: "405", trend: "较上周 -52.8%" },
            { label: "全店点击次数", value: "7", trend: "较上周 -53.4%" },
            { label: "店铺访问人数", value: "6", trend: "较上周 -14.3%" },
            { label: "及时回复率", value: "100.00%", trend: null },
          ],
          keySignals: ["搜索曝光次数 359", "搜索点击次数 4", "平均回复时长 0.36"],
        },
      },
      {
        stepId: "step-summary-data",
        nodeName: "verify_step",
        status: "completed",
        timestamp: "2026-03-23T00:00:01.100Z",
        details: {
          reason: "Captured seller data dashboard metrics.",
        },
      },
    ],
  };
}

describe("final report markdown", () => {
  it("writes three title/link/summary items into the final markdown instead of only a generic completed summary", async () => {
    const reportsDir = mkdtempSync(path.join(os.tmpdir(), "final-report-markdown-"));

    try {
      const state = buildCompletedListingState();
      const finalized = { ...state, ...(await finalizeNode(state)) };
      const paths = await writeRunReport(reportsDir, finalized);
      const markdown = readFileSync(paths.markdownPath, "utf8");

      expect(finalized.finalReport?.summary).toBe("Captured 3 visible listing items with title, link, and summary.");
      expect(finalized.finalReport?.deliverableItems).toHaveLength(3);
      expect(markdown).toContain("## Final Deliverable");
      expect(markdown).toContain(`1. title: ${FIRST_TITLE}`);
      expect(markdown).toContain("link: https://www.163.com/news/article-1.html");
      expect(markdown).toContain("summary: \u6cd5\u9662\u8ba4\u5b9a\u5408\u540c\u4e0d\u6210\u7acb\uff0c\u9a73\u56de\u6d88\u8d39\u8005\u8bc9\u8bf7\u3002");
      expect(markdown).not.toContain("- summary: Completed 1 steps.");
    } finally {
      rmSync(reportsDir, { recursive: true, force: true });
    }
  });

  it("uses the latest real execution summary for non-listing runs instead of falling back to only Completed X steps", async () => {
    const reportsDir = mkdtempSync(path.join(os.tmpdir(), "final-report-summary-"));

    try {
      const taskSpec: TaskSpec = {
        taskId: "selenium-readonly",
        title: "Selenium Public Web Form Read",
        goal: "Open the public Selenium form page and summarize the readonly findings.",
        startUrl: "https://www.selenium.dev/selenium/web/web-form.html",
        allowedDomains: ["selenium.dev", "www.selenium.dev"],
        expectedOutcome: "A concrete readonly summary of the observed form.",
        expectedOutput: "A human-readable readonly summary.",
        mode: "read_only",
        preferredSkills: ["open_page", "observe_page", "read_form", "verify_status", "summarize_findings"],
      };

      const baseState = createInitialBrainState(taskSpec, "final-report-non-listing-run");
      const realSummary =
        "The page is a Selenium WebDriver demo form with visible text input, password, textarea, checkboxes, radio buttons, dropdowns, color picker, date picker, range slider, and submit button.";
      const state: BrainState = {
        ...baseState,
        status: "running",
        currentUrl: taskSpec.startUrl,
        currentSkill: "summarize_findings",
        lastActionResult: {
          stepId: "step-summarize",
          skillName: "summarize_findings",
          status: "success",
          summary: realSummary,
          data: {
            summary: realSummary,
          },
          artifacts: [],
          startedAt: "2026-03-22T00:00:00.000Z",
          completedAt: "2026-03-22T00:00:01.000Z",
          durationMs: 1000,
        },
        verificationResult: {
          passed: true,
          reason: "The step outcome matched the expected structured result.",
          shouldRetry: false,
          shouldReplan: false,
          shouldInterrupt: false,
          nextHint: null,
        },
        stepRecords: [
          {
            stepId: "step-summarize",
            nodeName: "execute_skill",
            status: "completed",
            skillName: "summarize_findings",
            timestamp: "2026-03-22T00:00:00.500Z",
            details: {
              summary: realSummary,
            },
          },
          {
            stepId: "step-summarize",
            nodeName: "verify_step",
            status: "completed",
            timestamp: "2026-03-22T00:00:01.000Z",
            details: {
              passed: true,
              reason: "The step outcome matched the expected structured result.",
            },
          },
        ],
      };

      const finalized = { ...state, ...(await finalizeNode(state)) };
      const paths = await writeRunReport(reportsDir, finalized);
      const markdown = readFileSync(paths.markdownPath, "utf8");

      expect(finalized.finalReport?.summary).toBe(realSummary);
      expect(markdown).toContain(`- summary: ${realSummary}`);
      expect(markdown).not.toContain("- summary: Completed 1 steps.");
    } finally {
      rmSync(reportsDir, { recursive: true, force: true });
    }
  });

  it("writes backend product-list page summary and five visible product items into the markdown", async () => {
    const reportsDir = mkdtempSync(path.join(os.tmpdir(), "final-report-alibaba-"));

    try {
      const state = buildCompletedAlibabaProductState();
      const finalized = { ...state, ...(await finalizeNode(state)) };
      const paths = await writeRunReport(reportsDir, finalized);
      const markdown = readFileSync(paths.markdownPath, "utf8");

      expect(finalized.finalReport?.summary).toContain("Detected backend product list page with 6 visible product rows.");
      expect(finalized.finalReport?.deliverableItems).toHaveLength(5);
      expect(markdown).toContain("- summary: Detected backend product list page with 6 visible product rows. Columns: Product, Status, Price, Updated, Actions. Read-only only; no write actions were executed.");
      expect(markdown).toContain("## Final Deliverable");
      expect(markdown).toContain(`1. title: ${PRODUCT_ONE}`);
      expect(markdown).toContain("summary: status: Active; price: US $12.50; updated: 2026-03-21 09:12.");
      expect(markdown).toContain(`4. title: ${PRODUCT_FOUR}`);
      expect(markdown).toContain("summary: status: Draft; price: US $9.80; updated: 2026-03-20 17:32.");
      expect(markdown).not.toContain("Captured 3 visible listing items");
    } finally {
      rmSync(reportsDir, { recursive: true, force: true });
    }
  });

  it("writes a multi-section Alibaba backoffice audit report with home, product, and data dashboard sections", async () => {
    const reportsDir = mkdtempSync(path.join(os.tmpdir(), "final-report-alibaba-multipage-"));

    try {
      const state = buildCompletedAlibabaMultipageAuditState();
      const finalized = { ...state, ...(await finalizeNode(state)) };
      const paths = await writeRunReport(reportsDir, finalized);
      const markdown = readFileSync(paths.markdownPath, "utf8");

      expect(finalized.finalReport?.summary).toContain("Completed readonly audit across 3 backend pages.");
      expect(markdown).toContain("## 后台首页");
      expect(markdown).toContain("近7日全店曝光");
      expect(markdown).toContain("## 商品管理");
      expect(markdown).toContain("- visible rows: 10");
      expect(markdown).toContain(AUDIT_PRODUCT);
      expect(markdown).toContain("## 数据参谋");
      expect(markdown).toContain("全店曝光次数");
      expect(markdown).toContain("及时回复率");
    } finally {
      rmSync(reportsDir, { recursive: true, force: true });
    }
  });

});
