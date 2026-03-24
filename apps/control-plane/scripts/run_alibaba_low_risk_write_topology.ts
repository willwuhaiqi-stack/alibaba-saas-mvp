import { loadAppConfig } from "../src/config/load";
import { executeAlibabaLowRiskWriteTopology } from "../src/runs/alibaba_low_risk_write_sample";
import { DEFAULT_ALIBABA_PROFILE_ID } from "../src/runs/alibaba_real_readonly";

async function main() {
  const config = loadAppConfig();
  const profileId = process.env.ALIBABA_PROFILE_ID?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = process.env.ALIBABA_ACCOUNT_ID?.trim() || undefined;
  const targetUrl = process.env.ALIBABA_WRITE_TARGET_URL?.trim() || undefined;

  const result = await executeAlibabaLowRiskWriteTopology(config, {
    profileId,
    accountId,
    targetUrl,
  });

  console.log(
    JSON.stringify(
      {
        status: "completed",
        mode: "topology",
        profileId,
        blockerType: result.report.blockerType,
        singleItemActionExists: result.report.singleItemActionExistence.exists,
        discoveredSurface: result.report.singleItemActionExistence.discoveredSurface,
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
