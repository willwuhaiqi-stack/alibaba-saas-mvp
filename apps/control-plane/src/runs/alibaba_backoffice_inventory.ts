import type { FinalReport } from "@browser-brain/shared";

import {
  DEFAULT_ALIBABA_DATA_DASHBOARD_URL,
  DEFAULT_ALIBABA_PRODUCT_LIST_URL,
  DEFAULT_ALIBABA_SELLER_HOME_URL,
} from "./alibaba_real_readonly";

export type AlibabaPageType = "dashboard" | "list" | "detail" | "form" | "unknown";
export type AlibabaModuleCategory = "overview" | "list" | "detail" | "form" | "dashboard" | "special";
export type AlibabaAuditPriority = "P0" | "P1" | "P2";
export type AlibabaReachability = "verified" | "visible" | "missing";
export type AlibabaModuleVerificationStatus =
  | "verified_reachable_with_data"
  | "verified_reachable_but_empty"
  | "visible_not_verified"
  | "blocked_auth"
  | "blocked_permission"
  | "blocked_unknown";
export type AlibabaDataState = "empty" | "non-empty" | "unknown";
export type CapabilityMaturity = "A" | "B" | "C";
export type AlibabaListAuditUpgradeState =
  | "verified_reachable_but_empty"
  | "verified_reachable_with_few_records"
  | "verified_reachable_with_enough_records"
  | "completed_audit_ready";

export interface AlibabaDiscoveredModule {
  moduleName: string;
  route: string | null;
  evidencePaths: string[];
}

export interface AlibabaEmptyStateEvidence {
  kind: "text" | "selector" | "region";
  value: string;
}

export interface AlibabaEmptyStateReport {
  moduleName: string;
  targetUrl: string;
  finalUrl: string;
  pageTitle: string;
  pageType: AlibabaPageType;
  reachability: "reachable";
  verificationStatus: AlibabaModuleVerificationStatus;
  dataState: AlibabaDataState;
  emptyStateEvidence: AlibabaEmptyStateEvidence[];
  missingDataReason: string;
  businessMeaning: string;
  rerunConditions: string[];
  readonlyNotice: string;
  evidencePaths: string[];
}

export interface AlibabaVisibleRecordSummary {
  title: string;
  subject?: string | null;
  status?: string | null;
  time?: string | null;
  owner?: string | null;
  amountOrStage?: string | null;
  actionSummary?: string | null;
}

export interface AlibabaFewRecordsReportTemplate {
  moduleName: string;
  appliesWhen: string;
  currentState: AlibabaListAuditUpgradeState;
  pageType: AlibabaPageType;
  requiredOutputFields: string[];
  pageInfoTemplate: string;
  visibleRecordSummaryTemplate: string;
  cannotCompleteFullAuditReason: string;
  businessJudgementTemplate: string;
  completedAuditUpgradeCondition: string;
  readonlyNotice: string;
}

export interface AlibabaCompletedAuditUpgradeEntry {
  moduleName: string;
  triggerCondition: string;
  currentState: AlibabaListAuditUpgradeState;
  nextState: AlibabaListAuditUpgradeState;
  reusableRunner: string;
  reusableReportPath: string;
  reusableFinalReportPath: string;
  notes: string;
}

export interface AlibabaExecutiveReportUpgradeRule {
  moduleName: string;
  whenRecordCountIsOneToFour: string;
  whenRecordCountIsAtLeastFive: string;
  managementMeaning: string;
}

export interface AlibabaModuleMapEntry {
  moduleName: string;
  route: string | null;
  pageType: AlibabaPageType;
  category: AlibabaModuleCategory;
  reachability: AlibabaReachability;
  verificationStatus: AlibabaModuleVerificationStatus;
  dataState: AlibabaDataState;
  suitableForReadonlyAudit: boolean;
  verified: boolean;
  priority: AlibabaAuditPriority;
  listAuditUpgradeState: AlibabaListAuditUpgradeState | null;
  recordCount: number | null;
  evidencePaths: string[];
  notes: string;
}

export interface AlibabaOptimizationSuggestion {
  moduleName: string;
  currentProblem: string;
  impact: string;
  recommendation: string;
  priority: AlibabaAuditPriority;
  suitableForAutomation: boolean;
  platformCapabilityCandidate: boolean;
  evidencePaths: string[];
}

export interface AlibabaPlatformCapabilityItem {
  capabilityArea: string;
  capabilityName: string;
  maturity: CapabilityMaturity;
  currentState: string;
  nextGap: string;
  evidencePaths: string[];
}

export interface AlibabaInventoryReport {
  generatedAt: string;
  sourceRunId: string;
  moduleMap: AlibabaModuleMapEntry[];
  emptyStateReports: AlibabaEmptyStateReport[];
  fewRecordsTemplates: AlibabaFewRecordsReportTemplate[];
  completedAuditUpgradeEntries: AlibabaCompletedAuditUpgradeEntry[];
  executiveReportUpgradeRules: AlibabaExecutiveReportUpgradeRule[];
  optimizationSuggestions: AlibabaOptimizationSuggestion[];
  platformCapabilities: AlibabaPlatformCapabilityItem[];
}

export interface AlibabaEmptyStateArtifactInput {
  moduleName: string;
  targetUrl: string;
  finalUrl: string;
  pageTitle: string;
  pageType: AlibabaPageType;
  matchedSelectors: string[];
  blockingLayer: string;
  snapshotText?: string;
  evidencePaths: string[];
}

