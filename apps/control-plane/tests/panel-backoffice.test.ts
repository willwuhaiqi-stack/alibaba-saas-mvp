import { mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { getBackofficeActionCommand, getBackofficePanelSummary } from "../src/panel/backoffice_hub";

function createConfig(reportsDir: string) {
  return {
    app: {
      rootDir: "D:/3.21agent",
      reportsDir,
    },
  } as any;
}

describe("panel backoffice hub", () => {
  it("reads latest reports, recent run history, and changes since previous into a single summary", () => {
    const reportsDir = mkdtempSync(path.join(os.tmpdir(), "panel-backoffice-"));

    try {
      const alibabaLatestPath = path.join(reportsDir, "alibaba-backoffice-report-v1-latest.md");
      const platformLatestPath = path.join(reportsDir, "backoffice-platform-capabilities-v1-latest.md");
      const readonlyInvocationDeliveryLatestPath = path.join(reportsDir, "brain-readonly-invocation-delivery-v1-latest.md");
      const bossMetaPath = path.join(reportsDir, "alibaba-backoffice-report-v1-latest.meta.json");
      const platformMetaPath = path.join(reportsDir, "backoffice-platform-capabilities-v1-latest.meta.json");
      const readonlyInvocationDeliveryMetaPath = path.join(reportsDir, "brain-readonly-invocation-delivery-v1-latest.meta.json");
      const auditManifestPath = path.join(reportsDir, "alibaba-backoffice-audit-run-1774255798276.json");
      const inventoryManifestPath = path.join(reportsDir, "alibaba-backoffice-inventory-v1-manifest-1774260164147.json");
      const previousP1ManifestPath = path.join(reportsDir, "alibaba-p1-upgrade-run-1774262549947.json");
      const latestP1ManifestPath = path.join(reportsDir, "alibaba-p1-upgrade-run-1774263242280.json");
      const platformRunManifestPath = path.join(reportsDir, "backoffice-platform-capabilities-v1-run-1774264109585.json");
      const dryRunReportJsonPath = path.join(reportsDir, "alibaba-write-sample-dry-run-1774265100001.json");
      const dryRunReportMarkdownPath = path.join(reportsDir, "alibaba-write-sample-dry-run-1774265100001.md");
      const dryRunManifestPath = path.join(reportsDir, "alibaba-write-sample-dry-run-manifest-1774265100001.json");
      const topologyReportJsonPath = path.join(reportsDir, "alibaba-write-sample-topology-1774265050001.json");
      const topologyReportMarkdownPath = path.join(reportsDir, "alibaba-write-sample-topology-1774265050001.md");
      const topologyManifestPath = path.join(reportsDir, "alibaba-write-sample-topology-manifest-1774265050001.json");
      const detailProbeReportJsonPath = path.join(reportsDir, "alibaba-write-sample-detail-probe-1774265070001.json");
      const detailProbeReportMarkdownPath = path.join(reportsDir, "alibaba-write-sample-detail-probe-1774265070001.md");
      const detailProbeManifestPath = path.join(reportsDir, "alibaba-write-sample-detail-probe-manifest-1774265070001.json");
      const conclusionReportJsonPath = path.join(reportsDir, "alibaba-write-sample-conclusion-state-1774265085001.json");
      const conclusionReportMarkdownPath = path.join(reportsDir, "alibaba-write-sample-conclusion-state-1774265085001.md");
      const conclusionManifestPath = path.join(reportsDir, "alibaba-write-sample-conclusion-state-manifest-1774265085001.json");
      const capabilityReportJsonPath = path.join(reportsDir, "backoffice-operation-capability-v1-1774265092001.json");
      const capabilityReportMarkdownPath = path.join(reportsDir, "backoffice-operation-capability-v1-1774265092001.md");
      const capabilityManifestPath = path.join(reportsDir, "backoffice-operation-capability-v1-manifest-1774265092001.json");
      const executionReportJsonPath = path.join(reportsDir, "alibaba-write-sample-execution-1774265200001.json");
      const executionReportMarkdownPath = path.join(reportsDir, "alibaba-write-sample-execution-1774265200001.md");
      const executionManifestPath = path.join(reportsDir, "alibaba-write-sample-execution-manifest-1774265200001.json");
      const readonlyInvocationDeliveryJsonPath = path.join(reportsDir, "brain-readonly-invocation-delivery-v1-latest.json");
      const readonlyInvocationDeliveryManifestPath = path.join(reportsDir, "brain-readonly-invocation-delivery-v1-run-1774265300001.json");
      const inventoryJsonPath = path.join(reportsDir, "alibaba-backoffice-inventory-v1-1774260164147.json");
      const inventoryMarkdownPath = path.join(reportsDir, "alibaba-backoffice-inventory-v1-1774260164147.md");
      const auditJsonPath = path.join(reportsDir, "alibaba-backoffice-multipage-readonly-1774255798272.json");
      const auditMarkdownPath = path.join(reportsDir, "alibaba-backoffice-multipage-readonly-1774255798272.md");

      writeFileSync(alibabaLatestPath, "# Alibaba latest\n\nCurrent boss report.", "utf8");
      writeFileSync(platformLatestPath, "# Platform latest\n\nCurrent platform report.", "utf8");
      writeFileSync(readonlyInvocationDeliveryLatestPath, "# Readonly Invocation Delivery Baseline V1\n\nSupports 3 readonly invocation capabilities.", "utf8");
      writeFileSync(
        inventoryJsonPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-23T10:02:44.147Z",
            sourceRunId: "alibaba-backoffice-multipage-readonly-1774255798272",
            moduleMap: [
              {
                moduleName: "后台首页",
                route: "https://i.alibaba.com/index.htm?spm=a2700.product_home_fy25.home_header.115.2ce26e583LWbSe",
                pageType: "dashboard",
                verificationStatus: "verified_reachable_with_data",
                dataState: "non-empty",
                suitableForReadonlyAudit: true,
                verified: true,
                priority: "P0",
                listAuditUpgradeState: null,
                recordCount: null,
                evidencePaths: [auditJsonPath, auditMarkdownPath, auditManifestPath],
              },
              {
                moduleName: "商品管理",
                route: "https://i.alibaba.com/prod/product_manage#/product/all",
                pageType: "list",
                verificationStatus: "verified_reachable_with_data",
                dataState: "non-empty",
                suitableForReadonlyAudit: true,
                verified: true,
                priority: "P0",
                listAuditUpgradeState: "completed_audit_ready",
                recordCount: 10,
                evidencePaths: [auditJsonPath, auditMarkdownPath, auditManifestPath],
              },
              {
                moduleName: "数据参谋",
                route: "https://data.alibaba.com/",
                pageType: "dashboard",
                verificationStatus: "verified_reachable_with_data",
                dataState: "non-empty",
                suitableForReadonlyAudit: true,
                verified: true,
                priority: "P0",
                listAuditUpgradeState: null,
                recordCount: null,
                evidencePaths: [auditJsonPath, auditMarkdownPath, auditManifestPath],
              },
              {
                moduleName: "交易管理",
                route: "https://biz.alibaba.com/ta/list/scene/mainList.htm",
                pageType: "list",
                verificationStatus: "verified_reachable_but_empty",
                dataState: "empty",
                suitableForReadonlyAudit: true,
                verified: true,
                priority: "P1",
                listAuditUpgradeState: "verified_reachable_but_empty",
                recordCount: 0,
                evidencePaths: [auditJsonPath, auditMarkdownPath, auditManifestPath],
              },
              {
                moduleName: "商机沟通",
                route: "https://message.alibaba.com/message/default.htm",
                pageType: "list",
                verificationStatus: "verified_reachable_but_empty",
                dataState: "empty",
                suitableForReadonlyAudit: true,
                verified: true,
                priority: "P1",
                listAuditUpgradeState: "verified_reachable_but_empty",
                recordCount: 0,
                evidencePaths: [auditJsonPath, auditMarkdownPath, auditManifestPath],
              },
            ],
          },
          null,
          2,
        ),
        "utf8",
      );
      writeFileSync(inventoryMarkdownPath, "# Inventory latest", "utf8");
      writeFileSync(auditJsonPath, "{\"status\":\"completed\"}", "utf8");
      writeFileSync(auditMarkdownPath, "# Audit latest", "utf8");
      writeFileSync(dryRunReportMarkdownPath, "# Dry run", "utf8");
      writeFileSync(topologyReportMarkdownPath, "# Topology", "utf8");
      writeFileSync(detailProbeReportMarkdownPath, "# Detail probe", "utf8");
      writeFileSync(conclusionReportMarkdownPath, "# Conclusion state", "utf8");
      writeFileSync(capabilityReportMarkdownPath, "# Operation capability", "utf8");
      writeFileSync(executionReportMarkdownPath, "# Execution", "utf8");
      writeFileSync(
        readonlyInvocationDeliveryJsonPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-24T10:30:00.000Z",
            versionName: "readonly-invocation-v1",
            supportedCapabilities: [
              { capabilityId: "alibaba.data_insights.dashboard_readonly_monitor" },
              { capabilityId: "alibaba.trade_management.list_state_monitor" },
              { capabilityId: "alibaba.inquiry_communication.list_state_monitor" },
            ],
          },
          null,
          2,
        ),
        "utf8",
      );
      writeFileSync(
        readonlyInvocationDeliveryMetaPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-24T10:30:00.000Z",
            versionName: "readonly-invocation-v1",
            capabilityIds: [
              "alibaba.data_insights.dashboard_readonly_monitor",
              "alibaba.trade_management.list_state_monitor",
              "alibaba.inquiry_communication.list_state_monitor",
            ],
            reportPath: readonlyInvocationDeliveryLatestPath,
            jsonPath: readonlyInvocationDeliveryJsonPath,
            panelBaseUrl: "http://127.0.0.1:4310",
          },
          null,
          2,
        ),
        "utf8",
      );
      writeFileSync(
        readonlyInvocationDeliveryManifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-24T10:30:00.000Z",
            action: "brain:readonly-invocation:delivery:v1",
            status: "completed",
            versionName: "readonly-invocation-v1",
            capabilityIds: [
              "alibaba.data_insights.dashboard_readonly_monitor",
              "alibaba.trade_management.list_state_monitor",
              "alibaba.inquiry_communication.list_state_monitor",
            ],
            reportPath: readonlyInvocationDeliveryLatestPath,
            jsonPath: readonlyInvocationDeliveryJsonPath,
            metaPath: readonlyInvocationDeliveryMetaPath,
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(
        topologyReportJsonPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-23T11:24:10.001Z",
            moduleName: "鍟嗗搧绠＄悊",
            actionName: "single_product_status_toggle",
            targetUrl: "https://i.alibaba.com/prod/product_manage#/product/all",
            finalUrl: "https://i.alibaba.com/prod/product_manage#/product/all",
            pageTitle: "鍟嗗搧绠＄悊",
            pageType: "list",
            listSignals: ["[role='grid']"],
            actionSurfaceMap: [
              {
                surfaceKind: "global_toolbar",
                area: "Product list global toolbar",
                visibleTexts: ["涓婃灦", "涓嬫灦", "鎵归噺淇敼"],
                selectorHints: ["[role='row']"],
                singleItemScope: false,
                suitableForLowRiskSample: false,
                confidence: "high",
                evidence: "Toolbar row was detected.",
              },
              {
                surfaceKind: "detail_entry",
                area: "List row detail/edit entry",
                visibleTexts: ["缂栬緫"],
                selectorHints: ["a", "button"],
                singleItemScope: true,
                suitableForLowRiskSample: true,
                confidence: "medium",
                evidence: "A row-level edit entry is visible.",
              },
            ],
            singleItemActionExistence: {
              actionName: "single_product_status_toggle",
              exists: false,
              discoveredSurface: "none",
              conclusion: "List page does not expose a trustworthy single-item toggle; detail page is the next credible surface.",
              blockerType: "detail_page_required",
              evidence: ["缂栬緫", "涓婃灦", "涓嬫灦"],
            },
            blockerType: "detail_page_probe_needed",
            refreshedContract: {
              actionName: "single_product_status_toggle",
              moduleName: "鍟嗗搧绠＄悊",
              riskLevel: "low",
              preconditions: ["detail page required"],
              forbiddenConditions: ["batch action", "delete"],
              expectedPageSignals: ["detail page status toggle"],
              requiredReadonlyEvidence: ["dry-run snapshot"],
              postActionReadonlyVerification: ["readback row status"],
              rollbackOrManualFallback: "manual rollback",
              readonlyNotice: "Single item only",
            },
            nextSuccessPath: {
              recommendedSurface: "detail_page",
              locatorWork: "Follow edit entry and map detail-page toggle.",
              preconditionToVerify: "Edit entry is stable.",
              whyThisIsMinimal: "List surface has no trustworthy toggle.",
            },
            evidencePaths: [topologyReportMarkdownPath],
            readonlyNotice: "Topology probing is readonly only; no write actions were executed.",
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
            generatedAt: "2026-03-23T11:24:10.001Z",
            runKind: "topology",
            moduleName: "鍟嗗搧绠＄悊",
            actionName: "single_product_status_toggle",
            status: "blocked",
            summary: "List page does not expose a trustworthy single-item toggle; detail page is the next credible surface.",
            reportJsonPath: topologyReportJsonPath,
            reportMarkdownPath: topologyReportMarkdownPath,
            evidencePaths: [topologyReportJsonPath, topologyReportMarkdownPath],
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(
        detailProbeReportJsonPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-23T11:24:30.001Z",
            moduleName: "鍟嗗搧绠＄悊",
            actionName: "single_product_status_toggle",
            targetUrl: "https://i.alibaba.com/prod/product_manage#/product/all",
            listFinalUrl: "https://i.alibaba.com/prod/product_manage#/product/all",
            pageTitle: "鍟嗗搧绠＄悊",
            editEntryLocator: {
              rowTitle: "sample product",
              rowKey: "offer-1",
              rowSelector: "[role='row']",
              frameUrl: null,
              controlText: "edit",
              controlHref: "https://i.alibaba.com/product/edit.htm?offerId=offer-1",
              controlTitle: null,
              controlAriaLabel: null,
              locatorStrategy: "rowSelector=[role='row'] ; rowTitle~=sample product ; rowKey=offer-1 ; controlText=edit",
              stabilityReason: "Anchored on row selector + row title + edit control text.",
              exclusionReasons: [],
            },
            sameItemNavigation: {
              listItemTitle: "sample product",
              listItemKey: "offer-1",
              listItemIdentitySignals: ["sample product", "offer-1"],
              detailUrl: "https://i.alibaba.com/product/edit.htm?offerId=offer-1",
              detailTitle: "Edit sample product",
              detailIdentitySignals: ["sample product", "offer-1"],
              matchReasons: ["detail_surface_contains_row_key:offer-1"],
              sameItemNavigation: true,
            },
            detailSurface: {
              finalUrl: "https://i.alibaba.com/product/edit.htm?offerId=offer-1",
              pageTitle: "Edit sample product",
              navigationMode: "same_tab",
              available: true,
              actionMap: [
                {
                  category: "status_toggle_related",
                  visibleTexts: ["publish toggle"],
                  area: "detail_or_edit_surface",
                  selectorHints: ["button"],
                  lowRiskCandidate: true,
                  supportsSingleProductStatusToggle: true,
                },
              ],
              formSignals: ["product status"],
              rawActionTexts: ["publish toggle", "save", "cancel"],
            },
            deepSurfaceScan: {
              scannedAreas: ["visible_action_controls", "form_labels_and_fields", "footer_actions"],
              surfaceEntries: [
                {
                  name: "publish toggle",
                  area: "main_surface",
                  controlType: "button",
                  statusRelated: true,
                  visibility: "visible",
                  selectorHints: ["button"],
                },
              ],
              hiddenStateSignals: ["publish toggle"],
              collapsedSectionCandidates: [],
              tabCandidates: [],
              hiddenMenuCandidates: [],
              footerActions: ["save"],
              conclusion: "Detail/edit deep scan found status-like signals, but they still need to be separated from generic save-only controls.",
            },
            detailActionClassification: {
              lowRiskCandidates: ["publish toggle"],
              suspectedStatusSignals: ["publish toggle"],
              saveOnlyActions: ["save"],
              highRiskActions: [],
              auxiliaryActions: ["cancel"],
              unrelatedActions: [],
            },
            detailActionConclusion: {
              exists: true,
              kind: "explicit_toggle_action",
              conclusion: "A credible single-product status toggle is visible on the detail/edit surface.",
              evidence: ["publish toggle"],
            },
            blockerType: "detail_probe_incomplete",
            refreshedContract: {
              actionName: "single_product_status_toggle",
              moduleName: "鍟嗗搧绠＄悊",
              riskLevel: "low",
              preconditions: ["detail surface proven"],
              forbiddenConditions: ["batch action", "delete"],
              expectedPageSignals: ["detail surface status control visible"],
              requiredReadonlyEvidence: ["same-item proof", "detail probe snapshot"],
              postActionReadonlyVerification: ["detail readback"],
              rollbackOrManualFallback: "manual rollback",
              readonlyNotice: "Single item only",
            },
            nextSuccessPath: {
              recommendedSurface: "detail_page",
              locatorWork: "Convert the proven detail-page action surface into a dry-run readiness check for the same sampled product.",
              preconditionToVerify: "The same status control remains visible for the same product on repeat probe.",
              whyThisIsMinimal: "The surface is proven; the next step is only to validate dry-run readiness without expanding scope.",
            },
            evidencePaths: [detailProbeReportMarkdownPath],
            readonlyNotice: "Detail/edit probe is readonly only; no write actions were executed.",
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(
        detailProbeManifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-23T11:24:30.001Z",
            runKind: "detail_probe",
            moduleName: "鍟嗗搧绠＄悊",
            actionName: "single_product_status_toggle",
            status: "completed",
            summary: "A credible single-product status toggle is visible on the detail/edit surface.",
            reportJsonPath: detailProbeReportJsonPath,
            reportMarkdownPath: detailProbeReportMarkdownPath,
            evidencePaths: [detailProbeReportJsonPath, detailProbeReportMarkdownPath],
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(
        conclusionReportJsonPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-23T11:24:45.001Z",
            moduleName: "鍟嗗搧绠＄悊",
            actionName: "single_product_status_toggle",
            monitoringState: "conclusion_waiting",
            comparisonOutcome: "no_key_change",
            comparisonSummary: "No key change was detected. Continue keeping the conclusion state.",
            conclusionStateContract: {
              moduleName: "鍟嗗搧绠＄悊",
              actionName: "single_product_status_toggle",
              currentState: "concluded_no_low_risk_toggle_surface",
              conclusionBasis: [
                "list surface mapped",
                "same-item navigation = true",
                "detail deep scan completed",
                "blocker = scan_complete_no_low_risk_toggle_surface",
              ],
              blockerType: "scan_complete_no_low_risk_toggle_surface",
              forbiddenActions: [
                "Do not enter execution-ready.",
                "Do not execute any real write action.",
              ],
              reopenConditions: [
                "A new status-specific field appears.",
                "A new status-specific menu item appears.",
              ],
              refreshedCandidateContract: {
                actionName: "single_product_status_toggle",
                moduleName: "鍟嗗搧绠＄悊",
                riskLevel: "low",
                preconditions: ["same item proven", "no detail-page status control yet"],
                forbiddenConditions: ["batch action", "delete"],
                expectedPageSignals: ["wait for a new status-specific control"],
                requiredReadonlyEvidence: ["topology", "detail probe"],
                postActionReadonlyVerification: ["detail readback"],
                rollbackOrManualFallback: "manual rollback",
                readonlyNotice: "Single item only",
              },
            },
            baselineSnapshot: {
              generatedAt: "2026-03-23T11:24:45.001Z",
              sourceTopologyManifestPath: topologyManifestPath,
              sourceTopologyReportPath: topologyReportJsonPath,
              sourceDetailProbeManifestPath: detailProbeManifestPath,
              sourceDetailProbeReportPath: detailProbeReportJsonPath,
              listSurface: {
                keyActionTexts: ["edit", "save"],
                detailEntryTexts: ["edit"],
                selectorHints: ["[role='row']", "button"],
                blockerType: "detail_page_probe_needed",
                singleItemActionExists: false,
              },
              detailSurface: {
                rawActionTexts: ["save", "cancel"],
                fieldLabels: ["title"],
                hiddenStateSignals: [],
                suspectedStatusSignals: [],
                tabCandidates: [],
                collapsedSectionCandidates: [],
                hiddenMenuCandidates: [],
                selectorHints: ["button"],
                controlTypes: ["button"],
                detailUrlSignature: "https://i.alibaba.com/product/edit.htm?offerId",
                locatorStrategy: "rowSelector=[role='row'] ; rowTitle~=sample product ; rowKey=offer-1 ; controlText=edit",
                blockerType: "scan_complete_no_low_risk_toggle_surface",
              },
              candidateContractVersion: "contract-v3",
            },
            reopenTriggerRules: {
              ordinaryChanges: ["unrelated helper text"],
              suspiciousChanges: ["new tab without status signal"],
              reopenChanges: ["new status-specific field"],
            },
            latestDiff: {
              previousBaselineGeneratedAt: "2026-03-23T11:20:00.000Z",
              currentBaselineGeneratedAt: "2026-03-23T11:24:45.001Z",
              changeLevel: "no_change",
              summary: "No relevant drift was detected against the previous conclusion-state baseline.",
              addedActions: [],
              removedActions: [],
              addedFields: [],
              removedFields: [],
              addedTabs: [],
              removedTabs: [],
              addedCollapsedSections: [],
              removedCollapsedSections: [],
              addedHiddenMenus: [],
              removedHiddenMenus: [],
              addedStatusSignals: [],
              removedStatusSignals: [],
              addedControlTypes: [],
              removedControlTypes: [],
              locatorStrategyChanged: false,
              detailUrlSignatureChanged: false,
              blockerChanged: false,
              relatedToStatusToggle: false,
              reopenThresholdMet: false,
              reasons: ["no_relevant_drift"],
            },
            reevaluationPath: {
              recommendedSurface: "detail_page",
              locatorWork: "Rerun the same-item detail-page deep probe on the stable edit-entry path and compare against the stored baseline.",
              preconditionToVerify: "A reopen-triggering surface change has been detected.",
              whyThisIsMinimal: "Only the proven detail-page surface needs reevaluation.",
            },
            evidencePaths: [topologyReportJsonPath, detailProbeReportJsonPath],
            readonlyNotice: "Conclusion state only; no write actions were executed.",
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
            generatedAt: "2026-03-23T11:24:45.001Z",
            runKind: "conclusion_state",
            moduleName: "鍟嗗搧绠＄悊",
            actionName: "single_product_status_toggle",
            status: "completed",
            summary: "No relevant drift was detected against the previous conclusion-state baseline.",
            reportJsonPath: conclusionReportJsonPath,
            reportMarkdownPath: conclusionReportMarkdownPath,
            evidencePaths: [conclusionReportJsonPath, conclusionReportMarkdownPath],
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(
        capabilityReportJsonPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-23T11:24:50.001Z",
            capability: {
              capabilityId: "alibaba.product_management.single_product_status_toggle",
              capabilityType: "guarded_write_sample",
              moduleName: "Alibaba Product Management",
              pageSurface: "product_list + same_item_detail_page",
              currentState: "blocked_concluded",
              blockerType: "scan_complete_no_low_risk_toggle_surface",
              evidenceSources: [topologyReportJsonPath, detailProbeReportJsonPath, conclusionReportJsonPath],
              baselineVersion: "2026-03-23T11:24:45.001Z",
              comparisonOutcome: "no_key_change",
              monitoringState: "conclusion_waiting",
              reopenConditions: ["new status-specific field", "new status-specific menu item"],
              nextEvaluationPath: "Rerun the same-item detail-page deep probe on the stable edit-entry path and compare against the stored baseline.",
              executionEligibility: "blocked_by_conclusion_state",
              readonlyOnly: true,
              writeGuarded: true,
            },
            capabilities: [
              {
                capabilityId: "alibaba.product_management.single_product_status_toggle",
                capabilityType: "guarded_write_sample",
                moduleName: "Alibaba Product Management",
                pageSurface: "product_list + same_item_detail_page",
                currentState: "blocked_concluded",
                blockerType: "scan_complete_no_low_risk_toggle_surface",
                evidenceSources: [topologyReportJsonPath, detailProbeReportJsonPath, conclusionReportJsonPath],
                baselineVersion: "2026-03-23T11:24:45.001Z",
                comparisonOutcome: "no_key_change",
                monitoringState: "conclusion_waiting",
                reopenConditions: ["new status-specific field", "new status-specific menu item"],
                nextEvaluationPath: "Rerun the same-item detail-page deep probe on the stable edit-entry path and compare against the stored baseline.",
                executionEligibility: "blocked_by_conclusion_state",
                readonlyOnly: true,
                writeGuarded: true,
              },
              {
                capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
                capabilityType: "readonly_monitor",
                moduleName: "Alibaba Data Insights",
                pageSurface: "dashboard",
                currentState: "verified_readonly",
                blockerType: "not_applicable_readonly",
                evidenceSources: [inventoryJsonPath, auditJsonPath],
                baselineVersion: "2026-03-23T08:49:58.272Z",
                comparisonOutcome: "no_key_change",
                monitoringState: "monitoring_active",
                reopenConditions: ["new status-like dashboard field", "material dashboard drift"],
                nextEvaluationPath: "Rerun the verified seller_data_dashboard readonly observation and compare visible KPI labels against the stored baseline.",
                executionEligibility: "readonly_only",
                readonlyOnly: true,
                writeGuarded: true,
              },
              {
                capabilityId: "alibaba.trade_management.list_state_monitor",
                capabilityType: "list_state_monitor",
                moduleName: "Alibaba Trade Management",
                pageSurface: "list",
                currentState: "list_state_verified",
                blockerType: "not_applicable_list_monitor",
                evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                baselineVersion: "2026-03-23T10:54:02.280Z",
                comparisonOutcome: "no_key_change",
                monitoringState: "monitoring_active",
                reopenConditions: ["trade list state bucket changes", "trade list route drifts materially"],
                nextEvaluationPath: "Rerun the verified seller_trade_list readonly check through alibaba:p1:upgrade and compare the current list-state signal against the stored baseline.",
                executionEligibility: "readonly_only",
                readonlyOnly: true,
                writeGuarded: true,
              },
              {
                capabilityId: "alibaba.inquiry_communication.list_state_monitor",
                capabilityType: "list_state_monitor",
                moduleName: "Alibaba Inquiry Communication",
                pageSurface: "list",
                currentState: "list_state_verified",
                blockerType: "not_applicable_list_monitor",
                evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                baselineVersion: "2026-03-23T10:54:02.280Z",
                comparisonOutcome: "no_key_change",
                monitoringState: "monitoring_active",
                reopenConditions: ["inquiry list state bucket changes", "inquiry list route drifts materially"],
                nextEvaluationPath: "Rerun the verified seller_message_list readonly check through alibaba:p1:upgrade and compare the current list-state signal against the stored baseline.",
                executionEligibility: "readonly_only",
                readonlyOnly: true,
                writeGuarded: true,
              },
            ],
            instances: [
              {
                capability: {
                  capabilityId: "alibaba.product_management.single_product_status_toggle",
                  capabilityType: "guarded_write_sample",
                  moduleName: "Alibaba Product Management",
                  pageSurface: "product_list + same_item_detail_page",
                  currentState: "blocked_concluded",
                  blockerType: "scan_complete_no_low_risk_toggle_surface",
                  evidenceSources: [topologyReportJsonPath, detailProbeReportJsonPath, conclusionReportJsonPath],
                  baselineVersion: "2026-03-23T11:24:45.001Z",
                  comparisonOutcome: "no_key_change",
                  monitoringState: "conclusion_waiting",
                  reopenConditions: ["new status-specific field", "new status-specific menu item"],
                  nextEvaluationPath: "Rerun the same-item detail-page deep probe on the stable edit-entry path and compare against the stored baseline.",
                  executionEligibility: "blocked_by_conclusion_state",
                  readonlyOnly: true,
                  writeGuarded: true,
                },
                adapterContract: {
                  capabilityId: "alibaba.product_management.single_product_status_toggle",
                  adapterSource: "alibaba_backoffice.product_management",
                  rawEvidencePointers: [topologyReportJsonPath, detailProbeReportJsonPath, conclusionReportJsonPath],
                  normalizedStateEvidence: {
                    surfaceState: "no_low_risk_toggle_surface",
                    reachabilityState: "same_item_detail_page_proven",
                    verificationStatus: null,
                    dataState: null,
                    recordCount: null,
                  },
                  blockerCandidate: "scan_complete_no_low_risk_toggle_surface",
                  evidenceSources: [topologyReportJsonPath, detailProbeReportJsonPath, conclusionReportJsonPath],
                  evidenceSummary: [
                    "currentState=blocked_concluded",
                    "comparisonOutcome=no_key_change",
                    "blocker=scan_complete_no_low_risk_toggle_surface",
                  ],
                  nextEvaluationPathCandidate: {
                    pathId: "detail_page_reprobe",
                    recommendedSurface: "detail_page",
                    locatorWork: "Rerun the same-item detail-page deep probe on the stable edit-entry path and compare against the stored baseline.",
                    preconditionToVerify: "A reopen-triggering surface change has been detected.",
                    whyThisIsMinimal: "Only the proven detail-page surface needs reevaluation.",
                  },
                  guardrailHints: {
                    readonlyOnly: true,
                    dryRunAllowed: false,
                    executionReadyEvaluationAllowed: false,
                    realExecutionForbidden: true,
                    conclusionWaiting: true,
                    controlledReopenAllowed: true,
                  },
                  surfaceSignals: ["topologyBlocker=detail_page_probe_needed", "detailActionExists=false"],
                  reachabilitySignals: ["sameItemNavigation=true"],
                  recordSignals: [],
                  lifecycleHints: ["blocked_concluded"],
                },
                lifecycle: [
                  {
                    stage: "conclusion_waiting",
                    enterConditions: ["surface fully probed"],
                    exitConditions: ["reopen-triggering change detected"],
                    requiredEvidence: ["conclusion-state contract", "baseline snapshot", "diff result"],
                    prohibitedActions: ["no real write execution"],
                  },
                ],
                driftEngine: {
                  baselineVersion: "2026-03-23T11:24:45.001Z",
                  comparisonOutcome: "no_key_change",
                  comparisonSummary: "No key change was detected. Continue keeping the conclusion state.",
                  reopenThresholdMet: false,
                  relevantChanges: ["no_relevant_drift"],
                },
                guardrails: {
                  readonlyOnly: true,
                  dryRunAllowed: false,
                  executionReadyEvaluationAllowed: false,
                  realExecutionForbidden: true,
                  conclusionWaiting: true,
                  controlledReopenAllowed: true,
                },
                nextEvaluationPath: {
                  pathId: "detail_page_reprobe",
                  recommendedSurface: "detail_page",
                  locatorWork: "Rerun the same-item detail-page deep probe on the stable edit-entry path and compare against the stored baseline.",
                  preconditionToVerify: "A reopen-triggering surface change has been detected.",
                  whyThisIsMinimal: "Only the proven detail-page surface needs reevaluation.",
                },
                stateEvidence: {
                  surfaceState: "no_low_risk_toggle_surface",
                  reachabilityState: "same_item_detail_page_proven",
                  verificationStatus: null,
                  dataState: null,
                  recordCount: null,
                },
                evidenceSummary: [
                  "currentState=blocked_concluded",
                  "comparisonOutcome=no_key_change",
                  "blocker=scan_complete_no_low_risk_toggle_surface",
                ],
                instanceSource: {
                  adapterName: "alibaba_backoffice",
                  moduleName: "Alibaba Product Management",
                  actionName: "single_product_status_toggle",
                  topologyManifestPath,
                  detailProbeManifestPath,
                  conclusionStateManifestPath: conclusionManifestPath,
                  readonlyEvidencePaths: [],
                },
              },
              {
                capability: {
                  capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
                  capabilityType: "readonly_monitor",
                  moduleName: "Alibaba Data Insights",
                  pageSurface: "dashboard",
                  currentState: "verified_readonly",
                  blockerType: "not_applicable_readonly",
                  evidenceSources: [inventoryJsonPath, auditJsonPath],
                  baselineVersion: "2026-03-23T08:49:58.272Z",
                  comparisonOutcome: "no_key_change",
                  monitoringState: "monitoring_active",
                  reopenConditions: ["new status-like dashboard field", "material dashboard drift"],
                  nextEvaluationPath: "Rerun the verified seller_data_dashboard readonly observation and compare visible KPI labels against the stored baseline.",
                  executionEligibility: "readonly_only",
                  readonlyOnly: true,
                  writeGuarded: true,
                },
                adapterContract: {
                  capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
                  adapterSource: "alibaba_backoffice.data_insights",
                  rawEvidencePointers: [inventoryJsonPath, auditJsonPath],
                  normalizedStateEvidence: {
                    surfaceState: "dashboard_verified_with_data",
                    reachabilityState: "reachable_with_data",
                    verificationStatus: "verified_reachable_with_data",
                    dataState: "non-empty",
                    recordCount: null,
                  },
                  blockerCandidate: "not_applicable_readonly",
                  evidenceSources: [inventoryJsonPath, auditJsonPath],
                  evidenceSummary: [
                    "currentState=verified_readonly",
                    "comparisonOutcome=no_key_change",
                    "monitoringState=monitoring_active",
                  ],
                  nextEvaluationPathCandidate: {
                    pathId: "seller_data_dashboard_reobserve",
                    recommendedSurface: "seller_data_dashboard",
                    locatorWork: "Reuse the verified data.alibaba.com dashboard route and compare current visible KPI labels against the stored baseline.",
                    preconditionToVerify: "A reopen-triggering dashboard drift has been detected.",
                    whyThisIsMinimal: "The dashboard is already verified and readonly-only.",
                  },
                  guardrailHints: {
                    readonlyOnly: true,
                    dryRunAllowed: false,
                    executionReadyEvaluationAllowed: false,
                    realExecutionForbidden: true,
                    conclusionWaiting: false,
                    controlledReopenAllowed: true,
                  },
                  surfaceSignals: ["pageSurfaceSignature=dashboard", "metricLabelCount=1"],
                  reachabilitySignals: ["verificationStatus=verified_reachable_with_data", "dataState=non-empty"],
                  recordSignals: [],
                  lifecycleHints: ["verified_readonly"],
                },
                lifecycle: [
                  {
                    stage: "verified_readonly",
                    enterConditions: ["verified dashboard baseline available"],
                    exitConditions: ["suspicious or reopen-worthy drift detected"],
                    requiredEvidence: ["dashboard baseline", "latest readonly evidence"],
                    prohibitedActions: ["no write action"],
                  },
                ],
                driftEngine: {
                  baselineVersion: "2026-03-23T08:49:58.272Z",
                  comparisonOutcome: "no_key_change",
                  comparisonSummary: "No key change was detected on the verified Alibaba data-insights dashboard.",
                  reopenThresholdMet: false,
                  relevantChanges: ["route_signature:https://data.alibaba.com/", "metric_label:全店曝光次数"],
                },
                guardrails: {
                  readonlyOnly: true,
                  dryRunAllowed: false,
                  executionReadyEvaluationAllowed: false,
                  realExecutionForbidden: true,
                  conclusionWaiting: false,
                  controlledReopenAllowed: true,
                },
                nextEvaluationPath: {
                  pathId: "seller_data_dashboard_reobserve",
                  recommendedSurface: "seller_data_dashboard",
                  locatorWork: "Reuse the verified data.alibaba.com dashboard route and compare current visible KPI labels against the stored baseline.",
                  preconditionToVerify: "A reopen-triggering dashboard drift has been detected.",
                  whyThisIsMinimal: "The dashboard is already verified and readonly-only.",
                },
                stateEvidence: {
                  surfaceState: "dashboard_verified_with_data",
                  reachabilityState: "reachable_with_data",
                  verificationStatus: "verified_reachable_with_data",
                  dataState: "non-empty",
                  recordCount: null,
                },
                evidenceSummary: [
                  "currentState=verified_readonly",
                  "comparisonOutcome=no_key_change",
                  "monitoringState=monitoring_active",
                ],
                instanceSource: {
                  adapterName: "alibaba_backoffice",
                  moduleName: "Alibaba Data Insights",
                  actionName: "dashboard_readonly_monitor",
                  topologyManifestPath: null,
                  detailProbeManifestPath: null,
                  conclusionStateManifestPath: null,
                  readonlyEvidencePaths: [inventoryJsonPath, auditJsonPath],
                },
              },
              {
                capability: {
                  capabilityId: "alibaba.trade_management.list_state_monitor",
                  capabilityType: "list_state_monitor",
                  moduleName: "Alibaba Trade Management",
                  pageSurface: "list",
                  currentState: "list_state_verified",
                  blockerType: "not_applicable_list_monitor",
                  evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                  baselineVersion: "2026-03-23T10:54:02.280Z",
                  comparisonOutcome: "no_key_change",
                  monitoringState: "monitoring_active",
                  reopenConditions: ["trade list state bucket changes", "trade list route drifts materially"],
                  nextEvaluationPath: "Rerun the verified seller_trade_list readonly check through alibaba:p1:upgrade and compare the current list-state signal against the stored baseline.",
                  executionEligibility: "readonly_only",
                  readonlyOnly: true,
                  writeGuarded: true,
                },
                adapterContract: {
                  capabilityId: "alibaba.trade_management.list_state_monitor",
                  adapterSource: "alibaba_backoffice.trade_management",
                  rawEvidencePointers: [latestP1ManifestPath, inventoryJsonPath],
                  normalizedStateEvidence: {
                    surfaceState: "few_records",
                    reachabilityState: "reachable_with_data",
                    verificationStatus: "verified_reachable_with_data",
                    dataState: "non-empty",
                    recordCount: 3,
                  },
                  blockerCandidate: "not_applicable_list_monitor",
                  evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                  evidenceSummary: [
                    "currentState=list_state_verified",
                    "comparisonOutcome=no_key_change",
                    "monitoringState=monitoring_active",
                    "surfaceState=few_records",
                    "reachableButEmpty=false",
                  ],
                  nextEvaluationPathCandidate: {
                    pathId: "seller_trade_list_reobserve",
                    recommendedSurface: "seller_trade_list",
                    locatorWork: "Reuse the verified trade-management list route and compare verification status, list-state bucket, visible record count, and current reachable state against the stored baseline.",
                    preconditionToVerify: "A reopen-triggering list-state drift or suspicious list-state change has been detected.",
                    whyThisIsMinimal: "Only the same verified trade-management list needs controlled reevaluation.",
                  },
                  guardrailHints: {
                    readonlyOnly: true,
                    dryRunAllowed: false,
                    executionReadyEvaluationAllowed: false,
                    realExecutionForbidden: true,
                    conclusionWaiting: false,
                    controlledReopenAllowed: true,
                  },
                  surfaceSignals: ["surfaceState=few_records"],
                  reachabilitySignals: ["reachabilityState=reachable_with_data"],
                  recordSignals: ["recordCount=3"],
                  lifecycleHints: ["list_state_verified"],
                },
                lifecycle: [
                  {
                    stage: "list_state_verified",
                    enterConditions: ["list surface remains reachable"],
                    exitConditions: ["relevant list-state drift is detected"],
                    requiredEvidence: ["latest p1 manifest", "list-state signal"],
                    prohibitedActions: ["no write action", "no empty-state failure misclassification"],
                  },
                ],
                driftEngine: {
                  baselineVersion: "2026-03-23T10:54:02.280Z",
                  comparisonOutcome: "no_key_change",
                  comparisonSummary: "No key change was detected on the verified Alibaba trade-management list.",
                  reopenThresholdMet: false,
                  relevantChanges: [
                    "route_signature:https://biz.alibaba.com/ta/list/scene/mainList.htm",
                    "page_surface_signature:list::list::所有订单",
                    "surface_state:few_records",
                    "verification_status:verified_reachable_with_data",
                    "data_state:non-empty",
                    "record_count:3",
                  ],
                },
                guardrails: {
                  readonlyOnly: true,
                  dryRunAllowed: false,
                  executionReadyEvaluationAllowed: false,
                  realExecutionForbidden: true,
                  conclusionWaiting: false,
                  controlledReopenAllowed: true,
                },
                nextEvaluationPath: {
                  pathId: "seller_trade_list_reobserve",
                  recommendedSurface: "seller_trade_list",
                  locatorWork: "Reuse the verified trade-management list route and compare verification status, list-state bucket, visible record count, and current reachable state against the stored baseline.",
                  preconditionToVerify: "A reopen-triggering list-state drift or suspicious list-state change has been detected.",
                  whyThisIsMinimal: "Only the same verified trade-management list needs controlled reevaluation.",
                },
                stateEvidence: {
                  surfaceState: "few_records",
                  reachabilityState: "reachable_with_data",
                  verificationStatus: "verified_reachable_with_data",
                  dataState: "non-empty",
                  recordCount: 3,
                },
                evidenceSummary: [
                  "currentState=list_state_verified",
                  "comparisonOutcome=no_key_change",
                  "monitoringState=monitoring_active",
                  "surfaceState=few_records",
                  "reachableButEmpty=false",
                ],
                instanceSource: {
                  adapterName: "alibaba_backoffice",
                  moduleName: "Alibaba Trade Management",
                  actionName: "list_state_monitor",
                  topologyManifestPath: null,
                  detailProbeManifestPath: null,
                  conclusionStateManifestPath: null,
                  readonlyEvidencePaths: [latestP1ManifestPath, inventoryJsonPath],
                },
              },
              {
                capability: {
                  capabilityId: "alibaba.inquiry_communication.list_state_monitor",
                  capabilityType: "list_state_monitor",
                  moduleName: "Alibaba Inquiry Communication",
                  pageSurface: "list",
                  currentState: "list_state_verified",
                  blockerType: "not_applicable_list_monitor",
                  evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                  baselineVersion: "2026-03-23T10:54:02.280Z",
                  comparisonOutcome: "no_key_change",
                  monitoringState: "monitoring_active",
                  reopenConditions: ["inquiry list state bucket changes", "inquiry list route drifts materially"],
                  nextEvaluationPath: "Rerun the verified seller_message_list readonly check through alibaba:p1:upgrade and compare the current list-state signal against the stored baseline.",
                  executionEligibility: "readonly_only",
                  readonlyOnly: true,
                  writeGuarded: true,
                },
                adapterContract: {
                  capabilityId: "alibaba.inquiry_communication.list_state_monitor",
                  adapterSource: "alibaba_backoffice.inquiry_communication",
                  rawEvidencePointers: [latestP1ManifestPath, inventoryJsonPath],
                  normalizedStateEvidence: {
                    surfaceState: "empty",
                    reachabilityState: "reachable_but_empty",
                    verificationStatus: "verified_reachable_but_empty",
                    dataState: "empty",
                    recordCount: 0,
                  },
                  blockerCandidate: "not_applicable_list_monitor",
                  evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                  evidenceSummary: [
                    "currentState=list_state_verified",
                    "comparisonOutcome=no_key_change",
                    "monitoringState=monitoring_active",
                    "surfaceState=empty",
                    "reachableButEmpty=true",
                  ],
                  nextEvaluationPathCandidate: {
                    pathId: "seller_message_list_reobserve",
                    recommendedSurface: "seller_message_list",
                    locatorWork: "Reuse the verified inquiry-communication list route and compare verification status, list-state bucket, visible record count, and current reachable state against the stored baseline.",
                    preconditionToVerify: "A reopen-triggering inquiry-communication list-state drift or suspicious list-state change has been detected.",
                    whyThisIsMinimal: "Only the same verified inquiry-communication list needs controlled reevaluation.",
                  },
                  guardrailHints: {
                    readonlyOnly: true,
                    dryRunAllowed: false,
                    executionReadyEvaluationAllowed: false,
                    realExecutionForbidden: true,
                    conclusionWaiting: false,
                    controlledReopenAllowed: true,
                  },
                  surfaceSignals: ["surfaceState=empty"],
                  reachabilitySignals: ["reachabilityState=reachable_but_empty"],
                  recordSignals: ["recordCount=0"],
                  lifecycleHints: ["list_state_verified"],
                },
                lifecycle: [
                  {
                    stage: "list_state_verified",
                    enterConditions: ["list surface remains reachable"],
                    exitConditions: ["relevant list-state drift is detected"],
                    requiredEvidence: ["latest p1 manifest", "list-state signal"],
                    prohibitedActions: ["no write action", "no empty-state failure misclassification"],
                  },
                ],
                driftEngine: {
                  baselineVersion: "2026-03-23T10:54:02.280Z",
                  comparisonOutcome: "no_key_change",
                  comparisonSummary: "No key change was detected on the verified Alibaba inquiry-communication list.",
                  reopenThresholdMet: false,
                  relevantChanges: [
                    "route_signature:https://message.alibaba.com/message/default.htm",
                    "page_surface_signature:list::list::商机沟通",
                    "surface_state:empty",
                    "verification_status:verified_reachable_but_empty",
                    "data_state:empty",
                    "record_count:0",
                  ],
                },
                guardrails: {
                  readonlyOnly: true,
                  dryRunAllowed: false,
                  executionReadyEvaluationAllowed: false,
                  realExecutionForbidden: true,
                  conclusionWaiting: false,
                  controlledReopenAllowed: true,
                },
                nextEvaluationPath: {
                  pathId: "seller_message_list_reobserve",
                  recommendedSurface: "seller_message_list",
                  locatorWork: "Reuse the verified inquiry-communication list route and compare verification status, list-state bucket, visible record count, and current reachable state against the stored baseline.",
                  preconditionToVerify: "A reopen-triggering inquiry-communication list-state drift or suspicious list-state change has been detected.",
                  whyThisIsMinimal: "Only the same verified inquiry-communication list needs controlled reevaluation.",
                },
                stateEvidence: {
                  surfaceState: "empty",
                  reachabilityState: "reachable_but_empty",
                  verificationStatus: "verified_reachable_but_empty",
                  dataState: "empty",
                  recordCount: 0,
                },
                decisionChain: {
                  blockerType: "not_applicable_list_monitor",
                  evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                  evidenceSummary: [
                    "currentState=list_state_verified",
                    "comparisonOutcome=no_key_change",
                    "monitoringState=monitoring_active",
                    "surfaceState=empty",
                    "reachableButEmpty=true",
                  ],
                  nextEvaluationPath: {
                    pathId: "seller_message_list_reobserve",
                    recommendedSurface: "seller_message_list",
                    locatorWork: "Reuse the verified inquiry-communication list route and compare verification status, list-state bucket, visible record count, and current reachable state against the stored baseline.",
                    preconditionToVerify: "A reopen-triggering inquiry-communication list-state drift or suspicious list-state change has been detected.",
                    whyThisIsMinimal: "Only the same verified inquiry-communication list needs controlled reevaluation.",
                  },
                  nextStageAllowed: false,
                  nextStageReason: "Readonly-only capability stays in monitoring.",
                },
                evidenceSummary: [
                  "currentState=list_state_verified",
                  "comparisonOutcome=no_key_change",
                  "monitoringState=monitoring_active",
                  "surfaceState=empty",
                  "reachableButEmpty=true",
                ],
                instanceSource: {
                  adapterName: "alibaba_backoffice",
                  moduleName: "Alibaba Inquiry Communication",
                  actionName: "list_state_monitor",
                  topologyManifestPath: null,
                  detailProbeManifestPath: null,
                  conclusionStateManifestPath: null,
                  readonlyEvidencePaths: [latestP1ManifestPath, inventoryJsonPath],
                },
              },
            ],
            capabilitySummaries: [
              {
                capabilityId: "alibaba.product_management.single_product_status_toggle",
                capabilityType: "guarded_write_sample",
                moduleName: "Alibaba Product Management",
                pageSurface: "product_list + same_item_detail_page",
                adapterSource: "alibaba_backoffice.product_management",
                currentState: "blocked_concluded",
                monitoringState: "conclusion_waiting",
                comparisonOutcome: "no_key_change",
                blockerType: "scan_complete_no_low_risk_toggle_surface",
                executionEligibility: "blocked_by_conclusion_state",
                baselineVersion: "2026-03-23T11:24:45.001Z",
                evidenceSources: [topologyReportJsonPath, detailProbeReportJsonPath, conclusionReportJsonPath],
                evidenceSummary: ["summarySource=formal", "currentState=blocked_concluded"],
                nextEvaluationPath: {
                  pathId: "detail_page_reprobe",
                  recommendedSurface: "detail_page",
                  locatorWork: "formal summary path",
                  preconditionToVerify: "formal summary precondition",
                  whyThisIsMinimal: "formal summary minimal path",
                },
                guardrails: {
                  readonlyOnly: true,
                  dryRunAllowed: false,
                  executionReadyEvaluationAllowed: false,
                  realExecutionForbidden: true,
                  conclusionWaiting: true,
                  controlledReopenAllowed: true,
                },
                stateEvidence: {
                  surfaceState: "no_low_risk_toggle_surface",
                  reachabilityState: "same_item_detail_page_proven",
                  verificationStatus: null,
                  dataState: null,
                  recordCount: null,
                },
                reopenThresholdMet: false,
                nextStageAllowed: false,
                nextStageReason: "formal summary blocked",
                adapterContract: {
                  capabilityId: "alibaba.product_management.single_product_status_toggle",
                  adapterSource: "alibaba_backoffice.product_management",
                  rawEvidencePointers: [topologyReportJsonPath, detailProbeReportJsonPath, conclusionReportJsonPath],
                  normalizedStateEvidence: {
                    surfaceState: "no_low_risk_toggle_surface",
                    reachabilityState: "same_item_detail_page_proven",
                    verificationStatus: null,
                    dataState: null,
                    recordCount: null,
                  },
                  blockerCandidate: "scan_complete_no_low_risk_toggle_surface",
                  evidenceSources: [topologyReportJsonPath, detailProbeReportJsonPath, conclusionReportJsonPath],
                  evidenceSummary: ["summarySource=formal", "currentState=blocked_concluded"],
                  nextEvaluationPathCandidate: {
                    pathId: "detail_page_reprobe",
                    recommendedSurface: "detail_page",
                    locatorWork: "formal summary path",
                    preconditionToVerify: "formal summary precondition",
                    whyThisIsMinimal: "formal summary minimal path",
                  },
                  guardrailHints: {
                    readonlyOnly: true,
                    dryRunAllowed: false,
                    executionReadyEvaluationAllowed: false,
                    realExecutionForbidden: true,
                    conclusionWaiting: true,
                    controlledReopenAllowed: true,
                  },
                  surfaceSignals: ["topologyBlocker=detail_page_probe_needed"],
                  reachabilitySignals: ["sameItemNavigation=true"],
                  recordSignals: [],
                  lifecycleHints: ["blocked_concluded"],
                },
                platformDecisionChain: {
                  blockerType: "scan_complete_no_low_risk_toggle_surface",
                  evidenceSources: [topologyReportJsonPath, detailProbeReportJsonPath, conclusionReportJsonPath],
                  evidenceSummary: ["summarySource=formal", "currentState=blocked_concluded"],
                  nextEvaluationPath: {
                    pathId: "detail_page_reprobe",
                    recommendedSurface: "detail_page",
                    locatorWork: "formal summary path",
                    preconditionToVerify: "formal summary precondition",
                    whyThisIsMinimal: "formal summary minimal path",
                  },
                  nextStageAllowed: false,
                  nextStageReason: "formal summary blocked",
                },
              },
              {
                capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
                capabilityType: "readonly_monitor",
                moduleName: "Alibaba Data Insights",
                pageSurface: "dashboard",
                adapterSource: "alibaba_backoffice.data_insights",
                currentState: "verified_readonly",
                monitoringState: "monitoring_active",
                comparisonOutcome: "no_key_change",
                blockerType: "not_applicable_readonly",
                executionEligibility: "readonly_only",
                baselineVersion: "2026-03-23T08:49:58.272Z",
                evidenceSources: [inventoryJsonPath, auditJsonPath],
                evidenceSummary: ["summarySource=formal", "currentState=verified_readonly"],
                nextEvaluationPath: {
                  pathId: "seller_data_dashboard_reobserve",
                  recommendedSurface: "seller_data_dashboard",
                  locatorWork: "formal readonly path",
                  preconditionToVerify: "formal readonly precondition",
                  whyThisIsMinimal: "formal readonly minimal path",
                },
                guardrails: {
                  readonlyOnly: true,
                  dryRunAllowed: false,
                  executionReadyEvaluationAllowed: false,
                  realExecutionForbidden: true,
                  conclusionWaiting: false,
                  controlledReopenAllowed: true,
                },
                stateEvidence: {
                  surfaceState: "dashboard_verified_with_data",
                  reachabilityState: "reachable_with_data",
                  verificationStatus: "verified_reachable_with_data",
                  dataState: "non-empty",
                  recordCount: null,
                },
                reopenThresholdMet: false,
                nextStageAllowed: false,
                nextStageReason: "formal readonly stays monitoring",
                adapterContract: {
                  capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
                  adapterSource: "alibaba_backoffice.data_insights",
                  rawEvidencePointers: [inventoryJsonPath, auditJsonPath],
                  normalizedStateEvidence: {
                    surfaceState: "dashboard_verified_with_data",
                    reachabilityState: "reachable_with_data",
                    verificationStatus: "verified_reachable_with_data",
                    dataState: "non-empty",
                    recordCount: null,
                  },
                  blockerCandidate: "not_applicable_readonly",
                  evidenceSources: [inventoryJsonPath, auditJsonPath],
                  evidenceSummary: ["summarySource=formal", "currentState=verified_readonly"],
                  nextEvaluationPathCandidate: {
                    pathId: "seller_data_dashboard_reobserve",
                    recommendedSurface: "seller_data_dashboard",
                    locatorWork: "formal readonly path",
                    preconditionToVerify: "formal readonly precondition",
                    whyThisIsMinimal: "formal readonly minimal path",
                  },
                  guardrailHints: {
                    readonlyOnly: true,
                    dryRunAllowed: false,
                    executionReadyEvaluationAllowed: false,
                    realExecutionForbidden: true,
                    conclusionWaiting: false,
                    controlledReopenAllowed: true,
                  },
                  surfaceSignals: ["metricLabelCount=3"],
                  reachabilitySignals: ["verificationStatus=verified_reachable_with_data"],
                  recordSignals: [],
                  lifecycleHints: ["verified_readonly"],
                },
                platformDecisionChain: {
                  blockerType: "not_applicable_readonly",
                  evidenceSources: [inventoryJsonPath, auditJsonPath],
                  evidenceSummary: ["summarySource=formal", "currentState=verified_readonly"],
                  nextEvaluationPath: {
                    pathId: "seller_data_dashboard_reobserve",
                    recommendedSurface: "seller_data_dashboard",
                    locatorWork: "formal readonly path",
                    preconditionToVerify: "formal readonly precondition",
                    whyThisIsMinimal: "formal readonly minimal path",
                  },
                  nextStageAllowed: false,
                  nextStageReason: "formal readonly stays monitoring",
                },
              },
              {
                capabilityId: "alibaba.trade_management.list_state_monitor",
                capabilityType: "list_state_monitor",
                moduleName: "Alibaba Trade Management",
                pageSurface: "list",
                adapterSource: "alibaba_backoffice.trade_management",
                currentState: "list_state_verified",
                monitoringState: "monitoring_active",
                comparisonOutcome: "no_key_change",
                blockerType: "not_applicable_list_monitor",
                executionEligibility: "readonly_only",
                baselineVersion: "2026-03-23T10:54:02.280Z",
                evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                evidenceSummary: ["summarySource=formal", "currentState=list_state_verified", "surfaceState=few_records"],
                nextEvaluationPath: {
                  pathId: "seller_trade_list_reobserve",
                  recommendedSurface: "seller_trade_list",
                  locatorWork: "formal list path",
                  preconditionToVerify: "formal list precondition",
                  whyThisIsMinimal: "formal list minimal path",
                },
                guardrails: {
                  readonlyOnly: true,
                  dryRunAllowed: false,
                  executionReadyEvaluationAllowed: false,
                  realExecutionForbidden: true,
                  conclusionWaiting: false,
                  controlledReopenAllowed: true,
                },
                stateEvidence: {
                  surfaceState: "few_records",
                  reachabilityState: "reachable_with_data",
                  verificationStatus: "verified_reachable_with_data",
                  dataState: "non-empty",
                  recordCount: 3,
                },
                reopenThresholdMet: false,
                nextStageAllowed: false,
                nextStageReason: "formal list readonly stays monitoring",
                adapterContract: {
                  capabilityId: "alibaba.trade_management.list_state_monitor",
                  adapterSource: "alibaba_backoffice.trade_management",
                  rawEvidencePointers: [latestP1ManifestPath, inventoryJsonPath],
                  normalizedStateEvidence: {
                    surfaceState: "few_records",
                    reachabilityState: "reachable_with_data",
                    verificationStatus: "verified_reachable_with_data",
                    dataState: "non-empty",
                    recordCount: 3,
                  },
                  blockerCandidate: "not_applicable_list_monitor",
                  evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                  evidenceSummary: ["summarySource=formal", "currentState=list_state_verified", "surfaceState=few_records"],
                  nextEvaluationPathCandidate: {
                    pathId: "seller_trade_list_reobserve",
                    recommendedSurface: "seller_trade_list",
                    locatorWork: "formal list path",
                    preconditionToVerify: "formal list precondition",
                    whyThisIsMinimal: "formal list minimal path",
                  },
                  guardrailHints: {
                    readonlyOnly: true,
                    dryRunAllowed: false,
                    executionReadyEvaluationAllowed: false,
                    realExecutionForbidden: true,
                    conclusionWaiting: false,
                    controlledReopenAllowed: true,
                  },
                  surfaceSignals: ["surfaceState=few_records"],
                  reachabilitySignals: ["reachabilityState=reachable_with_data"],
                  recordSignals: ["recordCount=3"],
                  lifecycleHints: ["list_state_verified"],
                },
                platformDecisionChain: {
                  blockerType: "not_applicable_list_monitor",
                  evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                  evidenceSummary: ["summarySource=formal", "currentState=list_state_verified", "surfaceState=few_records"],
                  nextEvaluationPath: {
                    pathId: "seller_trade_list_reobserve",
                    recommendedSurface: "seller_trade_list",
                    locatorWork: "formal list path",
                    preconditionToVerify: "formal list precondition",
                    whyThisIsMinimal: "formal list minimal path",
                  },
                  nextStageAllowed: false,
                  nextStageReason: "formal list readonly stays monitoring",
                },
              },
              {
                capabilityId: "alibaba.inquiry_communication.list_state_monitor",
                capabilityType: "list_state_monitor",
                moduleName: "Alibaba Inquiry Communication",
                pageSurface: "list",
                adapterSource: "alibaba_backoffice.inquiry_communication",
                currentState: "list_state_verified",
                monitoringState: "monitoring_active",
                comparisonOutcome: "no_key_change",
                blockerType: "not_applicable_list_monitor",
                executionEligibility: "readonly_only",
                baselineVersion: "2026-03-23T10:54:02.280Z",
                evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                evidenceSummary: ["summarySource=formal", "currentState=list_state_verified", "surfaceState=empty"],
                nextEvaluationPath: {
                  pathId: "seller_message_list_reobserve",
                  recommendedSurface: "seller_message_list",
                  locatorWork: "formal inquiry path",
                  preconditionToVerify: "formal inquiry precondition",
                  whyThisIsMinimal: "formal inquiry minimal path",
                },
                guardrails: {
                  readonlyOnly: true,
                  dryRunAllowed: false,
                  executionReadyEvaluationAllowed: false,
                  realExecutionForbidden: true,
                  conclusionWaiting: false,
                  controlledReopenAllowed: true,
                },
                stateEvidence: {
                  surfaceState: "empty",
                  reachabilityState: "reachable_but_empty",
                  verificationStatus: "verified_reachable_but_empty",
                  dataState: "empty",
                  recordCount: 0,
                },
                reopenThresholdMet: false,
                nextStageAllowed: false,
                nextStageReason: "formal inquiry readonly stays monitoring",
                adapterContract: {
                  capabilityId: "alibaba.inquiry_communication.list_state_monitor",
                  adapterSource: "alibaba_backoffice.inquiry_communication",
                  rawEvidencePointers: [latestP1ManifestPath, inventoryJsonPath],
                  normalizedStateEvidence: {
                    surfaceState: "empty",
                    reachabilityState: "reachable_but_empty",
                    verificationStatus: "verified_reachable_but_empty",
                    dataState: "empty",
                    recordCount: 0,
                  },
                  blockerCandidate: "not_applicable_list_monitor",
                  evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                  evidenceSummary: ["summarySource=formal", "currentState=list_state_verified", "surfaceState=empty"],
                  nextEvaluationPathCandidate: {
                    pathId: "seller_message_list_reobserve",
                    recommendedSurface: "seller_message_list",
                    locatorWork: "formal inquiry path",
                    preconditionToVerify: "formal inquiry precondition",
                    whyThisIsMinimal: "formal inquiry minimal path",
                  },
                  guardrailHints: {
                    readonlyOnly: true,
                    dryRunAllowed: false,
                    executionReadyEvaluationAllowed: false,
                    realExecutionForbidden: true,
                    conclusionWaiting: false,
                    controlledReopenAllowed: true,
                  },
                  surfaceSignals: ["surfaceState=empty"],
                  reachabilitySignals: ["reachabilityState=reachable_but_empty"],
                  recordSignals: ["recordCount=0"],
                  lifecycleHints: ["list_state_verified"],
                },
                platformDecisionChain: {
                  blockerType: "not_applicable_list_monitor",
                  evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                  evidenceSummary: ["summarySource=formal", "currentState=list_state_verified", "surfaceState=empty"],
                  nextEvaluationPath: {
                    pathId: "seller_message_list_reobserve",
                    recommendedSurface: "seller_message_list",
                    locatorWork: "formal inquiry path",
                    preconditionToVerify: "formal inquiry precondition",
                    whyThisIsMinimal: "formal inquiry minimal path",
                  },
                  nextStageAllowed: false,
                  nextStageReason: "formal inquiry readonly stays monitoring",
                },
              },
            ],
            capabilityTypeProfiles: [
              {
                capabilityType: "guarded_write_sample",
                sharedFields: ["capabilityId", "currentState", "comparisonOutcome"],
                typeSpecificFields: ["same-item proof", "detail probe"],
                guardrailNotes: ["Real execution stays forbidden until execution-ready evidence exists."],
                lifecycleProfile: ["discovery", "topology_mapping", "same_item_proven", "detail_probe", "conclusion_waiting", "blocked_concluded"],
              },
              {
                capabilityType: "readonly_monitor",
                sharedFields: ["capabilityId", "currentState", "comparisonOutcome"],
                typeSpecificFields: ["dashboard metric baseline", "monitoring_active"],
                guardrailNotes: ["Readonly monitor capabilities are permanently readonly-only."],
                lifecycleProfile: ["discovery", "baseline_established", "verified_readonly", "monitoring_active", "reopen_recommended"],
              },
              {
                capabilityType: "list_state_monitor",
                sharedFields: ["capabilityId", "currentState", "comparisonOutcome"],
                typeSpecificFields: ["surfaceState", "reachabilityState", "recordCount"],
                guardrailNotes: ["List-state monitor capabilities are permanently readonly-only."],
                lifecycleProfile: ["discovery", "baseline_established", "list_state_verified", "monitoring_active", "reopen_recommended"],
              },
            ],
            adapterContracts: [
              { capabilityId: "alibaba.product_management.single_product_status_toggle", adapterSource: "alibaba_backoffice.product_management" },
              { capabilityId: "alibaba.data_insights.dashboard_readonly_monitor", adapterSource: "alibaba_backoffice.data_insights" },
              { capabilityId: "alibaba.trade_management.list_state_monitor", adapterSource: "alibaba_backoffice.trade_management" },
              { capabilityId: "alibaba.inquiry_communication.list_state_monitor", adapterSource: "alibaba_backoffice.inquiry_communication" },
            ],
            platformAssemblyPath: [
              "adapter contract input",
              "platform normalization",
              "capability decision chain",
              "capability summary",
              "panel / report / manifest / recent runs",
            ],
            reusedMechanisms: [
              "Capability object schema",
              "Lifecycle stage tracking",
              "Baseline and drift comparison",
              "Monitoring-state management",
              "Guardrail evaluation",
              "Panel / report / run alignment",
            ],
            adapterBoundary: {
              platformPublic: ["Capability object schema", "Lifecycle stage model", "Baseline and drift classification"],
              alibabaAdapter: ["Alibaba routes", "Alibaba selector hints", "Alibaba itemId linkage"],
            },
            evidenceSummary: [
              "currentState=blocked_concluded",
              "comparisonOutcome=no_key_change",
              "blocker=scan_complete_no_low_risk_toggle_surface",
              "currentState=verified_readonly",
              "comparisonOutcome=no_key_change",
              "currentState=list_state_verified",
              "comparisonOutcome=no_key_change",
            ],
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(
        capabilityManifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-23T11:24:50.001Z",
            runKind: "operation_capability",
            capabilityId: "alibaba.product_management.single_product_status_toggle",
            capabilityCount: 4,
            capabilityIds: [
              "alibaba.product_management.single_product_status_toggle",
              "alibaba.data_insights.dashboard_readonly_monitor",
              "alibaba.trade_management.list_state_monitor",
              "alibaba.inquiry_communication.list_state_monitor",
            ],
            capabilitySummaries: [
              {
                capabilityId: "alibaba.product_management.single_product_status_toggle",
                capabilityType: "guarded_write_sample",
                moduleName: "Alibaba Product Management",
                pageSurface: "product_list + same_item_detail_page",
                adapterSource: "alibaba_backoffice.product_management",
                currentState: "blocked_concluded",
                monitoringState: "conclusion_waiting",
                comparisonOutcome: "no_key_change",
                blockerType: "scan_complete_no_low_risk_toggle_surface",
                executionEligibility: "blocked_by_conclusion_state",
                baselineVersion: "2026-03-23T11:24:45.001Z",
                evidenceSources: [topologyReportJsonPath, detailProbeReportJsonPath, conclusionReportJsonPath],
                evidenceSummary: ["summarySource=formal", "currentState=blocked_concluded"],
                nextEvaluationPath: {
                  pathId: "detail_page_reprobe",
                  recommendedSurface: "detail_page",
                  locatorWork: "formal summary path",
                  preconditionToVerify: "formal summary precondition",
                  whyThisIsMinimal: "formal summary minimal path",
                },
                guardrails: {
                  readonlyOnly: true,
                  dryRunAllowed: false,
                  executionReadyEvaluationAllowed: false,
                  realExecutionForbidden: true,
                  conclusionWaiting: true,
                  controlledReopenAllowed: true,
                },
                stateEvidence: {
                  surfaceState: "no_low_risk_toggle_surface",
                  reachabilityState: "same_item_detail_page_proven",
                  verificationStatus: null,
                  dataState: null,
                  recordCount: null,
                },
                reopenThresholdMet: false,
                nextStageAllowed: false,
                nextStageReason: "formal summary blocked",
                adapterContract: {
                  capabilityId: "alibaba.product_management.single_product_status_toggle",
                  adapterSource: "alibaba_backoffice.product_management",
                  rawEvidencePointers: [topologyReportJsonPath, detailProbeReportJsonPath, conclusionReportJsonPath],
                  normalizedStateEvidence: {
                    surfaceState: "no_low_risk_toggle_surface",
                    reachabilityState: "same_item_detail_page_proven",
                    verificationStatus: null,
                    dataState: null,
                    recordCount: null,
                  },
                  blockerCandidate: "scan_complete_no_low_risk_toggle_surface",
                  evidenceSources: [topologyReportJsonPath, detailProbeReportJsonPath, conclusionReportJsonPath],
                  evidenceSummary: ["summarySource=formal", "currentState=blocked_concluded"],
                  nextEvaluationPathCandidate: {
                    pathId: "detail_page_reprobe",
                    recommendedSurface: "detail_page",
                    locatorWork: "formal summary path",
                    preconditionToVerify: "formal summary precondition",
                    whyThisIsMinimal: "formal summary minimal path",
                  },
                  guardrailHints: {
                    readonlyOnly: true,
                    dryRunAllowed: false,
                    executionReadyEvaluationAllowed: false,
                    realExecutionForbidden: true,
                    conclusionWaiting: true,
                    controlledReopenAllowed: true,
                  },
                  surfaceSignals: ["topologyBlocker=detail_page_probe_needed"],
                  reachabilitySignals: ["sameItemNavigation=true"],
                  recordSignals: [],
                  lifecycleHints: ["blocked_concluded"],
                },
                platformDecisionChain: {
                  blockerType: "scan_complete_no_low_risk_toggle_surface",
                  evidenceSources: [topologyReportJsonPath, detailProbeReportJsonPath, conclusionReportJsonPath],
                  evidenceSummary: ["summarySource=formal", "currentState=blocked_concluded"],
                  nextEvaluationPath: {
                    pathId: "detail_page_reprobe",
                    recommendedSurface: "detail_page",
                    locatorWork: "formal summary path",
                    preconditionToVerify: "formal summary precondition",
                    whyThisIsMinimal: "formal summary minimal path",
                  },
                  nextStageAllowed: false,
                  nextStageReason: "formal summary blocked",
                },
              },
              {
                capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
                capabilityType: "readonly_monitor",
                moduleName: "Alibaba Data Insights",
                pageSurface: "dashboard",
                adapterSource: "alibaba_backoffice.data_insights",
                currentState: "verified_readonly",
                monitoringState: "monitoring_active",
                comparisonOutcome: "no_key_change",
                blockerType: "not_applicable_readonly",
                executionEligibility: "readonly_only",
                baselineVersion: "2026-03-23T08:49:58.272Z",
                evidenceSources: [inventoryJsonPath, auditJsonPath],
                evidenceSummary: ["summarySource=formal", "currentState=verified_readonly"],
                nextEvaluationPath: {
                  pathId: "seller_data_dashboard_reobserve",
                  recommendedSurface: "seller_data_dashboard",
                  locatorWork: "formal readonly path",
                  preconditionToVerify: "formal readonly precondition",
                  whyThisIsMinimal: "formal readonly minimal path",
                },
                guardrails: {
                  readonlyOnly: true,
                  dryRunAllowed: false,
                  executionReadyEvaluationAllowed: false,
                  realExecutionForbidden: true,
                  conclusionWaiting: false,
                  controlledReopenAllowed: true,
                },
                stateEvidence: {
                  surfaceState: "dashboard_verified_with_data",
                  reachabilityState: "reachable_with_data",
                  verificationStatus: "verified_reachable_with_data",
                  dataState: "non-empty",
                  recordCount: null,
                },
                reopenThresholdMet: false,
                nextStageAllowed: false,
                nextStageReason: "formal readonly stays monitoring",
                adapterContract: {
                  capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
                  adapterSource: "alibaba_backoffice.data_insights",
                  rawEvidencePointers: [inventoryJsonPath, auditJsonPath],
                  normalizedStateEvidence: {
                    surfaceState: "dashboard_verified_with_data",
                    reachabilityState: "reachable_with_data",
                    verificationStatus: "verified_reachable_with_data",
                    dataState: "non-empty",
                    recordCount: null,
                  },
                  blockerCandidate: "not_applicable_readonly",
                  evidenceSources: [inventoryJsonPath, auditJsonPath],
                  evidenceSummary: ["summarySource=formal", "currentState=verified_readonly"],
                  nextEvaluationPathCandidate: {
                    pathId: "seller_data_dashboard_reobserve",
                    recommendedSurface: "seller_data_dashboard",
                    locatorWork: "formal readonly path",
                    preconditionToVerify: "formal readonly precondition",
                    whyThisIsMinimal: "formal readonly minimal path",
                  },
                  guardrailHints: {
                    readonlyOnly: true,
                    dryRunAllowed: false,
                    executionReadyEvaluationAllowed: false,
                    realExecutionForbidden: true,
                    conclusionWaiting: false,
                    controlledReopenAllowed: true,
                  },
                  surfaceSignals: ["metricLabelCount=3"],
                  reachabilitySignals: ["verificationStatus=verified_reachable_with_data"],
                  recordSignals: [],
                  lifecycleHints: ["verified_readonly"],
                },
                platformDecisionChain: {
                  blockerType: "not_applicable_readonly",
                  evidenceSources: [inventoryJsonPath, auditJsonPath],
                  evidenceSummary: ["summarySource=formal", "currentState=verified_readonly"],
                  nextEvaluationPath: {
                    pathId: "seller_data_dashboard_reobserve",
                    recommendedSurface: "seller_data_dashboard",
                    locatorWork: "formal readonly path",
                    preconditionToVerify: "formal readonly precondition",
                    whyThisIsMinimal: "formal readonly minimal path",
                  },
                  nextStageAllowed: false,
                  nextStageReason: "formal readonly stays monitoring",
                },
              },
              {
                capabilityId: "alibaba.trade_management.list_state_monitor",
                capabilityType: "list_state_monitor",
                moduleName: "Alibaba Trade Management",
                pageSurface: "list",
                adapterSource: "alibaba_backoffice.trade_management",
                currentState: "list_state_verified",
                monitoringState: "monitoring_active",
                comparisonOutcome: "no_key_change",
                blockerType: "not_applicable_list_monitor",
                executionEligibility: "readonly_only",
                baselineVersion: "2026-03-23T10:54:02.280Z",
                evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                evidenceSummary: ["summarySource=formal", "currentState=list_state_verified", "surfaceState=few_records"],
                nextEvaluationPath: {
                  pathId: "seller_trade_list_reobserve",
                  recommendedSurface: "seller_trade_list",
                  locatorWork: "formal list path",
                  preconditionToVerify: "formal list precondition",
                  whyThisIsMinimal: "formal list minimal path",
                },
                guardrails: {
                  readonlyOnly: true,
                  dryRunAllowed: false,
                  executionReadyEvaluationAllowed: false,
                  realExecutionForbidden: true,
                  conclusionWaiting: false,
                  controlledReopenAllowed: true,
                },
                stateEvidence: {
                  surfaceState: "few_records",
                  reachabilityState: "reachable_with_data",
                  verificationStatus: "verified_reachable_with_data",
                  dataState: "non-empty",
                  recordCount: 3,
                },
                reopenThresholdMet: false,
                nextStageAllowed: false,
                nextStageReason: "formal list readonly stays monitoring",
                adapterContract: {
                  capabilityId: "alibaba.trade_management.list_state_monitor",
                  adapterSource: "alibaba_backoffice.trade_management",
                  rawEvidencePointers: [latestP1ManifestPath, inventoryJsonPath],
                  normalizedStateEvidence: {
                    surfaceState: "few_records",
                    reachabilityState: "reachable_with_data",
                    verificationStatus: "verified_reachable_with_data",
                    dataState: "non-empty",
                    recordCount: 3,
                  },
                  blockerCandidate: "not_applicable_list_monitor",
                  evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                  evidenceSummary: ["summarySource=formal", "currentState=list_state_verified", "surfaceState=few_records"],
                  nextEvaluationPathCandidate: {
                    pathId: "seller_trade_list_reobserve",
                    recommendedSurface: "seller_trade_list",
                    locatorWork: "formal list path",
                    preconditionToVerify: "formal list precondition",
                    whyThisIsMinimal: "formal list minimal path",
                  },
                  guardrailHints: {
                    readonlyOnly: true,
                    dryRunAllowed: false,
                    executionReadyEvaluationAllowed: false,
                    realExecutionForbidden: true,
                    conclusionWaiting: false,
                    controlledReopenAllowed: true,
                  },
                  surfaceSignals: ["surfaceState=few_records"],
                  reachabilitySignals: ["reachabilityState=reachable_with_data"],
                  recordSignals: ["recordCount=3"],
                  lifecycleHints: ["list_state_verified"],
                },
                platformDecisionChain: {
                  blockerType: "not_applicable_list_monitor",
                  evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                  evidenceSummary: ["summarySource=formal", "currentState=list_state_verified", "surfaceState=few_records"],
                  nextEvaluationPath: {
                    pathId: "seller_trade_list_reobserve",
                    recommendedSurface: "seller_trade_list",
                    locatorWork: "formal list path",
                    preconditionToVerify: "formal list precondition",
                    whyThisIsMinimal: "formal list minimal path",
                  },
                  nextStageAllowed: false,
                  nextStageReason: "formal list readonly stays monitoring",
                },
              },
              {
                capabilityId: "alibaba.inquiry_communication.list_state_monitor",
                capabilityType: "list_state_monitor",
                moduleName: "Alibaba Inquiry Communication",
                pageSurface: "list",
                adapterSource: "alibaba_backoffice.inquiry_communication",
                currentState: "list_state_verified",
                monitoringState: "monitoring_active",
                comparisonOutcome: "no_key_change",
                blockerType: "not_applicable_list_monitor",
                executionEligibility: "readonly_only",
                baselineVersion: "2026-03-23T10:54:02.280Z",
                evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                evidenceSummary: ["summarySource=formal", "currentState=list_state_verified", "surfaceState=empty"],
                nextEvaluationPath: {
                  pathId: "seller_message_list_reobserve",
                  recommendedSurface: "seller_message_list",
                  locatorWork: "formal inquiry path",
                  preconditionToVerify: "formal inquiry precondition",
                  whyThisIsMinimal: "formal inquiry minimal path",
                },
                guardrails: {
                  readonlyOnly: true,
                  dryRunAllowed: false,
                  executionReadyEvaluationAllowed: false,
                  realExecutionForbidden: true,
                  conclusionWaiting: false,
                  controlledReopenAllowed: true,
                },
                stateEvidence: {
                  surfaceState: "empty",
                  reachabilityState: "reachable_but_empty",
                  verificationStatus: "verified_reachable_but_empty",
                  dataState: "empty",
                  recordCount: 0,
                },
                reopenThresholdMet: false,
                nextStageAllowed: false,
                nextStageReason: "formal inquiry readonly stays monitoring",
                adapterContract: {
                  capabilityId: "alibaba.inquiry_communication.list_state_monitor",
                  adapterSource: "alibaba_backoffice.inquiry_communication",
                  rawEvidencePointers: [latestP1ManifestPath, inventoryJsonPath],
                  normalizedStateEvidence: {
                    surfaceState: "empty",
                    reachabilityState: "reachable_but_empty",
                    verificationStatus: "verified_reachable_but_empty",
                    dataState: "empty",
                    recordCount: 0,
                  },
                  blockerCandidate: "not_applicable_list_monitor",
                  evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                  evidenceSummary: ["summarySource=formal", "currentState=list_state_verified", "surfaceState=empty"],
                  nextEvaluationPathCandidate: {
                    pathId: "seller_message_list_reobserve",
                    recommendedSurface: "seller_message_list",
                    locatorWork: "formal inquiry path",
                    preconditionToVerify: "formal inquiry precondition",
                    whyThisIsMinimal: "formal inquiry minimal path",
                  },
                  guardrailHints: {
                    readonlyOnly: true,
                    dryRunAllowed: false,
                    executionReadyEvaluationAllowed: false,
                    realExecutionForbidden: true,
                    conclusionWaiting: false,
                    controlledReopenAllowed: true,
                  },
                  surfaceSignals: ["surfaceState=empty"],
                  reachabilitySignals: ["reachabilityState=reachable_but_empty"],
                  recordSignals: ["recordCount=0"],
                  lifecycleHints: ["list_state_verified"],
                },
                platformDecisionChain: {
                  blockerType: "not_applicable_list_monitor",
                  evidenceSources: [latestP1ManifestPath, inventoryJsonPath],
                  evidenceSummary: ["summarySource=formal", "currentState=list_state_verified", "surfaceState=empty"],
                  nextEvaluationPath: {
                    pathId: "seller_message_list_reobserve",
                    recommendedSurface: "seller_message_list",
                    locatorWork: "formal inquiry path",
                    preconditionToVerify: "formal inquiry precondition",
                    whyThisIsMinimal: "formal inquiry minimal path",
                  },
                  nextStageAllowed: false,
                  nextStageReason: "formal inquiry readonly stays monitoring",
                },
              },
            ],
            status: "completed",
            summary: "No key change was detected. Continue keeping the conclusion state.",
            reportJsonPath: capabilityReportJsonPath,
            reportMarkdownPath: capabilityReportMarkdownPath,
            evidencePaths: [capabilityReportJsonPath, capabilityReportMarkdownPath, conclusionReportJsonPath],
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(
        dryRunReportJsonPath,
        JSON.stringify(
          {
            contract: {
              actionName: "single_product_status_toggle",
              moduleName: "商品管理",
              riskLevel: "low",
              preconditions: ["seller profile ready", "list page reachable"],
              forbiddenConditions: ["batch action", "delete"],
              expectedPageSignals: ["single row action switched"],
              requiredReadonlyEvidence: ["dry-run snapshot"],
              postActionReadonlyVerification: ["readback row status"],
              rollbackOrManualFallback: "manual rollback",
              readonlyNotice: "Single item only",
            },
            report: {
              generatedAt: "2026-03-23T11:25:00.001Z",
              actionName: "single_product_status_toggle",
              moduleName: "商品管理",
              status: "dry_run_ready",
              riskLevel: "low",
              targetUrl: "https://i.alibaba.com/prod/product_manage#/product/all",
              finalUrl: "https://i.alibaba.com/prod/product_manage#/product/all",
              pageTitle: "商品管理",
              pageType: "list",
              recordCount: 10,
              precheckSatisfied: true,
              targetObject: {
                rowTitle: "sample product",
                currentStatus: "online",
                actionLabel: "下架",
              },
              plannedSteps: [],
              riskHints: [],
              executableReason: "ready",
              missingConditions: [],
              confirmationRequired: true,
              confirmationCode: "CONFIRM-ABC",
              expectedPostActionSignals: ["上架"],
              evidencePaths: [],
              readonlyNotice: "Dry-run only; no write actions were executed.",
            },
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(
        dryRunManifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-23T11:25:00.001Z",
            runKind: "dry_run",
            actionName: "single_product_status_toggle",
            moduleName: "商品管理",
            status: "dry_run_ready",
            summary: "Precheck passed. Waiting for human confirmation.",
            reportJsonPath: dryRunReportJsonPath,
            reportMarkdownPath: dryRunReportMarkdownPath,
            evidencePaths: [dryRunReportJsonPath, dryRunReportMarkdownPath],
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(
        executionReportJsonPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-23T11:26:00.001Z",
            actionName: "single_product_status_toggle",
            moduleName: "商品管理",
            status: "execution_succeeded",
            riskLevel: "low",
            targetUrl: "https://i.alibaba.com/prod/product_manage#/product/all",
            finalUrl: "https://i.alibaba.com/prod/product_manage#/product/all",
            pageTitle: "商品管理",
            dryRunManifestPath,
            dryRunStatus: "dry_run_ready",
            confirmationAccepted: true,
            confirmationCodeProvided: "CONFIRM-ABC",
            confirmationCodeExpected: "CONFIRM-ABC",
            targetObject: {
              rowTitle: "sample product",
              currentStatus: "online",
              actionLabel: "下架",
            },
            executionMessage: "Clicked 下架",
            postActionReadback: {
              targetStatusAfter: "offline",
              actionLabelsAfter: ["上架"],
              matchedExpectedSignal: true,
              matchedSignals: ["上架"],
              requiresManualIntervention: false,
            },
            finalConclusion: "ok",
            evidencePaths: [dryRunManifestPath],
            readonlyNotice: "Post-action readonly verification is mandatory.",
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(
        executionManifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-23T11:26:00.001Z",
            runKind: "execution",
            actionName: "single_product_status_toggle",
            moduleName: "商品管理",
            status: "execution_succeeded",
            summary: "Single low-risk action executed and verified by readonly readback.",
            reportJsonPath: executionReportJsonPath,
            reportMarkdownPath: executionReportMarkdownPath,
            dryRunManifestPath,
            evidencePaths: [executionReportJsonPath, executionReportMarkdownPath, dryRunManifestPath],
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(
        auditManifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-23T08:49:58.276Z",
            runId: "alibaba-backoffice-multipage-readonly-1774255798272",
            status: "completed",
            summary: "Completed readonly audit across 3 backend pages.",
            reportPaths: {
              jsonPath: auditJsonPath,
              markdownPath: auditMarkdownPath,
            },
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(
        inventoryManifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-23T10:02:44.147Z",
            sourceRunId: "alibaba-backoffice-multipage-readonly-1774255798272",
            sourceReportJsonPath: auditJsonPath,
            sourceReportMarkdownPath: auditMarkdownPath,
            sourceManifestPath: auditManifestPath,
            inventoryJsonPath,
            inventoryMarkdownPath,
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(
        previousP1ManifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-23T10:42:29.947Z",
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
                evidencePaths: [],
                summary: "页面可达，但当前无真实订单数据。",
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
                evidencePaths: [],
                summary: "页面可达，但当前无真实商机数据。",
              },
            ],
          },
          null,
          2,
        ),
        "utf8",
      );
      utimesSync(previousP1ManifestPath, new Date("2026-03-23T10:42:29.947Z"), new Date("2026-03-23T10:42:29.947Z"));

      writeFileSync(
        latestP1ManifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-23T10:54:02.280Z",
            profileId: "alibaba-seller",
            source: "real_page_trigger",
            summary: "交易管理:few_records | 商机沟通:empty",
            results: [
              {
                moduleKey: "trade_management",
                moduleName: "交易管理",
                outcomeKind: "few_records",
                targetUrl: "https://biz.alibaba.com/ta/list/scene/mainList.htm",
                finalUrl: "https://biz.alibaba.com/ta/list/scene/mainList.htm",
                pageTitle: "所有订单",
                pageType: "list",
                verificationStatus: "verified_reachable_with_data",
                dataState: "non-empty",
                recordCount: 3,
                evidencePaths: [],
                summary: "已出现少量真实订单，可做初步观察。",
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
                evidencePaths: [],
                summary: "页面可达，但当前无真实商机数据。",
              },
            ],
          },
          null,
          2,
        ),
        "utf8",
      );
      utimesSync(latestP1ManifestPath, new Date("2026-03-23T10:54:02.280Z"), new Date("2026-03-23T10:54:02.280Z"));

      writeFileSync(
        bossMetaPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-23T10:54:02.289Z",
            inventoryReportPath: inventoryJsonPath,
            p1UpgradeManifestPath: latestP1ManifestPath,
            reportPath: alibabaLatestPath,
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(
        platformMetaPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-23T11:08:29.583Z",
            inventoryPath: inventoryJsonPath,
            p1ManifestPath: latestP1ManifestPath,
            reportPath: platformLatestPath,
            jsonPath: path.join(reportsDir, "backoffice-platform-capabilities-v1-latest.json"),
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(
        platformRunManifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-23T11:08:29.583Z",
            action: "backoffice:platform:v1",
            status: "completed",
            inventoryPath: inventoryJsonPath,
            p1ManifestPath: latestP1ManifestPath,
            reportPath: platformLatestPath,
            jsonPath: path.join(reportsDir, "backoffice-platform-capabilities-v1-latest.json"),
            metaPath: platformMetaPath,
          },
          null,
          2,
        ),
        "utf8",
      );
      utimesSync(platformRunManifestPath, new Date("2026-03-23T11:08:29.583Z"), new Date("2026-03-23T11:08:29.583Z"));

      const summary = getBackofficePanelSummary(createConfig(reportsDir) as never);

      expect(summary.latestReports).toHaveLength(3);
      expect(summary.latestReports.map((item) => item.key)).toEqual(
        expect.arrayContaining(["alibaba_latest", "platform_latest", "readonly_invocation_delivery_latest"]),
      );
      expect(summary.p1UpgradeStatus).toMatchObject({
        summary: "交易管理:few_records | 商机沟通:empty",
        bossReportUpdated: true,
        platformReportUpdated: true,
      });
      expect(summary.recentRuns).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ action: "alibaba:p1:upgrade", status: "completed", bossReportUpdated: true, platformReportUpdated: true }),
          expect.objectContaining({ action: "alibaba:write:sample:topology", status: "completed" }),
          expect.objectContaining({ action: "alibaba:write:sample:detail-probe", status: "completed" }),
          expect.objectContaining({ action: "alibaba:write:sample:conclusion-state", status: "completed" }),
          expect.objectContaining({ action: "backoffice:operation-capability:v1", status: "completed" }),
          expect.objectContaining({ action: "alibaba:write:sample:dry-run", status: "completed" }),
          expect.objectContaining({ action: "alibaba:write:sample:execute", status: "completed" }),
          expect.objectContaining({ action: "backoffice:platform:v1", status: "completed", platformReportUpdated: true }),
          expect.objectContaining({ action: "brain:readonly-invocation:delivery:v1", status: "completed" }),
        ]),
      );
      expect(summary.writeSample.contract.actionName).toBe("single_product_status_toggle");
      expect(summary.writeSample.latestConclusionState).toMatchObject({
        monitoringState: "conclusion_waiting",
        comparisonOutcome: "no_key_change",
        currentState: "concluded_no_low_risk_toggle_surface",
        blockerType: "scan_complete_no_low_risk_toggle_surface",
        latestDiffLevel: "no_change",
        reopenThresholdMet: false,
        reevaluationSurface: "detail_page",
      });
      expect(summary.capabilityOverview).toMatchObject({
        capabilityCount: 4,
        platformAssemblyPath: [
          "adapter contract input",
          "platform normalization",
          "capability decision chain",
          "capability summary",
          "panel / report / manifest / recent runs",
        ],
      });
      expect(summary.capabilityOverview?.capabilities).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            capabilityId: "alibaba.product_management.single_product_status_toggle",
            capabilityType: "guarded_write_sample",
            currentState: "blocked_concluded",
            adapterSource: "alibaba_backoffice.product_management",
            adapterContract: expect.objectContaining({
              blockerCandidate: "scan_complete_no_low_risk_toggle_surface",
            }),
          }),
          expect.objectContaining({
            capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
            capabilityType: "readonly_monitor",
            currentState: "verified_readonly",
            monitoringState: "monitoring_active",
            comparisonOutcome: "no_key_change",
            executionEligibility: "readonly_only",
            adapterSource: "alibaba_backoffice.data_insights",
            adapterContract: expect.objectContaining({
              adapterSource: "alibaba_backoffice.data_insights",
            }),
          }),
          expect.objectContaining({
            capabilityId: "alibaba.trade_management.list_state_monitor",
            capabilityType: "list_state_monitor",
            currentState: "list_state_verified",
            monitoringState: "monitoring_active",
            comparisonOutcome: "no_key_change",
            executionEligibility: "readonly_only",
            adapterSource: "alibaba_backoffice.trade_management",
            stateEvidence: expect.objectContaining({
              surfaceState: "few_records",
              reachabilityState: "reachable_with_data",
              recordCount: 3,
            }),
            adapterContract: expect.objectContaining({
              adapterSource: "alibaba_backoffice.trade_management",
            }),
          }),
          expect.objectContaining({
            capabilityId: "alibaba.inquiry_communication.list_state_monitor",
            capabilityType: "list_state_monitor",
            currentState: "list_state_verified",
            monitoringState: "monitoring_active",
            comparisonOutcome: "no_key_change",
            executionEligibility: "readonly_only",
            adapterSource: "alibaba_backoffice.inquiry_communication",
            stateEvidence: expect.objectContaining({
              surfaceState: "empty",
              reachabilityState: "reachable_but_empty",
              recordCount: 0,
            }),
            adapterContract: expect.objectContaining({
              adapterSource: "alibaba_backoffice.inquiry_communication",
            }),
          }),
        ]),
      );
      expect(summary.writeSample.latestCapability).toMatchObject({
        capabilityId: "alibaba.product_management.single_product_status_toggle",
        capabilityType: "guarded_write_sample",
        moduleName: "Alibaba Product Management",
        pageSurface: "product_list + same_item_detail_page",
        currentState: "blocked_concluded",
        monitoringState: "conclusion_waiting",
        comparisonOutcome: "no_key_change",
        blockerType: "scan_complete_no_low_risk_toggle_surface",
        executionEligibility: "blocked_by_conclusion_state",
        adapterSource: "alibaba_backoffice.product_management",
        reopenThresholdMet: false,
        nextEvaluationPath: expect.objectContaining({
          pathId: "detail_page_reprobe",
        }),
        adapterContract: expect.objectContaining({
          blockerCandidate: "scan_complete_no_low_risk_toggle_surface",
        }),
        guardrails: expect.objectContaining({
          readonlyOnly: true,
          realExecutionForbidden: true,
        }),
      });
      expect(summary.writeSample.latestTopology).toMatchObject({
        blockerType: "detail_page_probe_needed",
        singleItemActionExists: false,
        discoveredSurface: "none",
        nextSuccessSurface: "detail_page",
      });
      expect(summary.writeSample.latestDetailProbe).toMatchObject({
        blockerType: "detail_probe_incomplete",
        sameItemNavigation: true,
        detailActionExists: true,
        detailActionKind: "explicit_toggle_action",
        navigationMode: "same_tab",
        deepScanConclusion: expect.any(String),
        hiddenStateSignals: ["publish toggle"],
        saveOnlyActions: ["save"],
        nextSuccessSurface: "detail_page",
      });
      expect(summary.writeSample.latestDryRun).toMatchObject({
        status: "dry_run_ready",
        precheckSatisfied: true,
        confirmationCode: "CONFIRM-ABC",
      });
      expect(summary.writeSample.latestExecution).toMatchObject({
        status: "execution_succeeded",
        confirmationAccepted: true,
        requiresManualIntervention: false,
      });
      expect(summary.changesSincePrevious).toMatchObject({
        overallChange: "upgraded",
        bossReportUpdated: true,
        platformReportUpdated: true,
      });
      expect(summary.changesSincePrevious?.tradeManagement).toMatchObject({
        previousOutcome: "empty",
        currentOutcome: "few_records",
        changeType: "upgraded",
      });
      expect(summary.changesSincePrevious?.messageCenter).toMatchObject({
        previousOutcome: "empty",
        currentOutcome: "empty",
        changeType: "no_change",
      });
      expect(summary.operationsBrain?.globalAssessment).toMatchObject({
        verifiedModuleCount: 5,
        emptyModuleCount: 2,
        pendingUpgradeModuleCount: 2,
        blockedModuleCount: 0,
      });
      expect(summary.operationsBrain?.modulePriorityRanking).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ moduleKey: "backend_product_list", priorityLevel: "P0" }),
          expect.objectContaining({ moduleKey: "trade_management", priorityLevel: "P1" }),
          expect.objectContaining({ moduleKey: "message_center", priorityLevel: "P1" }),
        ]),
      );
      expect(summary.operationsBrain?.nextBestActions).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ title: "保持 Alibaba 多页面只读审计作为日常基线" }),
          expect.objectContaining({ title: "持续监控交易管理与商机沟通的数据出现" }),
        ]),
      );
      expect(summary.operationsBrain?.upgradeReadiness).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ moduleKey: "backend_product_list", stage: "可作为平台样板" }),
          expect.objectContaining({ moduleKey: "trade_management", stage: "仅可巡检" }),
          expect.objectContaining({ moduleKey: "message_center", stage: "仅可巡检" }),
        ]),
      );
      expect(summary.stateGuide).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ state: "技术失败" }),
          expect.objectContaining({ state: "页面可达且数据较少" }),
        ]),
      );
    } finally {
      rmSync(reportsDir, { recursive: true, force: true });
    }
  });

  it("maps supported backoffice actions to project commands", () => {
    expect(getBackofficeActionCommand("alibaba:real:audit")).toEqual(["npm.cmd", "run", "alibaba:real:audit"]);
    expect(getBackofficeActionCommand("alibaba:inventory:v1")).toEqual(["npm.cmd", "run", "alibaba:inventory:v1"]);
    expect(getBackofficeActionCommand("alibaba:p1:upgrade")).toEqual(["npm.cmd", "run", "alibaba:p1:upgrade"]);
    expect(getBackofficeActionCommand("backoffice:platform:v1")).toEqual(["npm.cmd", "run", "backoffice:platform:v1"]);
    expect(getBackofficeActionCommand("backoffice:operation-capability:v1")).toEqual(["npm.cmd", "run", "backoffice:operation-capability:v1"]);
    expect(getBackofficeActionCommand("alibaba:write:sample:topology")).toEqual(["npm.cmd", "run", "alibaba:write:sample:topology"]);
    expect(getBackofficeActionCommand("alibaba:write:sample:detail-probe")).toEqual(["npm.cmd", "run", "alibaba:write:sample:detail-probe"]);
    expect(getBackofficeActionCommand("alibaba:write:sample:conclusion-state")).toEqual(["npm.cmd", "run", "alibaba:write:sample:conclusion-state"]);
    expect(getBackofficeActionCommand("alibaba:write:sample:dry-run")).toEqual(["npm.cmd", "run", "alibaba:write:sample:dry-run"]);
    expect(getBackofficeActionCommand("alibaba:write:sample:execute")).toEqual(["npm.cmd", "run", "alibaba:write:sample:execute"]);
  });

  it("keeps legacy capability reports readable only as a compatibility fallback", () => {
    const reportsDir = mkdtempSync(path.join(os.tmpdir(), "panel-backoffice-legacy-summary-"));

    try {
      const reportJsonPath = path.join(reportsDir, "backoffice-operation-capability-v1-3001.json");
      const reportMarkdownPath = path.join(reportsDir, "backoffice-operation-capability-v1-3001.md");
      const manifestPath = path.join(reportsDir, "backoffice-operation-capability-v1-manifest-3001.json");

      writeFileSync(reportMarkdownPath, "# legacy summary", "utf8");
      writeFileSync(
        reportJsonPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-24T09:00:00.000Z",
            capability: {
              capabilityId: "alibaba.trade_management.list_state_monitor",
              capabilityType: "list_state_monitor",
              moduleName: "Legacy Trade Management",
              pageSurface: "list",
              currentState: "baseline_established",
              blockerType: "legacy_blocker",
              evidenceSources: ["legacy.json"],
              baselineVersion: "legacy-v1",
              comparisonOutcome: "baseline_established",
              monitoringState: "monitoring_active",
              reopenConditions: [],
              nextEvaluationPath: "legacy path",
              executionEligibility: "readonly_only",
              readonlyOnly: true,
              writeGuarded: true,
            },
            capabilities: [
              {
                capabilityId: "alibaba.trade_management.list_state_monitor",
                capabilityType: "list_state_monitor",
                moduleName: "Legacy Trade Management",
                pageSurface: "list",
                currentState: "baseline_established",
                blockerType: "legacy_blocker",
                evidenceSources: ["legacy.json"],
                baselineVersion: "legacy-v1",
                comparisonOutcome: "baseline_established",
                monitoringState: "monitoring_active",
                reopenConditions: [],
                nextEvaluationPath: "legacy path",
                executionEligibility: "readonly_only",
                readonlyOnly: true,
                writeGuarded: true,
              },
            ],
            instances: [
              {
                capability: {
                  capabilityId: "alibaba.trade_management.list_state_monitor",
                  capabilityType: "list_state_monitor",
                  moduleName: "Legacy Trade Management",
                  pageSurface: "list",
                  currentState: "baseline_established",
                  blockerType: "legacy_blocker",
                  evidenceSources: ["legacy.json"],
                  baselineVersion: "legacy-v1",
                  comparisonOutcome: "baseline_established",
                  monitoringState: "monitoring_active",
                  reopenConditions: [],
                  nextEvaluationPath: "legacy path",
                  executionEligibility: "readonly_only",
                  readonlyOnly: true,
                  writeGuarded: true,
                },
                lifecycle: [],
                driftEngine: {
                  baselineVersion: "legacy-v1",
                  comparisonOutcome: "baseline_established",
                  comparisonSummary: "legacy baseline",
                  reopenThresholdMet: false,
                  relevantChanges: [],
                },
                guardrails: {
                  readonlyOnly: true,
                  dryRunAllowed: false,
                  executionReadyEvaluationAllowed: false,
                  realExecutionForbidden: true,
                  conclusionWaiting: false,
                  controlledReopenAllowed: true,
                },
                nextEvaluationPath: {
                  pathId: "legacy_capability_path",
                  recommendedSurface: "list",
                  locatorWork: "legacy path",
                  preconditionToVerify: "legacy precondition",
                  whyThisIsMinimal: "legacy minimal path",
                },
                stateEvidence: {
                  surfaceState: "legacy_surface",
                  reachabilityState: "legacy_reachability",
                  verificationStatus: "legacy_status",
                  dataState: "legacy_data",
                  recordCount: 99,
                },
                decisionChain: {
                  blockerType: "legacy_blocker",
                  evidenceSources: ["legacy.json"],
                  evidenceSummary: ["legacy summary"],
                  nextEvaluationPath: {
                    pathId: "legacy_capability_path",
                    recommendedSurface: "list",
                    locatorWork: "legacy path",
                    preconditionToVerify: "legacy precondition",
                    whyThisIsMinimal: "legacy minimal path",
                  },
                  nextStageAllowed: false,
                  nextStageReason: "legacy blocked",
                },
                evidenceSummary: ["legacy summary"],
                instanceSource: {
                  adapterName: "alibaba_backoffice",
                  moduleName: "Legacy Trade Management",
                  actionName: "list_state_monitor",
                  topologyManifestPath: null,
                  detailProbeManifestPath: null,
                  conclusionStateManifestPath: null,
                  readonlyEvidencePaths: ["legacy.json"],
                },
              },
            ],
            adapterBoundary: {
              platformPublic: ["Capability object schema"],
              alibabaAdapter: ["Alibaba routes"],
            },
            reusedMechanisms: [],
            onboardingEvidence: [],
            evidenceSummary: ["legacy report"],
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(
        manifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-24T09:00:00.000Z",
            runKind: "operation_capability",
            capabilityId: "alibaba.trade_management.list_state_monitor",
            status: "completed",
            summary: "legacy manifest summary",
            reportJsonPath,
            reportMarkdownPath,
            evidencePaths: [reportJsonPath],
          },
          null,
          2,
        ),
        "utf8",
      );

      const summary = getBackofficePanelSummary(createConfig(reportsDir));
      const capability = summary.capabilityOverview?.capabilities.find(
        (item) => item.capabilityId === "alibaba.trade_management.list_state_monitor",
      );

      expect(capability).toMatchObject({
        moduleName: "Legacy Trade Management",
        currentState: "baseline_established",
        adapterSource: "legacy_capability_path",
      });
      expect(capability?.nextEvaluationPath).toMatchObject({
        pathId: "legacy_capability_path",
      });
    } finally {
      rmSync(reportsDir, { recursive: true, force: true });
    }
  });

  it("keeps internal capability support artifacts out of the main capability overview and recent runs", () => {
    const reportsDir = mkdtempSync(path.join(os.tmpdir(), "panel-backoffice-internal-support-"));

    try {
      const topLevelReportJsonPath = path.join(reportsDir, "backoffice-operation-capability-v1-1775000000001.json");
      const topLevelReportMarkdownPath = path.join(reportsDir, "backoffice-operation-capability-v1-1775000000001.md");
      const topLevelManifestPath = path.join(reportsDir, "backoffice-operation-capability-v1-manifest-1775000000001.json");
      const internalReportJsonPath = path.join(reportsDir, "backoffice-operation-capability-v1-1775000000002.json");
      const internalReportMarkdownPath = path.join(reportsDir, "backoffice-operation-capability-v1-1775000000002.md");
      const internalManifestPath = path.join(reportsDir, "backoffice-operation-capability-v1-manifest-1775000000002.json");

      const reportPayload = {
        generatedAt: "2026-03-24T10:00:00.000Z",
        capabilitySummaries: [
          {
            capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
            capabilityType: "readonly_monitor",
            moduleName: "Alibaba Data Insights",
            pageSurface: "dashboard",
            adapterSource: "alibaba_backoffice.data_insights",
            currentState: "verified_readonly",
            monitoringState: "monitoring_active",
            comparisonOutcome: "no_key_change",
            blockerType: "none",
            executionEligibility: "readonly_only",
            baselineVersion: "baseline-1",
            evidenceSources: [topLevelReportJsonPath],
            evidenceSummary: ["currentState=verified_readonly"],
            nextEvaluationPath: {
              pathId: "seller_data_dashboard_reobserve",
              recommendedSurface: "seller_data_dashboard",
              locatorWork: "reuse dashboard route",
              preconditionToVerify: "dashboard is reachable",
              whyThisIsMinimal: "readonly reobserve",
            },
            guardrails: {
              readonlyOnly: true,
              dryRunAllowed: false,
              executionReadyEvaluationAllowed: false,
              realExecutionForbidden: true,
              conclusionWaiting: false,
              controlledReopenAllowed: true,
            },
            stateEvidence: {
              surfaceState: "dashboard",
              reachabilityState: "reachable_with_data",
              verificationStatus: "verified_reachable_with_data",
              dataState: "non-empty",
              recordCount: null,
            },
            reopenThresholdMet: false,
            nextStageAllowed: false,
            nextStageReason: "Readonly capability stays in monitoring.",
            adapterContract: {
              capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
              adapterSource: "alibaba_backoffice.data_insights",
              rawEvidencePointers: [],
              normalizedStateEvidence: {
                surfaceState: "dashboard",
                reachabilityState: "reachable_with_data",
                verificationStatus: "verified_reachable_with_data",
                dataState: "non-empty",
                recordCount: null,
              },
              blockerCandidate: "none",
              evidenceSources: [topLevelReportJsonPath],
              evidenceSummary: ["currentState=verified_readonly"],
              nextEvaluationPathCandidate: {
                pathId: "seller_data_dashboard_reobserve",
                recommendedSurface: "seller_data_dashboard",
                locatorWork: "reuse dashboard route",
                preconditionToVerify: "dashboard is reachable",
                whyThisIsMinimal: "readonly reobserve",
              },
              guardrailHints: {
                readonlyOnly: true,
                dryRunAllowed: false,
                executionReadyEvaluationAllowed: false,
                realExecutionForbidden: true,
                conclusionWaiting: false,
                controlledReopenAllowed: true,
              },
              surfaceSignals: ["dashboard"],
              reachabilitySignals: ["reachable_with_data"],
              recordSignals: [],
              lifecycleHints: ["verified_readonly", "monitoring_active"],
            },
            platformDecisionChain: {
              blockerType: "none",
              evidenceSources: [topLevelReportJsonPath],
              evidenceSummary: ["currentState=verified_readonly"],
              nextEvaluationPath: {
                pathId: "seller_data_dashboard_reobserve",
                recommendedSurface: "seller_data_dashboard",
                locatorWork: "reuse dashboard route",
                preconditionToVerify: "dashboard is reachable",
                whyThisIsMinimal: "readonly reobserve",
              },
              nextStageAllowed: false,
              nextStageReason: "Readonly capability stays in monitoring.",
            },
          },
        ],
        platformAssemblyPath: ["adapter contract input", "platform normalization", "capability summary"],
        reusedMechanisms: ["Capability object schema"],
        onboardingEvidence: ["registration"],
        adapterBoundary: {
          platformPublic: ["lifecycle"],
          alibabaAdapter: ["route"],
        },
      };

      writeFileSync(topLevelReportJsonPath, JSON.stringify(reportPayload, null, 2), "utf8");
      writeFileSync(topLevelReportMarkdownPath, "# top level capability", "utf8");
      writeFileSync(
        topLevelManifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-24T10:00:00.000Z",
            runKind: "operation_capability",
            runVisibility: "top_level",
            capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
            capabilityCount: 1,
            capabilityIds: ["alibaba.data_insights.dashboard_readonly_monitor"],
            capabilitySummaries: reportPayload.capabilitySummaries,
            status: "completed",
            summary: "Top-level capability refresh.",
            reportJsonPath: topLevelReportJsonPath,
            reportMarkdownPath: topLevelReportMarkdownPath,
            evidencePaths: [topLevelReportJsonPath],
          },
          null,
          2,
        ),
        "utf8",
      );

      writeFileSync(internalReportJsonPath, JSON.stringify(reportPayload, null, 2), "utf8");
      writeFileSync(internalReportMarkdownPath, "# internal support capability", "utf8");
      writeFileSync(
        internalManifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-24T11:00:00.000Z",
            runKind: "operation_capability",
            runVisibility: "internal_support",
            parentBrainRunId: "brain-capability-invocation-demo-1775000000099",
            supportReason: "brain_capability_invocation",
            capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
            capabilityCount: 1,
            capabilityIds: ["alibaba.data_insights.dashboard_readonly_monitor"],
            capabilitySummaries: reportPayload.capabilitySummaries,
            status: "completed",
            summary: "Internal support capability refresh.",
            reportJsonPath: internalReportJsonPath,
            reportMarkdownPath: internalReportMarkdownPath,
            evidencePaths: [internalReportJsonPath],
          },
          null,
          2,
        ),
        "utf8",
      );

      const summary = getBackofficePanelSummary(createConfig(reportsDir));

      expect(summary.capabilityOverview?.manifestPath).toBe(topLevelManifestPath);
      expect(summary.capabilityOverview?.summary).toBe("Top-level capability refresh.");
      expect(summary.recentRuns.some((item) => item.manifestPath === internalManifestPath)).toBe(false);
      expect(summary.recentRuns.some((item) => item.manifestPath === topLevelManifestPath)).toBe(true);
    } finally {
      rmSync(reportsDir, { recursive: true, force: true });
    }
  });

  it("does not promote internal capability support artifacts into top-level capability views when no top-level manifest exists", () => {
    const reportsDir = mkdtempSync(path.join(os.tmpdir(), "panel-backoffice-internal-only-"));

    try {
      const internalReportJsonPath = path.join(reportsDir, "backoffice-operation-capability-v1-1775000000101.json");
      const internalReportMarkdownPath = path.join(reportsDir, "backoffice-operation-capability-v1-1775000000101.md");
      const internalManifestPath = path.join(reportsDir, "backoffice-operation-capability-v1-manifest-1775000000101.json");

      const reportPayload = {
        generatedAt: "2026-03-24T12:00:00.000Z",
        capabilitySummaries: [
          {
            capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
            capabilityType: "readonly_monitor",
            moduleName: "Alibaba Data Insights",
            pageSurface: "dashboard",
            adapterSource: "alibaba_backoffice.data_insights",
            currentState: "verified_readonly",
            monitoringState: "monitoring_active",
            comparisonOutcome: "no_key_change",
            blockerType: "none",
            executionEligibility: "readonly_only",
            baselineVersion: "baseline-2",
            evidenceSources: [internalReportJsonPath],
            evidenceSummary: ["currentState=verified_readonly"],
            nextEvaluationPath: {
              pathId: "seller_data_dashboard_reobserve",
              recommendedSurface: "seller_data_dashboard",
              locatorWork: "reuse dashboard route",
              preconditionToVerify: "dashboard is reachable",
              whyThisIsMinimal: "readonly reobserve",
            },
            guardrails: {
              readonlyOnly: true,
              dryRunAllowed: false,
              executionReadyEvaluationAllowed: false,
              realExecutionForbidden: true,
              conclusionWaiting: false,
              controlledReopenAllowed: true,
            },
            stateEvidence: {
              surfaceState: "dashboard",
              reachabilityState: "reachable_with_data",
              verificationStatus: "verified_reachable_with_data",
              dataState: "non-empty",
              recordCount: null,
            },
            reopenThresholdMet: false,
            nextStageAllowed: false,
            nextStageReason: "Readonly capability stays in monitoring.",
            adapterContract: null,
            platformDecisionChain: {
              blockerType: "none",
              evidenceSources: [internalReportJsonPath],
              evidenceSummary: ["currentState=verified_readonly"],
              nextEvaluationPath: {
                pathId: "seller_data_dashboard_reobserve",
                recommendedSurface: "seller_data_dashboard",
                locatorWork: "reuse dashboard route",
                preconditionToVerify: "dashboard is reachable",
                whyThisIsMinimal: "readonly reobserve",
              },
              nextStageAllowed: false,
              nextStageReason: "Readonly capability stays in monitoring.",
            },
          },
        ],
        platformAssemblyPath: ["adapter contract input", "platform normalization", "capability summary"],
        reusedMechanisms: ["Capability object schema"],
        onboardingEvidence: ["internal support only"],
        adapterBoundary: {
          platformPublic: ["lifecycle"],
          alibabaAdapter: ["route"],
        },
      };

      writeFileSync(internalReportJsonPath, JSON.stringify(reportPayload, null, 2), "utf8");
      writeFileSync(internalReportMarkdownPath, "# internal only capability", "utf8");
      writeFileSync(
        internalManifestPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-24T12:00:00.000Z",
            runKind: "operation_capability",
            runVisibility: "internal_support",
            parentBrainRunId: "brain-capability-invocation-demo-1775000000199",
            supportReason: "brain_capability_invocation",
            capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
            capabilityCount: 1,
            capabilityIds: ["alibaba.data_insights.dashboard_readonly_monitor"],
            capabilitySummaries: reportPayload.capabilitySummaries,
            status: "completed",
            summary: "Internal support capability refresh only.",
            reportJsonPath: internalReportJsonPath,
            reportMarkdownPath: internalReportMarkdownPath,
            evidencePaths: [internalReportJsonPath],
          },
          null,
          2,
        ),
        "utf8",
      );

      const summary = getBackofficePanelSummary(createConfig(reportsDir));

      expect(summary.capabilityOverview).toBeNull();
      expect(summary.writeSample.latestCapability).toBeNull();
      expect(summary.recentRuns.some((item) => item.manifestPath === internalManifestPath)).toBe(false);
    } finally {
      rmSync(reportsDir, { recursive: true, force: true });
    }
  });
  it("prefers full readonly product-center totals over first-page visible rows", () => {
    const reportsDir = mkdtempSync(path.join(os.tmpdir(), "panel-backoffice-product-center-"));

    try {
      const fullReadonlyPath = path.join(reportsDir, "alibaba-product-center-full-readonly-latest.json");
      writeFileSync(
        fullReadonlyPath,
        JSON.stringify(
          {
            generatedAt: "2026-03-25T12:00:00.000Z",
            totalProductCount: 360,
            pageSize: 50,
            pageCount: 8,
            scannedPageCount: 8,
            scannedItemCount: 360,
            businessMeaning: "商品列表已完成全量只读读取，当前共读取 360 条商品记录。",
            listReadSummary: "已按每页 50 条执行商品列表全量只读遍历，共扫描 8 页，累计读取 360 条商品记录。",
            readableFields: ["商品名", "价格", "负责人", "更新时间", "状态", "曝光量"],
            previewItems: [
              {
                title: "Antique Bronzed Sculpture Circle Iron Art Sculpture Home Decoration",
                summary: "价格 US $305.00 - 395.00 / Piece | 负责人 James wu | 更新时间 2026-03-22 | 状态 审核不通过 | 月曝光量 0",
              },
            ],
          },
          null,
          2,
        ),
        "utf8",
      );

      const summary = getBackofficePanelSummary(createConfig(reportsDir));

      expect(summary.productCenter).not.toBeNull();
      expect(summary.productCenter?.recordCount).toBe(360);
      expect(summary.productCenter?.pageCount).toBe(8);
      expect(summary.productCenter?.scannedPageCount).toBe(8);
      expect(summary.productCenter?.businessMeaning).toContain("360");
      expect(summary.productCenter?.sourcePaths).toContain(fullReadonlyPath);
    } finally {
      rmSync(reportsDir, { recursive: true, force: true });
    }
  });
});
