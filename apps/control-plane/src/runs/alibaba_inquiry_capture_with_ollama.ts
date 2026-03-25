import path from "node:path";
import { promises as fs } from "node:fs";

import { launchBrowserSession } from "@browser-brain/browser-worker";
import type { BrainConfig } from "@browser-brain/shared";

import {
  DEFAULT_ALIBABA_MESSAGE_LIST_URL,
  DEFAULT_ALIBABA_PROFILE_ID,
  type AlibabaRealReadonlyOptions,
} from "./alibaba_real_readonly";

const INQUIRY_ROW_SELECTORS = [
  ".next-table-body tr",
  "tbody tr",
  "[role='rowgroup'] [role='row']",
  "[role='row'][data-row-key]",
  ".next-table-row",
];
const INQUIRY_HEADER_SELECTORS = [
  "thead th",
  ".next-table-header th",
  "[role='columnheader']",
];

export interface AlibabaInquiryReadonlyItem {
  rowIndex: number;
  title: string;
  buyer: string | null;
  status: string | null;
  time: string | null;
  owner: string | null;
  stageOrAmount: string | null;
  href: string | null;
  rawText: string;
  cells: string[];
  headerMap: Record<string, string>;
  summary: string;
}

export interface AlibabaInquiryOllamaAnalysis {
  model: string;
  summary: string;
  businessMeaning: string;
  topInsights: string[];
  suggestedActions: string[];
  priorityBuckets: {
    urgent: string[];
    followUp: string[];
    lowSignal: string[];
    unknown: string[];
  };
}

export interface AlibabaInquiryCaptureWithOllamaReport {
  generatedAt: string;
  profileId: string;
  accountId?: string;
  targetUrl: string;
  finalUrl: string;
  pageTitle: string;
  totalResultCount: number | null;
  visibleRowCount: number;
  columnHeaders: string[];
  items: AlibabaInquiryReadonlyItem[];
  previewItems: AlibabaInquiryReadonlyItem[];
  businessMeaning: string;
  listReadSummary: string;
  screenshotPath: string | null;
  snapshotPath: string | null;
  ollama: AlibabaInquiryOllamaAnalysis | null;
}