export const MODULE = {
  sellerHome: "\u540e\u53f0\u9996\u9875",
  home: "\u9996\u9875",
  productList: "\u5546\u54c1\u7ba1\u7406",
  dataDashboard: "\u6570\u636e\u53c2\u8c0b",
  trade: "\u4ea4\u6613\u7ba1\u7406",
  message: "\u5546\u673a\u6c9f\u901a",
  allBackoffice: "\u5168\u540e\u53f0\u5165\u53e3\u53d1\u73b0",
} as const;

const KNOWN_ROUTES: Record<string, string> = {
  [MODULE.sellerHome]: DEFAULT_ALIBABA_SELLER_HOME_URL,
  [MODULE.home]: DEFAULT_ALIBABA_SELLER_HOME_URL,
  [MODULE.productList]: DEFAULT_ALIBABA_PRODUCT_LIST_URL,
  [MODULE.dataDashboard]: DEFAULT_ALIBABA_DATA_DASHBOARD_URL,
  [MODULE.trade]: "https://biz.alibaba.com/trade/overview/home.html",
  [MODULE.message]: "https://message.alibaba.com/message/trans/onepageBridge.htm",
};

const PAGE_KIND_TO_MODULE: Record<string, string> = {
  seller_home_dashboard: MODULE.sellerHome,
  backend_product_list: MODULE.productList,
  seller_data_dashboard: MODULE.dataDashboard,
};

const EMPTY_PATTERNS = [
  { pattern: /\u5f53\u524d\u8fd8\u6ca1\u6709\u8ba2\u5355/, evidence: "\u5f53\u524d\u8fd8\u6ca1\u6709\u8ba2\u5355" },
  { pattern: /0 result\(s\)/i, evidence: "0 result(s)" },
  { pattern: /\u6682\u65e0\u6570\u636e\u5c55\u793a/, evidence: "\u6682\u65e0\u6570\u636e\u5c55\u793a" },
  { pattern: /\u6682\u65e0\u6570\u636e/, evidence: "\u6682\u65e0\u6570\u636e" },
];

const P1_LIST_MODULES = new Set([MODULE.trade, MODULE.message]);

function dedupe<T>(values: T[]): T[] {
  return [...new Set(values)];
}

function mergeEvidencePaths(...pathLists: string[][]): string[] {
  return dedupe(pathLists.flat().filter((value) => value.trim().length > 0));
}

export function inferAlibabaPageType(moduleName: string, route: string | null): AlibabaPageType {
  const value = `${moduleName} ${route ?? ""}`.toLowerCase();
  if (/(\u6570\u636e\u53c2\u8c0b|\u6570\u636e)/.test(moduleName) || value.includes("data.alibaba.com")) return "dashboard";
  if (/(\u9996\u9875|\u6982\u89c8)/.test(moduleName) || value.includes("/index.htm")) return "dashboard";
  if (/(\u7ba1\u7406|\u5217\u8868|\u6d88\u606f|\u5546\u673a|\u6c9f\u901a|\u5ba2\u6237|\u4ea4\u6613|\u8ba2\u5355|\u670d\u52a1|\u8d44\u91d1|\u7269\u6d41)/.test(moduleName) || value.includes("manage") || value.includes("list") || value.includes("overview")) return "list";
  if (/\u8be6\u60c5/.test(moduleName) || value.includes("detail")) return "detail";
  if (/(\u8868\u5355|\u7f16\u8f91|\u53d1\u5e03|\u521b\u5efa)/.test(moduleName) || value.includes("form") || value.includes("edit")) return "form";
  return "unknown";
}

export function inferAlibabaModuleCategory(pageType: AlibabaPageType, moduleName: string): AlibabaModuleCategory {
  if (/(\u9996\u9875|\u6982\u89c8)/.test(moduleName)) return "overview";
  if (/(\u6570\u636e\u53c2\u8c0b|\u6570\u636e)/.test(moduleName) || pageType === "dashboard") return "dashboard";
  if (pageType === "list") return "list";
  if (pageType === "detail") return "detail";
  if (pageType === "form") return "form";
  return "special";
}

export function inferAlibabaAuditPriority(moduleName: string, pageType: AlibabaPageType, verified: boolean): AlibabaAuditPriority {
  if (verified && [MODULE.sellerHome, MODULE.productList, MODULE.dataDashboard].includes(moduleName as never)) return "P0";
  if ([MODULE.trade, MODULE.message].includes(moduleName as never)) return "P1";
  if (pageType === "list" || pageType === "detail") return "P1";
  return "P2";
}

export function classifyAlibabaEmptyListState(input: {
  pageType: AlibabaPageType;
  matchedSelectors?: string[];
  snapshotText?: string;
}): { verificationStatus: AlibabaModuleVerificationStatus; dataState: AlibabaDataState; emptyStateEvidence: AlibabaEmptyStateEvidence[] } {
  if (input.pageType !== "list") return { verificationStatus: "blocked_unknown", dataState: "unknown", emptyStateEvidence: [] };
  const source = `${input.snapshotText ?? ""}\n${(input.matchedSelectors ?? []).join("\n")}`;
  const evidence: AlibabaEmptyStateEvidence[] = (input.matchedSelectors ?? []).map((selector) => ({ kind: "selector", value: selector }));
  for (const item of EMPTY_PATTERNS) if (item.pattern.test(source)) evidence.push({ kind: "text", value: item.evidence });
  const deduped = evidence.filter((item, index, list) => list.findIndex((candidate) => candidate.kind === item.kind && candidate.value === item.value) === index);
  if (deduped.length > 0) return { verificationStatus: "verified_reachable_but_empty", dataState: "empty", emptyStateEvidence: deduped };
  return { verificationStatus: "blocked_unknown", dataState: "unknown", emptyStateEvidence: [] };
}

