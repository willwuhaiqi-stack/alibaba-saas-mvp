import path from "node:path";
import { promises as fs } from "node:fs";

import { launchBrowserSession } from "@browser-brain/browser-worker";
import type { BrainConfig } from "@browser-brain/shared";

import { runTask } from "../api/run_task";
import { writeRunReport } from "../reports/write_report";
import {
  MODULE,
  buildAlibabaCompletedAuditUpgradeEntry,
  buildAlibabaEmptyStateReadonlyReport,
  buildAlibabaExecutiveReportUpgradeRule,
  buildAlibabaFewRecordsReportTemplate,
  classifyAlibabaEmptyListState,
  classifyAlibabaListAuditUpgradeState,
  inferAlibabaPageType,
  type AlibabaDataState,
  type AlibabaEmptyStateEvidence,
  type AlibabaListAuditUpgradeState,
  type AlibabaModuleVerificationStatus,
  type AlibabaVisibleRecordSummary,
} from "./alibaba_backoffice_inventory";
import {
  DEFAULT_ALIBABA_MESSAGE_LIST_URL,
  DEFAULT_ALIBABA_PROFILE_ID,
  DEFAULT_ALIBABA_TRADE_LIST_URL,
  buildAlibabaLoginReadinessReport,
  buildAlibabaMessageReadonlyTask,
  buildAlibabaTradeReadonlyTask,
  writeAlibabaLoginReadinessReport,
} from "./alibaba_real_readonly";

export type AlibabaP1ModuleKey = "trade_management" | "message_center";
export type AlibabaP1OutcomeKind = "empty" | "few_records" | "completed_ready" | "completed" | "blocked";

export interface AlibabaP1ModuleConfig {
  key: AlibabaP1ModuleKey;
  moduleName: string;
  pageKind: "seller_trade_list" | "seller_message_list";
  targetUrl: string;
  rowSelectors: string[];
  emptySelectors: string[];
}

export interface AlibabaP1FewRecordsReport {
  generatedAt: string;
  moduleName: string;
  targetUrl: string;
  finalUrl: string;
  pageTitle: string;
  pageType: "list";
  reachability: "reachable";
  verificationStatus: AlibabaModuleVerificationStatus;
  dataState: AlibabaDataState;
  recordCount: number;
  visibleRecords: AlibabaVisibleRecordSummary[];
  cannotCompleteFullAuditReason: string;
  businessJudgement: string;
  completedAuditUpgradeCondition: string;
  readonlyNotice: string;
  evidencePaths: string[];
}

export interface AlibabaP1CompletedAuditReadyReport {
  generatedAt: string;
  moduleName: string;
  targetUrl: string;
  finalUrl: string;
  pageTitle: string;
  pageType: "list";
  currentState: AlibabaListAuditUpgradeState;
  nextState: AlibabaListAuditUpgradeState;
  recordCount: number;
  visibleRecords: AlibabaVisibleRecordSummary[];
  reusableRunner: string;
  reusableReportPath: string;
  reusableFinalReportPath: string;
  readonlyNotice: string;
  evidencePaths: string[];
}

export interface AlibabaP1ObservedListState {
  moduleKey: AlibabaP1ModuleKey;
  moduleName: string;
  pageKind: "seller_trade_list" | "seller_message_list";
  targetUrl: string;
  finalUrl: string;
  pageTitle: string;
  pageType: "list";
  recordCount: number;
  matchedRecordSelectors: string[];
  emptyStateEvidence: AlibabaEmptyStateEvidence[];
  visibleRecords: AlibabaVisibleRecordSummary[];
}

export interface AlibabaP1DetectionResult extends AlibabaP1ObservedListState {
  verificationStatus: AlibabaModuleVerificationStatus;
  dataState: AlibabaDataState;
  readonlyNotice: string;
}

