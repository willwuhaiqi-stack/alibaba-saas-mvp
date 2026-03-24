import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { writeReadonlyInvocationDeliveryBaselineLatest } from "../src/runs/readonly_invocation_delivery";

function writeDemoRun(
  reportsDir: string,
  runId: string,
  capabilityId: string,
  resultSummary: string,
  verificationSummary: string,
) {
  const jsonPath = path.join(reportsDir, `${runId}.json`);
  const markdownPath = path.join(reportsDir, `${runId}.md`);

  writeFileSync(
    jsonPath,
    JSON.stringify(
      {
        runId,
        finalReport: {
          status: "completed",
          summary: "Completed 1 capability invocation step.",
          verificationSummary,
          capabilityInvocations: [
            {
              capabilityId,
              verifierDecision: "finalize",
              resultSummary,
            },
          ],
        },
      },
      null,
      2,
    ),
    "utf8",
  );
  writeFileSync(markdownPath, `# ${runId}\n\n## Capability Invocation\n- capabilityId: ${capabilityId}\n`, "utf8");
}

describe("readonly invocation delivery baseline", () => {
  it("writes a delivery-facing baseline report from the 3 supported readonly invocation demos", async () => {
    const reportsDir = mkdtempSync(path.join(os.tmpdir(), "readonly-invocation-delivery-"));

    try {
      writeDemoRun(
        reportsDir,
        "brain-capability-invocation-demo-1774358000001",
        "alibaba.data_insights.dashboard_readonly_monitor",
        "currentState=verified_readonly | monitoringState=monitoring_active | comparisonOutcome=no_key_change | executionEligibility=readonly_only | businessMeaning=只读监控已完成，当前状态稳定",
        "Capability alibaba.data_insights.dashboard_readonly_monitor returned a stable readonly dashboard monitoring result.",
      );
      writeDemoRun(
        reportsDir,
        "brain-capability-invocation-trade-demo-1774358000002",
        "alibaba.trade_management.list_state_monitor",
        "currentState=list_state_verified | monitoringState=monitoring_active | comparisonOutcome=no_key_change | executionEligibility=readonly_only | surfaceState=empty | reachabilityState=reachable_but_empty | recordCount=0 | businessMeaning=页面可达但当前无数据，不是技术失败",
        "Capability alibaba.trade_management.list_state_monitor confirmed that the trade-management list is reachable but currently empty. This is a successful readonly business-state observation, not a technical failure.",
      );
      writeDemoRun(
        reportsDir,
        "brain-capability-invocation-inquiry-demo-1774358000003",
        "alibaba.inquiry_communication.list_state_monitor",
        "currentState=list_state_verified | monitoringState=monitoring_active | comparisonOutcome=no_key_change | executionEligibility=readonly_only | surfaceState=empty | reachabilityState=reachable_but_empty | recordCount=0 | businessMeaning=页面可达但当前无数据，不是技术失败",
        "Capability alibaba.inquiry_communication.list_state_monitor confirmed that the Alibaba Inquiry Communication list is reachable but currently empty. This is a successful readonly business-state observation, not a technical failure.",
      );

      const result = await writeReadonlyInvocationDeliveryBaselineLatest(reportsDir);
      const markdown = readFileSync(result.reportPath, "utf8");
      const json = JSON.parse(readFileSync(result.jsonPath, "utf8")) as { supportedCapabilities: Array<{ capabilityId: string }> };

      expect(result.report.versionName).toBe("readonly-invocation-v1");
      expect(result.report.supportedCapabilities).toHaveLength(3);
      expect(result.report.supportedCapabilities.map((item) => item.capabilityId)).toEqual([
        "alibaba.data_insights.dashboard_readonly_monitor",
        "alibaba.trade_management.list_state_monitor",
        "alibaba.inquiry_communication.list_state_monitor",
      ]);
      expect(result.report.acceptanceBaseline.demoCommands).toEqual([
        "npm.cmd run brain:capability-invocation:demo",
        "npm.cmd run brain:capability-invocation:trade-demo",
        "npm.cmd run brain:capability-invocation:inquiry-demo",
      ]);
      expect(markdown).toContain("## Delivery Scope Freeze");
      expect(markdown).toContain("## Supported Readonly Invocation Capabilities");
      expect(markdown).toContain("alibaba.trade_management.list_state_monitor");
      expect(markdown).toContain("页面可达但当前无数据，不是技术失败");
      expect(markdown).toContain("Run Query");
      expect(json.supportedCapabilities.map((item) => item.capabilityId)).toContain(
        "alibaba.inquiry_communication.list_state_monitor",
      );
    } finally {
      rmSync(reportsDir, { recursive: true, force: true });
    }
  });
});
