import path from "node:path";
import { promises as fs } from "node:fs";

import { launchBrowserSession } from "@browser-brain/browser-worker";
import { resolveProfilePaths } from "@browser-brain/browser-worker/session/profile_store";
import type { BrainConfig, BrainState, FinalReport, TaskSpec } from "@browser-brain/shared";
import { chromium } from "playwright";

export const DEFAULT_ALIBABA_PROFILE_ID = "alibaba-seller";
export const DEFAULT_ALIBABA_ATTACH_PROFILE_ID = "alibaba-attach-live";
export const DEFAULT_ALIBABA_PRODUCT_LIST_URL = "https://i.alibaba.com/prod/product_manage#/product/all";
export const DEFAULT_ALIBABA_TRADE_LIST_URL = "https://biz.alibaba.com/ta/list/scene/mainList.htm";
export const DEFAULT_ALIBABA_MESSAGE_LIST_URL = "https://message.alibaba.com/message/default.htm";
export const DEFAULT_ALIBABA_LOGIN_URL = "https://login.alibaba.com/";
export const DEFAULT_ALIBABA_SELLER_HOME_URL =
  "https://i.alibaba.com/index.htm?spm=a2700.product_home_fy25.home_header.115.2ce26e583LWbSe";
export const DEFAULT_ALIBABA_DATA_DASHBOARD_URL = "https://data.alibaba.com/";
export const DEFAULT_ALIBABA_ATTACH_ENDPOINT = "http://127.0.0.1:9222";

export interface AlibabaRealReadonlyOptions {
  profileId?: string;
  accountId?: string;
  targetUrl?: string;
  loginUrl?: string;
  cdpEndpointUrl?: string;
  attachUrlIncludes?: string[];
}

export interface AlibabaAuditPageTarget {
  pageKind:
    | "seller_home_dashboard"
    | "backend_product_list"
    | "seller_data_dashboard"
    | "seller_trade_list"
    | "seller_message_list";
  pageLabel: string;
  url: string;
}

export interface AlibabaAuditAggregateResult {
  runId: string;
  taskSpec: TaskSpec;
  state: BrainState;
}

export interface AlibabaLoginArtifacts {
  profileId: string;
  accountId?: string;
  profileDir: string;
  storageStatePath: string;
  cookieStatePath: string;
  profileExists: boolean;
  storageStateExists: boolean;
  cookieStateExists: boolean;
  hasAlibabaAuthCookie: boolean;
  hasMyAlibabaSession: boolean;
  hasSellerWorkbenchSession: boolean;
  cookieDomains: string[];
  origins: string[];
}

export interface AlibabaLoginReadinessReport {
  targetUrl: string;
  timestamp: string;
  profileId: string;
  accountId?: string;
  profileDir: string;
  storageStatePath: string;
  cookieStatePath: string;
  profileExists: boolean;
  storageStateExists: boolean;
  cookieStateExists: boolean;
  hasAlibabaAuthCookie: boolean;
  hasMyAlibabaSession: boolean;
  hasSellerWorkbenchSession: boolean;
  cookieDomains: string[];
  origins: string[];
  readiness:
    | "missing_profile"
    | "missing_storage_state"
    | "missing_cookies"
    | "missing_login_artifacts"
    | "ready";
  recommendedNextStep: string;
}

export interface AlibabaReadonlyBlockerEvidence {
  targetUrl: string;
  finalUrl: string | null;
  pageTitle: string | null;
  matchedLoginSelectors: string[];
  matchedProductListSelectors: string[];
  hasAlibabaAuthCookie: boolean;
  hasMyAlibabaSession: boolean;
  hasSellerWorkbenchSession: boolean;
  blockingLayer: "missing_login_artifacts" | "login_required" | "product_list_not_reached" | "navigation_failed" | null;
  unblockRequirement: string | null;
  timestamp: string;
  profileId: string;
  profileDir: string;
  storageStatePath: string;
  cookieStatePath: string;
  navigationError?: string | null;
}

export interface AlibabaAttachLoginSyncReport {
  timestamp: string;
  profileId: string;
  accountId?: string;
  cdpEndpointUrl: string;
  attachedUrl: string | null;
  pageTitle: string | null;
  storageStatePath: string;
  cookieStatePath: string;
  readiness: AlibabaLoginReadinessReport["readiness"];
  hasAlibabaAuthCookie: boolean;
  hasMyAlibabaSession: boolean;
  hasSellerWorkbenchSession: boolean;
  cookieDomains: string[];
  origins: string[];
}

interface StorageStateShape {
  cookies?: Array<{ name?: string; domain?: string }>;
  origins?: Array<{ origin?: string }>;
}

function toUniqueSorted(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))].sort((left, right) => left.localeCompare(right));
}

async function readJsonFile<T>(targetPath: string): Promise<T | null> {
  try {
    const raw = await fs.readFile(targetPath, "utf8");
    return JSON.parse(raw.replace(/^\uFEFF/, "")) as T;
  } catch {
    return null;
  }
}