export interface AlibabaP1ModuleExecutionResult {
  moduleKey: AlibabaP1ModuleKey;
  moduleName: string;
  outcomeKind: AlibabaP1OutcomeKind;
  targetUrl: string;
  finalUrl: string | null;
  pageTitle: string | null;
  pageType: "list" | "unknown";
  verificationStatus: AlibabaModuleVerificationStatus;
  dataState: AlibabaDataState;
  recordCount: number;
  evidencePaths: string[];
  reportJsonPath?: string;
  reportMarkdownPath?: string;
  manifestPath?: string;
  blockerPath?: string;
  runId?: string;
  summary: string;
}

export interface AlibabaP1UpgradeRunManifest {
  generatedAt: string;
  profileId: string;
  source: "real_page_trigger";
  results: AlibabaP1ModuleExecutionResult[];
  summary: string;
}

interface AlibabaP1RowSample {
  selector: string;
  text: string;
}

const LOGIN_SELECTOR_SPECS = ['input[type="password"]', 'input[name="loginId"]', 'button:has-text("Sign in")'];
const AUTH_BLOCK_PATTERNS = [/login\.alibaba\.com/i];
const PERMISSION_PATTERNS = [/permission denied/i, /forbidden/i, /\b403\b/i, /无权限/, /没有权限/];

export const ALIBABA_P1_MODULES: AlibabaP1ModuleConfig[] = [
  {
    key: "trade_management",
    moduleName: MODULE.trade,
    pageKind: "seller_trade_list",
    targetUrl: DEFAULT_ALIBABA_TRADE_LIST_URL,
    rowSelectors: [".next-table-body tr", "tbody tr", '[role="rowgroup"] [role="row"]', '[role="row"][data-row-key]', ".next-table-row"],
    emptySelectors: ["text=当前还没有订单", "text=没有订单"],
  },
  {
    key: "message_center",
    moduleName: MODULE.message,
    pageKind: "seller_message_list",
    targetUrl: DEFAULT_ALIBABA_MESSAGE_LIST_URL,
    rowSelectors: [".next-table-body tr", "tbody tr", '[role="rowgroup"] [role="row"]', '[role="row"][data-row-key]', ".next-table-row"],
    emptySelectors: ["text=0 result(s)", "text=暂无数据展示"],
  },
];

function normalizeText(value: string): string {
  return value.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

function summarizeVisibleRecord(moduleName: string, rowText: string): AlibabaVisibleRecordSummary {
  const lines = rowText
    .split(/\r?\n+/)
    .map((line) => normalizeText(line))
    .filter(Boolean);

  const title = lines[0] ?? moduleName;
  const subject = lines[1] ?? null;
  const time = lines.find((line) => /\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}:\d{2}|今天|昨日|最近/i.test(line)) ?? null;
  const status = lines.find((line) => /待|已|关闭|完成|回复|未读|状态|退款|售后|发货|支付/i.test(line)) ?? null;
  const owner = lines.find((line) => /负责人|owner|sales|业务/i.test(line)) ?? null;
  const amountOrStage = lines.find((line) => /\$|usd|金额|阶段|国家|地区|rfq|询盘|piece|set/i.test(line)) ?? subject;
  const actionSummary = lines.at(-1) ?? null;

  return {
    title,
    subject,
    status,
    time,
    owner,
    amountOrStage,
    actionSummary,
  };
}

export function decideAlibabaP1OutcomeKind(recordCount: number): Extract<AlibabaP1OutcomeKind, "empty" | "few_records" | "completed_ready"> {
  if (recordCount <= 0) return "empty";
  if (recordCount < 5) return "few_records";
  return "completed_ready";
}

export function classifyAlibabaP1ObservedListState(input: AlibabaP1ObservedListState): AlibabaP1DetectionResult {
  const upgrade = classifyAlibabaListAuditUpgradeState(input.recordCount);
  return {
    ...input,
    verificationStatus: input.recordCount > 0 ? "verified_reachable_with_data" : "verified_reachable_but_empty",
    dataState: input.recordCount > 0 ? upgrade.dataState : "empty",
    readonlyNotice: "Read-only only; no write actions were executed.",
  };
}

