import path from "node:path";
import { promises as fs } from "node:fs";

interface DeliveryDemoRunSnapshot {
  runId: string;
  reportJsonPath: string;
  reportMarkdownPath: string;
  capabilityId: string;
  verifierDecision: string;
  finalStatus: string;
  resultSummary: string;
  verificationSummary: string;
}

export interface ReadonlyInvocationDeliveryCapabilityEntry {
  capabilityId: string;
  capabilityType: "readonly_monitor" | "list_state_monitor";
  taskType: string;
  demoCommand: string;
  latestRunId: string;
  latestReportJsonPath: string;
  latestReportMarkdownPath: string;
  panelQueryRunId: string;
  finalReportQueryRunId: string;
  verifierDecision: string;
  resultSummary: string;
  verificationSummary: string;
  keyAcceptancePoints: string[];
}

export interface ReadonlyInvocationDeliveryReport {
  generatedAt: string;
  versionName: string;
  deliveryScope: string[];
  excludedScope: string[];
  supportedCapabilities: ReadonlyInvocationDeliveryCapabilityEntry[];
  acceptanceBaseline: {
    panelBaseUrl: string;
    panelHealthUrl: string;
    panelEntry: string;
    finalReportEntry: string;
    demoCommands: string[];
  };
  nonRegressionBaseline: string[];
  knownLimits: string[];
  riskBoundaries: string[];
}

export interface ReadonlyInvocationDeliveryManifest {
  generatedAt: string;
  action: "brain:readonly-invocation:delivery:v1";
  status: "completed";
  versionName: string;
  capabilityIds: string[];
  reportPath: string;
  jsonPath: string;
  metaPath: string;
}

const PANEL_BASE_URL = "http://127.0.0.1:4310";

const DELIVERY_CAPABILITIES: Array<{
  capabilityId: ReadonlyInvocationDeliveryCapabilityEntry["capabilityId"];
  capabilityType: ReadonlyInvocationDeliveryCapabilityEntry["capabilityType"];
  taskType: string;
  demoCommand: string;
  runPattern: RegExp;
  acceptancePoints: string[];
}> = [
  {
    capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
    capabilityType: "readonly_monitor",
    taskType: "Alibaba 数据参谋 dashboard 只读监控",
    demoCommand: "npm.cmd run brain:capability-invocation:demo",
    runPattern: /^brain-capability-invocation-demo-\d+\.json$/i,
    acceptancePoints: [
      "planner 选择 dashboard_readonly_monitor",
      "invocation status = success",
      "verifierDecision = finalize",
      "businessMeaning 表达为只读监控已完成，当前状态稳定",
    ],
  },
  {
    capabilityId: "alibaba.trade_management.list_state_monitor",
    capabilityType: "list_state_monitor",
    taskType: "Alibaba 交易管理列表状态巡检 / 空态确认",
    demoCommand: "npm.cmd run brain:capability-invocation:trade-demo",
    runPattern: /^brain-capability-invocation-trade-demo-\d+\.json$/i,
    acceptancePoints: [
      "planner 选择 trade_management.list_state_monitor",
      "surfaceState = empty",
      "reachabilityState = reachable_but_empty",
      "businessMeaning = 页面可达但当前无数据，不是技术失败",
      "verifierDecision = finalize",
    ],
  },
  {
    capabilityId: "alibaba.inquiry_communication.list_state_monitor",
    capabilityType: "list_state_monitor",
    taskType: "Alibaba 商机沟通列表状态巡检 / 空态确认",
    demoCommand: "npm.cmd run brain:capability-invocation:inquiry-demo",
    runPattern: /^brain-capability-invocation-inquiry-demo-\d+\.json$/i,
    acceptancePoints: [
      "planner 选择 inquiry_communication.list_state_monitor",
      "surfaceState = empty",
      "reachabilityState = reachable_but_empty",
      "businessMeaning = 页面可达但当前无数据，不是技术失败",
      "verifierDecision = finalize",
    ],
  },
];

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

async function readJsonFile<T>(targetPath: string): Promise<T> {
  return JSON.parse(await fs.readFile(targetPath, "utf8")) as T;
}

