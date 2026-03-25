import path from "node:path";
import { promises as fs } from "node:fs";

import { launchBrowserSession } from "@browser-brain/browser-worker";
import type { BrainConfig } from "@browser-brain/shared";

import {
  DEFAULT_ALIBABA_PRODUCT_LIST_URL,
  DEFAULT_ALIBABA_PROFILE_ID,
  type AlibabaRealReadonlyOptions,
} from "./alibaba_real_readonly";

const PAGE_SIZE_TRIGGER_SELECTORS = [".next-pagination-size-selector-btn", "button.next-pagination-size-selector-btn"];
const PAGE_SIZE_OPTION_SELECTORS = [".next-menu-item", ".next-select-menu-item", "[role='option']"];
const NEXT_PAGE_SELECTORS = [
  ".next-pagination-item.next-next:not(.next-disabled)",
  "button.next-pagination-item.next-next:not(.next-disabled)",
  "[aria-label='Next Page']",
  ".next-pagination-list .next-next:not(.next-disabled)",
];

export interface AlibabaProductCenterReadonlyItem {
  itemId: string | null;
  title: string;
  imageUrl: string | null;
  modelGroup: string | null;
  productType: string | null;
  price: string | null;
  owner: string | null;
  updatedAt: string | null;
  status: string | null;
  monthlyExposure: string | null;
  href: string | null;
  summary: string;
}