function renderFewRecordsMarkdown(report: AlibabaP1FewRecordsReport): string {
  return [
    `# ${report.moduleName} Few Records Readonly Report`,
    "",
    `- targetUrl: ${report.targetUrl}`,
    `- finalUrl: ${report.finalUrl}`,
    `- pageTitle: ${report.pageTitle}`,
    `- pageType: ${report.pageType}`,
    `- recordCount: ${report.recordCount}`,
    `- verificationStatus: ${report.verificationStatus}`,
    `- dataState: ${report.dataState}`,
    "",
    "## Visible Records",
    ...report.visibleRecords.flatMap((item, index) => [
      `${index + 1}. title: ${item.title}`,
      `   subject: ${item.subject ?? "N/A"}`,
      `   status: ${item.status ?? "N/A"}`,
      `   time: ${item.time ?? "N/A"}`,
      `   owner: ${item.owner ?? "N/A"}`,
      `   amountOrStage: ${item.amountOrStage ?? "N/A"}`,
      `   actionSummary: ${item.actionSummary ?? "N/A"}`,
      "",
    ]),
    "## Assessment",
    `- reason: ${report.cannotCompleteFullAuditReason}`,
    `- businessJudgement: ${report.businessJudgement}`,
    `- completedCondition: ${report.completedAuditUpgradeCondition}`,
    `- readonlyNotice: ${report.readonlyNotice}`,
  ].join("\n");
}

function renderCompletedReadyMarkdown(report: AlibabaP1CompletedAuditReadyReport): string {
  return [
    `# ${report.moduleName} Completed Audit Ready`,
    "",
    `- targetUrl: ${report.targetUrl}`,
    `- finalUrl: ${report.finalUrl}`,
    `- pageTitle: ${report.pageTitle}`,
    `- pageType: ${report.pageType}`,
    `- currentState: ${report.currentState}`,
    `- nextState: ${report.nextState}`,
    `- recordCount: ${report.recordCount}`,
    `- reusableRunner: ${report.reusableRunner}`,
    `- reusableReportPath: ${report.reusableReportPath}`,
    `- reusableFinalReportPath: ${report.reusableFinalReportPath}`,
    `- readonlyNotice: ${report.readonlyNotice}`,
  ].join("\n");
}

async function writeJsonAndMarkdown(
  reportsDir: string,
  basename: string,
  payload: unknown,
  markdown: string,
): Promise<{ jsonPath: string; markdownPath: string }> {
  await fs.mkdir(reportsDir, { recursive: true });
  const jsonPath = path.join(reportsDir, `${basename}.json`);
  const markdownPath = path.join(reportsDir, `${basename}.md`);
  await fs.writeFile(jsonPath, JSON.stringify(payload, null, 2), "utf8");
  await fs.writeFile(markdownPath, markdown, "utf8");
  return { jsonPath, markdownPath };
}

async function captureSnapshotArtifacts(
  reportsDir: string,
  basename: string,
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
): Promise<{ screenshotPath: string; snapshotPath: string; pageText: string }> {
  const screenshotPath = path.join(reportsDir, `${basename}.png`);
  const snapshotPath = path.join(reportsDir, `${basename}.snapshot.md`);
  const pageText = await page.evaluate(() => document.body?.innerText ?? "");
  await page.screenshot({ path: screenshotPath, fullPage: true }).catch(() => undefined);
  await fs.writeFile(snapshotPath, pageText, "utf8");
  return { screenshotPath, snapshotPath, pageText };
}