export async function inspectAlibabaLoginArtifacts(
  config: BrainConfig,
  options: AlibabaRealReadonlyOptions = {},
): Promise<AlibabaLoginArtifacts> {
  const profilePaths = resolveProfilePaths(
    config.browser.profilesDir,
    options.profileId ?? DEFAULT_ALIBABA_PROFILE_ID,
    options.accountId,
  );

  const [profileStat, storageStateStat, cookieStateStat, storageState, cookieState] = await Promise.all([
    fs.stat(profilePaths.profileDir).catch(() => null),
    fs.stat(profilePaths.storageStatePath).catch(() => null),
    fs.stat(profilePaths.cookieStatePath).catch(() => null),
    readJsonFile<StorageStateShape>(profilePaths.storageStatePath),
    readJsonFile<Array<{ name?: string; domain?: string }>>(profilePaths.cookieStatePath),
  ]);

  const cookieDomains = toUniqueSorted([
    ...((storageState?.cookies ?? []).map((cookie) => cookie.domain ?? "")),
    ...((cookieState ?? []).map((cookie) => cookie.domain ?? "")),
  ]);
  const origins = toUniqueSorted((storageState?.origins ?? []).map((origin) => origin.origin ?? ""));
  const hasMyAlibabaSession =
    cookieDomains.some((domain) => /(^|\.)my\.alibaba\.com$/i.test(domain)) ||
    origins.some((origin) => /https:\/\/(?:[a-z0-9-]+\.)?my\.alibaba\.com/i.test(origin));
  const hasSellerWorkbenchSession =
    hasMyAlibabaSession ||
    cookieDomains.some((domain) => /(^|\.)i\.alibaba\.com$/i.test(domain)) ||
    origins.some((origin) => /https:\/\/(?:[a-z0-9-]+\.)?i\.alibaba\.com/i.test(origin));

  return {
    profileId: profilePaths.profileId,
    accountId: profilePaths.accountId,
    profileDir: profilePaths.profileDir,
    storageStatePath: profilePaths.storageStatePath,
    cookieStatePath: profilePaths.cookieStatePath,
    profileExists: profileStat !== null,
    storageStateExists: storageStateStat !== null,
    cookieStateExists: cookieStateStat !== null,
    hasAlibabaAuthCookie: cookieDomains.some((domain) => /(^|\.)alibaba\.com$/i.test(domain)),
    hasMyAlibabaSession,
    hasSellerWorkbenchSession,
    cookieDomains,
    origins,
  };
}

export async function buildAlibabaLoginReadinessReport(
  config: BrainConfig,
  options: AlibabaRealReadonlyOptions = {},
): Promise<AlibabaLoginReadinessReport> {
  const targetUrl = options.targetUrl ?? DEFAULT_ALIBABA_PRODUCT_LIST_URL;
  const artifacts = await inspectAlibabaLoginArtifacts(config, options);

  let readiness: AlibabaLoginReadinessReport["readiness"] = "ready";
  let recommendedNextStep =
    `Run the readonly entry command against ${targetUrl}. If the page still redirects, refresh the seller login profile first.`;

  if (!artifacts.profileExists) {
    readiness = "missing_profile";
    recommendedNextStep = `Create the profile directory ${artifacts.profileDir} or run npm.cmd run alibaba:login:prepare to initialize it.`;
  } else if (!artifacts.storageStateExists) {
    readiness = "missing_storage_state";
    recommendedNextStep = `Save a valid Alibaba seller storage state to ${artifacts.storageStatePath} by running npm.cmd run alibaba:login:prepare and completing manual login.`;
  } else if (!artifacts.cookieStateExists) {
    readiness = "missing_cookies";
    recommendedNextStep = `Save seller cookies to ${artifacts.cookieStatePath} by running npm.cmd run alibaba:login:prepare and completing manual login.`;
  } else if (!artifacts.hasAlibabaAuthCookie || !artifacts.hasSellerWorkbenchSession) {
    readiness = "missing_login_artifacts";
    recommendedNextStep = `Refresh the persistent seller login under ${artifacts.profileDir} until both Alibaba auth cookies and a seller workbench session for i.alibaba.com or my.alibaba.com are present, then rerun the readonly entry command.`;
  }

  return {
    targetUrl,
    timestamp: new Date().toISOString(),
    profileId: artifacts.profileId,
    accountId: artifacts.accountId,
    profileDir: artifacts.profileDir,
    storageStatePath: artifacts.storageStatePath,
    cookieStatePath: artifacts.cookieStatePath,
    profileExists: artifacts.profileExists,
    storageStateExists: artifacts.storageStateExists,
    cookieStateExists: artifacts.cookieStateExists,
    hasAlibabaAuthCookie: artifacts.hasAlibabaAuthCookie,
    hasMyAlibabaSession: artifacts.hasMyAlibabaSession,
    hasSellerWorkbenchSession: artifacts.hasSellerWorkbenchSession,
    cookieDomains: artifacts.cookieDomains,
    origins: artifacts.origins,
    readiness,
    recommendedNextStep,
  };
}

