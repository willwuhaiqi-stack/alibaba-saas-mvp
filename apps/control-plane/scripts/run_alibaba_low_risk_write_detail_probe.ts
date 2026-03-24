import { loadAppConfig } from "../src/config/load";
import { executeAlibabaLowRiskWriteDetailProbe } from "../src/runs/alibaba_low_risk_write_sample";
import { DEFAULT_ALIBABA_PROFILE_ID } from "../src/runs/alibaba_real_readonly";

async function main() {
  const config = loadAppConfig();
  const profileId = process.env.ALIBABA_PROFILE_ID?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = process.env.ALIBABA_ACCOUNT_ID?.trim() || undefined;
  const targetUrl = process.env.ALIBABA_WRITE_TARGET_URL?.trim() || undefined;

  const result = await executeAlibabaLowRiskWriteDetailProbe(config, {
    profileId,
    accountId,
    targetUrl,
  });

  console.log(
    JSON.stringify(
      {
        status: "completed",
        mode: "detail_probe",
        profileId,
        blockerType: result.report.blockerType,
        sameItemNavigation: result.report.sameItemNavigation.sameItemNavigation,
        detailActionExists: result.report.detailActionConclusion.exists,
        detailActionKind: result.report.detailActionConclusion.kind,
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