export function buildAlibabaP1FewRecordsReport(
  detection: AlibabaP1DetectionResult,
  evidencePaths: string[],
): AlibabaP1FewRecordsReport {
  const template = buildAlibabaFewRecordsReportTemplate(detection.moduleName);
  const businessJudgement =
    detection.moduleName === MODULE.trade
      ? "订单模块已出现少量真实业务记录，可以开始做初步订单结构和状态观察，但当前不足以形成完整订单审计。"
      : "商机模块已出现少量真实业务记录，可以开始做初步询盘质量和跟进节奏观察，但当前不足以形成完整商机审计。";

  return {
    generatedAt: new Date().toISOString(),
    moduleName: detection.moduleName,
    targetUrl: detection.targetUrl,
    finalUrl: detection.finalUrl,
    pageTitle: detection.pageTitle,
    pageType: "list",
    reachability: "reachable",
    verificationStatus: detection.verificationStatus,
    dataState: detection.dataState,
    recordCount: detection.recordCount,
    visibleRecords: detection.visibleRecords,
    cannotCompleteFullAuditReason: template.cannotCompleteFullAuditReason,
    businessJudgement,
    completedAuditUpgradeCondition: template.completedAuditUpgradeCondition,
    readonlyNotice: template.readonlyNotice,
    evidencePaths,
  };
}

export function buildAlibabaP1CompletedAuditReadyReport(
  detection: AlibabaP1DetectionResult,
  evidencePaths: string[],
): AlibabaP1CompletedAuditReadyReport {
  const template = buildAlibabaCompletedAuditUpgradeEntry(detection.moduleName);
  return {
    generatedAt: new Date().toISOString(),
    moduleName: detection.moduleName,
    targetUrl: detection.targetUrl,
    finalUrl: detection.finalUrl,
    pageTitle: detection.pageTitle,
    pageType: "list",
    currentState: template.currentState,
    nextState: template.nextState,
    recordCount: detection.recordCount,
    visibleRecords: detection.visibleRecords,
    reusableRunner: template.reusableRunner,
    reusableReportPath: template.reusableReportPath,
    reusableFinalReportPath: template.reusableFinalReportPath,
    readonlyNotice: detection.readonlyNotice,
    evidencePaths,
  };
}

export function buildAlibabaP1ExecutiveUpgradeSummary(moduleName: string, recordCount: number): string {
  const rule = buildAlibabaExecutiveReportUpgradeRule(moduleName);
  if (recordCount >= 5) return rule.whenRecordCountIsAtLeastFive;
  if (recordCount >= 1) return rule.whenRecordCountIsOneToFour;
  return moduleName === MODULE.trade
    ? "交易管理页面当前仍为空列表，暂不生成订单深度报告。"
    : "商机沟通页面当前仍为空列表，暂不生成商机深度报告。";
}

async function detectP1ModulePage(
  config: BrainConfig,
  moduleConfig: AlibabaP1ModuleConfig,
  profileId: string,
  accountId?: string,
): Promise<
  | { kind: "blocked"; result: AlibabaP1ModuleExecutionResult }
  | { kind: "detected"; detection: AlibabaP1DetectionResult; screenshotPath: string; snapshotPath: string }