interface DomInquiryRow {
  rowIndex: number;
  href: string | null;
  rawText: string;
  cells: string[];
  headerMap: Record<string, string>;
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

function extractInteger(value: string | null | undefined): number | null {
  const digits = normalizeText(value).replace(/[^\d]/g, "");
  if (!digits) return null;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function extractTotalResultCount(text: string): number | null {
  const patterns = [
    /(\d+)\s*result\(s\)/i,
    /共\s*(\d+)\s*条/,
    /共\s*(\d+)\s*个/,
    /(\d+)\s*条询盘/,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match) continue;
    const parsed = Number.parseInt(match[1] ?? "", 10);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function pickField(headerMap: Record<string, string>, patterns: RegExp[]): string | null {
  for (const [key, value] of Object.entries(headerMap)) {
    if (patterns.some((pattern) => pattern.test(key)) && normalizeText(value)) {
      return normalizeText(value);
    }
  }
  return null;
}

function pickFromCells(cells: string[], patterns: RegExp[]): string | null {
  for (const cell of cells) {
    if (!cell) continue;
    if (patterns.some((pattern) => pattern.test(cell))) {
      return normalizeText(cell);
    }
  }
  return null;
}

function buildInquirySummary(item: Omit<AlibabaInquiryReadonlyItem, "summary">): string {
  const fragments = [
    item.buyer ? `buyer ${item.buyer}` : null,
    item.status ? `status ${item.status}` : null,
    item.time ? `time ${item.time}` : null,
    item.owner ? `owner ${item.owner}` : null,
    item.stageOrAmount ? `stage ${item.stageOrAmount}` : null,
  ].filter(Boolean);
  return fragments.length > 0 ? fragments.join(" | ") : "Readable inquiry row captured from Alibaba seller center.";
}

function normalizeInquiryRow(row: DomInquiryRow): AlibabaInquiryReadonlyItem {
  const fallbackBuyer = normalizeText(row.cells[1] ?? "") || null;
  const fallbackStage = normalizeText(row.cells[2] ?? "") || null;
  const fallbackOwner = normalizeText(row.cells[3] ?? "") || null;
  const fallbackStatus = normalizeText(row.cells[4] ?? "") || null;
  const title =
    pickField(row.headerMap, [/主题|标题|询盘|商机|标题/]) ??
    row.cells.find((cell) => normalizeText(cell).length > 0) ??
    `Inquiry row ${row.rowIndex + 1}`;
  const buyer =
    pickField(row.headerMap, [/买家|客户|发件人|联系人/]) ??
    pickFromCells(row.cells, [/买家|客户|company|buyer/i]) ??
    fallbackBuyer;
  const status =
    pickField(row.headerMap, [/状态|跟进|进度/]) ??
    pickFromCells(row.cells, [/未读|已读|回复|跟进|状态|成交|关闭|处理中|待处理|new|replied|closed/i]) ??
    fallbackStatus;
  const time =
    pickField(row.headerMap, [/时间|日期|创建|更新时间/]) ??
    pickFromCells(row.cells, [/\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/, /\d{1,2}:\d{2}/, /今天|昨日|前天/]);
  const owner =
    pickField(row.headerMap, [/负责人|跟进人|owner|sales/i]) ??
    pickFromCells(row.cells, [/负责人|owner|sales/i]) ??
    fallbackOwner;
  const stageOrAmount =
    pickField(row.headerMap, [/金额|阶段|采购|数量|国家|地区|rfq|询盘/i]) ??
    pickFromCells(row.cells, [/\$|USD|RMB|询盘|RFQ|报价|阶段|采购|piece|set|国家|地区/i]) ??
    fallbackStage;

  const base = {
    rowIndex: row.rowIndex,
    title: normalizeText(title),
    buyer,
    status,
    time,
    owner,
    stageOrAmount,
    href: row.href,
    rawText: normalizeText(row.rawText),
    cells: row.cells.map((cell) => normalizeText(cell)).filter(Boolean),
    headerMap: Object.fromEntries(
      Object.entries(row.headerMap)
        .map(([key, value]) => [normalizeText(key), normalizeText(value)] as const)
        .filter((entry): entry is readonly [string, string] => entry[0].length > 0 && entry[1].length > 0),
    ),
  };

  return {
    ...base,
    summary: buildInquirySummary(base),
  };
}

export function extractJsonObject(text: string): string | null {
  const normalized = normalizeText(text);
  if (!normalized) return null;
  if (normalized.startsWith("{") && normalized.endsWith("}")) return normalized;
  const fenced = normalized.match(/```json\s*([\s\S]*?)```/i)?.[1];
  if (fenced) {
    const trimmed = fenced.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) return trimmed;
  }
  const start = normalized.indexOf("{");
  const end = normalized.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return normalized.slice(start, end + 1);
  }
  return null;
}

export async function analyzeInquiryWithOllama(
  items: AlibabaInquiryReadonlyItem[],
  model = "qwen2.5:7b",
): Promise<AlibabaInquiryOllamaAnalysis> {
  const visibleRows = items.slice(0, 30).map((item) => ({
    title: item.title,
    buyer: item.buyer,
    status: item.status,
    time: item.time,
    owner: item.owner,
    stageOrAmount: item.stageOrAmount,
    summary: item.summary,
  }));

  const response = await fetch("http://127.0.0.1:11434/api/chat", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      stream: false,
      format: "json",
      options: {
        temperature: 0.2,
      },
      messages: [
        {
          role: "system",
          content:
            "你是阿里国际站询盘运营分析助手。请只根据给定询盘列表做中文总结，输出严格 JSON，不要额外解释。",
        },
        {
          role: "user",
          content: JSON.stringify(
            {
              task: "分析当前阿里国际站询盘列表，输出老板能看懂的中文结论，并把询盘分成 urgent/followUp/lowSignal/unknown 四档。",
              requiredJsonShape: {
                summary: "一句话总览",
                businessMeaning: "给老板看的中文解释",
                topInsights: ["string"],
                suggestedActions: ["string"],
                priorityBuckets: {
                  urgent: ["string"],
                  followUp: ["string"],
                  lowSignal: ["string"],
                  unknown: ["string"],
                },
              },
              visibleRows,
            },
            null,
            2,
          ),
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama request failed with status ${response.status}`);
  }

  const payload = (await response.json()) as { message?: { content?: string } };
  const content = payload.message?.content ?? "";
  const jsonText = extractJsonObject(content);
  if (!jsonText) {
    throw new Error("Ollama returned no valid JSON payload.");
  }

  const parsed = JSON.parse(jsonText) as Partial<AlibabaInquiryOllamaAnalysis>;
  return {
    model,
    summary: normalizeText(parsed.summary) || "本地模型已完成当前询盘列表中文总结。",
    businessMeaning:
      normalizeText(parsed.businessMeaning) || "本地模型已完成当前询盘业务语义分析，可用于老板视角快速阅读。",
    topInsights: Array.isArray(parsed.topInsights) ? parsed.topInsights.map((item) => normalizeText(String(item))).filter(Boolean) : [],
    suggestedActions: Array.isArray(parsed.suggestedActions)
      ? parsed.suggestedActions.map((item) => normalizeText(String(item))).filter(Boolean)
      : [],
    priorityBuckets: {
      urgent: Array.isArray(parsed.priorityBuckets?.urgent)
        ? parsed.priorityBuckets.urgent.map((item) => normalizeText(String(item))).filter(Boolean)
        : [],
      followUp: Array.isArray(parsed.priorityBuckets?.followUp)
        ? parsed.priorityBuckets.followUp.map((item) => normalizeText(String(item))).filter(Boolean)
        : [],
      lowSignal: Array.isArray(parsed.priorityBuckets?.lowSignal)
        ? parsed.priorityBuckets.lowSignal.map((item) => normalizeText(String(item))).filter(Boolean)
        : [],
      unknown: Array.isArray(parsed.priorityBuckets?.unknown)
        ? parsed.priorityBuckets.unknown.map((item) => normalizeText(String(item))).filter(Boolean)
        : [],
    },
  };
}

async function collectInquiryTable(page: Awaited<ReturnType<typeof launchBrowserSession>>["page"]): Promise<{
  pageTitle: string;
  finalUrl: string;
  columnHeaders: string[];
  rows: DomInquiryRow[];
  totalResultCount: number | null;
  screenshotPath: string | null;
  snapshotPath: string | null;
}> {
  const pageTitle = await page.title().catch(() => "");
  const finalUrl = page.url();
  const stamp = Date.now();
  const reportsDir = path.join(process.cwd(), "reports");
  await fs.mkdir(reportsDir, { recursive: true });
  const screenshotPath = path.join(reportsDir, `alibaba-inquiry-capture-${stamp}.png`);
  const snapshotPath = path.join(reportsDir, `alibaba-inquiry-capture-${stamp}.snapshot.md`);
  await page.screenshot({ path: screenshotPath, fullPage: true }).catch(() => undefined);

  const headerLocator = page.locator(INQUIRY_HEADER_SELECTORS.join(", "));
  const headerCount = await headerLocator.count().catch(() => 0);
  const columnHeaders: string[] = [];
  for (let index = 0; index < headerCount; index += 1) {
    const text = normalizeText(await headerLocator.nth(index).innerText().catch(() => ""));
    if (text) columnHeaders.push(text);
  }

  const rowsLocator = page.locator(INQUIRY_ROW_SELECTORS.join(", "));
  const rowCount = await rowsLocator.count().catch(() => 0);
  const rows: DomInquiryRow[] = [];

  for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
    const row = rowsLocator.nth(rowIndex);
    const rawText = normalizeText(await row.innerText().catch(() => ""));
    const cellsLocator = row.locator("td,[role='gridcell']");
    const cellCount = await cellsLocator.count().catch(() => 0);
    const cells: string[] = [];
    for (let cellIndex = 0; cellIndex < cellCount; cellIndex += 1) {
      const cellText = normalizeText(await cellsLocator.nth(cellIndex).innerText().catch(() => ""));
      if (cellText) cells.push(cellText);
    }
    const href = normalizeText(await row.locator("a[href]").first().getAttribute("href").catch(() => "")) || null;
    const headerMap = Object.fromEntries(
      columnHeaders
        .map((header, cellIndex) => [header, normalizeText(cells[cellIndex] ?? "")] as const)
        .filter((entry): entry is readonly [string, string] => entry[0].length > 0 && entry[1].length > 0),
    );
    if (cells.length === 0 && rawText.length === 0) continue;
    rows.push({
      rowIndex,
      href,
      rawText,
      cells,
      headerMap,
    });
  }

  const bodyText = normalizeText(await page.locator("body").innerText().catch(() => ""));
  await fs.writeFile(snapshotPath, bodyText, "utf8");

  return {
    pageTitle,
    finalUrl,
    columnHeaders,
    rows,
    totalResultCount: extractTotalResultCount(bodyText),
    screenshotPath,
    snapshotPath,
  };
}

export async function collectAlibabaInquiryCaptureWithOllama(
  config: BrainConfig,
  options: AlibabaRealReadonlyOptions & { ollamaModel?: string } = {},
): Promise<AlibabaInquiryCaptureWithOllamaReport> {
  const targetUrl = options.targetUrl ?? DEFAULT_ALIBABA_MESSAGE_LIST_URL;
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
    await page.setViewportSize({ width: 1680, height: 2600 });
    await page.goto(targetUrl, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(5000);

    const collected = await collectInquiryTable(page);
    const items = collected.rows.map(normalizeInquiryRow);
    const ollama = items.length > 0 ? await analyzeInquiryWithOllama(items, options.ollamaModel) : null;
    const totalResultCount = collected.totalResultCount ?? extractInteger(String(items.length));
    const visibleRowCount = items.length;
    const businessMeaning =
      ollama?.businessMeaning ??
      (visibleRowCount > 0
        ? `已完成阿里国际站询盘列表只读读取，当前抓到 ${visibleRowCount} 条可见询盘记录。`
        : "已到达阿里国际站询盘页，但当前可见询盘记录为空。");

    return {
      generatedAt: new Date().toISOString(),
      profileId,
      accountId: options.accountId,
      targetUrl,
      finalUrl: collected.finalUrl,
      pageTitle: collected.pageTitle,
      totalResultCount,
      visibleRowCount,
      columnHeaders: collected.columnHeaders,
      items,
      previewItems: items.slice(0, 20),
      businessMeaning,
      listReadSummary:
        visibleRowCount > 0
          ? `询盘列表已完成只读读取，当前抓到 ${visibleRowCount} 条可见记录。`
          : "询盘列表页面可达，但当前没有抓到可见询盘记录。",
      screenshotPath: collected.screenshotPath,
      snapshotPath: collected.snapshotPath,
      ollama,
    };
  } finally {
    await session.close().catch(() => undefined);
  }
}

export async function writeAlibabaInquiryCaptureWithOllamaReport(
  reportsDir: string,
  report: AlibabaInquiryCaptureWithOllamaReport,
): Promise<{ jsonPath: string; markdownPath: string; latestJsonPath: string }> {
  await fs.mkdir(reportsDir, { recursive: true });
  const stamp = Date.now();
  const jsonPath = path.join(reportsDir, `alibaba-inquiry-capture-with-ollama-${stamp}.json`);
  const markdownPath = path.join(reportsDir, `alibaba-inquiry-capture-with-ollama-${stamp}.md`);
  const latestJsonPath = path.join(reportsDir, "alibaba-inquiry-capture-with-ollama-latest.json");

  await fs.writeFile(jsonPath, JSON.stringify(report, null, 2), "utf8");
  await fs.writeFile(latestJsonPath, JSON.stringify(report, null, 2), "utf8");
  await fs.writeFile(
    markdownPath,
    [
      "# Alibaba Inquiry Capture With Ollama",
      "",
      `- generatedAt: ${report.generatedAt}`,
      `- targetUrl: ${report.targetUrl}`,
      `- finalUrl: ${report.finalUrl}`,
      `- pageTitle: ${report.pageTitle}`,
      `- totalResultCount: ${report.totalResultCount ?? "n/a"}`,
      `- visibleRowCount: ${report.visibleRowCount}`,
      `- businessMeaning: ${report.businessMeaning}`,
      `- listReadSummary: ${report.listReadSummary}`,
      `- screenshotPath: ${report.screenshotPath ?? "n/a"}`,
      `- snapshotPath: ${report.snapshotPath ?? "n/a"}`,
      ...(report.ollama
        ? [
            "",
            "## Ollama Analysis",
            `- model: ${report.ollama.model}`,
            `- summary: ${report.ollama.summary}`,
            `- businessMeaning: ${report.ollama.businessMeaning}`,
            `- topInsights: ${report.ollama.topInsights.join(" | ") || "n/a"}`,
            `- suggestedActions: ${report.ollama.suggestedActions.join(" | ") || "n/a"}`,
            `- urgent: ${report.ollama.priorityBuckets.urgent.join(" | ") || "n/a"}`,
            `- followUp: ${report.ollama.priorityBuckets.followUp.join(" | ") || "n/a"}`,
            `- lowSignal: ${report.ollama.priorityBuckets.lowSignal.join(" | ") || "n/a"}`,
            `- unknown: ${report.ollama.priorityBuckets.unknown.join(" | ") || "n/a"}`,
          ]
        : []),
      "",
      "## Preview Items",
      ...report.previewItems.flatMap((item, index) => [
        `${index + 1}. ${item.title}`,
        `   - buyer: ${item.buyer ?? "n/a"}`,
        `   - status: ${item.status ?? "n/a"}`,
        `   - time: ${item.time ?? "n/a"}`,
        `   - owner: ${item.owner ?? "n/a"}`,
        `   - stageOrAmount: ${item.stageOrAmount ?? "n/a"}`,
        `   - summary: ${item.summary}`,
      ]),
    ].join("\n"),
    "utf8",
  );

  return { jsonPath, markdownPath, latestJsonPath };
}
