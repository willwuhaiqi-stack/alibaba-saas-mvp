import { loadAppConfig } from "../src/config/load";
import { executeBackofficeOperationCapabilityV1 } from "../src/runs/backoffice_operation_capability";

async function main() {
  const config = loadAppConfig();
  const result = await executeBackofficeOperationCapabilityV1(config.app.reportsDir);

  console.log(
    JSON.stringify(
      {
        status: "completed",
        mode: "operation_capability",
        capabilityId: result.report.capability.capabilityId,
        capabilityCount: result.report.capabilities.length,
        capabilityIds: result.report.capabilities.map((item) => item.capabilityId),
        currentState: result.report.capability.currentState,
        monitoringState: result.report.capability.monitoringState,
        comparisonOutcome: result.report.capability.comparisonOutcome,
        executionEligibility: result.report.capability.executionEligibility,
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
