import path from "node:path";
import { promises as fs } from "node:fs";

import type { AlibabaInventoryReport } from "./alibaba_backoffice_inventory";
import type { AlibabaP1UpgradeRunManifest } from "./alibaba_p1_upgrade";

export type BackofficePageType = "dashboard" | "list" | "detail" | "form" | "unknown";
export type BackofficePageStatus =
  | "reachable_with_data"
  | "reachable_but_empty"
  | "blocked_auth"
  | "blocked_permission"
  | "blocked_unknown";
export type BackofficeAuditStage = "empty" | "few_records" | "enough_records" | "completed_audit_ready";

export interface BackofficeAuditStageDecision {
  stage: BackofficeAuditStage;
  nextStage: BackofficeAuditStage | null;
  pageStatus: BackofficePageStatus;
}

export interface BackofficeReadonlyAuditReportSkeleton {
  pageBasics: string[];
  pageStatus: string;
  dataStatus: string;
  recordSummary: string[];
  currentLimits: string[];
  upgradeConditions: string[];
  readonlyNotice: string;
  operatingSuggestion: string;
  automationPotential: string;
}

export interface BackofficeCapabilityItem {
  capabilityName: string;
  currentMeaning: string;
  validatedOnAlibaba: string;
  reuseValue: string;
}

export interface BackofficeAdapterBoundaryItem {
  layer: "platform_public" | "alibaba_adapter";
  itemName: string;
  scope: string;
}

export interface BackofficeUpgradeExecutorSpec {
  targetPlatform: string;
  moduleKey: string;
  pageType: string;
  stateDecision: string;
  upgradePath: string;
  reportUpdate: string;
  evidenceOutput: string;
  currentAlibabaCommand: string;
}

export interface BackofficePlatformCapabilityReport {
  generatedAt: string;
  sampleAdapter: string;
  pageTypes: BackofficePageType[];
  pageStatuses: BackofficePageStatus[];
  auditStateMachine: {
    states: BackofficeAuditStage[];
    rules: string[];
  };
  readonlyAuditReportSkeleton: BackofficeReadonlyAuditReportSkeleton;
  platformCapabilities: BackofficeCapabilityItem[];
  adapterBoundaries: BackofficeAdapterBoundaryItem[];
  upgradeExecutorSpec: BackofficeUpgradeExecutorSpec;
  newPlatformChecklist: string[];
  validatedSampleModules: string[];
  latestP1ObservedStates: string[];
}

export function classifyBackofficeAuditStage(recordCount: number): BackofficeAuditStageDecision {
  if (recordCount <= 0) {
    return {
      stage: "empty",
      nextStage: null,
      pageStatus: "reachable_but_empty",
    };
  }

  if (recordCount < 5) {
    return {
      stage: "few_records",
      nextStage: null,
      pageStatus: "reachable_with_data",
    };
  }

  return {
    stage: "enough_records",
    nextStage: "completed_audit_ready",
    pageStatus: "reachable_with_data",
  };
}

export function buildBackofficeReadonlyAuditReportSkeleton(): BackofficeReadonlyAuditReportSkeleton {
  return {
    pageBasics: ["module name", "targetUrl", "finalUrl", "pageTitle", "pageType"],
    pageStatus: "Whether the page is reachable with data, reachable but empty, or blocked.",
    dataStatus: "Current audit stage: empty / few_records / enough_records / completed_audit_ready.",
    recordSummary: [
      "primary title or subject",
      "object name",
      "status",
      "time",
      "owner",
      "amount, quantity, or stage",
      "action column summary",
    ],
    currentLimits: [
      "Why the page cannot yet enter full audit.",
      "Whether the current state is empty, few records, or blocked.",
    ],
    upgradeConditions: [
      "0 records => stay on empty-state report.",
      "1~4 records => upgrade to few-records report.",
      ">=5 records => upgrade to completed audit ready.",
    ],
    readonlyNotice: "Read-only only; no write actions were executed.",
    operatingSuggestion: "Operational suggestion focused on efficiency, information clarity, and manual workload reduction.",
    automationPotential: "Whether the module is suitable for future automation after readonly auditing is stable.",
  };
}