export function classifyAlibabaListAuditUpgradeState(recordCount: number): {
  currentState: AlibabaListAuditUpgradeState;
  nextState: AlibabaListAuditUpgradeState | null;
  dataState: AlibabaDataState;
} {
  if (recordCount <= 0) {
    return {
      currentState: "verified_reachable_but_empty",
      nextState: null,
      dataState: "empty",
    };
  }

  if (recordCount < 5) {
    return {
      currentState: "verified_reachable_with_few_records",
      nextState: null,
      dataState: "non-empty",
    };
  }

  return {
    currentState: "verified_reachable_with_enough_records",
    nextState: "completed_audit_ready",
    dataState: "non-empty",
  };
}

function emptyBusinessMeaning(moduleName: string): string {
  if (moduleName === MODULE.trade) return "\u771f\u5b9e\u8ba2\u5355\u5217\u8868\u53ef\u8fbe\uff0c\u4f46\u5f53\u524d\u5904\u4e8e\u65b0\u624b\u6001 / \u96f6\u8ba2\u5355\u6001\u3002";
  if (moduleName === MODULE.message) return "\u771f\u5b9e\u5546\u673a\u5217\u8868\u53ef\u8fbe\uff0c\u4f46\u5f53\u524d\u5904\u4e8e\u96f6\u5546\u673a / \u96f6\u8be2\u76d8\u6001\u3002";
  return "\u9875\u9762\u771f\u5b9e\u53ef\u8fbe\uff0c\u4f46\u6682\u65e0\u53ef\u5ba1\u8ba1\u4e1a\u52a1\u8bb0\u5f55\u3002";
}

function emptyRerunConditions(moduleName: string): string[] {
  if (moduleName === MODULE.trade) return [
    "\u5f53\u4ea4\u6613\u7ba1\u7406\u9875\u51fa\u73b0\u771f\u5b9e\u8ba2\u5355 >= 1 \u65f6\u91cd\u8dd1\u7a7a\u6001\u6821\u9a8c\u3002",
    "\u5f53\u4ea4\u6613\u7ba1\u7406\u9875\u51fa\u73b0\u771f\u5b9e\u8ba2\u5355 >= 5 \u65f6\u5347\u7ea7\u4e3a completed \u5ba1\u8ba1\u3002",
  ];
  if (moduleName === MODULE.message) return [
    "\u5f53\u5546\u673a\u6c9f\u901a\u9875\u51fa\u73b0\u771f\u5b9e\u5546\u673a >= 1 \u65f6\u91cd\u8dd1\u7a7a\u6001\u6821\u9a8c\u3002",
    "\u5f53\u5546\u673a\u6c9f\u901a\u9875\u51fa\u73b0\u771f\u5b9e\u5546\u673a >= 5 \u65f6\u5347\u7ea7\u4e3a completed \u5ba1\u8ba1\u3002",
  ];
  return ["\u5f53\u9875\u9762\u51fa\u73b0\u771f\u5b9e\u8bb0\u5f55 >= 1 \u65f6\u91cd\u8dd1\u6821\u9a8c\u3002", "\u5f53\u9875\u9762\u51fa\u73b0\u771f\u5b9e\u8bb0\u5f55 >= 5 \u65f6\u5347\u7ea7\u4e3a completed \u5ba1\u8ba1\u3002"];
}

export function buildAlibabaEmptyStateReadonlyReport(input: AlibabaEmptyStateArtifactInput): AlibabaEmptyStateReport {
  const classified = classifyAlibabaEmptyListState({ pageType: input.pageType, matchedSelectors: input.matchedSelectors, snapshotText: input.snapshotText });
  return {
    moduleName: input.moduleName,
    targetUrl: input.targetUrl,
    finalUrl: input.finalUrl,
    pageTitle: input.pageTitle,
    pageType: input.pageType,
    reachability: "reachable",
    verificationStatus: classified.verificationStatus,
    dataState: classified.dataState,
    emptyStateEvidence: classified.emptyStateEvidence,
    missingDataReason: "\u9875\u9762\u771f\u5b9e\u53ef\u8fbe\u4e14\u5217\u8868\u7ed3\u6784\u6b63\u786e\uff0c\u4f46\u5f53\u524d\u6ca1\u6709\u8db3\u591f\u7684\u771f\u5b9e\u4e1a\u52a1\u8bb0\u5f55\uff0c\u65e0\u6cd5\u5b8c\u6210\u524d 5 \u6761\u7ed3\u6784\u5316\u63d0\u53d6\u3002",
    businessMeaning: emptyBusinessMeaning(input.moduleName),
    rerunConditions: emptyRerunConditions(input.moduleName),
    readonlyNotice: "Read-only only; no write actions were executed.",
    evidencePaths: dedupe(input.evidencePaths),
  };
}

