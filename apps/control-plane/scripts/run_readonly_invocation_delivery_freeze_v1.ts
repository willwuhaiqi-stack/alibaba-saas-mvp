import { loadAppConfig } from "../src/config/load";
import { writeReadonlyInvocationDeliveryBaselineLatest } from "../src/runs/readonly_invocation_delivery";

async function main() {
  const config = loadAppConfig();
  const result = await writeReadonlyInvocationDeliveryBaselineLatest(config.app.reportsDir);

  console.log(
    JSON.stringify(
      {
        status: "completed",
        action: "brain:readonly-invocation:delivery:v1",
        versionName: result.report.versionName,
        capabilityIds: result.report.supportedCapabilities.map((item) => item.capabilityId),
        manifestPath: result.manifestPath,
        reportPath: result.reportPath,
        jsonPath: result.jsonPath,
        metaPath: result.metaPath,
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