export function buildAlibabaRealReadonlyTask(options: AlibabaRealReadonlyOptions = {}): TaskSpec {
  const targetUrl = options.targetUrl ?? DEFAULT_ALIBABA_PRODUCT_LIST_URL;
  const profileId = options.profileId ?? DEFAULT_ALIBABA_PROFILE_ID;
  const attachUrlIncludes =
    options.attachUrlIncludes ?? ["/prod/product_manage", "/product/manage_products", "i.alibaba.com", "my.alibaba.com"];

  return {
    taskId: "alibaba-product-list-real-readonly",
    title: "Alibaba International Seller Center Product List Real Readonly Audit",
    goal: "Open the real Alibaba International seller backend product list page, read only the currently visible product rows, and summarize the visible structured fields without changing any state.",
    startUrl: targetUrl,
    allowedDomains: ["alibaba.com", "my.alibaba.com"],
    expectedOutcome:
      "Detect that the page is a backend product list page, return the visible product rows and page-level columns, and clearly state that no write actions were executed.",
    expectedOutput:
      "Return a readonly structured result. Include pageType, visibleProductCount, columnHeaders, and at least the first 5 visible items with title, status, price, updatedAt, and link if visible.",
    constraints: [
      "Readonly only. Do not click any action button that changes seller backend state.",
      "Do not edit, publish, submit, or change product status.",
      "Summarize only the currently visible product rows.",
    ],
    mode: "read_only",
    preferredSkills: ["open_page", "observe_page", "read_table", "summarize_findings", "verify_status"],
    browserSession: {
      profileId,
      accountId: options.accountId,
      persistProfile: true,
      reuseCookies: true,
      cdpEndpointUrl: options.cdpEndpointUrl,
      attachUrlIncludes,
    },
    input: {
      pageKind: "backend_product_list",
      pageLabel: "\u5546\u54c1\u7ba1\u7406",
      targetCount: 5,
      expectedPageType: "backend_product_list",
      visibleRowMinimum: 5,
    },
  };
}

export function buildAlibabaSellerHomeReadonlyTask(options: AlibabaRealReadonlyOptions = {}): TaskSpec {
  const profileId = options.profileId ?? DEFAULT_ALIBABA_PROFILE_ID;
  const attachUrlIncludes = options.attachUrlIncludes ?? ["/index.htm", "i.alibaba.com", "my.alibaba.com"];

  return {
    taskId: "alibaba-seller-home-real-readonly",
    title: "Alibaba Seller Center Home Dashboard Real Readonly Audit",
    goal: "Open the real Alibaba seller backend home dashboard, read only the visible dashboard signals and metrics, and summarize the store-level readonly findings without changing any state.",
    startUrl: DEFAULT_ALIBABA_SELLER_HOME_URL,
    allowedDomains: ["alibaba.com", "i.alibaba.com", "my.alibaba.com"],
    expectedOutcome:
      "Detect that the page is the seller home dashboard, return the visible metrics and optimization signals, and clearly state that no write actions were executed.",
    expectedOutput:
      "Return a readonly structured result. Include pageType, metrics, keySignals, and a concise seller-home summary.",
    constraints: [
      "Readonly only. Do not click any action button that changes seller backend state.",
      "Do not edit, publish, submit, or change product status.",
      "Summarize only the currently visible dashboard content.",
    ],
    mode: "read_only",
    preferredSkills: ["open_page", "observe_page", "summarize_findings"],
    browserSession: {
      profileId,
      accountId: options.accountId,
      persistProfile: true,
      reuseCookies: true,
      cdpEndpointUrl: options.cdpEndpointUrl,
      attachUrlIncludes,
    },
    input: {
      pageKind: "seller_home_dashboard",
      pageLabel: "\u540e\u53f0\u9996\u9875",
    },
  };
}

export function buildAlibabaSellerDataReadonlyTask(options: AlibabaRealReadonlyOptions = {}): TaskSpec {
  const profileId = options.profileId ?? DEFAULT_ALIBABA_PROFILE_ID;
  const attachUrlIncludes = options.attachUrlIncludes ?? ["/", "data.alibaba.com", "i.alibaba.com"];

  return {
    taskId: "alibaba-seller-data-real-readonly",
    title: "Alibaba Seller Data Dashboard Real Readonly Audit",
    goal: "Open the real Alibaba seller data dashboard, read only the visible KPI metrics and trend signals, and summarize the readonly store-performance findings without changing any state.",
    startUrl: DEFAULT_ALIBABA_DATA_DASHBOARD_URL,
    allowedDomains: ["data.alibaba.com", "alibaba.com", "i.alibaba.com"],
    expectedOutcome:
      "Detect that the page is the seller data dashboard, return the visible KPI metrics and signal highlights, and clearly state that no write actions were executed.",
    expectedOutput:
      "Return a readonly structured result. Include pageType, metrics, keySignals, and a concise seller-data summary.",
    constraints: [
      "Readonly only. Do not click any action button that changes seller backend state.",
      "Do not edit, publish, submit, or change product status.",
      "Summarize only the currently visible data dashboard content.",
    ],
    mode: "read_only",
    preferredSkills: ["open_page", "observe_page", "summarize_findings"],
    browserSession: {
      profileId,
      accountId: options.accountId,
      persistProfile: true,
      reuseCookies: true,
      cdpEndpointUrl: options.cdpEndpointUrl,
      attachUrlIncludes,
    },
    input: {
      pageKind: "seller_data_dashboard",
      pageLabel: "\u6570\u636e\u53c2\u8c0b",
    },
  };
}

