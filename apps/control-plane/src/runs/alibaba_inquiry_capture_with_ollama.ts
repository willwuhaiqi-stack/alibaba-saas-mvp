import path from "node:path";
import { promises as fs } from "node:fs";

import { launchBrowserSession } from "@browser-brain/browser-worker";
import type { BrainConfig } from "@browser-brain/shared";

import {
  DEFAULT_ALIBABA_MESSAGE_LIST_URL,
  DEFAULT_ALIBABA_PROFILE_ID,
  type AlibabaRealReadonlyOptions,
} from "./alibaba_real_readonly";

const INQUIRY_CARD_SELECTORS = ["a.inquiry-item[data-role='row']", "a.inquiry-item[data-href]"];
const INQUIRY_HEADER_SELECTORS = ["thead th", ".next-table-header th", "[role='columnheader']"];

export interface AlibabaInquiryReadonlyDetail {
  detailUrl: string;
  subject: string | null;
  buyerName: string | null;
  buyerRegion: string | null;
  buyerEmail: string | null;
  buyerCompany: string | null;
  buyerRegisteredAt: string | null;
  customerOwner: string | null;
  inquiryProductTitle: string | null;
  inquiryProductUrl: string | null;
  inquiryQuantity: string | null;
  messagePreview: string | null;
  bodyPreview: string;
  historySummary: string | null;
  historyNotice: string | null;
  historyMessages: Array<{
    direction: "buyer" | "seller" | "system";
    sender: string | null;
    sentAt: string | null;
    readState: string | null;
    content: string;
  }>;
  summary: string;
}

export interface AlibabaInquiryReplyDraft {
  inquiryNumber: string | null;
  buyer: string | null;
  buyerCountry: string | null;
  subject: string | null;
  riskPoints: string[];
  suggestedReply: string;
  recommendedTone: string;
  missingInformation: string[];
  requiresHumanConfirmation: boolean;
  confirmationChecklist: string[];
}

export interface AlibabaInquiryReadonlyItem {
  rowIndex: number;
  inquiryId: string | null;
  feedbackId: string | null;
  inquiryNumber: string | null;
  updatedAt: string | null;
  createdAt: string | null;
  assignment: string | null;
  title: string;
  titleTag: string | null;
  productImageUrl: string | null;
  buyer: string | null;
  buyerAvatarUrl: string | null;
  buyerCountry: string | null;
  buyerCountryCode: string | null;
  buyerCountryHint: string | null;
  status: string | null;
  time: string | null;
  owner: string | null;
  category: string | null;
  stageOrAmount: string | null;
  hasReplied: boolean;
  detailPath: string | null;
  detailUrl: string | null;
  href: string | null;
  rawText: string;
  cells: string[];
  headerMap: Record<string, string>;
  summary: string;
  detail: AlibabaInquiryReadonlyDetail | null;
  replyDraft: AlibabaInquiryReplyDraft | null;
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
  pageCount: number | null;
  scannedPageCount: number;
  pageSize: number | null;
  visibleRowCount: number;
  columnHeaders: string[];
  items: AlibabaInquiryReadonlyItem[];
  previewItems: AlibabaInquiryReadonlyItem[];
  businessMeaning: string;
  listReadSummary: string;
  screenshotPath: string | null;
  snapshotPath: string | null;
  ollama: AlibabaInquiryOllamaAnalysis | null;
  replyDrafts: AlibabaInquiryReplyDraft[];
}

interface DomInquiryRow {
  rowIndex: number;
  inquiryId: string | null;
  feedbackId: string | null;
  inquiryNumber: string | null;
  updatedAt: string | null;
  createdAt: string | null;
  assignment: string | null;
  title: string | null;
  titleTag: string | null;
  productImageUrl: string | null;
  buyer: string | null;
  buyerAvatarUrl: string | null;
  buyerCountry: string | null;
  buyerCountryCode: string | null;
  buyerCountryHint: string | null;
  category: string | null;
  owner: string | null;
  status: string | null;
  hasReplied: boolean;
  detailPath: string | null;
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
  const patterns = [/(\d+)\s*result\(s\)/i, /(\d+)\s*条询盘/i, /共\s*(\d+)\s*条/i];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match) continue;
    const parsed = Number.parseInt(match[1] ?? "", 10);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function absoluteUrl(baseUrl: string, href: string | null | undefined): string | null {
  const raw = normalizeText(href);
  if (!raw || raw === "javascript:;" || raw.startsWith("javascript:")) {
    return null;
  }
  try {
    return new URL(raw, baseUrl).toString();
  } catch {
    return null;
  }
}