function buildPlatformCapabilities(validatedModules: string[]): BackofficeCapabilityItem[] {
  const validatedText = validatedModules.length > 0 ? validatedModules.join(", ") : "Alibaba validated modules";
  return [
    {
      capabilityName: "Generic backoffice page classification",
      currentMeaning: "Standard page types are normalized as dashboard, list, detail, form, and unknown.",
      validatedOnAlibaba: validatedText,
      reuseValue: "Future platforms can reuse the same page-type layer without redefining page categories.",
    },
    {
      capabilityName: "Generic page reachability status",
      currentMeaning: "Standard page status is normalized as reachable_with_data, reachable_but_empty, blocked_auth, blocked_permission, and blocked_unknown.",
      validatedOnAlibaba: "Validated on data pages and empty-list pages in Alibaba seller backend.",
      reuseValue: "New platforms only need adapter rules for detection, not a new status system.",
    },
    {
      capabilityName: "Generic data-density state machine",
      currentMeaning: "List pages follow the same empty / few_records / enough_records / completed_audit_ready progression.",
      validatedOnAlibaba: "Validated on trade management and message center upgrade flow.",
      reuseValue: "Any ecommerce backoffice list page can reuse the same promotion logic.",
    },
    {
      capabilityName: "Generic readonly audit report skeleton",
      currentMeaning: "Reports share the same structure across empty, few-records, and completed-ready stages.",
      validatedOnAlibaba: "Validated on empty-state, few-records rehearsal, and boss report upgrade rules.",
      reuseValue: "New platforms adapt module content but keep the same report frame.",
    },
    {
      capabilityName: "Generic upgrade executor contract",
      currentMeaning: "A single executor checks platform, module, page state, and upgrade path, then updates reports and evidence.",
      validatedOnAlibaba: "Validated through the Alibaba P1 upgrade entry.",
      reuseValue: "New platforms can plug into one executor contract instead of inventing separate flows.",
    },
  ];
}

function buildAdapterBoundaries(): BackofficeAdapterBoundaryItem[] {
  return [
    {
      layer: "platform_public",
      itemName: "Page type classification",
      scope: "dashboard, list, detail, form, unknown",
    },
    {
      layer: "platform_public",
      itemName: "Page status classification",
      scope: "reachable_with_data, reachable_but_empty, blocked_auth, blocked_permission, blocked_unknown",
    },
    {
      layer: "platform_public",
      itemName: "Data-density state machine",
      scope: "empty, few_records, enough_records, completed_audit_ready",
    },
    {
      layer: "platform_public",
      itemName: "Readonly audit report skeleton",
      scope: "Page basics, state, record summary, limits, upgrade conditions, readonly notice, operations suggestion, automation potential",
    },
    {
      layer: "platform_public",
      itemName: "Upgrade executor contract",
      scope: "Target platform, module key, page type, state decision, upgrade path, report update, evidence output",
    },
    {
      layer: "alibaba_adapter",
      itemName: "Alibaba selectors",
      scope: "Alibaba-specific DOM selectors for product list, trade management, and message center pages",
    },
    {
      layer: "alibaba_adapter",
      itemName: "Alibaba routes and module names",
      scope: "Alibaba seller backend routes, module labels, and page entry URLs",
    },
    {
      layer: "alibaba_adapter",
      itemName: "Alibaba empty-state copy",
      scope: "Texts such as no orders, 0 result(s), and no data shown",
    },
    {
      layer: "alibaba_adapter",
      itemName: "Alibaba report wording details",
      scope: "Business-facing wording tuned to Alibaba seller backend metrics and module semantics",
    },
  ];
}

function buildUpgradeExecutorSpec(): BackofficeUpgradeExecutorSpec {
  return {
    targetPlatform: "Identify which ecommerce backoffice platform is being checked.",
    moduleKey: "Identify which module is being checked, such as trade_management or message_center.",
    pageType: "Use the generic page type enum to classify the page before auditing.",
    stateDecision: "Count visible records and combine with empty-state evidence to decide empty, few_records, or enough_records.",
    upgradePath: "Route the result to empty-state report, few-records report, or completed audit entry.",
    reportUpdate: "Refresh the latest management report from the newest verified result.",
    evidenceOutput: "Always write manifest, report files, blocker artifacts, and traceable evidence.",
    currentAlibabaCommand: "npm.cmd run alibaba:p1:upgrade",
  };
}

