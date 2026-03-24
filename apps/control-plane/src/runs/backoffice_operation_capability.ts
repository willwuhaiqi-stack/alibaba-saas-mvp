import path from "node:path";
import { promises as fs } from "node:fs";

import type {
  AlibabaWriteConclusionStateRunManifest,
  AlibabaWriteSampleConclusionStateReport,
  AlibabaWriteSampleDetailProbeReport,
  AlibabaWriteDetailProbeRunManifest,
  AlibabaWriteSampleTopologyReport,
  AlibabaWriteTopologyRunManifest,
} from "./alibaba_low_risk_write_sample";

export type OperationCapabilityType =
  | "guarded_write_sample"
  | "readonly_monitor"
  | "list_state_monitor";
export type OperationCapabilityLifecycleStage =
  | "discovery"
  | "topology_mapping"
  | "same_item_proven"
  | "detail_probe"
  | "conclusion_waiting"
  | "reopen_recommended"
  | "execution_ready"
  | "blocked_concluded"
  | "baseline_established"
  | "verified_readonly"
  | "monitoring_active"
  | "suspicious_change_no_reopen"
  | "list_state_verified";
export type OperationCapabilityMonitoringState =
  | "conclusion_waiting"
  | "reopen_recommended"
  | "monitoring_active";
export type OperationCapabilityComparisonOutcome =
  | "baseline_established"
  | "no_key_change"
  | "ordinary_change"
  | "suspicious_change_no_reopen"
  | "reopen_recommended";
export type OperationCapabilityExecutionEligibility =
  | "readonly_only"
  | "dry_run_allowed"
  | "execution_ready_check_allowed"
  | "blocked_by_conclusion_state";

export interface OperationCapabilityStateEvidence {
  surfaceState: string | null;
  reachabilityState: string | null;
  verificationStatus: string | null;
  dataState: string | null;
  recordCount: number | null;
}

export interface OperationCapabilityDecisionChain {
  blockerType: string;
  evidenceSources: string[];
  evidenceSummary: string[];
  nextEvaluationPath: OperationCapabilityNextEvaluationPath;
  nextStageAllowed: boolean;
  nextStageReason: string;
}

export interface OperationCapabilityAdapterContract {
  capabilityId: string;
  adapterSource: string;
  rawEvidencePointers: string[];
  normalizedStateEvidence: OperationCapabilityStateEvidence;
  blockerCandidate: string;
  evidenceSources: string[];
  evidenceSummary: string[];
  nextEvaluationPathCandidate: OperationCapabilityNextEvaluationPath;
  guardrailHints: OperationCapabilityGuardrailState;
  surfaceSignals: string[];
  reachabilitySignals: string[];
  recordSignals: string[];
  lifecycleHints: OperationCapabilityLifecycleStage[];
}

export interface OperationCapabilityContract {
  capabilityId: string;
  capabilityType: OperationCapabilityType;
  moduleName: string;
  pageSurface: string;
  currentState: OperationCapabilityLifecycleStage;
  blockerType: string;
  evidenceSources: string[];
  baselineVersion: string;
  comparisonOutcome: OperationCapabilityComparisonOutcome;
  monitoringState: OperationCapabilityMonitoringState;
  reopenConditions: string[];
  nextEvaluationPath: string;
  executionEligibility: OperationCapabilityExecutionEligibility;
  readonlyOnly: boolean;
  writeGuarded: boolean;
}

export interface OperationCapabilityLifecycleNode {
  stage: OperationCapabilityLifecycleStage;
  enterConditions: string[];
  exitConditions: string[];
  requiredEvidence: string[];
  prohibitedActions: string[];
}

export interface OperationCapabilityDriftEngineSummary {
  baselineVersion: string;
  comparisonOutcome: OperationCapabilityComparisonOutcome;
  comparisonSummary: string;
  reopenThresholdMet: boolean;
  relevantChanges: string[];
}

export interface OperationCapabilityGuardrailState {
  readonlyOnly: boolean;
  dryRunAllowed: boolean;
  executionReadyEvaluationAllowed: boolean;
  realExecutionForbidden: boolean;
  conclusionWaiting: boolean;
  controlledReopenAllowed: boolean;
}

export interface OperationCapabilityBoundary {
  platformPublic: string[];
  alibabaAdapter: string[];
}

export interface OperationCapabilityNextEvaluationPath {
  pathId: string;
  recommendedSurface: string;
  locatorWork: string;
  preconditionToVerify: string;
  whyThisIsMinimal: string;
}

export interface OperationCapabilityTypeProfile {
  capabilityType: OperationCapabilityType;
  sharedFields: string[];
  typeSpecificFields: string[];
  guardrailNotes: string[];
  lifecycleProfile: OperationCapabilityLifecycleStage[];
}

export interface OperationCapabilityInstanceSource {
  adapterName: "alibaba_backoffice";
  moduleName: string;
  actionName: string;
  topologyManifestPath: string | null;
  detailProbeManifestPath: string | null;
  conclusionStateManifestPath: string | null;
  readonlyEvidencePaths: string[];
}

export interface OperationCapabilityRegistration {
  capabilityId: string;
  capabilityType: OperationCapabilityType;
  moduleName: string;
  pageSurface: string;
  adapterSource: string;
  lifecycleProfile: OperationCapabilityLifecycleStage[];
  defaultGuardrails: OperationCapabilityGuardrailState;
  registrationKind: "builder" | "list_state_monitor";
}

export interface OperationCapabilityInstance {
  capability: OperationCapabilityContract;
  adapterContract: OperationCapabilityAdapterContract;
  lifecycle: OperationCapabilityLifecycleNode[];
  driftEngine: OperationCapabilityDriftEngineSummary;
  guardrails: OperationCapabilityGuardrailState;
  nextEvaluationPath: OperationCapabilityNextEvaluationPath;
  stateEvidence: OperationCapabilityStateEvidence;
  decisionChain: OperationCapabilityDecisionChain;
  evidenceSummary: string[];
  instanceSource: OperationCapabilityInstanceSource;
}

export interface OperationCapabilitySummarySnapshot {
  capabilityId: string;
  capabilityType: OperationCapabilityType;
  moduleName: string;
  pageSurface: string;
  adapterSource: string;
  currentState: OperationCapabilityLifecycleStage;
  monitoringState: OperationCapabilityMonitoringState;
  comparisonOutcome: OperationCapabilityComparisonOutcome;
  blockerType: string;
  executionEligibility: OperationCapabilityExecutionEligibility;
  baselineVersion: string;
  evidenceSources: string[];
  evidenceSummary: string[];
  nextEvaluationPath: OperationCapabilityNextEvaluationPath;
  guardrails: OperationCapabilityGuardrailState;
  stateEvidence: OperationCapabilityStateEvidence;
  reopenThresholdMet: boolean;
  nextStageAllowed: boolean;
  nextStageReason: string;
  adapterContract: OperationCapabilityAdapterContract;
  platformDecisionChain: OperationCapabilityDecisionChain;
}

export interface BackofficeOperationCapabilityReport {
  generatedAt: string;
  runVisibility?: "top_level" | "internal_support";
  parentBrainRunId?: string | null;
  supportReason?: string | null;
  capability: OperationCapabilityContract;
  capabilities: OperationCapabilityContract[];
  instances: OperationCapabilityInstance[];
  capabilitySummaries: OperationCapabilitySummarySnapshot[];
  adapterContracts: OperationCapabilityAdapterContract[];
  capabilityRegistrations: OperationCapabilityRegistration[];
  capabilityTypeProfiles: OperationCapabilityTypeProfile[];
  platformAssemblyPath: string[];
  reusedMechanisms: string[];
  onboardingEvidence: string[];
  adapterBoundary: OperationCapabilityBoundary;
  evidenceSummary: string[];
}

export interface BackofficeOperationCapabilityRunManifest {
  generatedAt: string;
  runKind: "operation_capability";
  runVisibility?: "top_level" | "internal_support";
  parentBrainRunId?: string | null;
  supportReason?: string | null;
  capabilityId: string;
  capabilityCount: number;
  capabilityIds: string[];
  capabilitySummaries: OperationCapabilitySummarySnapshot[];
  status: "completed";
  summary: string;
  reportJsonPath: string;
  reportMarkdownPath: string;
  evidencePaths: string[];
}

interface AlibabaInventoryModuleMapEntry {
  moduleName: string;
  route: string;
  pageType: string;
  verificationStatus: string;
  dataState: string;
  listAuditUpgradeState?: string | null;
  recordCount?: number | null;
  evidencePaths?: string[];
}

interface AlibabaInventoryReport {
  generatedAt: string;
  moduleMap?: AlibabaInventoryModuleMapEntry[];
}

interface AlibabaInventoryRunManifest {
  generatedAt: string;
  inventoryJsonPath: string;
  inventoryMarkdownPath: string;
}

interface AlibabaP1ModuleExecutionResult {
  moduleKey: "trade_management" | "message_center";
  moduleName: string;
  outcomeKind: "empty" | "few_records" | "completed_ready" | "completed" | "blocked";
  targetUrl: string;
  finalUrl: string | null;
  pageTitle: string | null;
  pageType: "list" | "unknown";
  verificationStatus: string;
  dataState: string;
  recordCount: number;
  evidencePaths?: string[];
  summary: string;
}

interface AlibabaP1UpgradeRunManifest {
  generatedAt: string;
  profileId: string;
  source: "real_page_trigger";
  results: AlibabaP1ModuleExecutionResult[];
  summary: string;
}

interface AlibabaListStateMonitorRegistration {
  capabilityId: string;
  moduleKey: AlibabaP1ModuleExecutionResult["moduleKey"];
  moduleName: string;
  capabilityModuleName: string;
  moduleRouteToken: string;
  moduleNameTokens: string[];
  listSurfaceId: string;
  adapterSource: string;
  nextEvaluationPath: OperationCapabilityNextEvaluationPath;
  reopenConditions: string[];
}

interface AlibabaMultipageMetric {
  label: string;
  value: string;
  trend?: string | null;
}

interface AlibabaMultipagePageSection {
  pageKind?: string;
  heading?: string;
  summary?: string;
  metrics?: AlibabaMultipageMetric[];
  keySignals?: string[];
}