function buildInquirySummary(item: Omit<AlibabaInquiryReadonlyItem, "summary">): string {
  const fragments = [
    item.inquiryNumber ? `询盘号 ${item.inquiryNumber}` : null,
    item.buyer ? `买家 ${item.buyer}` : null,
    item.buyerCountry ? `国家 ${item.buyerCountry}` : null,
    item.category ? `分类 ${item.category}` : null,
    item.owner ? `负责人 ${item.owner}` : null,
    item.status ? `状态 ${item.status}` : null,
    item.updatedAt ? `更新时间 ${item.updatedAt}` : null,
  ].filter(Boolean);
  return fragments.length > 0 ? fragments.join(" | ") : "Readable inquiry row captured from Alibaba seller center.";
}

function normalizeInquiryRow(baseUrl: string, row: DomInquiryRow): AlibabaInquiryReadonlyItem {
  const detailUrl = absoluteUrl(baseUrl, row.detailPath ?? row.href);
  const base = {
    rowIndex: row.rowIndex,
    inquiryId: normalizeText(row.inquiryId) || null,
    feedbackId: normalizeText(row.feedbackId) || null,
    inquiryNumber: normalizeText(row.inquiryNumber) || null,
    updatedAt: normalizeText(row.updatedAt) || null,
    createdAt: normalizeText(row.createdAt) || null,
    assignment: normalizeText(row.assignment) || null,
    title: normalizeText(row.title) || `Inquiry row ${row.rowIndex + 1}`,
    titleTag: normalizeText(row.titleTag) || null,
    productImageUrl: normalizeText(row.productImageUrl) || null,
    buyer: normalizeText(row.buyer) || null,
    buyerAvatarUrl: normalizeText(row.buyerAvatarUrl) || null,
    buyerCountry: normalizeText(row.buyerCountry) || null,
    buyerCountryCode: normalizeText(row.buyerCountryCode) || null,
    buyerCountryHint: normalizeText(row.buyerCountryHint) || null,
    status: normalizeText(row.status) || null,
    time: normalizeText(row.updatedAt) || normalizeText(row.createdAt) || null,
    owner: normalizeText(row.owner) || null,
    category: normalizeText(row.category) || null,
    stageOrAmount: normalizeText(row.category) || null,
    hasReplied: Boolean(row.hasReplied),
    detailPath: normalizeText(row.detailPath) || null,
    detailUrl,
    href: detailUrl,
    rawText: normalizeText(row.rawText),
    cells: row.cells.map((cell) => normalizeText(cell)).filter(Boolean),
    headerMap: Object.fromEntries(
      Object.entries(row.headerMap)
        .map(([key, value]) => [normalizeText(key), normalizeText(value)] as const)
        .filter((entry): entry is readonly [string, string] => entry[0].length > 0 && entry[1].length > 0),
    ),
    detail: null,
    replyDraft: null,
  };

  return {
    ...base,
    summary: buildInquirySummary(base),
  };
}

function buildInquiryDetailSummary(detail: Omit<AlibabaInquiryReadonlyDetail, "summary">): string {
  const fragments = [
    detail.buyerName ? `买家 ${detail.buyerName}` : null,
    detail.buyerRegion ? `地区 ${detail.buyerRegion}` : null,
    detail.buyerEmail ? `邮箱 ${detail.buyerEmail}` : null,
    detail.inquiryProductTitle ? `产品 ${detail.inquiryProductTitle}` : null,
    detail.inquiryQuantity ? `数量 ${detail.inquiryQuantity}` : null,
  ].filter(Boolean);
  return fragments.length > 0 ? fragments.join(" | ") : "Readable inquiry detail captured from Alibaba seller center.";
}