export function buildAlibabaFewRecordsReportTemplate(moduleName: string): AlibabaFewRecordsReportTemplate {
  return {
    moduleName,
    appliesWhen: "1~4 条真实记录",
    currentState: "verified_reachable_with_few_records",
    pageType: "list",
    requiredOutputFields: [
      "模块名称",
      "targetUrl / finalUrl",
      "pageTitle / pageType",
      "可见真实记录摘要",
      "当前不能完成 full audit 的原因",
      "当前业务判断",
      "升级为 completed 的条件",
      "Read-only only; no write actions were executed.",
    ],
    pageInfoTemplate: "页面真实可达，列表结构正确，已出现少量真实业务记录。",
    visibleRecordSummaryTemplate:
      "按页面可见字段输出前 1~4 条记录摘要，优先包含主标题、对象名、状态、时间、负责人、金额/阶段、操作列摘要。",
    cannotCompleteFullAuditReason:
      "当前真实记录不足 5 条，不适合产出完整列表审计报告，但已足够进入少量真实记录模板。",
    businessJudgementTemplate:
      moduleName === MODULE.trade
        ? "订单模块已开始出现真实业务数据，可先做趋势观察和少量订单结构判断。"
        : "商机模块已开始出现真实业务数据，可先做询盘来源、状态和跟进节奏判断。",
    completedAuditUpgradeCondition:
      moduleName === MODULE.trade
        ? "当真实订单 >= 5 条时，升级为 completed 交易管理审计。"
        : "当真实商机/询盘 >= 5 条时，升级为 completed 商机沟通审计。",
    readonlyNotice: "Read-only only; no write actions were executed.",
  };
}

export function buildAlibabaCompletedAuditUpgradeEntry(moduleName: string): AlibabaCompletedAuditUpgradeEntry {
  return {
    moduleName,
    triggerCondition:
      moduleName === MODULE.trade
        ? "交易管理页面真实订单 >= 5 条"
        : "商机沟通页面真实商机/询盘 >= 5 条",
    currentState: "verified_reachable_with_enough_records",
    nextState: "completed_audit_ready",
    reusableRunner: "复用现有阿里真实只读 runner / final-report 收口，不新开平行实现。",
    reusableReportPath: "复用现有 inventory / pageSections / 统一优化建议模板。",
    reusableFinalReportPath: "复用现有 panel Final Report 和 report markdown 收口。",
    notes:
      moduleName === MODULE.trade
        ? "一旦订单数达标，直接沿现有列表页只读审计链进入 completed。"
        : "一旦商机记录达标，直接沿现有列表页只读审计链进入 completed。",
  };
}

export function buildAlibabaExecutiveReportUpgradeRule(moduleName: string): AlibabaExecutiveReportUpgradeRule {
  return {
    moduleName,
    whenRecordCountIsOneToFour:
      moduleName === MODULE.trade
        ? "在老板版报告中写为：交易管理已出现少量真实订单，可开始做初步订单结构观察，但暂不做完整订单审计。"
        : "在老板版报告中写为：商机沟通已出现少量真实商机，可开始做初步商机质量观察，但暂不做完整商机审计。",
    whenRecordCountIsAtLeastFive:
      moduleName === MODULE.trade
        ? "在老板版报告中升级为：交易管理已具备完整订单审计条件，可输出前 5 条真实订单结果与业务判断。"
        : "在老板版报告中升级为：商机沟通已具备完整商机审计条件，可输出前 5 条真实商机结果与业务判断。",
    managementMeaning:
      moduleName === MODULE.trade
        ? "订单数据出现后，平台可从“页面可达”升级到“可做业务履约分析”。"
        : "商机数据出现后，平台可从“页面可达”升级到“可做询盘与跟进分析”。",
  };
}

export function buildAlibabaModuleMap(
  discoveredModules: AlibabaDiscoveredModule[],
  finalReport: FinalReport,
  sharedEvidencePaths: string[],
  emptyStateReports: AlibabaEmptyStateReport[] = [],
): AlibabaModuleMapEntry[] {
  const moduleMap = new Map<string, AlibabaModuleMapEntry>();

  for (const section of finalReport.pageSections ?? []) {
    const moduleName = PAGE_KIND_TO_MODULE[section.pageKind] ?? section.heading;
    const route = KNOWN_ROUTES[moduleName] ?? null;
    const pageType = inferAlibabaPageType(moduleName, route);
    const recordCount =
      pageType === "list"
        ? section.visibleRowCount ?? section.deliverableItems?.length ?? null
        : null;
    const upgradeState =
      pageType === "list" && recordCount !== null
        ? classifyAlibabaListAuditUpgradeState(recordCount).nextState ??
          classifyAlibabaListAuditUpgradeState(recordCount).currentState
        : null;
    moduleMap.set(moduleName, {
      moduleName,
      route,
      pageType,
      category: inferAlibabaModuleCategory(pageType, moduleName),
      reachability: "verified",
      verificationStatus: "verified_reachable_with_data",
      dataState: "non-empty",
      suitableForReadonlyAudit: true,
      verified: true,
      priority: inferAlibabaAuditPriority(moduleName, pageType, true),
      listAuditUpgradeState: upgradeState,
      recordCount,
      evidencePaths: mergeEvidencePaths(sharedEvidencePaths),
      notes: `verified pageKind=${section.pageKind}`,
    });
  }

  for (const discovered of discoveredModules) {
    if (moduleMap.has(discovered.moduleName)) continue;
    const route = discovered.route ?? KNOWN_ROUTES[discovered.moduleName] ?? null;
    const pageType = inferAlibabaPageType(discovered.moduleName, route);
    moduleMap.set(discovered.moduleName, {
      moduleName: discovered.moduleName,
      route,
      pageType,
      category: inferAlibabaModuleCategory(pageType, discovered.moduleName),
      reachability: route ? "visible" : "missing",
      verificationStatus: "visible_not_verified",
      dataState: "unknown",
      suitableForReadonlyAudit: !/\u8d44\u91d1\u7ba1\u7406/.test(discovered.moduleName),
      verified: false,
      priority: inferAlibabaAuditPriority(discovered.moduleName, pageType, false),
      listAuditUpgradeState: null,
      recordCount: null,
      evidencePaths: mergeEvidencePaths(sharedEvidencePaths, discovered.evidencePaths),
      notes: route ? "visible module entry from real seller backend" : "module name visible without stable route",
    });
  }

  for (const emptyReport of emptyStateReports) {
    const emptyUpgrade = classifyAlibabaListAuditUpgradeState(0);
    moduleMap.set(emptyReport.moduleName, {
      moduleName: emptyReport.moduleName,
      route: emptyReport.finalUrl || emptyReport.targetUrl,
      pageType: emptyReport.pageType,
      category: inferAlibabaModuleCategory(emptyReport.pageType, emptyReport.moduleName),
      reachability: "verified",
      verificationStatus: emptyReport.verificationStatus,
      dataState: emptyReport.dataState,
      suitableForReadonlyAudit: true,
      verified: true,
      priority: inferAlibabaAuditPriority(emptyReport.moduleName, emptyReport.pageType, false),
      listAuditUpgradeState: emptyUpgrade.currentState,
      recordCount: 0,
      evidencePaths: mergeEvidencePaths(moduleMap.get(emptyReport.moduleName)?.evidencePaths ?? [], emptyReport.evidencePaths),
      notes: emptyReport.businessMeaning,
    });
  }

  return [...moduleMap.values()].sort((left, right) => {
    if (left.priority !== right.priority) return left.priority.localeCompare(right.priority);
    return left.moduleName.localeCompare(right.moduleName, "zh-Hans-CN");
  });
}

