import path from "node:path";
import { promises as fs } from "node:fs";

import { loadAppConfig } from "../src/config/load";
import {
  DEFAULT_ALIBABA_ATTACH_ENDPOINT,
  DEFAULT_ALIBABA_PRODUCT_LIST_URL,
  DEFAULT_ALIBABA_PROFILE_ID,
  syncAlibabaAttachSessionToSellerProfile,
  writeAlibabaAttachLoginSyncReport,
} from "../src/runs/alibaba_real_readonly";

async function main() {
  const config = loadAppConfig();
  const profileId = process.env.ALIBABA_PROFILE_ID?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = process.env.ALIBABA_ACCOUNT_ID?.trim() || undefined;
  const cdpEndpointUrl = process.env.ALIBABA_ATTACH_ENDPOINT?.trim() || DEFAULT_ALIBABA_ATTACH_ENDPOINT;
  const targetUrl = process.env.ALIBABA_PRODUCT_LIST_URL?.trim() || DEFAULT_ALIBABA_PRODUCT_LIST_URL;

  try {
    const report = await syncAlibabaAttachSessionToSellerProfile(config, {
      profileId,
      accountId,
      cdpEndpointUrl,
      targetUrl,
    });
    const reportPath = await writeAlibabaAttachLoginSyncReport(config.app.reportsDir, report);

    console.log(
      JSON.stringify(
        {
          status: report.readiness === "ready" ? "saved" : "blocked",
          profileId,
          cdpEndpointUrl,
          targetUrl,
          reportPath,
          report,
        },
        null,
        2,
      ),
    );

    if (report.readiness !== "ready") {
      process.exitCode = 2;
    }
  } catch (error) {
    await fs.mkdir(config.app.reportsDir, { recursive: true });
    const reportPath = path.join(config.app.reportsDir, `alibaba-attach-login-sync-${Date.now()}.json`);
    const blockedReport = {
      timestamp: new Date().toISOString(),
      status: "blocked",
      profileId,
      accountId,
      cdpEndpointUrl,
      targetUrl,
      error: error instanceof Error ? error.message : String(error),
    };
    await fs.writeFile(reportPath, JSON.stringify(blockedReport, null, 2), "utf8");
    console.log(
      JSON.stringify(
        {
          status: "blocked",
          profileId,
          cdpEndpointUrl,
          targetUrl,
          reportPath,
          report: blockedReport,
        },
        null,
        2,
      ),
    );
    process.exitCode = 2;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
