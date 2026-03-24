import { createHash } from "node:crypto";

import { LiteLLMRouter } from "@browser-brain/model-gateway";
import { taskSpecSchema, type BrainConfig, type TaskSpec, type Tracer } from "@browser-brain/shared";

interface ProviderTaskSpecDraft {
  taskId?: unknown;
  title?: unknown;
  goal?: unknown;
  startUrl?: unknown;
  allowedDomains?: unknown;
  expectedOutcome?: unknown;
  expectedOutput?: unknown;
  constraints?: unknown;
  mode?: unknown;
  preferredSkills?: unknown;
  searchKeywords?: unknown;
  approvalTokens?: unknown;
  browserSession?: unknown;
  input?: unknown;
}

const ZH = {
  open: "\u6253\u5f00",
  page: "\u9875\u9762",
  site: "\u7f51\u7ad9",
  backend: "\u540e\u53f0",
  product: "\u5546\u54c1",
  order: "\u8ba2\u5355",
  shop: "\u5e97\u94fa",
  inquiry: "\u8be2\u76d8",
  ops: "\u8fd0\u8425",
  observe: "\u89c2\u5bdf",
  view: "\u67e5\u770b",
  browse: "\u6d4f\u89c8",
  read: "\u8bfb\u53d6",
  review: "\u9605\u8bfb",
  analyze: "\u5206\u6790",
  table: "\u8868\u683c",
  dataTable: "\u6570\u636e\u8868",
  report: "\u62a5\u8868",
  orderList: "\u8ba2\u5355\u5217\u8868",
  productList: "\u5546\u54c1\u5217\u8868",
  inventoryList: "\u5e93\u5b58\u5217\u8868",
  form: "\u8868\u5355",
  field: "\u5b57\u6bb5",
  inputBox: "\u8f93\u5165\u6846",
  filter: "\u7b5b\u9009",
  search: "\u641c\u7d22",
  find: "\u67e5\u627e",
  seek: "\u5bfb\u627e",
  match: "\u5339\u914d",
  keyword: "\u5173\u952e\u8bcd",
  verify: "\u9a8c\u8bc1",
  confirm: "\u786e\u8ba4",
  check: "\u68c0\u67e5",
  reconcile: "\u6838\u5bf9",
  summary: "\u603b\u7ed3",
  headline: "\u6807\u9898",
  news: "\u65b0\u95fb",
  topStory: "\u5934\u6761",
  homepage: "\u9996\u9875",
  link: "\u94fe\u63a5",
  brief: "\u6458\u8981",
  reportText: "\u62a5\u544a",
  aggregate: "\u6c47\u603b",
  submit: "\u63d0\u4ea4",
  fill: "\u586b\u5199",
  click: "\u70b9\u51fb",
  edit: "\u7f16\u8f91",
  modify: "\u4fee\u6539",
  update: "\u66f4\u65b0",
  alibabaIntl: "\u963f\u91cc\u56fd\u9645\u7ad9",
  taobao: "\u6dd8\u5b9d",
  netease: "\u7f51\u6613",
};

const OBSERVE_KEYWORDS = [
  "observe",
  "inspect",
  "look at",
  "analyze",
  "read",
  "review",
  "view",
  ZH.view,
  ZH.observe,
  ZH.browse,
  ZH.read,
  ZH.review,
  ZH.analyze,
];

const TABLE_KEYWORDS = [
  "table",
  "grid",
  "report",
  "spreadsheet",
  "inventory table",
  "order table",
  "product table",
  ZH.table,
  ZH.dataTable,
  ZH.report,
  ZH.orderList,
  ZH.productList,
  ZH.inventoryList,
];

const FORM_KEYWORDS = ["form", "field", "input", "filter", ZH.form, ZH.field, ZH.inputBox, ZH.filter];
const SEARCH_KEYWORDS = ["search", "find", "match", "keyword", ZH.search, ZH.find, ZH.match, ZH.keyword];
const VERIFY_KEYWORDS = ["verify", "confirm", "check", "validate", ZH.verify, ZH.confirm, ZH.check, ZH.reconcile];
const SUMMARY_KEYWORDS = ["summary", "summar", "report", ZH.summary, ZH.brief, ZH.reportText, ZH.aggregate];
const WRITE_KEYWORDS = ["submit", "fill", "click", "edit", "write", "update", ZH.submit, ZH.fill, ZH.click, ZH.edit, ZH.modify, ZH.update];