export function buildAlibabaEmptyStateOptimizationSuggestions(emptyStateReports: AlibabaEmptyStateReport[]): AlibabaOptimizationSuggestion[] {
  return emptyStateReports.map((report) => ({
    moduleName: report.moduleName,
    currentProblem: report.moduleName === MODULE.trade
      ? "\u4ea4\u6613\u7ba1\u7406\u9875\u771f\u5b9e\u53ef\u8fbe\uff0c\u4f46\u5f53\u524d\u8ba2\u5355\u5217\u8868\u4e3a\u7a7a\u3002"
      : report.moduleName === MODULE.message
        ? "\u5546\u673a\u6c9f\u901a\u9875\u771f\u5b9e\u53ef\u8fbe\uff0c\u4f46\u5f53\u524d\u5546\u673a\u5217\u8868\u4e3a\u7a7a\u3002"
        : "\u5f53\u524d\u5217\u8868\u9875\u771f\u5b9e\u53ef\u8fbe\uff0c\u4f46\u5f53\u524d\u4e3a\u7a7a\u5217\u8868\u3002",
    impact: report.moduleName === MODULE.trade
      ? "\u65e0\u6cd5\u57fa\u4e8e\u771f\u5b9e\u8ba2\u5355\u505a\u5c65\u7ea6\u3001\u5f02\u5e38\u548c\u91d1\u989d\u5206\u6790\u3002"
      : report.moduleName === MODULE.message
        ? "\u65e0\u6cd5\u57fa\u4e8e\u771f\u5b9e\u5546\u673a\u505a\u56de\u590d\u6548\u7387\u548c\u8ddf\u8fdb\u72b6\u6001\u5206\u6790\u3002"
        : "\u65e0\u6cd5\u4ea7\u51fa\u771f\u5b9e\u8bb0\u5f55\u62a5\u544a\u3002",
    recommendation: report.moduleName === MODULE.trade
      ? "\u4fdd\u7559\u7a7a\u5217\u8868\u6a21\u677f\uff0c\u5f53\u8ba2\u5355 >= 1 \u65f6\u5347\u7ea7\u4e3a\u5c11\u91cf\u8bb0\u5f55\u6a21\u677f\uff0c>= 5 \u65f6\u5347\u7ea7\u4e3a completed \u5ba1\u8ba1\u3002"
      : report.moduleName === MODULE.message
        ? "\u4fdd\u7559\u7a7a\u5217\u8868\u6a21\u677f\uff0c\u5f53\u5546\u673a >= 1 \u65f6\u5347\u7ea7\u4e3a\u5c11\u91cf\u8bb0\u5f55\u6a21\u677f\uff0c>= 5 \u65f6\u5347\u7ea7\u4e3a completed \u5ba1\u8ba1\u3002"
        : "\u4fdd\u7559\u7a7a\u6001\u6a21\u677f\uff0c\u6570\u636e\u51fa\u73b0\u540e\u6309\u95e8\u69db\u5347\u7ea7\u3002",
    priority: "P1",
    suitableForAutomation: true,
    platformCapabilityCandidate: true,
    evidencePaths: report.evidencePaths,
  }));
}