export function buildAlibabaBackofficeMultipageReadonlyTask(options: AlibabaRealReadonlyOptions = {}): TaskSpec {
  const profileId = options.profileId ?? DEFAULT_ALIBABA_PROFILE_ID;
  const pageAuditTargets: AlibabaAuditPageTarget[] = [
    {
      pageKind: "seller_home_dashboard",
      pageLabel: "后台首页",
      url: DEFAULT_ALIBABA_SELLER_HOME_URL,
    },
    {
      pageKind: "backend_product_list",
      pageLabel: "商品管理",
      url: options.targetUrl ?? DEFAULT_ALIBABA_PRODUCT_LIST_URL,
    },
    {
      pageKind: "seller_data_dashboard",
      pageLabel: "数据参谋",
      url: DEFAULT_ALIBABA_DATA_DASHBOARD_URL,
    },
  ];

  return {
    taskId: "alibaba-backoffice-multipage-readonly",
    title: "Alibaba Seller Backoffice Multi-page Readonly Audit",
    goal: "Open the real Alibaba seller backend home, product list, and data dashboard pages, read only the visible information on each page, and consolidate a structured readonly audit report.",
    startUrl: DEFAULT_ALIBABA_SELLER_HOME_URL,
    allowedDomains: ["alibaba.com", "i.alibaba.com", "my.alibaba.com", "data.alibaba.com", "hz-productposting.alibaba.com"],
    expectedOutcome:
      "Return a readonly audit report with seller-home signals, visible product-list findings, and seller data dashboard metrics, without changing any seller backend state.",
    expectedOutput:
      "Return a multi-section readonly audit report. Include seller home dashboard signals, product list visible rows and headers, data dashboard metrics, and a final readonly summary.",
    constraints: [
      "Readonly only. Do not click any action button that changes seller backend state.",
      "Do not edit, publish, submit, or change product status.",
      "Only collect visible information from the seller backend pages that are explicitly opened during this run.",
    ],
    mode: "read_only",
    preferredSkills: ["open_page", "observe_page", "summarize_findings"],
    browserSession: {
      profileId,
      accountId: options.accountId,
      persistProfile: true,
      reuseCookies: true,
      cdpEndpointUrl: options.cdpEndpointUrl,
      attachUrlIncludes: options.attachUrlIncludes,
    },
    input: {
      reportTemplate: "alibaba_backoffice_audit_v1",
      pageAuditTargets,
      targetCount: 5,
      visibleRowMinimum: 5,
    },
  };
}

function buildAlibabaOperationalListReadonlyTask(
  pageKind: "seller_trade_list" | "seller_message_list",
  pageLabel: string,
  targetUrl: string,
  options: AlibabaRealReadonlyOptions = {},
): TaskSpec {
  const profileId = options.profileId ?? DEFAULT_ALIBABA_PROFILE_ID;
  const attachUrlIncludes =
    options.attachUrlIncludes ??
    (pageKind === "seller_trade_list"
      ? ["biz.alibaba.com/ta/list", "biz.alibaba.com/trade", "i.alibaba.com"]
      : ["message.alibaba.com/message", "onepageBridge", "i.alibaba.com"]);

  const title =
    pageKind === "seller_trade_list"
      ? "Alibaba Seller Trade Management Real Readonly Audit"
      : "Alibaba Seller Message Center Real Readonly Audit";
  const goal =
    pageKind === "seller_trade_list"
      ? "Open the real Alibaba seller trade management list page, read only the visible order rows, and summarize the first 5 visible records without changing any state."
      : "Open the real Alibaba seller message center list page, read only the visible opportunity rows, and summarize the first 5 visible records without changing any state.";
  const expectedOutcome =
    pageKind === "seller_trade_list"
      ? "Detect that the page is the trade management order list, return the visible rows and clearly state that no write actions were executed."
      : "Detect that the page is the message center opportunity list, return the visible rows and clearly state that no write actions were executed.";

  return {
    taskId: pageKind === "seller_trade_list" ? "alibaba-trade-management-real-readonly" : "alibaba-message-center-real-readonly",
    title,
    goal,
    startUrl: targetUrl,
    allowedDomains: ["alibaba.com", "i.alibaba.com", "my.alibaba.com", "biz.alibaba.com", "message.alibaba.com"],
    expectedOutcome,
    expectedOutput:
      "Return a readonly structured result. Include pageType, visibleRecordCount, columnHeaders, and at least the first 5 visible items with title, status, time, owner, amountOrStage, and actionSummary when visible.",
    constraints: [
      "Readonly only. Do not click any action button that changes seller backend state.",
      "Do not edit, publish, submit, send, or change order or message state.",
      "Summarize only the currently visible rows.",
    ],
    mode: "read_only",
    preferredSkills: ["open_page", "observe_page", "summarize_findings", "verify_status"],
    browserSession: {
      profileId,
      accountId: options.accountId,
      persistProfile: true,
      reuseCookies: true,
      cdpEndpointUrl: options.cdpEndpointUrl,
      attachUrlIncludes,
    },
    input: {
      pageKind,
      pageLabel,
      expectedPageType: "alibaba_operational_list",
      targetCount: 5,
      visibleRowMinimum: 5,
    },
  };
}

