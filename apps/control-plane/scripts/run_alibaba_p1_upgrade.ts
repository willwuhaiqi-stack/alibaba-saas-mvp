import { loadAppConfig } from "../src/config/load";
import {
  findLatestAlibabaBackofficeExecutiveInputs,
  writeAlibabaBackofficeExecutiveReportLatest,
} from "../src/runs/alibaba_backoffice_report";
import { DEFAULT_ALIBABA_PROFILE_ID } from "../src/runs/alibaba_real_readonly";
import { executeAlibabaP1UpgradeCheck } from "../src/runs/alibaba_p1_upgrade";

async function main() {
  const config = loadAppConfig();
  const profileId = process.env.ALIBABA_PROFILE_ID?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = process.env.ALIBABA_ACCOUNT_ID?.trim() || undefined;

  const { manifest, manifestPath } = await executeAlibabaP1UpgradeCheck(config, {
    profileId,
    accountId,
  });
  const reportInputs = await findLatestAlibabaBackofficeExecutiveInputs(config.app.reportsDir);
  const { reportPath, metaPath } = await writeAlibabaBackofficeExecutiveReportLatest({
    reportsDir: config.app.reportsDir,
    multipageReportPath: reportInputs.multipageReportPath,
    inventoryReportPath: reportInputs.inventoryReportPath,
    p1UpgradeManifestPath: manifestPath,
    sourceKind: "real",
  });

  console.log(
    JSON.stringify(
      {
        status: "completed",
        profileId,
        summary: manifest.summary,
        manifestPath,
        reportPath,
        reportMetaPath: metaPath,
        results: manifest.results.map((result) => ({
          moduleName: result.moduleName,
          outcomeKind: result.outcomeKind,
          recordCount: result.recordCount,
          verificationStatus: result.verificationStatus,
          dataState: result.dataState,
          runId: result.runId ?? null,
          manifestPath: result.manifestPath ?? null,
          reportJsonPath: result.reportJsonPath ?? null,
          reportMarkdownPath: result.reportMarkdownPath ?? null,
        })),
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
