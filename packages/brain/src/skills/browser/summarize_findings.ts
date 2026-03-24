import { z } from "zod";

import { buildBrowserAssistPrompt, buildMockBrowserAssistSummary } from "@browser-brain/model-gateway";
import { actionResultSchema, type StructuredPerception, type TaskSpec } from "@browser-brain/shared";

import { buildActionResult, buildFailedActionResult, withBrowserSpan } from "./helpers";
import type { SkillDefinition } from "../base";

interface DashboardMetric {
  label: string;
  value: string;
  trend?: string | null;
}

export interface ListingSummaryItem {
  title: string;
  href: string | null;
  summary: string;
}

interface ListingCandidate {
  title: string;
  href: string | null;
  score: number;
}

interface ArticleMetadata {
  title: string | null;
  summary: string | null;
}

interface DeterministicListingOutcome {
  pageKind:
    | "content_listing"
    | "backend_product_list"
    | "seller_home_dashboard"
    | "seller_data_dashboard"
    | "seller_trade_list"
    | "seller_message_list"
    | "alibaba_operational_list";
  pageLabel?: string;
  items: ListingSummaryItem[];
  finalSummary: string;
  visibleRowCount?: number;
  columnHeaders?: string[];
  metrics?: DashboardMetric[];
  keySignals?: string[];
}

function normalizeText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function normalizeHeader(value: string): string {
  return normalizeText(value).toLowerCase();
}

function isContentOrListingTask(taskSpec: TaskSpec): boolean {
  const combined = [
    taskSpec.title,
    taskSpec.goal,
    taskSpec.expectedOutcome,
    taskSpec.startUrl,
    ...(taskSpec.searchKeywords ?? []),
  ]
    .join(" ")
    .toLowerCase();

  return /news|headline|article|homepage|portal|listing|catalog|home page|163\.com|news\/article|news-homepage|\u9996\u9875|\u65b0\u95fb|\u5217\u8868/.test(
    combined,
  );
}

function isBackendProductListTask(taskSpec: TaskSpec): boolean {
  const combined = [
    taskSpec.title,
    taskSpec.goal,
    taskSpec.expectedOutcome,
    taskSpec.expectedOutput ?? "",
    taskSpec.startUrl,
    ...(taskSpec.constraints ?? []),
  ]
    .join(" ")
    .toLowerCase();

  const expectedPageType =
    typeof (taskSpec.input as Record<string, unknown> | undefined)?.expectedPageType === "string"
      ? String((taskSpec.input as Record<string, unknown>).expectedPageType).toLowerCase()
      : "";

  return (
    expectedPageType === "backend_product_list" ||
    /my\.alibaba|i\.alibaba|product list|product management|backend product|\u4ea7\u54c1\u5217\u8868|\u5546\u54c1\u5217\u8868|\u5546\u54c1\u7ba1\u7406|\u4ea7\u54c1\u7ba1\u7406|\u8425\u9500\u54c1\u540d/.test(
      combined,
    )
  );
}

function hasStructuredListingHints(taskSpec: TaskSpec): boolean {
  const preferredSkills = new Set(taskSpec.preferredSkills ?? []);
  const hasListingSkillHint = preferredSkills.has("observe_page") && preferredSkills.has("summarize_findings");
  const hasStructuredListingOutputHint = /\btitle\b|\blink\b|\bsummary\b|one-line summary/.test(
    (taskSpec.expectedOutput ?? "").toLowerCase(),
  );
  const targetCount = Number((taskSpec.input as Record<string, unknown> | undefined)?.targetCount ?? 0);
  const hasTargetCount = Number.isFinite(targetCount) && targetCount > 0;
  const hasHomepageLikeUrl = /163\.com|news|homepage|portal|article/i.test(taskSpec.startUrl);

  return hasListingSkillHint && hasStructuredListingOutputHint && hasTargetCount && hasHomepageLikeUrl;
}

function resolveRequestedPageKind(taskSpec: TaskSpec, input: Record<string, unknown> | undefined): string | null {
  const explicit = typeof input?.pageKind === "string" ? input.pageKind.trim() : "";
  if (explicit) {
    return explicit;
  }

  const taskLevelPageKind =
    typeof (taskSpec.input as Record<string, unknown> | undefined)?.pageKind === "string"
      ? String((taskSpec.input as Record<string, unknown>).pageKind).trim()
      : "";
  if (taskLevelPageKind) {
    return taskLevelPageKind;
  }

  const expectedPageType =
    typeof (taskSpec.input as Record<string, unknown> | undefined)?.expectedPageType === "string"
      ? String((taskSpec.input as Record<string, unknown>).expectedPageType).trim()
      : "";
  return expectedPageType || null;
}

function resolveRequestedPageLabel(taskSpec: TaskSpec, input: Record<string, unknown> | undefined): string | undefined {
  if (typeof input?.pageLabel === "string" && input.pageLabel.trim().length > 0) {
    return input.pageLabel.trim();
  }

  if (typeof (taskSpec.input as Record<string, unknown> | undefined)?.pageLabel === "string") {
    const taskLevelPageLabel = String((taskSpec.input as Record<string, unknown>).pageLabel).trim();
    if (taskLevelPageLabel.length > 0) {
      return taskLevelPageLabel;
    }
  }

  return undefined;
}