const CONCRETE_TASK_KEYWORDS = [
  ...OBSERVE_KEYWORDS,
  ...TABLE_KEYWORDS,
  ...FORM_KEYWORDS,
  ...SEARCH_KEYWORDS,
  ...VERIFY_KEYWORDS,
  ...SUMMARY_KEYWORDS,
  "page",
  "site",
  "browser",
  ZH.page,
  ZH.site,
  ZH.backend,
  ZH.product,
  ZH.order,
  ZH.shop,
  ZH.inquiry,
  ZH.ops,
  ZH.alibabaIntl,
  ZH.taobao,
  ZH.netease,
];

function isAlibabaDataInsightsCapabilityPrompt(input: string): boolean {
  const normalized = input.toLowerCase();
  const mentionsAlibaba =
    input.includes(ZH.alibabaIntl) || /alibaba/.test(normalized);
  const mentionsDataInsights =
    input.includes("数据参谋") ||
    input.includes("数据看板") ||
    /data insights|dashboard|seller data/.test(normalized);
  const mentionsReadonly =
    input.includes("只读") || /readonly|read[- ]?only|monitor/.test(normalized);

  return mentionsAlibaba && mentionsDataInsights && mentionsReadonly;
}

function isAlibabaTradeManagementCapabilityPrompt(input: string): boolean {
  const normalized = input.toLowerCase();
  const mentionsAlibaba =
    input.includes(ZH.alibabaIntl) || /alibaba/.test(normalized);
  const mentionsTradeManagement =
    input.includes("交易管理") ||
    input.includes("订单列表") ||
    input.includes("订单巡检") ||
    /trade management|order list|seller trade|all orders|orders/.test(normalized);
  const mentionsReadonlyListState =
    input.includes("只读") ||
    input.includes("空态") ||
    input.includes("无数据") ||
    input.includes("可达") ||
    /readonly|read[- ]?only|list state|reachable|empty|no data|monitor/.test(normalized);

  return mentionsAlibaba && mentionsTradeManagement && mentionsReadonlyListState;
}

function isAlibabaInquiryCommunicationCapabilityPrompt(input: string): boolean {
  const normalized = input.toLowerCase();
  const mentionsAlibaba =
    input.includes(ZH.alibabaIntl) || /alibaba/.test(normalized);
  const mentionsInquiryCommunication =
    input.includes("商机沟通") ||
    input.includes("询盘沟通") ||
    input.includes("消息中心") ||
    /inquiry communication|message center|message list|inquiry list|conversation list|seller message/.test(normalized);
  const mentionsReadonlyListState =
    input.includes("只读") ||
    input.includes("列表状态") ||
    input.includes("可达") ||
    input.includes("空态") ||
    /readonly|read[- ]?only|list state|reachable|empty|no data|monitor/.test(normalized);

  return mentionsAlibaba && mentionsInquiryCommunication && mentionsReadonlyListState;
}

function includesAnyKeyword(input: string, keywords: string[]): boolean {
  const normalized = input.toLowerCase();
  return keywords.some((keyword) => normalized.includes(keyword.toLowerCase()));
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "task";
}

function extractQuotedStrings(input: string): string[] {
  const matches = [...input.matchAll(/"([^"]+)"/g)];
  return matches.map((match) => match[1]).filter((value): value is string => Boolean(value));
}

function extractWrappedStrings(input: string): string[] {
  const matches = [...input.matchAll(/[\u201c"\u300c\u300a\u3010](.+?)[\u201d"\u300d\u300b\u3011]/g)];
  return matches.map((match) => match[1]?.trim()).filter((value): value is string => Boolean(value));
}

function deriveTitle(input: string): string {
  const trimmed = input.trim();
  const sentence = input
    .split(/[.!?\u3002\uff01\uff1f]/)
    .map((part) => part.trim())
    .find((part) => part.length >= 4);
  const candidate = sentence && sentence.length > 0 ? sentence : trimmed;
  return candidate.length <= 80 ? candidate : `${candidate.slice(0, 77)}...`;
}