function normalizeInquiryDetail(detailUrl: string, raw: Omit<AlibabaInquiryReadonlyDetail, "summary" | "detailUrl">): AlibabaInquiryReadonlyDetail {
  const base = {
    detailUrl,
    subject: normalizeText(raw.subject) || null,
    buyerName: normalizeText(raw.buyerName) || null,
    buyerRegion: normalizeText(raw.buyerRegion) || null,
    buyerEmail: normalizeText(raw.buyerEmail) || null,
    buyerCompany: normalizeText(raw.buyerCompany) || null,
    buyerRegisteredAt: normalizeText(raw.buyerRegisteredAt) || null,
    customerOwner: normalizeText(raw.customerOwner) || null,
    inquiryProductTitle: normalizeText(raw.inquiryProductTitle) || null,
    inquiryProductUrl: normalizeText(raw.inquiryProductUrl) || null,
    inquiryQuantity: normalizeText(raw.inquiryQuantity) || null,
    messagePreview: normalizeText(raw.messagePreview) || null,
    bodyPreview: normalizeText(raw.bodyPreview),
    historySummary: normalizeText(raw.historySummary) || null,
    historyNotice: normalizeText(raw.historyNotice) || null,
    historyMessages: Array.isArray(raw.historyMessages)
      ? raw.historyMessages
          .map((entry) => ({
            direction: entry.direction,
            sender: normalizeText(entry.sender) || null,
            sentAt: normalizeText(entry.sentAt) || null,
            readState: normalizeText(entry.readState) || null,
            content: normalizeText(entry.content),
          }))
          .filter((entry) => entry.content.length > 0)
      : [],
  };

  return {
    ...base,
    summary: buildInquiryDetailSummary(base),
  };
}

function selectDraftCandidates(items: AlibabaInquiryReadonlyItem[]): AlibabaInquiryReadonlyItem[] {
  const indiaItems = items.filter(
    (item) =>
      item.buyerCountryCode?.toLowerCase() === "in" ||
      /india/i.test(item.buyerCountry ?? "") ||
      /india/i.test(item.detail?.buyerRegion ?? ""),
  );
  if (indiaItems.length >= 2) {
    return indiaItems.slice(0, 2);
  }
  return items.filter((item) => !item.hasReplied).slice(0, 2);
}

function buildFallbackReplyDraft(item: AlibabaInquiryReadonlyItem): AlibabaInquiryReplyDraft {
  const missingInformation = [
    !item.detail?.buyerEmail ? "buyer_email" : null,
    !item.detail?.inquiryProductTitle ? "product_reference" : null,
    !item.detail?.inquiryQuantity ? "quantity" : null,
  ].filter((entry): entry is string => Boolean(entry));
  const riskPoints = [
    "Do not promise price, freight, or delivery date before manual review.",
    item.detail?.inquiryProductTitle ? null : "The buyer did not expose a clear product reference in the visible detail.",
    item.detail?.inquiryQuantity ? null : "Quantity is not fully confirmed in the visible inquiry detail.",
  ].filter((entry): entry is string => Boolean(entry));
  const buyerName = item.detail?.buyerName ?? item.buyer ?? "there";
  const productTitle = item.detail?.inquiryProductTitle ?? item.title;
  const quantity = item.detail?.inquiryQuantity ?? "your requested quantity";

  return {
    inquiryNumber: item.inquiryNumber,
    buyer: item.detail?.buyerName ?? item.buyer ?? null,
    buyerCountry: item.buyerCountry ?? item.detail?.buyerRegion ?? null,
    subject: item.detail?.subject ?? item.title ?? null,
    riskPoints,
    suggestedReply: [
      `Hi ${buyerName},`,
      "",
      `Thank you for your inquiry about ${productTitle}. We have reviewed your request for ${quantity}.`,
      "We can prepare a quotation after confirming the exact specification, quantity, delivery destination, and freight method.",
      "Please share your preferred quantity, target delivery address, and any material or finish requirements so we can send an accurate offer.",
      "",
      "Best regards,",
      "James wu",
    ].join("\n"),
    recommendedTone: "professional_reassuring",
    missingInformation,
    requiresHumanConfirmation: true,
    confirmationChecklist: [
      "Confirm price and currency before sending.",
      "Confirm freight template or shipping method before sending.",
      "Capture a pre-send screenshot.",
      "After send, capture the success receipt or sent-message evidence.",
    ],
  };
}

