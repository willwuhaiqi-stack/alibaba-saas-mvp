import { describe, expect, it } from "vitest";

import type { FinalReport } from "@browser-brain/shared";

import type { AlibabaInventoryReport } from "../src/runs/alibaba_backoffice_inventory";
import type { AlibabaP1UpgradeRunManifest } from "../src/runs/alibaba_p1_upgrade";
import { renderAlibabaBackofficeExecutiveReport } from "../src/runs/alibaba_backoffice_report";

function buildFinalReport(): FinalReport {
  return {
    status: "completed",
    summary: "Completed readonly audit across 3 backend pages.",
    completedSteps: ["后台首页", "商品管理", "数据参谋"],
    verificationSummary: "Verified readonly audit across 3 backend pages.",
    fallbackSummary: "",
    artifactPaths: [],
    pageSections: [
      {
        pageKind: "seller_home_dashboard",
        heading: "后台首页",
        summary: "Captured seller home dashboard signals.",
        keySignals: ["近7日全店曝光3021", "审核不通过产品15"],
      },
      {
        pageKind: "backend_product_list",
        heading: "商品管理",
        summary: "Detected backend product list page with 10 visible product rows.",
        visibleRowCount: 10,
      },
      {
        pageKind: "seller_data_dashboard",
        heading: "数据参谋",
        summary: "Captured seller data dashboard metrics.",
        metrics: [
          { label: "全店曝光次数", value: "405" },
          { label: "全店点击次数", value: "7" },
          { label: "店铺访问人数", value: "6" },
          { label: "商机量", value: "0" },
        ],
      },
    ],
  };
}

function buildInventory(): AlibabaInventoryReport {
  return {
    generatedAt: "2026-03-23T18:00:00.000+08:00",
    sourceRunId: "alibaba-backoffice-multipage-readonly-123",
    moduleMap: [],
    emptyStateReports: [],
    fewRecordsTemplates: [],
    completedAuditUpgradeEntries: [],
    executiveReportUpgradeRules: [],
    optimizationSuggestions: [],
    platformCapabilities: [],
  };
}

function buildManifest(outcomes: Array<{ moduleKey: "trade_management" | "message_center"; outcomeKind: "empty" | "few_records" | "completed_ready" | "completed" }>): AlibabaP1UpgradeRunManifest {
  return {
    generatedAt: "2026-03-23T18:10:00.000+08:00",
    profileId: "alibaba-seller",
    source: "real_page_trigger",
    summary: outcomes.map((item) => `${item.moduleKey}:${item.outcomeKind}`).join(" | "),
    results: outcomes.map((item) => ({
      moduleKey: item.moduleKey,
      moduleName: item.moduleKey === "trade_management" ? "交易管理" : "商机沟通",
      outcomeKind: item.outcomeKind,
      targetUrl: item.moduleKey === "trade_management" ? "https://biz.alibaba.com/ta/list/scene/mainList.htm" : "https://message.alibaba.com/message/default.htm",
      finalUrl: item.moduleKey === "trade_management" ? "https://biz.alibaba.com/ta/list/scene/mainList.htm" : "https://message.alibaba.com/message/default.htm",
      pageTitle: item.moduleKey === "trade_management" ? "所有订单" : "商机沟通",
      pageType: "list",
      verificationStatus: item.outcomeKind === "empty" ? "verified_reachable_but_empty" : "verified_reachable_with_data",
      dataState: item.outcomeKind === "empty" ? "empty" : "non-empty",
      recordCount: item.outcomeKind === "empty" ? 0 : item.outcomeKind === "few_records" ? 3 : 5,
      evidencePaths: [],
      summary: item.outcomeKind,
    })),
  };
}

describe("alibaba backoffice executive report", () => {
  it("writes real empty-state status into the boss report", () => {
    const markdown = renderAlibabaBackofficeExecutiveReport({
      generatedAt: "2026-03-23T18:20:00.000+08:00",
      multipageRunId: "alibaba-backoffice-multipage-readonly-123",
      multipageFinalReport: buildFinalReport(),
      inventoryReport: buildInventory(),
      p1UpgradeManifest: buildManifest([
        { moduleKey: "trade_management", outcomeKind: "empty" },
        { moduleKey: "message_center", outcomeKind: "empty" },
      ]),
      sourceKind: "real",
    });

    expect(markdown).toContain("数据来源：真实后台结果");
    expect(markdown).toContain("交易管理页面已真实到达，但当前没有真实业务数据");
    expect(markdown).toContain("商机沟通页面已真实到达，但当前没有真实业务数据");
  });

  it("upgrades the boss report language for few-records rehearsal", () => {
    const markdown = renderAlibabaBackofficeExecutiveReport({
      generatedAt: "2026-03-23T18:20:00.000+08:00",
      multipageRunId: "alibaba-backoffice-multipage-readonly-123",
      multipageFinalReport: buildFinalReport(),
      inventoryReport: buildInventory(),
      p1UpgradeManifest: buildManifest([
        { moduleKey: "trade_management", outcomeKind: "few_records" },
        { moduleKey: "message_center", outcomeKind: "few_records" },
      ]),
      sourceKind: "exercise",
    });

    expect(markdown).toContain("数据来源：演练结果，仅用于验证升级规则");
    expect(markdown).toContain("已出现少量真实记录，可开始做初步业务观察");
    expect(markdown).toContain("当前已进入少量真实记录版模块：交易管理、商机沟通");
  });

  it("upgrades the boss report language for completed/completed_ready rehearsal", () => {
    const markdown = renderAlibabaBackofficeExecutiveReport({
      generatedAt: "2026-03-23T18:20:00.000+08:00",
      multipageRunId: "alibaba-backoffice-multipage-readonly-123",
      multipageFinalReport: buildFinalReport(),
      inventoryReport: buildInventory(),
      p1UpgradeManifest: buildManifest([
        { moduleKey: "trade_management", outcomeKind: "completed" },
        { moduleKey: "message_center", outcomeKind: "completed_ready" },
      ]),
      sourceKind: "exercise",
    });

    expect(markdown).toContain("已达到完整代表页审计条件");
    expect(markdown).toContain("当前已进入完整代表页审计路径模块：交易管理、商机沟通");
  });
});
