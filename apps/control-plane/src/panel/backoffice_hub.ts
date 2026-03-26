import { execFile } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import type { BrainConfig } from "@browser-brain/shared";

import type { AlibabaP1ModuleExecutionResult, AlibabaP1UpgradeRunManifest } from "../runs/alibaba_p1_upgrade";
import type {
  BackofficeOperationCapabilityReport,
  BackofficeOperationCapabilityRunManifest,
  OperationCapabilityAdapterContract,
  OperationCapabilityGuardrailState,
  OperationCapabilityNextEvaluationPath,
  OperationCapabilityStateEvidence,
  OperationCapabilitySummarySnapshot,
} from "../runs/backoffice_operation_capability";
import {
  buildAlibabaLowRiskWriteContractForPanel,
  type AlibabaWriteActionCandidateContract,
  type AlibabaWriteConclusionStateRunManifest,
  type AlibabaWriteDetailProbeRunManifest,
  type AlibabaWriteSampleConclusionStateReport,
  type AlibabaWriteSampleDryRunReport,
  type AlibabaWriteSampleDetailProbeReport,
  type AlibabaWriteSampleExecutionReport,
  type AlibabaWriteSampleRunManifest,
  type AlibabaWriteSampleTopologyReport,
  type AlibabaWriteTopologyRunManifest,
} from "../runs/alibaba_low_risk_write_sample";

export type BackofficeActionName =
  | "alibaba:real:audit"
  | "alibaba:inventory:v1"
  | "alibaba:p1:upgrade"
  | "backoffice:platform:v1"
  | "backoffice:operation-capability:v1"
  | "brain:readonly-invocation:delivery:v1"
  | "alibaba:write:sample:topology"
  | "alibaba:write:sample:detail-probe"
  | "alibaba:write:sample:conclusion-state"
  | "alibaba:write:sample:dry-run"
  | "alibaba:write:sample:execute";

export interface BackofficeLatestReportCard {
  key: "alibaba_latest" | "platform_latest" | "readonly_invocation_delivery_latest";
  title: string;
  path: string;
  updatedAt: string;
  content: string;
}

export interface BackofficeP1ModuleStatusSummary {
  moduleKey: string;
  moduleName: string;
  outcomeKind: string;
  recordCount: number;
  summary: string;
  verificationStatus: string;
  dataState: string;
  finalUrl: string | null;
  pageTitle: string | null;
}

export interface BackofficeP1UpgradeStatusSummary {
  generatedAt: string;
  summary: string;
  manifestPath: string;
  bossReportUpdated: boolean;
  platformReportUpdated: boolean;
  modules: BackofficeP1ModuleStatusSummary[];
}

export interface BackofficeStateGuideEntry {
  state: string;
  meaning: string;
}

export interface BackofficeRecentRunEntry {
  generatedAt: string;
  action: BackofficeActionName;
  status: "completed" | "failed" | "unknown";
  summary: string;
  manifestPath: string;
  artifactPaths: string[];
  bossReportUpdated: boolean;
  platformReportUpdated: boolean;
}

export interface BackofficeModuleChangeSummary {
  moduleKey: string;
  moduleName: string;
  previousOutcome: string | null;
  currentOutcome: string;
  previousRecordCount: number | null;
  currentRecordCount: number;
  changeType: "no_change" | "upgraded" | "regressed" | "first_observed";
}

export interface BackofficeChangesSincePreviousSummary {
  generatedAt: string;
  basedOnAction: "alibaba:p1:upgrade";
  currentManifestPath: string;
  previousManifestPath: string | null;
  overallChange: "no_change" | "upgraded" | "regressed" | "first_observed";
  summary: string;
  tradeManagement: BackofficeModuleChangeSummary | null;
  messageCenter: BackofficeModuleChangeSummary | null;
  bossReportUpdated: boolean;
  platformReportUpdated: boolean;
}

export interface BackofficeWriteSampleLatestDryRunSummary {
  generatedAt: string;
  status: string;
  manifestPath: string;
  reportJsonPath: string;
  reportMarkdownPath: string;
  summary: string;
  executionReady: boolean;
  precheckSatisfied: boolean;
  recordCount: number;
  candidateTargetCount: number;
  selectedTargetReason: string | null;
  blockingType: string | null;
  missingConditions: string[];
  visibleActionLabels: string[];
  matchedRowSelectors: string[];
  preActionStateSignal: string | null;
  expectedPostActionSignals: string[];
  blockerPath: string | null;
  targetObject: string | null;
  confirmationCode: string | null;
  evidencePaths: string[];
}

export interface BackofficeWriteSampleLatestExecutionSummary {
  generatedAt: string;
  status: string;
  manifestPath: string;
  reportJsonPath: string;
  reportMarkdownPath: string;
  summary: string;
  dryRunManifestPath: string | null;
  confirmationAccepted: boolean;
  targetObject: string | null;
  preActionStatus: string | null;
  expectedSignals: string[];
  postActionStatus: string | null;
  postActionMatchedExpectedSignal: boolean;
  requiresManualIntervention: boolean;
  evidencePaths: string[];
}

export interface BackofficeWriteSampleLatestTopologySummary {
  generatedAt: string;
  status: string;
  manifestPath: string;
  reportJsonPath: string;
  reportMarkdownPath: string;
  summary: string;
  blockerType: string;
  singleItemActionExists: boolean;
  discoveredSurface: string;
  conclusion: string;
  nextSuccessSurface: string;
  nextSuccessLocatorWork: string;
  evidencePaths: string[];
}

export interface BackofficeWriteSampleLatestDetailProbeSummary {
  generatedAt: string;
  status: string;
  manifestPath: string;
  reportJsonPath: string;
  reportMarkdownPath: string;
  summary: string;
  blockerType: string;
  sameItemNavigation: boolean;
  detailActionExists: boolean;
  detailActionKind: string;
  navigationMode: string;
  locatorStrategy: string | null;
  deepScanConclusion: string;
  hiddenStateSignals: string[];
  suspectedStatusSignals: string[];
  saveOnlyActions: string[];
  collapsedSectionCandidateCount: number;
  tabCandidateCount: number;
  hiddenMenuCandidateCount: number;
  nextSuccessSurface: string;
  nextSuccessLocatorWork: string;
  evidencePaths: string[];
}

export interface BackofficeWriteSampleLatestConclusionStateSummary {
  generatedAt: string;
  status: string;
  manifestPath: string;
  reportJsonPath: string;
  reportMarkdownPath: string;
  summary: string;
  monitoringState: string;
  comparisonOutcome: string;
  comparisonSummary: string;
  currentState: string;
  blockerType: string;
  baselineGeneratedAt: string;
  latestDiffLevel: string;
  latestDiffSummary: string;
  reopenThresholdMet: boolean;
  reasons: string[];
  forbiddenActions: string[];
  reopenConditions: string[];
  latestSuspiciousChanges: string[];
  reevaluationSurface: string;
  reevaluationLocatorWork: string;
  evidencePaths: string[];
}

export interface BackofficeOperationCapabilitySummary {
  generatedAt: string;
  status: string;
  manifestPath: string;
  reportJsonPath: string;
  reportMarkdownPath: string;
  summary: string;
  capabilityId: string;
  capabilityType: string;
  moduleName: string;
  pageSurface: string;
  adapterSource: string;
  currentState: string;
  monitoringState: string;
  comparisonOutcome: string;
  blockerType: string;
  baselineVersion: string;
  reopenThresholdMet: boolean;
  nextEvaluationPath: OperationCapabilityNextEvaluationPath;
  executionEligibility: string;
  stateEvidence: OperationCapabilityStateEvidence;
  guardrails: OperationCapabilityGuardrailState;
  evidenceSources: string[];
  evidenceSummary: string[];
  adapterContract: OperationCapabilityAdapterContract | null;
  nextStageAllowed: boolean;
  nextStageReason: string;
  platformPublic: string[];
  alibabaAdapter: string[];
  evidencePaths: string[];
}

export interface BackofficeCapabilityOverviewSummary {
  generatedAt: string;
  status: string;
  manifestPath: string;
  reportJsonPath: string;
  reportMarkdownPath: string;
  summary: string;
  capabilityCount: number;
  capabilityTypes: string[];
  platformAssemblyPath: string[];
  reusedMechanisms: string[];
  onboardingEvidence: string[];
  platformPublic: string[];
  alibabaAdapter: string[];
  capabilities: BackofficeOperationCapabilitySummary[];
  evidencePaths: string[];
}

export interface BackofficeWriteSampleSummary {
  latestCapability: BackofficeOperationCapabilitySummary | null;
  contract: AlibabaWriteActionCandidateContract;
  latestConclusionState: BackofficeWriteSampleLatestConclusionStateSummary | null;
  latestTopology: BackofficeWriteSampleLatestTopologySummary | null;
  latestDetailProbe: BackofficeWriteSampleLatestDetailProbeSummary | null;
  latestDryRun: BackofficeWriteSampleLatestDryRunSummary | null;
  latestExecution: BackofficeWriteSampleLatestExecutionSummary | null;
}

export interface BackofficePanelSummary {
  generatedAt: string;
  latestReports: BackofficeLatestReportCard[];
  p1UpgradeStatus: BackofficeP1UpgradeStatusSummary | null;
  capabilityOverview: BackofficeCapabilityOverviewSummary | null;
  productCenter: BackofficeCustomerProductCenterSummary | null;
  inquiryCenter: BackofficeCustomerInquiryCenterSummary | null;
  writeSample: BackofficeWriteSampleSummary;
  recentRuns: BackofficeRecentRunEntry[];
  changesSincePrevious: BackofficeChangesSincePreviousSummary | null;
  operationsBrain: BackofficeOperationsBrainSummary | null;
  stateGuide: BackofficeStateGuideEntry[];
}

export interface BackofficeCustomerProductCenterSummary {
  generatedAt: string;
  moduleName: string;
  available: boolean;
  currentState: string;
  executionEligibility: string;
  verificationStatus: string | null;
  dataState: string | null;
  recordCount: number | null;
  pageCount?: number | null;
  scannedPageCount?: number | null;
  listReadSummary: string;
  businessMeaning: string;
  readableFields: string[];
  statusBuckets: {
    all: number;
    onSale: number;
    offline: number;
    rejected: number;
    pending: number;
    draft: number;
    unknown: number;
  };
  filterOptions: {
    owners: string[];
    groups: string[];
    statuses: string[];
  };
  items: Array<{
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
    summary: string;
  }>;
  sourcePaths: string[];
}

export interface BackofficeCustomerInquiryCenterSummary {
  generatedAt: string;
  moduleName: string;
  available: boolean;
  currentState: string;
  executionEligibility: string;
  verificationStatus: string | null;
  dataState: string | null;
  recordCount: number | null;
  pageCount: number | null;
  scannedPageCount: number;
  pageSize: number | null;
  listReadSummary: string;
  businessMeaning: string;
  ollamaSummary: string | null;
  topInsights: string[];
  suggestedActions: string[];
  draftReplyCount: number;
  priorityBuckets: {
    urgent: string[];
    followUp: string[];
    lowSignal: string[];
    unknown: string[];
  };
  columnHeaders: string[];
  items: Array<{
    inquiryId: string | null;
    inquiryNumber: string | null;
    updatedAt: string | null;
    createdAt: string | null;
    assignment: string | null;
    title: string;
    titleTag: string | null;
    productImageUrl: string | null;
    buyer: string | null;
    buyerCountry: string | null;
    buyerCountryCode: string | null;
    status: string | null;
    time: string | null;
    owner: string | null;
    category: string | null;
    stageOrAmount: string | null;
    href: string | null;
    detailUrl: string | null;
    hasReplied: boolean;
    summary: string;
    replyDraft: {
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
    } | null;
    detail: {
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
    } | null;
  }>;
  sourcePaths: string[];
}

export interface BackofficeActionResult {
  action: BackofficeActionName;
  status: "completed" | "failed";
  exitCode: number;
  stdout: string;
  stderr: string;
  summary: BackofficePanelSummary;
}

interface AlibabaBackofficeAuditRunManifest {
  generatedAt: string;
  runId: string;
  status?: string;
  summary: string;
  reportPaths?: {
    jsonPath?: string;
    markdownPath?: string;
  };
}

interface AlibabaInventoryRunManifest {
  generatedAt: string;
  sourceRunId: string;
  sourceReportJsonPath?: string;
  sourceReportMarkdownPath?: string;
  sourceManifestPath?: string;
  inventoryJsonPath: string;
  inventoryMarkdownPath: string;
  summary?: string;
}

interface AlibabaBossLatestMeta {
  generatedAt?: string;
  inventoryReportPath?: string;
  p1UpgradeManifestPath?: string | null;
  reportPath?: string;
}

interface BackofficePlatformLatestMeta {
  generatedAt?: string;
  inventoryPath?: string;
  p1ManifestPath?: string | null;
  reportPath?: string;
  jsonPath?: string;
}