function deriveStartUrl(input: string): string {
  const explicitUrl = input.match(/https?:\/\/[^\s"']+/i)?.[0];
  if (explicitUrl) {
    return explicitUrl;
  }

  const bareDomain = input.match(/\b(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s"']*)?/i)?.[0];
  if (bareDomain) {
    return `https://${bareDomain.replace(/\/+$/, "")}`;
  }

  if (/selenium/i.test(input) && /form/i.test(input)) {
    return "https://www.selenium.dev/selenium/web/web-form.html";
  }

  if (input.includes(ZH.netease) || /163/i.test(input)) {
    return "https://163.com";
  }

  if (input.includes("\u5356\u5bb6\u4e2d\u5fc3") || input.includes("\u5343\u725b") || input.includes(ZH.taobao)) {
    if (input.includes(ZH.backend) || input.includes("\u5356\u5bb6")) {
      return "https://seller.taobao.com";
    }
  }

  if (isAlibabaDataInsightsCapabilityPrompt(input)) {
    return "https://data.alibaba.com/";
  }

  if (isAlibabaTradeManagementCapabilityPrompt(input)) {
    return "https://biz.alibaba.com/ta/list/scene/mainList.htm";
  }

  if (isAlibabaInquiryCommunicationCapabilityPrompt(input)) {
    return "https://message.alibaba.com/message/default.htm";
  }

  if (input.includes(ZH.alibabaIntl) && input.includes(ZH.backend)) {
    return "https://hz.my.alibaba.com";
  }

  if (input.includes(ZH.taobao) || /taobao/i.test(input)) {
    return "https://www.taobao.com";
  }

  if (input.includes(ZH.alibabaIntl) || /alibaba\.com/i.test(input)) {
    return "https://www.alibaba.com";
  }

  return "https://example.com";
}

function deriveAllowedDomains(startUrl: string): string[] {
  const url = new URL(startUrl);
  return [url.hostname];
}

function isHomepageHeadlineListingPrompt(input: string): boolean {
  const normalized = input.toLowerCase();
  const mentions163 = input.includes(ZH.netease) || /163(?:\.com)?/i.test(normalized);
  const mentionsHomepage = input.includes(ZH.homepage) || /home\s?page|homepage/.test(normalized);
  const mentionsNews = input.includes(ZH.news) || input.includes(ZH.topStory) || input.includes(ZH.headline) || /news|headline|headlines/.test(normalized);
  const mentionsLink = input.includes(ZH.link) || /\blink\b|href|url/.test(normalized);
  const mentionsSummary = input.includes(ZH.brief) || input.includes(ZH.summary) || /\bsummary\b/.test(normalized);
  const mentionsThree = /(?:^|\D)(?:3|3\s*条|三|三条)(?:\D|$)/.test(input);
  const hasExplicitSearchIntent = includesAnyKeyword(input, SEARCH_KEYWORDS) || extractQuotedStrings(input).length > 0 || extractWrappedStrings(input).length > 0;

  return mentions163 && mentionsHomepage && mentionsNews && mentionsThree && mentionsLink && mentionsSummary && !hasExplicitSearchIntent;
}

function derivePreferredSkills(input: string): TaskSpec["preferredSkills"] {
  if (
    isAlibabaDataInsightsCapabilityPrompt(input) ||
    isAlibabaTradeManagementCapabilityPrompt(input) ||
    isAlibabaInquiryCommunicationCapabilityPrompt(input)
  ) {
    return ["invoke_capability"];
  }

  if (isHomepageHeadlineListingPrompt(input)) {
    return ["open_page", "observe_page", "summarize_findings"];
  }

  const skills: NonNullable<TaskSpec["preferredSkills"]> = ["open_page"];

  if (includesAnyKeyword(input, OBSERVE_KEYWORDS)) {
    skills.push("observe_page");
  }
  if (includesAnyKeyword(input, TABLE_KEYWORDS)) {
    skills.push("read_table");
  }
  if (includesAnyKeyword(input, FORM_KEYWORDS)) {
    skills.push("read_form");
  }
  if (includesAnyKeyword(input, SEARCH_KEYWORDS)) {
    skills.push("search_keyword");
  }
  if (includesAnyKeyword(input, VERIFY_KEYWORDS)) {
    skills.push("verify_status");
  }
  if (includesAnyKeyword(input, SUMMARY_KEYWORDS)) {
    skills.push("summarize_findings");
  }

  return Array.from(new Set(skills));
}

function deriveSearchKeywords(input: string): string[] | undefined {
  if (isHomepageHeadlineListingPrompt(input)) {
    return undefined;
  }

  const quoted = extractQuotedStrings(input);
  if (quoted.length > 0) {
    return quoted;
  }

  const wrapped = extractWrappedStrings(input);
  if (wrapped.length > 0) {
    return wrapped;
  }

  const readyToShipMatch = input.match(/Ready to ship/i)?.[0];
  if (readyToShipMatch) {
    return [readyToShipMatch];
  }

  const searchPhrase = input.match(
    new RegExp(`(?:${ZH.search}|${ZH.find}|${ZH.seek}|${ZH.match}|keyword|search)\\s*[:\\uff1a]?\\s*([^\\n,;\\uff0c\\uff1b]+)`, "i"),
  )?.[1]?.trim();
  if (searchPhrase) {
    return searchPhrase
      .split(/[\r\n,;\uff0c\uff1b\u3001]+/)
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 5);
  }

  return undefined;
}

function deriveMode(input: string): NonNullable<TaskSpec["mode"]> {
  if (includesAnyKeyword(input, WRITE_KEYWORDS)) {
    return includesAnyKeyword(input, [...OBSERVE_KEYWORDS, ...SEARCH_KEYWORDS, ...VERIFY_KEYWORDS])
      ? "read_then_write"
      : "write";
  }

  return "read_only";
}

function deriveExpectedOutcome(input: string): string {
  if (isHomepageHeadlineListingPrompt(input)) {
    return "Return 3 visible homepage news items with title, link, and one-line summary.";
  }

  return "Produce a structured readonly report of the requested website findings.";
}

function deriveExpectedOutput(input: string): string {
  if (isHomepageHeadlineListingPrompt(input)) {
    return "A structured readonly result with 3 items. Each item must include: title, link, and one-line summary.";
  }

  return "A structured task spec for a browser workflow plus a final summary report after execution.";
}

function normalizeStringList(value: string[] | string | undefined): string[] | undefined {
  if (Array.isArray(value)) {
    return value.map((item) => item.trim()).filter(Boolean);
  }

  if (typeof value !== "string") {
    return undefined;
  }

  return value
    .split(/[\r\n,;\uff0c\uff1b\u3001]+/)
    .map((item) => item.replace(/^[-*]\s*/, "").trim())
    .filter(Boolean);
}

function pickNonEmptyString(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : fallback;
}

function normalizeRecordValue(value: unknown): Record<string, unknown> | undefined {
  if (!value) {
    return undefined;
  }

  if (typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  if (typeof value !== "string") {
    return undefined;
  }

  try {
    const parsed = JSON.parse(value) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    return undefined;
  }

  return undefined;
}

function extractFirstJsonBlock(content: string): string | null {
  for (let index = 0; index < content.length; index += 1) {
    const opener = content[index];
    if (opener !== "{" && opener !== "[") {
      continue;
    }

    const closer = opener === "{" ? "}" : "]";
    let depth = 0;
    let inString = false;
    let escaped = false;

    for (let cursor = index; cursor < content.length; cursor += 1) {
      const char = content[cursor];
      if (inString) {
        if (escaped) {
          escaped = false;
          continue;
        }
        if (char === "\\") {
          escaped = true;
          continue;
        }
        if (char === "\"") {
          inString = false;
        }
        continue;
      }

      if (char === "\"") {
        inString = true;
        continue;
      }

      if (char === opener) {
        depth += 1;
        continue;
      }

      if (char === closer) {
        depth -= 1;
        if (depth === 0) {
          return content.slice(index, cursor + 1);
        }
      }
    }
  }

  return null;
}

function normalizeJsonishBlock(content: string): string {
  const withoutTrailingCommas = content.replace(/,\s*([}\]])/g, "$1");
  const quotedKeys = withoutTrailingCommas.replace(/([{,]\s*)([A-Za-z_][\w-]*)(\s*:)/g, '$1"$2"$3');

  return quotedKeys.replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, (_match, inner: string) =>
    JSON.stringify(inner.replace(/\\'/g, "'")),
  );
}

function extractJsonishBlock(content: string): unknown | null {
  const extracted = extractFirstJsonBlock(content);
  if (!extracted) {
    return null;
  }

  return JSON.parse(normalizeJsonishBlock(extracted));
}

function extractStructuredJson(content: string): unknown {
  const stripped = content
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^```json\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  try {
    return JSON.parse(stripped);
  } catch {
    const extracted = extractFirstJsonBlock(stripped);
    if (extracted) {
      try {
        return JSON.parse(extracted);
      } catch {
        const jsonishBlock = extractJsonishBlock(stripped);
        if (jsonishBlock) {
          return jsonishBlock;
        }
      }
    }
  }

  throw new Error(`Unable to parse taskSpec JSON from model output: ${content.slice(0, 200)}`);
}

function normalizeSkillNames(value: unknown, fallback: TaskSpec["preferredSkills"]): TaskSpec["preferredSkills"] {
  if (!Array.isArray(value)) {
    return fallback;
  }

  return value
    .filter((item): item is string => typeof item === "string")
    .filter((item): item is NonNullable<TaskSpec["preferredSkills"]>[number] =>
      [
        "open_page",
        "observe_page",
        "read_table",
        "read_form",
        "search_keyword",
        "click_action",
        "fill_form",
        "submit_and_wait",
        "verify_status",
        "summarize_findings",
        "invoke_capability",
      ].includes(item),
    );
}

function buildCapabilityInvocationInput(input: string): Record<string, unknown> | undefined {
  if (isAlibabaDataInsightsCapabilityPrompt(input)) {
    return {
      capabilityInvocationRouting: "explicit",
      capabilityInvocation: {
        capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
        operation: "monitor_dashboard",
        target: "seller_data_dashboard",
        payload: {
          moduleName: "Alibaba Data Insights",
          pageSurface: "dashboard",
        },
        constraints: [
          "Readonly only; do not execute any write action.",
          "Use the capability platform layer instead of selector-level browser actions.",
        ],
        expectedResult:
          "Return the current Alibaba data-insights dashboard monitoring state, evidence summary, guardrails, and next evaluation path.",
        verifierHints: [
          "Finalize only when the capability returns a readonly dashboard monitor result with stable evidence.",
          "Do not treat readonly monitor status as a write-action pathway.",
        ],
        approvalRequirement: "none",
        selectionReason:
          "The task explicitly asks for Alibaba data-insights readonly monitoring, which matches the stable dashboard_readonly_monitor capability.",
      },
      expectedPageType: "seller_data_dashboard",
    };
  }

  if (isAlibabaTradeManagementCapabilityPrompt(input)) {
    return {
      capabilityInvocationRouting: "explicit",
      capabilityInvocation: {
        capabilityId: "alibaba.trade_management.list_state_monitor",
        operation: "monitor_list_state",
        target: "seller_trade_list",
        payload: {
          moduleName: "Alibaba Trade Management",
          pageSurface: "list",
          expectedSemantics: "reachable_but_empty_is_business_success",
        },
        constraints: [
          "Readonly only; do not execute any write action.",
          "Treat reachable-but-empty as a successful business-state observation, not a technical failure.",
          "Use the capability platform layer instead of selector-level browser actions.",
        ],
        expectedResult:
          "Return the current Alibaba trade-management list monitoring state, including surfaceState, reachabilityState, recordCount, guardrails, and next evaluation path.",
        verifierHints: [
          "Finalize when the list-state monitor returns a stable readonly result, even when the page is reachable but empty.",
          "Do not treat empty / reachable_but_empty as a technical failure.",
        ],
        approvalRequirement: "none",
        selectionReason:
          "The task explicitly asks for Alibaba trade-management list-state readonly monitoring, which matches the stable trade_management.list_state_monitor capability.",
      },
      expectedPageType: "alibaba_operational_list",
      pageKind: "seller_trade_list",
    };
  }

  if (isAlibabaInquiryCommunicationCapabilityPrompt(input)) {
    return {
      capabilityInvocationRouting: "explicit",
      capabilityInvocation: {
        capabilityId: "alibaba.inquiry_communication.list_state_monitor",
        operation: "monitor_list_state",
        target: "seller_message_list",
        payload: {
          moduleName: "Alibaba Inquiry Communication",
          pageSurface: "list",
          expectedSemantics: "reachable_but_empty_is_business_success",
        },
        constraints: [
          "Readonly only; do not execute any write action.",
          "Treat reachable-but-empty as a successful business-state observation, not a technical failure.",
          "Use the capability platform layer instead of selector-level browser actions.",
        ],
        expectedResult:
          "Return the current Alibaba inquiry-communication list monitoring state, including surfaceState, reachabilityState, recordCount, guardrails, and next evaluation path.",
        verifierHints: [
          "Finalize when the list-state monitor returns a stable readonly result, even when the page is reachable but empty.",
          "Do not treat empty / reachable_but_empty as a technical failure.",
        ],
        approvalRequirement: "none",
        selectionReason:
          "The task explicitly asks for Alibaba inquiry-communication list-state readonly monitoring, which matches the stable inquiry_communication.list_state_monitor capability.",
      },
      expectedPageType: "alibaba_operational_list",
      pageKind: "seller_message_list",
    };
  }

  return undefined;
}

function normalizeTaskSpecFromProvider(result: ProviderTaskSpecDraft, fallback: TaskSpec): TaskSpec {
  const normalizedConstraints = normalizeStringList(result.constraints as string[] | string | undefined) ?? fallback.constraints;
  const normalizedSearchKeywords =
    normalizeStringList(result.searchKeywords as string[] | string | undefined) ?? fallback.searchKeywords;
  const normalizedBrowserSession = normalizeRecordValue(result.browserSession) ?? fallback.browserSession;
  const normalizedInput = normalizeRecordValue(result.input) ?? fallback.input;
  const normalizedAllowedDomains = Array.isArray(result.allowedDomains)
    ? result.allowedDomains.filter((item): item is string => typeof item === "string" && Boolean(item.trim()))
    : fallback.allowedDomains;
  const normalizedApprovalTokens = Array.isArray(result.approvalTokens)
    ? result.approvalTokens.filter((item): item is string => typeof item === "string" && Boolean(item.trim()))
    : fallback.approvalTokens;

  return taskSpecSchema.parse({
    ...fallback,
    ...result,
    taskId: pickNonEmptyString(result.taskId, fallback.taskId),
    title: pickNonEmptyString(result.title, fallback.title),
    goal: pickNonEmptyString(result.goal, fallback.goal),
    startUrl: pickNonEmptyString(result.startUrl, fallback.startUrl),
    expectedOutcome: pickNonEmptyString(result.expectedOutcome, fallback.expectedOutcome),
    allowedDomains: normalizedAllowedDomains,
    constraints: normalizedConstraints,
    searchKeywords: normalizedSearchKeywords,
    browserSession: normalizedBrowserSession,
    input: normalizedInput,
    expectedOutput:
      typeof result.expectedOutput === "string" && result.expectedOutput.trim().length > 0
        ? result.expectedOutput.trim()
        : fallback.expectedOutput,
    mode:
      result.mode === "read_only" || result.mode === "read_then_write" || result.mode === "write"
        ? result.mode
        : fallback.mode,
    preferredSkills: normalizeSkillNames(result.preferredSkills, fallback.preferredSkills),
    approvalTokens: normalizedApprovalTokens,
  });
}

export function isConcreteBrowserTaskPrompt(taskPrompt: string): boolean {
  const trimmed = taskPrompt.trim();
  if (trimmed.length < 8) {
    return false;
  }

  return Boolean(
    trimmed.match(/https?:\/\/|(?:[a-z0-9-]+\.)+[a-z]{2,}/i) || includesAnyKeyword(trimmed, CONCRETE_TASK_KEYWORDS),
  );
}

export function understandNaturalLanguageTask(input: string): TaskSpec {
  const normalizedInput = input.trim();
  const title = deriveTitle(normalizedInput);
  const startUrl = deriveStartUrl(normalizedInput);
  const searchKeywords = deriveSearchKeywords(normalizedInput);
  const expectedText = searchKeywords?.[0];
  const startHost = new URL(startUrl).hostname;
  const taskIdSeed = createHash("sha1").update(normalizedInput).digest("hex").slice(0, 8);
  const mode = deriveMode(normalizedInput);
  const constraints = [
    "Use skill-level planning only; do not emit selector-level browser actions.",
    mode === "read_only"
      ? "Readonly task: no form submission or state-changing actions."
      : "Only perform actions explicitly required by the task.",
    `Stay within allowed domains derived from ${startHost}.`,
  ];
  const expectedOutput = deriveExpectedOutput(normalizedInput);
  const expectedOutcome = deriveExpectedOutcome(normalizedInput);
  const capabilityInvocationInput = buildCapabilityInvocationInput(normalizedInput);

  return taskSpecSchema.parse({
    taskId: `${slugify(title)}-${taskIdSeed}`,
    title,
    goal: normalizedInput,
    startUrl,
    allowedDomains: deriveAllowedDomains(startUrl),
    expectedOutcome,
    expectedOutput,
    constraints,
    mode,
    preferredSkills: derivePreferredSkills(normalizedInput),
    searchKeywords,
    browserSession: {
      profileId: startHost.replace(/\./g, "-"),
      persistProfile: true,
      reuseCookies: true,
      loginCheck: {
        urlIncludes: [new URL(startUrl).pathname.split("/").filter(Boolean).slice(-1)[0] ?? startHost],
        ...(expectedText ? { textIncludes: [expectedText] } : {}),
      },
    },
    input: {
      ...(expectedText ? { expectedText } : {}),
      expectedUrlIncludes: new URL(startUrl).pathname || "/",
      ...(capabilityInvocationInput ?? {}),
    },
  });
}

export async function understandNaturalLanguageTaskWithProvider(
  input: string,
  config: BrainConfig,
  tracer: Tracer,
  options?: {
    runId?: string;
    taskId?: string;
  },
): Promise<TaskSpec> {
  const router = new LiteLLMRouter(config, tracer);
  const runId = options?.runId ?? `task-understanding-${Date.now()}`;
  const fallback = understandNaturalLanguageTask(input);

  const rawResponse = await router.invokeText({
    role: "planner_model",
    messages: [
      {
        role: "system",
        content: [
          "You convert a natural-language browser task into a structured taskSpec JSON object.",
          "Return JSON only.",
          "Do not emit selector-level browser actions, XPath, coordinates, or raw click/type scripts.",
          "Keep the result at the goal/constraint/skill-planning level.",
          "Always include these fields:",
          "taskId, title, goal, startUrl, allowedDomains, expectedOutcome, expectedOutput, constraints, mode, preferredSkills, searchKeywords, browserSession, input.",
          "If the task does not specify a concrete URL, use https://example.com as a placeholder startUrl and constrain the domain to example.com.",
          "For readonly reading/report tasks, set mode to read_only.",
          "preferredSkills must only use these values: open_page, observe_page, read_table, read_form, search_keyword, click_action, fill_form, submit_and_wait, verify_status, summarize_findings, invoke_capability.",
        ].join("\n"),
      },
      {
        role: "user",
        content: ["Natural-language task:", input.trim(), "", "Return a valid taskSpec JSON object."].join("\n"),
      },
    ],
    metadata: {
      taskId: options?.taskId ?? "task-understanding",
      runId,
      nodeName: "task_understanding",
      promptVersion: config.langfuse.promptVersion,
    },
    fallbackValue: () => JSON.stringify(fallback),
  });

  const parsedResult = extractStructuredJson(rawResponse) as ProviderTaskSpecDraft;
  const normalizedResult = normalizeTaskSpecFromProvider(parsedResult, fallback);
  const ensuredResult = taskSpecSchema.parse({
    ...normalizedResult,
    expectedOutput: normalizedResult.expectedOutput ?? fallback.expectedOutput,
    constraints: normalizedResult.constraints?.length ? normalizedResult.constraints : fallback.constraints,
    mode: normalizedResult.mode ?? fallback.mode,
  });

  if (!ensuredResult.expectedOutput || !ensuredResult.constraints?.length || !ensuredResult.mode) {
    throw new Error("Provider task understanding response did not include required fields: expectedOutput, constraints, or mode.");
  }

  return ensuredResult;
}