async function readLatestDemoRunSnapshot(
  reportsDir: string,
  pattern: RegExp,
  expectedCapabilityId: string,
): Promise<DeliveryDemoRunSnapshot> {
  const reportJsonPath = await findLatestFile(reportsDir, pattern);
  if (!reportJsonPath) {
    throw new Error(`Latest delivery demo report for ${expectedCapabilityId} was not found.`);
  }

  const state = await readJsonFile<{
    runId: string;
    finalReport?: {
      status?: string;
      verificationSummary?: string;
      capabilityInvocations?: Array<{
        capabilityId?: string;
        verifierDecision?: string;
        resultSummary?: string;
      }>;
    };
  }>(reportJsonPath);

  const invocation = state.finalReport?.capabilityInvocations?.[0];
  if (!invocation || invocation.capabilityId !== expectedCapabilityId) {
    throw new Error(`Latest delivery demo report does not contain ${expectedCapabilityId} as its first invocation.`);
  }

  return {
    runId: state.runId,
    reportJsonPath,
    reportMarkdownPath: reportJsonPath.replace(/\.json$/i, ".md"),
    capabilityId: invocation.capabilityId,
    verifierDecision: invocation.verifierDecision ?? "unknown",
    finalStatus: state.finalReport?.status ?? "unknown",
    resultSummary: invocation.resultSummary ?? "No result summary was found.",
    verificationSummary: state.finalReport?.verificationSummary ?? "No verification summary was found.",
  };
}

function renderReadonlyInvocationDeliveryMarkdown(report: ReadonlyInvocationDeliveryReport): string {
  const lines: string[] = [
    "# Readonly Invocation Delivery Baseline V1",
    "",
    `- versionName: ${report.versionName}`,
    `- generatedAt: ${report.generatedAt}`,
    "",
    "## Delivery Scope Freeze",
    ...report.deliveryScope.map((item) => `- ${item}`),
    "",
    "## Out Of Scope",
    ...report.excludedScope.map((item) => `- ${item}`),
    "",
    "## Supported Readonly Invocation Capabilities",
  ];

  for (const capability of report.supportedCapabilities) {
    lines.push(`### ${capability.capabilityId}`);
    lines.push(`- capabilityType: ${capability.capabilityType}`);
    lines.push(`- taskType: ${capability.taskType}`);
    lines.push(`- demoCommand: ${capability.demoCommand}`);
    lines.push(`- latestRunId: ${capability.latestRunId}`);
    lines.push(`- panelQueryRunId: ${capability.panelQueryRunId}`);
    lines.push(`- finalReportQueryRunId: ${capability.finalReportQueryRunId}`);
    lines.push(`- verifierDecision: ${capability.verifierDecision}`);
    lines.push(`- resultSummary: ${capability.resultSummary}`);
    lines.push(`- verificationSummary: ${capability.verificationSummary}`);
    lines.push(`- reportJsonPath: ${capability.latestReportJsonPath}`);
    lines.push(`- reportMarkdownPath: ${capability.latestReportMarkdownPath}`);
    lines.push("- keyAcceptancePoints:");
    for (const point of capability.keyAcceptancePoints) {
      lines.push(`  - ${point}`);
    }
    lines.push("");
  }

  lines.push("## Acceptance Baseline");
  lines.push(`- panelBaseUrl: ${report.acceptanceBaseline.panelBaseUrl}`);
  lines.push(`- panelHealthUrl: ${report.acceptanceBaseline.panelHealthUrl}`);
  lines.push(`- panelEntry: ${report.acceptanceBaseline.panelEntry}`);
  lines.push(`- finalReportEntry: ${report.acceptanceBaseline.finalReportEntry}`);
  lines.push("- demoCommands:");
  for (const command of report.acceptanceBaseline.demoCommands) {
    lines.push(`  - ${command}`);
  }
  lines.push("");

  lines.push("## Non-regression Freeze");
  for (const item of report.nonRegressionBaseline) {
    lines.push(`- ${item}`);
  }
  lines.push("");

  lines.push("## Known Limits");
  for (const item of report.knownLimits) {
    lines.push(`- ${item}`);
  }
  lines.push("");

  lines.push("## Risk Boundaries");
  for (const item of report.riskBoundaries) {
    lines.push(`- ${item}`);
  }
  lines.push("");

  return lines.join("\n");
}