interface ReadonlyInvocationDeliveryLatestMeta {
  generatedAt?: string;
  versionName?: string;
  capabilityIds?: string[];
  reportPath?: string;
  jsonPath?: string;
  panelBaseUrl?: string;
}

interface BackofficePlatformRunManifest {
  generatedAt: string;
  action: BackofficeActionName;
  status?: string;
  inventoryPath?: string;
  p1ManifestPath?: string | null;
  reportPath?: string;
  jsonPath?: string;
  metaPath?: string;
}

interface AlibabaInventoryModuleMapEntry {
  moduleName: string;
  route: string;
  pageType: string;
  verificationStatus: string;
  dataState: string;
  suitableForReadonlyAudit: boolean;
  verified: boolean;
  priority: string;
  listAuditUpgradeState: string | null;
  recordCount: number | null;
  evidencePaths?: string[];
  notes?: string;
}

interface AlibabaInventoryReport {
  generatedAt: string;
  sourceRunId?: string;
  sourceReportPath?: string;
  moduleMap?: AlibabaInventoryModuleMapEntry[];
}

interface AlibabaMultipageReadonlyDeliverableItem {
  title: string;
  href?: string | null;
  summary: string;
}

interface AlibabaMultipageReadonlyPageSection {
  pageKind: string;
  heading?: string;
  summary?: string;
  visibleRowCount?: number;
  deliverableItems?: AlibabaMultipageReadonlyDeliverableItem[];
}

interface AlibabaMultipageReadonlyReport {
  generatedAt?: string;
  pageSections?: AlibabaMultipageReadonlyPageSection[];
}

interface AlibabaProductCenterFullReadonlyItem {
  itemId?: string | null;
  title: string;
  imageUrl?: string | null;
  modelGroup?: string | null;
  productType?: string | null;
  price?: string | null;
  owner?: string | null;
  updatedAt?: string | null;
  status?: string | null;
  monthlyExposure?: string | null;
  href?: string | null;
  summary: string;
}

interface AlibabaProductCenterFullReadonlyReport {
  generatedAt: string;
  totalProductCount: number;
  pageSize: number;
  pageCount: number;
  scannedPageCount: number;
  scannedItemCount: number;
  businessMeaning: string;
  listReadSummary: string;
  readableFields: string[];
  previewItems?: AlibabaProductCenterFullReadonlyItem[];
  items?: AlibabaProductCenterFullReadonlyItem[];
}

interface AlibabaInquiryReadonlyItem {
  inquiryId?: string | null;
  inquiryNumber?: string | null;
  updatedAt?: string | null;
  createdAt?: string | null;
  assignment?: string | null;
  title: string;
  titleTag?: string | null;
  productImageUrl?: string | null;
  buyer?: string | null;
  buyerCountry?: string | null;
  buyerCountryCode?: string | null;
  status?: string | null;
  time?: string | null;
  owner?: string | null;
  category?: string | null;
  stageOrAmount?: string | null;
  href?: string | null;
  detailUrl?: string | null;
  hasReplied?: boolean;
  summary: string;
  replyDraft?: {
    inquiryNumber?: string | null;
    buyer?: string | null;
    buyerCountry?: string | null;
    subject?: string | null;
    riskPoints?: string[];
    suggestedReply?: string | null;
    recommendedTone?: string | null;
    missingInformation?: string[];
    requiresHumanConfirmation?: boolean;
    confirmationChecklist?: string[];
  } | null;
  detail?: {
    subject?: string | null;
    buyerName?: string | null;
    buyerRegion?: string | null;
    buyerEmail?: string | null;
    buyerCompany?: string | null;
    buyerRegisteredAt?: string | null;
    customerOwner?: string | null;
    inquiryProductTitle?: string | null;
    inquiryProductUrl?: string | null;
    inquiryQuantity?: string | null;
    messagePreview?: string | null;
    bodyPreview?: string | null;
    historySummary?: string | null;
    historyNotice?: string | null;
    historyMessages?: Array<{
      direction?: "buyer" | "seller" | "system";
      sender?: string | null;
      sentAt?: string | null;
      readState?: string | null;
      content?: string | null;
    }>;
    summary?: string | null;
  } | null;
}

interface AlibabaInquiryCaptureWithOllamaReport {
  generatedAt: string;
  finalUrl: string;
  totalResultCount: number | null;
  pageCount?: number | null;
  scannedPageCount?: number;
  pageSize?: number | null;
  visibleRowCount: number;
  columnHeaders: string[];
  businessMeaning: string;
  listReadSummary: string;
  items?: AlibabaInquiryReadonlyItem[];
  previewItems?: AlibabaInquiryReadonlyItem[];
  screenshotPath?: string | null;
  snapshotPath?: string | null;
  replyDrafts?: Array<{
    inquiryNumber?: string | null;
    buyer?: string | null;
    buyerCountry?: string | null;
    subject?: string | null;
    riskPoints?: string[];
    suggestedReply?: string;
    recommendedTone?: string | null;
    missingInformation?: string[];
    requiresHumanConfirmation?: boolean;
    confirmationChecklist?: string[];
  }>;
  ollama?: {
    model?: string;
    summary?: string;
    businessMeaning?: string;
    topInsights?: string[];
    suggestedActions?: string[];
    priorityBuckets?: {
      urgent?: string[];
      followUp?: string[];
      lowSignal?: string[];
      unknown?: string[];
    };
  } | null;
}

function normalizeProductCenterStatusBucket(status: string | null | undefined):
  | "onSale"
  | "offline"
  | "rejected"
  | "pending"
  | "draft"
  | "unknown" {
  const text = (status ?? "").trim();
  if (!text) {
    return "unknown";
  }
  if (/(上架|on sale)/i.test(text)) {
    return "onSale";
  }
  if (/(下架|offline)/i.test(text)) {
    return "offline";
  }
  if (/(审核不通过|rejected)/i.test(text)) {
    return "rejected";
  }
  if (/(审核中|pending)/i.test(text)) {
    return "pending";
  }
  if (/(草稿|draft)/i.test(text)) {
    return "draft";
  }
  return "unknown";
}

function findMultipageReadonlyPageSection(
  value: unknown,
  pageKind: string,
): AlibabaMultipageReadonlyPageSection | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const match = findMultipageReadonlyPageSection(item, pageKind);
      if (match) {
        return match;
      }
    }
    return null;
  }

  const record = value as Record<string, unknown>;
  const pageSections = record.pageSections;
  if (Array.isArray(pageSections)) {
    const match = pageSections.find((item) => {
      if (!item || typeof item !== "object") {
        return false;
      }
      return (item as AlibabaMultipageReadonlyPageSection).pageKind === pageKind;
    });
    if (match && typeof match === "object") {
      return match as AlibabaMultipageReadonlyPageSection;
    }
  }

  for (const nestedValue of Object.values(record)) {
    const match = findMultipageReadonlyPageSection(nestedValue, pageKind);
    if (match) {
      return match;
    }
  }

  return null;
}

interface AlibabaWriteSampleDryRunPayload {
  contract?: AlibabaWriteActionCandidateContract;
  report?: AlibabaWriteSampleDryRunReport;
}

export interface BackofficeOperationsAssessment {
  verifiedModuleCount: number;
  emptyModuleCount: number;
  pendingUpgradeModuleCount: number;
  blockedModuleCount: number;
  overallMaturity: string;
  projectLevel: string;
  evidencePaths: string[];
}

export interface BackofficePriorityModuleEntry {
  moduleKey: string;
  moduleName: string;
  currentStatus: string;
  priorityLevel: "P0" | "P1" | "P2";
  rankingReason: string;
  recommendedNextAction: string;
  evidencePaths: string[];
}

export interface BackofficeNextBestAction {
  title: string;
  actionType: "继续巡检" | "等待数据" | "补模块证据" | "提升平台抽象" | "准备未来写操作样板";
  priority: "高" | "中" | "低";
  dependency: string;
  riskLevel: "低" | "中" | "高";
  expectedBenefit: string;
  commandOrPanelEntry: string;
  evidencePaths: string[];
}

export interface BackofficeUpgradeReadinessEntry {
  moduleKey: string;
  moduleName: string;
  stage: "仅可巡检" | "可持续验收" | "可作为平台样板" | "可准备写操作样板" | "暂不适合推进";
  reason: string;
  evidencePaths: string[];
}

export interface BackofficeAutomationCandidate {
  taskName: string;
  moduleName: string;
  whyCandidate: string;
  missingPrerequisites: string;
  riskPoints: string;
  evidencePaths: string[];
}

export interface BackofficeOperationsBrainSummary {
  generatedAt: string;
  globalAssessment: BackofficeOperationsAssessment;
  modulePriorityRanking: BackofficePriorityModuleEntry[];
  nextBestActions: BackofficeNextBestAction[];
  upgradeReadiness: BackofficeUpgradeReadinessEntry[];
  futureAutomationCandidates: BackofficeAutomationCandidate[];
}

const BACKOFFICE_ACTIONS: Record<BackofficeActionName, string[]> = {
  "alibaba:real:audit": ["npm.cmd", "run", "alibaba:real:audit"],
  "alibaba:inventory:v1": ["npm.cmd", "run", "alibaba:inventory:v1"],
  "alibaba:p1:upgrade": ["npm.cmd", "run", "alibaba:p1:upgrade"],
  "backoffice:platform:v1": ["npm.cmd", "run", "backoffice:platform:v1"],
  "backoffice:operation-capability:v1": ["npm.cmd", "run", "backoffice:operation-capability:v1"],
  "brain:readonly-invocation:delivery:v1": ["npm.cmd", "run", "brain:readonly-invocation:freeze:v1"],
  "alibaba:write:sample:topology": ["npm.cmd", "run", "alibaba:write:sample:topology"],
  "alibaba:write:sample:detail-probe": ["npm.cmd", "run", "alibaba:write:sample:detail-probe"],
  "alibaba:write:sample:conclusion-state": ["npm.cmd", "run", "alibaba:write:sample:conclusion-state"],
  "alibaba:write:sample:dry-run": ["npm.cmd", "run", "alibaba:write:sample:dry-run"],
  "alibaba:write:sample:execute": ["npm.cmd", "run", "alibaba:write:sample:execute"],
};

function readJsonFile<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, "utf8").replace(/^\uFEFF/, "")) as T;
}

function tryReadJsonFile<T>(filePath: string | null): T | null {
  if (!filePath || !existsSync(filePath)) {
    return null;
  }

  try {
    return readJsonFile<T>(filePath);
  } catch {
    return null;
  }
}

function readTextFile(filePath: string): string {
  return readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
}

function safeStatIso(filePath: string): string {
  return statSync(filePath).mtime.toISOString();
}

function findLatestFile(reportsDir: string, pattern: RegExp): string | null {
  const matches = findMatchingFiles(reportsDir, pattern, 1);
  return matches[0] ?? null;
}

function findMatchingFiles(reportsDir: string, pattern: RegExp, limit?: number): string[] {
  if (!existsSync(reportsDir)) {
    return [];
  }

  const candidates = readdirSync(reportsDir)
    .filter((entry) => pattern.test(entry))
    .map((entry) => path.join(reportsDir, entry))
    .map((filePath) => ({ filePath, mtimeMs: statSync(filePath).mtimeMs }))
    .sort((left, right) => right.mtimeMs - left.mtimeMs)
    .map((item) => item.filePath);

  return typeof limit === "number" ? candidates.slice(0, limit) : candidates;
}

function isInternalSupportCapabilityManifest(
  manifest: Pick<BackofficeOperationCapabilityRunManifest, "runVisibility"> | null | undefined,
): boolean {
  return manifest?.runVisibility === "internal_support";
}

function findCapabilityManifestBundle(
  reportsDir: string,
  mode: "top_level_only" | "prefer_top_level" | "all" = "prefer_top_level",
): {
  manifestPath: string | null;
  manifest: BackofficeOperationCapabilityRunManifest | null;
} {
  const manifestPaths = findMatchingFiles(reportsDir, /^backoffice-operation-capability-v1-manifest-\d+\.json$/i);
  const bundles = manifestPaths
    .map((manifestPath) => ({
      manifestPath,
      manifest: tryReadJsonFile<BackofficeOperationCapabilityRunManifest>(manifestPath),
    }))
    .filter(
      (
        item,
      ): item is {
        manifestPath: string;
        manifest: BackofficeOperationCapabilityRunManifest;
      } => Boolean(item.manifest),
    );

  const topLevelBundles = bundles.filter((item) => !isInternalSupportCapabilityManifest(item.manifest));

  if (mode === "top_level_only") {
    return topLevelBundles[0] ?? { manifestPath: null, manifest: null };
  }

  if (mode === "prefer_top_level") {
    const topLevel = topLevelBundles[0];
    if (topLevel) {
      return topLevel;
    }
  }

  return bundles[0] ?? { manifestPath: null, manifest: null };
}

