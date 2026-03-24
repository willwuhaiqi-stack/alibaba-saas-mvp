import path from "node:path";
import { promises as fs } from "node:fs";

import { runTask } from "../src/api/run_task";
import { loadAppConfig } from "../src/config/load";
import {
  buildAlibabaRealReadonlyTask,
  DEFAULT_ALIBABA_PRODUCT_LIST_URL,
  DEFAULT_ALIBABA_PROFILE_ID,
  probeAlibabaRealProductListPage,
  writeAlibabaBlockerEvidence,
} from "../src/runs/alibaba_real_readonly";
import { writeRunReport } from "../src/reports/write_report";

async function main() {
  const config = loadAppConfig();
  const profileId = process.env.ALIBABA_PROFILE_ID?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = process.env.ALIBABA_ACCOUNT_ID?.trim() || undefined;
  const targetUrl = process.env.ALIBABA_PRODUCT_LIST_URL?.trim() || DEFAULT_ALIBABA_PRODUCT_LIST_URL;

  const probe = await probeAlibabaRealProductListPage(config, {
    profileId,
    accountId,
    targetUrl,
  });

  if (probe.blockingLayer) {
    const blockerPath = await writeAlibabaBlockerEvidence(config.app.reportsDir, probe);
    console.log(
      JSON.stringify(
        {
          status: "blocked",
          profileId,
          targetUrl,
          blockerPath,
          blocker: probe,
        },
        null,
        2,
      ),
    );
    process.exitCode = 2;
    return;
  }

  const taskSpec = buildAlibabaRealReadonlyTask({ profileId, accountId, targetUrl });
  const state = await runTask(config, taskSpec);
  const reportPaths = await writeRunReport(config.app.reportsDir, state);

  const manifest = {
    generatedAt: new Date().toISOString(),
    profileId,
    targetUrl,
    runId: state.runId,
    status: state.finalReport?.status ?? state.status,
    summary: state.finalReport?.summary ?? null,
    reportPaths,
    finalUrl: state.currentUrl,
  };
  const manifestPath = path.join(config.app.reportsDir, `alibaba-real-readonly-run-${Date.now()}.json`);
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), "utf8");

  console.log(
    JSON.stringify(
      {
        ...manifest,
        manifestPath,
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