export function buildAlibabaTradeReadonlyTask(options: AlibabaRealReadonlyOptions = {}): TaskSpec {
  return buildAlibabaOperationalListReadonlyTask(
    "seller_trade_list",
    "交易管理",
    options.targetUrl ?? DEFAULT_ALIBABA_TRADE_LIST_URL,
    options,
  );
}

export function buildAlibabaMessageReadonlyTask(options: AlibabaRealReadonlyOptions = {}): TaskSpec {
  return buildAlibabaOperationalListReadonlyTask(
    "seller_message_list",
    "商机沟通",
    options.targetUrl ?? DEFAULT_ALIBABA_MESSAGE_LIST_URL,
    options,
  );
}

export function buildAlibabaReadonlyTaskForPageTarget(
  target: AlibabaAuditPageTarget,
  options: AlibabaRealReadonlyOptions = {},
): TaskSpec {
  switch (target.pageKind) {
    case "seller_home_dashboard":
      return buildAlibabaSellerHomeReadonlyTask(options);
    case "backend_product_list":
      return buildAlibabaRealReadonlyTask({
        ...options,
        targetUrl: target.url,
      });
    case "seller_data_dashboard":
      return buildAlibabaSellerDataReadonlyTask(options);
    case "seller_trade_list":
      return buildAlibabaTradeReadonlyTask({
        ...options,
        targetUrl: target.url,
      });
    case "seller_message_list":
      return buildAlibabaMessageReadonlyTask({
        ...options,
        targetUrl: target.url,
      });
    default: {
      const exhaustiveCheck: never = target.pageKind;
      throw new Error(`Unsupported Alibaba audit page kind: ${String(exhaustiveCheck)}`);
    }
  }
}

function toArtifactPaths(states: BrainState[]): string[] {
  return [...new Set(states.flatMap((state) => state.artifacts.map((artifact) => artifact.path)).filter(Boolean))];
}

function parseVisibleRowCountFromText(text: string): number | undefined {
  const match = text.match(/Visible product rows:\s*(\d+)/i);
  if (!match) {
    return undefined;
  }

  const value = Number.parseInt(match[1] ?? "", 10);
  return Number.isFinite(value) ? value : undefined;
}

function parseColumnHeadersFromText(text: string): string[] | undefined {
  const match = text.match(/Columns:\s*([\s\S]+?)\.\s*Read-only only/i);
  if (!match) {
    return undefined;
  }

  const headers = (match[1] ?? "")
    .split(",")
    .map((header) => header.trim())
    .filter((header) => header.length > 0);

  return headers.length > 0 ? headers : undefined;
}

function extractSummaryStepText(state: BrainState): string {
  for (let index = state.stepRecords.length - 1; index >= 0; index -= 1) {
    const record = state.stepRecords[index];
    if (
      record?.nodeName === "execute_skill" &&
      record?.skillName === "summarize_findings" &&
      record?.status === "completed"
    ) {
      const summary = typeof record.details?.summary === "string" ? record.details.summary.trim() : "";
      if (summary.length > 0) {
        return summary;
      }
    }
  }

  return "";
}

function extractTaskLevelPageSectionFromFinalReport(
  state: BrainState,
): NonNullable<FinalReport["pageSections"]>[number] | null {
  const pageKind =
    typeof state.taskSpec.input?.pageKind === "string"
      ? state.taskSpec.input.pageKind
      : typeof state.taskSpec.input?.expectedPageType === "string"
        ? state.taskSpec.input.expectedPageType
        : null;
  const heading = typeof state.taskSpec.input?.pageLabel === "string" ? state.taskSpec.input.pageLabel.trim() : "";
  const deliverableItems = state.finalReport?.deliverableItems;

  if (!pageKind || !heading || !Array.isArray(deliverableItems) || deliverableItems.length === 0) {
    return null;
  }

  const summaryText = extractSummaryStepText(state);
  const summary =
    summaryText.split("\n")[0]?.trim() ||
    (typeof state.finalReport?.summary === "string" ? state.finalReport.summary.trim() : "");

  if (summary.length === 0) {
    return null;
  }

  return {
    pageKind,
    heading,
    summary,
    visibleRowCount: parseVisibleRowCountFromText(summaryText),
    columnHeaders: parseColumnHeadersFromText(summaryText),
    deliverableItems: deliverableItems
      .filter((item) => item.title.trim().length > 0 && item.summary.trim().length > 0)
      .map((item) => ({
        title: item.title.trim(),
        href: typeof item.href === "string" && item.href.trim().length > 0 ? item.href.trim() : null,
        summary: item.summary.trim(),
      })),
  };
}