function buildLatestReports(reportsDir: string): BackofficeLatestReportCard[] {
  const fixedReports: Array<{ key: BackofficeLatestReportCard["key"]; title: string; fileName: string }> = [
    {
      key: "alibaba_latest",
      title: "Alibaba Backoffice Latest Report",
      fileName: "alibaba-backoffice-report-v1-latest.md",
    },
    {
      key: "platform_latest",
      title: "Backoffice Platform Capabilities V1",
      fileName: "backoffice-platform-capabilities-v1-latest.md",
    },
    {
      key: "readonly_invocation_delivery_latest",
      title: "Readonly Invocation Delivery Baseline V1",
      fileName: "brain-readonly-invocation-delivery-v1-latest.md",
    },
  ];

  return fixedReports
    .map((item) => {
      const reportPath = path.join(reportsDir, item.fileName);
      if (!existsSync(reportPath)) {
        return null;
      }

      return {
        key: item.key,
        title: item.title,
        path: reportPath,
        updatedAt: safeStatIso(reportPath),
        content: readTextFile(reportPath),
      } satisfies BackofficeLatestReportCard;
    })
    .filter((item): item is BackofficeLatestReportCard => Boolean(item));
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? "").trim();
}

function getKnownModule(route: string, moduleName: string) {
  const normalizedRoute = normalizeText(route);
  const normalizedName = normalizeText(moduleName);

  if (normalizedRoute.includes("/index.htm?spm=a2700.product_home_fy25.home_header")) {
    return { key: "seller_home_dashboard", name: "后台首页" } as const;
  }
  if (normalizedRoute.includes("/prod/product_manage")) {
    return { key: "backend_product_list", name: "商品管理" } as const;
  }
  if (normalizedRoute.includes("data.alibaba.com")) {
    return { key: "seller_data_dashboard", name: "数据参谋" } as const;
  }
  if (normalizedRoute.includes("/ta/list/scene/mainList.htm")) {
    return { key: "trade_management", name: "交易管理" } as const;
  }
  if (normalizedRoute.includes("message.alibaba.com/message/default.htm")) {
    return { key: "message_center", name: "商机沟通" } as const;
  }
  if (normalizedName.includes("交易")) {
    return { key: "trade_management", name: "交易管理" } as const;
  }
  if (normalizedName.includes("商机")) {
    return { key: "message_center", name: "商机沟通" } as const;
  }
  if (normalizedName.includes("数据")) {
    return { key: "seller_data_dashboard", name: "数据参谋" } as const;
  }
  if (normalizedName.includes("商品")) {
    return { key: "backend_product_list", name: "商品管理" } as const;
  }
  if (normalizedName.includes("首页")) {
    return { key: "seller_home_dashboard", name: "后台首页" } as const;
  }

  return null;
}

function readLatestInventoryReport(reportsDir: string): { path: string; data: AlibabaInventoryReport } | null {
  const manifestPath = findLatestFile(reportsDir, /^alibaba-backoffice-inventory-v1-manifest-\d+\.json$/i);
  const manifest = tryReadJsonFile<AlibabaInventoryRunManifest>(manifestPath);
  if (manifest?.inventoryJsonPath && existsSync(manifest.inventoryJsonPath)) {
    const inventory = tryReadJsonFile<AlibabaInventoryReport>(manifest.inventoryJsonPath);
    if (inventory) {
      return {
        path: manifest.inventoryJsonPath,
        data: inventory,
      };
    }
  }

  const latestJsonPath = findLatestFile(reportsDir, /^alibaba-backoffice-inventory-v1-\d+\.json$/i);
  const latestInventory = tryReadJsonFile<AlibabaInventoryReport>(latestJsonPath);
  if (!latestJsonPath || !latestInventory) {
    return null;
  }

  return {
    path: latestJsonPath,
    data: latestInventory,
  };
}

function readLatestMultipageReadonlyReport(
  reportsDir: string,
): { path: string; data: AlibabaMultipageReadonlyReport } | null {
  const latestJsonPath = findLatestFile(reportsDir, /^alibaba-backoffice-multipage-readonly-\d+\.json$/i);
  const latestReport = tryReadJsonFile<AlibabaMultipageReadonlyReport>(latestJsonPath);
  if (!latestJsonPath || !latestReport) {
    return null;
  }

  return {
    path: latestJsonPath,
    data: latestReport,
  };
}

function readLatestProductCenterFullReadonlyReport(
  reportsDir: string,
): { path: string; data: AlibabaProductCenterFullReadonlyReport } | null {
  const candidates = readdirSync(reportsDir)
    .filter((name) => /^alibaba-product-center-full-readonly-(latest|\d+)\.json$/i.test(name))
    .map((name) => path.join(reportsDir, name))
    .map((filePath) => {
      const data = tryReadJsonFile<AlibabaProductCenterFullReadonlyReport>(filePath);
      if (!data) {
        return null;
      }
      return {
        path: filePath,
        data,
        score:
          (data.scannedItemCount ?? 0) * 1000 +
          (data.scannedPageCount ?? 0) * 10 +
          (data.totalProductCount ?? 0),
      };
    })
    .filter((item): item is { path: string; data: AlibabaProductCenterFullReadonlyReport; score: number } => Boolean(item))
    .sort((left, right) => right.score - left.score || right.data.generatedAt.localeCompare(left.data.generatedAt));
  const best = candidates[0];
  if (!best) {
    return null;
  }
  return { path: best.path, data: best.data };
}

function readLatestInquiryCaptureWithOllamaReport(
  reportsDir: string,
): { path: string; data: AlibabaInquiryCaptureWithOllamaReport } | null {
  const candidates = readdirSync(reportsDir)
    .filter((name) => /^alibaba-inquiry-capture-with-ollama-(latest|\d+)\.json$/i.test(name))
    .map((name) => path.join(reportsDir, name))
    .map((filePath) => {
      const data = tryReadJsonFile<AlibabaInquiryCaptureWithOllamaReport>(filePath);
      if (!data) {
        return null;
      }
      return {
        path: filePath,
        data,
        score: (data.visibleRowCount ?? 0) * 1000 + (data.totalResultCount ?? 0),
      };
    })
    .filter((item): item is { path: string; data: AlibabaInquiryCaptureWithOllamaReport; score: number } => Boolean(item))
    .sort((left, right) => right.score - left.score || right.data.generatedAt.localeCompare(left.data.generatedAt));
  const best = candidates[0];
  if (!best) {
    return null;
  }
  return { path: best.path, data: best.data };
}

function buildStateGuide(): BackofficeStateGuideEntry[] {
  return [
    {
      state: "技术失败",
      meaning: "页面没有正常到达，或者遇到登录、权限、未知阻塞，当前不能进入业务判断。",
    },
    {
      state: "页面可达但无业务数据",
      meaning: "页面结构正常，但当前没有真实订单、商机或其他业务记录，不应误判为失败。",
    },
    {
      state: "页面可达且数据较少",
      meaning: "已经出现少量真实记录，可以做初步观察，但还没达到完整代表页审计门槛。",
    },
    {
      state: "页面可达且满足 completed_audit_ready",
      meaning: "真实记录已达到完整审计门槛，可直接进入现有 completed 审计路径。",
    },
  ];
}

function buildP1ModuleSummary(result: AlibabaP1ModuleExecutionResult): BackofficeP1ModuleStatusSummary {
  return {
    moduleKey: result.moduleKey,
    moduleName: result.moduleName,
    outcomeKind: result.outcomeKind,
    recordCount: result.recordCount,
    summary: result.summary,
    verificationStatus: result.verificationStatus,
    dataState: result.dataState,
    finalUrl: result.finalUrl,
    pageTitle: result.pageTitle,
  };
}

function getLatestMetaPaths(reportsDir: string) {
  return {
    bossMetaPath: path.join(reportsDir, "alibaba-backoffice-report-v1-latest.meta.json"),
    platformMetaPath: path.join(reportsDir, "backoffice-platform-capabilities-v1-latest.meta.json"),
    readonlyInvocationDeliveryMetaPath: path.join(reportsDir, "brain-readonly-invocation-delivery-v1-latest.meta.json"),
  };
}

function buildP1UpgradeStatusSummary(reportsDir: string): BackofficeP1UpgradeStatusSummary | null {
  const manifestPath = findLatestFile(reportsDir, /^alibaba-p1-upgrade-run-\d+\.json$/i);
  if (!manifestPath) {
    return null;
  }

  const manifest = tryReadJsonFile<AlibabaP1UpgradeRunManifest>(manifestPath);
  if (!manifest) {
    return null;
  }

  const { bossMetaPath, platformMetaPath } = getLatestMetaPaths(reportsDir);
  const bossReportMeta = tryReadJsonFile<AlibabaBossLatestMeta>(bossMetaPath);
  const platformMeta = tryReadJsonFile<BackofficePlatformLatestMeta>(platformMetaPath);

  return {
    generatedAt: manifest.generatedAt,
    summary: manifest.summary,
    manifestPath,
    bossReportUpdated: bossReportMeta?.p1UpgradeManifestPath === manifestPath,
    platformReportUpdated: platformMeta?.p1ManifestPath === manifestPath,
    modules: manifest.results.map(buildP1ModuleSummary),
  };
}

function buildCapabilitySummaryList(
  manifestPath: string | null,
  manifest: BackofficeOperationCapabilityRunManifest | null,
  report: BackofficeOperationCapabilityReport | null,
): BackofficeOperationCapabilitySummary[] {
  if (!manifestPath || !manifest || !report) {
    return [];
  }

  const capabilitySummaries = Array.isArray(manifest.capabilitySummaries) && manifest.capabilitySummaries.length > 0
    ? manifest.capabilitySummaries
    : Array.isArray(report.capabilitySummaries) && report.capabilitySummaries.length > 0
      ? report.capabilitySummaries
      : null;

  if (!capabilitySummaries) {
    return buildLegacyCapabilitySummaryList(manifestPath, manifest, report);
  }

  return capabilitySummaries.map((capability): BackofficeOperationCapabilitySummary => {
    return {
      generatedAt: manifest.generatedAt,
      status: manifest.status,
      manifestPath,
      reportJsonPath: manifest.reportJsonPath,
      reportMarkdownPath: manifest.reportMarkdownPath,
      summary: manifest.summary,
      capabilityId: capability.capabilityId,
      capabilityType: capability.capabilityType,
      moduleName: capability.moduleName,
      pageSurface: capability.pageSurface,
      adapterSource: capability.adapterSource,
      currentState: capability.currentState,
      monitoringState: capability.monitoringState,
      comparisonOutcome: capability.comparisonOutcome,
      blockerType: capability.blockerType,
      baselineVersion: capability.baselineVersion,
      reopenThresholdMet: Boolean(capability.reopenThresholdMet),
      nextEvaluationPath: capability.nextEvaluationPath,
      executionEligibility: capability.executionEligibility,
      stateEvidence: capability.stateEvidence,
      guardrails: capability.guardrails,
      evidenceSources: Array.isArray(capability.evidenceSources) ? capability.evidenceSources : [],
      evidenceSummary: Array.isArray(capability.evidenceSummary) ? capability.evidenceSummary : [],
      adapterContract: capability.adapterContract ?? null,
      nextStageAllowed: Boolean(capability.nextStageAllowed),
      nextStageReason: capability.nextStageReason,
      platformPublic: Array.isArray(report.adapterBoundary?.platformPublic)
        ? report.adapterBoundary.platformPublic
        : [],
      alibabaAdapter: Array.isArray(report.adapterBoundary?.alibabaAdapter)
        ? report.adapterBoundary.alibabaAdapter
        : [],
      evidencePaths: buildArtifactPathList([
        manifestPath,
        manifest.reportJsonPath,
        manifest.reportMarkdownPath,
        ...(manifest.evidencePaths ?? []),
        ...(capability.evidenceSources ?? []),
      ]),
    };
  });
}

