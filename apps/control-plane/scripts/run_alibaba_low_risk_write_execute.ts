import { loadAppConfig } from "../src/config/load";
import { executeAlibabaLowRiskWriteAction } from "../src/runs/alibaba_low_risk_write_sample";
import { DEFAULT_ALIBABA_PROFILE_ID } from "../src/runs/alibaba_real_readonly";

function parseConfirmedFlag(value: string | undefined): boolean {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "yes" || normalized === "y";
}

async function main() {
  const config = loadAppConfig();
  const dryRunManifestPath = process.env.ALIBABA_WRITE_DRY_RUN_MANIFEST?.trim();
  if (!dryRunManifestPath) {
    throw new Error("ALIBABA_WRITE_DRY_RUN_MANIFEST is required.");
  }

  const profileId = process.env.ALIBABA_PROFILE_ID?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = process.env.ALIBABA_ACCOUNT_ID?.trim() || undefined;
  const confirmed = parseConfirmedFlag(process.env.ALIBABA_WRITE_CONFIRMED);
  const confirmationCode = process.env.ALIBABA_WRITE_CONFIRMATION_CODE?.trim() || undefined;

  const result = await executeAlibabaLowRiskWriteAction(config, {
    dryRunManifestPath,
    profileId,
    accountId,
    confirmed,
    confirmationCode,
  });

  console.log(
    JSON.stringify(
      {
        status: "completed",
        mode: "execution",
        profileId,
        outcome: result.report.status,
        confirmed,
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