function extractPageSectionFromState(state: BrainState): NonNullable<FinalReport["pageSections"]>[number] | null {
  const finalizedSection = state.finalReport?.pageSections?.[0];
  if (finalizedSection) {
    return finalizedSection;
  }

  const synthesizedFromFinalReport = extractTaskLevelPageSectionFromFinalReport(state);
  if (synthesizedFromFinalReport) {
    return synthesizedFromFinalReport;
  }

  const data = state.lastActionResult?.data;
  if (!data || typeof data !== "object") {
    return null;
  }

  const pageKind = typeof data.pageKind === "string" ? data.pageKind : null;
  const heading = typeof data.pageLabel === "string" ? data.pageLabel.trim() : "";
  const summary =
    typeof data.finalSummary === "string" && data.finalSummary.trim().length > 0
      ? data.finalSummary.trim()
      : typeof state.lastActionResult?.summary === "string" && state.lastActionResult.summary.trim().length > 0
        ? state.lastActionResult.summary.trim()
        : "";

  if (!pageKind || !heading || !summary) {
    return null;
  }

  const metrics = Array.isArray(data.metrics)
    ? data.metrics
        .filter((metric): metric is { label?: unknown; value?: unknown; trend?: unknown } => Boolean(metric) && typeof metric === "object")
        .map((metric) => ({
          label: typeof metric.label === "string" ? metric.label.trim() : "",
          value: typeof metric.value === "string" ? metric.value.trim() : "",
          trend: typeof metric.trend === "string" ? metric.trend.trim() : null,
        }))
        .filter((metric) => metric.label.length > 0 && metric.value.length > 0)
    : undefined;

  const keySignals = Array.isArray(data.keySignals)
    ? data.keySignals.filter((signal): signal is string => typeof signal === "string" && signal.trim().length > 0)
    : undefined;

  const deliverableItems = Array.isArray(data.items)
    ? data.items
        .filter((item): item is { title?: unknown; href?: unknown; summary?: unknown } => Boolean(item) && typeof item === "object")
        .map((item) => ({
          title: typeof item.title === "string" ? item.title.trim() : "",
          href: typeof item.href === "string" && item.href.trim().length > 0 ? item.href.trim() : null,
          summary: typeof item.summary === "string" ? item.summary.trim() : "",
        }))
        .filter((item) => item.title.length > 0 && item.summary.length > 0)
    : undefined;

  return {
    pageKind,
    heading,
    summary,
    visibleRowCount: typeof data.visibleRowCount === "number" ? data.visibleRowCount : undefined,
    columnHeaders: Array.isArray(data.columnHeaders)
      ? data.columnHeaders.filter((header): header is string => typeof header === "string" && header.trim().length > 0)
      : undefined,
    metrics,
    keySignals,
    deliverableItems,
  };
}

function clonePageStepRecords(states: BrainState[]): BrainState["stepRecords"] {
  return states.flatMap((state) =>
    state.stepRecords.map((record, index) => ({
      ...record,
      stepId: `${state.taskSpec.taskId}:${record.stepId ?? `step-${index + 1}`}`,
    })),
  );
}

export function aggregateAlibabaBackofficeAuditStates(
  taskSpec: TaskSpec,
  pageStates: BrainState[],
  runId: string,
): BrainState {
  const pageSections = pageStates
    .map((state) => extractPageSectionFromState(state))
    .filter((section): section is NonNullable<FinalReport["pageSections"]>[number] => section !== null);
  const productSection = pageSections.find((section) => section.pageKind === "backend_product_list");
  const finalReport: FinalReport = {
    status: "completed",
    summary: `Completed readonly audit across ${pageSections.length} backend pages.`,
    completedSteps: pageSections.map((section) => section.heading),
    verificationSummary:
      pageSections.length > 0
        ? `Verified readonly audit across ${pageSections.map((section) => section.heading).join(", ")}.`
        : "No page sections captured.",
    fallbackSummary:
      "Planner and verifier fall back to deterministic logic when LiteLLM is unavailable, while browser observation stays structured-first.",
    artifactPaths: toArtifactPaths(pageStates),
    deliverableItems: productSection?.deliverableItems,
    pageSections,
  };

  const lastState = pageStates[pageStates.length - 1] ?? null;
  return {
    taskId: taskSpec.taskId,
    runId,
    taskSpec,
    status: "completed",
    currentUrl: lastState?.currentUrl ?? taskSpec.startUrl,
    pageSummary: pageSections.map((section) => section.summary),
    stepQueue: [],
    currentStep: null,
    currentSkill: null,
    currentStepIndex: pageStates.length,
    lastPerception: lastState?.lastPerception ?? null,
    lastActionResult: lastState?.lastActionResult ?? null,
    verificationResult:
      lastState?.verificationResult ?? {
        passed: true,
        reason: finalReport.verificationSummary,
        shouldRetry: false,
        shouldReplan: false,
        shouldInterrupt: false,
        nextHint: null,
      },
    retryCount: 0,
    riskLevel: "read_only",
    needsHumanApproval: false,
    humanDecision: null,
    humanDecisionAt: null,
    humanDecisionNote: null,
    pendingHumanReason: null,
    browserSession: lastState?.browserSession ?? null,
    resumeNode: "finalize",
    artifacts: pageStates.flatMap((state) => state.artifacts),
    stepRecords: clonePageStepRecords(pageStates),
    finalReport,
    error: null,
  };
}