function buildChecklist(): string[] {
  return [
    "Prepare a reusable logged-in profile or storage state for the target platform.",
    "Map the target platform modules and stable entry routes.",
    "Define page-type detection rules using the platform enums.",
    "Define empty-state copy and record counting rules for list pages.",
    "Map module-specific report wording on top of the generic report skeleton.",
    "Register the platform adapter into the generic upgrade executor contract.",
    "Add minimal tests for empty, few_records, and completed-ready transitions.",
  ];
}

function buildValidatedSampleModules(inventoryReport: AlibabaInventoryReport): string[] {
  return inventoryReport.moduleMap
    .filter((entry) => entry.verified)
    .map((entry) => `${entry.moduleName}:${entry.pageType}:${entry.verificationStatus}`);
}

function buildLatestP1ObservedStates(p1UpgradeManifest: AlibabaP1UpgradeRunManifest | null): string[] {
  if (!p1UpgradeManifest) {
    return ["No P1 upgrade manifest found yet."];
  }

  return p1UpgradeManifest.results.map(
    (item) => `${item.moduleName}: recordCount=${item.recordCount}, outcome=${item.outcomeKind}, status=${item.verificationStatus}`,
  );
}

export function buildBackofficePlatformCapabilityReport(
  inventoryReport: AlibabaInventoryReport,
  p1UpgradeManifest: AlibabaP1UpgradeRunManifest | null,
): BackofficePlatformCapabilityReport {
  return {
    generatedAt: new Date().toISOString(),
    sampleAdapter: "alibaba",
    pageTypes: ["dashboard", "list", "detail", "form", "unknown"],
    pageStatuses: ["reachable_with_data", "reachable_but_empty", "blocked_auth", "blocked_permission", "blocked_unknown"],
    auditStateMachine: {
      states: ["empty", "few_records", "enough_records", "completed_audit_ready"],
      rules: ["0 records => empty", "1~4 records => few_records", ">=5 records => enough_records / completed_audit_ready"],
    },
    readonlyAuditReportSkeleton: buildBackofficeReadonlyAuditReportSkeleton(),
    platformCapabilities: buildPlatformCapabilities(buildValidatedSampleModules(inventoryReport)),
    adapterBoundaries: buildAdapterBoundaries(),
    upgradeExecutorSpec: buildUpgradeExecutorSpec(),
    newPlatformChecklist: buildChecklist(),
    validatedSampleModules: buildValidatedSampleModules(inventoryReport),
    latestP1ObservedStates: buildLatestP1ObservedStates(p1UpgradeManifest),
  };
}