interface AlibabaMultipageReadonlyReport {
  generatedAt?: string;
  finalReport?: {
    pageSections?: AlibabaMultipagePageSection[];
  };
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

function normalizeToken(value: string | null | undefined): string {
  return normalizeText(value).toLowerCase();
}

async function findLatestReportFile(reportsDir: string, pattern: RegExp): Promise<string | null> {
  try {
    const entries = await fs.readdir(reportsDir);
    const matches = await Promise.all(
      entries
        .filter((entry) => pattern.test(entry))
        .map(async (entry) => {
          const filePath = path.join(reportsDir, entry);
          const stats = await fs.stat(filePath);
          return { filePath, mtimeMs: stats.mtimeMs };
        }),
    );
    matches.sort((left, right) => right.mtimeMs - left.mtimeMs);
    return matches[0]?.filePath ?? null;
  } catch {
    return null;
  }
}

async function readJsonIfExists<T>(filePath: string | null): Promise<T | null> {
  if (!filePath) return null;
  try {
    return JSON.parse(await fs.readFile(filePath, "utf8")) as T;
  } catch {
    return null;
  }
}

async function writeJsonAndMarkdown(
  reportsDir: string,
  baseName: string,
  payload: unknown,
  markdown: string,
): Promise<{ jsonPath: string; markdownPath: string }> {
  await fs.mkdir(reportsDir, { recursive: true });
  const jsonPath = path.join(reportsDir, `${baseName}.json`);
  const markdownPath = path.join(reportsDir, `${baseName}.md`);
  await fs.writeFile(jsonPath, JSON.stringify(payload, null, 2), "utf8");
  await fs.writeFile(markdownPath, markdown, "utf8");
  return { jsonPath, markdownPath };
}

function deriveWriteLifecycleStage(
  report: AlibabaWriteSampleConclusionStateReport,
): OperationCapabilityLifecycleStage {
  if (report.monitoringState === "reopen_recommended") {
    return "reopen_recommended";
  }
  if (report.conclusionStateContract.currentState === "concluded_no_low_risk_toggle_surface") {
    return "blocked_concluded";
  }
  return "conclusion_waiting";
}

function mapWriteComparisonOutcome(
  report: AlibabaWriteSampleConclusionStateReport,
): OperationCapabilityComparisonOutcome {
  if (report.comparisonOutcome === "baseline_established") return "baseline_established";
  if (report.comparisonOutcome === "reopen_recommended") return "reopen_recommended";
  if (report.comparisonOutcome === "suspicious_change_no_reopen") return "suspicious_change_no_reopen";
  if (report.latestDiff.changeLevel === "ordinary_change") return "ordinary_change";
  return "no_key_change";
}

function buildGuardedWriteLifecycle(): OperationCapabilityLifecycleNode[] {
  return [
    {
      stage: "discovery",
      enterConditions: ["A candidate guarded operation is proposed for a concrete module and page surface."],
      exitConditions: ["A concrete topology-mapping surface is chosen."],
      requiredEvidence: ["Candidate action contract", "Target module/page entry evidence"],
      prohibitedActions: ["No real write execution", "No execution-ready claim without topology evidence"],
    },
    {
      stage: "topology_mapping",
      enterConditions: ["Page action topology probing starts."],
      exitConditions: ["Action surface map is produced and blocker is compressed."],
      requiredEvidence: ["Topology report", "Action surface map", "Blocker evidence"],
      prohibitedActions: ["Do not treat toolbar actions as single-item actions", "No real write execution"],
    },
    {
      stage: "same_item_proven",
      enterConditions: ["A stable entry to a same-item detail/edit page is resolved."],
      exitConditions: ["Same-item navigation can be proven or rejected."],
      requiredEvidence: ["Stable locator", "List identity", "Detail identity"],
      prohibitedActions: ["No execution-ready claim without same-item proof"],
    },
    {
      stage: "detail_probe",
      enterConditions: ["The same-item detail/edit surface is reachable."],
      exitConditions: ["Detail/deep surface is classified and blocker is compressed."],
      requiredEvidence: ["Detail probe", "Deep surface scan", "Detail blocker"],
      prohibitedActions: ["Do not equate save with status toggle", "No real write execution"],
    },
    {
      stage: "conclusion_waiting",
      enterConditions: ["The current surface is fully probed and no credible low-risk toggle surface exists."],
      exitConditions: ["A reopen-triggering surface change is detected."],
      requiredEvidence: ["Conclusion-state contract", "Baseline snapshot", "Diff result"],
      prohibitedActions: ["No execution-ready", "No real write execution", "No blind branch probing"],
    },
    {
      stage: "reopen_recommended",
      enterConditions: ["The drift engine detects a reopen-triggering change."],
      exitConditions: ["Controlled reevaluation starts on the approved path."],
      requiredEvidence: ["Diff report", "Reopen threshold evidence", "Next evaluation path"],
      prohibitedActions: ["No unrelated-module expansion", "No real write execution before reevaluation"],
    },
    {
      stage: "execution_ready",
      enterConditions: ["A credible operation surface exists and dry-run readiness is proven."],
      exitConditions: ["Human-gated execution or a new blocker interrupts the path."],
      requiredEvidence: ["Execution-ready evidence", "Guardrails", "Human confirmation gate"],
      prohibitedActions: ["No ungated execution", "No batch/high-risk action"],
    },
    {
      stage: "blocked_concluded",
      enterConditions: ["The capability is formally concluded as not executable on the current surface."],
      exitConditions: ["A future relevant change creates a controlled reopen path."],
      requiredEvidence: ["Conclusion-state contract", "Blocker", "Reopen rules"],
      prohibitedActions: ["No blind re-probing", "No real execution"],
    },
  ];
}

function buildReadonlyLifecycle(): OperationCapabilityLifecycleNode[] {
  return [
    {
      stage: "discovery",
      enterConditions: ["A readonly dashboard/list/detail monitoring candidate is proposed."],
      exitConditions: ["A baseline-capable surface is selected."],
      requiredEvidence: ["Module map evidence", "Verified readonly page evidence"],
      prohibitedActions: ["No write action", "No execution-ready pathway"],
    },
    {
      stage: "baseline_established",
      enterConditions: ["The first stable readonly baseline is extracted from a verified surface."],
      exitConditions: ["A later snapshot is available for comparison."],
      requiredEvidence: ["Surface baseline snapshot", "Verified readonly report"],
      prohibitedActions: ["No write action", "No blocker escalation without real diff evidence"],
    },
    {
      stage: "verified_readonly",
      enterConditions: ["The surface remains verified and comparable against an existing baseline."],
      exitConditions: ["A suspicious or reopen-worthy drift is detected."],
      requiredEvidence: ["Current snapshot", "Baseline", "Comparison outcome"],
      prohibitedActions: ["No write action", "No forced guarded-write lifecycle mapping"],
    },
    {
      stage: "monitoring_active",
      enterConditions: ["A verified readonly capability is under ongoing comparison."],
      exitConditions: ["A suspicious or reopen-worthy change is detected."],
      requiredEvidence: ["Monitoring state", "Comparison summary"],
      prohibitedActions: ["No write action", "No unsupported state transition"],
    },
    {
      stage: "suspicious_change_no_reopen",
      enterConditions: ["Surface changed, but not enough to cross the reopen threshold."],
      exitConditions: ["The change stabilizes or crosses the reopen threshold."],
      requiredEvidence: ["Diff reasons", "Comparison summary", "Baseline evidence"],
      prohibitedActions: ["No blind re-probe", "No capability-type switch"],
    },
    {
      stage: "reopen_recommended",
      enterConditions: ["Relevant page-surface drift crosses the reopen threshold."],
      exitConditions: ["Controlled readonly reevaluation begins."],
      requiredEvidence: ["Diff reasons", "Threshold decision", "Next evaluation path"],
      prohibitedActions: ["No write execution", "No unrelated-module expansion"],
    },
  ];
}

function buildListStateLifecycle(): OperationCapabilityLifecycleNode[] {
  return [
    {
      stage: "discovery",
      enterConditions: ["A verified Alibaba list module is selected for readonly list-state monitoring."],
      exitConditions: ["A stable list-state baseline is captured."],
      requiredEvidence: ["Verified list route", "List-state evidence", "Readonly run evidence"],
      prohibitedActions: ["No write action", "Do not treat empty-state as a technical failure"],
    },
    {
      stage: "baseline_established",
      enterConditions: ["The first comparable list-state baseline is captured."],
      exitConditions: ["A later list-state snapshot becomes available for comparison."],
      requiredEvidence: ["P1/list-state manifest", "List-state signal", "Baseline signature"],
      prohibitedActions: ["No write action", "No guarded-write remapping"],
    },
    {
      stage: "list_state_verified",
      enterConditions: ["The list surface remains reachable and comparable against the stored baseline."],
      exitConditions: ["A suspicious drift or reopen-worthy state change is detected."],
      requiredEvidence: ["Current list-state signal", "Verification status", "Comparison result"],
      prohibitedActions: ["No write action", "Do not misclassify reachable-but-empty as a blocker"],
    },
    {
      stage: "monitoring_active",
      enterConditions: ["A verified list-state capability remains under ongoing comparison."],
      exitConditions: ["A suspicious change or reopen-triggering change is detected."],
      requiredEvidence: ["Monitoring state", "Comparison summary"],
      prohibitedActions: ["No write action", "No unrelated-module expansion"],
    },
    {
      stage: "suspicious_change_no_reopen",
      enterConditions: ["List-state evidence changed, but not enough to cross the reopen threshold."],
      exitConditions: ["The change stabilizes or crosses the reopen threshold."],
      requiredEvidence: ["Diff reasons", "List-state comparison summary", "Baseline evidence"],
      prohibitedActions: ["No write action", "No blind re-probe"],
    },
    {
      stage: "reopen_recommended",
      enterConditions: ["Relevant list-state drift crosses the reopen threshold."],
      exitConditions: ["Controlled reevaluation starts on the same list-state monitoring path."],
      requiredEvidence: ["Diff reasons", "Threshold decision", "Next evaluation path"],
      prohibitedActions: ["No write action", "No unrelated capability expansion"],
    },
  ];
}

function buildCapabilityTypeProfiles(): OperationCapabilityTypeProfile[] {
  return [
    {
      capabilityType: "guarded_write_sample",
      sharedFields: [
        "capabilityId",
        "capabilityType",
        "moduleName",
        "pageSurface",
        "currentState",
        "monitoringState",
        "comparisonOutcome",
        "baselineVersion",
        "blockerType",
        "evidenceSources",
        "evidenceSummary",
        "nextEvaluationPath",
        "guardrailState",
      ],
      typeSpecificFields: [
        "writeGuarded",
        "executionEligibility",
        "same-item proof",
        "detail probe",
        "conclusion-state contract",
      ],
      guardrailNotes: [
        "Readonly evidence collection remains mandatory even for guarded write samples.",
        "Real execution stays forbidden until execution-ready evidence and human gating both exist.",
      ],
      lifecycleProfile: [
        "discovery",
        "topology_mapping",
        "same_item_proven",
        "detail_probe",
        "conclusion_waiting",
        "reopen_recommended",
        "execution_ready",
        "blocked_concluded",
      ],
    },
    {
      capabilityType: "readonly_monitor",
      sharedFields: [
        "capabilityId",
        "capabilityType",
        "moduleName",
        "pageSurface",
        "currentState",
        "monitoringState",
        "comparisonOutcome",
        "baselineVersion",
        "blockerType",
        "evidenceSources",
        "evidenceSummary",
        "nextEvaluationPath",
        "guardrailState",
      ],
      typeSpecificFields: [
        "readonlyOnly",
        "dashboard metric baseline",
        "surface drift summary",
        "monitoring-active lifecycle",
      ],
      guardrailNotes: [
        "Readonly monitor capabilities are permanently readonly-only.",
        "Execution-ready is not applicable; executionEligibility stays readonly_only.",
      ],
      lifecycleProfile: [
        "discovery",
        "baseline_established",
        "verified_readonly",
        "monitoring_active",
        "suspicious_change_no_reopen",
        "reopen_recommended",
      ],
    },
    {
      capabilityType: "list_state_monitor",
      sharedFields: [
        "capabilityId",
        "capabilityType",
        "moduleName",
        "pageSurface",
        "currentState",
        "monitoringState",
        "comparisonOutcome",
        "baselineVersion",
        "blockerType",
        "evidenceSources",
        "evidenceSummary",
        "nextEvaluationPath",
        "guardrailState",
      ],
      typeSpecificFields: [
        "surfaceState",
        "reachabilityState",
        "verificationStatus",
        "recordCount",
        "list-state signal",
      ],
      guardrailNotes: [
        "List-state monitor capabilities remain readonly-only and never enable real execution.",
        "Reachable-but-empty is treated as a valid business state, not as a technical failure.",
      ],
      lifecycleProfile: [
        "discovery",
        "baseline_established",
        "list_state_verified",
        "monitoring_active",
        "suspicious_change_no_reopen",
        "reopen_recommended",
      ],
    },
  ];
}

function buildCapabilityRegistrations(): OperationCapabilityRegistration[] {
  return [
    {
      capabilityId: "alibaba.product_management.single_product_status_toggle",
      capabilityType: "guarded_write_sample",
      moduleName: "Alibaba Product Management",
      pageSurface: "product_list + same_item_detail_page",
      adapterSource: "alibaba_backoffice.product_management",
      lifecycleProfile: [
        "discovery",
        "topology_mapping",
        "same_item_proven",
        "detail_probe",
        "conclusion_waiting",
        "reopen_recommended",
        "execution_ready",
        "blocked_concluded",
      ],
      defaultGuardrails: {
        readonlyOnly: true,
        dryRunAllowed: false,
        executionReadyEvaluationAllowed: false,
        realExecutionForbidden: true,
        conclusionWaiting: true,
        controlledReopenAllowed: true,
      },
      registrationKind: "builder",
    },
    {
      capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
      capabilityType: "readonly_monitor",
      moduleName: "Alibaba Data Insights",
      pageSurface: "dashboard",
      adapterSource: "alibaba_backoffice.data_insights",
      lifecycleProfile: [
        "discovery",
        "baseline_established",
        "verified_readonly",
        "monitoring_active",
        "suspicious_change_no_reopen",
        "reopen_recommended",
      ],
      defaultGuardrails: {
        readonlyOnly: true,
        dryRunAllowed: false,
        executionReadyEvaluationAllowed: false,
        realExecutionForbidden: true,
        conclusionWaiting: false,
        controlledReopenAllowed: true,
      },
      registrationKind: "builder",
    },
    {
      capabilityId: "alibaba.trade_management.list_state_monitor",
      capabilityType: "list_state_monitor",
      moduleName: "Alibaba Trade Management",
      pageSurface: "list",
      adapterSource: "alibaba_backoffice.trade_management",
      lifecycleProfile: [
        "discovery",
        "baseline_established",
        "list_state_verified",
        "monitoring_active",
        "suspicious_change_no_reopen",
        "reopen_recommended",
      ],
      defaultGuardrails: {
        readonlyOnly: true,
        dryRunAllowed: false,
        executionReadyEvaluationAllowed: false,
        realExecutionForbidden: true,
        conclusionWaiting: false,
        controlledReopenAllowed: true,
      },
      registrationKind: "list_state_monitor",
    },
    {
      capabilityId: "alibaba.inquiry_communication.list_state_monitor",
      capabilityType: "list_state_monitor",
      moduleName: "Alibaba Inquiry Communication",
      pageSurface: "list",
      adapterSource: "alibaba_backoffice.inquiry_communication",
      lifecycleProfile: [
        "discovery",
        "baseline_established",
        "list_state_verified",
        "monitoring_active",
        "suspicious_change_no_reopen",
        "reopen_recommended",
      ],
      defaultGuardrails: {
        readonlyOnly: true,
        dryRunAllowed: false,
        executionReadyEvaluationAllowed: false,
        realExecutionForbidden: true,
        conclusionWaiting: false,
        controlledReopenAllowed: true,
      },
      registrationKind: "list_state_monitor",
    },
  ];
}

function buildAlibabaListStateMonitorRegistrations(): AlibabaListStateMonitorRegistration[] {
  return [
    {
      capabilityId: "alibaba.trade_management.list_state_monitor",
      moduleKey: "trade_management",
      moduleName: "Alibaba Trade Management",
      capabilityModuleName: "Alibaba Trade Management",
      moduleRouteToken: "/ta/list/scene/mainlist.htm",
      moduleNameTokens: ["娴溿倖妲?", "交易管理"],
      listSurfaceId: "seller_trade_list",
      adapterSource: "alibaba_backoffice.trade_management",
      nextEvaluationPath: {
        pathId: "seller_trade_list_reobserve",
        recommendedSurface: "seller_trade_list",
        locatorWork:
          "Reuse the verified trade-management list route and compare verification status, list-state bucket, visible record count, and current reachable state against the stored baseline.",
        preconditionToVerify:
          "A reopen-triggering list-state drift or suspicious list-state change has been detected.",
        whyThisIsMinimal:
          "The list surface is already verified; only the same trade-management list needs controlled reevaluation.",
      },
      reopenConditions: [
        "The trade list state bucket changes between empty / few_records / enough_records / completed_ready.",
        "The trade-management route or list surface signature drifts materially.",
        "The verification status changes from the current reachable state.",
      ],
    },
    {
      capabilityId: "alibaba.inquiry_communication.list_state_monitor",
      moduleKey: "message_center",
      moduleName: "Alibaba Inquiry Communication",
      capabilityModuleName: "Alibaba Inquiry Communication",
      moduleRouteToken: "message.alibaba.com/message/default.htm",
      moduleNameTokens: ["鍟嗘満娌熼€?", "商机沟通"],
      listSurfaceId: "seller_message_list",
      adapterSource: "alibaba_backoffice.inquiry_communication",
      nextEvaluationPath: {
        pathId: "seller_message_list_reobserve",
        recommendedSurface: "seller_message_list",
        locatorWork:
          "Reuse the verified inquiry-communication list route and compare verification status, list-state bucket, visible record count, and current reachable state against the stored baseline.",
        preconditionToVerify:
          "A reopen-triggering inquiry-communication list-state drift or suspicious list-state change has been detected.",
        whyThisIsMinimal:
          "The list surface is already verified; only the same inquiry-communication list needs controlled reevaluation.",
      },
      reopenConditions: [
        "The inquiry list state bucket changes between empty / few_records / enough_records / completed_ready.",
        "The inquiry-communication route or list surface signature drifts materially.",
        "The verification status changes from the current reachable state.",
      ],
    },
  ];
}

function buildOnboardingEvidence(instances: OperationCapabilityInstance[]): string[] {
  return [
    `registeredCapabilityCount=${instances.length}`,
    "registrationMechanism=capability_registration_catalog",
    "list_state_monitor now reuses the same builder for trade management and inquiry communication.",
    "Adding the fourth capability did not require changing lifecycle, drift engine, guardrails, or panel summary schema.",
    "Adapter-specific changes stayed limited to module route matching, module naming, and Alibaba list-state evidence extraction.",
  ];
}

function buildPlatformBoundary(): OperationCapabilityBoundary {
  return {
    platformPublic: [
      "Capability object schema",
      "Capability lifecycle stage model",
      "Capability baseline and drift engine",
      "Monitoring state and comparison outcome",
      "Execution guardrails and reopen policy",
      "Panel / report / run alignment for capability objects",
    ],
    alibabaAdapter: [
      "Alibaba routes, module labels, selector hints, and itemId linkage",
      "Alibaba page texts, dashboard labels, and page-surface wording",
      "Alibaba-specific topology, detail-probe, and readonly dashboard evidence",
    ],
  };
}

function buildPlatformAssemblyPath(): string[] {
  return [
    "adapter contract input",
    "platform normalization",
    "capability decision chain",
    "capability summary",
    "panel / report / manifest / recent runs",
  ];
}

function buildAdapterContract(args: OperationCapabilityAdapterContract): OperationCapabilityAdapterContract {
  return {
    ...args,
    rawEvidencePointers: [...args.rawEvidencePointers],
    evidenceSources: [...args.evidenceSources],
    evidenceSummary: [...args.evidenceSummary],
    surfaceSignals: [...args.surfaceSignals],
    reachabilitySignals: [...args.reachabilitySignals],
    recordSignals: [...args.recordSignals],
    lifecycleHints: [...args.lifecycleHints],
  };
}

function assembleCapabilityInstance(args: {
  capability: OperationCapabilityContract;
  adapterContract: OperationCapabilityAdapterContract;
  lifecycle: OperationCapabilityLifecycleNode[];
  driftEngine: OperationCapabilityDriftEngineSummary;
  guardrails: OperationCapabilityGuardrailState;
  nextEvaluationPath: OperationCapabilityNextEvaluationPath;
  stateEvidence: OperationCapabilityStateEvidence;
  instanceSource: OperationCapabilityInstanceSource;
}): OperationCapabilityInstance {
  const decisionChain = buildDecisionChain({
    blockerType: args.adapterContract.blockerCandidate,
    evidenceSources: args.adapterContract.evidenceSources,
    evidenceSummary: args.adapterContract.evidenceSummary,
    nextEvaluationPath: args.adapterContract.nextEvaluationPathCandidate,
    executionEligibility: args.capability.executionEligibility,
    monitoringState: args.capability.monitoringState,
  });

  return {
    capability: args.capability,
    adapterContract: args.adapterContract,
    lifecycle: args.lifecycle,
    driftEngine: args.driftEngine,
    guardrails: args.guardrails,
    nextEvaluationPath: args.nextEvaluationPath,
    stateEvidence: args.stateEvidence,
    decisionChain,
    evidenceSummary: decisionChain.evidenceSummary,
    instanceSource: args.instanceSource,
  };
}

function buildDecisionChain(args: {
  blockerType: string;
  evidenceSources: string[];
  evidenceSummary: string[];
  nextEvaluationPath: OperationCapabilityNextEvaluationPath;
  executionEligibility: OperationCapabilityExecutionEligibility;
  monitoringState: OperationCapabilityMonitoringState;
}): OperationCapabilityDecisionChain {
  const nextStageAllowed = args.executionEligibility === "execution_ready_check_allowed";
  const nextStageReason = nextStageAllowed
    ? "The capability has collected enough evidence to allow a controlled next-stage readiness evaluation."
    : args.executionEligibility === "readonly_only"
      ? "The capability is intentionally readonly-only, so it remains in monitoring rather than progressing toward execution."
      : args.monitoringState === "conclusion_waiting"
        ? "The capability is held in the conclusion-waiting state until a reopen-triggering surface change appears."
        : "The capability remains blocked from the next stage under the current platform guardrails.";

  return {
    blockerType: args.blockerType,
    evidenceSources: args.evidenceSources,
    evidenceSummary: args.evidenceSummary,
    nextEvaluationPath: args.nextEvaluationPath,
    nextStageAllowed,
    nextStageReason,
  };
}

function buildCapabilitySummarySnapshot(
  instance: OperationCapabilityInstance,
): OperationCapabilitySummarySnapshot {
  return {
    capabilityId: instance.capability.capabilityId,
    capabilityType: instance.capability.capabilityType,
    moduleName: instance.capability.moduleName,
    pageSurface: instance.capability.pageSurface,
    adapterSource: instance.adapterContract.adapterSource,
    currentState: instance.capability.currentState,
    monitoringState: instance.capability.monitoringState,
    comparisonOutcome: instance.capability.comparisonOutcome,
    blockerType: instance.decisionChain.blockerType,
    executionEligibility: instance.capability.executionEligibility,
    baselineVersion: instance.capability.baselineVersion,
    evidenceSources: instance.decisionChain.evidenceSources,
    evidenceSummary: instance.decisionChain.evidenceSummary,
    nextEvaluationPath: instance.decisionChain.nextEvaluationPath,
    guardrails: instance.guardrails,
    stateEvidence: instance.stateEvidence,
    reopenThresholdMet: instance.driftEngine.reopenThresholdMet,
    nextStageAllowed: instance.decisionChain.nextStageAllowed,
    nextStageReason: instance.decisionChain.nextStageReason,
    adapterContract: instance.adapterContract,
    platformDecisionChain: instance.decisionChain,
  };
}

function buildCapabilityReportSummary(capabilitySummaries: OperationCapabilitySummarySnapshot[]): string {
  return `Validated ${capabilitySummaries.length} capability instances under the shared platform framework with aligned schema, guardrails, and evidence chains.`;
}

function renderInstanceMarkdown(instance: OperationCapabilityInstance): string {
  return [
    `## ${instance.capability.capabilityId}`,
    `- capabilityType: ${instance.capability.capabilityType}`,
    `- adapterSource: ${instance.adapterContract.adapterSource}`,
    `- moduleName: ${instance.capability.moduleName}`,
    `- pageSurface: ${instance.capability.pageSurface}`,
    `- currentState: ${instance.capability.currentState}`,
    `- blockerType: ${instance.capability.blockerType}`,
    `- baselineVersion: ${instance.capability.baselineVersion}`,
    `- comparisonOutcome: ${instance.capability.comparisonOutcome}`,
    `- monitoringState: ${instance.capability.monitoringState}`,
    `- executionEligibility: ${instance.capability.executionEligibility}`,
    `- readonlyOnly: ${instance.capability.readonlyOnly}`,
    `- writeGuarded: ${instance.capability.writeGuarded}`,
    "",
    "### State Evidence",
    `- surfaceState: ${instance.stateEvidence.surfaceState ?? "N/A"}`,
    `- reachabilityState: ${instance.stateEvidence.reachabilityState ?? "N/A"}`,
    `- verificationStatus: ${instance.stateEvidence.verificationStatus ?? "N/A"}`,
    `- dataState: ${instance.stateEvidence.dataState ?? "N/A"}`,
    `- recordCount: ${instance.stateEvidence.recordCount ?? "N/A"}`,
    "",
    "### Adapter Contract",
    `- blockerCandidate: ${instance.adapterContract.blockerCandidate}`,
    `- nextEvaluationPathCandidate.pathId: ${instance.adapterContract.nextEvaluationPathCandidate.pathId}`,
    `- rawEvidencePointers: ${instance.adapterContract.rawEvidencePointers.join(" | ") || "N/A"}`,
    `- surfaceSignals: ${instance.adapterContract.surfaceSignals.join(" | ") || "N/A"}`,
    `- reachabilitySignals: ${instance.adapterContract.reachabilitySignals.join(" | ") || "N/A"}`,
    `- recordSignals: ${instance.adapterContract.recordSignals.join(" | ") || "N/A"}`,
    `- lifecycleHints: ${instance.adapterContract.lifecycleHints.join(" | ") || "N/A"}`,
    "",
    "### Decision Chain",
    `- blockerType: ${instance.decisionChain.blockerType}`,
    `- nextStageAllowed: ${instance.decisionChain.nextStageAllowed}`,
    `- nextStageReason: ${instance.decisionChain.nextStageReason}`,
    `- nextEvaluationPath.pathId: ${instance.decisionChain.nextEvaluationPath.pathId}`,
    `- nextEvaluationPath.recommendedSurface: ${instance.decisionChain.nextEvaluationPath.recommendedSurface}`,
    `- nextEvaluationPath.preconditionToVerify: ${instance.decisionChain.nextEvaluationPath.preconditionToVerify}`,
    `- nextEvaluationPath.whyThisIsMinimal: ${instance.decisionChain.nextEvaluationPath.whyThisIsMinimal}`,
    "",
    "### Evidence Sources",
    ...(instance.decisionChain.evidenceSources.length > 0
      ? instance.decisionChain.evidenceSources.map((item) => `- ${item}`)
      : ["- N/A"]),
    "",
    "### Lifecycle Profile",
    ...instance.lifecycle.map((item) =>
      [
        `- stage: ${item.stage}`,
        `  enterConditions: ${item.enterConditions.join(" | ") || "N/A"}`,
        `  exitConditions: ${item.exitConditions.join(" | ") || "N/A"}`,
        `  requiredEvidence: ${item.requiredEvidence.join(" | ") || "N/A"}`,
        `  prohibitedActions: ${item.prohibitedActions.join(" | ") || "N/A"}`,
      ].join("\n"),
    ),
    "",
    "### Baseline & Drift",
    `- baselineVersion: ${instance.driftEngine.baselineVersion}`,
    `- comparisonOutcome: ${instance.driftEngine.comparisonOutcome}`,
    `- comparisonSummary: ${instance.driftEngine.comparisonSummary}`,
    `- reopenThresholdMet: ${instance.driftEngine.reopenThresholdMet}`,
    `- relevantChanges: ${instance.driftEngine.relevantChanges.join(" | ") || "N/A"}`,
    "",
    "### Guardrails",
    `- readonlyOnly: ${instance.guardrails.readonlyOnly}`,
    `- dryRunAllowed: ${instance.guardrails.dryRunAllowed}`,
    `- executionReadyEvaluationAllowed: ${instance.guardrails.executionReadyEvaluationAllowed}`,
    `- realExecutionForbidden: ${instance.guardrails.realExecutionForbidden}`,
    `- conclusionWaiting: ${instance.guardrails.conclusionWaiting}`,
    `- controlledReopenAllowed: ${instance.guardrails.controlledReopenAllowed}`,
    "",
    "### Next Evaluation Path",
    `- pathId: ${instance.nextEvaluationPath.pathId}`,
    `- recommendedSurface: ${instance.nextEvaluationPath.recommendedSurface}`,
    `- locatorWork: ${instance.nextEvaluationPath.locatorWork}`,
    `- preconditionToVerify: ${instance.nextEvaluationPath.preconditionToVerify}`,
    `- whyThisIsMinimal: ${instance.nextEvaluationPath.whyThisIsMinimal}`,
    "",
    "### Evidence Summary",
    ...(instance.decisionChain.evidenceSummary.length > 0
      ? instance.decisionChain.evidenceSummary.map((item) => `- ${item}`)
      : ["- N/A"]),
  ].join("\n");
}

function renderCapabilityReport(report: BackofficeOperationCapabilityReport): string {
  return [
    "# Backoffice Operation Capability V1",
    `- generatedAt: ${report.generatedAt}`,
    `- primaryCapabilityId: ${report.capability.capabilityId}`,
    `- capabilityCount: ${report.capabilities.length}`,
    "",
    "## Capability Registration Catalog",
    ...report.capabilityRegistrations.map((registration) =>
      [
        `- ${registration.capabilityId}`,
        `  capabilityType: ${registration.capabilityType}`,
        `  moduleName: ${registration.moduleName}`,
        `  pageSurface: ${registration.pageSurface}`,
        `  adapterSource: ${registration.adapterSource}`,
        `  registrationKind: ${registration.registrationKind}`,
        `  lifecycleProfile: ${registration.lifecycleProfile.join(" -> ")}`,
      ].join("\n"),
    ),
    "",
    "## Capability Type Profiles",
    ...report.capabilityTypeProfiles.map((profile) =>
      [
        `- capabilityType: ${profile.capabilityType}`,
        `  sharedFields: ${profile.sharedFields.join(" | ")}`,
        `  typeSpecificFields: ${profile.typeSpecificFields.join(" | ")}`,
        `  guardrailNotes: ${profile.guardrailNotes.join(" | ")}`,
        `  lifecycleProfile: ${profile.lifecycleProfile.join(" -> ")}`,
      ].join("\n"),
    ),
    "",
    "## Platform Assembly Path",
    ...(report.platformAssemblyPath.length > 0 ? report.platformAssemblyPath.map((item) => `- ${item}`) : ["- N/A"]),
    "",
    "## Adapter Contracts",
    ...report.adapterContracts.map((contract) =>
      [
        `- ${contract.capabilityId}`,
        `  adapterSource: ${contract.adapterSource}`,
        `  blockerCandidate: ${contract.blockerCandidate}`,
        `  nextEvaluationPathCandidate: ${contract.nextEvaluationPathCandidate.pathId}`,
        `  surfaceSignals: ${contract.surfaceSignals.join(" | ") || "N/A"}`,
        `  reachabilitySignals: ${contract.reachabilitySignals.join(" | ") || "N/A"}`,
        `  recordSignals: ${contract.recordSignals.join(" | ") || "N/A"}`,
      ].join("\n"),
    ),
    "",
    "## Reused Mechanisms",
    ...(report.reusedMechanisms.length > 0 ? report.reusedMechanisms.map((item) => `- ${item}`) : ["- N/A"]),
    "",
    "## Onboarding Evidence",
    ...(report.onboardingEvidence.length > 0 ? report.onboardingEvidence.map((item) => `- ${item}`) : ["- N/A"]),
    "",
    "## Platform vs Alibaba Adapter Boundary",
    `- platformPublic: ${report.adapterBoundary.platformPublic.join(" | ") || "N/A"}`,
    `- alibabaAdapter: ${report.adapterBoundary.alibabaAdapter.join(" | ") || "N/A"}`,
    "",
    "## Capability Overview",
    ...report.capabilitySummaries.map((capability) =>
      [
        `- ${capability.capabilityId}`,
        `  capabilityType: ${capability.capabilityType}`,
        `  adapterSource: ${capability.adapterSource}`,
        `  currentState: ${capability.currentState}`,
        `  monitoringState: ${capability.monitoringState}`,
        `  comparisonOutcome: ${capability.comparisonOutcome}`,
        `  blockerType: ${capability.blockerType}`,
        `  executionEligibility: ${capability.executionEligibility}`,
        `  nextStageAllowed: ${capability.nextStageAllowed}`,
        `  nextStageReason: ${capability.nextStageReason}`,
        `  nextEvaluationPath: ${capability.nextEvaluationPath.recommendedSurface} / ${capability.nextEvaluationPath.pathId}`,
      ].join("\n"),
    ),
    "",
    ...report.instances.map((instance) => renderInstanceMarkdown(instance)),
  ].join("\n");
}

function buildWriteCapabilityInstance(args: {
  conclusionManifestPath: string;
  conclusionManifest: AlibabaWriteConclusionStateRunManifest;
  conclusionReport: AlibabaWriteSampleConclusionStateReport;
  topologyManifestPath: string | null;
  topologyManifest: AlibabaWriteTopologyRunManifest | null;
  topologyReport: AlibabaWriteSampleTopologyReport | null;
  detailProbeManifestPath: string | null;
  detailProbeManifest: AlibabaWriteDetailProbeRunManifest | null;
  detailProbeReport: AlibabaWriteSampleDetailProbeReport | null;
}): OperationCapabilityInstance {
  const lifecycleStage = deriveWriteLifecycleStage(args.conclusionReport);
  const comparisonOutcome = mapWriteComparisonOutcome(args.conclusionReport);
  const evidenceSources = [
    args.conclusionManifestPath,
    args.conclusionManifest.reportJsonPath,
    args.conclusionManifest.reportMarkdownPath,
    args.topologyManifestPath,
    args.topologyManifest?.reportJsonPath ?? null,
    args.detailProbeManifestPath,
    args.detailProbeManifest?.reportJsonPath ?? null,
  ].filter((item): item is string => Boolean(item));
  const executionEligibility =
    lifecycleStage === "reopen_recommended"
      ? "execution_ready_check_allowed"
      : "blocked_by_conclusion_state";
  const nextEvaluationPath: OperationCapabilityNextEvaluationPath = {
    pathId: "detail_page_reprobe",
    recommendedSurface: args.conclusionReport.reevaluationPath.recommendedSurface,
    locatorWork: args.conclusionReport.reevaluationPath.locatorWork,
    preconditionToVerify: args.conclusionReport.reevaluationPath.preconditionToVerify,
    whyThisIsMinimal: args.conclusionReport.reevaluationPath.whyThisIsMinimal,
  };
  const evidenceSummary = [
    `currentState=${lifecycleStage}`,
    `comparisonOutcome=${comparisonOutcome}`,
    `blocker=${args.conclusionReport.conclusionStateContract.blockerType}`,
    `monitoringState=${args.conclusionReport.monitoringState}`,
    `sameItemNavigation=${args.detailProbeReport?.sameItemNavigation.sameItemNavigation ?? false}`,
    `detailActionExists=${args.detailProbeReport?.detailActionConclusion.exists ?? false}`,
    `topologyBlocker=${args.topologyReport?.blockerType ?? "N/A"}`,
  ];
  const stateEvidence: OperationCapabilityStateEvidence = {
    surfaceState: "no_low_risk_toggle_surface",
    reachabilityState: "same_item_detail_page_proven",
    verificationStatus: null,
    dataState: null,
    recordCount: null,
  };
  const guardrails: OperationCapabilityGuardrailState = {
    readonlyOnly: true,
    dryRunAllowed: false,
    executionReadyEvaluationAllowed: lifecycleStage === "reopen_recommended",
    realExecutionForbidden: true,
    conclusionWaiting: args.conclusionReport.monitoringState === "conclusion_waiting",
    controlledReopenAllowed: true,
  };
  const capability: OperationCapabilityContract = {
      capabilityId: "alibaba.product_management.single_product_status_toggle",
      capabilityType: "guarded_write_sample",
      moduleName: "Alibaba Product Management",
      pageSurface: "product_list + same_item_detail_page",
      currentState: lifecycleStage,
      blockerType: args.conclusionReport.conclusionStateContract.blockerType,
      evidenceSources,
      baselineVersion: args.conclusionReport.baselineSnapshot.generatedAt,
      comparisonOutcome,
      monitoringState: args.conclusionReport.monitoringState,
      reopenConditions: args.conclusionReport.conclusionStateContract.reopenConditions,
      nextEvaluationPath: args.conclusionReport.reevaluationPath.locatorWork,
      executionEligibility,
      readonlyOnly: true,
      writeGuarded: true,
    };
  const adapterContract = buildAdapterContract({
    capabilityId: capability.capabilityId,
    adapterSource: "alibaba_backoffice.product_management",
    rawEvidencePointers: evidenceSources,
    normalizedStateEvidence: stateEvidence,
    blockerCandidate: args.conclusionReport.conclusionStateContract.blockerType,
    evidenceSources,
    evidenceSummary,
    nextEvaluationPathCandidate: nextEvaluationPath,
    guardrailHints: guardrails,
    surfaceSignals: [
      `topologyBlocker=${args.topologyReport?.blockerType ?? "N/A"}`,
      `detailActionExists=${args.detailProbeReport?.detailActionConclusion.exists ?? false}`,
      `detailSurfaceAvailable=${args.detailProbeReport?.detailSurface?.available ?? false}`,
    ],
    reachabilitySignals: [
      `sameItemNavigation=${args.detailProbeReport?.sameItemNavigation.sameItemNavigation ?? false}`,
      `monitoringState=${args.conclusionReport.monitoringState}`,
    ],
    recordSignals: [],
    lifecycleHints: [lifecycleStage],
  });

  return assembleCapabilityInstance({
    capability,
    adapterContract,
    lifecycle: buildGuardedWriteLifecycle(),
    driftEngine: {
      baselineVersion: args.conclusionReport.baselineSnapshot.generatedAt,
      comparisonOutcome,
      comparisonSummary: args.conclusionReport.comparisonSummary,
      reopenThresholdMet: args.conclusionReport.latestDiff.reopenThresholdMet,
      relevantChanges: [
        ...args.conclusionReport.latestDiff.addedStatusSignals,
        ...args.conclusionReport.latestDiff.addedHiddenMenus,
        ...args.conclusionReport.latestDiff.addedTabs,
        ...args.conclusionReport.latestDiff.reasons,
      ],
    },
    guardrails,
    nextEvaluationPath,
    stateEvidence,
    instanceSource: {
      adapterName: "alibaba_backoffice",
      moduleName: "Alibaba Product Management",
      actionName: "single_product_status_toggle",
      topologyManifestPath: args.topologyManifestPath,
      detailProbeManifestPath: args.detailProbeManifestPath,
      conclusionStateManifestPath: args.conclusionManifestPath,
      readonlyEvidencePaths: [],
    },
  });
}

function findDataInsightsModuleEntry(
  inventoryReport: AlibabaInventoryReport,
): AlibabaInventoryModuleMapEntry | null {
  const moduleMap = Array.isArray(inventoryReport.moduleMap) ? inventoryReport.moduleMap : [];
  return (
    moduleMap.find(
      (item) =>
        normalizeToken(item.route).includes("data.alibaba.com") ||
        normalizeText(item.moduleName).includes("数据参谋"),
    ) ?? null
  );
}

function findDataInsightsSection(
  multipageReport: AlibabaMultipageReadonlyReport,
): AlibabaMultipagePageSection | null {
  const sections = Array.isArray(multipageReport.finalReport?.pageSections)
    ? multipageReport.finalReport.pageSections
    : [];
  return (
    sections.find(
      (item) =>
        normalizeToken(item.pageKind).includes("seller_data_dashboard") ||
        normalizeText(item.heading).includes("数据参谋"),
    ) ?? null
  );
}

function buildReadonlyBaselineSignature(
  moduleEntry: AlibabaInventoryModuleMapEntry,
  section: AlibabaMultipagePageSection,
): {
  metricLabels: string[];
  metricSignature: string[];
  keySignalPrefixes: string[];
  routeSignature: string;
  pageSurfaceSignature: string;
} {
  const metrics = Array.isArray(section.metrics) ? section.metrics : [];
  const metricLabels = metrics
    .map((item) => normalizeText(item.label))
    .filter(Boolean);
  const metricSignature = metrics
    .map((item) =>
      [normalizeText(item.label), normalizeText(item.value), normalizeText(item.trend)].filter(Boolean).join(":"),
    )
    .filter(Boolean);
  const keySignalPrefixes = (Array.isArray(section.keySignals) ? section.keySignals : [])
    .map((item) => normalizeText(item).slice(0, 80))
    .filter(Boolean)
    .slice(0, 5);

  return {
    metricLabels,
    metricSignature,
    keySignalPrefixes,
    routeSignature: normalizeText(moduleEntry.route),
    pageSurfaceSignature: `${normalizeText(moduleEntry.pageType)}::${normalizeText(section.pageKind)}::${normalizeText(section.heading)}`,
  };
}

function extractInstanceById(
  report: BackofficeOperationCapabilityReport | null,
  capabilityId: string,
): OperationCapabilityInstance | null {
  if (!report) return null;
  if (Array.isArray(report.instances)) {
    const match = report.instances.find((item) => item.capability.capabilityId === capabilityId);
    if (match) return match;
  }
  return null;
}

function deriveReadonlyOutcome(args: {
  previousInstance: OperationCapabilityInstance | null;
  metricLabels: string[];
  keySignalPrefixes: string[];
  routeSignature: string;
  pageSurfaceSignature: string;
}): {
  currentState: OperationCapabilityLifecycleStage;
  monitoringState: OperationCapabilityMonitoringState;
  comparisonOutcome: OperationCapabilityComparisonOutcome;
  comparisonSummary: string;
  reopenThresholdMet: boolean;
  relevantChanges: string[];
  blockerType: string;
} {
  if (!args.previousInstance) {
    return {
      currentState: "baseline_established",
      monitoringState: "monitoring_active",
      comparisonOutcome: "baseline_established",
      comparisonSummary: "Readonly baseline established from the verified Alibaba data-insights dashboard.",
      reopenThresholdMet: false,
      relevantChanges: ["initial_baseline_established"],
      blockerType: "not_applicable_readonly",
    };
  }

  const previousRelevant = Array.isArray(args.previousInstance.driftEngine.relevantChanges)
    ? args.previousInstance.driftEngine.relevantChanges
    : [];
  const previousMetricLabels = previousRelevant
    .filter((item) => item.startsWith("metric_label:"))
    .map((item) => item.slice("metric_label:".length));
  const previousSignalPrefixes = previousRelevant
    .filter((item) => item.startsWith("key_signal:"))
    .map((item) => item.slice("key_signal:".length));
  const previousRoute = previousRelevant
    .find((item) => item.startsWith("route_signature:"))
    ?.slice("route_signature:".length);
  const previousPageSurface = previousRelevant
    .find((item) => item.startsWith("page_surface_signature:"))
    ?.slice("page_surface_signature:".length);

  const addedMetricLabels = args.metricLabels.filter((item) => !previousMetricLabels.includes(item));
  const removedMetricLabels = previousMetricLabels.filter((item) => !args.metricLabels.includes(item));
  const addedSignals = args.keySignalPrefixes.filter((item) => !previousSignalPrefixes.includes(item));
  const routeChanged = Boolean(previousRoute && previousRoute !== args.routeSignature);
  const pageSurfaceChanged = Boolean(previousPageSurface && previousPageSurface !== args.pageSurfaceSignature);
  const reopenKeywords = ["状态", "下架", "上架", "启用", "停用", "开关", "toggle"];
  const signalTriggered = addedSignals.some((item) =>
    reopenKeywords.some((keyword) => normalizeText(item).includes(keyword)),
  );

  const relevantChanges = [
    `route_signature:${args.routeSignature}`,
    `page_surface_signature:${args.pageSurfaceSignature}`,
    ...args.metricLabels.map((item) => `metric_label:${item}`),
    ...args.keySignalPrefixes.map((item) => `key_signal:${item}`),
  ];

  if (routeChanged || pageSurfaceChanged || signalTriggered) {
    return {
      currentState: "reopen_recommended",
      monitoringState: "reopen_recommended",
      comparisonOutcome: "reopen_recommended",
      comparisonSummary:
        "Relevant dashboard-surface drift was detected. A controlled readonly reevaluation is recommended on the same data-insights dashboard path.",
      reopenThresholdMet: true,
      relevantChanges: [
        ...relevantChanges,
        ...(routeChanged ? ["drift:route_changed"] : []),
        ...(pageSurfaceChanged ? ["drift:page_surface_changed"] : []),
        ...(signalTriggered ? ["drift:new_status_like_signal"] : []),
      ],
      blockerType: "not_applicable_readonly",
    };
  }

  if (removedMetricLabels.length > 0) {
    return {
      currentState: "suspicious_change_no_reopen",
      monitoringState: "monitoring_active",
      comparisonOutcome: "suspicious_change_no_reopen",
      comparisonSummary:
        "Readonly dashboard surface changed, but the change did not cross the reopen threshold. Keep monitoring and preserve the current baseline path.",
      reopenThresholdMet: false,
      relevantChanges: [
        ...relevantChanges,
        ...removedMetricLabels.map((item) => `drift:removed_metric_label:${item}`),
      ],
      blockerType: "not_applicable_readonly",
    };
  }

  return {
    currentState: "verified_readonly",
    monitoringState: "monitoring_active",
    comparisonOutcome: "no_key_change",
    comparisonSummary:
      "No key change was detected on the verified Alibaba data-insights dashboard. Continue readonly monitoring on the current baseline.",
    reopenThresholdMet: false,
    relevantChanges,
    blockerType: "not_applicable_readonly",
  };
}

async function buildReadonlyMonitorInstance(
  reportsDir: string,
): Promise<OperationCapabilityInstance> {
  const inventoryManifestPath = await findLatestReportFile(
    reportsDir,
    /^alibaba-backoffice-inventory-v1-manifest-\d+\.json$/i,
  );
  const inventoryManifest = await readJsonIfExists<AlibabaInventoryRunManifest>(inventoryManifestPath);
  const inventoryReport = await readJsonIfExists<AlibabaInventoryReport>(inventoryManifest?.inventoryJsonPath ?? null);
  const multipageReportPath = await findLatestReportFile(
    reportsDir,
    /^alibaba-backoffice-multipage-readonly-\d+\.json$/i,
  );
  const multipageReport = await readJsonIfExists<AlibabaMultipageReadonlyReport>(multipageReportPath);

  if (!inventoryManifestPath || !inventoryManifest || !inventoryReport || !multipageReportPath || !multipageReport) {
    throw new Error("Inventory and multipage readonly evidence are required before attaching the data-insights readonly capability instance.");
  }

  const moduleEntry = findDataInsightsModuleEntry(inventoryReport);
  const pageSection = findDataInsightsSection(multipageReport);
  if (!moduleEntry || !pageSection) {
    throw new Error("Verified Alibaba data-insights dashboard evidence could not be found in the current inventory/readonly reports.");
  }

  const previousCapabilityManifestPath = await findLatestReportFile(
    reportsDir,
    /^backoffice-operation-capability-v1-manifest-\d+\.json$/i,
  );
  const previousCapabilityManifest = await readJsonIfExists<BackofficeOperationCapabilityRunManifest>(
    previousCapabilityManifestPath,
  );
  const previousCapabilityReport = await readJsonIfExists<BackofficeOperationCapabilityReport>(
    previousCapabilityManifest?.reportJsonPath ?? null,
  );
  const previousInstance = extractInstanceById(
    previousCapabilityReport,
    "alibaba.data_insights.dashboard_readonly_monitor",
  );

  const baseline = buildReadonlyBaselineSignature(moduleEntry, pageSection);
  const outcome = deriveReadonlyOutcome({
    previousInstance,
    metricLabels: baseline.metricLabels,
    keySignalPrefixes: baseline.keySignalPrefixes,
    routeSignature: baseline.routeSignature,
    pageSurfaceSignature: baseline.pageSurfaceSignature,
  });

  const evidenceSources = [
    inventoryManifestPath,
    inventoryManifest.inventoryJsonPath,
    inventoryManifest.inventoryMarkdownPath,
    multipageReportPath,
    ...((moduleEntry.evidencePaths ?? []).filter(Boolean)),
  ];
  const nextEvaluationPath: OperationCapabilityNextEvaluationPath = {
    pathId: "seller_data_dashboard_reobserve",
    recommendedSurface: "seller_data_dashboard",
    locatorWork:
      "Reuse the verified data.alibaba.com dashboard route and compare current visible KPI labels, summary blocks, and key signals against the stored baseline.",
    preconditionToVerify:
      "A reopen-triggering dashboard surface change or a suspicious change that needs confirmation has been detected.",
    whyThisIsMinimal:
      "The dashboard is already verified and readonly-only, so only the same surface needs a controlled re-observation.",
  };

  const metrics = Array.isArray(pageSection.metrics) ? pageSection.metrics : [];
  const metricHeadline = metrics
    .slice(0, 3)
    .map((item) => `${normalizeText(item.label)}=${normalizeText(item.value)}`)
    .join(" | ");
  const evidenceSummary = [
    `currentState=${outcome.currentState}`,
    `comparisonOutcome=${outcome.comparisonOutcome}`,
    `monitoringState=${outcome.monitoringState}`,
    `verificationStatus=${moduleEntry.verificationStatus}`,
    `dataState=${moduleEntry.dataState}`,
    `metricHeadline=${metricHeadline || "N/A"}`,
    `keySignalCount=${baseline.keySignalPrefixes.length}`,
  ];
  const stateEvidence: OperationCapabilityStateEvidence = {
    surfaceState: "dashboard_verified_with_data",
    reachabilityState: "reachable_with_data",
    verificationStatus: moduleEntry.verificationStatus,
    dataState: moduleEntry.dataState,
    recordCount: null,
  };
  const guardrails: OperationCapabilityGuardrailState = {
    readonlyOnly: true,
    dryRunAllowed: false,
    executionReadyEvaluationAllowed: false,
    realExecutionForbidden: true,
    conclusionWaiting: false,
    controlledReopenAllowed: true,
  };
  const capability: OperationCapabilityContract = {
      capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
      capabilityType: "readonly_monitor",
      moduleName: "Alibaba Data Insights",
      pageSurface: "dashboard",
      currentState: outcome.currentState,
      blockerType: outcome.blockerType,
      evidenceSources,
      baselineVersion: multipageReport.generatedAt ?? inventoryReport.generatedAt,
      comparisonOutcome: outcome.comparisonOutcome,
      monitoringState: outcome.monitoringState,
      reopenConditions: [
        "A new status-like dashboard field appears.",
        "A new dashboard tab, collapsed section, or metric block appears.",
        "The data-insights route or page-surface signature drifts materially.",
      ],
      nextEvaluationPath:
        "Rerun the verified seller_data_dashboard readonly observation, refresh the dashboard baseline, and compare the current metric surface against the stored baseline.",
      executionEligibility: "readonly_only",
      readonlyOnly: true,
      writeGuarded: true,
    };
  const adapterContract = buildAdapterContract({
    capabilityId: capability.capabilityId,
    adapterSource: "alibaba_backoffice.data_insights",
    rawEvidencePointers: evidenceSources,
    normalizedStateEvidence: stateEvidence,
    blockerCandidate: outcome.blockerType,
    evidenceSources,
    evidenceSummary,
    nextEvaluationPathCandidate: nextEvaluationPath,
    guardrailHints: guardrails,
    surfaceSignals: [
      `pageSurfaceSignature=${baseline.pageSurfaceSignature}`,
      `metricLabelCount=${baseline.metricLabels.length}`,
      ...baseline.metricLabels.slice(0, 3).map((item) => `metricLabel=${item}`),
    ],
    reachabilitySignals: [
      `verificationStatus=${moduleEntry.verificationStatus}`,
      `dataState=${moduleEntry.dataState}`,
    ],
    recordSignals: [],
    lifecycleHints: [outcome.currentState],
  });

  return assembleCapabilityInstance({
    capability,
    adapterContract,
    lifecycle: buildReadonlyLifecycle(),
    driftEngine: {
      baselineVersion: multipageReport.generatedAt ?? inventoryReport.generatedAt,
      comparisonOutcome: outcome.comparisonOutcome,
      comparisonSummary: outcome.comparisonSummary,
      reopenThresholdMet: outcome.reopenThresholdMet,
      relevantChanges: outcome.relevantChanges,
    },
    guardrails,
    nextEvaluationPath,
    stateEvidence,
    instanceSource: {
      adapterName: "alibaba_backoffice",
      moduleName: "Alibaba Data Insights",
      actionName: "dashboard_readonly_monitor",
      topologyManifestPath: null,
      detailProbeManifestPath: null,
      conclusionStateManifestPath: null,
      readonlyEvidencePaths: evidenceSources,
    },
  });
}

function findTradeManagementModuleEntry(
  inventoryReport: AlibabaInventoryReport,
): AlibabaInventoryModuleMapEntry | null {
  const moduleMap = Array.isArray(inventoryReport.moduleMap) ? inventoryReport.moduleMap : [];
  return (
    moduleMap.find(
      (item) =>
        normalizeToken(item.route).includes("/ta/list/scene/mainlist.htm") ||
        normalizeText(item.moduleName).includes("浜ゆ槗"),
    ) ?? null
  );
}

function deriveTradeListSurfaceState(
  moduleEntry: AlibabaInventoryModuleMapEntry | null,
  result: AlibabaP1ModuleExecutionResult,
): string {
  const inventoryState = normalizeToken(moduleEntry?.listAuditUpgradeState);
  if (inventoryState.includes("completed_audit_ready")) return "completed_ready";
  if (inventoryState.includes("verified_reachable_with_enough_records")) return "enough_records";
  if (inventoryState.includes("verified_reachable_with_few_records")) return "few_records";
  if (inventoryState.includes("verified_reachable_but_empty")) return "empty";

  if (result.outcomeKind === "empty") return "empty";
  if (result.outcomeKind === "few_records") return "few_records";
  if (result.outcomeKind === "completed_ready" || result.outcomeKind === "completed") return "completed_ready";
  return "unknown";
}

function buildListStateRelevantChanges(args: {
  routeSignature: string;
  pageSurfaceSignature: string;
  surfaceState: string;
  verificationStatus: string;
  dataState: string;
  recordCount: number;
}): string[] {
  return [
    `route_signature:${args.routeSignature}`,
    `page_surface_signature:${args.pageSurfaceSignature}`,
    `surface_state:${args.surfaceState}`,
    `verification_status:${args.verificationStatus}`,
    `data_state:${args.dataState}`,
    `record_count:${args.recordCount}`,
  ];
}

function parsePreviousMarker(previousRelevant: string[], prefix: string): string | null {
  return previousRelevant.find((item) => item.startsWith(prefix))?.slice(prefix.length) ?? null;
}

function deriveListStateOutcome(args: {
  previousInstance: OperationCapabilityInstance | null;
  routeSignature: string;
  pageSurfaceSignature: string;
  surfaceState: string;
  verificationStatus: string;
  dataState: string;
  recordCount: number;
}): {
  currentState: OperationCapabilityLifecycleStage;
  monitoringState: OperationCapabilityMonitoringState;
  comparisonOutcome: OperationCapabilityComparisonOutcome;
  comparisonSummary: string;
  reopenThresholdMet: boolean;
  relevantChanges: string[];
  blockerType: string;
} {
  const relevantChanges = buildListStateRelevantChanges(args);
  const blockerType = args.verificationStatus.startsWith("blocked_")
    ? args.verificationStatus
    : "not_applicable_list_monitor";

  if (!args.previousInstance) {
    return {
      currentState: "baseline_established",
      monitoringState: "monitoring_active",
      comparisonOutcome: "baseline_established",
      comparisonSummary:
        "List-state baseline established from the verified Alibaba trade-management list.",
      reopenThresholdMet: false,
      relevantChanges,
      blockerType,
    };
  }

  const previousRelevant = Array.isArray(args.previousInstance.driftEngine.relevantChanges)
    ? args.previousInstance.driftEngine.relevantChanges
    : [];
  const previousRoute = parsePreviousMarker(previousRelevant, "route_signature:");
  const previousPageSurface = parsePreviousMarker(previousRelevant, "page_surface_signature:");
  const previousSurfaceState = parsePreviousMarker(previousRelevant, "surface_state:");
  const previousVerification = parsePreviousMarker(previousRelevant, "verification_status:");
  const previousDataState = parsePreviousMarker(previousRelevant, "data_state:");
  const previousRecordCountRaw = parsePreviousMarker(previousRelevant, "record_count:");
  const previousRecordCount =
    previousRecordCountRaw && /^-?\d+$/.test(previousRecordCountRaw)
      ? Number(previousRecordCountRaw)
      : null;

  const routeChanged = Boolean(previousRoute && previousRoute !== args.routeSignature);
  const surfaceChanged = Boolean(previousPageSurface && previousPageSurface !== args.pageSurfaceSignature);
  const stateChanged = Boolean(previousSurfaceState && previousSurfaceState !== args.surfaceState);
  const verificationChanged = Boolean(previousVerification && previousVerification !== args.verificationStatus);
  const dataChanged = Boolean(previousDataState && previousDataState !== args.dataState);
  const recordCountChanged = previousRecordCount !== null && previousRecordCount !== args.recordCount;

  if (routeChanged || surfaceChanged || stateChanged || verificationChanged || dataChanged) {
    return {
      currentState: "reopen_recommended",
      monitoringState: "reopen_recommended",
      comparisonOutcome: "reopen_recommended",
      comparisonSummary:
        "Relevant trade-management list-state drift was detected. A controlled reevaluation is recommended on the same list surface.",
      reopenThresholdMet: true,
      relevantChanges: [
        ...relevantChanges,
        ...(routeChanged ? ["drift:route_changed"] : []),
        ...(surfaceChanged ? ["drift:page_surface_changed"] : []),
        ...(stateChanged ? ["drift:list_state_changed"] : []),
        ...(verificationChanged ? ["drift:verification_status_changed"] : []),
        ...(dataChanged ? ["drift:data_state_changed"] : []),
      ],
      blockerType,
    };
  }

  if (recordCountChanged) {
    return {
      currentState: "suspicious_change_no_reopen",
      monitoringState: "monitoring_active",
      comparisonOutcome: "suspicious_change_no_reopen",
      comparisonSummary:
        "Trade-management list record density changed within the same list-state bucket. Keep monitoring and preserve the current reevaluation threshold.",
      reopenThresholdMet: false,
      relevantChanges: [
        ...relevantChanges,
        `drift:record_count_changed:${previousRecordCount}->${args.recordCount}`,
      ],
      blockerType,
    };
  }

  return {
    currentState: "list_state_verified",
    monitoringState: "monitoring_active",
    comparisonOutcome: "no_key_change",
    comparisonSummary:
      "No key change was detected on the verified Alibaba trade-management list. Continue readonly list-state monitoring on the current baseline.",
    reopenThresholdMet: false,
    relevantChanges,
    blockerType,
  };
}

async function buildListStateMonitorInstance(
  reportsDir: string,
): Promise<OperationCapabilityInstance> {
  const p1ManifestPath = await findLatestReportFile(reportsDir, /^alibaba-p1-upgrade-run-\d+\.json$/i);
  const p1Manifest = await readJsonIfExists<AlibabaP1UpgradeRunManifest>(p1ManifestPath);
  const tradeResult = p1Manifest?.results.find((item) => item.moduleKey === "trade_management") ?? null;
  if (!p1ManifestPath || !p1Manifest || !tradeResult) {
    throw new Error("A real Alibaba P1 upgrade manifest with trade-management evidence is required before attaching the trade list-state capability instance.");
  }

  const inventoryManifestPath = await findLatestReportFile(
    reportsDir,
    /^alibaba-backoffice-inventory-v1-manifest-\d+\.json$/i,
  );
  const inventoryManifest = await readJsonIfExists<AlibabaInventoryRunManifest>(inventoryManifestPath);
  const inventoryReport = await readJsonIfExists<AlibabaInventoryReport>(inventoryManifest?.inventoryJsonPath ?? null);
  const moduleEntry = inventoryReport ? findTradeManagementModuleEntry(inventoryReport) : null;

  const previousCapabilityManifestPath = await findLatestReportFile(
    reportsDir,
    /^backoffice-operation-capability-v1-manifest-\d+\.json$/i,
  );
  const previousCapabilityManifest = await readJsonIfExists<BackofficeOperationCapabilityRunManifest>(
    previousCapabilityManifestPath,
  );
  const previousCapabilityReport = await readJsonIfExists<BackofficeOperationCapabilityReport>(
    previousCapabilityManifest?.reportJsonPath ?? null,
  );
  const previousInstance = extractInstanceById(
    previousCapabilityReport,
    "alibaba.trade_management.list_state_monitor",
  );

  const surfaceState = deriveTradeListSurfaceState(moduleEntry, tradeResult);
  const routeSignature = normalizeText(moduleEntry?.route ?? tradeResult.targetUrl);
  const pageSurfaceSignature = `${normalizeText(moduleEntry?.pageType ?? tradeResult.pageType)}::${normalizeText(
    tradeResult.pageType,
  )}::${normalizeText(tradeResult.pageTitle)}`;
  const outcome = deriveListStateOutcome({
    previousInstance,
    routeSignature,
    pageSurfaceSignature,
    surfaceState,
    verificationStatus: tradeResult.verificationStatus,
    dataState: tradeResult.dataState,
    recordCount: tradeResult.recordCount,
  });

  const evidenceSources = [
    p1ManifestPath,
    ...(tradeResult.evidencePaths ?? []),
    inventoryManifestPath,
    inventoryManifest?.inventoryJsonPath ?? null,
    ...(moduleEntry?.evidencePaths ?? []),
  ].filter((item): item is string => Boolean(item));
  const nextEvaluationPath: OperationCapabilityNextEvaluationPath = {
    pathId: "seller_trade_list_reobserve",
    recommendedSurface: "seller_trade_list",
    locatorWork:
      "Reuse the verified trade-management list route and compare verification status, list-state bucket, visible record count, and current reachable state against the stored baseline.",
    preconditionToVerify:
      "A reopen-triggering list-state drift or suspicious list-state change has been detected.",
    whyThisIsMinimal:
      "The list surface is already verified; only the same trade-management list needs controlled reevaluation.",
  };
  const evidenceSummary = [
    `currentState=${outcome.currentState}`,
    `comparisonOutcome=${outcome.comparisonOutcome}`,
    `monitoringState=${outcome.monitoringState}`,
    `surfaceState=${surfaceState}`,
    `verificationStatus=${tradeResult.verificationStatus}`,
    `dataState=${tradeResult.dataState}`,
    `recordCount=${tradeResult.recordCount}`,
    `reachableButEmpty=${tradeResult.verificationStatus === "verified_reachable_but_empty"}`,
  ];

  const reachabilityState =
    tradeResult.verificationStatus === "verified_reachable_but_empty"
      ? "reachable_but_empty"
      : tradeResult.verificationStatus === "verified_reachable_with_data"
        ? "reachable_with_data"
        : tradeResult.verificationStatus;
  const stateEvidence: OperationCapabilityStateEvidence = {
    surfaceState,
    reachabilityState,
    verificationStatus: tradeResult.verificationStatus,
    dataState: tradeResult.dataState,
    recordCount: tradeResult.recordCount,
  };
  const guardrails: OperationCapabilityGuardrailState = {
    readonlyOnly: true,
    dryRunAllowed: false,
    executionReadyEvaluationAllowed: false,
    realExecutionForbidden: true,
    conclusionWaiting: false,
    controlledReopenAllowed: true,
  };
  const capability: OperationCapabilityContract = {
      capabilityId: "alibaba.trade_management.list_state_monitor",
      capabilityType: "list_state_monitor",
      moduleName: "Alibaba Trade Management",
      pageSurface: "list",
      currentState: outcome.currentState,
      blockerType: outcome.blockerType,
      evidenceSources,
      baselineVersion: p1Manifest.generatedAt,
      comparisonOutcome: outcome.comparisonOutcome,
      monitoringState: outcome.monitoringState,
      reopenConditions: [
        "The trade list state bucket changes between empty / few_records / enough_records / completed_ready.",
        "The trade-management route or list surface signature drifts materially.",
        "The verification status changes from the current reachable state.",
      ],
      nextEvaluationPath:
        "Rerun the verified seller_trade_list readonly check through alibaba:p1:upgrade and compare the current list-state signal against the stored baseline.",
      executionEligibility: "readonly_only",
      readonlyOnly: true,
      writeGuarded: true,
    };
  const adapterContract = buildAdapterContract({
    capabilityId: capability.capabilityId,
    adapterSource: "alibaba_backoffice.trade_management",
    rawEvidencePointers: evidenceSources,
    normalizedStateEvidence: stateEvidence,
    blockerCandidate: outcome.blockerType,
    evidenceSources,
    evidenceSummary,
    nextEvaluationPathCandidate: nextEvaluationPath,
    guardrailHints: guardrails,
    surfaceSignals: [
      `routeSignature=${routeSignature}`,
      `pageSurfaceSignature=${pageSurfaceSignature}`,
      `surfaceState=${surfaceState}`,
    ],
    reachabilitySignals: [
      `reachabilityState=${reachabilityState}`,
      `verificationStatus=${tradeResult.verificationStatus}`,
      `dataState=${tradeResult.dataState}`,
    ],
    recordSignals: [`recordCount=${tradeResult.recordCount}`],
    lifecycleHints: [outcome.currentState],
  });

  return assembleCapabilityInstance({
    capability,
    adapterContract,
    lifecycle: buildListStateLifecycle(),
    driftEngine: {
      baselineVersion: p1Manifest.generatedAt,
      comparisonOutcome: outcome.comparisonOutcome,
      comparisonSummary: outcome.comparisonSummary,
      reopenThresholdMet: outcome.reopenThresholdMet,
      relevantChanges: outcome.relevantChanges,
    },
    guardrails,
    nextEvaluationPath,
    stateEvidence,
    instanceSource: {
      adapterName: "alibaba_backoffice",
      moduleName: "Alibaba Trade Management",
      actionName: "list_state_monitor",
      topologyManifestPath: null,
      detailProbeManifestPath: null,
      conclusionStateManifestPath: null,
      readonlyEvidencePaths: evidenceSources,
    },
  });
}

function findRegisteredListStateModuleEntry(
  inventoryReport: AlibabaInventoryReport,
  registration: AlibabaListStateMonitorRegistration,
): AlibabaInventoryModuleMapEntry | null {
  const moduleMap = Array.isArray(inventoryReport.moduleMap) ? inventoryReport.moduleMap : [];
  return (
    moduleMap.find(
      (item) =>
        normalizeToken(item.route).includes(normalizeToken(registration.moduleRouteToken)) ||
        registration.moduleNameTokens.some((token) => normalizeText(item.moduleName).includes(token)),
    ) ?? null
  );
}

async function buildRegisteredListStateMonitorInstance(
  reportsDir: string,
  registration: AlibabaListStateMonitorRegistration,
): Promise<OperationCapabilityInstance> {
  const p1ManifestPath = await findLatestReportFile(reportsDir, /^alibaba-p1-upgrade-run-\d+\.json$/i);
  const p1Manifest = await readJsonIfExists<AlibabaP1UpgradeRunManifest>(p1ManifestPath);
  const listResult = p1Manifest?.results.find((item) => item.moduleKey === registration.moduleKey) ?? null;
  if (!p1ManifestPath || !p1Manifest || !listResult) {
    throw new Error(`A real Alibaba P1 upgrade manifest with ${registration.moduleKey} evidence is required before attaching ${registration.capabilityId}.`);
  }

  const inventoryManifestPath = await findLatestReportFile(
    reportsDir,
    /^alibaba-backoffice-inventory-v1-manifest-\d+\.json$/i,
  );
  const inventoryManifest = await readJsonIfExists<AlibabaInventoryRunManifest>(inventoryManifestPath);
  const inventoryReport = await readJsonIfExists<AlibabaInventoryReport>(inventoryManifest?.inventoryJsonPath ?? null);
  const moduleEntry = inventoryReport ? findRegisteredListStateModuleEntry(inventoryReport, registration) : null;

  const previousCapabilityManifestPath = await findLatestReportFile(
    reportsDir,
    /^backoffice-operation-capability-v1-manifest-\d+\.json$/i,
  );
  const previousCapabilityManifest = await readJsonIfExists<BackofficeOperationCapabilityRunManifest>(
    previousCapabilityManifestPath,
  );
  const previousCapabilityReport = await readJsonIfExists<BackofficeOperationCapabilityReport>(
    previousCapabilityManifest?.reportJsonPath ?? null,
  );
  const previousInstance = extractInstanceById(previousCapabilityReport, registration.capabilityId);

  const surfaceState = deriveTradeListSurfaceState(moduleEntry, listResult);
  const routeSignature = normalizeText(moduleEntry?.route ?? listResult.targetUrl);
  const pageSurfaceSignature = `${normalizeText(moduleEntry?.pageType ?? listResult.pageType)}::${normalizeText(
    listResult.pageType,
  )}::${normalizeText(listResult.pageTitle)}`;
  const outcome = deriveListStateOutcome({
    previousInstance,
    routeSignature,
    pageSurfaceSignature,
    surfaceState,
    verificationStatus: listResult.verificationStatus,
    dataState: listResult.dataState,
    recordCount: listResult.recordCount,
  });

  const evidenceSources = [
    p1ManifestPath,
    ...(listResult.evidencePaths ?? []),
    inventoryManifestPath,
    inventoryManifest?.inventoryJsonPath ?? null,
    ...(moduleEntry?.evidencePaths ?? []),
  ].filter((item): item is string => Boolean(item));
  const evidenceSummary = [
    `currentState=${outcome.currentState}`,
    `comparisonOutcome=${outcome.comparisonOutcome}`,
    `monitoringState=${outcome.monitoringState}`,
    `surfaceState=${surfaceState}`,
    `verificationStatus=${listResult.verificationStatus}`,
    `dataState=${listResult.dataState}`,
    `recordCount=${listResult.recordCount}`,
    `reachableButEmpty=${listResult.verificationStatus === "verified_reachable_but_empty"}`,
    `moduleKey=${registration.moduleKey}`,
  ];

  const reachabilityState =
    listResult.verificationStatus === "verified_reachable_but_empty"
      ? "reachable_but_empty"
      : listResult.verificationStatus === "verified_reachable_with_data"
        ? "reachable_with_data"
        : listResult.verificationStatus;
  const stateEvidence: OperationCapabilityStateEvidence = {
    surfaceState,
    reachabilityState,
    verificationStatus: listResult.verificationStatus,
    dataState: listResult.dataState,
    recordCount: listResult.recordCount,
  };
  const guardrails: OperationCapabilityGuardrailState = {
    readonlyOnly: true,
    dryRunAllowed: false,
    executionReadyEvaluationAllowed: false,
    realExecutionForbidden: true,
    conclusionWaiting: false,
    controlledReopenAllowed: true,
  };
  const capability: OperationCapabilityContract = {
      capabilityId: registration.capabilityId,
      capabilityType: "list_state_monitor",
      moduleName: registration.capabilityModuleName,
      pageSurface: "list",
      currentState: outcome.currentState,
      blockerType: outcome.blockerType,
      evidenceSources,
      baselineVersion: p1Manifest.generatedAt,
      comparisonOutcome: outcome.comparisonOutcome,
      monitoringState: outcome.monitoringState,
      reopenConditions: registration.reopenConditions,
      nextEvaluationPath: registration.nextEvaluationPath.locatorWork,
      executionEligibility: "readonly_only",
      readonlyOnly: true,
      writeGuarded: true,
    };
  const adapterContract = buildAdapterContract({
    capabilityId: capability.capabilityId,
    adapterSource: registration.adapterSource,
    rawEvidencePointers: evidenceSources,
    normalizedStateEvidence: stateEvidence,
    blockerCandidate: outcome.blockerType,
    evidenceSources,
    evidenceSummary,
    nextEvaluationPathCandidate: registration.nextEvaluationPath,
    guardrailHints: guardrails,
    surfaceSignals: [
      `routeSignature=${routeSignature}`,
      `pageSurfaceSignature=${pageSurfaceSignature}`,
      `surfaceState=${surfaceState}`,
      `moduleKey=${registration.moduleKey}`,
    ],
    reachabilitySignals: [
      `reachabilityState=${reachabilityState}`,
      `verificationStatus=${listResult.verificationStatus}`,
      `dataState=${listResult.dataState}`,
    ],
    recordSignals: [`recordCount=${listResult.recordCount}`],
    lifecycleHints: [outcome.currentState],
  });

  return assembleCapabilityInstance({
    capability,
    adapterContract,
    lifecycle: buildListStateLifecycle(),
    driftEngine: {
      baselineVersion: p1Manifest.generatedAt,
      comparisonOutcome: outcome.comparisonOutcome,
      comparisonSummary: outcome.comparisonSummary,
      reopenThresholdMet: outcome.reopenThresholdMet,
      relevantChanges: outcome.relevantChanges,
    },
    guardrails,
    nextEvaluationPath: registration.nextEvaluationPath,
    stateEvidence,
    instanceSource: {
      adapterName: "alibaba_backoffice",
      moduleName: registration.moduleName,
      actionName: "list_state_monitor",
      topologyManifestPath: null,
      detailProbeManifestPath: null,
      conclusionStateManifestPath: null,
      readonlyEvidencePaths: evidenceSources,
    },
  });
}

export async function executeBackofficeOperationCapabilityV1(
  reportsDir: string,
  options?: {
    runVisibility?: "top_level" | "internal_support";
    parentBrainRunId?: string | null;
    supportReason?: string | null;
  },
): Promise<{
  report: BackofficeOperationCapabilityReport;
  reportJsonPath: string;
  reportMarkdownPath: string;
  manifestPath: string;
}> {
  const conclusionManifestPath = await findLatestReportFile(
    reportsDir,
    /^alibaba-write-sample-conclusion-state-manifest-\d+\.json$/i,
  );
  const conclusionManifest = await readJsonIfExists<AlibabaWriteConclusionStateRunManifest>(conclusionManifestPath);
  const conclusionReport = await readJsonIfExists<AlibabaWriteSampleConclusionStateReport>(
    conclusionManifest?.reportJsonPath ?? null,
  );
  if (!conclusionManifestPath || !conclusionManifest || !conclusionReport) {
    throw new Error("Conclusion-state evidence is required before building a platform operation capability object.");
  }

  const topologyManifestPath = await findLatestReportFile(
    reportsDir,
    /^alibaba-write-sample-topology-manifest-\d+\.json$/i,
  );
  const topologyManifest = await readJsonIfExists<AlibabaWriteTopologyRunManifest>(topologyManifestPath);
  const topologyReport = await readJsonIfExists<AlibabaWriteSampleTopologyReport>(
    topologyManifest?.reportJsonPath ?? null,
  );
  const detailProbeManifestPath = await findLatestReportFile(
    reportsDir,
    /^alibaba-write-sample-detail-probe-manifest-\d+\.json$/i,
  );
  const detailProbeManifest = await readJsonIfExists<AlibabaWriteDetailProbeRunManifest>(detailProbeManifestPath);
  const detailProbeReport = await readJsonIfExists<AlibabaWriteSampleDetailProbeReport>(
    detailProbeManifest?.reportJsonPath ?? null,
  );

  const writeInstance = buildWriteCapabilityInstance({
    conclusionManifestPath,
    conclusionManifest,
    conclusionReport,
    topologyManifestPath,
    topologyManifest,
    topologyReport,
    detailProbeManifestPath,
    detailProbeManifest,
    detailProbeReport,
  });
  const readonlyInstance = await buildReadonlyMonitorInstance(reportsDir);
  const listStateRegistrations = buildAlibabaListStateMonitorRegistrations();
  const listStateInstances = await Promise.all(
    listStateRegistrations.map((registration) => buildRegisteredListStateMonitorInstance(reportsDir, registration)),
  );
  const instances = [writeInstance, readonlyInstance, ...listStateInstances];
  const capabilitySummaries = instances.map((item) => buildCapabilitySummarySnapshot(item));
  const reportSummary = buildCapabilityReportSummary(capabilitySummaries);
  const capabilityRegistrations = buildCapabilityRegistrations();
  const adapterContracts = instances.map((item) => item.adapterContract);
  const platformAssemblyPath = buildPlatformAssemblyPath();

  const report: BackofficeOperationCapabilityReport = {
    generatedAt: new Date().toISOString(),
    runVisibility: options?.runVisibility ?? "top_level",
    parentBrainRunId: options?.parentBrainRunId ?? null,
    supportReason: options?.supportReason ?? null,
    capability: writeInstance.capability,
    capabilities: instances.map((item) => item.capability),
    instances,
    capabilitySummaries,
    adapterContracts,
    capabilityRegistrations,
    capabilityTypeProfiles: buildCapabilityTypeProfiles(),
    platformAssemblyPath,
    reusedMechanisms: [
      "Capability object schema",
      "Lifecycle stage tracking",
      "Baseline and drift comparison",
      "Monitoring-state management",
      "Guardrail evaluation",
      "Next-evaluation path selection",
      "Panel / report / run alignment",
      "Capability registration catalog",
      "Shared list_state_monitor onboarding path",
      "Adapter contract to platform summary assembly",
    ],
    onboardingEvidence: buildOnboardingEvidence(instances),
    adapterBoundary: buildPlatformBoundary(),
    evidenceSummary: instances.flatMap((item) => item.evidenceSummary),
  };

  const baseName = `backoffice-operation-capability-v1-${Date.now()}`;
  const { jsonPath, markdownPath } = await writeJsonAndMarkdown(
    reportsDir,
    baseName,
    report,
    renderCapabilityReport(report),
  );
  const manifestPath = path.join(reportsDir, `backoffice-operation-capability-v1-manifest-${Date.now()}.json`);
  const manifest: BackofficeOperationCapabilityRunManifest = {
    generatedAt: report.generatedAt,
    runKind: "operation_capability",
    runVisibility: report.runVisibility,
    parentBrainRunId: report.parentBrainRunId,
    supportReason: report.supportReason,
    capabilityId: writeInstance.capability.capabilityId,
    capabilityCount: capabilitySummaries.length,
    capabilityIds: capabilitySummaries.map((item) => item.capabilityId),
    capabilitySummaries,
    status: "completed",
    summary: reportSummary,
    reportJsonPath: jsonPath,
    reportMarkdownPath: markdownPath,
    evidencePaths: [
      jsonPath,
      markdownPath,
      ...capabilitySummaries.flatMap((item) => item.evidenceSources),
    ],
  };
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), "utf8");

  return { report, reportJsonPath: jsonPath, reportMarkdownPath: markdownPath, manifestPath };
}
