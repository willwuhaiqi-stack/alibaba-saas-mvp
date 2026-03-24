import path from "node:path";
import { promises as fs } from "node:fs";

import { launchBrowserSession } from "@browser-brain/browser-worker";
import type { BrainState, FinalReport } from "@browser-brain/shared";

import { loadAppConfig } from "../src/config/load";
import {
  MODULE,
  buildAlibabaEmptyStateReadonlyReport,
  buildAlibabaInventoryReport,
  renderAlibabaInventoryMarkdown,
  type AlibabaDiscoveredModule,
  type AlibabaEmptyStateArtifactInput,
} from "../src/runs/alibaba_backoffice_inventory";
import {
  DEFAULT_ALIBABA_PROFILE_ID,
  DEFAULT_ALIBABA_SELLER_HOME_URL,
  buildAlibabaLoginReadinessReport,
  writeAlibabaLoginReadinessReport,
} from "../src/runs/alibaba_real_readonly";

const MODULE_CANDIDATES = [
  MODULE.home,
  "\u5e97\u94fa\u7ba1\u7406",
  MODULE.productList,
  "\u5a92\u4f53\u4e2d\u5fc3",
  MODULE.dataDashboard,
  "\u8425\u9500\u4e2d\u5fc3",
  "\u6d3b\u52a8\u4e2d\u5fc3",
  MODULE.message,
  "\u5ba2\u6237\u7ba1\u7406",
  MODULE.trade,
  "\u51fa\u53e3\u670d\u52a1",
  "\u7269\u6d41\u670d\u52a1",
  "\u8d44\u91d1\u7ba1\u7406",
  "\u8ba4\u8bc1\u4e2d\u5fc3",
  "\u5546\u5bb6\u6210\u957f",
  "\u751f\u610f\u52a9\u624b",
  "\u670d\u52a1\u4e2d\u5fc3",
] as const;

interface LatestAuditArtifact {
  manifestPath: string;
  reportJsonPath: string;
  reportMarkdownPath: string;
  runId: string;
  state: BrainState;
}

interface EmptyBlockerArtifact {
  targetUrl: string;
  finalUrl: string;
  pageTitle: string;
  matchedSelectors?: string[];
  blockingLayer: string;
  snapshotPath?: string;
}

async function readJsonFile<T>(targetPath: string): Promise<T> {
  return JSON.parse(await fs.readFile(targetPath, "utf8")) as T;
}

async function findLatestFile(reportsDir: string, pattern: RegExp): Promise<string | null> {
  const entries = await fs.readdir(reportsDir);
  const candidates = await Promise.all(
    entries
      .filter((name) => pattern.test(name))
      .map(async (name) => {
        const filePath = path.join(reportsDir, name);
        const stat = await fs.stat(filePath);
        return { filePath, mtimeMs: stat.mtimeMs };
      }),
  );

  return candidates.sort((left, right) => right.mtimeMs - left.mtimeMs)[0]?.filePath ?? null;
}

async function findLatestAuditArtifact(reportsDir: string): Promise<LatestAuditArtifact> {
  const manifestPath = await findLatestFile(reportsDir, /^alibaba-backoffice-audit-run-\d+\.json$/i);
  if (!manifestPath) {
    throw new Error("No alibaba-backoffice-audit-run manifest was found in reports.");
  }

  const manifest = await readJsonFile<{
    runId: string;
    reportPaths: { jsonPath: string; markdownPath: string };
  }>(manifestPath);

  const state = await readJsonFile<BrainState>(manifest.reportPaths.jsonPath);
  return {
    manifestPath,
    reportJsonPath: manifest.reportPaths.jsonPath,
    reportMarkdownPath: manifest.reportPaths.markdownPath,
    runId: manifest.runId,
    state,
  };
}

async function discoverAlibabaModules(
  config: ReturnType<typeof loadAppConfig>,
  profileId: string,
): Promise<AlibabaDiscoveredModule[]> {
  const session = await launchBrowserSession({
    executablePath: config.browser.executablePath,
    channel: config.browser.channel,
    headless: true,
    slowMoMs: config.browser.slowMoMs,
    timeoutMs: config.browser.timeoutMs,
    profilesDir: config.browser.profilesDir,
    defaultProfileId: config.browser.defaultProfileId,
    defaultAccountId: config.browser.defaultAccountId,
    persistProfile: true,
    reuseCookies: true,
    storageStatePath: config.browser.storageStatePath,
    sessionConfig: {
      profileId,
      persistProfile: true,
      reuseCookies: true,
    },
  });

  try {
    await session.page.goto(DEFAULT_ALIBABA_SELLER_HOME_URL, { waitUntil: "domcontentloaded" });
    await session.page.waitForTimeout(2500);
    const discovered = await session.page.evaluate((moduleCandidates: string[]) => {
      const allowed = new Set(moduleCandidates);
      return Array.from(document.querySelectorAll("a,button,[role='button'],[role='link']"))
        .map((element) => ({
          text: (element.textContent || "").trim().replace(/\s+/g, " "),
          href: element instanceof HTMLAnchorElement ? element.href : null,
        }))
        .filter((entry) => entry.text.length > 0 && allowed.has(entry.text))
        .reduce<Array<{ moduleName: string; route: string | null }>>((accumulator, entry) => {
          if (!accumulator.some((item) => item.moduleName === entry.text)) {
            accumulator.push({ moduleName: entry.text, route: entry.href });
          }
          return accumulator;
        }, []);
    }, [...MODULE_CANDIDATES]);

    return discovered.map((entry) => ({
      moduleName: entry.moduleName,
      route: entry.route,
      evidencePaths: [],
    }));
  } finally {
    await session.close().catch(() => undefined);
  }
}