export async function writeReadonlyInvocationDeliveryBaselineLatest(reportsDir: string): Promise<{
  report: ReadonlyInvocationDeliveryReport;
  reportPath: string;
  jsonPath: string;
  metaPath: string;
  manifestPath: string;
}> {
  const generatedAt = new Date().toISOString();
  const capabilityEntries = await Promise.all(
    DELIVERY_CAPABILITIES.map(async (definition) => {
      const snapshot = await readLatestDemoRunSnapshot(reportsDir, definition.runPattern, definition.capabilityId);
      return {
        capabilityId: definition.capabilityId,
        capabilityType: definition.capabilityType,
        taskType: definition.taskType,
        demoCommand: definition.demoCommand,
        latestRunId: snapshot.runId,
        latestReportJsonPath: snapshot.reportJsonPath,
        latestReportMarkdownPath: snapshot.reportMarkdownPath,
        panelQueryRunId: snapshot.runId,
        finalReportQueryRunId: snapshot.runId,
        verifierDecision: snapshot.verifierDecision,
        resultSummary: snapshot.resultSummary,
        verificationSummary: snapshot.verificationSummary,
        keyAcceptancePoints: definition.acceptancePoints,
      } satisfies ReadonlyInvocationDeliveryCapabilityEntry;
    }),
  );

  const report: ReadonlyInvocationDeliveryReport = {
    generatedAt,
    versionName: "readonly-invocation-v1",
    deliveryScope: [
      "Browser Brain 中枢可真实调用 3 个 readonly invocation capability。",
      "planner -> capability_invocation step -> control-plane real invoker -> structured result -> verifier finalize 已打通。",
      "panel 可直接验收 invocation chain、businessMeaning、verifierDecision。",
      "final report 可作为归档与交付说明入口。",
      "unsupported capability safe handling / activation boundary / internal support isolation / old path guard 已稳定。",
    ],
    excludedScope: [
      "不包括第 4 个 invocation capability。",
      "不包括 product_management 写执行。",
      "不包括高风险动作。",
      "不包括多 capability 自动编排。",
      "不包括复杂 retry / replan / await_human_approval 策略系统。",
    ],
    supportedCapabilities: capabilityEntries,
    acceptanceBaseline: {
      panelBaseUrl: PANEL_BASE_URL,
      panelHealthUrl: `${PANEL_BASE_URL}/api/panel/health`,
      panelEntry: "控制面板 -> Run Query，输入 latestRunId 直接验收对应 invocation run。",
      finalReportEntry: "控制面板 -> final report，查看 ## Capability Invocation 章节。",
      demoCommands: DELIVERY_CAPABILITIES.map((item) => item.demoCommand),
    },
    nonRegressionBaseline: [
      "dashboard_readonly_monitor invocation 不回退。",
      "trade_management list_state_monitor invocation 不回退。",
      "inquiry_communication list_state_monitor invocation 不回退。",
      "trade / inquiry 的 empty 业务语义不回退。",
      "panel semantic visibility 不回退。",
      "unsupported capability safe handling 不回退。",
      "activation boundary 不回退。",
      "internal support artifact isolation 不回退。",
      "old path guard 与 formal summary 主链不回退。",
    ],
    knownLimits: [
      "当前仅支持 3 个真实 readonly invocation capability。",
      "当前不支持 product_management guarded_write_sample 的 invocation 写执行。",
      "当前 verifier 以 finalize 正向闭环为主，复杂 retry/replan 仍保持最小骨架。",
    ],
    riskBoundaries: [
      "所有当前可交付 invocation capability 均为 readonly_only。",
      "internal support artifact 仅作支撑证据，不进入用户主视图。",
      "不得将 empty / reachable_but_empty 误判成技术失败。",
    ],
  };

  const reportPath = path.join(reportsDir, "brain-readonly-invocation-delivery-v1-latest.md");
  const jsonPath = path.join(reportsDir, "brain-readonly-invocation-delivery-v1-latest.json");
  const metaPath = path.join(reportsDir, "brain-readonly-invocation-delivery-v1-latest.meta.json");
  const manifestPath = path.join(reportsDir, `brain-readonly-invocation-delivery-v1-run-${Date.now()}.json`);

  await fs.writeFile(reportPath, renderReadonlyInvocationDeliveryMarkdown(report), "utf8");
  await fs.writeFile(jsonPath, JSON.stringify(report, null, 2), "utf8");
  await fs.writeFile(
    metaPath,
    JSON.stringify(
      {
        generatedAt,
        versionName: report.versionName,
        capabilityIds: capabilityEntries.map((item) => item.capabilityId),
        reportPath,
        jsonPath,
        panelBaseUrl: report.acceptanceBaseline.panelBaseUrl,
      },
      null,
      2,
    ),
    "utf8",
  );

  const manifest: ReadonlyInvocationDeliveryManifest = {
    generatedAt,
    action: "brain:readonly-invocation:delivery:v1",
    status: "completed",
    versionName: report.versionName,
    capabilityIds: capabilityEntries.map((item) => item.capabilityId),
    reportPath,
    jsonPath,
    metaPath,
  };
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), "utf8");

  return {
    report,
    reportPath,
    jsonPath,
    metaPath,
    manifestPath,
  };
}
