import { describe, expect, it } from "vitest";

import type { FinalReport } from "@browser-brain/shared";

import {
  MODULE,
  buildAlibabaCompletedAuditUpgradeEntries,
  buildAlibabaEmptyStateOptimizationSuggestions,
  buildAlibabaEmptyStateReadonlyReport,
  buildAlibabaExecutiveReportUpgradeRules,
  buildAlibabaFewRecordsTemplates,
  buildAlibabaInventoryReport,
  buildAlibabaModuleMap,
  classifyAlibabaEmptyListState,
  classifyAlibabaListAuditUpgradeState,
  inferAlibabaPageType,
  renderAlibabaInventoryMarkdown,
  type AlibabaDiscoveredModule,
} from "../src/runs/alibaba_backoffice_inventory";

function buildFinalReport(): FinalReport {
  return {
    status: "completed",
    summary: "Completed readonly audit across 3 backend pages.",
    completedSteps: [MODULE.sellerHome, MODULE.productList, MODULE.dataDashboard],
    verificationSummary: "Verified readonly audit across 3 backend pages.",
    fallbackSummary: "Structured fallback summary.",
    artifactPaths: ["D:/3.21agent/reports/alibaba-backoffice-multipage-readonly-sample.json"],
    pageSections: [
      {
        pageKind: "seller_home_dashboard",
        heading: MODULE.sellerHome,
        summary: "Captured seller home dashboard signals.",
        metrics: [{ label: "近7日全店曝光", value: "3021", trend: "14945" }],
        keySignals: ["审核不通过产品15"],
      },
      {
        pageKind: "backend_product_list",
        heading: MODULE.productList,
        summary: "Detected backend product list page with 10 visible product rows.",
        visibleRowCount: 10,
        columnHeaders: ["营销品名", "价格", "状态"],
        deliverableItems: [{ title: "Test Product", href: null, summary: "status: 审核不通过; price: US $100.00." }],
      },
      {
        pageKind: "seller_data_dashboard",
        heading: MODULE.dataDashboard,
        summary: "Captured seller data dashboard metrics.",
        metrics: [{ label: "全店曝光次数", value: "405", trend: "-52.8%" }],
        keySignals: ["搜索曝光次数359"],
      },
    ],
  };
}

function buildDiscoveredModules(): AlibabaDiscoveredModule[] {
  return [
    { moduleName: MODULE.home, route: "https://i.alibaba.com/", evidencePaths: ["D:/3.21agent/reports/module-discovery.json"] },
    { moduleName: "店铺管理", route: "https://iesite.alibaba.com/esite/change.htm", evidencePaths: ["D:/3.21agent/reports/module-discovery.json"] },
    { moduleName: MODULE.productList, route: "https://hz-productposting.alibaba.com/product/products_manage.htm", evidencePaths: ["D:/3.21agent/reports/module-discovery.json"] },
    { moduleName: MODULE.dataDashboard, route: "https://data.alibaba.com/", evidencePaths: ["D:/3.21agent/reports/module-discovery.json"] },
    { moduleName: "营销中心", route: "https://i.alibaba.com/ads/index.htm", evidencePaths: ["D:/3.21agent/reports/module-discovery.json"] },
    { moduleName: MODULE.trade, route: "https://biz.alibaba.com/trade/overview/home.html", evidencePaths: ["D:/3.21agent/reports/module-discovery.json"] },
    { moduleName: MODULE.message, route: "https://message.alibaba.com/message/trans/onepageBridge.htm", evidencePaths: ["D:/3.21agent/reports/module-discovery.json"] },
  ];
}

function buildEmptyTradeReport() {
  return buildAlibabaEmptyStateReadonlyReport({
    moduleName: MODULE.trade,
    targetUrl: "https://biz.alibaba.com/ta/list/scene/mainList.htm",
    finalUrl: "https://biz.alibaba.com/ta/list/scene/mainList.htm",
    pageTitle: "所有订单",
    pageType: "list",
    matchedSelectors: [],
    blockingLayer: "empty_list",
    snapshotText: "当前还没有订单",
    evidencePaths: ["D:/3.21agent/reports/alibaba-trade-management-blocker.json"],
  });
}