async function maybeReadText(targetPath: string | undefined): Promise<string | undefined> {
  if (!targetPath) {
    return undefined;
  }

  try {
    return await fs.readFile(targetPath, "utf8");
  } catch {
    return undefined;
  }
}

async function collectEmptyStateReports(reportsDir: string) {
  const configs: Array<{ moduleName: string; pattern: RegExp }> = [
    { moduleName: MODULE.trade, pattern: /^alibaba-trade-management-blocker-\d+\.json$/i },
    { moduleName: MODULE.message, pattern: /^alibaba-message-center-blocker-\d+\.json$/i },
  ];

  const reports = [];

  for (const config of configs) {
    const blockerPath = await findLatestFile(reportsDir, config.pattern);
    if (!blockerPath) {
      continue;
    }

    const blocker = await readJsonFile<EmptyBlockerArtifact>(blockerPath);
    const snapshotText = await maybeReadText(blocker.snapshotPath);
    const input: AlibabaEmptyStateArtifactInput = {
      moduleName: config.moduleName,
      targetUrl: blocker.targetUrl,
      finalUrl: blocker.finalUrl,
      pageTitle: blocker.pageTitle,
      pageType: "list",
      matchedSelectors: blocker.matchedSelectors ?? [],
      blockingLayer: blocker.blockingLayer,
      snapshotText,
      evidencePaths: [blockerPath, ...(blocker.snapshotPath ? [blocker.snapshotPath] : [])],
    };
    reports.push(buildAlibabaEmptyStateReadonlyReport(input));
  }

  return reports;
}

async function main() {
  const config = loadAppConfig();
  const profileId = process.env.ALIBABA_PROFILE_ID?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const readiness = await buildAlibabaLoginReadinessReport(config, { profileId });

  if (readiness.readiness !== "ready") {
    const readinessPath = await writeAlibabaLoginReadinessReport(config.app.reportsDir, readiness);
    console.log(JSON.stringify({ status: "blocked", readinessPath, readiness }, null, 2));
    process.exitCode = 2;
    return;
  }

  const latestAudit = await findLatestAuditArtifact(config.app.reportsDir);
  const discoveredModules = await discoverAlibabaModules(config, profileId);
  const emptyStateReports = await collectEmptyStateReports(config.app.reportsDir);
  const generatedAt = new Date().toISOString();
  const timestamp = Date.now();

  const discoveryPath = path.join(config.app.reportsDir, `alibaba-backoffice-module-discovery-${timestamp}.json`);
  await fs.writeFile(
    discoveryPath,
    JSON.stringify(
      {
        generatedAt,
        profileId,
        sellerHomeUrl: DEFAULT_ALIBABA_SELLER_HOME_URL,
        discoveredModules,
      },
      null,
      2,
    ),
    "utf8",
  );

  const evidencePaths = [
    latestAudit.reportJsonPath,
    latestAudit.reportMarkdownPath,
    latestAudit.manifestPath,
    discoveryPath,
  ];

  const finalReport: FinalReport =
    latestAudit.state.finalReport ??
    ({
      status: latestAudit.state.status,
      summary: latestAudit.state.lastActionResult?.summary ?? "",
      completedSteps: [],
      verificationSummary: latestAudit.state.verificationResult?.reason ?? "",
      fallbackSummary: "",
      artifactPaths: latestAudit.state.artifacts.map((artifact) => artifact.path),
      pageSections: [],
      deliverableItems: undefined,
    } satisfies FinalReport);

  const report = buildAlibabaInventoryReport(
    generatedAt,
    latestAudit.runId,
    discoveredModules.map((entry) => ({ ...entry, evidencePaths: [discoveryPath] })),
    finalReport,
    evidencePaths,
    emptyStateReports,
  );

  const jsonPath = path.join(config.app.reportsDir, `alibaba-backoffice-inventory-v1-${timestamp}.json`);
  const markdownPath = path.join(config.app.reportsDir, `alibaba-backoffice-inventory-v1-${timestamp}.md`);
  const manifestPath = path.join(config.app.reportsDir, `alibaba-backoffice-inventory-v1-manifest-${timestamp}.json`);

  await fs.writeFile(jsonPath, JSON.stringify(report, null, 2), "utf8");
  await fs.writeFile(markdownPath, renderAlibabaInventoryMarkdown(report), "utf8");
  await fs.writeFile(
    manifestPath,
    JSON.stringify(
      {
        generatedAt,
        profileId,
        sourceRunId: latestAudit.runId,
        sourceReportJsonPath: latestAudit.reportJsonPath,
        sourceReportMarkdownPath: latestAudit.reportMarkdownPath,
        sourceManifestPath: latestAudit.manifestPath,
        discoveryPath,
        emptyStateCount: emptyStateReports.length,
        inventoryJsonPath: jsonPath,
        inventoryMarkdownPath: markdownPath,
      },
      null,
      2,
    ),
    "utf8",
  );

  console.log(
    JSON.stringify(
      {
        status: "completed",
        sourceRunId: latestAudit.runId,
        inventoryJsonPath: jsonPath,
        inventoryMarkdownPath: markdownPath,
        manifestPath,
        discoveryPath,
        emptyStateCount: emptyStateReports.length,
        fewRecordsTemplateCount: report.fewRecordsTemplates.length,
        completedUpgradeEntryCount: report.completedAuditUpgradeEntries.length,
        discoveredModuleCount: discoveredModules.length,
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
