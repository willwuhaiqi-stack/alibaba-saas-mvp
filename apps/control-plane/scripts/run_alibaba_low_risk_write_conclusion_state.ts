import { loadAppConfig } from "../src/config/load";
import { executeAlibabaLowRiskWriteConclusionState } from "../src/runs/alibaba_low_risk_write_sample";

async function main() {
  const config = loadAppConfig();
  const result = await executeAlibabaLowRiskWriteConclusionState(config);

  console.log(
    JSON.stringify(
      {
        status: "completed",
        mode: "conclusion_state",
        monitoringState: result.report.monitoringState,
        comparisonOutcome: result.report.comparisonOutcome,
        comparisonSummary: result.report.comparisonSummary,
        currentState: result.report.conclusionStateContract.currentState,
        blockerType: result.report.conclusionStateContract.blockerType,
        diffLevel: result.report.latestDiff.changeLevel,
        reopenThresholdMet: result.report.latestDiff.reopenThresholdMet,
        manifestPath: result.manifestPath,
        reportJsonPath: result.reportJsonPath,
        reportMarkdownPath: result.reportMarkdownPath,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