function buildEmptyMessageReport() {
  return buildAlibabaEmptyStateReadonlyReport({
    moduleName: MODULE.message,
    targetUrl: "https://message.alibaba.com/message/default.htm",
    finalUrl: "https://message.alibaba.com/message/default.htm",
    pageTitle: "商机沟通",
    pageType: "list",
    matchedSelectors: ["text=0 result(s)"],
    blockingLayer: "empty_list",
    snapshotText: "商机列表\n0 result(s)\n暂无数据展示",
    evidencePaths: ["D:/3.21agent/reports/alibaba-message-center-blocker.json"],
  });
}

describe("alibaba backoffice inventory", () => {
  it("classifies verified and discovered modules into a module map", () => {
    const moduleMap = buildAlibabaModuleMap(
      buildDiscoveredModules(),
      buildFinalReport(),
      ["D:/3.21agent/reports/alibaba-backoffice-multipage-readonly-sample.json"],
    );

    const sellerHome = moduleMap.find((entry) => entry.moduleName === MODULE.sellerHome);
    const productList = moduleMap.find((entry) => entry.moduleName === MODULE.productList);
    const marketing = moduleMap.find((entry) => entry.moduleName === "营销中心");

    expect(sellerHome).toMatchObject({
      reachability: "verified",
      verificationStatus: "verified_reachable_with_data",
      priority: "P0",
      verified: true,
      category: "overview",
    });
    expect(productList).toMatchObject({
      reachability: "verified",
      verificationStatus: "verified_reachable_with_data",
      pageType: "list",
      verified: true,
      priority: "P0",
      listAuditUpgradeState: "completed_audit_ready",
      recordCount: 10,
    });
    expect(marketing).toMatchObject({
      reachability: "visible",
      verificationStatus: "visible_not_verified",
      verified: false,
      priority: "P2",
    });
  });

  it("infers page type without misclassifying unknown modules", () => {
    expect(inferAlibabaPageType(MODULE.dataDashboard, "https://data.alibaba.com/")).toBe("dashboard");
    expect(inferAlibabaPageType(MODULE.productList, "https://hz-productposting.alibaba.com/product/products_manage.htm")).toBe("list");
    expect(inferAlibabaPageType("服务中心", "https://my-health.alibaba.com/violation/appeal.htm")).toBe("list");
    expect(inferAlibabaPageType("未知模块", null)).toBe("unknown");
  });

  it("classifies reachable list pages with empty-state evidence as verified_reachable_but_empty", () => {
    const classified = classifyAlibabaEmptyListState({
      pageType: "list",
      matchedSelectors: ["text=0 result(s)"],
      snapshotText: "当前还没有订单\n0 result(s)\n暂无数据展示",
    });

    expect(classified.verificationStatus).toBe("verified_reachable_but_empty");
    expect(classified.dataState).toBe("empty");
    expect(classified.emptyStateEvidence.map((item) => item.value)).toEqual(
      expect.arrayContaining(["当前还没有订单", "0 result(s)", "暂无数据展示"]),
    );
  });

  it("classifies list audit upgrade states for 0, 1~4, and >=5 records", () => {
    expect(classifyAlibabaListAuditUpgradeState(0)).toEqual({
      currentState: "verified_reachable_but_empty",
      nextState: null,
      dataState: "empty",
    });

    expect(classifyAlibabaListAuditUpgradeState(3)).toEqual({
      currentState: "verified_reachable_with_few_records",
      nextState: null,
      dataState: "non-empty",
    });

    expect(classifyAlibabaListAuditUpgradeState(5)).toEqual({
      currentState: "verified_reachable_with_enough_records",
      nextState: "completed_audit_ready",
      dataState: "non-empty",
    });
  });

  it("does not misclassify empty-state lists as auth failures or permission failures", () => {
    const report = buildEmptyTradeReport();

    expect(report.verificationStatus).toBe("verified_reachable_but_empty");
    expect(report.dataState).toBe("empty");
    expect(report.verificationStatus).not.toBe("blocked_auth");
    expect(report.verificationStatus).not.toBe("blocked_permission");
  });

  it("builds inventory reports with empty-state module status updates and upgrade artifacts", () => {
    const report = buildAlibabaInventoryReport(
      "2026-03-23T12:00:00.000+08:00",
      "alibaba-backoffice-multipage-readonly-1234567890",
      buildDiscoveredModules(),
      buildFinalReport(),
      ["D:/3.21agent/reports/alibaba-backoffice-multipage-readonly-sample.json"],
      [buildEmptyTradeReport(), buildEmptyMessageReport()],
    );

    const trade = report.moduleMap.find((entry) => entry.moduleName === MODULE.trade);
    const message = report.moduleMap.find((entry) => entry.moduleName === MODULE.message);

    expect(trade).toMatchObject({
      verificationStatus: "verified_reachable_but_empty",
      dataState: "empty",
      verified: true,
      listAuditUpgradeState: "verified_reachable_but_empty",
      recordCount: 0,
    });
    expect(message).toMatchObject({
      verificationStatus: "verified_reachable_but_empty",
      dataState: "empty",
      verified: true,
      listAuditUpgradeState: "verified_reachable_but_empty",
      recordCount: 0,
    });
    expect(report.emptyStateReports).toHaveLength(2);
    expect(report.fewRecordsTemplates).toHaveLength(2);
    expect(report.completedAuditUpgradeEntries).toHaveLength(2);
    expect(report.executiveReportUpgradeRules).toHaveLength(2);
    expect(report.platformCapabilities.some((item) => item.capabilityArea === "空态只读审计")).toBe(true);
    expect(report.platformCapabilities.some((item) => item.capabilityArea === "列表页升级状态机")).toBe(true);
  });

  it("builds empty-state optimization suggestions for trade management and message center", () => {
    const suggestions = buildAlibabaEmptyStateOptimizationSuggestions([buildEmptyTradeReport(), buildEmptyMessageReport()]);

    expect(suggestions.map((item) => item.moduleName)).toEqual([MODULE.trade, MODULE.message]);
    expect(suggestions.every((item) => item.platformCapabilityCandidate)).toBe(true);
  });

  it("builds reusable few-record templates and completed audit upgrade entries for P1 list pages", () => {
    const templates = buildAlibabaFewRecordsTemplates();
    const upgradeEntries = buildAlibabaCompletedAuditUpgradeEntries();
    const executiveRules = buildAlibabaExecutiveReportUpgradeRules();

    expect(templates.map((item) => item.moduleName)).toEqual([MODULE.trade, MODULE.message]);
    expect(templates.every((item) => item.currentState === "verified_reachable_with_few_records")).toBe(true);
    expect(upgradeEntries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          moduleName: MODULE.trade,
          currentState: "verified_reachable_with_enough_records",
          nextState: "completed_audit_ready",
        }),
        expect.objectContaining({
          moduleName: MODULE.message,
          currentState: "verified_reachable_with_enough_records",
          nextState: "completed_audit_ready",
        }),
      ]),
    );
    expect(executiveRules).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ moduleName: MODULE.trade }),
        expect.objectContaining({ moduleName: MODULE.message }),
      ]),
    );
  });

  it("renders a readable markdown inventory report with upgrade-state sections", () => {
    const markdown = renderAlibabaInventoryMarkdown(
      buildAlibabaInventoryReport(
        "2026-03-23T12:00:00.000+08:00",
        "alibaba-backoffice-multipage-readonly-1234567890",
        buildDiscoveredModules(),
        buildFinalReport(),
        ["D:/3.21agent/reports/alibaba-backoffice-multipage-readonly-sample.json"],
        [buildEmptyTradeReport()],
      ),
    );

    expect(markdown).toContain("# 阿里后台全后台只读盘点 V1");
    expect(markdown).toContain("## 统一空态只读报告模板");
    expect(markdown).toContain("## P1 列表页升级状态机");
    expect(markdown).toContain("verified_reachable_with_few_records");
    expect(markdown).toContain("completed_audit_ready");
    expect(markdown).toContain("## 少量真实记录模板");
    expect(markdown).toContain("## completed 审计升级入口");
    expect(markdown).toContain("## 老板版报告升级规则");
    expect(markdown).toContain("### 交易管理");
    expect(markdown).toContain("Read-only only; no write actions were executed.");
  });
});
