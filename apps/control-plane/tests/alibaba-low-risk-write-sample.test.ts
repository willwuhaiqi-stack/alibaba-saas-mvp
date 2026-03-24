import { describe, expect, it } from "vitest";

import type { AlibabaWriteSampleSurfaceBaselineSnapshot } from "../src/runs/alibaba_low_risk_write_sample";
import { __test__ } from "../src/runs/alibaba_low_risk_write_sample";

describe("alibaba low-risk write sample guardrails", () => {
  it("prefers opposite toggle action when current status is up", () => {
    const picked = __test__.selectLowRiskAction(["编辑", "上架", "下架"], "上架");
    expect(picked).toBe("下架");
  });

  it("prefers opposite toggle action when current status is down", () => {
    const picked = __test__.selectLowRiskAction(["编辑", "下架", "上架"], "下架");
    expect(picked).toBe("上架");
  });

  it("does not mark success when post status does not change", () => {
    const result = __test__.evaluatePostActionMatch({
      preActionStatusSignal: "上架",
      postActionStatusSignal: "上架",
      expectedPostSignals: ["下架"],
      actionLabelsAfter: ["上架", "下架"],
    });
    expect(result.matched).toBe(false);
    expect(result.statusChanged).toBe(false);
  });

  it("marks success only when post status changes and matches expected signal", () => {
    const result = __test__.evaluatePostActionMatch({
      preActionStatusSignal: "上架",
      postActionStatusSignal: "下架",
      expectedPostSignals: ["下架"],
      actionLabelsAfter: ["上架", "下架"],
    });
    expect(result.matched).toBe(true);
    expect(result.statusChanged).toBe(true);
    expect(result.matchedByStatus).toBe(true);
  });

  it("detects global toolbar row and excludes it from single-item targeting", () => {
    const isToolbar = __test__.isGlobalToolbarRow(
      "共 360 个 分配给移动到刷新上架下架删除取消挂起加入半托管批量修改 自定义列",
      ["分配给", "移动到", "刷新", "上架", "下架", "删除", "批量修改", "自定义列"],
    );
    expect(isToolbar).toBe(true);
  });

  it("classifies detail-page blocker when only edit-style single-item entry exists", () => {
    const blocker = __test__.classifyTopologyBlocker({
      authSignals: [],
      permissionSignals: [],
      rowDiagnostics: [
        {
          rowTitle: "sample product",
          currentStatus: "online",
          actions: ["edit"],
          matchedLowRiskAction: null,
          selector: "[role='row']",
          frameUrl: null,
          exclusionReasons: [],
        },
      ],
      menuItemTexts: [],
      detailPageActions: [],
    });
    expect(blocker).toBe("detail_page_probe_needed");
    expect(__test__.buildTopologyNextPath(blocker).recommendedSurface).toBe("detail_page");
  });

  it("classifies row-action-missing blocker when sampled single-item rows have no actions", () => {
    const blocker = __test__.classifyTopologyBlocker({
      authSignals: [],
      permissionSignals: [],
      rowDiagnostics: [
        {
          rowTitle: "sample product",
          currentStatus: "online",
          actions: [],
          matchedLowRiskAction: null,
          selector: "[role='row']",
          frameUrl: null,
          exclusionReasons: [],
        },
      ],
      menuItemTexts: [],
      detailPageActions: [],
    });
    expect(blocker).toBe("row_action_missing");
  });

  it("recognizes edit/detail style controls as navigation signals", () => {
    expect(__test__.isEditOrDetailSignal("edit")).toBe(true);
    expect(__test__.isEditOrDetailSignal("view details")).toBe(true);
    expect(__test__.isEditOrDetailSignal("delete")).toBe(false);
  });

  it("proves same-item navigation only when detail identity matches row identity", () => {
    const match = __test__.buildSameItemNavigationProof({
      locator: {
        rowTitle: "sample product",
        rowKey: "offer-1",
        rowSelector: "[role='row']",
        frameUrl: null,
        controlText: "edit",
        controlHref: "https://example.com/edit?offerId=offer-1",
        controlTitle: null,
        controlAriaLabel: null,
        locatorStrategy: "rowSelector=[role='row'] ; rowKey=offer-1 ; controlText=edit",
        stabilityReason: "stable",
        exclusionReasons: [],
      },
      rowIdentitySignals: ["sample product", "offer-1"],
      detailUrl: "https://example.com/edit?offerId=offer-1",
      detailTitle: "Edit sample product",
      detailIdentitySignals: ["sample product", "offer-1"],
    });
    const mismatch = __test__.buildSameItemNavigationProof({
      locator: {
        rowTitle: "sample product",
        rowKey: "offer-1",
        rowSelector: "[role='row']",
        frameUrl: null,
        controlText: "edit",
        controlHref: "https://example.com/edit?offerId=offer-1",
        controlTitle: null,
        controlAriaLabel: null,
        locatorStrategy: "rowSelector=[role='row'] ; rowKey=offer-1 ; controlText=edit",
        stabilityReason: "stable",
        exclusionReasons: [],
      },
      rowIdentitySignals: ["sample product", "offer-1"],
      detailUrl: "https://example.com/edit?offerId=offer-2",
      detailTitle: "Edit another product",
      detailIdentitySignals: ["another product", "offer-2"],
    });

    expect(match.sameItemNavigation).toBe(true);
    expect(mismatch.sameItemNavigation).toBe(false);
  });

  it("compresses detail-page blocker to save-only when deep scan shows no status signal", () => {
    const result = __test__.classifyDeepDetailBlocker({
      authSignals: [],
      permissionSignals: [],
      locatorAvailable: true,
      sameItemNavigation: true,
      detailSurfaceAvailable: true,
      deepSurfaceScan: {
        scannedAreas: ["visible_action_controls", "footer_actions"],
        surfaceEntries: [],
        hiddenStateSignals: [],
        collapsedSectionCandidates: [],
        tabCandidates: [],
        hiddenMenuCandidates: [],
        footerActions: ["save", "submit"],
        conclusion: "save-only",
      },
      detailActionClassification: {
        lowRiskCandidates: [],
        suspectedStatusSignals: [],
        saveOnlyActions: ["save", "submit"],
        highRiskActions: [],
        auxiliaryActions: [],
        unrelatedActions: [],
      },
      detailActionConclusion: {
        exists: false,
        kind: "not_found",
        conclusion: "not found",
        evidence: ["save", "submit"],
      },
    });

    expect(result.blockerType).toBe("detail_save_only_without_state_signal");
    expect(result.nextSuccessPath.locatorWork).toContain("save-only");
  });

  it("compresses detail-page blocker to scan-complete when deep scan still finds no low-risk toggle surface", () => {
    const result = __test__.classifyDeepDetailBlocker({
      authSignals: [],
      permissionSignals: [],
      locatorAvailable: true,
      sameItemNavigation: true,
      detailSurfaceAvailable: true,
      deepSurfaceScan: {
        scannedAreas: ["visible_action_controls", "collapsed_sections", "tabs_and_grouping", "hidden_menu_triggers"],
        surfaceEntries: [],
        hiddenStateSignals: ["可售数量"],
        collapsedSectionCandidates: ["advanced"],
        tabCandidates: [],
        hiddenMenuCandidates: [],
        footerActions: ["save"],
        conclusion: "no low-risk toggle surface",
      },
      detailActionClassification: {
        lowRiskCandidates: [],
        suspectedStatusSignals: ["可售数量"],
        saveOnlyActions: ["save"],
        highRiskActions: [],
        auxiliaryActions: ["cancel"],
        unrelatedActions: [],
      },
      detailActionConclusion: {
        exists: false,
        kind: "not_found",
        conclusion: "not found",
        evidence: ["可售数量", "save"],
      },
    });

    expect(result.blockerType).toBe("scan_complete_no_low_risk_toggle_surface");
    expect(result.nextSuccessPath.preconditionToVerify).toContain("status-specific control");
  });

  it("establishes the first conclusion-state baseline when no previous baseline exists", () => {
    const diff = __test__.classifyConclusionStateDrift({
      previousBaseline: null,
      currentBaseline: {
        generatedAt: "2026-03-24T10:00:00.000Z",
        sourceTopologyManifestPath: "topology-manifest.json",
        sourceTopologyReportPath: "topology.json",
        sourceDetailProbeManifestPath: "detail-manifest.json",
        sourceDetailProbeReportPath: "detail.json",
        listSurface: {
          keyActionTexts: ["edit"],
          detailEntryTexts: ["edit"],
          selectorHints: ["[role='row']"],
          blockerType: "detail_page_probe_needed",
          singleItemActionExists: false,
        },
        detailSurface: {
          rawActionTexts: ["save"],
          fieldLabels: ["title"],
          hiddenStateSignals: [],
          suspectedStatusSignals: [],
          tabCandidates: [],
          collapsedSectionCandidates: [],
          hiddenMenuCandidates: [],
          selectorHints: ["button"],
          controlTypes: ["button"],
          detailUrlSignature: "https://example.com/edit?scene",
          locatorStrategy: "stable-edit-link",
          blockerType: "scan_complete_no_low_risk_toggle_surface",
        },
        candidateContractVersion: "v1",
      },
      previousBlockerType: null,
      currentBlockerType: "scan_complete_no_low_risk_toggle_surface",
    });

    expect(diff.changeLevel).toBe("baseline_established");
    expect(diff.reopenThresholdMet).toBe(false);
  });

  it("reopens conclusion-state when a new status-related field appears on the detail surface", () => {
    const diff = __test__.classifyConclusionStateDrift({
      previousBaseline: {
        generatedAt: "2026-03-24T09:00:00.000Z",
        sourceTopologyManifestPath: "topology-manifest-prev.json",
        sourceTopologyReportPath: "topology-prev.json",
        sourceDetailProbeManifestPath: "detail-manifest-prev.json",
        sourceDetailProbeReportPath: "detail-prev.json",
        listSurface: {
          keyActionTexts: ["edit"],
          detailEntryTexts: ["edit"],
          selectorHints: ["[role='row']"],
          blockerType: "detail_page_probe_needed",
          singleItemActionExists: false,
        },
        detailSurface: {
          rawActionTexts: ["save"],
          fieldLabels: ["title"],
          hiddenStateSignals: [],
          suspectedStatusSignals: [],
          tabCandidates: [],
          collapsedSectionCandidates: [],
          hiddenMenuCandidates: [],
          selectorHints: ["button"],
          controlTypes: ["button"],
          detailUrlSignature: "https://example.com/edit?scene",
          locatorStrategy: "stable-edit-link",
          blockerType: "scan_complete_no_low_risk_toggle_surface",
        },
        candidateContractVersion: "v1",
      },
      currentBaseline: {
        generatedAt: "2026-03-24T10:00:00.000Z",
        sourceTopologyManifestPath: "topology-manifest.json",
        sourceTopologyReportPath: "topology.json",
        sourceDetailProbeManifestPath: "detail-manifest.json",
        sourceDetailProbeReportPath: "detail.json",
        listSurface: {
          keyActionTexts: ["edit"],
          detailEntryTexts: ["edit"],
          selectorHints: ["[role='row']"],
          blockerType: "detail_page_probe_needed",
          singleItemActionExists: false,
        },
        detailSurface: {
          rawActionTexts: ["save"],
          fieldLabels: ["title", "publish status"],
          hiddenStateSignals: ["publish status"],
          suspectedStatusSignals: ["publish status"],
          tabCandidates: [],
          collapsedSectionCandidates: [],
          hiddenMenuCandidates: [],
          selectorHints: ["button", "select"],
          controlTypes: ["button", "select"],
          detailUrlSignature: "https://example.com/edit?scene",
          locatorStrategy: "stable-edit-link",
          blockerType: "scan_complete_no_low_risk_toggle_surface",
        },
        candidateContractVersion: "v2",
      },
      previousBlockerType: "scan_complete_no_low_risk_toggle_surface",
      currentBlockerType: "scan_complete_no_low_risk_toggle_surface",
    });

    expect(diff.changeLevel).toBe("reopen_required");
    expect(diff.reopenThresholdMet).toBe(true);
    expect(diff.reasons).toContain("status_related_signal_changed");
  });

  it("keeps conclusion-state waiting when no key surface change is detected", () => {
    const baseline: AlibabaWriteSampleSurfaceBaselineSnapshot = {
      generatedAt: "2026-03-24T09:00:00.000Z",
      sourceTopologyManifestPath: "topology-manifest.json",
      sourceTopologyReportPath: "topology.json",
      sourceDetailProbeManifestPath: "detail-manifest.json",
      sourceDetailProbeReportPath: "detail.json",
      listSurface: {
        keyActionTexts: ["edit"],
        detailEntryTexts: ["edit"],
        selectorHints: ["[role='row']"],
        blockerType: "detail_page_probe_needed" as const,
        singleItemActionExists: false,
      },
      detailSurface: {
        rawActionTexts: ["save"],
        fieldLabels: ["title"],
        hiddenStateSignals: [],
        suspectedStatusSignals: [],
        tabCandidates: [],
        collapsedSectionCandidates: [],
        hiddenMenuCandidates: [],
        selectorHints: ["button"],
        controlTypes: ["button"],
        detailUrlSignature: "https://example.com/edit?scene",
        locatorStrategy: "stable-edit-link",
        blockerType: "scan_complete_no_low_risk_toggle_surface" as const,
      },
      candidateContractVersion: "v1",
    };

    const diff = __test__.classifyConclusionStateDrift({
      previousBaseline: baseline,
      currentBaseline: {
        ...baseline,
        generatedAt: "2026-03-24T10:00:00.000Z",
      },
      previousBlockerType: "scan_complete_no_low_risk_toggle_surface",
      currentBlockerType: "scan_complete_no_low_risk_toggle_surface",
    });

    expect(diff.changeLevel).toBe("no_change");
    expect(diff.reopenThresholdMet).toBe(false);
  });
});
