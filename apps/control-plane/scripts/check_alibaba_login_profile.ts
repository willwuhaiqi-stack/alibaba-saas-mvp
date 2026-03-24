import { loadAppConfig } from "../src/config/load";
import {
  buildAlibabaLoginReadinessReport,
  DEFAULT_ALIBABA_PRODUCT_LIST_URL,
  DEFAULT_ALIBABA_PROFILE_ID,
  writeAlibabaLoginReadinessReport,
} from "../src/runs/alibaba_real_readonly";

async function main() {
  const config = loadAppConfig();
  const profileId = process.env.ALIBABA_PROFILE_ID?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = process.env.ALIBABA_ACCOUNT_ID?.trim() || undefined;
  const targetUrl = process.env.ALIBABA_PRODUCT_LIST_URL?.trim() || DEFAULT_ALIBABA_PRODUCT_LIST_URL;

  const report = await buildAlibabaLoginReadinessReport(config, {
    profileId,
    accountId,
    targetUrl,
  });
  const reportPath = await writeAlibabaLoginReadinessReport(config.app.reportsDir, report);

  console.log(
    JSON.stringify(
      {
        status: report.readiness === "ready" ? "ready" : "blocked",
        profileId,
        targetUrl,
        reportPath,
        report,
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
