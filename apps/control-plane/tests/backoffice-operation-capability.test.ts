import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { executeBackofficeOperationCapabilityV1 } from "../src/runs/backoffice_operation_capability";

describe("backoffice operation capability", () => {
  it("builds four capability instances under the shared platform framework and adapter contract", async () => {
    const reportsDir = mkdtempSync(path.join(os.tmpdir(), "backoffice-operation-capability-"));

    try {
      const topologyReportPath = path.join(reportsDir, "alibaba-write-sample-topology-1001.json");
      const topologyManifestPath = path.join(reportsDir, "alibaba-write-sample-topology-manifest-1001.json");
      const detailReportPath = path.join(reportsDir, "alibaba-write-sample-detail-probe-1002.json");
      const detailManifestPath = path.join(reportsDir, "alibaba-write-sample-detail-probe-manifest-1002.json");
      const conclusionReportPath = path.join(reportsDir, "alibaba-write-sample-conclusion-state-1003.json");
      const conclusionManifestPath = path.join(reportsDir, "alibaba-write-sample-conclusion-state-manifest-1003.json");
      const multipageReportPath = path.join(reportsDir, "alibaba-backoffice-multipage-readonly-1004.json");
      const inventoryJsonPath = path.join(reportsDir, "alibaba-backoffice-inventory-v1-1005.json");
      const inventoryMarkdownPath = path.join(reportsDir, "alibaba-backoffice-inventory-v1-1005.md");
      const inventoryManifestPath = path.join(reportsDir, "alibaba-backoffice-inventory-v1-manifest-1005.json");
      const p1ManifestPath = path.join(reportsDir, "alibaba-p1-upgrade-run-1006.json");

      writeFileSync(
        topologyReportPath,
        JSON.stringify(
          {
            blockerType: "detail_page_probe_needed",
          },
          null,
          2,
        ),
        "utf8",
      );
      writeFileSync(
        topologyManifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-24T09:00:00.000Z",
            reportJsonPath: topologyReportPath,
            reportMarkdownPath: path.join(reportsDir, "alibaba-write-sample-topology-1001.md"),
          },
          null,
          2,
        ),
        "utf8",
      );
      writeFileSync(
        detailReportPath,
        JSON.stringify(
          {
            sameItemNavigation: {
              sameItemNavigation: true,
            },
            detailActionConclusion: {
              exists: false,
            },
          },
          null,
          2,
        ),
        "utf8",
      );
      writeFileSync(
        detailManifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-24T09:10:00.000Z",
            reportJsonPath: detailReportPath,
            reportMarkdownPath: path.join(reportsDir, "alibaba-write-sample-detail-probe-1002.md"),
          },
          null,
          2,
        ),
        "utf8",
      );
      writeFileSync(
        conclusionReportPath,
        JSON.stringify(
          {
            monitoringState: "conclusion_waiting",
            comparisonOutcome: "no_key_change",
            comparisonSummary: "No key change was detected. Continue keeping the conclusion state.",
            conclusionStateContract: {
              currentState: "concluded_no_low_risk_toggle_surface",
              blockerType: "scan_complete_no_low_risk_toggle_surface",
              reopenConditions: [
                "A new status-specific field appears.",
                "A new status-specific menu item appears.",
              ],
            },
            baselineSnapshot: {
              generatedAt: "2026-03-24T09:15:00.000Z",
            },
            latestDiff: {
              changeLevel: "no_change",
              reopenThresholdMet: false,
              addedStatusSignals: [],
              addedHiddenMenus: [],
              addedTabs: [],
              reasons: ["no_relevant_drift"],
            },
            reevaluationPath: {
              recommendedSurface: "detail_page",
              locatorWork:
                "Rerun the same-item detail-page deep probe on the stable edit-entry path and compare against the stored baseline.",
              preconditionToVerify: "A reopen-triggering surface change has been detected.",
              whyThisIsMinimal: "Only the proven detail-page surface needs reevaluation.",
            },
          },
          null,
          2,
        ),
        "utf8",
      );
      writeFileSync(
        conclusionManifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-24T09:16:00.000Z",
            reportJsonPath: conclusionReportPath,
            reportMarkdownPath: path.join(reportsDir, "alibaba-write-sample-conclusion-state-1003.md"),
          },
          null,
          2,
        ),
        "utf8",
      );
      writeFileSync(
        multipageReportPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-24T09:20:00.000Z",
            finalReport: {
              pageSections: [
                {
                  pageKind: "seller_data_dashboard",
                  heading: "数据参谋",
                  summary:
                    "Captured seller data dashboard metrics including exposure, clicks, visitors, and response quality.",
                  metrics: [
                    { label: "全店曝光次数", value: "405", trend: "-52.8%" },
                    { label: "全店点击次数", value: "7", trend: "-53.4%" },
                    { label: "店铺访问人数", value: "6", trend: "-50%" },
                  ],
                  keySignals: [
                    "数据总览运营常用 全店曝光次数405",
                    "流量分析更多 流量来源TOP 1系统推荐",
                  ],
                },
              ],
            },
          },
          null,
          2,
        ),
        "utf8",
      );
      writeFileSync(
        inventoryJsonPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-24T09:21:00.000Z",
            moduleMap: [
              {
                moduleName: "交易管理",
                route: "https://biz.alibaba.com/ta/list/scene/mainList.htm",
                pageType: "list",
                verificationStatus: "verified_reachable_but_empty",
                dataState: "empty",
                listAuditUpgradeState: "verified_reachable_but_empty",
                recordCount: 0,
                evidencePaths: [p1ManifestPath],
              },
              {
                moduleName: "数据参谋",
                route: "https://data.alibaba.com/",
                pageType: "dashboard",
                verificationStatus: "verified_reachable_with_data",
                dataState: "non-empty",
                evidencePaths: [multipageReportPath],
              },
              {
                moduleName: "鍟嗘満娌熼€?",
                route: "https://message.alibaba.com/message/default.htm",
                pageType: "list",
                verificationStatus: "verified_reachable_but_empty",
                dataState: "empty",
                listAuditUpgradeState: "verified_reachable_but_empty",
                recordCount: 0,
                evidencePaths: [p1ManifestPath],
              },
            ],
          },
          null,
          2,
        ),
        "utf8",
      );
      writeFileSync(inventoryMarkdownPath, "# inventory", "utf8");
      writeFileSync(
        inventoryManifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-24T09:21:30.000Z",
            inventoryJsonPath,
            inventoryMarkdownPath,
          },
          null,
          2,
        ),
        "utf8",
      );
      writeFileSync(
        p1ManifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-24T09:22:00.000Z",
            profileId: "alibaba-seller",
            source: "real_page_trigger",
            summary: "trade_management:empty | message_center:empty",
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
                evidencePaths: [inventoryJsonPath],
                summary: "Page is reachable but currently has no real order data.",
              },
              {
                moduleKey: "message_center",
                moduleName: "鍟嗘満娌熼€?",
                outcomeKind: "empty",
                targetUrl: "https://message.alibaba.com/message/default.htm",
                finalUrl: "https://message.alibaba.com/message/default.htm",
                pageTitle: "鍟嗘満娌熼€?",
                pageType: "list",
                verificationStatus: "verified_reachable_but_empty",
                dataState: "empty",
                recordCount: 0,
                evidencePaths: [inventoryJsonPath],
                summary: "Page is reachable but currently has no real inquiry data.",
              },
            ],
          },
          null,
          2,
        ),
        "utf8",
      );

      const result = await executeBackofficeOperationCapabilityV1(reportsDir);

      expect(result.report.capabilities).toHaveLength(4);
      expect(result.report.capabilitySummaries).toHaveLength(4);
      expect(result.report.adapterContracts).toHaveLength(4);
      expect(result.report.platformAssemblyPath).toEqual([
        "adapter contract input",
        "platform normalization",
        "capability decision chain",
        "capability summary",
        "panel / report / manifest / recent runs",
      ]);
      expect(result.report.capabilityTypeProfiles.map((item) => item.capabilityType)).toEqual(
        expect.arrayContaining(["guarded_write_sample", "readonly_monitor", "list_state_monitor"]),
      );

      const writeCapability = result.report.capabilities.find(
        (item) => item.capabilityId === "alibaba.product_management.single_product_status_toggle",
      );
      expect(writeCapability).toMatchObject({
        capabilityType: "guarded_write_sample",
        currentState: "blocked_concluded",
        comparisonOutcome: "no_key_change",
        monitoringState: "conclusion_waiting",
        executionEligibility: "blocked_by_conclusion_state",
      });
      const writeSummary = result.report.capabilitySummaries.find(
        (item) => item.capabilityId === "alibaba.product_management.single_product_status_toggle",
      );
      expect(writeSummary).toMatchObject({
        adapterSource: "alibaba_backoffice.product_management",
        blockerType: "scan_complete_no_low_risk_toggle_surface",
        executionEligibility: "blocked_by_conclusion_state",
        nextStageAllowed: false,
      });
      expect(writeSummary?.adapterContract).toMatchObject({
        blockerCandidate: "scan_complete_no_low_risk_toggle_surface",
        nextEvaluationPathCandidate: { pathId: "detail_page_reprobe" },
      });
      expect(writeSummary?.guardrails).toMatchObject({
        readonlyOnly: true,
        realExecutionForbidden: true,
      });
      expect(writeSummary?.nextEvaluationPath).toMatchObject({
        pathId: "detail_page_reprobe",
      });

      const readonlyCapability = result.report.capabilities.find(
        (item) => item.capabilityId === "alibaba.data_insights.dashboard_readonly_monitor",
      );
      expect(readonlyCapability).toMatchObject({
        capabilityType: "readonly_monitor",
        moduleName: "Alibaba Data Insights",
        pageSurface: "dashboard",
        currentState: "baseline_established",
        comparisonOutcome: "baseline_established",
        monitoringState: "monitoring_active",
        executionEligibility: "readonly_only",
        readonlyOnly: true,
      });

      const readonlyInstance = result.report.instances.find(
        (item) => item.capability.capabilityId === "alibaba.data_insights.dashboard_readonly_monitor",
      );
      expect(readonlyInstance?.guardrails).toMatchObject({
        readonlyOnly: true,
        dryRunAllowed: false,
        executionReadyEvaluationAllowed: false,
        realExecutionForbidden: true,
      });
      expect(readonlyInstance?.driftEngine).toMatchObject({
        comparisonOutcome: "baseline_established",
        reopenThresholdMet: false,
      });
      expect(readonlyInstance?.nextEvaluationPath).toMatchObject({
        recommendedSurface: "seller_data_dashboard",
      });
      expect(readonlyInstance?.adapterContract).toMatchObject({
        adapterSource: "alibaba_backoffice.data_insights",
      });

      const listMonitorCapability = result.report.capabilities.find(
        (item) => item.capabilityId === "alibaba.trade_management.list_state_monitor",
      );
      expect(listMonitorCapability).toMatchObject({
        capabilityType: "list_state_monitor",
        moduleName: "Alibaba Trade Management",
        pageSurface: "list",
        currentState: "baseline_established",
        comparisonOutcome: "baseline_established",
        monitoringState: "monitoring_active",
        executionEligibility: "readonly_only",
        readonlyOnly: true,
      });

      const listMonitorInstance = result.report.instances.find(
        (item) => item.capability.capabilityId === "alibaba.trade_management.list_state_monitor",
      );
      expect(listMonitorInstance?.stateEvidence).toMatchObject({
        surfaceState: "empty",
        reachabilityState: "reachable_but_empty",
        verificationStatus: "verified_reachable_but_empty",
        dataState: "empty",
        recordCount: 0,
      });
      expect(listMonitorInstance?.guardrails).toMatchObject({
        readonlyOnly: true,
        dryRunAllowed: false,
        executionReadyEvaluationAllowed: false,
        realExecutionForbidden: true,
      });
      expect(listMonitorInstance?.driftEngine).toMatchObject({
        comparisonOutcome: "baseline_established",
        reopenThresholdMet: false,
      });
      expect(listMonitorInstance?.nextEvaluationPath).toMatchObject({
        recommendedSurface: "seller_trade_list",
      });
      expect(listMonitorInstance?.adapterContract).toMatchObject({
        adapterSource: "alibaba_backoffice.trade_management",
      });

      const inquiryMonitorCapability = result.report.capabilities.find(
        (item) => item.capabilityId === "alibaba.inquiry_communication.list_state_monitor",
      );
      expect(inquiryMonitorCapability).toMatchObject({
        capabilityType: "list_state_monitor",
        moduleName: "Alibaba Inquiry Communication",
        pageSurface: "list",
        currentState: "baseline_established",
        comparisonOutcome: "baseline_established",
        monitoringState: "monitoring_active",
        executionEligibility: "readonly_only",
        readonlyOnly: true,
      });

      const inquiryMonitorInstance = result.report.instances.find(
        (item) => item.capability.capabilityId === "alibaba.inquiry_communication.list_state_monitor",
      );
      expect(inquiryMonitorInstance?.stateEvidence).toMatchObject({
        surfaceState: "empty",
        reachabilityState: "reachable_but_empty",
        verificationStatus: "verified_reachable_but_empty",
        dataState: "empty",
        recordCount: 0,
      });
      expect(inquiryMonitorInstance?.nextEvaluationPath).toMatchObject({
        recommendedSurface: "seller_message_list",
      });
      expect(inquiryMonitorInstance?.adapterContract).toMatchObject({
        adapterSource: "alibaba_backoffice.inquiry_communication",
      });

      const manifest = JSON.parse(readFileSync(result.manifestPath, "utf8")) as {
        capabilityCount: number;
        capabilityIds: string[];
        capabilitySummaries: Array<{ capabilityId: string; blockerType: string; nextStageAllowed: boolean; adapterSource: string }>;
      };
      expect(manifest.capabilityCount).toBe(4);
      expect(manifest.capabilityIds).toEqual(
        expect.arrayContaining([
          "alibaba.product_management.single_product_status_toggle",
          "alibaba.data_insights.dashboard_readonly_monitor",
          "alibaba.trade_management.list_state_monitor",
          "alibaba.inquiry_communication.list_state_monitor",
        ]),
      );
      expect(manifest.capabilitySummaries).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            capabilityId: "alibaba.trade_management.list_state_monitor",
            adapterSource: "alibaba_backoffice.trade_management",
            blockerType: "not_applicable_list_monitor",
            nextStageAllowed: false,
          }),
          expect.objectContaining({
            capabilityId: "alibaba.inquiry_communication.list_state_monitor",
            adapterSource: "alibaba_backoffice.inquiry_communication",
            blockerType: "not_applicable_list_monitor",
            nextStageAllowed: false,
          }),
        ]),
      );
      expect(result.manifestPath).toContain("backoffice-operation-capability-v1-manifest-");
    } finally {
      rmSync(reportsDir, { recursive: true, force: true });
    }
  });
});