export function renderBackofficePlatformCapabilityMarkdown(report: BackofficePlatformCapabilityReport): string {
  const lines: string[] = [
    "# Backoffice Platform Capabilities V1",
    "",
    `- generatedAt: ${report.generatedAt}`,
    `- sampleAdapter: ${report.sampleAdapter}`,
    "",
    "## Platform Page Types and Statuses",
    `- pageTypes: ${report.pageTypes.join(", ")}`,
    `- pageStatuses: ${report.pageStatuses.join(", ")}`,
    "",
    "## Generic Audit State Machine",
    ...report.auditStateMachine.rules.map((item) => `- ${item}`),
    "",
    "## Generic Readonly Audit Report Skeleton",
    `- pageBasics: ${report.readonlyAuditReportSkeleton.pageBasics.join(", ")}`,
    `- pageStatus: ${report.readonlyAuditReportSkeleton.pageStatus}`,
    `- dataStatus: ${report.readonlyAuditReportSkeleton.dataStatus}`,
    `- recordSummary: ${report.readonlyAuditReportSkeleton.recordSummary.join(", ")}`,
    `- currentLimits: ${report.readonlyAuditReportSkeleton.currentLimits.join(" | ")}`,
    `- upgradeConditions: ${report.readonlyAuditReportSkeleton.upgradeConditions.join(" | ")}`,
    `- readonlyNotice: ${report.readonlyAuditReportSkeleton.readonlyNotice}`,
    `- operatingSuggestion: ${report.readonlyAuditReportSkeleton.operatingSuggestion}`,
    `- automationPotential: ${report.readonlyAuditReportSkeleton.automationPotential}`,
    "",
    "## Platform Capability List V1",
  ];

  for (const item of report.platformCapabilities) {
    lines.push(`### ${item.capabilityName}`);
    lines.push(`- currentMeaning: ${item.currentMeaning}`);
    lines.push(`- validatedOnAlibaba: ${item.validatedOnAlibaba}`);
    lines.push(`- reuseValue: ${item.reuseValue}`);
    lines.push("");
  }

  lines.push("## Alibaba Adapter Boundaries");
  for (const item of report.adapterBoundaries) {
    lines.push(`- [${item.layer}] ${item.itemName}: ${item.scope}`);
  }
  lines.push("");

  lines.push("## Generic Upgrade Executor Contract");
  lines.push(`- targetPlatform: ${report.upgradeExecutorSpec.targetPlatform}`);
  lines.push(`- moduleKey: ${report.upgradeExecutorSpec.moduleKey}`);
  lines.push(`- pageType: ${report.upgradeExecutorSpec.pageType}`);
  lines.push(`- stateDecision: ${report.upgradeExecutorSpec.stateDecision}`);
  lines.push(`- upgradePath: ${report.upgradeExecutorSpec.upgradePath}`);
  lines.push(`- reportUpdate: ${report.upgradeExecutorSpec.reportUpdate}`);
  lines.push(`- evidenceOutput: ${report.upgradeExecutorSpec.evidenceOutput}`);
  lines.push(`- currentAlibabaCommand: ${report.upgradeExecutorSpec.currentAlibabaCommand}`);
  lines.push("");

  lines.push("## Future Platform Onboarding Checklist");
  for (const item of report.newPlatformChecklist) {
    lines.push(`- ${item}`);
  }
  lines.push("");

  lines.push("## Alibaba Validated Sample Modules");
  for (const item of report.validatedSampleModules) {
    lines.push(`- ${item}`);
  }
  lines.push("");

  lines.push("## Latest Alibaba P1 Observed States");
  for (const item of report.latestP1ObservedStates) {
    lines.push(`- ${item}`);
  }
  lines.push("");

  return lines.join("\n");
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

export async function writeBackofficePlatformCapabilityReportLatest(reportsDir: string): Promise<{
  reportPath: string;
  metaPath: string;
  jsonPath: string;
  manifestPath: string;
}> {
  const inventoryPath = await findLatestFile(reportsDir, /^alibaba-backoffice-inventory-v1-\d+\.json$/i);
  if (!inventoryPath) {
    throw new Error("Latest Alibaba inventory report was not found.");
  }

  const p1ManifestPath = await findLatestFile(reportsDir, /^alibaba-p1-upgrade-run-\d+\.json$/i);
  const inventoryReport = await readJsonFile<AlibabaInventoryReport>(inventoryPath);
  const p1UpgradeManifest = p1ManifestPath ? await readJsonFile<AlibabaP1UpgradeRunManifest>(p1ManifestPath) : null;
  const report = buildBackofficePlatformCapabilityReport(inventoryReport, p1UpgradeManifest);

  const reportPath = path.join(reportsDir, "backoffice-platform-capabilities-v1-latest.md");
  const jsonPath = path.join(reportsDir, "backoffice-platform-capabilities-v1-latest.json");
  const metaPath = path.join(reportsDir, "backoffice-platform-capabilities-v1-latest.meta.json");
  const timestamp = Date.now();
  const manifestPath = path.join(reportsDir, `backoffice-platform-capabilities-v1-run-${timestamp}.json`);
  const generatedAt = new Date().toISOString();

  await fs.writeFile(reportPath, renderBackofficePlatformCapabilityMarkdown(report), "utf8");
  await fs.writeFile(jsonPath, JSON.stringify(report, null, 2), "utf8");
  await fs.writeFile(
    metaPath,
    JSON.stringify(
      {
        generatedAt,
        inventoryPath,
        p1ManifestPath,
        reportPath,
        jsonPath,
      },
      null,
      2,
    ),
    "utf8",
  );
  await fs.writeFile(
    manifestPath,
    JSON.stringify(
      {
        generatedAt,
        action: "backoffice:platform:v1",
        status: "completed",
        inventoryPath,
        p1ManifestPath,
        reportPath,
        jsonPath,
        metaPath,
      },
      null,
      2,
    ),
    "utf8",
  );

  return { reportPath, metaPath, jsonPath, manifestPath };
}