export function buildAlibabaOptimizationSuggestions(report: AlibabaInventoryReport): AlibabaOptimizationSuggestion[] {
  const sharedEvidence = report.moduleMap.flatMap((entry) => entry.evidencePaths);
  const base: AlibabaOptimizationSuggestion[] = [
    {
      moduleName: MODULE.sellerHome,
      currentProblem: "\u9996\u9875\u4fe1\u53f7\u8f83\u591a\uff0c\u8fd8\u4e0d\u591f\u50cf\u7edf\u4e00\u5de1\u68c0\u770b\u677f\u3002",
      impact: "\u9996\u5c4f\u5224\u65ad\u6210\u672c\u9ad8\u3002",
      recommendation: "\u62c6\u6210 KPI\u3001\u5173\u952e\u98ce\u9669\u3001\u5f85\u5904\u7406\u4e09\u6bb5\u3002",
      priority: "P0",
      suitableForAutomation: true,
      platformCapabilityCandidate: true,
      evidencePaths: sharedEvidence,
    },
    {
      moduleName: MODULE.productList,
      currentProblem: "\u5546\u54c1\u5217\u8868\u53ef\u8bfb\uff0c\u4f46\u7a33\u5b9a\u5b9a\u4f4d\u4fe1\u606f\u8fd8\u4e0d\u591f\u3002",
      impact: "\u4eba\u5de5\u56de\u67e5\u6210\u672c\u9ad8\u3002",
      recommendation: "\u6c89\u6dc0\u884c\u952e\u3001\u5546\u54c1 ID \u6216\u53ef\u5b9a\u4f4d\u4fe1\u606f\u3002",
      priority: "P0",
      suitableForAutomation: true,
      platformCapabilityCandidate: true,
      evidencePaths: sharedEvidence,
    },
    {
      moduleName: MODULE.dataDashboard,
      currentProblem: "\u6570\u636e\u53c2\u8c0b KPI \u5df2\u53ef\u8bfb\uff0c\u4f46\u8fd8\u9700\u66f4\u6807\u51c6\u7684\u8d8b\u52bf schema\u3002",
      impact: "\u4f18\u5316\u5efa\u8bae\u7cbe\u5ea6\u53d7\u9650\u3002",
      recommendation: "\u62c6\u6210 KPI\u3001\u8d8b\u52bf\u3001\u6765\u6e90\u3001\u5730\u533a\u56db\u7c7b schema\u3002",
      priority: "P0",
      suitableForAutomation: true,
      platformCapabilityCandidate: true,
      evidencePaths: sharedEvidence,
    },
    {
      moduleName: MODULE.allBackoffice,
      currentProblem: "\u5168\u540e\u53f0\u6a21\u5757\u5df2\u53d1\u73b0\uff0c\u4f46\u4ecd\u9700\u66f4\u591a\u4ee3\u8868\u9875\u56de\u5199\u5730\u56fe\u3002",
      impact: "\u6269\u5c55\u901f\u5ea6\u4f9d\u8d56\u4eba\u5de5\u6478\u7d22\u3002",
      recommendation: "\u7ee7\u7eed\u6309 P0/P1 \u4ee3\u8868\u9875\u56de\u5199 route registry \u4e0e\u9a8c\u8bc1\u72b6\u6001\u3002",
      priority: "P1",
      suitableForAutomation: true,
      platformCapabilityCandidate: true,
      evidencePaths: sharedEvidence,
    },
  ];
  return [...base, ...buildAlibabaEmptyStateOptimizationSuggestions(report.emptyStateReports)];
}

export function buildAlibabaFewRecordsTemplates(): AlibabaFewRecordsReportTemplate[] {
  return [buildAlibabaFewRecordsReportTemplate(MODULE.trade), buildAlibabaFewRecordsReportTemplate(MODULE.message)];
}

export function buildAlibabaCompletedAuditUpgradeEntries(): AlibabaCompletedAuditUpgradeEntry[] {
  return [buildAlibabaCompletedAuditUpgradeEntry(MODULE.trade), buildAlibabaCompletedAuditUpgradeEntry(MODULE.message)];
}

export function buildAlibabaExecutiveReportUpgradeRules(): AlibabaExecutiveReportUpgradeRule[] {
  return [buildAlibabaExecutiveReportUpgradeRule(MODULE.trade), buildAlibabaExecutiveReportUpgradeRule(MODULE.message)];
}