function buildLegacyCapabilitySummaryList(
  manifestPath: string,
  manifest: BackofficeOperationCapabilityRunManifest,
  report: BackofficeOperationCapabilityReport,
): BackofficeOperationCapabilitySummary[] {
  const capabilities = Array.isArray(report.capabilities) && report.capabilities.length > 0
    ? report.capabilities
    : report.capability
      ? [report.capability]
      : [];
  const instances = Array.isArray(report.instances) ? report.instances : [];

  return capabilities.map((capability): BackofficeOperationCapabilitySummary => {
    const matchedInstance = instances.find((item) => item.capability.capabilityId === capability.capabilityId);
    const nextEvaluationPath = matchedInstance?.nextEvaluationPath ?? {
      pathId: "legacy_capability_path",
      recommendedSurface: capability.pageSurface,
      locatorWork: capability.nextEvaluationPath,
      preconditionToVerify: "Legacy capability summary path does not expose a structured precondition.",
      whyThisIsMinimal: "Legacy capability summary path was reconstructed from the existing capability contract.",
    };
    const stateEvidence = matchedInstance?.stateEvidence ?? {
      surfaceState: null,
      reachabilityState: null,
      verificationStatus: null,
      dataState: null,
      recordCount: null,
    };
    const guardrails = matchedInstance?.guardrails ?? {
      readonlyOnly: capability.readonlyOnly,
      dryRunAllowed: false,
      executionReadyEvaluationAllowed: capability.executionEligibility === "execution_ready_check_allowed",
      realExecutionForbidden: true,
      conclusionWaiting: capability.monitoringState === "conclusion_waiting",
      controlledReopenAllowed: true,
    };
    const evidenceSources = Array.isArray(capability.evidenceSources) ? capability.evidenceSources : [];
    const evidenceSummary = Array.isArray(matchedInstance?.evidenceSummary)
      ? matchedInstance.evidenceSummary
      : Array.isArray(report.evidenceSummary)
        ? report.evidenceSummary
        : [];

    return {
      generatedAt: manifest.generatedAt,
      status: manifest.status,
      manifestPath,
      reportJsonPath: manifest.reportJsonPath,
      reportMarkdownPath: manifest.reportMarkdownPath,
      summary: manifest.summary,
      capabilityId: capability.capabilityId,
      capabilityType: capability.capabilityType,
      moduleName: capability.moduleName,
      pageSurface: capability.pageSurface,
      adapterSource: matchedInstance?.adapterContract?.adapterSource ?? "legacy_capability_path",
      currentState: capability.currentState,
      monitoringState: capability.monitoringState,
      comparisonOutcome: capability.comparisonOutcome,
      blockerType: capability.blockerType,
      baselineVersion: capability.baselineVersion,
      reopenThresholdMet: Boolean(matchedInstance?.driftEngine.reopenThresholdMet),
      nextEvaluationPath,
      executionEligibility: capability.executionEligibility,
      stateEvidence,
      guardrails,
      evidenceSources,
      evidenceSummary,
      adapterContract: matchedInstance?.adapterContract ?? null,
      nextStageAllowed: capability.executionEligibility === "execution_ready_check_allowed",
      nextStageReason:
        capability.executionEligibility === "readonly_only"
          ? "Readonly-only capability stays in monitoring."
          : capability.executionEligibility === "execution_ready_check_allowed"
            ? "Legacy capability data allows a next-stage readiness evaluation."
            : "Capability remains blocked by its current conclusion or guardrails.",
      platformPublic: Array.isArray(report.adapterBoundary?.platformPublic)
        ? report.adapterBoundary.platformPublic
        : [],
      alibabaAdapter: Array.isArray(report.adapterBoundary?.alibabaAdapter)
        ? report.adapterBoundary.alibabaAdapter
        : [],
      evidencePaths: buildArtifactPathList([
        manifestPath,
        manifest.reportJsonPath,
        manifest.reportMarkdownPath,
        ...(manifest.evidencePaths ?? []),
        ...evidenceSources,
      ]),
    };
  });
}

function buildCapabilityOverviewSummary(reportsDir: string): BackofficeCapabilityOverviewSummary | null {
  const { manifestPath: latestCapabilityManifestPath, manifest: latestCapabilityManifest } = findCapabilityManifestBundle(
    reportsDir,
    "top_level_only",
  );
  const latestCapabilityReport = tryReadJsonFile<BackofficeOperationCapabilityReport>(latestCapabilityManifest?.reportJsonPath ?? null);
  const capabilities = buildCapabilitySummaryList(
    latestCapabilityManifestPath,
    latestCapabilityManifest,
    latestCapabilityReport,
  );

  if (!latestCapabilityManifestPath || !latestCapabilityManifest || !latestCapabilityReport || capabilities.length === 0) {
    return null;
  }

  const capabilityTypes = Array.from(new Set(capabilities.map((item) => item.capabilityType)));

  return {
    generatedAt: latestCapabilityManifest.generatedAt,
    status: latestCapabilityManifest.status,
    manifestPath: latestCapabilityManifestPath,
    reportJsonPath: latestCapabilityManifest.reportJsonPath,
    reportMarkdownPath: latestCapabilityManifest.reportMarkdownPath,
    summary: latestCapabilityManifest.summary,
    capabilityCount: capabilities.length,
    capabilityTypes,
    platformAssemblyPath: Array.isArray(latestCapabilityReport.platformAssemblyPath)
      ? latestCapabilityReport.platformAssemblyPath
      : [],
    reusedMechanisms: Array.isArray(latestCapabilityReport.reusedMechanisms)
      ? latestCapabilityReport.reusedMechanisms
      : [],
    onboardingEvidence: Array.isArray(latestCapabilityReport.onboardingEvidence)
      ? latestCapabilityReport.onboardingEvidence
      : [],
    platformPublic: Array.isArray(latestCapabilityReport.adapterBoundary?.platformPublic)
      ? latestCapabilityReport.adapterBoundary.platformPublic
      : [],
    alibabaAdapter: Array.isArray(latestCapabilityReport.adapterBoundary?.alibabaAdapter)
      ? latestCapabilityReport.adapterBoundary.alibabaAdapter
      : [],
    capabilities,
    evidencePaths: buildArtifactPathList([
      latestCapabilityManifestPath,
      latestCapabilityManifest.reportJsonPath,
      latestCapabilityManifest.reportMarkdownPath,
      ...(latestCapabilityManifest.evidencePaths ?? []),
    ]),
  };
}

function buildWriteSampleSummary(reportsDir: string): BackofficeWriteSampleSummary {
  const baseContract = buildAlibabaLowRiskWriteContractForPanel();

  const { manifestPath: latestCapabilityManifestPath, manifest: latestCapabilityManifest } = findCapabilityManifestBundle(
    reportsDir,
    "top_level_only",
  );
  const latestCapabilityReport = tryReadJsonFile<BackofficeOperationCapabilityReport>(latestCapabilityManifest?.reportJsonPath ?? null);
  const capabilityInstances = buildCapabilitySummaryList(
    latestCapabilityManifestPath,
    latestCapabilityManifest,
    latestCapabilityReport,
  );
  const latestCapability =
    capabilityInstances.find((item) => item.capabilityId === "alibaba.product_management.single_product_status_toggle") ??
    capabilityInstances[0] ??
    null;

  const latestConclusionManifestPath = findLatestFile(reportsDir, /^alibaba-write-sample-conclusion-state-manifest-\d+\.json$/i);
  const latestConclusionManifest = tryReadJsonFile<AlibabaWriteConclusionStateRunManifest>(latestConclusionManifestPath);
  const latestConclusionReport = tryReadJsonFile<AlibabaWriteSampleConclusionStateReport>(latestConclusionManifest?.reportJsonPath ?? null);
  const latestConclusionState: BackofficeWriteSampleLatestConclusionStateSummary | null =
    latestConclusionManifest && latestConclusionReport && latestConclusionManifestPath
      ? {
          generatedAt: latestConclusionManifest.generatedAt,
          status: latestConclusionManifest.status,
          manifestPath: latestConclusionManifestPath,
          reportJsonPath: latestConclusionManifest.reportJsonPath,
          reportMarkdownPath: latestConclusionManifest.reportMarkdownPath,
          summary: latestConclusionManifest.summary,
          monitoringState: latestConclusionReport.monitoringState,
          comparisonOutcome: latestConclusionReport.comparisonOutcome,
          comparisonSummary: latestConclusionReport.comparisonSummary,
          currentState: latestConclusionReport.conclusionStateContract.currentState,
          blockerType: latestConclusionReport.conclusionStateContract.blockerType,
          baselineGeneratedAt: latestConclusionReport.baselineSnapshot.generatedAt,
          latestDiffLevel: latestConclusionReport.latestDiff.changeLevel,
          latestDiffSummary: latestConclusionReport.latestDiff.summary,
          reopenThresholdMet: latestConclusionReport.latestDiff.reopenThresholdMet,
          reasons: Array.isArray(latestConclusionReport.latestDiff.reasons) ? latestConclusionReport.latestDiff.reasons : [],
          forbiddenActions: Array.isArray(latestConclusionReport.conclusionStateContract.forbiddenActions)
            ? latestConclusionReport.conclusionStateContract.forbiddenActions
            : [],
          reopenConditions: Array.isArray(latestConclusionReport.conclusionStateContract.reopenConditions)
            ? latestConclusionReport.conclusionStateContract.reopenConditions
            : [],
          latestSuspiciousChanges: [
            ...(Array.isArray(latestConclusionReport.latestDiff.addedStatusSignals) ? latestConclusionReport.latestDiff.addedStatusSignals : []),
            ...(Array.isArray(latestConclusionReport.latestDiff.addedHiddenMenus) ? latestConclusionReport.latestDiff.addedHiddenMenus : []),
            ...(Array.isArray(latestConclusionReport.latestDiff.addedTabs) ? latestConclusionReport.latestDiff.addedTabs : []),
          ],
          reevaluationSurface: latestConclusionReport.reevaluationPath.recommendedSurface,
          reevaluationLocatorWork: latestConclusionReport.reevaluationPath.locatorWork,
          evidencePaths: buildArtifactPathList([
            latestConclusionManifestPath,
            latestConclusionManifest.reportJsonPath,
            latestConclusionManifest.reportMarkdownPath,
            ...(latestConclusionManifest.evidencePaths ?? []),
          ]),
        }
      : null;

  const latestTopologyManifestPath = findLatestFile(reportsDir, /^alibaba-write-sample-topology-manifest-\d+\.json$/i);
  const latestTopologyManifest = tryReadJsonFile<AlibabaWriteTopologyRunManifest>(latestTopologyManifestPath);
  const latestTopologyReport = tryReadJsonFile<AlibabaWriteSampleTopologyReport>(latestTopologyManifest?.reportJsonPath ?? null);
  const latestTopology: BackofficeWriteSampleLatestTopologySummary | null =
    latestTopologyManifest && latestTopologyReport && latestTopologyManifestPath
      ? {
          generatedAt: latestTopologyManifest.generatedAt,
          status: latestTopologyManifest.status,
          manifestPath: latestTopologyManifestPath,
          reportJsonPath: latestTopologyManifest.reportJsonPath,
          reportMarkdownPath: latestTopologyManifest.reportMarkdownPath,
          summary: latestTopologyManifest.summary,
          blockerType: latestTopologyReport.blockerType,
          singleItemActionExists: latestTopologyReport.singleItemActionExistence.exists,
          discoveredSurface: latestTopologyReport.singleItemActionExistence.discoveredSurface,
          conclusion: latestTopologyReport.singleItemActionExistence.conclusion,
          nextSuccessSurface: latestTopologyReport.nextSuccessPath.recommendedSurface,
          nextSuccessLocatorWork: latestTopologyReport.nextSuccessPath.locatorWork,
          evidencePaths: buildArtifactPathList([
            latestTopologyManifestPath,
            latestTopologyManifest.reportJsonPath,
            latestTopologyManifest.reportMarkdownPath,
            ...(latestTopologyManifest.evidencePaths ?? []),
          ]),
        }
      : null;

  const latestDetailProbeManifestPath = findLatestFile(reportsDir, /^alibaba-write-sample-detail-probe-manifest-\d+\.json$/i);
  const latestDetailProbeManifest = tryReadJsonFile<AlibabaWriteDetailProbeRunManifest>(latestDetailProbeManifestPath);
  const latestDetailProbeReport = tryReadJsonFile<AlibabaWriteSampleDetailProbeReport>(latestDetailProbeManifest?.reportJsonPath ?? null);
  const latestDetailProbe: BackofficeWriteSampleLatestDetailProbeSummary | null =
    latestDetailProbeManifest && latestDetailProbeReport && latestDetailProbeManifestPath
      ? {
          generatedAt: latestDetailProbeManifest.generatedAt,
          status: latestDetailProbeManifest.status,
          manifestPath: latestDetailProbeManifestPath,
          reportJsonPath: latestDetailProbeManifest.reportJsonPath,
          reportMarkdownPath: latestDetailProbeManifest.reportMarkdownPath,
          summary: latestDetailProbeManifest.summary,
          blockerType: latestDetailProbeReport.blockerType,
          sameItemNavigation: latestDetailProbeReport.sameItemNavigation.sameItemNavigation,
          detailActionExists: latestDetailProbeReport.detailActionConclusion.exists,
          detailActionKind: latestDetailProbeReport.detailActionConclusion.kind,
          navigationMode: latestDetailProbeReport.detailSurface.navigationMode,
          locatorStrategy: latestDetailProbeReport.editEntryLocator?.locatorStrategy ?? null,
          deepScanConclusion: latestDetailProbeReport.deepSurfaceScan?.conclusion ?? "",
          hiddenStateSignals: Array.isArray(latestDetailProbeReport.deepSurfaceScan?.hiddenStateSignals)
            ? latestDetailProbeReport.deepSurfaceScan.hiddenStateSignals
            : [],
          suspectedStatusSignals: Array.isArray(latestDetailProbeReport.detailActionClassification?.suspectedStatusSignals)
            ? latestDetailProbeReport.detailActionClassification.suspectedStatusSignals
            : [],
          saveOnlyActions: Array.isArray(latestDetailProbeReport.detailActionClassification?.saveOnlyActions)
            ? latestDetailProbeReport.detailActionClassification.saveOnlyActions
            : [],
          collapsedSectionCandidateCount: Array.isArray(latestDetailProbeReport.deepSurfaceScan?.collapsedSectionCandidates)
            ? latestDetailProbeReport.deepSurfaceScan.collapsedSectionCandidates.length
            : 0,
          tabCandidateCount: Array.isArray(latestDetailProbeReport.deepSurfaceScan?.tabCandidates)
            ? latestDetailProbeReport.deepSurfaceScan.tabCandidates.length
            : 0,
          hiddenMenuCandidateCount: Array.isArray(latestDetailProbeReport.deepSurfaceScan?.hiddenMenuCandidates)
            ? latestDetailProbeReport.deepSurfaceScan.hiddenMenuCandidates.length
            : 0,
          nextSuccessSurface: latestDetailProbeReport.nextSuccessPath.recommendedSurface,
          nextSuccessLocatorWork: latestDetailProbeReport.nextSuccessPath.locatorWork,
          evidencePaths: buildArtifactPathList([
            latestDetailProbeManifestPath,
            latestDetailProbeManifest.reportJsonPath,
            latestDetailProbeManifest.reportMarkdownPath,
            ...(latestDetailProbeManifest.evidencePaths ?? []),
          ]),
        }
      : null;

  const latestDryRunManifestPath = findLatestFile(reportsDir, /^alibaba-write-sample-dry-run-manifest-\d+\.json$/i);
  const latestDryRunManifest = tryReadJsonFile<AlibabaWriteSampleRunManifest>(latestDryRunManifestPath);
  const latestDryRunPayload = tryReadJsonFile<AlibabaWriteSampleDryRunPayload>(latestDryRunManifest?.reportJsonPath ?? null);
  const latestDryRunReport = latestDryRunPayload?.report;
  const latestDryRun: BackofficeWriteSampleLatestDryRunSummary | null =
    latestDryRunManifest && latestDryRunReport && latestDryRunManifestPath
      ? {
          generatedAt: latestDryRunManifest.generatedAt,
          status: latestDryRunManifest.status,
          manifestPath: latestDryRunManifestPath,
          reportJsonPath: latestDryRunManifest.reportJsonPath,
          reportMarkdownPath: latestDryRunManifest.reportMarkdownPath,
          summary: latestDryRunManifest.summary,
          executionReady: Boolean(latestDryRunReport.executionReady),
          precheckSatisfied: latestDryRunReport.precheckSatisfied,
          recordCount: latestDryRunReport.recordCount,
          candidateTargetCount: latestDryRunReport.diagnostics?.candidateTargetCount ?? 0,
          selectedTargetReason: latestDryRunReport.diagnostics?.selectedTargetReason ?? null,
          blockingType: latestDryRunReport.diagnostics?.blockingType ?? null,
          missingConditions: Array.isArray(latestDryRunReport.missingConditions) ? latestDryRunReport.missingConditions : [],
          visibleActionLabels: Array.isArray(latestDryRunReport.diagnostics?.visibleActionLabels)
            ? latestDryRunReport.diagnostics.visibleActionLabels
            : [],
          matchedRowSelectors: Array.isArray(latestDryRunReport.diagnostics?.matchedRowSelectors)
            ? latestDryRunReport.diagnostics.matchedRowSelectors
            : [],
          preActionStateSignal: latestDryRunReport.preActionStateSignal ?? null,
          expectedPostActionSignals: Array.isArray(latestDryRunReport.expectedPostActionSignals)
            ? latestDryRunReport.expectedPostActionSignals
            : [],
          blockerPath: latestDryRunReport.blockerPath ?? latestDryRunManifest.blockerPath ?? null,
          targetObject: latestDryRunReport.targetObject
            ? `${latestDryRunReport.targetObject.rowTitle} / ${latestDryRunReport.targetObject.actionLabel}`
            : null,
          confirmationCode: latestDryRunReport.confirmationCode,
          evidencePaths: buildArtifactPathList([
            latestDryRunManifestPath,
            latestDryRunManifest.reportJsonPath,
            latestDryRunManifest.reportMarkdownPath,
            ...(latestDryRunManifest.evidencePaths ?? []),
          ]),
        }
      : null;

  const latestExecutionManifestPath = findLatestFile(reportsDir, /^alibaba-write-sample-execution-manifest-\d+\.json$/i);
  const latestExecutionManifest = tryReadJsonFile<AlibabaWriteSampleRunManifest>(latestExecutionManifestPath);
  const latestExecutionReport = tryReadJsonFile<AlibabaWriteSampleExecutionReport>(latestExecutionManifest?.reportJsonPath ?? null);
  const latestExecution: BackofficeWriteSampleLatestExecutionSummary | null =
    latestExecutionManifest && latestExecutionReport && latestExecutionManifestPath
      ? {
          generatedAt: latestExecutionManifest.generatedAt,
          status: latestExecutionManifest.status,
          manifestPath: latestExecutionManifestPath,
          reportJsonPath: latestExecutionManifest.reportJsonPath,
          reportMarkdownPath: latestExecutionManifest.reportMarkdownPath,
          summary: latestExecutionManifest.summary,
          dryRunManifestPath: latestExecutionManifest.dryRunManifestPath ?? null,
          confirmationAccepted: latestExecutionReport.confirmationAccepted,
          targetObject: latestExecutionReport.targetObject
            ? `${latestExecutionReport.targetObject.rowTitle} / ${latestExecutionReport.targetObject.actionLabel}`
            : null,
          preActionStatus: latestExecutionReport.stateComparison?.preActionStatus ?? null,
          expectedSignals: Array.isArray(latestExecutionReport.stateComparison?.expectedSignals)
            ? latestExecutionReport.stateComparison.expectedSignals
            : [],
          postActionStatus: latestExecutionReport.stateComparison?.postActionStatus ?? null,
          postActionMatchedExpectedSignal: Boolean(latestExecutionReport.postActionReadback?.matchedExpectedSignal),
          requiresManualIntervention: latestExecutionReport.postActionReadback.requiresManualIntervention,
          evidencePaths: buildArtifactPathList([
            latestExecutionManifestPath,
            latestExecutionManifest.reportJsonPath,
            latestExecutionManifest.reportMarkdownPath,
            ...(latestExecutionManifest.evidencePaths ?? []),
          ]),
        }
      : null;

  return {
    latestCapability,
    contract:
      latestConclusionReport?.conclusionStateContract.refreshedCandidateContract ??
      latestDetailProbeReport?.refreshedContract ??
      latestTopologyReport?.refreshedContract ??
      latestDryRunPayload?.contract ??
      baseContract,
    latestConclusionState,
    latestTopology,
    latestDetailProbe,
    latestDryRun,
    latestExecution,
  };
}