const LOGIN_SELECTOR_SPECS = [
  { label: "input[type=password]", selector: 'input[type="password"]' },
  { label: "input[name=loginId]", selector: 'input[name="loginId"]' },
  { label: "button:has-text(Sign in)", selector: 'button:has-text("Sign in")' },
  { label: "text=Forgot password", selector: 'text=Forgot password' },
] as const;

const PRODUCT_LIST_SELECTOR_SPECS = [
  { label: "text=Product Management", selector: 'text=Product Management' },
  { label: "text=Product List", selector: 'text=Product List' },
  { label: "text=商品管理", selector: 'text=商品管理' },
  { label: "text=营销品名", selector: 'text=营销品名' },
  { label: "text=商品类型&层级", selector: 'text=商品类型&层级' },
  { label: "table", selector: "table" },
  { label: "thead th", selector: "thead th" },
  { label: "text=Status", selector: 'text=Status' },
  { label: "text=Price", selector: 'text=Price' },
  { label: "[role=grid]", selector: '[role="grid"]' },
  { label: "[role=row]", selector: '[role="row"]' },
] as const;

export function isAlibabaProductListUrl(url: string | null | undefined): boolean {
  if (!url) {
    return false;
  }

  return /i\.alibaba\.com\/prod\/product_manage/i.test(url) || /my\.alibaba\.com\/product\/manage_products/i.test(url);
}

async function matchSelectors(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  specs: readonly { label: string; selector: string }[],
): Promise<string[]> {
  const matched: string[] = [];
  for (const spec of specs) {
    const count = await page.locator(spec.selector).count().catch(() => 0);
    if (count > 0) {
      matched.push(spec.label);
    }
  }
  return matched;
}

async function probeLoginFallback(
  config: BrainConfig,
  loginUrl: string,
): Promise<{ finalUrl: string | null; pageTitle: string | null; matchedLoginSelectors: string[] }> {
  const browser = await chromium.launch({
    headless: config.browser.headless,
    executablePath: config.browser.executablePath,
    channel: config.browser.channel,
    slowMo: config.browser.slowMoMs,
  });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(config.browser.timeoutMs);
    await page.goto(loginUrl, { waitUntil: "domcontentloaded" });
    return {
      finalUrl: page.url() || null,
      pageTitle: await page.title().catch(() => null),
      matchedLoginSelectors: await matchSelectors(page, LOGIN_SELECTOR_SPECS),
    };
  } finally {
    await browser.close().catch(() => undefined);
  }
}

export async function probeAlibabaRealProductListPage(
  config: BrainConfig,
  options: AlibabaRealReadonlyOptions = {},
): Promise<AlibabaReadonlyBlockerEvidence> {
  const targetUrl = options.targetUrl ?? DEFAULT_ALIBABA_PRODUCT_LIST_URL;
  const loginUrl = options.loginUrl ?? DEFAULT_ALIBABA_LOGIN_URL;
  const artifacts = await inspectAlibabaLoginArtifacts(config, options);
  const session = await launchBrowserSession({
    executablePath: config.browser.executablePath,
    channel: config.browser.channel,
    headless: config.browser.headless,
    slowMoMs: config.browser.slowMoMs,
    timeoutMs: config.browser.timeoutMs,
    profilesDir: config.browser.profilesDir,
    defaultProfileId: config.browser.defaultProfileId,
    defaultAccountId: config.browser.defaultAccountId,
    persistProfile: config.browser.persistProfile,
    reuseCookies: config.browser.reuseCookies,
    storageStatePath: config.browser.storageStatePath,
    sessionConfig: {
      profileId: artifacts.profileId,
      accountId: artifacts.accountId,
      persistProfile: true,
      reuseCookies: true,
    },
  });

  let navigationError: string | null = null;
  let probePage = session.page;
  let fallbackLoginProbe: { finalUrl: string | null; pageTitle: string | null; matchedLoginSelectors: string[] } | null =
    null;

  try {
    await probePage.goto(targetUrl, { waitUntil: "domcontentloaded" });
    await probePage.waitForTimeout(2500);
  } catch (error) {
    navigationError = error instanceof Error ? error.message : String(error);
    try {
      fallbackLoginProbe = await probeLoginFallback(config, loginUrl);
    } catch {
      // Keep the original navigation error in the blocker evidence if login fallback also fails.
    }
  }

  const finalUrl = fallbackLoginProbe?.finalUrl ?? probePage.url() ?? null;
  const pageTitle = fallbackLoginProbe?.pageTitle ?? (await probePage.title().catch(() => null));
  const [matchedLoginSelectors, rawMatchedProductListSelectors] = await Promise.all([
    fallbackLoginProbe?.matchedLoginSelectors ?? matchSelectors(probePage, LOGIN_SELECTOR_SPECS),
    matchSelectors(probePage, PRODUCT_LIST_SELECTOR_SPECS),
  ]);
  const matchedProductListSelectors = isAlibabaProductListUrl(finalUrl)
    ? ["url=product_manage", ...rawMatchedProductListSelectors]
    : rawMatchedProductListSelectors;

  await session.close().catch(() => undefined);

  let blockingLayer: AlibabaReadonlyBlockerEvidence["blockingLayer"] = null;
  let unblockRequirement: string | null = null;

  if (!artifacts.hasAlibabaAuthCookie && !artifacts.hasSellerWorkbenchSession) {
    blockingLayer = "missing_login_artifacts";
    unblockRequirement = `Inject a real Alibaba seller backend login profile into ${artifacts.profileDir} and ensure storage-state.json / cookies.json contain authenticated Alibaba session data.`;
  } else if ((finalUrl && /login\.alibaba\.com/i.test(finalUrl)) || matchedLoginSelectors.length > 0) {
    blockingLayer = "login_required";
    unblockRequirement = `Use the persistent profile at ${artifacts.profileDir} to complete a manual Alibaba seller login, then rerun the readonly entry command.`;
  } else if (navigationError) {
    blockingLayer = "navigation_failed";
    unblockRequirement = `Confirm that ${targetUrl} is reachable from the current network and that the authenticated seller profile can load it without redirecting to login.`;
  } else if (matchedProductListSelectors.length < 3) {
    blockingLayer = "product_list_not_reached";
    unblockRequirement = `Navigate the authenticated seller profile to the real product list page and confirm the page exposes product-list markers such as Product Management, Product List, Status, Price, and table headers.`;
  }

  return {
    targetUrl,
    finalUrl,
    pageTitle,
    matchedLoginSelectors,
    matchedProductListSelectors,
    hasAlibabaAuthCookie: artifacts.hasAlibabaAuthCookie,
    hasMyAlibabaSession: artifacts.hasMyAlibabaSession,
    hasSellerWorkbenchSession: artifacts.hasSellerWorkbenchSession,
    blockingLayer,
    unblockRequirement,
    timestamp: new Date().toISOString(),
    profileId: artifacts.profileId,
    profileDir: artifacts.profileDir,
    storageStatePath: artifacts.storageStatePath,
    cookieStatePath: artifacts.cookieStatePath,
    navigationError,
  };
}