export function buildAlibabaPlatformCapabilities(report: AlibabaInventoryReport): AlibabaPlatformCapabilityItem[] {
  const sharedEvidence = report.moduleMap.flatMap((entry) => entry.evidencePaths);
  return [
    { capabilityArea: "\u6d4f\u89c8\u5668\u63a5\u7ba1", capabilityName: "attach + CDP + seller \u767b\u5f55\u6001\u590d\u7528", maturity: "A", currentState: "\u771f\u5b9e\u5df2\u9a8c\u8bc1", nextGap: "\u7ee7\u7eed\u964d\u4f4e\u4eba\u5de5\u767b\u5f55\u6210\u672c", evidencePaths: sharedEvidence },
    { capabilityArea: "\u9875\u9762\u8bc6\u522b", capabilityName: "target/list/dashboard/auth \u8bc6\u522b", maturity: "A", currentState: "\u771f\u5b9e\u5df2\u9a8c\u8bc1", nextGap: "\u8865\u65e0\u6743\u9650\u9875\u548c\u8be6\u60c5\u9875", evidencePaths: sharedEvidence },
    { capabilityArea: "\u5217\u8868\u9875\u53ea\u8bfb\u5ba1\u8ba1", capabilityName: "\u5217\u540d + \u524d N \u6761\u8bb0\u5f55 + \u64cd\u4f5c\u6458\u8981", maturity: "A", currentState: "\u5546\u54c1\u5217\u8868\u9875\u5df2\u8dd1\u901a", nextGap: "\u8865\u5206\u9875\u4e0e\u7a33\u5b9a\u5b9a\u4f4d", evidencePaths: sharedEvidence },
    { capabilityArea: "\u770b\u677f\u9875\u53ea\u8bfb\u5ba1\u8ba1", capabilityName: "KPI / keySignals / pageSections", maturity: "A", currentState: "\u9996\u9875\u4e0e\u6570\u636e\u53c2\u8c0b\u9875\u5df2\u8dd1\u901a", nextGap: "\u8865\u66f4\u6807\u51c6\u7684 trend schema", evidencePaths: sharedEvidence },
    { capabilityArea: "\u6eda\u52a8\u4e0e\u91c7\u6837", capabilityName: "ARIA grid / \u5185\u90e8\u6eda\u52a8 / \u9996\u5c4f\u91c7\u6837", maturity: "A", currentState: "\u771f\u5b9e\u5217\u8868\u9875\u5df2\u9a8c\u8bc1", nextGap: "\u5168\u91cf\u91c7\u96c6\u672a\u505a\u6210", evidencePaths: sharedEvidence },
    { capabilityArea: "\u963b\u585e\u8bc1\u636e", capabilityName: "blocker.json + screenshot + snapshot", maturity: "A", currentState: "\u767b\u5f55\u963b\u585e\u4e0e\u7a7a\u5217\u8868\u963b\u585e\u5747\u5df2\u7ed3\u6784\u5316", nextGap: "\u7ee7\u7eed\u7edf\u4e00 taxonomy", evidencePaths: sharedEvidence },
    { capabilityArea: "\u805a\u5408\u4e0e\u5c55\u793a", capabilityName: "child task \u805a\u5408 + panel Final Report", maturity: "A", currentState: "multipage real audit \u5df2 completed", nextGap: "\u8865\u66f4\u7edf\u4e00\u7684\u4f18\u5316\u5efa\u8bae\u6a21\u677f", evidencePaths: sharedEvidence },
    { capabilityArea: "\u7a7a\u6001\u53ea\u8bfb\u5ba1\u8ba1", capabilityName: "\u7a7a\u5217\u8868 / \u65b0\u624b\u6001 / \u96f6\u6570\u636e\u6001", maturity: "A", currentState: "\u4ea4\u6613\u7ba1\u7406\u4e0e\u5546\u673a\u6c9f\u901a\u5df2\u6807\u51c6\u5316\u5f52\u7c7b", nextGap: "\u5f85\u771f\u5b9e\u6570\u636e\u540e\u5347\u7ea7\u8bb0\u5f55\u6a21\u677f", evidencePaths: sharedEvidence },
    { capabilityArea: "\u5217\u8868\u9875\u5347\u7ea7\u72b6\u6001\u673a", capabilityName: "0\u6761 / 1~4\u6761 / >=5\u6761 \u5347\u7ea7\u95ed\u73af", maturity: "A", currentState: "P1 \u5217\u8868\u9875\u5347\u7ea7\u89c4\u5219\u5df2\u56fa\u5316", nextGap: "\u5f85\u771f\u5b9e\u6570\u636e\u51fa\u73b0\u540e\u76f4\u63a5\u5347\u7ea7 completed \u5ba1\u8ba1", evidencePaths: sharedEvidence },
    { capabilityArea: "\u6a21\u5757\u5730\u56fe", capabilityName: "\u53d1\u73b0 / \u5206\u7c7b / \u4f18\u5148\u7ea7 / \u72b6\u6001\u679a\u4e3e", maturity: "B", currentState: "inventory V1 \u5df2\u5177\u5907", nextGap: "\u7ee7\u7eed\u56de\u5199\u66f4\u591a\u4ee3\u8868\u9875", evidencePaths: sharedEvidence },
    { capabilityArea: "\u9875\u9762\u4e13\u5c5e\u903b\u8f91", capabilityName: "\u963f\u91cc\u540e\u53f0\u9875\u9762\u5b57\u6bb5\u8bcd\u8868", maturity: "C", currentState: "\u5f53\u524d\u4ecd\u6709\u5c11\u91cf\u963f\u91cc\u9875\u9762\u4e13\u5c5e\u89c4\u5219", nextGap: "\u5148\u62bd\u8c61\u4e3a\u901a\u7528\u540e\u53f0 schema", evidencePaths: sharedEvidence },
  ];
}

export function buildAlibabaInventoryReport(
  generatedAt: string,
  sourceRunId: string,
  discoveredModules: AlibabaDiscoveredModule[],
  finalReport: FinalReport,
  evidencePaths: string[],
  emptyStateReports: AlibabaEmptyStateReport[] = [],
): AlibabaInventoryReport {
  const moduleMap = buildAlibabaModuleMap(discoveredModules, finalReport, evidencePaths, emptyStateReports);
  const draft: AlibabaInventoryReport = {
    generatedAt,
    sourceRunId,
    moduleMap,
    emptyStateReports,
    fewRecordsTemplates: [],
    completedAuditUpgradeEntries: [],
    executiveReportUpgradeRules: [],
    optimizationSuggestions: [],
    platformCapabilities: [],
  };
  draft.fewRecordsTemplates = buildAlibabaFewRecordsTemplates();
  draft.completedAuditUpgradeEntries = buildAlibabaCompletedAuditUpgradeEntries();
  draft.executiveReportUpgradeRules = buildAlibabaExecutiveReportUpgradeRules();
  draft.optimizationSuggestions = buildAlibabaOptimizationSuggestions(draft);
  draft.platformCapabilities = buildAlibabaPlatformCapabilities(draft);
  return draft;
}