function buildArtifactPathList(paths: Array<string | null | undefined>): string[] {
  return paths.filter((item): item is string => Boolean(item));
}

function buildRecentRuns(reportsDir: string): BackofficeRecentRunEntry[] {
  const { bossMetaPath, platformMetaPath } = getLatestMetaPaths(reportsDir);
  const bossMeta = tryReadJsonFile<AlibabaBossLatestMeta>(bossMetaPath);
  const platformMeta = tryReadJsonFile<BackofficePlatformLatestMeta>(platformMetaPath);
  const recentRuns: BackofficeRecentRunEntry[] = [];

  for (const manifestPath of findMatchingFiles(reportsDir, /^alibaba-backoffice-audit-run-\d+\.json$/i, 6)) {
    const manifest = tryReadJsonFile<AlibabaBackofficeAuditRunManifest>(manifestPath);
    if (!manifest) continue;

    recentRuns.push({
      generatedAt: manifest.generatedAt || safeStatIso(manifestPath),
      action: "alibaba:real:audit",
      status: manifest.status === "completed" ? "completed" : manifest.status === "failed" ? "failed" : "completed",
      summary: manifest.summary || `Completed readonly audit run ${manifest.runId}.`,
      manifestPath,
      artifactPaths: buildArtifactPathList([manifest.reportPaths?.jsonPath, manifest.reportPaths?.markdownPath]),
      bossReportUpdated: false,
      platformReportUpdated: false,
    });
  }

  for (const manifestPath of findMatchingFiles(reportsDir, /^alibaba-backoffice-inventory-v1-manifest-\d+\.json$/i, 6)) {
    const manifest = tryReadJsonFile<AlibabaInventoryRunManifest>(manifestPath);
    if (!manifest) continue;

    recentRuns.push({
      generatedAt: manifest.generatedAt || safeStatIso(manifestPath),
      action: "alibaba:inventory:v1",
      status: "completed",
      summary: manifest.summary || `Inventory refreshed from source run ${manifest.sourceRunId}.`,
      manifestPath,
      artifactPaths: buildArtifactPathList([
        manifest.inventoryJsonPath,
        manifest.inventoryMarkdownPath,
        manifest.sourceReportJsonPath,
        manifest.sourceReportMarkdownPath,
        manifest.sourceManifestPath,
      ]),
      bossReportUpdated: bossMeta?.inventoryReportPath === manifest.inventoryJsonPath,
      platformReportUpdated: platformMeta?.inventoryPath === manifest.inventoryJsonPath,
    });
  }

  for (const manifestPath of findMatchingFiles(reportsDir, /^alibaba-p1-upgrade-run-\d+\.json$/i, 6)) {
    const manifest = tryReadJsonFile<AlibabaP1UpgradeRunManifest>(manifestPath);
    if (!manifest) continue;

    recentRuns.push({
      generatedAt: manifest.generatedAt || safeStatIso(manifestPath),
      action: "alibaba:p1:upgrade",
      status: "completed",
      summary: manifest.summary,
      manifestPath,
      artifactPaths: manifest.results.flatMap((item) =>
        buildArtifactPathList([item.reportJsonPath, item.reportMarkdownPath, item.manifestPath, item.blockerPath]),
      ),
      bossReportUpdated: bossMeta?.p1UpgradeManifestPath === manifestPath,
      platformReportUpdated: platformMeta?.p1ManifestPath === manifestPath,
    });
  }

  for (const manifestPath of findMatchingFiles(reportsDir, /^alibaba-write-sample-dry-run-manifest-\d+\.json$/i, 6)) {
    const manifest = tryReadJsonFile<AlibabaWriteSampleRunManifest>(manifestPath);
    if (!manifest) continue;

    recentRuns.push({
      generatedAt: manifest.generatedAt || safeStatIso(manifestPath),
      action: "alibaba:write:sample:dry-run",
      status: manifest.status === "execution_failed" ? "failed" : "completed",
      summary: manifest.summary || "Low-risk write sample dry-run completed.",
      manifestPath,
      artifactPaths: buildArtifactPathList([
        manifest.reportJsonPath,
        manifest.reportMarkdownPath,
        ...(manifest.evidencePaths ?? []),
      ]),
      bossReportUpdated: false,
      platformReportUpdated: false,
    });
  }

  for (const manifestPath of findMatchingFiles(reportsDir, /^alibaba-write-sample-topology-manifest-\d+\.json$/i, 6)) {
    const manifest = tryReadJsonFile<AlibabaWriteTopologyRunManifest>(manifestPath);
    if (!manifest) continue;

    recentRuns.push({
      generatedAt: manifest.generatedAt || safeStatIso(manifestPath),
      action: "alibaba:write:sample:topology",
      status: "completed",
      summary: manifest.summary || "Low-risk write sample topology report generated.",
      manifestPath,
      artifactPaths: buildArtifactPathList([
        manifest.reportJsonPath,
        manifest.reportMarkdownPath,
        ...(manifest.evidencePaths ?? []),
      ]),
      bossReportUpdated: false,
      platformReportUpdated: false,
    });
  }

  for (const manifestPath of findMatchingFiles(reportsDir, /^alibaba-write-sample-detail-probe-manifest-\d+\.json$/i, 6)) {
    const manifest = tryReadJsonFile<AlibabaWriteDetailProbeRunManifest>(manifestPath);
    if (!manifest) continue;

    recentRuns.push({
      generatedAt: manifest.generatedAt || safeStatIso(manifestPath),
      action: "alibaba:write:sample:detail-probe",
      status: manifest.status === "completed" ? "completed" : manifest.status === "blocked" ? "failed" : "unknown",
      summary: manifest.summary || "Low-risk write sample detail probe generated.",
      manifestPath,
      artifactPaths: buildArtifactPathList([manifest.reportJsonPath, manifest.reportMarkdownPath, ...(manifest.evidencePaths ?? [])]),
      bossReportUpdated: false,
      platformReportUpdated: false,
    });
  }

  for (const manifestPath of findMatchingFiles(reportsDir, /^alibaba-write-sample-conclusion-state-manifest-\d+\.json$/i, 6)) {
    const manifest = tryReadJsonFile<AlibabaWriteConclusionStateRunManifest>(manifestPath);
    if (!manifest) continue;

    recentRuns.push({
      generatedAt: manifest.generatedAt || safeStatIso(manifestPath),
      action: "alibaba:write:sample:conclusion-state",
      status: "completed",
      summary: manifest.summary || "Low-risk write sample conclusion state refreshed.",
      manifestPath,
      artifactPaths: buildArtifactPathList([manifest.reportJsonPath, manifest.reportMarkdownPath, ...(manifest.evidencePaths ?? [])]),
      bossReportUpdated: false,
      platformReportUpdated: false,
    });
  }

  for (const manifestPath of findMatchingFiles(reportsDir, /^backoffice-operation-capability-v1-manifest-\d+\.json$/i, 6)) {
    const manifest = tryReadJsonFile<BackofficeOperationCapabilityRunManifest>(manifestPath);
    if (!manifest) continue;
    if (isInternalSupportCapabilityManifest(manifest)) continue;
    const capabilityCount = Array.isArray(manifest.capabilitySummaries)
      ? manifest.capabilitySummaries.length
      : manifest.capabilityCount ?? 0;
    const capabilityIds = Array.isArray(manifest.capabilitySummaries)
      ? manifest.capabilitySummaries.map((item) => item.capabilityId).slice(0, 3)
      : Array.isArray(manifest.capabilityIds)
        ? manifest.capabilityIds.slice(0, 3)
        : [];

    recentRuns.push({
      generatedAt: manifest.generatedAt || safeStatIso(manifestPath),
      action: "backoffice:operation-capability:v1",
      status: "completed",
      summary:
        manifest.summary ||
        `Backoffice operation capability object refreshed for ${capabilityCount} capability instance(s): ${capabilityIds.join(", ")}`,
      manifestPath,
      artifactPaths: buildArtifactPathList([manifest.reportJsonPath, manifest.reportMarkdownPath, ...(manifest.evidencePaths ?? [])]),
      bossReportUpdated: false,
      platformReportUpdated: false,
    });
  }

  for (const manifestPath of findMatchingFiles(reportsDir, /^alibaba-write-sample-execution-manifest-\d+\.json$/i, 6)) {
    const manifest = tryReadJsonFile<AlibabaWriteSampleRunManifest>(manifestPath);
    if (!manifest) continue;
    const failedStatus = manifest.status === "execution_failed" || manifest.status === "verification_failed";

    recentRuns.push({
      generatedAt: manifest.generatedAt || safeStatIso(manifestPath),
      action: "alibaba:write:sample:execute",
      status: failedStatus ? "failed" : "completed",
      summary: manifest.summary || "Low-risk write sample execution finished.",
      manifestPath,
      artifactPaths: buildArtifactPathList([
        manifest.reportJsonPath,
        manifest.reportMarkdownPath,
        manifest.dryRunManifestPath,
        ...(manifest.evidencePaths ?? []),
      ]),
      bossReportUpdated: false,
      platformReportUpdated: false,
    });
  }

  const platformRunManifests = findMatchingFiles(reportsDir, /^backoffice-platform-capabilities-v1-run-\d+\.json$/i, 6);
  if (platformRunManifests.length > 0) {
    for (const manifestPath of platformRunManifests) {
      const manifest = tryReadJsonFile<BackofficePlatformRunManifest>(manifestPath);
      if (!manifest) continue;

      recentRuns.push({
        generatedAt: manifest.generatedAt || safeStatIso(manifestPath),
        action: "backoffice:platform:v1",
        status: manifest.status === "failed" ? "failed" : "completed",
        summary: "Platform capability latest report refreshed.",
        manifestPath,
        artifactPaths: buildArtifactPathList([manifest.reportPath, manifest.jsonPath, manifest.metaPath]),
        bossReportUpdated: false,
        platformReportUpdated: true,
      });
    }
  } else {
    const syntheticMetaPath = path.join(reportsDir, "backoffice-platform-capabilities-v1-latest.meta.json");
    const syntheticMeta = tryReadJsonFile<BackofficePlatformLatestMeta>(syntheticMetaPath);
    if (syntheticMeta) {
      recentRuns.push({
        generatedAt: syntheticMeta.generatedAt || safeStatIso(syntheticMetaPath),
        action: "backoffice:platform:v1",
        status: "completed",
        summary: "Platform capability latest report refreshed.",
        manifestPath: syntheticMetaPath,
        artifactPaths: buildArtifactPathList([syntheticMeta.reportPath, syntheticMeta.jsonPath, syntheticMetaPath]),
        bossReportUpdated: false,
        platformReportUpdated: true,
      });
    }
  }

  for (const manifestPath of findMatchingFiles(reportsDir, /^brain-readonly-invocation-delivery-v1-run-\d+\.json$/i, 6)) {
    const manifest = tryReadJsonFile<{
      generatedAt?: string;
      action?: BackofficeActionName;
      status?: string;
      versionName?: string;
      capabilityIds?: string[];
      reportPath?: string;
      jsonPath?: string;
      metaPath?: string;
    }>(manifestPath);
    if (!manifest) continue;

    recentRuns.push({
      generatedAt: manifest.generatedAt || safeStatIso(manifestPath),
      action: "brain:readonly-invocation:delivery:v1",
      status: manifest.status === "failed" ? "failed" : "completed",
      summary:
        manifest.versionName && Array.isArray(manifest.capabilityIds)
          ? `${manifest.versionName} delivery baseline frozen for ${manifest.capabilityIds.length} readonly invocation capability instance(s).`
          : "Readonly invocation delivery baseline refreshed.",
      manifestPath,
      artifactPaths: buildArtifactPathList([manifest.reportPath, manifest.jsonPath, manifest.metaPath, manifestPath]),
      bossReportUpdated: false,
      platformReportUpdated: false,
    });
  }

  return recentRuns
    .sort((left, right) => new Date(right.generatedAt).getTime() - new Date(left.generatedAt).getTime())
    .slice(0, 10);
}