function inferTargetCount(taskSpec: TaskSpec): number {
  const explicit = Number((taskSpec.input as Record<string, unknown> | undefined)?.targetCount ?? 0);
  if (Number.isFinite(explicit) && explicit > 0) {
    return explicit;
  }

  const combined = `${taskSpec.title} ${taskSpec.goal}`;
  if (/(?:^|\D)3(?:\D|$)|\u4e09\u6761/u.test(combined)) {
    return 3;
  }

  return 3;
}

function inferVisibleRowMinimum(taskSpec: TaskSpec): number {
  const explicit = Number((taskSpec.input as Record<string, unknown> | undefined)?.visibleRowMinimum ?? 0);
  if (Number.isFinite(explicit) && explicit > 0) {
    return explicit;
  }

  return inferTargetCount(taskSpec);
}

function wantsLinks(taskSpec: TaskSpec): boolean {
  const combined = [taskSpec.title, taskSpec.goal, taskSpec.expectedOutcome, taskSpec.expectedOutput]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return /\blink\b|href|url|\u94fe\u63a5/.test(combined);
}

function isLikelyNavigationText(value: string): boolean {
  const normalized = normalizeText(value);
  const lower = normalized.toLowerCase();
  if (!normalized) {
    return true;
  }

  if (/^(?:home|homepage|news|sports|finance|tech|ent|education|auto|house|travel|game|live|lottery)$/i.test(lower)) {
    return true;
  }

  return /^(?:\u7f51\u6613\u9996\u9875|\u8fdb\u5165\u5173\u6000\u7248|\u6ce8\u518c\u514d\u8d39\u90ae\u7bb1|\u90ae\u7bb1|vip|\u670d\u52a1)$/.test(
    normalized,
  );
}

