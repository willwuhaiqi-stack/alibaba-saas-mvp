import { loadAppConfig } from "../src/config/load";
import { writeBackofficePlatformCapabilityReportLatest } from "../src/runs/backoffice_platform";

async function main() {
  const config = loadAppConfig();
  const result = await writeBackofficePlatformCapabilityReportLatest(config.app.reportsDir);

  console.log(
    JSON.stringify(
      {
        status: "completed",
        reportPath: result.reportPath,
        jsonPath: result.jsonPath,
        metaPath: result.metaPath,
        manifestPath: result.manifestPath,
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