function outcomeRank(outcome: string | null | undefined): number {
  switch (outcome) {
    case "empty":
      return 0;
    case "few_records":
      return 1;
    case "completed_ready":
    case "completed":
      return 2;
    default:
      return -1;
  }
}

function buildModuleChangeSummary(
  current: AlibabaP1ModuleExecutionResult | undefined,
  previous: AlibabaP1ModuleExecutionResult | undefined,
): BackofficeModuleChangeSummary | null {
  if (!current) {
    return null;
  }

  let changeType: BackofficeModuleChangeSummary["changeType"] = "first_observed";
  if (previous) {
    const currentRank = outcomeRank(current.outcomeKind);
    const previousRank = outcomeRank(previous.outcomeKind);
    if (current.outcomeKind === previous.outcomeKind) {
      changeType = "no_change";
    } else if (currentRank > previousRank) {
      changeType = "upgraded";
    } else if (currentRank < previousRank) {
      changeType = "regressed";
    } else {
      changeType = "no_change";
    }
  }

  return {
    moduleKey: current.moduleKey,
    moduleName: current.moduleName,
    previousOutcome: previous?.outcomeKind ?? null,
    currentOutcome: current.outcomeKind,
    previousRecordCount: previous?.recordCount ?? null,
    currentRecordCount: current.recordCount,
    changeType,
  };
}

function buildChangesSincePreviousSummary(reportsDir: string): BackofficeChangesSincePreviousSummary | null {
  const manifestPaths = findMatchingFiles(reportsDir, /^alibaba-p1-upgrade-run-\d+\.json$/i, 2);
  const currentManifestPath = manifestPaths[0] ?? null;
  if (!currentManifestPath) {
    return null;
  }

  const currentManifest = tryReadJsonFile<AlibabaP1UpgradeRunManifest>(currentManifestPath);
  if (!currentManifest) {
    return null;
  }

  const previousManifestPath = manifestPaths[1] ?? null;
  const previousManifest = tryReadJsonFile<AlibabaP1UpgradeRunManifest>(previousManifestPath);
  const { bossMetaPath, platformMetaPath } = getLatestMetaPaths(reportsDir);
  const bossMeta = tryReadJsonFile<AlibabaBossLatestMeta>(bossMetaPath);
  const platformMeta = tryReadJsonFile<BackofficePlatformLatestMeta>(platformMetaPath);

  const currentTrade = currentManifest.results.find((item) => item.moduleKey === "trade_management");
  const currentMessage = currentManifest.results.find((item) => item.moduleKey === "message_center");
  const previousTrade = previousManifest?.results.find((item) => item.moduleKey === "trade_management");
  const previousMessage = previousManifest?.results.find((item) => item.moduleKey === "message_center");

  const tradeManagement = buildModuleChangeSummary(currentTrade, previousTrade);
  const messageCenter = buildModuleChangeSummary(currentMessage, previousMessage);
  const changeTypes = [tradeManagement?.changeType, messageCenter?.changeType].filter(Boolean) as BackofficeModuleChangeSummary["changeType"][];

  let overallChange: BackofficeChangesSincePreviousSummary["overallChange"] = previousManifest ? "no_change" : "first_observed";
  if (previousManifest) {
    if (changeTypes.includes("regressed")) {
      overallChange = "regressed";
    } else if (changeTypes.includes("upgraded")) {
      overallChange = "upgraded";
    } else {
      overallChange = "no_change";
    }
  }

  const bossReportUpdated = bossMeta?.p1UpgradeManifestPath === currentManifestPath;
  const platformReportUpdated = platformMeta?.p1ManifestPath === currentManifestPath;

  let summary = "本次运行成功，与上次相比无状态变化。";
  if (!previousManifest) {
    summary = "当前只有最近一次 P1 升级检查，暂无上一次可比记录。";
  } else if (overallChange === "upgraded") {
    summary = "本次运行成功，至少一个 P1 模块状态较上次升级。";
  } else if (overallChange === "regressed") {
    summary = "本次运行成功，但至少一个 P1 模块状态较上次回退。";
  }

  return {
    generatedAt: currentManifest.generatedAt,
    basedOnAction: "alibaba:p1:upgrade",
    currentManifestPath,
    previousManifestPath,
    overallChange,
    summary,
    tradeManagement,
    messageCenter,
    bossReportUpdated,
    platformReportUpdated,
  };
}