function isLikelyNavigationHref(href: string | null): boolean {
  if (!href) {
    return false;
  }

  try {
    const url = new URL(href);
    const pathname = url.pathname.replace(/\/+/g, "/");
    if (/^(?:mail|vip|sports|money|tech|ent|edu|auto|house|travel|game)\.163\.com$/i.test(url.hostname)) {
      return true;
    }

    if (pathname === "/" || pathname === "") {
      return true;
    }

    if (/^\/[a-z0-9-]+\/?$/i.test(pathname) && !/article|news\/article/i.test(pathname)) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

function scoreCandidate(title: string, href: string | null, index: number, source: "link" | "text"): number {
  const normalizedTitle = normalizeText(title);
  const spaceCount = (normalizedTitle.match(/\s/g) ?? []).length;
  const punctuationBonus = /[?'!"\u2026]/u.test(normalizedTitle) ? 3 : 0;
  const lengthBonus = normalizedTitle.length >= 12 && normalizedTitle.length <= 42 ? 4 : 0;
  const chineseTitleBonus = /[\u4e00-\u9fff]/u.test(normalizedTitle) ? 2 : 0;
  const linkBonus = source === "link" ? 5 : 0;
  const hrefBonus = href ? 4 : 0;
  const articleHrefBonus = href && !isLikelyNavigationHref(href) ? 10 : 0;
  const navigationPenalty = isLikelyNavigationText(normalizedTitle) ? -40 : 0;
  const navigationHrefPenalty = href && isLikelyNavigationHref(href) ? -24 : 0;
  const denseMenuPenalty = spaceCount >= 5 ? -8 : 0;
  const earlyNoisePenalty = index < 6 && isLikelyNavigationText(normalizedTitle) ? -10 : 0;

  return (
    punctuationBonus +
    lengthBonus +
    chineseTitleBonus +
    linkBonus +
    hrefBonus +
    articleHrefBonus +
    navigationPenalty +
    navigationHrefPenalty +
    denseMenuPenalty +
    earlyNoisePenalty -
    index / 100
  );
}

function extractListingCandidates(perception: StructuredPerception): ListingCandidate[] {
  const candidates: ListingCandidate[] = [];

  const addCandidate = (title: string, href: string | null, index: number, source: "link" | "text") => {
    const normalizedTitle = normalizeText(title);
    if (!normalizedTitle || normalizedTitle.length < 10 || normalizedTitle.length > 120) {
      return;
    }
    if (isLikelyNavigationText(normalizedTitle)) {
      return;
    }

    candidates.push({
      title: normalizedTitle,
      href,
      score: scoreCandidate(normalizedTitle, href, index, source),
    });
  };

  (perception.linkSummaries ?? []).forEach((link, index) => {
    addCandidate(link.text, link.href || null, index, "link");
  });

  perception.visibleTextBlocks.forEach((rawText, index) => {
    const normalizedTitle = normalizeText(rawText);
    const matchingLink =
      (perception.linkSummaries ?? []).find((link) => normalizeText(link.text) === normalizedTitle)?.href ?? null;
    addCandidate(normalizedTitle, matchingLink, index, "text");
  });

  const deduped = new Map<string, ListingCandidate>();
  for (const candidate of candidates) {
    const key = candidate.href ? `${candidate.title}::${candidate.href}` : candidate.title;
    const previous = deduped.get(key);
    if (!previous || candidate.score > previous.score) {
      deduped.set(key, candidate);
    }
  }

  return Array.from(deduped.values())
    .sort((left, right) => right.score - left.score)
    .filter((candidate, index, all) => all.findIndex((entry) => entry.title === candidate.title) === index);
}

function buildOneLineSummary(title: string): string {
  const concise = title.length > 30 ? `${title.slice(0, 30)}...` : title;
  return `This item focuses on "${concise}".`;
}

function findColumnIndex(headers: string[], patterns: RegExp[]): number {
  return headers.findIndex((header) => patterns.some((pattern) => pattern.test(normalizeHeader(header))));
}

function resolveItemLink(perception: StructuredPerception, title: string): string | null {
  const normalizedTitle = normalizeText(title);
  const exact = (perception.linkSummaries ?? []).find((link) => normalizeText(link.text) === normalizedTitle);
  if (exact?.href) {
    return exact.href;
  }

  const fuzzy = (perception.linkSummaries ?? []).find((link) => {
    const normalizedLinkText = normalizeText(link.text);
    return normalizedLinkText.includes(normalizedTitle) || normalizedTitle.includes(normalizedLinkText);
  });

  return fuzzy?.href ?? null;
}

const BACKEND_PRODUCT_HEADER_PATTERNS = [
  /^product$/i,
  /product name/i,
  /title/i,
  /\u5546\u54c1|\u4ea7\u54c1|\u54c1\u540d|\u8425\u9500\u54c1\u540d/u,
];
const BACKEND_STATUS_HEADER_PATTERNS = [/^status$/i, /\u72b6\u6001/u];
const BACKEND_PRICE_HEADER_PATTERNS = [/^price$/i, /\u4ef7\u683c|\u91d1\u989d/u];
const BACKEND_UPDATED_HEADER_PATTERNS = [/^updated$/i, /publish/i, /date/i, /\u65f6\u95f4|\u66f4\u65b0|\u53d1\u5e03/u];

function buildBackendProductListOutcome(
  taskSpec: TaskSpec,
  perception: StructuredPerception,
  input?: Record<string, unknown>,
): DeterministicListingOutcome | null {
  const requestedPageKind = resolveRequestedPageKind(taskSpec, input);
  if (requestedPageKind !== "backend_product_list" && !isBackendProductListTask(taskSpec)) {
    return null;
  }

  const normalizedBackendTable = [...(perception.tableSummaries ?? [])]
    .map((entry) => ({
      entry,
      productIndex: findColumnIndex(entry.headers, BACKEND_PRODUCT_HEADER_PATTERNS),
      statusIndex: findColumnIndex(entry.headers, BACKEND_STATUS_HEADER_PATTERNS),
      priceIndex: findColumnIndex(entry.headers, BACKEND_PRICE_HEADER_PATTERNS),
      updatedIndex: findColumnIndex(entry.headers, BACKEND_UPDATED_HEADER_PATTERNS),
    }))
    .find((candidate) => candidate.productIndex >= 0 && (candidate.statusIndex >= 0 || candidate.priceIndex >= 0));

  const table = normalizedBackendTable;
  if (!table) {
    return null;
  }

  const targetCount = inferTargetCount(taskSpec);
  const visibleRowCount = Math.max(table.entry.rowCount, table.entry.rows.length);
  const items = table.entry.rows
    .slice(0, targetCount)
    .map((row) => {
      const title = normalizeText(row[table.productIndex] ?? "");
      if (!title) {
        return null;
      }

      const status = table.statusIndex >= 0 ? normalizeText(row[table.statusIndex] ?? "") : "";
      const price = table.priceIndex >= 0 ? normalizeText(row[table.priceIndex] ?? "") : "";
      const updated = table.updatedIndex >= 0 ? normalizeText(row[table.updatedIndex] ?? "") : "";
      const summaryParts = [
        status ? `status: ${status}` : null,
        price ? `price: ${price}` : null,
        updated ? `updated: ${updated}` : null,
      ].filter((part): part is string => Boolean(part));

      return {
        title,
        href: resolveItemLink(perception, title),
        summary: `${summaryParts.join("; ")}.`,
      } satisfies ListingSummaryItem;
    })
    .filter((item): item is ListingSummaryItem => item !== null && item.summary.length > 1);

  if (items.length < Math.min(targetCount, inferVisibleRowMinimum(taskSpec))) {
    return null;
  }

  return {
    pageKind: "backend_product_list",
    pageLabel: resolveRequestedPageLabel(taskSpec, input),
    items,
    finalSummary: `Detected backend product list page with ${visibleRowCount} visible product rows. Columns: ${table.entry.headers.join(", ")}. Read-only only; no write actions were executed.`,
    visibleRowCount,
    columnHeaders: table.entry.headers,
  };
}

const OPERATIONAL_LIST_PAGE_KINDS = new Set(["seller_trade_list", "seller_message_list"]);
const OPERATIONAL_TITLE_HEADER_PATTERNS = [/title/i, /name/i, /buyer/i, /product/i, /日期/u, /国家/u, /买家/u, /产品/u];
const OPERATIONAL_STATUS_HEADER_PATTERNS = [/^status$/i, /\u72b6\u6001/u];
const OPERATIONAL_TIME_HEADER_PATTERNS = [/date/i, /time/i, /\u65e5\u671f|\u65f6\u95f4/u];
const OPERATIONAL_OWNER_HEADER_PATTERNS = [/owner/i, /person/i, /\u8d1f\u8d23\u4eba/u];
const OPERATIONAL_AMOUNT_HEADER_PATTERNS = [/amount/i, /stage/i, /country/i, /\u91d1\u989d|\u9636\u6bb5|\u56fd\u5bb6|\u5730\u533a/u];
const OPERATIONAL_ACTION_HEADER_PATTERNS = [/action/i, /\u64cd\u4f5c/u];

function isAlibabaOperationalListTask(taskSpec: TaskSpec): boolean {
  const combined = [
    taskSpec.title,
    taskSpec.goal,
    taskSpec.expectedOutcome,
    taskSpec.expectedOutput ?? "",
    taskSpec.startUrl,
    ...(taskSpec.constraints ?? []),
  ]
    .join(" ")
    .toLowerCase();

  const pageKind =
    typeof (taskSpec.input as Record<string, unknown> | undefined)?.pageKind === "string"
      ? String((taskSpec.input as Record<string, unknown>).pageKind).trim()
      : "";
  const expectedPageType =
    typeof (taskSpec.input as Record<string, unknown> | undefined)?.expectedPageType === "string"
      ? String((taskSpec.input as Record<string, unknown>).expectedPageType).trim()
      : "";

  return (
    OPERATIONAL_LIST_PAGE_KINDS.has(pageKind) ||
    expectedPageType === "alibaba_operational_list" ||
    /biz\.alibaba\.com|message\.alibaba\.com|\u4ea4\u6613\u7ba1\u7406|\u5546\u673a\u6c9f\u901a|\u8ba2\u5355|\u8be2\u76d8|\u5546\u673a/.test(
      combined,
    )
  );
}

function selectOperationalListTable(
  taskSpec: TaskSpec,
  perception: StructuredPerception,
  requestedPageKind: string | null,
): {
  entry: StructuredPerception["tableSummaries"][number];
  titleIndex: number;
  statusIndex: number;
  timeIndex: number;
  ownerIndex: number;
  amountIndex: number;
  actionIndex: number;
} | null {
  if (!isAlibabaOperationalListTask(taskSpec)) {
    return null;
  }

  const candidates = [...(perception.tableSummaries ?? [])]
    .map((entry) => ({
      entry,
      titleIndex: findColumnIndex(entry.headers, OPERATIONAL_TITLE_HEADER_PATTERNS),
      statusIndex: findColumnIndex(entry.headers, OPERATIONAL_STATUS_HEADER_PATTERNS),
      timeIndex: findColumnIndex(entry.headers, OPERATIONAL_TIME_HEADER_PATTERNS),
      ownerIndex: findColumnIndex(entry.headers, OPERATIONAL_OWNER_HEADER_PATTERNS),
      amountIndex: findColumnIndex(entry.headers, OPERATIONAL_AMOUNT_HEADER_PATTERNS),
      actionIndex: findColumnIndex(entry.headers, OPERATIONAL_ACTION_HEADER_PATTERNS),
    }))
    .filter((candidate) => candidate.entry.rows.length > 0)
    .sort((left, right) => right.entry.rows.length - left.entry.rows.length);

  return (
    candidates.find((candidate) => candidate.titleIndex >= 0 && candidate.entry.headers.length >= 3) ??
    candidates.find(
      (candidate) =>
        requestedPageKind === "seller_trade_list" &&
        (candidate.amountIndex >= 0 || candidate.statusIndex >= 0) &&
        candidate.entry.headers.length >= 3,
    ) ??
    candidates.find(
      (candidate) =>
        requestedPageKind === "seller_message_list" &&
        (candidate.timeIndex >= 0 || candidate.statusIndex >= 0) &&
        candidate.entry.headers.length >= 3,
    ) ??
    null
  );
}

function buildAlibabaOperationalListOutcome(
  taskSpec: TaskSpec,
  perception: StructuredPerception,
  input?: Record<string, unknown>,
): DeterministicListingOutcome | null {
  const requestedPageKind = resolveRequestedPageKind(taskSpec, input);
  if (requestedPageKind !== null && !OPERATIONAL_LIST_PAGE_KINDS.has(requestedPageKind)) {
    return null;
  }

  const table = selectOperationalListTable(taskSpec, perception, requestedPageKind);
  if (!table) {
    return null;
  }

  const targetCount = inferTargetCount(taskSpec);
  const visibleRowMinimum = inferVisibleRowMinimum(taskSpec);
  const visibleRowCount = Math.max(table.entry.rowCount, table.entry.rows.length);
  const items = table.entry.rows
    .slice(0, targetCount)
    .map((row) => {
      const title =
        normalizeText(row[table.titleIndex] ?? "") ||
        normalizeText(row.find((cell) => normalizeText(cell).length > 0) ?? "");
      if (!title) {
        return null;
      }

      const subjectCandidate = row.find(
        (cell, index) => index !== table.titleIndex && normalizeText(cell).length > 0,
      );
      const status = table.statusIndex >= 0 ? normalizeText(row[table.statusIndex] ?? "") : "";
      const time = table.timeIndex >= 0 ? normalizeText(row[table.timeIndex] ?? "") : "";
      const owner = table.ownerIndex >= 0 ? normalizeText(row[table.ownerIndex] ?? "") : "";
      const amountOrStage = table.amountIndex >= 0 ? normalizeText(row[table.amountIndex] ?? "") : "";
      const actionSummary = table.actionIndex >= 0 ? normalizeText(row[table.actionIndex] ?? "") : "";
      const summaryParts = [
        subjectCandidate ? `subject: ${normalizeText(subjectCandidate)}` : null,
        status ? `status: ${status}` : null,
        time ? `time: ${time}` : null,
        owner ? `owner: ${owner}` : null,
        amountOrStage ? `amount/stage: ${amountOrStage}` : null,
        actionSummary ? `action: ${actionSummary}` : null,
      ].filter((part): part is string => Boolean(part));

      return {
        title,
        href: resolveItemLink(perception, title),
        summary: `${summaryParts.join("; ")}.`,
      } satisfies ListingSummaryItem;
    })
    .filter((item): item is ListingSummaryItem => item !== null && item.summary.length > 1);

  if (items.length < Math.min(targetCount, visibleRowMinimum)) {
    return null;
  }

  const pageLabel = resolveRequestedPageLabel(taskSpec, input);
  const pageKind =
    requestedPageKind === "seller_trade_list" || requestedPageKind === "seller_message_list"
      ? requestedPageKind
      : "alibaba_operational_list";
  return {
    pageKind,
    pageLabel,
    items,
    finalSummary: `Detected ${pageLabel ?? "Alibaba operational list"} with ${visibleRowCount} visible records. Columns: ${table.entry.headers.join(", ")}. Read-only only; no write actions were executed.`,
    visibleRowCount,
    columnHeaders: table.entry.headers,
  };
}

function collectPerceptionFragments(perception: StructuredPerception): string[] {
  return [
    ...perception.domSummary,
    ...perception.visibleTextBlocks,
    ...perception.tableSummaries.flatMap((table) => [table.headers.join(" "), ...table.rows.map((row) => row.join(" "))]),
  ]
    .map((value) => normalizeText(value))
    .filter(Boolean);
}

function extractMetricFromFragments(
  fragments: string[],
  label: string,
  pattern: RegExp,
  trendPattern?: RegExp,
): DashboardMetric | null {
  for (const fragment of fragments) {
    const match = fragment.match(pattern);
    if (!match?.[1]) {
      continue;
    }

    const trendMatch = trendPattern ? fragment.match(trendPattern) : null;
    return {
      label,
      value: normalizeText(match[1]),
      trend: trendMatch?.[1] ? normalizeText(trendMatch[1]) : null,
    };
  }

  return null;
}

function buildSellerHomeDashboardOutcome(
  taskSpec: TaskSpec,
  perception: StructuredPerception,
  input?: Record<string, unknown>,
): DeterministicListingOutcome | null {
  const requestedPageKind = resolveRequestedPageKind(taskSpec, input);
  if (requestedPageKind !== "seller_home_dashboard") {
    return null;
  }

  const fragments = collectPerceptionFragments(perception);
  const metrics = [
    extractMetricFromFragments(
      fragments,
      "\u8fd17\u65e5\u5168\u5e97\u66dd\u5149",
      /\u8fd17\u65e5\u5168\u5e97\u66dd\u5149(?:\u4ec5)?\s*([0-9,]+)/u,
      /\u540c\u884c\u5747\u503c\s*([0-9,]+)/u,
    ),
    extractMetricFromFragments(fragments, "\u5ba1\u6838\u4e0d\u901a\u8fc7\u4ea7\u54c1", /\u5ba1\u6838\u4e0d\u901a\u8fc7\u4ea7\u54c1\s*([0-9]+)/u),
    extractMetricFromFragments(fragments, "\u4f18\u5316\u63a8\u8350\u5546\u54c1", /\u4f18\u5316\s*([0-9]+)\s*\u4e2a\u63a8\u8350\u5546\u54c1/u),
    extractMetricFromFragments(fragments, "\u6253\u9020\u4f18\u7206\u54c1", /\u6253\u9020\s*([0-9]+)\s*\u4e2a\u4f18\u7206\u54c1/u),
    extractMetricFromFragments(fragments, "\u4ea7\u54c1\u5173\u952e\u8bcd\u5f85\u4f18\u5316", /\u4ea7\u54c1\u5173\u952e\u8bcd\u5f85\u4f18\u5316\s*([0-9]+)/u),
  ].filter((metric): metric is DashboardMetric => metric !== null);

  const keySignals = fragments.filter((fragment) =>
    /\u5168\u5e97\u66dd\u5149|\u63a8\u8350\u5546\u54c1|\u4f18\u7206\u54c1|\u5ba1\u6838\u4e0d\u901a\u8fc7\u4ea7\u54c1|\u5173\u952e\u8bcd\u5f85\u4f18\u5316/u.test(
      fragment,
    ),
  );

  if (metrics.length < 1 && keySignals.length < 2) {
    return null;
  }

  return {
    pageKind: "seller_home_dashboard",
    pageLabel: resolveRequestedPageLabel(taskSpec, input),
    items: [],
    finalSummary:
      "Captured seller home dashboard signals including store exposure warnings and optimization recommendations. Read-only only; no write actions were executed.",
    metrics,
    keySignals: keySignals.slice(0, 6),
  };
}

function buildSellerDataDashboardOutcome(
  taskSpec: TaskSpec,
  perception: StructuredPerception,
  input?: Record<string, unknown>,
): DeterministicListingOutcome | null {
  const requestedPageKind = resolveRequestedPageKind(taskSpec, input);
  if (requestedPageKind !== "seller_data_dashboard") {
    return null;
  }

  const fragments = collectPerceptionFragments(perception);
  const metrics = [
    extractMetricFromFragments(fragments, "\u5168\u5e97\u66dd\u5149\u6b21\u6570", /\u5168\u5e97\u66dd\u5149\u6b21\u6570\s*([0-9,]+)/u, /\u8f83(?:\u4e0a\u5468|\u6628\u65e5)[:\uff1a]?\s*([+\-0-9.%]+)/u),
    extractMetricFromFragments(fragments, "\u5168\u5e97\u70b9\u51fb\u6b21\u6570", /\u5168\u5e97\u70b9\u51fb\u6b21\u6570\s*([0-9,]+)/u, /\u8f83(?:\u4e0a\u5468|\u6628\u65e5)[:\uff1a]?\s*([+\-0-9.%]+)/u),
    extractMetricFromFragments(fragments, "\u5e97\u94fa\u8bbf\u95ee\u4eba\u6570", /\u5e97\u94fa\u8bbf\u95ee\u4eba\u6570\s*([0-9,]+)/u, /\u8f83(?:\u4e0a\u5468|\u6628\u65e5)[:\uff1a]?\s*([+\-0-9.%]+)/u),
    extractMetricFromFragments(fragments, "\u5546\u673a\u91cf", /\u5546\u673a\u91cf\s*([0-9,]+)/u, /\u8f83(?:\u4e0a\u5468|\u6628\u65e5)[:\uff1a]?\s*([+\-0-9.%]+)/u),
    extractMetricFromFragments(fragments, "\u641c\u7d22\u66dd\u5149\u6b21\u6570", /\u641c\u7d22\u66dd\u5149\u6b21\u6570\s*([0-9,]+)/u, /\u8f83(?:\u4e0a\u5468|\u6628\u65e5)[:\uff1a]?\s*([+\-0-9.%]+)/u),
    extractMetricFromFragments(fragments, "\u641c\u7d22\u70b9\u51fb\u6b21\u6570", /\u641c\u7d22\u70b9\u51fb\u6b21\u6570\s*([0-9,]+)/u, /\u8f83(?:\u4e0a\u5468|\u6628\u65e5)[:\uff1a]?\s*([+\-0-9.%]+)/u),
    extractMetricFromFragments(fragments, "\u53ca\u65f6\u56de\u590d\u7387", /\u53ca\u65f6\u56de\u590d\u7387\s*([0-9.]+%)/u),
    extractMetricFromFragments(fragments, "\u6781\u901f\u56de\u590d\u7387", /\u6781\u901f\u56de\u590d\u7387\s*([0-9.]+%)/u),
    extractMetricFromFragments(fragments, "\u5e73\u5747\u56de\u590d\u65f6\u957f", /\u5e73\u5747\u56de\u590d\u65f6\u957f\s*([0-9.]+)/u),
  ].filter((metric): metric is DashboardMetric => metric !== null);

  const keySignals = fragments.filter((fragment) =>
    /\u56fd\u5bb6\u53ca\u5730\u533aTOP10|\u641c\u7d22\u66dd\u5149\u6b21\u6570|\u641c\u7d22\u70b9\u51fb\u6b21\u6570|\u56de\u590d\u7387|\u5546\u673a\u91cf|\u8bbf\u95ee\u4eba\u6570/u.test(
      fragment,
    ),
  );

  if (metrics.length < 3 && keySignals.length < 2) {
    return null;
  }

  return {
    pageKind: "seller_data_dashboard",
    pageLabel: resolveRequestedPageLabel(taskSpec, input),
    items: [],
    finalSummary:
      "Captured seller data dashboard metrics including exposure, clicks, visitors, and response quality. Read-only only; no write actions were executed.",
    metrics,
    keySignals: keySignals.slice(0, 6),
  };
}

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&nbsp;/gi, " ");
}

function normalizeArticleTitle(value: string): string {
  const normalized = normalizeText(decodeHtmlEntities(value));
  return normalized.replace(/\s*[-|_]\s*(?:\u7f51\u6613.*|NetEase.*)$/iu, "").trim();
}

function normalizeArticleSummary(value: string): string {
  const normalized = normalizeText(decodeHtmlEntities(value));
  return normalized.length > 140 ? `${normalized.slice(0, 140)}...` : normalized;
}

function extractMetaContent(html: string, matcher: RegExp): string | null {
  const match = html.match(matcher);
  return typeof match?.[1] === "string" && match[1].trim().length > 0 ? match[1].trim() : null;
}

function resolveCharsetLabel(contentType: string | null, buffer: Buffer): string {
  const headerCharset = contentType?.match(/charset=([^;]+)/i)?.[1]?.trim().toLowerCase() ?? null;
  if (headerCharset) {
    return headerCharset === "gbk" || headerCharset === "gb2312" ? "gb18030" : headerCharset;
  }

  const headSnippet = buffer.subarray(0, Math.min(buffer.length, 4096)).toString("latin1");
  const metaCharset =
    headSnippet.match(/<meta[^>]+charset=["']?\s*([a-z0-9_-]+)/i)?.[1]?.trim().toLowerCase() ??
    headSnippet.match(/<meta[^>]+content=["'][^"']*charset=([a-z0-9_-]+)/i)?.[1]?.trim().toLowerCase() ??
    null;

  if (metaCharset) {
    return metaCharset === "gbk" || metaCharset === "gb2312" ? "gb18030" : metaCharset;
  }

  return "utf-8";
}

function decodeHtmlBuffer(buffer: Buffer, contentType: string | null): string {
  const charset = resolveCharsetLabel(contentType, buffer);
  try {
    return new TextDecoder(charset).decode(buffer);
  } catch {
    return new TextDecoder("utf-8").decode(buffer);
  }
}

async function fetchArticleMetadata(href: string): Promise<ArticleMetadata | null> {
  try {
    const response = await fetch(href, {
      redirect: "follow",
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      return null;
    }

    const htmlBuffer = Buffer.from(await response.arrayBuffer());
    const html = decodeHtmlBuffer(htmlBuffer, response.headers.get("content-type"));
    const title =
      extractMetaContent(html, /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/iu) ??
      extractMetaContent(html, /<title>([^<]+)<\/title>/iu);
    const summary =
      extractMetaContent(html, /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/iu) ??
      extractMetaContent(html, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/iu);

    return {
      title: title ? normalizeArticleTitle(title) : null,
      summary: summary ? normalizeArticleSummary(summary) : null,
    };
  } catch {
    return null;
  }
}

export async function enrichListingItemsWithLinkedMetadata(
  taskSpec: TaskSpec,
  items: ListingSummaryItem[] | null,
): Promise<ListingSummaryItem[] | null> {
  if (!items || items.length === 0 || !isContentOrListingTask(taskSpec) || isBackendProductListTask(taskSpec)) {
    return items;
  }

  const enriched = await Promise.all(
    items.map(async (item) => {
      if (!item.href) {
        return item;
      }

      const metadata = await fetchArticleMetadata(item.href);
      if (!metadata) {
        return item;
      }

      return {
        title: metadata.title && metadata.title.length > 0 ? metadata.title : item.title,
        href: item.href,
        summary: metadata.summary && metadata.summary.length > 0 ? metadata.summary : item.summary,
      };
    }),
  );

  return enriched;
}

function formatListingSummary(items: ListingSummaryItem[], introLine?: string): string {
  const lines = items.map((item, index) =>
    [
      `${index + 1}. title: ${item.title}`,
      `   link: ${item.href ?? "No stable visible link extracted from current page perception."}`,
      `   summary: ${item.summary}`,
    ].join("\n"),
  );

  return `${introLine ?? `Captured ${items.length} visible listing items:`}\n\n${lines.join("\n\n")}`;
}

function formatDashboardSummary(outcome: DeterministicListingOutcome): string {
  return [
    outcome.finalSummary,
    ...(outcome.metrics ?? []).map(
      (metric) => `- metric: ${metric.label} = ${metric.value}${metric.trend ? ` (${metric.trend})` : ""}`,
    ),
    ...(outcome.keySignals ?? []).map((signal) => `- signal: ${signal}`),
  ].join("\n");
}

function buildDeterministicListingOutcome(
  taskSpec: TaskSpec,
  perception: StructuredPerception,
  input?: Record<string, unknown>,
): DeterministicListingOutcome | null {
  const sellerHomeOutcome = buildSellerHomeDashboardOutcome(taskSpec, perception, input);
  if (sellerHomeOutcome) {
    return sellerHomeOutcome;
  }

  const sellerDataOutcome = buildSellerDataDashboardOutcome(taskSpec, perception, input);
  if (sellerDataOutcome) {
    return sellerDataOutcome;
  }

  const backendOutcome = buildBackendProductListOutcome(taskSpec, perception, input);
  if (backendOutcome) {
    return backendOutcome;
  }

  const operationalListOutcome = buildAlibabaOperationalListOutcome(taskSpec, perception, input);
  if (operationalListOutcome) {
    return operationalListOutcome;
  }

  if (!isContentOrListingTask(taskSpec) && !hasStructuredListingHints(taskSpec)) {
    return null;
  }

  const targetCount = inferTargetCount(taskSpec);
  const requiresLinks = wantsLinks(taskSpec);
  const allCandidates = extractListingCandidates(perception);
  const candidates = (requiresLinks ? allCandidates.filter((candidate) => Boolean(candidate.href)) : allCandidates).slice(
    0,
    targetCount,
  );
  if (candidates.length < targetCount) {
    return null;
  }

  return {
    pageKind: "content_listing",
    items: candidates.map((candidate) => ({
      title: candidate.title,
      href: candidate.href,
      summary: buildOneLineSummary(candidate.title),
    })),
    finalSummary: `Captured ${candidates.length} visible listing items with title, link, and summary.`,
  };
}

export function buildDeterministicListingResults(
  taskSpec: TaskSpec,
  perception: StructuredPerception,
): ListingSummaryItem[] | null {
  return buildDeterministicListingOutcome(taskSpec, perception)?.items ?? null;
}

export function buildDeterministicListingSummary(taskSpec: TaskSpec, perception: StructuredPerception): string | null {
  const outcome = buildDeterministicListingOutcome(taskSpec, perception);
  if (!outcome) {
    return null;
  }

  if (outcome.pageKind === "seller_home_dashboard" || outcome.pageKind === "seller_data_dashboard") {
    return formatDashboardSummary(outcome);
  }

  return formatListingSummary(
    outcome.items,
    outcome.pageKind === "backend_product_list"
      ? [
          "Detected backend product list page.",
          `Visible product rows: ${outcome.visibleRowCount ?? outcome.items.length}.`,
          `Columns: ${(outcome.columnHeaders ?? []).join(", ")}.`,
          "Read-only only. No write actions were executed.",
        ].join(" ")
      : `Captured ${outcome.items.length} visible listing items:`,
  );
}

export const summarizeFindingsSkill: SkillDefinition = {
  skillName: "summarize_findings",
  description: "Summarize the latest structured findings.",
  inputSchema: z.object({}).passthrough(),
  outputSchema: actionResultSchema,
  riskLevel: "read_only",
  readOnly: true,
  retryPolicy: { maxAttempts: 1 },
  async execute(_input, context) {
    const startedAtMs = Date.now();
    try {
      const perception =
        context.state.lastPerception ??
        (await withBrowserSpan(
          context,
          "summarize_findings",
          "observe",
          { instruction: "Summarize findings." },
          () => context.worker.observe("Summarize findings."),
        ));

      const currentStepInput = context.state.currentStep?.input ?? {};
      const deterministicOutcome = buildDeterministicListingOutcome(context.state.taskSpec, perception, currentStepInput);
      const rawDeterministicItems = deterministicOutcome?.items ?? null;
      const deterministicItems = await enrichListingItemsWithLinkedMetadata(context.state.taskSpec, rawDeterministicItems);
      const verifierFacingItems =
        rawDeterministicItems &&
        deterministicItems &&
        rawDeterministicItems.length === deterministicItems.length
          ? rawDeterministicItems.map((item, index) => ({
              title: item.title,
              href: item.href,
              summary: deterministicItems[index]?.summary ?? item.summary,
            }))
          : deterministicItems;

      const deterministicSummary =
        deterministicOutcome?.pageKind === "seller_home_dashboard" || deterministicOutcome?.pageKind === "seller_data_dashboard"
          ? formatDashboardSummary({
              ...deterministicOutcome,
              items: verifierFacingItems ?? [],
            })
          : verifierFacingItems && verifierFacingItems.length > 0
            ? formatListingSummary(
                verifierFacingItems,
                deterministicOutcome?.pageKind === "backend_product_list"
                  ? [
                      "Detected backend product list page.",
                      `Visible product rows: ${deterministicOutcome.visibleRowCount ?? verifierFacingItems.length}.`,
                      `Columns: ${(deterministicOutcome.columnHeaders ?? []).join(", ")}.`,
                      "Read-only only. No write actions were executed.",
                    ].join(" ")
                  : `Captured ${verifierFacingItems.length} visible listing items:`,
              )
            : null;

      const summary =
        deterministicSummary ??
        (await context.gateway.invokeText({
          role: "browser_assist_model",
          messages: [
            { role: "system", content: "Return plain text only." },
            { role: "user", content: buildBrowserAssistPrompt(context.state, perception) },
          ],
          metadata: {
            taskId: context.state.taskId,
            runId: context.state.runId,
            stepId: context.state.currentStep?.stepId,
            nodeName: "execute_skill",
            skillName: "summarize_findings",
            promptVersion: context.config.langfuse.promptVersion,
          },
          fallbackValue: () => buildMockBrowserAssistSummary(perception),
        }));

      return buildActionResult(
        context.state,
        "summarize_findings",
        summary,
        {
          summary,
          items: deterministicItems ?? undefined,
          perception,
          pageKind: deterministicOutcome?.pageKind,
          pageLabel: resolveRequestedPageLabel(context.state.taskSpec, currentStepInput) ?? deterministicOutcome?.pageLabel,
          visibleRowCount: deterministicOutcome?.visibleRowCount,
          columnHeaders: deterministicOutcome?.columnHeaders,
          finalSummary: deterministicOutcome?.finalSummary,
          metrics: deterministicOutcome?.metrics,
          keySignals: deterministicOutcome?.keySignals,
        },
        [],
        startedAtMs,
      );
    } catch (error) {
      return buildFailedActionResult(context.state, "summarize_findings", error as Error, startedAtMs);
    }
  },
};