export async function writeAlibabaBlockerEvidence(
  reportsDir: string,
  evidence: AlibabaReadonlyBlockerEvidence,
): Promise<string> {
  await fs.mkdir(reportsDir, { recursive: true });
  const filePath = path.join(reportsDir, `alibaba-real-readonly-blocker-${Date.now()}.json`);
  await fs.writeFile(filePath, JSON.stringify(evidence, null, 2), "utf8");
  return filePath;
}

export async function writeAlibabaLoginReadinessReport(
  reportsDir: string,
  report: AlibabaLoginReadinessReport,
): Promise<string> {
  await fs.mkdir(reportsDir, { recursive: true });
  const filePath = path.join(reportsDir, `alibaba-login-readiness-${Date.now()}.json`);
  await fs.writeFile(filePath, JSON.stringify(report, null, 2), "utf8");
  return filePath;
}

export async function syncAlibabaAttachSessionToSellerProfile(
  config: BrainConfig,
  options: AlibabaRealReadonlyOptions = {},
): Promise<AlibabaAttachLoginSyncReport> {
  const profileId = options.profileId ?? DEFAULT_ALIBABA_PROFILE_ID;
  const cdpEndpointUrl = options.cdpEndpointUrl?.trim() || DEFAULT_ALIBABA_ATTACH_ENDPOINT;
  const attachUrlIncludes =
    options.attachUrlIncludes ?? ["/prod/product_manage", "/product/manage_products", "i.alibaba.com", "my.alibaba.com"];

  const session = await launchBrowserSession({
    executablePath: config.browser.executablePath,
    channel: config.browser.channel,
    headless: false,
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
      accountId: options.accountId,
      persistProfile: true,
      reuseCookies: true,
      cdpEndpointUrl,
      attachUrlIncludes,
    },
  });

  try {
    const attachedUrl = session.page.url() || null;
    const pageTitle = await session.page.title().catch(() => null);
    const saved = await session.saveState();
    const readiness = await buildAlibabaLoginReadinessReport(config, {
      profileId,
      accountId: options.accountId,
      targetUrl: options.targetUrl ?? DEFAULT_ALIBABA_PRODUCT_LIST_URL,
    });

    return {
      timestamp: new Date().toISOString(),
      profileId,
      accountId: options.accountId,
      cdpEndpointUrl,
      attachedUrl,
      pageTitle,
      storageStatePath: saved.storageStatePath,
      cookieStatePath: saved.cookieStatePath,
      readiness: readiness.readiness,
      hasAlibabaAuthCookie: readiness.hasAlibabaAuthCookie,
      hasMyAlibabaSession: readiness.hasMyAlibabaSession,
      hasSellerWorkbenchSession: readiness.hasSellerWorkbenchSession,
      cookieDomains: readiness.cookieDomains,
      origins: readiness.origins,
    };
  } finally {
    await session.close().catch(() => undefined);
  }
}

export async function writeAlibabaAttachLoginSyncReport(reportsDir: string, report: AlibabaAttachLoginSyncReport): Promise<string> {
  await fs.mkdir(reportsDir, { recursive: true });
  const filePath = path.join(reportsDir, `alibaba-attach-login-sync-${Date.now()}.json`);
  await fs.writeFile(filePath, JSON.stringify(report, null, 2), "utf8");
  return filePath;
}