function buildOperationsBrain(reportsDir: string, summary: {
  latestReports: BackofficeLatestReportCard[];
  p1UpgradeStatus: BackofficeP1UpgradeStatusSummary | null;
  recentRuns: BackofficeRecentRunEntry[];
}): BackofficeOperationsBrainSummary | null {
  const inventoryBundle = readLatestInventoryReport(reportsDir);
  const multipageReportPath = findLatestFile(reportsDir, /^alibaba-backoffice-multipage-readonly-\d+\.json$/i);
  if (!inventoryBundle) {
    return null;
  }

  const moduleMap = Array.isArray(inventoryBundle.data.moduleMap) ? inventoryBundle.data.moduleMap : [];
  const focusModules = moduleMap
    .map((item) => {
      const known = getKnownModule(item.route, item.moduleName);
      if (!known) {
        return null;
      }

      return {
        key: known.key,
        displayName: known.name,
        route: item.route,
        pageType: item.pageType,
        verificationStatus: item.verificationStatus,
        dataState: item.dataState,
        listAuditUpgradeState: item.listAuditUpgradeState,
        recordCount: item.recordCount ?? 0,
        evidencePaths: buildArtifactPathList([
          inventoryBundle.path,
          multipageReportPath,
          ...(item.evidencePaths ?? []),
        ]),
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const dedupedFocusModules = Array.from(
    new Map(focusModules.map((item) => [item.key, item])).values(),
  );

  const verifiedModuleCount = dedupedFocusModules.filter((item) =>
    item.verificationStatus === "verified_reachable_with_data" || item.verificationStatus === "verified_reachable_but_empty",
  ).length;
  const emptyModuleCount = dedupedFocusModules.filter((item) => item.verificationStatus === "verified_reachable_but_empty").length;
  const pendingUpgradeModuleCount = dedupedFocusModules.filter((item) =>
    item.key === "trade_management" || item.key === "message_center",
  ).length;
  const blockedModuleCount = dedupedFocusModules.filter((item) => item.verificationStatus.startsWith("blocked_")).length;

  const bossReport = summary.latestReports.find((item) => item.key === "alibaba_latest");
  const platformReport = summary.latestReports.find((item) => item.key === "platform_latest");
  const globalEvidencePaths = buildArtifactPathList([
    inventoryBundle.path,
    multipageReportPath,
    summary.p1UpgradeStatus?.manifestPath,
    bossReport?.path,
    platformReport?.path,
  ]);

  const globalAssessment: BackofficeOperationsAssessment = {
    verifiedModuleCount,
    emptyModuleCount,
    pendingUpgradeModuleCount,
    blockedModuleCount,
    overallMaturity:
      verifiedModuleCount >= 5
        ? "已形成首批真实后台样板，并进入可持续运营决策阶段。"
        : "已完成基础巡检，但样板模块数量仍不足。",
    projectLevel:
      verifiedModuleCount >= 3
        ? "当前项目已从巡检/验收层进入运营决策层 V1，可基于真实状态做模块级判断和下一步编排。"
        : "当前项目仍以巡检验收为主，尚未稳定进入运营决策层。",
    evidencePaths: globalEvidencePaths,
  };

  const modulePriorityRanking: BackofficePriorityModuleEntry[] = [];
  const pushPriority = (
    moduleKey: string,
    priorityLevel: "P0" | "P1" | "P2",
    rankingReason: string,
    recommendedNextAction: string,
  ) => {
    const target = dedupedFocusModules.find((item) => item.key === moduleKey);
    if (!target) return;
    modulePriorityRanking.push({
      moduleKey,
      moduleName: target.displayName,
      currentStatus:
        target.verificationStatus === "verified_reachable_with_data"
          ? "已真实验证且有数据"
          : target.verificationStatus === "verified_reachable_but_empty"
            ? "页面可达但当前无业务数据"
            : "尚未形成稳定样板",
      priorityLevel,
      rankingReason,
      recommendedNextAction,
      evidencePaths: target.evidencePaths,
    });
  };

  pushPriority(
    "backend_product_list",
    "P0",
    "商品管理已完成真实列表页验证，且当前有 10 条可见记录，是最稳定的列表类平台样板。",
    "继续把它作为列表页标准样板，用于承接后续模块级判断和未来安全写操作前置校验。",
  );
  pushPriority(
    "seller_data_dashboard",
    "P0",
    "数据参谋已验证可达且提供曝光、点击、访客、商机等核心指标，是全局经营判断的核心依据页。",
    "保持作为经营判断基线，与商品管理结果联动，支撑后续运营建议生成。",
  );
  pushPriority(
    "seller_home_dashboard",
    "P1",
    "后台首页已提供全店级风险提醒和任务入口，适合作为巡检入口与老板视角摘要页。",
    "继续作为总览入口保留，用于先看风险、再下钻到商品管理和数据参谋。",
  );
  pushPriority(
    "trade_management",
    "P1",
    "交易管理页面真实可达，但当前无订单数据；一旦出现真实订单，将成为最优先升级的业务列表页。",
    "持续通过 P1 Upgrade 检查订单是否出现，达到门槛后直接升级为少量记录版或 completed 审计。",
  );
  pushPriority(
    "message_center",
    "P1",
    "商机沟通页面真实可达，但当前无商机/询盘数据；它是未来业务闭环的重要前线模块。",
    "持续通过 P1 Upgrade 检查商机是否出现，达到门槛后立即升级并补充商机质量观察。",
  );

  const nextBestActions: BackofficeNextBestAction[] = [
    {
      title: "保持 Alibaba 多页面只读审计作为日常基线",
      actionType: "继续巡检",
      priority: "高",
      dependency: "seller profile 保持有效，后台首页/商品管理/数据参谋可正常进入。",
      riskLevel: "低",
      expectedBenefit: "持续刷新全局经营状态，确保老板版报告和平台层判断有最新依据。",
      commandOrPanelEntry: "控制面板 Actions -> alibaba:real:audit",
      evidencePaths: globalEvidencePaths,
    },
    {
      title: "持续监控交易管理与商机沟通的数据出现",
      actionType: "等待数据",
      priority: "高",
      dependency: "交易管理或商机沟通页面出现首批真实订单/商机记录。",
      riskLevel: "低",
      expectedBenefit: "一旦有真实数据，P1 列表页就能自动从空态升级到少量记录版或 completed 路径。",
      commandOrPanelEntry: "控制面板 Actions -> alibaba:p1:upgrade",
      evidencePaths: buildArtifactPathList([summary.p1UpgradeStatus?.manifestPath, bossReport?.path]),
    },
    {
      title: "把商品管理 + 数据参谋固化为平台样板组合",
      actionType: "提升平台抽象",
      priority: "中",
      dependency: "继续复用已验证的商品列表和经营指标结果，不新增站点和新模块。",
      riskLevel: "低",
      expectedBenefit: "先把最稳定的有数据模块固化为平台样板，为未来新平台接入复用判断骨架。",
      commandOrPanelEntry: "控制面板 Latest Reports + backoffice:platform:v1",
      evidencePaths: buildArtifactPathList([inventoryBundle.path, platformReport?.path, multipageReportPath]),
    },
    {
      title: "在 inventory 维持模块地图和升级路径的一致性",
      actionType: "补模块证据",
      priority: "中",
      dependency: "每次真实审计或 P1 升级后刷新 inventory。",
      riskLevel: "低",
      expectedBenefit: "保证 panel 中的状态、历史和老板版报告始终基于同一套真实模块资产。",
      commandOrPanelEntry: "控制面板 Actions -> alibaba:inventory:v1",
      evidencePaths: buildArtifactPathList([inventoryBundle.path, summary.p1UpgradeStatus?.manifestPath]),
    },
    {
      title: "先只准备未来写操作样板的前置条件，不进入实现",
      actionType: "准备未来写操作样板",
      priority: "中",
      dependency: "商品管理样板持续稳定，审批、差异预览和回写证据规则先明确。",
      riskLevel: "中",
      expectedBenefit: "等只读决策层足够稳定后，可以更安全地进入首批低风险写操作样板。",
      commandOrPanelEntry: "控制面板 Latest Reports -> Alibaba Backoffice Latest Report",
      evidencePaths: buildArtifactPathList([bossReport?.path, platformReport?.path]),
    },
  ];

  const upgradeReadiness: BackofficeUpgradeReadinessEntry[] = dedupedFocusModules.map((item) => {
    if (item.key === "seller_home_dashboard" || item.key === "backend_product_list" || item.key === "seller_data_dashboard") {
      return {
        moduleKey: item.key,
        moduleName: item.displayName,
        stage: "可作为平台样板",
        reason: "该模块已完成真实只读验证，且当前有稳定可读取信息，适合作为平台级样板模块持续复用。",
        evidencePaths: item.evidencePaths,
      };
    }

    if (item.key === "trade_management" || item.key === "message_center") {
      return {
        moduleKey: item.key,
        moduleName: item.displayName,
        stage: "仅可巡检",
        reason: "页面真实可达，但当前业务数据为空；这不是技术失败，当前更适合持续巡检并等待真实数据出现后再升级。",
        evidencePaths: item.evidencePaths,
      };
    }

    return {
      moduleKey: item.key,
      moduleName: item.displayName,
      stage: "暂不适合推进",
      reason: "当前尚未形成稳定样板。",
      evidencePaths: item.evidencePaths,
    };
  });

  const futureAutomationCandidates: BackofficeAutomationCandidate[] = [
    {
      taskName: "商品整改前置校验与差异预览",
      moduleName: "商品管理",
      whyCandidate: "商品管理已是真实有数据样板页，最适合作为未来首批低风险写操作前的预检查样板。",
      missingPrerequisites: "仍需字段级差异预览、审批确认和回写后验证规则。",
      riskPoints: "一旦进入真实编辑，会直接影响线上商品信息和分发状态。",
      evidencePaths: modulePriorityRanking.find((item) => item.moduleKey === "backend_product_list")?.evidencePaths ?? [],
    },
    {
      taskName: "订单跟进动作样板",
      moduleName: "交易管理",
      whyCandidate: "交易管理是业务闭环价值最高的列表页之一，一旦出现真实订单，具备很强的自动化潜力。",
      missingPrerequisites: "当前缺真实订单数据，需先升级为少量记录版并建立订单字段抽取稳定性。",
      riskPoints: "涉及真实订单处理，后续写操作风险高，必须具备严格审批。",
      evidencePaths: modulePriorityRanking.find((item) => item.moduleKey === "trade_management")?.evidencePaths ?? [],
    },
    {
      taskName: "商机首轮跟进草稿样板",
      moduleName: "商机沟通",
      whyCandidate: "商机沟通最贴近询盘转化，一旦出现真实商机，最适合作为未来半自动跟进样板。",
      missingPrerequisites: "当前缺真实商机/询盘数据，需先完成少量记录版观察并沉淀分类规则。",
      riskPoints: "涉及对外沟通，错误回复会直接影响客户体验与转化。",
      evidencePaths: modulePriorityRanking.find((item) => item.moduleKey === "message_center")?.evidencePaths ?? [],
    },
  ];

  return {
    generatedAt: new Date().toISOString(),
    globalAssessment,
    modulePriorityRanking,
    nextBestActions,
    upgradeReadiness,
    futureAutomationCandidates,
  };
}

function buildCustomerProductCenterSummary(
  reportsDir: string,
  latestReports: BackofficeLatestReportCard[],
  capabilityOverview: BackofficeCapabilityOverviewSummary | null,
): BackofficeCustomerProductCenterSummary | null {
  const inventoryBundle = readLatestInventoryReport(reportsDir);
  const multipageReadonlyBundle = readLatestMultipageReadonlyReport(reportsDir);
  const fullReadonlyBundle = readLatestProductCenterFullReadonlyReport(reportsDir);
  const productModule =
    (Array.isArray(inventoryBundle?.data.moduleMap) ? inventoryBundle?.data.moduleMap : []).find((item) => {
      const known = getKnownModule(item.route, item.moduleName);
      return known?.key === "backend_product_list";
    }) ?? null;
  const productPageSection = findMultipageReadonlyPageSection(multipageReadonlyBundle?.data, "backend_product_list");
  const productCapability =
    capabilityOverview?.capabilities.find((item) => item.capabilityId === "alibaba.product_management.single_product_status_toggle") ?? null;
  const alibabaLatestReport = latestReports.find((item) => item.key === "alibaba_latest") ?? null;
  const resolvedRecordCount = Math.max(
    fullReadonlyBundle?.data.totalProductCount ?? 0,
    fullReadonlyBundle?.data.scannedItemCount ?? 0,
    productModule?.recordCount ?? 0,
    productPageSection?.visibleRowCount ?? 0,
  );

  if (!productModule && !productPageSection && !productCapability && !fullReadonlyBundle) {
    return null;
  }

  const listReadSummary =
    fullReadonlyBundle?.data.listReadSummary?.trim() ??
    productPageSection?.summary?.trim() ??
    "Product list readonly scan completed and key list fields are readable.";
  const readableFields =
    Array.isArray(fullReadonlyBundle?.data.readableFields) && fullReadonlyBundle.data.readableFields.length > 0
      ? fullReadonlyBundle.data.readableFields
      : ["title", "price", "owner", "updatedAt", "status", "monthlyExposure"];
  const structuredItems =
    Array.isArray(fullReadonlyBundle?.data.items) && fullReadonlyBundle.data.items.length > 0
      ? fullReadonlyBundle.data.items.map((item) => ({
          itemId: item.itemId ?? null,
          title: item.title?.trim() || "Untitled product",
          imageUrl: item.imageUrl?.trim() || null,
          modelGroup: item.modelGroup?.trim() || null,
          productType: item.productType?.trim() || null,
          price: item.price?.trim() || null,
          owner: item.owner?.trim() || null,
          updatedAt: item.updatedAt?.trim() || null,
          status: item.status?.trim() || null,
          monthlyExposure: item.monthlyExposure?.trim() || null,
          summary: item.summary?.trim() || "No product summary available.",
        }))
      : Array.isArray(productPageSection?.deliverableItems)
        ? productPageSection.deliverableItems.slice(0, 20).map((item) => ({
            itemId: null,
            title: item.title?.trim() || "Untitled product",
            imageUrl: null,
            modelGroup: null,
              productType: null,
              price: null,
              owner: null,
              updatedAt: null,
              status: null,
              monthlyExposure: null,
              summary: item.summary?.trim() || "No product summary available.",
            }))
        : [];
  const statusBuckets = structuredItems.reduce(
    (accumulator, item) => {
      const bucket = normalizeProductCenterStatusBucket(item.status);
      accumulator[bucket] += 1;
      return accumulator;
    },
    {
      all: resolvedRecordCount > 0 ? resolvedRecordCount : structuredItems.length,
      onSale: 0,
      offline: 0,
      rejected: 0,
      pending: 0,
      draft: 0,
      unknown: 0,
    },
  );
  const owners = [...new Set(structuredItems.map((item) => item.owner).filter((item): item is string => Boolean(item)))].sort((left, right) =>
    left.localeCompare(right),
  );
  const groups = [
    ...new Set(
      structuredItems
        .map((item) => item.modelGroup)
        .filter((item): item is string => Boolean(item)),
    ),
  ].sort((left, right) => left.localeCompare(right));
  const statuses = [
    ...new Set(
      structuredItems
        .map((item) => item.status)
        .filter((item): item is string => Boolean(item)),
    ),
  ].sort((left, right) => left.localeCompare(right));
  const businessMeaning =
    fullReadonlyBundle?.data.businessMeaning?.trim() ||
    (resolvedRecordCount && resolvedRecordCount > 0
      ? `商品列表已完成全量只读读取，共识别 ${resolvedRecordCount} 条商品记录。`
      : "商品列表只读链路可达，但当前还没有稳定汇总出可展示的商品记录。");

  return {
    generatedAt:
      fullReadonlyBundle?.data.generatedAt ??
      inventoryBundle?.data.generatedAt ??
      multipageReadonlyBundle?.data.generatedAt ??
      capabilityOverview?.generatedAt ??
      new Date().toISOString(),
    moduleName: "Product Center",
    available: Boolean(productModule || productPageSection || fullReadonlyBundle),
    currentState: productCapability?.currentState ?? "readonly_inventory_verified",
    executionEligibility: productCapability?.executionEligibility ?? "readonly_only",
    verificationStatus: productModule?.verificationStatus ?? (resolvedRecordCount > 0 ? "verified_reachable_with_data" : null),
    dataState: productModule?.dataState ?? (resolvedRecordCount > 0 ? "enough_records" : null),
    recordCount: resolvedRecordCount > 0 ? resolvedRecordCount : null,
    pageCount: fullReadonlyBundle?.data.pageCount ?? null,
    scannedPageCount: fullReadonlyBundle?.data.scannedPageCount ?? null,
    listReadSummary,
    businessMeaning,
    readableFields,
    statusBuckets,
    filterOptions: {
      owners,
      groups,
      statuses,
    },
    items: structuredItems,
    sourcePaths: buildArtifactPathList([
      inventoryBundle?.path,
      multipageReadonlyBundle?.path,
      fullReadonlyBundle?.path,
      alibabaLatestReport?.path,
      productCapability?.reportJsonPath,
      productCapability?.manifestPath,
    ]),
  };
}

function buildCustomerInquiryCenterSummary(
  reportsDir: string,
  latestReports: BackofficeLatestReportCard[],
  capabilityOverview: BackofficeCapabilityOverviewSummary | null,
): BackofficeCustomerInquiryCenterSummary | null {
  const inquiryBundle = readLatestInquiryCaptureWithOllamaReport(reportsDir);
  const inquiryCapability =
    capabilityOverview?.capabilities.find((item) => item.capabilityId === "alibaba.inquiry_communication.list_state_monitor") ?? null;
  const alibabaLatestReport = latestReports.find((item) => item.key === "alibaba_latest") ?? null;

  if (!inquiryBundle && !inquiryCapability) {
    return null;
  }

  const items =
    Array.isArray(inquiryBundle?.data.items) && inquiryBundle.data.items.length > 0
      ? inquiryBundle.data.items.map((item) => ({
          inquiryId: item.inquiryId?.trim() || null,
          inquiryNumber: item.inquiryNumber?.trim() || null,
          updatedAt: item.updatedAt?.trim() || null,
          createdAt: item.createdAt?.trim() || null,
          assignment: item.assignment?.trim() || null,
          title: item.title?.trim() || "Untitled inquiry",
          titleTag: item.titleTag?.trim() || null,
          productImageUrl: item.productImageUrl?.trim() || null,
          buyer: item.buyer?.trim() || null,
          buyerCountry: item.buyerCountry?.trim() || null,
          buyerCountryCode: item.buyerCountryCode?.trim() || null,
          status: item.status?.trim() || null,
          time: item.time?.trim() || item.updatedAt?.trim() || item.createdAt?.trim() || null,
          owner: item.owner?.trim() || null,
          category: item.category?.trim() || null,
          stageOrAmount: item.stageOrAmount?.trim() || item.category?.trim() || null,
          href: item.detailUrl?.trim() || item.href?.trim() || null,
          detailUrl: item.detailUrl?.trim() || item.href?.trim() || null,
          hasReplied: Boolean(item.hasReplied),
          summary: item.summary?.trim() || "No inquiry summary available.",
          replyDraft: item.replyDraft
            ? {
                inquiryNumber: item.replyDraft.inquiryNumber?.trim() || null,
                buyer: item.replyDraft.buyer?.trim() || null,
                buyerCountry: item.replyDraft.buyerCountry?.trim() || null,
                subject: item.replyDraft.subject?.trim() || null,
                riskPoints: Array.isArray(item.replyDraft.riskPoints)
                  ? item.replyDraft.riskPoints.map((entry) => entry.trim()).filter(Boolean)
                  : [],
                suggestedReply: item.replyDraft.suggestedReply?.trim() || "",
                recommendedTone: item.replyDraft.recommendedTone?.trim() || "professional_reassuring",
                missingInformation: Array.isArray(item.replyDraft.missingInformation)
                  ? item.replyDraft.missingInformation.map((entry) => entry.trim()).filter(Boolean)
                  : [],
                requiresHumanConfirmation: item.replyDraft.requiresHumanConfirmation !== false,
                confirmationChecklist: Array.isArray(item.replyDraft.confirmationChecklist)
                  ? item.replyDraft.confirmationChecklist.map((entry) => entry.trim()).filter(Boolean)
                  : [],
              }
            : null,
          detail: item.detail
            ? {
                subject: item.detail.subject?.trim() || null,
                buyerName: item.detail.buyerName?.trim() || null,
                buyerRegion: item.detail.buyerRegion?.trim() || null,
                buyerEmail: item.detail.buyerEmail?.trim() || null,
                buyerCompany: item.detail.buyerCompany?.trim() || null,
                buyerRegisteredAt: item.detail.buyerRegisteredAt?.trim() || null,
                customerOwner: item.detail.customerOwner?.trim() || null,
                inquiryProductTitle: item.detail.inquiryProductTitle?.trim() || null,
                inquiryProductUrl: item.detail.inquiryProductUrl?.trim() || null,
                inquiryQuantity: item.detail.inquiryQuantity?.trim() || null,
                messagePreview: item.detail.messagePreview?.trim() || null,
                bodyPreview: item.detail.bodyPreview?.trim() || "",
                historySummary: item.detail.historySummary?.trim() || null,
                historyNotice: item.detail.historyNotice?.trim() || null,
                historyMessages: Array.isArray(item.detail.historyMessages)
                  ? item.detail.historyMessages
                      .map((entry) => ({
                        direction:
                          entry.direction === "buyer"
                            ? ("buyer" as const)
                            : entry.direction === "seller"
                              ? ("seller" as const)
                              : ("system" as const),
                        sender: entry.sender?.trim() || null,
                        sentAt: entry.sentAt?.trim() || null,
                        readState: entry.readState?.trim() || null,
                        content: entry.content?.trim() || "",
                      }))
                      .filter((entry) => entry.content.length > 0)
                  : [],
                summary: item.detail.summary?.trim() || "No inquiry detail summary available.",
              }
            : null,
        }))
      : [];
  const recordCount =
    inquiryBundle?.data.totalResultCount ??
    inquiryBundle?.data.visibleRowCount ??
    inquiryCapability?.stateEvidence.recordCount ??
    items.length;
  const listReadSummary =
    inquiryBundle?.data.listReadSummary?.trim() ||
    (recordCount && recordCount > 0
      ? `询盘列表已完成只读读取，当前抓到 ${recordCount} 条询盘记录。`
      : "询盘页面可达，但当前还没有可展示的询盘记录。");
  const businessMeaning =
    inquiryBundle?.data.businessMeaning?.trim() ||
    inquiryBundle?.data.ollama?.businessMeaning?.trim() ||
    (recordCount && recordCount > 0
      ? `询盘中心已读到 ${recordCount} 条真实询盘，可继续做跟进分析。`
      : "询盘页面可达，但当前没有询盘数据，不是技术失败。");

  return {
    generatedAt: inquiryBundle?.data.generatedAt ?? capabilityOverview?.generatedAt ?? new Date().toISOString(),
    moduleName: "Inquiry Center",
    available: Boolean(inquiryBundle || inquiryCapability),
    currentState: inquiryCapability?.currentState ?? (recordCount && recordCount > 0 ? "list_state_verified" : "verified_reachable_but_empty"),
    executionEligibility: inquiryCapability?.executionEligibility ?? "readonly_only",
    verificationStatus:
      inquiryCapability?.monitoringState ??
      (recordCount && recordCount > 0 ? "verified_reachable_with_data" : "verified_reachable_but_empty"),
    dataState:
      inquiryCapability?.stateEvidence.surfaceState ??
      (recordCount && recordCount > 0 ? "enough_records" : "empty"),
    recordCount: recordCount ?? null,
    pageCount: inquiryBundle?.data.pageCount ?? (recordCount && items.length ? Math.max(1, Math.ceil(recordCount / items.length)) : null),
    scannedPageCount: inquiryBundle?.data.scannedPageCount ?? 1,
    pageSize: inquiryBundle?.data.pageSize ?? (items.length > 0 ? items.length : null),
    listReadSummary,
    businessMeaning,
    ollamaSummary: inquiryBundle?.data.ollama?.summary?.trim() || null,
    topInsights: Array.isArray(inquiryBundle?.data.ollama?.topInsights)
      ? inquiryBundle.data.ollama.topInsights.map((item) => item.trim()).filter(Boolean)
      : [],
    suggestedActions: Array.isArray(inquiryBundle?.data.ollama?.suggestedActions)
      ? inquiryBundle.data.ollama.suggestedActions.map((item) => item.trim()).filter(Boolean)
      : [],
    draftReplyCount: items.filter((item) => item.replyDraft && item.replyDraft.suggestedReply).length,
    priorityBuckets: {
      urgent: Array.isArray(inquiryBundle?.data.ollama?.priorityBuckets?.urgent)
        ? inquiryBundle.data.ollama.priorityBuckets.urgent.map((item) => item.trim()).filter(Boolean)
        : [],
      followUp: Array.isArray(inquiryBundle?.data.ollama?.priorityBuckets?.followUp)
        ? inquiryBundle.data.ollama.priorityBuckets.followUp.map((item) => item.trim()).filter(Boolean)
        : [],
      lowSignal: Array.isArray(inquiryBundle?.data.ollama?.priorityBuckets?.lowSignal)
        ? inquiryBundle.data.ollama.priorityBuckets.lowSignal.map((item) => item.trim()).filter(Boolean)
        : [],
      unknown: Array.isArray(inquiryBundle?.data.ollama?.priorityBuckets?.unknown)
        ? inquiryBundle.data.ollama.priorityBuckets.unknown.map((item) => item.trim()).filter(Boolean)
        : [],
    },
    columnHeaders:
      Array.isArray(inquiryBundle?.data.columnHeaders) && inquiryBundle.data.columnHeaders.length > 0
        ? inquiryBundle.data.columnHeaders
        : ["主题", "买家", "状态", "负责人", "阶段"],
    items,
    sourcePaths: buildArtifactPathList([
      inquiryBundle?.path,
      inquiryBundle?.data.screenshotPath ?? null,
      inquiryBundle?.data.snapshotPath ?? null,
      alibabaLatestReport?.path,
      inquiryCapability?.reportJsonPath,
      inquiryCapability?.manifestPath,
    ]),
  };
}

export function getBackofficePanelSummary(config: BrainConfig): BackofficePanelSummary {
  const latestReports = buildLatestReports(config.app.reportsDir);
  const p1UpgradeStatus = buildP1UpgradeStatusSummary(config.app.reportsDir);
  const capabilityOverview = buildCapabilityOverviewSummary(config.app.reportsDir);
  const writeSample = buildWriteSampleSummary(config.app.reportsDir);
  const recentRuns = buildRecentRuns(config.app.reportsDir);

  return {
    generatedAt: new Date().toISOString(),
    latestReports,
    p1UpgradeStatus,
    capabilityOverview,
    productCenter: buildCustomerProductCenterSummary(config.app.reportsDir, latestReports, capabilityOverview),
    inquiryCenter: buildCustomerInquiryCenterSummary(config.app.reportsDir, latestReports, capabilityOverview),
    writeSample,
    recentRuns,
    changesSincePrevious: buildChangesSincePreviousSummary(config.app.reportsDir),
    operationsBrain: buildOperationsBrain(config.app.reportsDir, {
      latestReports,
      p1UpgradeStatus,
      recentRuns,
    }),
    stateGuide: buildStateGuide(),
  };
}

export function getBackofficeActionCommand(action: BackofficeActionName): string[] {
  return BACKOFFICE_ACTIONS[action];
}

export async function runBackofficeAction(config: BrainConfig, action: BackofficeActionName): Promise<BackofficeActionResult> {
  const command = getBackofficeActionCommand(action);
  if (!command) {
    throw new Error(`Unsupported backoffice action: ${action}`);
  }

  const [file, ...args] = command;
  if (!file) {
    throw new Error(`Missing executable for backoffice action: ${action}`);
  }

  const execution = await new Promise<{ exitCode: number; stdout: string; stderr: string }>((resolve, reject) => {
    execFile(
      file,
      args,
      {
        cwd: config.app.rootDir,
        shell: false,
        windowsHide: true,
        env: process.env,
      },
      (error, stdout, stderr) => {
        if (!error) {
          resolve({
            exitCode: 0,
            stdout: stdout ?? "",
            stderr: stderr ?? "",
          });
          return;
        }

        if (typeof error.code === "number") {
          resolve({
            exitCode: error.code,
            stdout: stdout ?? "",
            stderr: stderr ?? error.message,
          });
          return;
        }

        reject(error);
      },
    );
  });

  return {
    action,
    status: execution.exitCode === 0 ? "completed" : "failed",
    exitCode: execution.exitCode,
    stdout: execution.stdout,
    stderr: execution.stderr,
    summary: getBackofficePanelSummary(config),
  };
}
