import { describe, expect, it } from "vitest";

import type { AlibabaInventoryReport } from "../src/runs/alibaba_backoffice_inventory";
import type { AlibabaP1UpgradeRunManifest } from "../src/runs/alibaba_p1_upgrade";
import {
  buildBackofficePlatformCapabilityReport,
  buildBackofficeReadonlyAuditReportSkeleton,
  classifyBackofficeAuditStage,
  renderBackofficePlatformCapabilityMarkdown,
} from "../src/runs/backoffice_platform";

function buildInventoryReport(): AlibabaInventoryReport {
  return {
    generatedAt: "2026-03-23T10:00:00.000+08:00",
    sourceRunId: "alibaba-backoffice-multipage-readonly-123",
    moduleMap: [
      {
        moduleName: "后台首页",
        route: "https://i.alibaba.com/index.htm",
        pageType: "dashboard",
        category: "overview",
        reachability: "verified",
        verificationStatus: "verified_reachable_with_data",
        dataState: "non-empty",
        suitableForReadonlyAudit: true,
        verified: true,
        priority: "P0",
        listAuditUpgradeState: null,
        recordCount: null,
        evidencePaths: ["D:/3.21agent/reports/alibaba-backoffice-multipage-readonly-123.json"],
        notes: "validated sample",
      },
      {
        moduleName: "商品管理",
        route: "https://i.alibaba.com/prod/product_manage#/product/all",
        pageType: "list",
        category: "list",
        reachability: "verified",
        verificationStatus: "verified_reachable_with_data",
        dataState: "non-empty",
        suitableForReadonlyAudit: true,
        verified: true,
        priority: "P0",
        listAuditUpgradeState: "completed_audit_ready",
        recordCount: 10,
        evidencePaths: ["D:/3.21agent/reports/alibaba-backoffice-multipage-readonly-123.json"],
        notes: "validated sample",
      },
      {
        moduleName: "交易管理",
        route: "https://biz.alibaba.com/ta/list/scene/mainList.htm",
        pageType: "list",
        category: "list",
        reachability: "verified",
        verificationStatus: "verified_reachable_but_empty",
        dataState: "empty",
        suitableForReadonlyAudit: true,
        verified: true,
        priority: "P1",
        listAuditUpgradeState: "verified_reachable_but_empty",
        recordCount: 0,
        evidencePaths: ["D:/3.21agent/reports/alibaba-trade-management-blocker-123.json"],
        notes: "empty sample",
      },
    ],
    emptyStateReports: [],
    fewRecordsTemplates: [],
    completedAuditUpgradeEntries: [],
    executiveReportUpgradeRules: [],
    optimizationSuggestions: [],
    platformCapabilities: [],
  };
}

function buildP1Manifest(): AlibabaP1UpgradeRunManifest {
  return {
    generatedAt: "2026-03-23T11:00:00.000+08:00",
    profileId: "alibaba-seller",
    source: "real_page_trigger",
    summary: "交易管理:empty | 商机沟通:empty",
    results: [
      {
        moduleKey: "trade_management",
        moduleName: "交易管理",
        outcomeKind: "empty",
        targetUrl: "https://biz.alibaba.com/ta/list/scene/mainList.htm",
        finalUrl: "https://biz.alibaba.com/ta/list/scene/mainList.htm",
        pageTitle: "所有订单",
        pageType: "list",
        verificationStatus: "verified_reachable_but_empty",
        dataState: "empty",
        recordCount: 0,
        evidencePaths: ["D:/3.21agent/reports/alibaba-trade-management-blocker-123.json"],
        summary: "trade empty",
      },
      {
        moduleKey: "message_center",
        moduleName: "商机沟通",
        outcomeKind: "empty",
        targetUrl: "https://message.alibaba.com/message/default.htm",
        finalUrl: "https://message.alibaba.com/message/default.htm",
        pageTitle: "商机沟通",
        pageType: "list",
        verificationStatus: "verified_reachable_but_empty",
        dataState: "empty",
        recordCount: 0,
        evidencePaths: ["D:/3.21agent/reports/alibaba-message-center-blocker-123.json"],
        summary: "message empty",
      },
    ],
  };
}

describe("backoffice platform abstraction", () => {
  it("classifies the generic audit stage", () => {
    expect(classifyBackofficeAuditStage(0)).toEqual({
      stage: "empty",
      nextStage: null,
      pageStatus: "reachable_but_empty",
    });

    expect(classifyBackofficeAuditStage(3)).toEqual({
      stage: "few_records",
      nextStage: null,
      pageStatus: "reachable_with_data",
    });

    expect(classifyBackofficeAuditStage(5)).toEqual({
      stage: "enough_records",
      nextStage: "completed_audit_ready",
      pageStatus: "reachable_with_data",
    });
  });

  it("builds a generic readonly audit report skeleton", () => {
    const skeleton = buildBackofficeReadonlyAuditReportSkeleton();

    expect(skeleton.pageBasics).toEqual([
      "module name",
      "targetUrl",
      "finalUrl",
      "pageTitle",
      "pageType",
    ]);
    expect(skeleton.recordSummary).toEqual(
      expect.arrayContaining(["primary title or subject", "status", "action column summary"]),
    );
    expect(skeleton.readonlyNotice).toBe("Read-only only; no write actions were executed.");
  });

  it("builds a platform capability report from validated Alibaba evidence", () => {
    const report = buildBackofficePlatformCapabilityReport(buildInventoryReport(), buildP1Manifest());

    expect(report.pageTypes).toEqual(["dashboard", "list", "detail", "form", "unknown"]);
    expect(report.pageStatuses).toEqual([
      "reachable_with_data",
      "reachable_but_empty",
      "blocked_auth",
      "blocked_permission",
      "blocked_unknown",
    ]);
    expect(report.auditStateMachine.states).toEqual([
      "empty",
      "few_records",
      "enough_records",
      "completed_audit_ready",
    ]);
    expect(report.platformCapabilities.some((item) => item.capabilityName === "Generic data-density state machine")).toBe(true);
    expect(report.adapterBoundaries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ layer: "platform_public", itemName: "Page type classification" }),
        expect.objectContaining({ layer: "alibaba_adapter", itemName: "Alibaba selectors" }),
      ]),
    );
    expect(report.upgradeExecutorSpec.currentAlibabaCommand).toBe("npm.cmd run alibaba:p1:upgrade");
    expect(report.newPlatformChecklist).toEqual(
      expect.arrayContaining([
        "Prepare a reusable logged-in profile or storage state for the target platform.",
        "Register the platform adapter into the generic upgrade executor contract.",
      ]),
    );
  });

  it("renders a readable platform capability markdown artifact", () => {
    const markdown = renderBackofficePlatformCapabilityMarkdown(
      buildBackofficePlatformCapabilityReport(buildInventoryReport(), buildP1Manifest()),
    );

    expect(markdown).toContain("# Backoffice Platform Capabilities V1");
    expect(markdown).toContain("## Platform Page Types and Statuses");
    expect(markdown).toContain("## Generic Audit State Machine");
    expect(markdown).toContain("## Platform Capability List V1");
    expect(markdown).toContain("## Alibaba Adapter Boundaries");
    expect(markdown).toContain("## Generic Upgrade Executor Contract");
    expect(markdown).toContain("## Future Platform Onboarding Checklist");
  });
});