> {
  const session = await launchBrowserSession({
    executablePath: config.browser.executablePath,
    channel: config.browser.channel,
    headless: config.browser.headless,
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
      accountId,
      persistProfile: true,
      reuseCookies: true,
    },
  });

  try {
    await session.page.goto(moduleConfig.targetUrl, { waitUntil: "domcontentloaded" });
    await session.page.waitForTimeout(2500);
    const finalUrl = session.page.url();
    const pageTitle = await session.page.title().catch(() => "");
    const pageType: "list" | "unknown" = inferAlibabaPageType(moduleConfig.moduleName, finalUrl) === "list" ? "list" : "unknown";
    const basename = `alibaba-p1-${moduleConfig.key}-${Date.now()}`;
    const { screenshotPath, snapshotPath, pageText } = await captureSnapshotArtifacts(config.app.reportsDir, basename, session.page);

    const matchedLoginSelectors = (
      await Promise.all(
        LOGIN_SELECTOR_SPECS.map(async (selector) => {
          const count = await session.page.locator(selector).count().catch(() => 0);
          return count > 0 ? selector : null;
        }),
      )
    ).filter((value): value is string => Boolean(value));

    if (AUTH_BLOCK_PATTERNS.some((pattern) => pattern.test(finalUrl)) || matchedLoginSelectors.length > 0) {
      return {
        kind: "blocked",
        result: {
          moduleKey: moduleConfig.key,
          moduleName: moduleConfig.moduleName,
          outcomeKind: "blocked",
          targetUrl: moduleConfig.targetUrl,
          finalUrl,
          pageTitle,
          pageType,
          verificationStatus: "blocked_auth",
          dataState: "unknown",
          recordCount: 0,
          evidencePaths: [screenshotPath, snapshotPath],
          summary: `${moduleConfig.moduleName} redirected to login; real data check did not start.`,
        },
      };
    }

    if (PERMISSION_PATTERNS.some((pattern) => pattern.test(pageText))) {
      return {
        kind: "blocked",
        result: {
          moduleKey: moduleConfig.key,
          moduleName: moduleConfig.moduleName,
          outcomeKind: "blocked",
          targetUrl: moduleConfig.targetUrl,
          finalUrl,
          pageTitle,
          pageType,
          verificationStatus: "blocked_permission",
          dataState: "unknown",
          recordCount: 0,
          evidencePaths: [screenshotPath, snapshotPath],
          summary: `${moduleConfig.moduleName} is reachable but permission is insufficient for readonly auditing.`,
        },
      };
    }

    if (pageType !== "list") {
      return {
        kind: "blocked",
        result: {
          moduleKey: moduleConfig.key,
          moduleName: moduleConfig.moduleName,
          outcomeKind: "blocked",
          targetUrl: moduleConfig.targetUrl,
          finalUrl,
          pageTitle,
          pageType,
          verificationStatus: "blocked_unknown",
          dataState: "unknown",
          recordCount: 0,
          evidencePaths: [screenshotPath, snapshotPath],
          summary: `${moduleConfig.moduleName} did not resolve to a readable list page.`,
        },
      };
    }

    const matchedEmptySelectors = (
      await Promise.all(
        moduleConfig.emptySelectors.map(async (selector) => {
          const count = await session.page.locator(selector).count().catch(() => 0);
          return count > 0 ? selector.replace(/^text=/, "") : null;
        }),
      )
    ).filter((value): value is string => Boolean(value));

    const rowSamples: AlibabaP1RowSample[] = [];
    const seenRowTexts = new Set<string>();
    const flattenedEmptyPatterns = matchedEmptySelectors.map((value) => value.toLowerCase());

    for (const selector of moduleConfig.rowSelectors) {
      const locator = session.page.locator(selector);
      const count = await locator.count().catch(() => 0);
      const sampleCount = Math.min(count, 20);

      for (let index = 0; index < sampleCount; index += 1) {
        const text = normalizeText(await locator.nth(index).innerText().catch(() => ""));
        if (!text || seenRowTexts.has(text)) continue;
        const lower = text.toLowerCase();
        if (flattenedEmptyPatterns.some((pattern) => lower.includes(pattern))) continue;
        if (text.length < 8) continue;
        const lines = text
          .split(/\s{2,}|\n+/)
          .map((line) => normalizeText(line))
          .filter(Boolean);
        if (lines.length < 2) continue;
        if (/买家信息\s+产品信息\s+订单金额|日期\s+国家\/地区\s+\S+\s+状态\s+操作/i.test(text)) continue;
        seenRowTexts.add(text);
        rowSamples.push({ selector, text });
        if (rowSamples.length >= 10) break;
      }

      if (rowSamples.length >= 10) {
        break;
      }
    }

    const matchedRecordSelectors = [...new Set(rowSamples.map((item) => item.selector))];
    const recordCount = rowSamples.length;
    const emptyClassification = classifyAlibabaEmptyListState({
      pageType,
      matchedSelectors: matchedEmptySelectors,
      snapshotText: pageText,
    });

    const detection: AlibabaP1DetectionResult =
      recordCount > 0
        ? classifyAlibabaP1ObservedListState({
            moduleKey: moduleConfig.key,
            moduleName: moduleConfig.moduleName,
            pageKind: moduleConfig.pageKind,
            targetUrl: moduleConfig.targetUrl,
            finalUrl,
            pageTitle,
            pageType: "list",
            recordCount,
            matchedRecordSelectors,
            emptyStateEvidence: [],
            visibleRecords: rowSamples.map((row) => summarizeVisibleRecord(moduleConfig.moduleName, row.text)),
          })
        : {
            moduleKey: moduleConfig.key,
            moduleName: moduleConfig.moduleName,
            pageKind: moduleConfig.pageKind,
            targetUrl: moduleConfig.targetUrl,
            finalUrl,
            pageTitle,
            pageType: "list",
            verificationStatus: emptyClassification.verificationStatus,
            dataState: emptyClassification.dataState,
            recordCount,
            matchedRecordSelectors,
            emptyStateEvidence: emptyClassification.emptyStateEvidence,
            visibleRecords: [],
            readonlyNotice: "Read-only only; no write actions were executed.",
          };

    return { kind: "detected", detection, screenshotPath, snapshotPath };
  } finally {
    await session.close().catch(() => undefined);
  }
}