export interface AlibabaProductCenterFullReadonlyReport {
  generatedAt: string;
  profileId: string;
  accountId?: string;
  targetUrl: string;
  finalUrl: string;
  totalProductCount: number;
  pageSize: number;
  pageCount: number;
  scannedPageCount: number;
  scannedItemCount: number;
  previewItems: AlibabaProductCenterReadonlyItem[];
  items: AlibabaProductCenterReadonlyItem[];
  businessMeaning: string;
  listReadSummary: string;
  readableFields: string[];
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

function parseInteger(value: string | null | undefined): number | null {
  const digits = normalizeText(value).replace(/[^\d]/g, "");
  if (!digits) return null;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function extractTotalProductCount(text: string): number | null {
  const patterns = [/共\s*(\d+)\s*个?/, /全部\s*\((\d+)\)/, /All\s*\((\d+)\)/i];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match) continue;
    const parsed = Number.parseInt(match[1] ?? "", 10);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
}

function extractPaginationInfo(text: string): { currentPage: number; pageCount: number } | null {
  const match = text.match(/(\d+)\s*\/\s*(\d+)/);
  if (!match) return null;
  const currentPage = Number.parseInt(match[1] ?? "", 10);
  const pageCount = Number.parseInt(match[2] ?? "", 10);
  if (!Number.isFinite(currentPage) || !Number.isFinite(pageCount)) {
    return null;
  }
  return { currentPage, pageCount };
}

function buildModelGroup(model: string | null, group: string | null): string | null {
  const fragments = [model ? `型号: ${model}` : null, group ? `分组: ${group}` : null].filter(Boolean);
  return fragments.length > 0 ? fragments.join(" | ") : null;
}

function buildItemSummary(item: Omit<AlibabaProductCenterReadonlyItem, "summary">): string {
  const fragments = [
    item.modelGroup,
    item.productType ? `type ${item.productType}` : null,
    item.price ? `price ${item.price}` : null,
    item.owner ? `owner ${item.owner}` : null,
    item.updatedAt ? `updated ${item.updatedAt}` : null,
    item.status ? `status ${item.status}` : null,
    item.monthlyExposure ? `exposure ${item.monthlyExposure}` : null,
  ].filter(Boolean);
  return fragments.join(" | ") || "Readable product list row captured from Alibaba seller center.";
}

function parseProductInfo(text: string): {
  itemId: string | null;
  title: string;
  modelGroup: string | null;
} {
  const rawLines = String(text)
    .split(/\r?\n+/)
    .map((line) => normalizeText(line))
    .filter(Boolean);
  const normalized = rawLines.join(" ");
  const title =
    rawLines
      .find((line) => line && line !== "视频" && !line.startsWith("型号:") && !line.startsWith("分组:") && !/^ID[:：]?/i.test(line)) ??
    normalized;
  const itemId = normalized.match(/ID[:：]?\s*(\d+)/i)?.[1] ?? null;
  const model = normalized.match(/型号[:：]?\s*([^\s]+)/i)?.[1] ?? null;
  const group = normalized.match(/分组[:：]?\s*([^\n]+?)(?:\s+ID[:：]|\s*$)/i)?.[1]?.trim() ?? null;
  return {
    itemId,
    title: normalizeText(title),
    modelGroup: buildModelGroup(model, group),
  };
}

function buildNextPageUrl(currentUrl: string, nextPage: number, pageSize: number): string | null {
  try {
    const url = new URL(currentUrl);
    const match = url.hash.match(/(#\/product\/all\/)(\d+)-(\d+)(\/.*)$/);
    if (!match) {
      return null;
    }
    const currentPageSize = Number.parseInt(match[3] ?? "", 10);
    const suffix = match[4] ?? "";
    const resolvedPageSize = Number.isFinite(currentPageSize) ? currentPageSize : pageSize;
    url.hash = `${match[1]}${nextPage}-${resolvedPageSize}${suffix}`;
    return url.toString();
  } catch {
    return null;
  }
}

async function readPaginationText(page: Awaited<ReturnType<typeof launchBrowserSession>>["page"]): Promise<string> {
  for (const selector of [".next-pagination", ".next-pagination-pages", "[class*=pagination]"]) {
    const text = normalizeText(await page.locator(selector).first().innerText().catch(() => ""));
    if (text) {
      return text;
    }
  }
  return normalizeText(await page.locator("body").innerText().catch(() => ""));
}

async function ensurePageSize(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  targetSize: "50" | "30" = "50",
): Promise<number> {
  const trigger = page.locator(PAGE_SIZE_TRIGGER_SELECTORS.join(", ")).first();
  const hasTrigger = (await trigger.count().catch(() => 0)) > 0;
  if (!hasTrigger) {
    return 10;
  }

  await trigger.click().catch(() => undefined);
  await page.waitForTimeout(800);

  const options = page.locator(PAGE_SIZE_OPTION_SELECTORS.join(", "));
  const optionCount = await options.count().catch(() => 0);
  for (let index = 0; index < optionCount; index += 1) {
    const option = options.nth(index);
    const text = normalizeText(await option.innerText().catch(() => ""));
    if (text === targetSize || text.includes(targetSize)) {
      await option.click().catch(() => undefined);
      await page.waitForTimeout(1800);
      break;
    }
  }

  const finalUrl = page.url();
  if (finalUrl.includes("size=50") || finalUrl.includes("-50/")) return 50;
  if (finalUrl.includes("size=30") || finalUrl.includes("-30/")) return 30;
  return 10;
}

async function goToNextPage(page: Awaited<ReturnType<typeof launchBrowserSession>>["page"]): Promise<boolean> {
  const beforeUrl = page.url();
  const beforeInfo = extractPaginationInfo(await readPaginationText(page));
  for (const selector of NEXT_PAGE_SELECTORS) {
    const next = page.locator(selector).first();
    const count = await next.count().catch(() => 0);
    if (count <= 0) continue;
    const beforeText = await readPaginationText(page);
    await next.click().catch(() => undefined);
    await page.waitForTimeout(2200);
    const afterText = await readPaginationText(page);
    if (beforeText !== afterText) {
      return true;
    }
  }

  const nextPageUrl =
    beforeInfo?.currentPage && beforeInfo.pageCount && beforeInfo.currentPage < beforeInfo.pageCount
      ? buildNextPageUrl(beforeUrl, beforeInfo.currentPage + 1, 10)
      : null;
  if (nextPageUrl && nextPageUrl !== beforeUrl) {
    await page.goto(nextPageUrl, { waitUntil: "domcontentloaded" }).catch(() => undefined);
    await page.waitForTimeout(2200);
    if (page.url() !== beforeUrl) {
      return true;
    }
  }
  return false;
}

async function collectCurrentPageItems(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
): Promise<AlibabaProductCenterReadonlyItem[]> {
  const rows = page.locator(".list-item.table-wrapper");
  const rowCount = await rows.count().catch(() => 0);
  const items: AlibabaProductCenterReadonlyItem[] = [];

  for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
    const row = rows.nth(rowIndex);
    const cells = row.locator("[role='gridcell']");
    const cellCount = await cells.count().catch(() => 0);
    if (cellCount < 9) continue;

    const productCell = cells.nth(1);
    const productText = await productCell.innerText().catch(() => "");
    const parsedInfo = parseProductInfo(productText);
    if (!parsedInfo.title) continue;

    const imageNode = productCell.locator(".product-image img").first();
    const imageUrl =
      normalizeText(await imageNode.getAttribute("src").catch(() => "")) ||
      normalizeText(await imageNode.getAttribute("data-src").catch(() => "")) ||
      normalizeText(
        await imageNode
          .evaluate((node) => ((node as HTMLImageElement).currentSrc ?? "").trim())
          .catch(() => ""),
      ) ||
      null;
    const href =
      normalizeText(await productCell.locator("a[href]").first().getAttribute("href").catch(() => "")) || null;

    const itemBase = {
      itemId: parsedInfo.itemId,
      title: parsedInfo.title,
      imageUrl,
      modelGroup: parsedInfo.modelGroup,
      productType: normalizeText(await cells.nth(2).innerText().catch(() => "")) || null,
      price: normalizeText(await cells.nth(3).innerText().catch(() => "")) || null,
      owner: normalizeText(await cells.nth(4).innerText().catch(() => "")) || null,
      updatedAt: normalizeText(await cells.nth(5).innerText().catch(() => "")) || null,
      status: normalizeText(await cells.nth(7).innerText().catch(() => "")) || null,
      monthlyExposure: normalizeText(await cells.nth(8).innerText().catch(() => "")) || null,
      href,
    };

    items.push({
      ...itemBase,
      summary: buildItemSummary(itemBase),
    });
  }

  const dedup = new Map<string, AlibabaProductCenterReadonlyItem>();
  for (const item of items) {
    const key = item.itemId ?? item.title;
    if (!dedup.has(key)) {
      dedup.set(key, item);
    }
  }
  return [...dedup.values()];
}

export async function collectAlibabaProductCenterFullReadonly(
  config: BrainConfig,
  options: AlibabaRealReadonlyOptions = {},
): Promise<AlibabaProductCenterFullReadonlyReport> {
  const targetUrl = options.targetUrl ?? DEFAULT_ALIBABA_PRODUCT_LIST_URL;
  const profileId = options.profileId ?? DEFAULT_ALIBABA_PROFILE_ID;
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
      profileId,
      accountId: options.accountId,
      persistProfile: true,
      reuseCookies: true,
    },
  });

  try {
    const page = session.page;
    await page.setViewportSize({ width: 1800, height: 4200 });
    await page.goto(targetUrl, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(5000);

    const bodyText = normalizeText(await page.locator("body").innerText().catch(() => ""));
    const initialTotalProductCount = extractTotalProductCount(bodyText) ?? 0;
    const pageSize = await ensurePageSize(page, "50");
    const firstPagination = extractPaginationInfo(await readPaginationText(page));
    const estimatedPageCount =
      firstPagination?.pageCount ??
      (initialTotalProductCount > 0 ? Math.max(1, Math.ceil(initialTotalProductCount / Math.max(pageSize, 1))) : 1);

    const dedup = new Map<string, AlibabaProductCenterReadonlyItem>();
    let scannedPageCount = 0;
    let currentPage = firstPagination?.currentPage ?? 1;
    const maxPages = Math.max(estimatedPageCount, 1);

    for (let pageIndex = 0; pageIndex < maxPages; pageIndex += 1) {
      const items = await collectCurrentPageItems(page);
      for (const item of items) {
        const key = item.itemId ?? item.title;
        if (!dedup.has(key)) {
          dedup.set(key, item);
        }
      }

      scannedPageCount += 1;
      if (pageIndex >= maxPages - 1) break;

      const moved = await goToNextPage(page);
      if (!moved) break;

      const nextPagination = extractPaginationInfo(await readPaginationText(page));
      if (nextPagination && nextPagination.currentPage <= currentPage) {
        break;
      }
      currentPage = nextPagination?.currentPage ?? currentPage + 1;
    }

    const items = [...dedup.values()];
    const finalBodyText = normalizeText(await page.locator("body").innerText().catch(() => ""));
    const finalTotalProductCount = extractTotalProductCount(finalBodyText) ?? initialTotalProductCount;
    const resolvedTotal = Math.max(finalTotalProductCount, initialTotalProductCount, items.length);
    const imageCount = items.filter((item) => Boolean(item.imageUrl)).length;

    return {
      generatedAt: new Date().toISOString(),
      profileId,
      accountId: options.accountId,
      targetUrl,
      finalUrl: page.url(),
      totalProductCount: resolvedTotal,
      pageSize,
      pageCount: Math.max(estimatedPageCount, scannedPageCount),
      scannedPageCount,
      scannedItemCount: items.length,
      previewItems: items.slice(0, 20),
      items,
      businessMeaning: `Product list full readonly scan completed. Detected ${resolvedTotal} products and ${imageCount} real product images from Alibaba seller center.`,
      listReadSummary: `Scanned ${scannedPageCount} page(s) with page size ${pageSize} and collected ${items.length} structured product rows.`,
      readableFields: [
        "title",
        "itemId",
        "imageUrl",
        "modelGroup",
        "productType",
        "price",
        "owner",
        "updatedAt",
        "status",
        "monthlyExposure",
      ],
    };
  } finally {
    await session.close().catch(() => undefined);
  }
}

