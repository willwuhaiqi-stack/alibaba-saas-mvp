import { describe, expect, it } from "vitest";

import { MODULE } from "../src/runs/alibaba_backoffice_inventory";
import {
  buildAlibabaP1CompletedAuditReadyReport,
  buildAlibabaP1ExecutiveUpgradeSummary,
  buildAlibabaP1FewRecordsReport,
  classifyAlibabaP1ObservedListState,
  decideAlibabaP1OutcomeKind,
  type AlibabaP1ObservedListState,
} from "../src/runs/alibaba_p1_upgrade";

function buildObservedState(
  moduleName: string,
  moduleKey: "trade_management" | "message_center",
  pageKind: "seller_trade_list" | "seller_message_list",
  recordCount: number,
): AlibabaP1ObservedListState {
  return {
    moduleKey,
    moduleName,
    pageKind,
    targetUrl: moduleKey === "trade_management" ? "https://biz.alibaba.com/ta/list/scene/mainList.htm" : "https://message.alibaba.com/message/default.htm",
    finalUrl: moduleKey === "trade_management" ? "https://biz.alibaba.com/ta/list/scene/mainList.htm" : "https://message.alibaba.com/message/default.htm",
    pageTitle: moduleName,
    pageType: "list",
    recordCount,
    matchedRecordSelectors: ['.next-table-body tr'],
    emptyStateEvidence: [],
    visibleRecords: Array.from({ length: recordCount }, (_, index) => ({
      title: `${moduleName} record ${index + 1}`,
      subject: `subject ${index + 1}`,
      status: index % 2 === 0 ? "Open" : "Closed",
      time: `2026-03-2${index}`,
      owner: "James wu",
      amountOrStage: index % 2 === 0 ? "US $100" : "RFQ stage",
      actionSummary: "Readonly only",
    })),
  };
}

describe("alibaba p1 upgrade trigger", () => {
  it("keeps 0 visible rows in the empty path", () => {
    expect(decideAlibabaP1OutcomeKind(0)).toBe("empty");
  });

  it("routes 1~4 visible rows into the few_records path", () => {
    expect(decideAlibabaP1OutcomeKind(1)).toBe("few_records");
    expect(decideAlibabaP1OutcomeKind(4)).toBe("few_records");
  });

  it("routes >=5 visible rows into the completed_ready path", () => {
    expect(decideAlibabaP1OutcomeKind(5)).toBe("completed_ready");
    expect(decideAlibabaP1OutcomeKind(8)).toBe("completed_ready");
  });

  it("builds a few-records report for trade management", () => {
    const detection = classifyAlibabaP1ObservedListState(
      buildObservedState(MODULE.trade, "trade_management", "seller_trade_list", 3),
    );
    const report = buildAlibabaP1FewRecordsReport(detection, ["D:/3.21agent/reports/trade-few.png"]);

    expect(report.moduleName).toBe(MODULE.trade);
    expect(report.recordCount).toBe(3);
    expect(report.visibleRecords).toHaveLength(3);
    expect(report.cannotCompleteFullAuditReason).toContain("5");
    expect(report.completedAuditUpgradeCondition).toContain("5");
    expect(report.readonlyNotice).toBe("Read-only only; no write actions were executed.");
  });

  it("builds a few-records report for message center", () => {
    const detection = classifyAlibabaP1ObservedListState(
      buildObservedState(MODULE.message, "message_center", "seller_message_list", 2),
    );
    const report = buildAlibabaP1FewRecordsReport(detection, ["D:/3.21agent/reports/message-few.png"]);

    expect(report.moduleName).toBe(MODULE.message);
    expect(report.recordCount).toBe(2);
    expect(report.visibleRecords).toHaveLength(2);
    expect(report.businessJudgement).toContain("少量");
  });

  it("builds a completed-ready entry for trade management when enough records appear", () => {
    const detection = classifyAlibabaP1ObservedListState(
      buildObservedState(MODULE.trade, "trade_management", "seller_trade_list", 6),
    );
    const report = buildAlibabaP1CompletedAuditReadyReport(detection, ["D:/3.21agent/reports/trade-enough.png"]);

    expect(report.moduleName).toBe(MODULE.trade);
    expect(report.currentState).toBe("verified_reachable_with_enough_records");
    expect(report.nextState).toBe("completed_audit_ready");
    expect(report.recordCount).toBe(6);
    expect(report.reusableRunner).toContain("runner");
  });

  it("builds a completed-ready entry for message center when enough records appear", () => {
    const detection = classifyAlibabaP1ObservedListState(
      buildObservedState(MODULE.message, "message_center", "seller_message_list", 5),
    );
    const report = buildAlibabaP1CompletedAuditReadyReport(detection, ["D:/3.21agent/reports/message-enough.png"]);

    expect(report.moduleName).toBe(MODULE.message);
    expect(report.currentState).toBe("verified_reachable_with_enough_records");
    expect(report.nextState).toBe("completed_audit_ready");
    expect(report.recordCount).toBe(5);
  });

  it("keeps executive summaries in business language for few and enough records", () => {
    expect(buildAlibabaP1ExecutiveUpgradeSummary(MODULE.trade, 3)).toContain("少量");
    expect(buildAlibabaP1ExecutiveUpgradeSummary(MODULE.trade, 5)).toContain("完整");
    expect(buildAlibabaP1ExecutiveUpgradeSummary(MODULE.message, 2)).toContain("少量");
    expect(buildAlibabaP1ExecutiveUpgradeSummary(MODULE.message, 6)).toContain("完整");
  });
});