export function renderAlibabaInventoryMarkdown(report: AlibabaInventoryReport): string {
  const lines: string[] = [
    "# \u963f\u91cc\u540e\u53f0\u5168\u540e\u53f0\u53ea\u8bfb\u76d8\u70b9 V1",
    "",
    `- generatedAt: ${report.generatedAt}`,
    `- sourceRunId: ${report.sourceRunId}`,
    "",
    "## \u963f\u91cc\u540e\u53f0\u6a21\u5757\u5730\u56fe",
  ];
  for (const entry of report.moduleMap) {
    lines.push(`### ${entry.moduleName}`);
    lines.push(`- route: ${entry.route ?? "N/A"}`);
    lines.push(`- pageType: ${entry.pageType}`);
    lines.push(`- category: ${entry.category}`);
    lines.push(`- verificationStatus: ${entry.verificationStatus}`);
    lines.push(`- dataState: ${entry.dataState}`);
    lines.push(`- priority: ${entry.priority}`);
    lines.push(`- notes: ${entry.notes}`);
    lines.push("");
  }
  lines.push("## \u7edf\u4e00\u7a7a\u6001\u53ea\u8bfb\u62a5\u544a\u6a21\u677f");
  for (const item of report.emptyStateReports) {
    lines.push(`### ${item.moduleName}`);
    lines.push(`- finalUrl: ${item.finalUrl}`);
    lines.push(`- pageTitle: ${item.pageTitle}`);
    lines.push(`- dataState: ${item.dataState}`);
    lines.push(`- verificationStatus: ${item.verificationStatus}`);
    lines.push(`- emptyStateEvidence: ${item.emptyStateEvidence.map((e) => `${e.kind}:${e.value}`).join(", ")}`);
    lines.push(`- businessMeaning: ${item.businessMeaning}`);
    lines.push(`- rerunConditions: ${item.rerunConditions.join(" | ")}`);
    lines.push(`- readonlyNotice: ${item.readonlyNotice}`);
    lines.push("");
  }
  lines.push("## P1 \u5217\u8868\u9875\u5347\u7ea7\u72b6\u6001\u673a");
  lines.push("- 0 \u6761\u8bb0\u5f55 => verified_reachable_but_empty");
  lines.push("- 1~4 \u6761\u8bb0\u5f55 => verified_reachable_with_few_records");
  lines.push("- >=5 \u6761\u8bb0\u5f55 => verified_reachable_with_enough_records -> completed_audit_ready");
  lines.push("");
  lines.push("## \u5c11\u91cf\u771f\u5b9e\u8bb0\u5f55\u6a21\u677f");
  for (const item of report.fewRecordsTemplates) {
    lines.push(`### ${item.moduleName}`);
    lines.push(`- appliesWhen: ${item.appliesWhen}`);
    lines.push(`- currentState: ${item.currentState}`);
    lines.push(`- requiredOutputFields: ${item.requiredOutputFields.join(", ")}`);
    lines.push(`- pageInfoTemplate: ${item.pageInfoTemplate}`);
    lines.push(`- visibleRecordSummaryTemplate: ${item.visibleRecordSummaryTemplate}`);
    lines.push(`- cannotCompleteFullAuditReason: ${item.cannotCompleteFullAuditReason}`);
    lines.push(`- businessJudgementTemplate: ${item.businessJudgementTemplate}`);
    lines.push(`- completedAuditUpgradeCondition: ${item.completedAuditUpgradeCondition}`);
    lines.push("");
  }
  lines.push("## completed \u5ba1\u8ba1\u5347\u7ea7\u5165\u53e3");
  for (const item of report.completedAuditUpgradeEntries) {
    lines.push(`### ${item.moduleName}`);
    lines.push(`- triggerCondition: ${item.triggerCondition}`);
    lines.push(`- currentState: ${item.currentState}`);
    lines.push(`- nextState: ${item.nextState}`);
    lines.push(`- reusableRunner: ${item.reusableRunner}`);
    lines.push(`- reusableReportPath: ${item.reusableReportPath}`);
    lines.push(`- reusableFinalReportPath: ${item.reusableFinalReportPath}`);
    lines.push(`- notes: ${item.notes}`);
    lines.push("");
  }
  lines.push("## \u8001\u677f\u7248\u62a5\u544a\u5347\u7ea7\u89c4\u5219");
  for (const item of report.executiveReportUpgradeRules) {
    lines.push(`### ${item.moduleName}`);
    lines.push(`- whenRecordCountIsOneToFour: ${item.whenRecordCountIsOneToFour}`);
    lines.push(`- whenRecordCountIsAtLeastFive: ${item.whenRecordCountIsAtLeastFive}`);
    lines.push(`- managementMeaning: ${item.managementMeaning}`);
    lines.push("");
  }
  lines.push("## \u7edf\u4e00\u4f18\u5316\u5efa\u8bae\u6a21\u677f");
  for (const item of report.optimizationSuggestions) {
    lines.push(`### ${item.moduleName}`);
    lines.push(`- currentProblem: ${item.currentProblem}`);
    lines.push(`- impact: ${item.impact}`);
    lines.push(`- recommendation: ${item.recommendation}`);
    lines.push("");
  }
  lines.push("## \u5347\u7ea7\u7248\u5e73\u53f0\u516c\u5171\u80fd\u529b\u6e05\u5355");
  for (const item of report.platformCapabilities) {
    lines.push(`### ${item.capabilityArea} / ${item.capabilityName}`);
    lines.push(`- maturity: ${item.maturity}`);
    lines.push(`- currentState: ${item.currentState}`);
    lines.push(`- nextGap: ${item.nextGap}`);
    lines.push("");
  }
  return lines.join("\n");
}