export async function writeAlibabaProductCenterFullReadonlyReport(
  reportsDir: string,
  report: AlibabaProductCenterFullReadonlyReport,
): Promise<{ jsonPath: string; markdownPath: string; latestJsonPath: string }> {
  await fs.mkdir(reportsDir, { recursive: true });
  const stamp = Date.now();
  const jsonPath = path.join(reportsDir, `alibaba-product-center-full-readonly-${stamp}.json`);
  const markdownPath = path.join(reportsDir, `alibaba-product-center-full-readonly-${stamp}.md`);
  const latestJsonPath = path.join(reportsDir, "alibaba-product-center-full-readonly-latest.json");

  await fs.writeFile(jsonPath, JSON.stringify(report, null, 2), "utf8");
  await fs.writeFile(latestJsonPath, JSON.stringify(report, null, 2), "utf8");
  await fs.writeFile(
    markdownPath,
    [
      "# Alibaba Product Center Full Readonly",
      "",
      `- generatedAt: ${report.generatedAt}`,
      `- targetUrl: ${report.targetUrl}`,
      `- totalProductCount: ${report.totalProductCount}`,
      `- pageSize: ${report.pageSize}`,
      `- pageCount: ${report.pageCount}`,
      `- scannedPageCount: ${report.scannedPageCount}`,
      `- scannedItemCount: ${report.scannedItemCount}`,
      `- businessMeaning: ${report.businessMeaning}`,
      `- listReadSummary: ${report.listReadSummary}`,
      "",
      "## Preview Items",
      ...report.previewItems.flatMap((item, index) => [
        `${index + 1}. ${item.title}`,
        `   - itemId: ${item.itemId ?? "n/a"}`,
        `   - imageUrl: ${item.imageUrl ?? "n/a"}`,
        `   - summary: ${item.summary}`,
      ]),
    ].join("\n"),
    "utf8",
  );

  return { jsonPath, markdownPath, latestJsonPath };
}
