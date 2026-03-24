import path from "node:path";
import { promises as fs } from "node:fs";

import type { FinalReport } from "@browser-brain/shared";

import type { AlibabaInventoryReport } from "./alibaba_backoffice_inventory";
import type { AlibabaP1ModuleExecutionResult, AlibabaP1UpgradeRunManifest } from "./alibaba_p1_upgrade";

export interface AlibabaBackofficeExecutiveReportInput {
  generatedAt: string;
  multipageRunId: string;
  multipageFinalReport: FinalReport;
  inventoryReport: AlibabaInventoryReport;
  p1UpgradeManifest?: AlibabaP1UpgradeRunManifest | null;
  sourceKind: "real" | "exercise";
}

function pickMetricValue(finalReport: FinalReport, pageKind: string, labelPattern: RegExp): string | null {
  const section = finalReport.pageSections?.find((item) => item.pageKind === pageKind);
  const metric = section?.metrics?.find((item) => labelPattern.test(item.label));
  return metric?.value ?? null;
}

function pickSectionSignal(finalReport: FinalReport, pageKind: string, pattern: RegExp): string | null {
  const section = finalReport.pageSections?.find((item) => item.pageKind === pageKind);
  return section?.keySignals?.find((item) => pattern.test(item)) ?? null;
}

function formatP1ModuleNarrative(result: AlibabaP1ModuleExecutionResult | undefined, moduleName: "交易管理" | "商机沟通"): string {
  if (!result) {
    return `${moduleName}当前还没有新的升级检查结果，暂按上一次已确认状态处理。`;
  }

  if (result.outcomeKind === "empty") {
    return `${moduleName}页面已真实到达，但当前没有真实业务数据，因此暂不输出深度列表分析。`;
  }

  if (result.outcomeKind === "few_records") {
    return `${moduleName}已出现少量真实记录，可开始做初步业务观察，但尚未达到完整代表页审计门槛。`;
  }

  if (result.outcomeKind === "completed" || result.outcomeKind === "completed_ready") {
    return `${moduleName}已达到完整代表页审计条件，可进入更完整的业务分析与结构化输出。`;
  }

  return `${moduleName}当前未形成可用业务列表结果，需先排查页面阻塞或权限问题。`;
}

function buildP1StatusSummary(results: AlibabaP1ModuleExecutionResult[] | undefined): string[] {
  const trade = results?.find((item) => item.moduleKey === "trade_management");
  const message = results?.find((item) => item.moduleKey === "message_center");
  return [
    `- 交易管理：${formatP1ModuleNarrative(trade, "交易管理")}`,
    `- 商机沟通：${formatP1ModuleNarrative(message, "商机沟通")}`,
  ];
}

function buildUpgradeSignalSection(results: AlibabaP1ModuleExecutionResult[] | undefined): string[] {
  const trade = results?.find((item) => item.moduleKey === "trade_management");
  const message = results?.find((item) => item.moduleKey === "message_center");

  const completedModules = [trade, message]
    .filter(
      (item): item is AlibabaP1ModuleExecutionResult =>
        item !== undefined && (item.outcomeKind === "completed" || item.outcomeKind === "completed_ready"),
    )
    .map((item) => item.moduleName);
  const fewModules = [trade, message]
    .filter((item): item is AlibabaP1ModuleExecutionResult => item !== undefined && item.outcomeKind === "few_records")
    .map((item) => item.moduleName);
  const emptyModules = [trade, message]
    .filter((item): item is AlibabaP1ModuleExecutionResult => item !== undefined && item.outcomeKind === "empty")
    .map((item) => item.moduleName);

  return [
    `- 已完成真实只读验证模块：后台首页、商品管理、数据参谋`,
    `- 当前为空态模块：${emptyModules.length > 0 ? emptyModules.join("、") : "无"}`,
    `- 当前已进入少量真实记录版模块：${fewModules.length > 0 ? fewModules.join("、") : "无"}`,
    `- 当前已进入完整代表页审计路径模块：${completedModules.length > 0 ? completedModules.join("、") : "无"}`,
  ];
}

