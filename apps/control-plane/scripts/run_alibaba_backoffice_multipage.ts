import path from "node:path";
import { promises as fs } from "node:fs";

import type { BrainState } from "@browser-brain/shared";

import { runTask } from "../src/api/run_task";
import { loadAppConfig } from "../src/config/load";
import {
  aggregateAlibabaBackofficeAuditStates,
  buildAlibabaBackofficeMultipageReadonlyTask,
  buildAlibabaLoginReadinessReport,
  buildAlibabaReadonlyTaskForPageTarget,
  writeAlibabaLoginReadinessReport,
  DEFAULT_ALIBABA_PROFILE_ID,
} from "../src/runs/alibaba_real_readonly";
import { writeRunReport } from "../src/reports/write_report";

async function main() {
  const config = loadAppConfig();
  const profileId = process.env.ALIBABA_PROFILE_ID?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = process.env.ALIBABA_ACCOUNT_ID?.trim() || undefined;

  const readiness = await buildAlibabaLoginReadinessReport(config, { profileId, accountId });
  if (readiness.readiness !== "ready") {
    const readinessPath = await writeAlibabaLoginReadinessReport(config.app.reportsDir, readiness);
    console.log(
      JSON.stringify(
        {
          status: "blocked",
          profileId,
          readinessPath,
          readiness,
        },
        null,
        2,
      ),
    );
    process.exitCode = 2;
    return;
  }

  const taskSpec = buildAlibabaBackofficeMultipageReadonlyTask({ profileId, accountId });
  const pageTargets =
    ((taskSpec.input?.pageAuditTargets as Array<{
      pageKind?: "seller_home_dashboard" | "backend_product_list" | "seller_data_dashboard";
      pageLabel?: string;
      url?: string;
    }>) ?? [])
      .filter(
        (target): target is { pageKind: "seller_home_dashboard" | "backend_product_list" | "seller_data_dashboard"; pageLabel: string; url: string } =>
          Boolean(target?.pageKind) && typeof target.pageLabel === "string" && typeof target.url === "string",
      );

  const pageStates: BrainState[] = [];
  for (const target of pageTargets) {
    const pageTaskSpec = buildAlibabaReadonlyTaskForPageTarget(target, { profileId, accountId, targetUrl: target.url });
    const pageState = await runTask(config, pageTaskSpec);
    pageStates.push(pageState);
  }

  const aggregateRunId = `${taskSpec.taskId}-${Date.now()}`;
  const state = aggregateAlibabaBackofficeAuditStates(taskSpec, pageStates, aggregateRunId);
  const reportPaths = await writeRunReport(config.app.reportsDir, state);

  const manifest = {
    generatedAt: new Date().toISOString(),
    profileId,
    runId: state.runId,
    status: state.finalReport?.status ?? state.status,
    summary: state.finalReport?.summary ?? null,
    reportPaths,
    finalUrl: state.currentUrl,
    pageResults: pageStates.map((pageState) => ({
      taskId: pageState.taskId,
      runId: pageState.runId,
      status: pageState.finalReport?.status ?? pageState.status,
      summary: pageState.finalReport?.summary ?? pageState.lastActionResult?.summary ?? null,
      finalUrl: pageState.currentUrl,
    })),
  };
  const manifestPath = path.join(config.app.reportsDir, `alibaba-backoffice-audit-run-${Date.now()}.json`);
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