async function collectInquiryHistory(
  detailPage: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
): Promise<{
  historySummary: string | null;
  historyNotice: string | null;
  historyMessages: AlibabaInquiryReadonlyDetail["historyMessages"];
}> {
  const historyTriggerCandidates = [
    detailPage.locator(".message-item-wrapper.onepage .btn-action").filter({ hasText: "查看历史沟通" }).first(),
    detailPage.locator(".notice-options .btn-action").filter({ hasText: "查看历史沟通" }).first(),
    detailPage.locator("text=查看历史沟通").first(),
  ];

  for (const trigger of historyTriggerCandidates) {
    const triggerCount = await trigger.count().catch(() => 0);
    if (triggerCount <= 0) continue;
    await trigger.click({ force: true }).catch(() => undefined);
    await detailPage.waitForTimeout(2_500);
    const historyRowsAfterClick = await detailPage
      .locator(".icbu-im-im-history .message-item-wrapper, .im-history-wrapper .message-item-wrapper")
      .count()
      .catch(() => 0);
    if (historyRowsAfterClick > 0) {
      break;
    }
  }

  const wrappers = detailPage.locator(".icbu-im-im-history .message-item-wrapper, .im-history-wrapper .message-item-wrapper");
  const wrapperCount = await wrappers.count().catch(() => 0);
  if (wrapperCount <= 0) {
    return {
      historySummary: null,
      historyNotice: null,
      historyMessages: [],
    };
  }

  const readFirstText = async (
    root: Awaited<ReturnType<typeof detailPage.locator>>,
    selectors: string[],
  ): Promise<string | null> => {
    for (const selector of selectors) {
      const locator = root.locator(selector);
      const count = await locator.count().catch(() => 0);
      if (count <= 0) continue;
      for (let index = 0; index < count; index += 1) {
        const text = normalizeText(await locator.nth(index).innerText().catch(() => ""));
        if (text) return text;
      }
    }
    return null;
  };

  const historyNotice =
    normalizeText(
      await detailPage
        .locator(".icbu-im-im-history .notice-text, .im-history-wrapper .notice-text, .notice-options .notice-text")
        .first()
        .innerText()
        .catch(() => ""),
    ) || null;

  const historyMessages: AlibabaInquiryReadonlyDetail["historyMessages"] = [];
  const seen = new Set<string>();

  for (let index = 0; index < wrapperCount; index += 1) {
    const wrapper = wrappers.nth(index);
    const className = normalizeText(await wrapper.getAttribute("class").catch(() => ""));
    const wrapperText = normalizeText(await wrapper.innerText().catch(() => ""));
    const direction: "buyer" | "seller" | "system" = className.includes("item-left")
      ? "buyer"
      : className.includes("item-right")
        ? "seller"
        : "system";

    const sender =
      (await readFirstText(wrapper, [".name", ".nick-name", ".sender-name"])) ||
      (direction === "buyer" ? "Buyer" : direction === "seller" ? "Seller" : null);

    const baseInfo =
      (await readFirstText(wrapper, [".item-base-info", ".message-time", ".base-info"])) || wrapperText;
    const sentAt = baseInfo.match(/\d{4}-\d{1,2}-\d{1,2}\s+\d{1,2}:\d{2}/)?.[0] ?? null;
    const readState = /已读/i.test(wrapperText) ? "read" : /未读/i.test(wrapperText) ? "unread" : null;

    const contentCandidates = [
      await readFirstText(wrapper, [".session-rich-content.text", ".session-rich-content", ".target-content-placeholder"]),
      await readFirstText(wrapper, [".card-info", ".product-card", ".message-card"]),
      await readFirstText(wrapper, [".notice-text"]),
    ].filter((entry): entry is string => Boolean(entry));

    let content = normalizeText(contentCandidates.join(" | "));
    if (!content) {
      content = wrapperText;
    }
    if (!content) continue;

    const dedupeKey = [direction, sender ?? "", sentAt ?? "", content].join("||");
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    historyMessages.push({
      direction,
      sender,
      sentAt,
      readState,
      content,
    });
  }

  return {
    historySummary:
      historyMessages.length > 0
        ? `历史沟通共 ${historyMessages.length} 条，最近一条为 ${historyMessages[0]?.sentAt ?? "unknown"}。`
        : null,
    historyNotice,
    historyMessages,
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
    inquiryNumber: item.inquiryNumber,
    title: item.title,
    buyer: item.buyer,
    buyerCountry: item.buyerCountry,
    category: item.category,
    status: item.status,
    updatedAt: item.updatedAt,
    owner: item.owner,
    detailSummary: item.detail?.summary ?? null,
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
            "你是阿里巴巴国际站询盘运营分析助手。请只根据给定询盘列表输出中文 JSON，不要额外解释。",
        },
        {
          role: "user",
          content: JSON.stringify(
            {
              task: "分析当前阿里巴巴国际站询盘列表，输出老板能看懂的中文结论，并把询盘分成 urgent/followUp/lowSignal/unknown 四档。",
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
    businessMeaning: normalizeText(parsed.businessMeaning) || "本地模型已完成当前询盘业务语义分析。",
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

export async function analyzeInquiryReplyDrafts(
  items: AlibabaInquiryReadonlyItem[],
  model = "qwen2.5:7b",
): Promise<AlibabaInquiryReplyDraft[]> {
  const candidates = selectDraftCandidates(items);
  if (candidates.length === 0) {
    return [];
  }

  const payload = candidates.map((item) => ({
    inquiryNumber: item.inquiryNumber,
    buyer: item.detail?.buyerName ?? item.buyer,
    buyerCountry: item.buyerCountry ?? item.detail?.buyerRegion,
    subject: item.detail?.subject ?? item.title,
    buyerEmail: item.detail?.buyerEmail,
    buyerCompany: item.detail?.buyerCompany,
    productTitle: item.detail?.inquiryProductTitle,
    quantity: item.detail?.inquiryQuantity,
    messagePreview: item.detail?.messagePreview,
    bodyPreview: item.detail?.bodyPreview?.slice(0, 1600),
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
            "You are an Alibaba seller-side inquiry reply drafting assistant. Output JSON only. Do not claim any confirmed price, freight, stock, or lead time unless present in the inquiry data.",
        },
        {
          role: "user",
          content: JSON.stringify(
            {
              task: "Draft manual-review reply suggestions for the selected inquiries. These are drafts only and must not be auto-sent.",
              requiredJsonShape: {
                drafts: [
                  {
                    inquiryNumber: "string",
                    buyer: "string|null",
                    buyerCountry: "string|null",
                    subject: "string|null",
                    riskPoints: ["string"],
                    suggestedReply: "string",
                    recommendedTone: "string",
                    missingInformation: ["string"],
                    requiresHumanConfirmation: true,
                    confirmationChecklist: ["string"],
                  },
                ],
              },
              candidates: payload,
            },
            null,
            2,
          ),
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama draft request failed with status ${response.status}`);
  }

  const parsedResponse = (await response.json()) as { message?: { content?: string } };
  const content = parsedResponse.message?.content ?? "";
  const jsonText = extractJsonObject(content);
  if (!jsonText) {
    throw new Error("Ollama returned no valid draft JSON payload.");
  }

  const parsed = JSON.parse(jsonText) as { drafts?: Partial<AlibabaInquiryReplyDraft>[] };
  const drafts = Array.isArray(parsed.drafts) ? parsed.drafts : [];
  return drafts
    .map((draft) => ({
      inquiryNumber: normalizeText(draft.inquiryNumber) || null,
      buyer: normalizeText(draft.buyer) || null,
      buyerCountry: normalizeText(draft.buyerCountry) || null,
      subject: normalizeText(draft.subject) || null,
      riskPoints: Array.isArray(draft.riskPoints)
        ? draft.riskPoints.map((item) => normalizeText(String(item))).filter(Boolean)
        : [],
      suggestedReply: normalizeText(draft.suggestedReply),
      recommendedTone: normalizeText(draft.recommendedTone) || "professional_reassuring",
      missingInformation: Array.isArray(draft.missingInformation)
        ? draft.missingInformation.map((item) => normalizeText(String(item))).filter(Boolean)
        : [],
      requiresHumanConfirmation: draft.requiresHumanConfirmation !== false,
      confirmationChecklist: Array.isArray(draft.confirmationChecklist)
        ? draft.confirmationChecklist.map((item) => normalizeText(String(item))).filter(Boolean)
        : [],
    }))
    .filter((draft) => draft.inquiryNumber && draft.suggestedReply);
}

async function collectInquiryTable(page: Awaited<ReturnType<typeof launchBrowserSession>>["page"]): Promise<{
  pageTitle: string;
  finalUrl: string;
  columnHeaders: string[];
  rows: DomInquiryRow[];
  totalResultCount: number | null;
  pageCount: number | null;
  scannedPageCount: number;
  pageSize: number | null;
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

  await page.locator(INQUIRY_CARD_SELECTORS.join(", ")).first().waitFor({ state: "attached", timeout: 15_000 }).catch(() => undefined);
  const parseDateValue = (source: string, label: string) =>
    normalizeText(source.match(new RegExp(`${label}[：:]\\s*([^\\s]+)`))?.[1] ?? "") || null;
  const cardLocator = page.locator(INQUIRY_CARD_SELECTORS.join(", "));
  const cardCount = await cardLocator.count().catch(() => 0);
  const rows: DomInquiryRow[] = [];

  for (let rowIndex = 0; rowIndex < cardCount; rowIndex += 1) {
    const card = cardLocator.nth(rowIndex);
    const contentRow = card.locator("tr[data-role='row-content']").first();
    const hasContentRow = (await contentRow.count().catch(() => 0)) > 0;
    const rowScope = hasContentRow ? contentRow : card;
    const headerText = normalizeText(await card.locator(".aui2-grid-header").first().innerText().catch(() => ""));
    const buyerCell = card.locator(".aui2-grid-contact-info-col").first();
    const productCell = card.locator(".col-product").first();
    const countryFlag = buyerCell.locator(".ui2-flag").first();
    const countryTitle = normalizeText(await countryFlag.getAttribute("title").catch(() => "")) || null;
    const countryClassName = normalizeText(await countryFlag.getAttribute("class").catch(() => ""));
    const countryCode = countryClassName.match(/\bui2-flag-([a-z]{2})\b/i)?.[1] ?? null;
    const titleTag = normalizeText(await productCell.locator(".buyer-chat-msg").first().innerText().catch(() => "")) || null;
    const productName = normalizeText(await productCell.locator(".buyer-product-name-content").first().innerText().catch(() => ""));
    const title = [productName, titleTag].filter(Boolean).join(" ");
    const cellLocator = rowScope.locator("td,[role='gridcell']");
    const cellCount = await cellLocator.count().catch(() => 0);
    const cells: string[] = [];
    for (let cellIndex = 0; cellIndex < cellCount; cellIndex += 1) {
      const cellText = normalizeText(await cellLocator.nth(cellIndex).innerText().catch(() => ""));
      if (cellText) cells.push(cellText);
    }

    const category = normalizeText(await card.locator(".aui2-grid-category-col, .aui-grid-category").first().innerText().catch(() => "")) || null;
    const owner = normalizeText(await card.locator(".aui2-grid-owner-col, .aui-grid-owner-name").first().innerText().catch(() => "")) || null;
    const status = normalizeText(await card.locator(".aui2-grid-quo-status-col").first().innerText().catch(() => "")) || null;
    const inquiryNumber = normalizeText(headerText.match(/询价单号[：:]?\s*([0-9]+)/)?.[1] ?? "") || null;
    const updatedAt = parseDateValue(headerText, "更新时间");
    const createdAt = parseDateValue(headerText, "创建时间");
    const assignment =
      normalizeText(
        headerText
          .replace(/询价单号[：:]?\s*[0-9]+/g, "")
          .replace(/更新时间[：:]?\s*[0-9./-]+/g, "")
          .replace(/创建时间[：:]?\s*[0-9./-]+/g, ""),
      ) || null;

    rows.push({
      rowIndex,
      inquiryId:
        normalizeText(await rowScope.getAttribute("data-trade-id").catch(() => "")) ||
        normalizeText(await card.getAttribute("data-trade-id").catch(() => "")) ||
        null,
      feedbackId:
        normalizeText(await rowScope.getAttribute("data-feedback-id").catch(() => "")) ||
        normalizeText(await card.getAttribute("data-feedback-id").catch(() => "")) ||
        null,
      inquiryNumber,
      updatedAt,
      createdAt,
      assignment,
      title: title || null,
      titleTag,
      productImageUrl: normalizeText(await productCell.locator("img").first().getAttribute("src").catch(() => "")) || null,
      buyer: normalizeText(await buyerCell.locator(".aui2-grid-name").first().innerText().catch(() => "")) || null,
      buyerAvatarUrl: normalizeText(await buyerCell.locator("img.sender-avatar").first().getAttribute("src").catch(() => "")) || null,
      buyerCountry: normalizeText(countryTitle?.split("[")[0] ?? "") || null,
      buyerCountryCode: normalizeText(countryCode) || null,
      buyerCountryHint: countryTitle,
      category,
      owner,
      status,
      hasReplied: (await rowScope.locator(".onepage-icon-reply").count().catch(() => 0)) > 0,
      detailPath:
        normalizeText(await card.getAttribute("href").catch(() => "")) ||
        normalizeText(await card.getAttribute("data-href").catch(() => "")) ||
        normalizeText(await rowScope.getAttribute("data-href").catch(() => "")) ||
        null,
      href: normalizeText(await card.getAttribute("href").catch(() => "")) || null,
      rawText: normalizeText(await card.innerText().catch(() => "")),
      cells,
      headerMap: Object.fromEntries(
        [
          ["title", title],
          ["buyer", normalizeText(await buyerCell.locator(".aui2-grid-name").first().innerText().catch(() => ""))],
          ["category", category ?? ""],
          ["owner", owner ?? ""],
          ["status", status ?? ""],
          ["updatedAt", updatedAt ?? ""],
          ["createdAt", createdAt ?? ""],
          ["assignment", assignment ?? ""],
        ].filter((entry) => normalizeText(entry[1]).length > 0),
      ),
    });
  }

  const bodyText = normalizeText(await page.locator("body").innerText().catch(() => ""));
  await fs.writeFile(snapshotPath, bodyText, "utf8");

  return {
    pageTitle,
    finalUrl,
    columnHeaders:
      columnHeaders.length > 0 ? columnHeaders : ["询价单号", "标题", "买家", "国家/地区", "分类", "负责人", "状态", "更新时间"],
    rows,
    totalResultCount: extractTotalResultCount(bodyText),
    pageCount: extractTotalResultCount(bodyText) && rows.length > 0 ? Math.ceil((extractTotalResultCount(bodyText) as number) / rows.length) : null,
    scannedPageCount: 1,
    pageSize: rows.length > 0 ? rows.length : null,
    screenshotPath,
    snapshotPath,
  };
}

async function collectInquiryDetails(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  baseUrl: string,
  items: AlibabaInquiryReadonlyItem[],
): Promise<AlibabaInquiryReadonlyItem[]> {
  const detailPage = await page.context().newPage();
  const enriched: AlibabaInquiryReadonlyItem[] = [];

  try {
    for (const item of items) {
      if (!item.detailUrl) {
        enriched.push(item);
        continue;
      }

      try {
        await detailPage.goto(item.detailUrl, { waitUntil: "domcontentloaded", timeout: 20_000 });
        await detailPage.waitForTimeout(2_500);
        const bodyText = normalizeText(await detailPage.locator("body").innerText().catch(() => ""));
        const subject =
          normalizeText(await detailPage.locator(".subject.subject-visible").first().innerText().catch(() => "")) ||
          normalizeText(await detailPage.locator(".subject").first().innerText().catch(() => "")) ||
          null;
        const productLink = detailPage.locator("a.name[href]").first();
        const inquiryProductTitle = normalizeText(await productLink.innerText().catch(() => "")) || null;
        const rawProductUrl = normalizeText(await productLink.getAttribute("href").catch(() => "")) || null;
        let history: Awaited<ReturnType<typeof collectInquiryHistory>> = {
          historySummary: null,
          historyNotice: null,
          historyMessages: [],
        };
        try {
          history = await collectInquiryHistory(detailPage);
        } catch {
          history = {
            historySummary: null,
            historyNotice: null,
            historyMessages: [],
          };
        }
        const rawDetail = {
          subject,
          buyerName: normalizeText(bodyText.match(/物流报价\s+(.+?)\s+客户详情/)?.[1] ?? "") || null,
          buyerRegion: normalizeText(bodyText.match(/客户详情\s+(.+?)\s+.+?的客户/)?.[1] ?? "") || null,
          buyerEmail: normalizeText(bodyText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? "") || null,
          buyerCompany: normalizeText(bodyText.match(/公司名称\s+(.+?)\s+邮箱/)?.[1] ?? "") || null,
          buyerRegisteredAt: normalizeText(bodyText.match(/注册时间\s+([0-9-]+)/)?.[1] ?? "") || null,
          customerOwner: normalizeText(bodyText.match(/客户详情\s+.+?\s+(.+?的客户)/)?.[1] ?? "") || null,
          inquiryProductTitle,
          inquiryProductUrl: absoluteUrl(detailPage.url(), rawProductUrl),
          inquiryQuantity: normalizeText(bodyText.match(/×\s*([^\n]+?)\s+浏览产品/)?.[1] ?? "") || null,
          messagePreview:
            normalizeText(bodyText.match(/查看详情\s+(.+?)\s+立即报价/s)?.[1] ?? "") ||
            normalizeText(bodyText.match(/询盘\s+(.+?)\s+立即报价/s)?.[1] ?? "") ||
            null,
          bodyPreview: bodyText.slice(0, 4000),
          historySummary: history.historySummary,
          historyNotice: history.historyNotice,
          historyMessages: history.historyMessages,
        };

        enriched.push({
          ...item,
          detail: normalizeInquiryDetail(absoluteUrl(baseUrl, item.detailUrl) ?? item.detailUrl, rawDetail),
        });
      } catch {
        enriched.push(item);
      }
    }
  } finally {
    await detailPage.close().catch(() => undefined);
  }

  return enriched;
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
    await page.waitForTimeout(3_000);

    const collected = await collectInquiryTable(page);
    const listItems = collected.rows.map((row) => normalizeInquiryRow(collected.finalUrl, row));
    const items = await collectInquiryDetails(page, collected.finalUrl, listItems);

    let ollama: AlibabaInquiryOllamaAnalysis | null = null;
    let replyDrafts: AlibabaInquiryReplyDraft[] = [];
    if (items.length > 0) {
      try {
        ollama = await analyzeInquiryWithOllama(items, options.ollamaModel);
      } catch {
        ollama = null;
      }
      try {
        replyDrafts = await analyzeInquiryReplyDrafts(items, options.ollamaModel);
      } catch {
        replyDrafts = selectDraftCandidates(items).map((item) => buildFallbackReplyDraft(item));
      }
    }

    const replyDraftByInquiryNumber = new Map(
      replyDrafts
        .filter((draft) => draft.inquiryNumber)
        .map((draft) => [draft.inquiryNumber as string, draft] as const),
    );
    const enrichedItems = items.map((item) => ({
      ...item,
      replyDraft: (item.inquiryNumber && replyDraftByInquiryNumber.get(item.inquiryNumber)) || item.replyDraft || null,
    }));

    const totalResultCount = collected.totalResultCount ?? extractInteger(String(enrichedItems.length));
    const visibleRowCount = enrichedItems.length;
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
      pageCount: totalResultCount && visibleRowCount > 0 ? Math.ceil(totalResultCount / visibleRowCount) : totalResultCount ? 1 : null,
      scannedPageCount: 1,
      pageSize: visibleRowCount || null,
      visibleRowCount,
      columnHeaders: collected.columnHeaders,
      items: enrichedItems,
      previewItems: enrichedItems.slice(0, 20),
      businessMeaning,
      listReadSummary:
        visibleRowCount > 0
          ? `询盘列表已完成只读读取，当前抓到 ${visibleRowCount} 条可见记录。`
          : "询盘列表页面可达，但当前没有抓到可见询盘记录。",
      screenshotPath: collected.screenshotPath,
      snapshotPath: collected.snapshotPath,
      ollama,
      replyDrafts,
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
      `- pageCount: ${report.pageCount ?? "n/a"}`,
      `- scannedPageCount: ${report.scannedPageCount}`,
      `- pageSize: ${report.pageSize ?? "n/a"}`,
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
        `   - inquiryNumber: ${item.inquiryNumber ?? "n/a"}`,
        `   - buyer: ${item.buyer ?? "n/a"}`,
        `   - country: ${item.buyerCountry ?? "n/a"}`,
        `   - category: ${item.category ?? "n/a"}`,
        `   - status: ${item.status ?? "n/a"}`,
        `   - updatedAt: ${item.updatedAt ?? "n/a"}`,
        `   - owner: ${item.owner ?? "n/a"}`,
        `   - detailUrl: ${item.detailUrl ?? "n/a"}`,
        `   - detailSummary: ${item.detail?.summary ?? "n/a"}`,
        `   - replyDraft: ${item.replyDraft?.suggestedReply ?? "n/a"}`,
        `   - summary: ${item.summary}`,
      ]),
    ].join("\n"),
    "utf8",
  );

  return { jsonPath, markdownPath, latestJsonPath };
}