export async function executeAlibabaP1UpgradeCheck(
  config: BrainConfig,
  options: { profileId?: string; accountId?: string } = {},
): Promise<{ manifest: AlibabaP1UpgradeRunManifest; manifestPath: string }> {
  const profileId = options.profileId?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = options.accountId;
  const readiness = await buildAlibabaLoginReadinessReport(config, { profileId, accountId });

  if (readiness.readiness !== "ready") {
    const readinessPath = await writeAlibabaLoginReadinessReport(config.app.reportsDir, readiness);
    const manifest: AlibabaP1UpgradeRunManifest = {
      generatedAt: new Date().toISOString(),
      profileId,
      source: "real_page_trigger",
      results: [],
      summary: `Seller profile is not ready for P1 list upgrade checks. See ${readinessPath}.`,
    };
    const manifestPath = path.join(config.app.reportsDir, `alibaba-p1-upgrade-run-${Date.now()}.json`);
    await fs.writeFile(manifestPath, JSON.stringify({ ...manifest, readinessPath }, null, 2), "utf8");
    return { manifest, manifestPath };
  }

  const results: AlibabaP1ModuleExecutionResult[] = [];

  for (const moduleConfig of ALIBABA_P1_MODULES) {
    const detected = await detectP1ModulePage(config, moduleConfig, profileId, accountId);

    if (detected.kind === "blocked") {
      const blockerPath = path.join(config.app.reportsDir, `alibaba-p1-${moduleConfig.key}-blocker-${Date.now()}.json`);
      await fs.writeFile(blockerPath, JSON.stringify(detected.result, null, 2), "utf8");
      results.push({ ...detected.result, blockerPath, evidencePaths: [...detected.result.evidencePaths, blockerPath] });
      continue;
    }

    const { detection, screenshotPath, snapshotPath } = detected;
    const sharedEvidence = [screenshotPath, snapshotPath];
    const outcomeKind = decideAlibabaP1OutcomeKind(detection.recordCount);

    if (outcomeKind === "empty") {
      const emptyReport = buildAlibabaEmptyStateReadonlyReport({
        moduleName: detection.moduleName,
        targetUrl: detection.targetUrl,
        finalUrl: detection.finalUrl,
        pageTitle: detection.pageTitle,
        pageType: "list",
        matchedSelectors: detection.emptyStateEvidence.map((item) => item.value),
        blockingLayer: "empty_list",
        snapshotText: await fs.readFile(snapshotPath, "utf8").catch(() => ""),
        evidencePaths: sharedEvidence,
      });
      const basename = `alibaba-p1-${moduleConfig.key}-empty-${Date.now()}`;
      const { jsonPath, markdownPath } = await writeJsonAndMarkdown(
        config.app.reportsDir,
        basename,
        emptyReport,
        [
          `# ${detection.moduleName} Empty-state Readonly Report`,
          "",
          `- targetUrl: ${detection.targetUrl}`,
          `- finalUrl: ${detection.finalUrl}`,
          `- pageTitle: ${detection.pageTitle}`,
          `- pageType: ${detection.pageType}`,
          `- verificationStatus: ${emptyReport.verificationStatus}`,
          `- dataState: ${emptyReport.dataState}`,
          `- emptyStateEvidence: ${emptyReport.emptyStateEvidence.map((item) => `${item.kind}:${item.value}`).join(", ")}`,
          `- businessMeaning: ${emptyReport.businessMeaning}`,
          `- rerunConditions: ${emptyReport.rerunConditions.join(" | ")}`,
          `- readonlyNotice: ${emptyReport.readonlyNotice}`,
        ].join("\n"),
      );
      const manifestPath = path.join(config.app.reportsDir, `alibaba-p1-${moduleConfig.key}-empty-manifest-${Date.now()}.json`);
      await fs.writeFile(
        manifestPath,
        JSON.stringify(
          {
            generatedAt: new Date().toISOString(),
            moduleName: detection.moduleName,
            outcomeKind: "empty",
            executiveSummary: buildAlibabaP1ExecutiveUpgradeSummary(detection.moduleName, 0),
            reportJsonPath: jsonPath,
            reportMarkdownPath: markdownPath,
            evidencePaths: [jsonPath, markdownPath, ...sharedEvidence],
          },
          null,
          2,
        ),
        "utf8",
      );
      results.push({
        moduleKey: moduleConfig.key,
        moduleName: detection.moduleName,
        outcomeKind: "empty",
        targetUrl: detection.targetUrl,
        finalUrl: detection.finalUrl,
        pageTitle: detection.pageTitle,
        pageType: detection.pageType,
        verificationStatus: emptyReport.verificationStatus,
        dataState: emptyReport.dataState,
        recordCount: 0,
        evidencePaths: [jsonPath, markdownPath, manifestPath, ...sharedEvidence],
        reportJsonPath: jsonPath,
        reportMarkdownPath: markdownPath,
        manifestPath,
        blockerPath: jsonPath,
        summary: buildAlibabaP1ExecutiveUpgradeSummary(detection.moduleName, 0),
      });
      continue;
    }

    if (outcomeKind === "few_records") {
      const fewReport = buildAlibabaP1FewRecordsReport(detection, sharedEvidence);
      const basename = `alibaba-p1-${moduleConfig.key}-few-records-${Date.now()}`;
      const { jsonPath, markdownPath } = await writeJsonAndMarkdown(
        config.app.reportsDir,
        basename,
        fewReport,
        renderFewRecordsMarkdown(fewReport),
      );
      const manifestPath = path.join(config.app.reportsDir, `alibaba-p1-${moduleConfig.key}-few-records-manifest-${Date.now()}.json`);
      await fs.writeFile(
        manifestPath,
        JSON.stringify(
          {
            generatedAt: new Date().toISOString(),
            moduleName: detection.moduleName,
            outcomeKind: "few_records",
            recordCount: detection.recordCount,
            executiveSummary: buildAlibabaP1ExecutiveUpgradeSummary(detection.moduleName, detection.recordCount),
            reportJsonPath: jsonPath,
            reportMarkdownPath: markdownPath,
            evidencePaths: [jsonPath, markdownPath, ...sharedEvidence],
          },
          null,
          2,
        ),
        "utf8",
      );
      results.push({
        moduleKey: moduleConfig.key,
        moduleName: detection.moduleName,
        outcomeKind: "few_records",
        targetUrl: detection.targetUrl,
        finalUrl: detection.finalUrl,
        pageTitle: detection.pageTitle,
        pageType: detection.pageType,
        verificationStatus: detection.verificationStatus,
        dataState: detection.dataState,
        recordCount: detection.recordCount,
        evidencePaths: [jsonPath, markdownPath, manifestPath, ...sharedEvidence],
        reportJsonPath: jsonPath,
        reportMarkdownPath: markdownPath,
        manifestPath,
        summary: buildAlibabaP1ExecutiveUpgradeSummary(detection.moduleName, detection.recordCount),
      });
      continue;
    }

    const completedReadyReport = buildAlibabaP1CompletedAuditReadyReport(detection, sharedEvidence);
    const taskSpec =
      moduleConfig.pageKind === "seller_trade_list"
        ? buildAlibabaTradeReadonlyTask({ profileId, accountId, targetUrl: detection.finalUrl })
        : buildAlibabaMessageReadonlyTask({ profileId, accountId, targetUrl: detection.finalUrl });

    const entryBasename = `alibaba-p1-${moduleConfig.key}-completed-entry-${Date.now()}`;
    const { jsonPath, markdownPath } = await writeJsonAndMarkdown(
      config.app.reportsDir,
      entryBasename,
      {
        ...completedReadyReport,
        taskSpec,
        executiveSummary: buildAlibabaP1ExecutiveUpgradeSummary(detection.moduleName, detection.recordCount),
      },
      renderCompletedReadyMarkdown(completedReadyReport),
    );

    const state = await runTask(config, taskSpec);
    const reportPaths = await writeRunReport(config.app.reportsDir, state);
    const manifestPath = path.join(config.app.reportsDir, `alibaba-p1-${moduleConfig.key}-completed-entry-manifest-${Date.now()}.json`);
    const realizedOutcome: AlibabaP1OutcomeKind = state.finalReport?.status === "completed" ? "completed" : "completed_ready";
    await fs.writeFile(
      manifestPath,
      JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          moduleName: detection.moduleName,
          outcomeKind: realizedOutcome,
          recordCount: detection.recordCount,
          taskId: taskSpec.taskId,
          runId: state.runId,
          reportPaths,
          entryJsonPath: jsonPath,
          entryMarkdownPath: markdownPath,
          evidencePaths: [jsonPath, markdownPath, reportPaths.jsonPath, reportPaths.markdownPath, ...sharedEvidence],
        },
        null,
        2,
      ),
      "utf8",
    );
    results.push({
      moduleKey: moduleConfig.key,
      moduleName: detection.moduleName,
      outcomeKind: realizedOutcome,
      targetUrl: detection.targetUrl,
      finalUrl: detection.finalUrl,
      pageTitle: detection.pageTitle,
      pageType: detection.pageType,
      verificationStatus: detection.verificationStatus,
      dataState: detection.dataState,
      recordCount: detection.recordCount,
      evidencePaths: [jsonPath, markdownPath, manifestPath, reportPaths.jsonPath, reportPaths.markdownPath, ...sharedEvidence],
      reportJsonPath: reportPaths.jsonPath,
      reportMarkdownPath: reportPaths.markdownPath,
      manifestPath,
      runId: state.runId,
      summary: buildAlibabaP1ExecutiveUpgradeSummary(detection.moduleName, detection.recordCount),
    });
  }

  const manifest: AlibabaP1UpgradeRunManifest = {
    generatedAt: new Date().toISOString(),
    profileId,
    source: "real_page_trigger",
    results,
    summary: results.map((result) => `${result.moduleName}:${result.outcomeKind}`).join(" | "),
  };
  const manifestPath = path.join(config.app.reportsDir, `alibaba-p1-upgrade-run-${Date.now()}.json`);
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), "utf8");
  return { manifest, manifestPath };
}