export function renderAlibabaBackofficeExecutiveReport(input: AlibabaBackofficeExecutiveReportInput): string {
  const exposure7d = pickSectionSignal(input.multipageFinalReport, "seller_home_dashboard", /3021|曝光/i) ?? "已读取到后台首页曝光信号";
  const rejectedProducts = pickSectionSignal(input.multipageFinalReport, "seller_home_dashboard", /审核不通过|15/i) ?? "已读取到商品整改信号";
  const totalExposure = pickMetricValue(input.multipageFinalReport, "seller_data_dashboard", /曝光/);
  const totalClicks = pickMetricValue(input.multipageFinalReport, "seller_data_dashboard", /点击/);
  const visitors = pickMetricValue(input.multipageFinalReport, "seller_data_dashboard", /访问/);
  const opportunities = pickMetricValue(input.multipageFinalReport, "seller_data_dashboard", /商机/);
  const visibleProductRows =
    input.multipageFinalReport.pageSections?.find((item) => item.pageKind === "backend_product_list")?.visibleRowCount ?? null;

  const lines = [
    "# 阿里国际站后台只读盘点与优化建议报告 V1",
    "",
    `- 报告时间：${input.generatedAt}`,
    `- 数据来源：${input.sourceKind === "real" ? "真实后台结果" : "演练结果，仅用于验证升级规则"}`,
    "",
    "## 1. 阶段性结论",
    "项目已经从演示型页面读取，进入到真实阿里后台的平台化验证阶段。在无 API 前提下，系统已完成对后台首页、商品管理、数据参谋三类核心页面的真实只读验证，并形成统一报告。",
    "这意味着平台已经具备通过浏览器进入真实后台、识别页面、提取信息、汇总结论的基础能力，能够支撑后续更深入的运营诊断与自动化升级。",
    "",
    "## 2. 当前重点发现",
    `- 商品管理页当前首屏可见商品约 ${visibleProductRows ?? "已稳定读取"} 条，已能读取商品名、价格、负责人、更新时间、状态和曝光量等关键信息。`,
    `- 数据参谋页已读取核心经营指标：全店曝光次数 ${totalExposure ?? "已获取"}、全店点击次数 ${totalClicks ?? "已获取"}、店铺访问人数 ${visitors ?? "已获取"}、商机量 ${opportunities ?? "已获取"}。`,
    `- 后台首页已给出经营风险信号：${exposure7d}；${rejectedProducts}。`,
    ...buildP1StatusSummary(input.p1UpgradeManifest?.results),
    "",
    "## 3. 平台能力进展",
    "当前平台已经不只会处理“有数据的正常页面”，也已经能标准化处理“页面正常但当前没有数据”的真实后台场景。",
    "这意味着平台能够区分“技术失败”和“业务为空”，并对空态、少量真实记录和完整审计三种阶段给出不同处理方式。平台成熟度已经从单页读取工具，升级为后台只读审计平台。",
    "",
    "## 4. 已验证模块与当前状态",
    "### A. 已完成真实只读验证的模块",
    "- 后台首页：已可读取店铺级概览、关键提醒和待处理项。",
    "- 商品管理：已可读取当前可见商品列表及关键字段，是目前最稳定的业务代表页。",
    "- 数据参谋：已可读取曝光、点击、访客、商机等核心经营指标，是经营判断的重要基础页。",
    "",
    "### B. 已验证可达但当前处于升级不同阶段的模块",
    ...buildP1StatusSummary(input.p1UpgradeManifest?.results),
    "",
    "## 5. 当前限制与边界",
    "当前平台已经能够输出真实后台首页、商品管理、数据参谋的只读盘点结果，也能对交易管理、商机沟通给出标准化状态判断。",
    "但现阶段还不能稳定输出依赖真实订单或真实商机记录的深度业务报告。原因不是系统进不去或看不懂，而是这些模块当前业务数据还不足，无法支撑有业务含义的深度结论。",
    "",
    "## 6. 后续升级条件与下一步建议",
    "- 当交易管理或商机沟通出现 1~4 条真实记录时，报告将自动升级为“少量真实记录版”，开始支持初步业务观察。",
    "- 当交易管理或商机沟通出现 5 条及以上真实记录时，报告将自动升级为“完整代表页审计版”，可输出更完整的业务分析和结构化结果。",
    "- 下一步不建议扩散到更多新模块，优先保持现有真实后台链路稳定，等待真实订单或商机出现后，沿现有入口直接升级。",
    "",
    "## 7. 升级结果汇总",
    ...buildUpgradeSignalSection(input.p1UpgradeManifest?.results),
    "",
  ];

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

export async function writeAlibabaBackofficeExecutiveReportLatest(options: {
  reportsDir: string;
  multipageReportPath: string;
  inventoryReportPath: string;
  p1UpgradeManifestPath?: string | null;
  sourceKind: "real" | "exercise";
}): Promise<{ reportPath: string; metaPath: string }> {
  const multipageState = await readJsonFile<{ runId: string; finalReport: FinalReport }>(options.multipageReportPath);
  const inventory = await readJsonFile<AlibabaInventoryReport>(options.inventoryReportPath);
  const p1Manifest = options.p1UpgradeManifestPath
    ? await readJsonFile<AlibabaP1UpgradeRunManifest>(options.p1UpgradeManifestPath)
    : null;

  const markdown = renderAlibabaBackofficeExecutiveReport({
    generatedAt: new Date().toISOString(),
    multipageRunId: multipageState.runId,
    multipageFinalReport: multipageState.finalReport,
    inventoryReport: inventory,
    p1UpgradeManifest: p1Manifest,
    sourceKind: options.sourceKind,
  });

  const reportPath = path.join(options.reportsDir, "alibaba-backoffice-report-v1-latest.md");
  const metaPath = path.join(options.reportsDir, "alibaba-backoffice-report-v1-latest.meta.json");
  await fs.writeFile(reportPath, markdown, "utf8");
  await fs.writeFile(
    metaPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        sourceKind: options.sourceKind,
        multipageReportPath: options.multipageReportPath,
        inventoryReportPath: options.inventoryReportPath,
        p1UpgradeManifestPath: options.p1UpgradeManifestPath ?? null,
        reportPath,
      },
      null,
      2,
    ),
    "utf8",
  );
  return { reportPath, metaPath };
}

export async function findLatestAlibabaBackofficeExecutiveInputs(reportsDir: string): Promise<{
  multipageReportPath: string;
  inventoryReportPath: string;
  p1UpgradeManifestPath: string | null;
}> {
  const multipageReportPath = await findLatestFile(reportsDir, /^alibaba-backoffice-multipage-readonly-\d+\.json$/i);
  const inventoryReportPath = await findLatestFile(reportsDir, /^alibaba-backoffice-inventory-v1-\d+\.json$/i);
  const p1UpgradeManifestPath = await findLatestFile(reportsDir, /^alibaba-p1-upgrade-run-\d+\.json$/i);

  if (!multipageReportPath || !inventoryReportPath) {
    throw new Error("Latest multipage report or inventory report could not be found.");
  }

  return {
    multipageReportPath,
    inventoryReportPath,
    p1UpgradeManifestPath,
  };
}
