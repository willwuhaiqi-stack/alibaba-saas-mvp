import path from "node:path";
import { promises as fs } from "node:fs";

import { launchBrowserSession } from "@browser-brain/browser-worker";
import type { BrainConfig } from "@browser-brain/shared";

import {
  DEFAULT_ALIBABA_PRODUCT_LIST_URL,
  DEFAULT_ALIBABA_PROFILE_ID,
  buildAlibabaLoginReadinessReport,
} from "./alibaba_real_readonly";

const MODULE_NAME = "商品管理";
const ROW_SELECTORS = [".next-table-body tr", "tbody tr", '[role="row"][data-row-key]', ".next-table-row", '[role="row"]'];
const LIST_SELECTORS = [".next-table", ".next-table-wrapper", "table", '[role="grid"]', ".next-pagination"];
const ACTION_PATTERN = /(上架|下架|启用|停用|上线|下线|恢复|enable|disable|activate|deactivate|publish|unpublish)/i;
const FORBIDDEN_PATTERN = /(批量|delete|删除|改价|price|batch)/i;
const AUTH_PATTERN = [/login\.alibaba\.com/i, /\bsign\s*in\b/i, /create\s+account/i, /captcha/i, /验证失败/i];
const PERMISSION_PATTERN = [/permission/i, /forbidden/i, /\b403\b/i, /无权限/i];

const DETAIL_STATUS_PATTERN = /(\u72b6\u6001|\u4e0a\u67b6|\u4e0b\u67b6|\u542f\u7528|\u505c\u7528|\u5728\u7ebf|\u79bb\u7ebf|\u5c55\u793a|\u53ef\u552e|status|publish|unpublish|active|inactive)/i;
const DETAIL_MORE_PATTERN = /(\u66f4\u591a|\u64cd\u4f5c|\u8bbe\u7f6e|more|menu|action|setting)/i;

export type AlibabaWriteSampleActionName = "single_product_status_toggle";
export type AlibabaWriteSampleOutcomeStatus =
  | "dry_run_ready"
  | "precheck_failed"
  | "user_not_confirmed"
  | "execution_succeeded"
  | "execution_failed"
  | "verification_failed";

export type AlibabaWriteSampleBlockingType =
  | "no_executable_target"
  | "selector_rule_insufficient"
  | "page_auth_or_login"
  | "page_permission_blocked"
  | "action_label_mapping_issue"
  | "verification_signal_insufficient"
  | "row_action_missing"
  | "menu_probe_needed"
  | "detail_page_probe_needed"
  | "permission_limited"
  | "state_limited";

export interface AlibabaWriteActionCandidateContract {
  actionName: AlibabaWriteSampleActionName;
  moduleName: string;
  riskLevel: "low";
  preconditions: string[];
  forbiddenConditions: string[];
  expectedPageSignals: string[];
  requiredReadonlyEvidence: string[];
  postActionReadonlyVerification: string[];
  rollbackOrManualFallback: string;
  readonlyNotice: string;
}

export interface AlibabaWriteSampleTargetObject {
  rowTitle: string;
  currentStatus: string | null;
  actionLabel: string;
  frameUrl: string | null;
  selector: string;
}

export interface AlibabaWriteSampleRowDiagnostic {
  rowTitle: string;
  currentStatus: string | null;
  actions: string[];
  matchedLowRiskAction: string | null;
  selector: string;
  frameUrl: string | null;
  exclusionReasons: string[];
}

export interface AlibabaWriteSampleBlockerEvidence {
  generatedAt: string;
  moduleName: string;
  actionName: AlibabaWriteSampleActionName;
  blockingType: AlibabaWriteSampleBlockingType;
  targetUrl: string;
  finalUrl: string | null;
  pageTitle: string | null;
  pageType: "list" | "unknown";
  missingConditions: string[];
  authSignals: string[];
  permissionSignals: string[];
  listSignals: string[];
  visibleActionLabels: string[];
  candidateTargetCount: number;
  excludedCandidates: Array<{ rowTitle: string; actions: string[]; exclusionReasons: string[] }>;
  evidencePaths: string[];
  minimalFixSuggestion: string;
  nextLikelySuccessPath: string;
}

export interface AlibabaWriteSampleDryRunReport {
  generatedAt: string;
  actionName: AlibabaWriteSampleActionName;
  moduleName: string;
  status: "dry_run_ready" | "precheck_failed";
  riskLevel: "low";
  targetUrl: string;
  finalUrl: string | null;
  pageTitle: string | null;
  pageType: "list" | "unknown";
  recordCount: number;
  precheckSatisfied: boolean;
  executionReady: boolean;
  targetObject: AlibabaWriteSampleTargetObject | null;
  candidateRows: AlibabaWriteSampleRowDiagnostic[];
  executableReason: string;
  missingConditions: string[];
  confirmationRequired: boolean;
  confirmationCode: string | null;
  preActionStateSignal: string | null;
  expectedPostActionSignals: string[];
  diagnostics: {
    candidateTargetCount: number;
    selectedTargetReason: string | null;
    visibleActionLabels: string[];
    matchedRowSelectors: string[];
    listSignals: string[];
    authSignals: string[];
    permissionSignals: string[];
    blockingType: AlibabaWriteSampleBlockingType | null;
    precheckChecks: {
      loginReady: boolean;
      pageLooksLikeList: boolean;
      hasRows: boolean;
      hasLowRiskAction: boolean;
      hasExpectedPostSignal: boolean;
    };
  };
  blocker: AlibabaWriteSampleBlockerEvidence | null;
  blockerPath: string | null;
  evidencePaths: string[];
  readonlyNotice: string;
}

export interface AlibabaWriteSampleExecutionReport {
  generatedAt: string;
  actionName: AlibabaWriteSampleActionName;
  moduleName: string;
  status: Exclude<AlibabaWriteSampleOutcomeStatus, "dry_run_ready">;
  riskLevel: "low";
  targetUrl: string;
  finalUrl: string | null;
  pageTitle: string | null;
  dryRunManifestPath: string;
  dryRunStatus: AlibabaWriteSampleDryRunReport["status"];
  confirmationAccepted: boolean;
  confirmationCodeProvided: string | null;
  confirmationCodeExpected: string | null;
  targetObject: AlibabaWriteSampleTargetObject | null;
  executionMessage: string;
  postActionReadback: {
    targetStatusAfter: string | null;
    actionLabelsAfter: string[];
    matchedExpectedSignal: boolean;
    matchedSignals: string[];
    requiresManualIntervention: boolean;
  };
  stateComparison: {
    preActionStatus: string | null;
    expectedSignals: string[];
    postActionStatus: string | null;
    matched: boolean;
  };
  finalConclusion: string;
  evidencePaths: string[];
  readonlyNotice: string;
}

export interface AlibabaWriteSampleRunManifest {
  generatedAt: string;
  runKind: "dry_run" | "execution";
  actionName: AlibabaWriteSampleActionName;
  moduleName: string;
  status: AlibabaWriteSampleOutcomeStatus;
  summary: string;
  reportJsonPath: string;
  reportMarkdownPath: string;
  dryRunManifestPath?: string;
  blockerPath?: string;
  evidencePaths: string[];
}

export type AlibabaWriteTopologySurfaceKind =
  | "global_toolbar"
  | "row_inline"
  | "row_more_menu"
  | "detail_entry"
  | "detail_page_action"
  | "batch_action"
  | "not_low_risk";

export interface AlibabaWriteActionSurfaceEntry {
  surfaceKind: AlibabaWriteTopologySurfaceKind;
  area: string;
  visibleTexts: string[];
  selectorHints: string[];
  singleItemScope: boolean;
  suitableForLowRiskSample: boolean;
  confidence: "high" | "medium" | "low";
  evidence: string;
}

export interface AlibabaWriteSingleItemActionExistenceProof {
  actionName: AlibabaWriteSampleActionName;
  exists: boolean;
  discoveredSurface: "row_inline" | "row_more_menu" | "detail_page" | "none";
  conclusion: string;
  blockerType:
    | "action_label_mapping_issue"
    | "row_action_missing"
    | "action_hidden_in_menu"
    | "detail_page_required"
    | "permission_or_state_limited";
  evidence: string[];
}

export interface AlibabaWriteTopologyNextPath {
  recommendedSurface: "list_inline" | "list_more_menu" | "detail_page";
  locatorWork: string;
  preconditionToVerify: string;
  whyThisIsMinimal: string;
}

export interface AlibabaWriteSampleTopologyReport {
  generatedAt: string;
  moduleName: string;
  actionName: AlibabaWriteSampleActionName;
  targetUrl: string;
  finalUrl: string | null;
  pageTitle: string | null;
  pageType: "list" | "unknown";
  listSignals: string[];
  actionSurfaceMap: AlibabaWriteActionSurfaceEntry[];
  singleItemActionExistence: AlibabaWriteSingleItemActionExistenceProof;
  blockerType:
    | "row_action_missing"
    | "menu_probe_needed"
    | "detail_page_probe_needed"
    | "permission_limited"
    | "state_limited"
    | "action_label_mapping_issue";
  refreshedContract: AlibabaWriteActionCandidateContract;
  nextSuccessPath: AlibabaWriteTopologyNextPath;
  evidencePaths: string[];
  readonlyNotice: string;
}

export interface AlibabaWriteTopologyRunManifest {
  generatedAt: string;
  runKind: "topology";
  moduleName: string;
  actionName: AlibabaWriteSampleActionName;
  status: "completed" | "blocked";
  summary: string;
  reportJsonPath: string;
  reportMarkdownPath: string;
  evidencePaths: string[];
}

export interface AlibabaWriteStableEditEntryLocator {
  rowTitle: string;
  rowKey: string | null;
  rowSelector: string | null;
  frameUrl: string | null;
  controlText: string | null;
  controlHref: string | null;
  controlTitle: string | null;
  controlAriaLabel: string | null;
  locatorStrategy: string;
  stabilityReason: string;
  exclusionReasons: string[];
}

export interface AlibabaWriteSameItemNavigationProof {
  listItemTitle: string | null;
  listItemKey: string | null;
  listItemIdentitySignals: string[];
  detailUrl: string | null;
  detailTitle: string | null;
  detailIdentitySignals: string[];
  matchReasons: string[];
  sameItemNavigation: boolean;
}

export type AlibabaWriteDetailActionCategory =
  | "status_toggle_related"
  | "save_or_submit"
  | "back_or_cancel"
  | "high_risk"
  | "not_low_risk";

export interface AlibabaWriteDetailActionSurfaceEntry {
  category: AlibabaWriteDetailActionCategory;
  visibleTexts: string[];
  area: string;
  selectorHints: string[];
  lowRiskCandidate: boolean;
  supportsSingleProductStatusToggle: boolean;
}

export interface AlibabaWriteSampleDetailProbeReport {
  generatedAt: string;
  moduleName: string;
  actionName: AlibabaWriteSampleActionName;
  targetUrl: string;
  listFinalUrl: string | null;
  pageTitle: string | null;
  editEntryLocator: AlibabaWriteStableEditEntryLocator | null;
  sameItemNavigation: AlibabaWriteSameItemNavigationProof;
  detailSurface: {
    finalUrl: string | null;
    pageTitle: string | null;
    navigationMode: "same_tab" | "new_page" | "none";
    available: boolean;
    actionMap: AlibabaWriteDetailActionSurfaceEntry[];
    formSignals: string[];
    rawActionTexts: string[];
  };
  deepSurfaceScan: {
    scannedAreas: string[];
    surfaceEntries: Array<{
      name: string;
      area: string;
      controlType: "button" | "link" | "input" | "select" | "radio" | "switch" | "menu_item" | "tab" | "section_toggle";
      statusRelated: boolean;
      visibility: "visible" | "collapsed" | "hidden_menu" | "unknown";
      selectorHints: string[];
    }>;
    hiddenStateSignals: string[];
    collapsedSectionCandidates: string[];
    tabCandidates: string[];
    hiddenMenuCandidates: string[];
    footerActions: string[];
    conclusion: string;
  };
  detailActionClassification: {
    lowRiskCandidates: string[];
    suspectedStatusSignals: string[];
    saveOnlyActions: string[];
    highRiskActions: string[];
    auxiliaryActions: string[];
    unrelatedActions: string[];
  };
  detailActionConclusion: {
    exists: boolean;
    kind: "explicit_toggle_action" | "form_field_with_save" | "menu_hidden_action" | "other_low_risk_candidate" | "not_found";
    conclusion: string;
    evidence: string[];
  };
  blockerType:
    | "detail_state_field_missing"
    | "detail_hidden_menu_probe_needed"
    | "detail_collapsed_section_probe_needed"
    | "detail_tab_probe_needed"
    | "detail_save_only_without_state_signal"
    | "permission_or_state_limited"
    | "scan_complete_no_low_risk_toggle_surface"
    | "detail_probe_incomplete"
    | "same_item_navigation_unstable";
  refreshedContract: AlibabaWriteActionCandidateContract;
  nextSuccessPath: AlibabaWriteTopologyNextPath;
  evidencePaths: string[];
  readonlyNotice: string;
}

export interface AlibabaWriteDetailProbeRunManifest {
  generatedAt: string;
  runKind: "detail_probe";
  moduleName: string;
  actionName: AlibabaWriteSampleActionName;
  status: "completed" | "blocked";
  summary: string;
  reportJsonPath: string;
  reportMarkdownPath: string;
  evidencePaths: string[];
}

export interface AlibabaWriteSampleConclusionStateContract {
  moduleName: string;
  actionName: AlibabaWriteSampleActionName;
  currentState: "concluded_no_low_risk_toggle_surface";
  conclusionBasis: string[];
  blockerType: AlibabaWriteSampleDetailProbeReport["blockerType"];
  forbiddenActions: string[];
  reopenConditions: string[];
  refreshedCandidateContract: AlibabaWriteActionCandidateContract;
}

export interface AlibabaWriteSampleSurfaceBaselineSnapshot {
  generatedAt: string;
  sourceTopologyManifestPath: string | null;
  sourceTopologyReportPath: string;
  sourceDetailProbeManifestPath: string | null;
  sourceDetailProbeReportPath: string;
  listSurface: {
    keyActionTexts: string[];
    detailEntryTexts: string[];
    selectorHints: string[];
    blockerType: AlibabaWriteSampleTopologyReport["blockerType"];
    singleItemActionExists: boolean;
  };
  detailSurface: {
    rawActionTexts: string[];
    fieldLabels: string[];
    hiddenStateSignals: string[];
    suspectedStatusSignals: string[];
    tabCandidates: string[];
    collapsedSectionCandidates: string[];
    hiddenMenuCandidates: string[];
    selectorHints: string[];
    controlTypes: Array<"button" | "link" | "input" | "select" | "radio" | "switch" | "menu_item" | "tab" | "section_toggle">;
    detailUrlSignature: string | null;
    locatorStrategy: string | null;
    blockerType: AlibabaWriteSampleDetailProbeReport["blockerType"];
  };
  candidateContractVersion: string;
}

export interface AlibabaWriteSampleReopenTriggerRules {
  ordinaryChanges: string[];
  suspiciousChanges: string[];
  reopenChanges: string[];
}

export interface AlibabaWriteSampleSurfaceDriftDiff {
  previousBaselineGeneratedAt: string | null;
  currentBaselineGeneratedAt: string;
  changeLevel: "baseline_established" | "no_change" | "ordinary_change" | "suspicious_change" | "reopen_required";
  summary: string;
  addedActions: string[];
  removedActions: string[];
  addedFields: string[];
  removedFields: string[];
  addedTabs: string[];
  removedTabs: string[];
  addedCollapsedSections: string[];
  removedCollapsedSections: string[];
  addedHiddenMenus: string[];
  removedHiddenMenus: string[];
  addedStatusSignals: string[];
  removedStatusSignals: string[];
  addedControlTypes: string[];
  removedControlTypes: string[];
  locatorStrategyChanged: boolean;
  detailUrlSignatureChanged: boolean;
  blockerChanged: boolean;
  relatedToStatusToggle: boolean;
  reopenThresholdMet: boolean;
  reasons: string[];
}

export interface AlibabaWriteSampleConclusionStateReport {
  generatedAt: string;
  moduleName: string;
  actionName: AlibabaWriteSampleActionName;
  monitoringState: "conclusion_waiting" | "reopen_recommended";
  comparisonOutcome: "baseline_established" | "no_key_change" | "suspicious_change_no_reopen" | "reopen_recommended";
  comparisonSummary: string;
  conclusionStateContract: AlibabaWriteSampleConclusionStateContract;
  baselineSnapshot: AlibabaWriteSampleSurfaceBaselineSnapshot;
  reopenTriggerRules: AlibabaWriteSampleReopenTriggerRules;
  latestDiff: AlibabaWriteSampleSurfaceDriftDiff;
  reevaluationPath: AlibabaWriteTopologyNextPath;
  evidencePaths: string[];
  readonlyNotice: string;
}

export interface AlibabaWriteConclusionStateRunManifest {
  generatedAt: string;
  runKind: "conclusion_state";
  moduleName: string;
  actionName: AlibabaWriteSampleActionName;
  status: "completed" | "reopen_required";
  summary: string;
  reportJsonPath: string;
  reportMarkdownPath: string;
  evidencePaths: string[];
}

interface RowObservation {
  rowTitle: string;
  statusText: string | null;
  actions: string[];
  selector: string;
  frameUrl: string | null;
}

interface RowLocatorMatch {
  selector: string;
  frameUrl: string | null;
  rowText: string;
}

interface PostActionVerificationInput {
  preActionStatusSignal: string | null;
  postActionStatusSignal: string | null;
  expectedPostSignals: string[];
  actionLabelsAfter: string[];
}

interface PostActionVerificationResult {
  matched: boolean;
  matchedSignals: string[];
  statusChanged: boolean;
  matchedByStatus: boolean;
}

type SessionPage = Awaited<ReturnType<typeof launchBrowserSession>>["page"];

function normalizeText(value: string | null | undefined): string {
  return (value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

function isUpStatus(value: string | null | undefined): boolean {
  return /(\bactive\b|上架|启用|在线|publish)/i.test(normalizeText(value));
}

function isDownStatus(value: string | null | undefined): boolean {
  return /(\binactive\b|下架|停用|下线|disable|deactivate|unpublish)/i.test(normalizeText(value));
}

function isUpAction(value: string | null | undefined): boolean {
  return /(上架|启用|上线|enable|activate|publish)/i.test(normalizeText(value));
}

function isDownAction(value: string | null | undefined): boolean {
  return /(下架|停用|下线|disable|deactivate|unpublish)/i.test(normalizeText(value));
}

function selectLowRiskAction(actions: string[], statusText: string | null): string | null {
  const candidates = actions
    .map((item) => normalizeText(item))
    .filter((item) => Boolean(item) && ACTION_PATTERN.test(item) && !FORBIDDEN_PATTERN.test(item));
  if (candidates.length <= 0) return null;

  if (isUpStatus(statusText)) {
    return candidates.find((action) => isDownAction(action)) ?? candidates[0] ?? null;
  }
  if (isDownStatus(statusText)) {
    return candidates.find((action) => isUpAction(action)) ?? candidates[0] ?? null;
  }
  return candidates[0] ?? null;
}

function isGlobalToolbarRow(rowTitle: string, actions: string[]): boolean {
  const title = normalizeText(rowTitle);
  const actionSet = new Set(actions.map((item) => normalizeText(item)).filter(Boolean));
  const titleLooksToolbar = /共\s*\d+\s*个|search|高级搜索|清空|营销视图|出口视图/i.test(title);
  const toolbarActionCount = ["分配给", "移动到", "刷新", "批量修改", "自定义列"]
    .filter((item) => actionSet.has(item))
    .length;
  return titleLooksToolbar || (toolbarActionCount >= 2 && actionSet.size >= 5);
}

function hasEditOrDetailEntry(row: AlibabaWriteSampleRowDiagnostic): boolean {
  return row.actions.some((action) => /edit|detail|view|编辑|详情|查看/i.test(normalizeText(action)));
}

function isEditOrDetailSignal(value: string | null | undefined): boolean {
  return /edit|detail|view|open|manage|modify|缂栬緫|璇︽儏|鏌ョ湅/i.test(normalizeText(value));
}

function isSaveOrSubmitSignal(value: string | null | undefined): boolean {
  return /save|submit|confirm|保存|提交|确认/i.test(normalizeText(value));
}

function isBackOrCancelSignal(value: string | null | undefined): boolean {
  return /back|cancel|close|return|返回|取消|关闭/i.test(normalizeText(value));
}

function isStatusFieldSignal(value: string | null | undefined): boolean {
  const normalized = normalizeText(value);
  if (!normalized || normalized.length > 24) return false;
  return /(status|上架|下架|启用|停用|在线|离线|状态|active|inactive|publish|unpublish)/i.test(normalized);
}

function tokenizeIdentity(value: string | null | undefined): string[] {
  return dedupeTexts(
    normalizeText(value)
      .split(/[\s|/\\,;:()[\]{}<>]+/)
      .map((item) => item.trim())
      .filter((item) => item.length >= 4),
    12,
  );
}

function extractItemId(value: string | null | undefined): string | null {
  const match = normalizeText(value).match(/\b(?:itemId|ID)\s*[:=]?\s*(\d{8,})\b/i) ?? normalizeText(value).match(/\b(\d{8,})\b/);
  return match?.[1] ?? null;
}

function dedupeTexts(values: Array<string | null | undefined>, limit = 20): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const value of values) {
    const normalized = normalizeText(value);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(normalized);
    if (result.length >= limit) break;
  }
  return result;
}

function detailUrlSignature(value: string | null | undefined): string | null {
  const raw = normalizeText(value);
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    const params = [...parsed.searchParams.keys()]
      .filter((key) => !/itemid|offerid|id/i.test(key))
      .sort();
    return `${parsed.origin}${parsed.pathname}?${params.join("&")}`;
  } catch {
    return raw.replace(/\d{6,}/g, "{id}");
  }
}

function contractVersionSignature(contract: AlibabaWriteActionCandidateContract): string {
  return normalizeText(
    [
      contract.actionName,
      ...contract.preconditions,
      ...contract.expectedPageSignals,
      ...contract.requiredReadonlyEvidence,
      ...contract.postActionReadonlyVerification,
    ].join("|"),
  );
}

function diffTextSets(previous: string[], current: string[]): { added: string[]; removed: string[] } {
  const previousSet = new Set(previous.map((item) => normalizeText(item)).filter(Boolean));
  const currentSet = new Set(current.map((item) => normalizeText(item)).filter(Boolean));
  const added = [...currentSet].filter((item) => !previousSet.has(item));
  const removed = [...previousSet].filter((item) => !currentSet.has(item));
  return { added, removed };
}

function hasStatusRelatedSignal(values: string[]): boolean {
  return values.some((value) => DETAIL_STATUS_PATTERN.test(value));
}

function buildContract(): AlibabaWriteActionCandidateContract {
  return {
    actionName: "single_product_status_toggle",
    moduleName: MODULE_NAME,
    riskLevel: "low",
    preconditions: [
      "Seller profile is logged in and product list page is reachable.",
      "At least one visible product row exists.",
      "A single-row low-risk status toggle action is visible.",
      "Dry-run must pass before real execution.",
    ],
    forbiddenConditions: ["No batch action.", "No delete/price-change action.", "No confirmation means no execution."],
    expectedPageSignals: ["Target row is readable before and after.", "Action/status flips to expected signal."],
    requiredReadonlyEvidence: ["Dry-run screenshot and snapshot.", "Target row and action diagnostics."],
    postActionReadonlyVerification: ["Read same row after action.", "Compare pre-state/expected/post-state."],
    rollbackOrManualFallback: "If failed or mismatch, stop automation and require manual intervention.",
    readonlyNotice: "Single item only. No batch/high-risk writes.",
  };
}

function expectedSignalsFromAction(actionLabel: string): string[] {
  if (/下架|停用|下线|disable|deactivate|unpublish/i.test(actionLabel)) return ["上架", "启用", "上线", "enable", "activate", "publish"];
  if (/上架|启用|上线|enable|activate|publish/i.test(actionLabel)) return ["下架", "停用", "下线", "disable", "deactivate", "unpublish"];
  return [];
}

function expectedStatusSignalsFromAction(actionLabel: string): string[] {
  if (/disable|deactivate|unpublish|下架|停用|下线/i.test(actionLabel)) {
    return ["disable", "deactivate", "unpublish", "下架", "停用", "下线", "inactive"];
  }
  if (/enable|activate|publish|上架|启用|上线/i.test(actionLabel)) {
    return ["enable", "activate", "publish", "上架", "启用", "上线", "active"];
  }
  return expectedSignalsFromAction(actionLabel);
}

function evaluatePostActionMatch(input: PostActionVerificationInput): PostActionVerificationResult {
  const postStatus = normalizeText(input.postActionStatusSignal).toLowerCase();
  const preStatus = normalizeText(input.preActionStatusSignal).toLowerCase();
  const expected = input.expectedPostSignals.map((item) => normalizeText(item).toLowerCase()).filter(Boolean);
  const actionLabels = input.actionLabelsAfter.map((item) => normalizeText(item).toLowerCase()).filter(Boolean);

  const matchedSignals = expected.filter((signal) => postStatus.includes(signal) || actionLabels.some((label) => label.includes(signal)));
  const statusChanged = preStatus.length > 0 && postStatus.length > 0 && preStatus !== postStatus;
  const matchedByStatus = expected.some((signal) => postStatus.includes(signal));
  return {
    matched: statusChanged && matchedByStatus,
    matchedSignals,
    statusChanged,
    matchedByStatus,
  };
}

function inferPageType(finalUrl: string | null, listSignals: string[], rowCount: number): "list" | "unknown" {
  const url = normalizeText(finalUrl).toLowerCase();
  if (url.includes("/prod/product_manage") || listSignals.length > 0 || rowCount > 0) return "list";
  return "unknown";
}

async function ensureDir(dir: string): Promise<void> {
  await fs.mkdir(dir, { recursive: true });
}

async function writeJsonAndMarkdown(
  reportsDir: string,
  baseName: string,
  payload: unknown,
  markdown: string,
): Promise<{ jsonPath: string; markdownPath: string }> {
  await ensureDir(reportsDir);
  const jsonPath = path.join(reportsDir, `${baseName}.json`);
  const markdownPath = path.join(reportsDir, `${baseName}.md`);
  await fs.writeFile(jsonPath, JSON.stringify(payload, null, 2), "utf8");
  await fs.writeFile(markdownPath, markdown, "utf8");
  return { jsonPath, markdownPath };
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

function buildConclusionStateContract(
  topologyReport: AlibabaWriteSampleTopologyReport,
  detailProbeReport: AlibabaWriteSampleDetailProbeReport,
): AlibabaWriteSampleConclusionStateContract {
  return {
    moduleName: MODULE_NAME,
    actionName: "single_product_status_toggle",
    currentState: "concluded_no_low_risk_toggle_surface",
    conclusionBasis: [
      `list_surface: ${topologyReport.singleItemActionExistence.conclusion}`,
      `edit_entry_locator: ${detailProbeReport.editEntryLocator?.locatorStrategy ?? "not_resolved"}`,
      `same_item_navigation: ${detailProbeReport.sameItemNavigation.sameItemNavigation}`,
      `detail_deep_scan: ${detailProbeReport.deepSurfaceScan.conclusion}`,
      `current_blocker: ${detailProbeReport.blockerType}`,
    ],
    blockerType: detailProbeReport.blockerType,
    forbiddenActions: [
      "Do not enter execution-ready.",
      "Do not execute any real write action.",
      "Do not probe unrelated branches without new evidence.",
    ],
    reopenConditions: [
      "A new status-specific field appears on the same detail/edit surface.",
      "A new status-specific menu item appears on the same detail/edit surface.",
      "A new explicit status toggle control appears on the same detail/edit surface.",
      "The list/detail surface drifts enough to cross the reopen threshold.",
    ],
    refreshedCandidateContract: detailProbeReport.refreshedContract,
  };
}

function buildSurfaceBaselineSnapshot(input: {
  topologyReport: AlibabaWriteSampleTopologyReport;
  topologyManifestPath: string | null;
  topologyReportPath: string;
  detailProbeReport: AlibabaWriteSampleDetailProbeReport;
  detailProbeManifestPath: string | null;
  detailProbeReportPath: string;
}): AlibabaWriteSampleSurfaceBaselineSnapshot {
  const listActionTexts = dedupeTexts(input.topologyReport.actionSurfaceMap.flatMap((entry) => entry.visibleTexts), 100);
  const detailEntryTexts = dedupeTexts(
    input.topologyReport.actionSurfaceMap
      .filter((entry) => entry.surfaceKind === "detail_entry")
      .flatMap((entry) => entry.visibleTexts),
    40,
  );
  const listSelectorHints = dedupeTexts(input.topologyReport.actionSurfaceMap.flatMap((entry) => entry.selectorHints), 80);
  const detailSelectorHints = dedupeTexts(
    input.detailProbeReport.deepSurfaceScan.surfaceEntries.flatMap((entry) => entry.selectorHints),
    120,
  );
  const controlTypes = dedupeTexts(
    input.detailProbeReport.deepSurfaceScan.surfaceEntries.map((entry) => entry.controlType),
    20,
  ) as AlibabaWriteSampleSurfaceBaselineSnapshot["detailSurface"]["controlTypes"];

  return {
    generatedAt: new Date().toISOString(),
    sourceTopologyManifestPath: input.topologyManifestPath,
    sourceTopologyReportPath: input.topologyReportPath,
    sourceDetailProbeManifestPath: input.detailProbeManifestPath,
    sourceDetailProbeReportPath: input.detailProbeReportPath,
    listSurface: {
      keyActionTexts: listActionTexts,
      detailEntryTexts,
      selectorHints: listSelectorHints,
      blockerType: input.topologyReport.blockerType,
      singleItemActionExists: input.topologyReport.singleItemActionExistence.exists,
    },
    detailSurface: {
      rawActionTexts: dedupeTexts(input.detailProbeReport.detailSurface.rawActionTexts, 120),
      fieldLabels: dedupeTexts(input.detailProbeReport.detailSurface.formSignals, 120),
      hiddenStateSignals: dedupeTexts(input.detailProbeReport.deepSurfaceScan.hiddenStateSignals, 40),
      suspectedStatusSignals: dedupeTexts(input.detailProbeReport.detailActionClassification.suspectedStatusSignals, 40),
      tabCandidates: dedupeTexts(input.detailProbeReport.deepSurfaceScan.tabCandidates, 40),
      collapsedSectionCandidates: dedupeTexts(input.detailProbeReport.deepSurfaceScan.collapsedSectionCandidates, 40),
      hiddenMenuCandidates: dedupeTexts(input.detailProbeReport.deepSurfaceScan.hiddenMenuCandidates, 40),
      selectorHints: detailSelectorHints,
      controlTypes,
      detailUrlSignature: detailUrlSignature(input.detailProbeReport.sameItemNavigation.detailUrl),
      locatorStrategy: input.detailProbeReport.editEntryLocator?.locatorStrategy ?? null,
      blockerType: input.detailProbeReport.blockerType,
    },
    candidateContractVersion: contractVersionSignature(input.detailProbeReport.refreshedContract),
  };
}

function classifyConclusionStateDrift(input: {
  previousBaseline: AlibabaWriteSampleSurfaceBaselineSnapshot | null;
  currentBaseline: AlibabaWriteSampleSurfaceBaselineSnapshot;
  previousBlockerType: AlibabaWriteSampleDetailProbeReport["blockerType"] | null;
  currentBlockerType: AlibabaWriteSampleDetailProbeReport["blockerType"];
}): AlibabaWriteSampleSurfaceDriftDiff {
  if (!input.previousBaseline) {
    return {
      previousBaselineGeneratedAt: null,
      currentBaselineGeneratedAt: input.currentBaseline.generatedAt,
      changeLevel: "baseline_established",
      summary: "Established conclusion-state baseline from the latest topology and detail-probe evidence.",
      addedActions: [],
      removedActions: [],
      addedFields: [],
      removedFields: [],
      addedTabs: [],
      removedTabs: [],
      addedCollapsedSections: [],
      removedCollapsedSections: [],
      addedHiddenMenus: [],
      removedHiddenMenus: [],
      addedStatusSignals: [],
      removedStatusSignals: [],
      addedControlTypes: [],
      removedControlTypes: [],
      locatorStrategyChanged: false,
      detailUrlSignatureChanged: false,
      blockerChanged: false,
      relatedToStatusToggle: false,
      reopenThresholdMet: false,
      reasons: ["no_previous_baseline"],
    };
  }

  const actionDiff = diffTextSets(input.previousBaseline.detailSurface.rawActionTexts, input.currentBaseline.detailSurface.rawActionTexts);
  const fieldDiff = diffTextSets(input.previousBaseline.detailSurface.fieldLabels, input.currentBaseline.detailSurface.fieldLabels);
  const tabDiff = diffTextSets(input.previousBaseline.detailSurface.tabCandidates, input.currentBaseline.detailSurface.tabCandidates);
  const collapsedDiff = diffTextSets(
    input.previousBaseline.detailSurface.collapsedSectionCandidates,
    input.currentBaseline.detailSurface.collapsedSectionCandidates,
  );
  const hiddenMenuDiff = diffTextSets(
    input.previousBaseline.detailSurface.hiddenMenuCandidates,
    input.currentBaseline.detailSurface.hiddenMenuCandidates,
  );
  const statusDiff = diffTextSets(
    [
      ...input.previousBaseline.detailSurface.hiddenStateSignals,
      ...input.previousBaseline.detailSurface.suspectedStatusSignals,
    ],
    [
      ...input.currentBaseline.detailSurface.hiddenStateSignals,
      ...input.currentBaseline.detailSurface.suspectedStatusSignals,
    ],
  );
  const controlTypeDiff = diffTextSets(
    input.previousBaseline.detailSurface.controlTypes,
    input.currentBaseline.detailSurface.controlTypes,
  );

  const locatorStrategyChanged =
    normalizeText(input.previousBaseline.detailSurface.locatorStrategy) !==
    normalizeText(input.currentBaseline.detailSurface.locatorStrategy);
  const detailUrlSignatureChanged =
    normalizeText(input.previousBaseline.detailSurface.detailUrlSignature) !==
    normalizeText(input.currentBaseline.detailSurface.detailUrlSignature);
  const blockerChanged = normalizeText(input.previousBlockerType) !== normalizeText(input.currentBlockerType);

  const relevantToStatusToggle =
    hasStatusRelatedSignal([...statusDiff.added, ...statusDiff.removed, ...fieldDiff.added, ...fieldDiff.removed, ...actionDiff.added, ...actionDiff.removed]) ||
    controlTypeDiff.added.some((item) => /select|switch|radio|menu_item|button/i.test(item));
  const significantStructureDrift =
    detailUrlSignatureChanged ||
    locatorStrategyChanged ||
    actionDiff.added.length + actionDiff.removed.length + fieldDiff.added.length + fieldDiff.removed.length >= 6 ||
    tabDiff.added.length + tabDiff.removed.length + collapsedDiff.added.length + collapsedDiff.removed.length + hiddenMenuDiff.added.length + hiddenMenuDiff.removed.length >= 3;

  const reasons: string[] = [];
  if (relevantToStatusToggle) reasons.push("status_related_signal_changed");
  if (controlTypeDiff.added.length > 0 || controlTypeDiff.removed.length > 0) reasons.push("control_type_changed");
  if (detailUrlSignatureChanged) reasons.push("detail_url_signature_changed");
  if (locatorStrategyChanged) reasons.push("locator_strategy_changed");
  if (blockerChanged) reasons.push("blocker_changed");
  if (tabDiff.added.length > 0 || tabDiff.removed.length > 0) reasons.push("tab_surface_changed");
  if (collapsedDiff.added.length > 0 || collapsedDiff.removed.length > 0) reasons.push("collapsed_section_changed");
  if (hiddenMenuDiff.added.length > 0 || hiddenMenuDiff.removed.length > 0) reasons.push("hidden_menu_surface_changed");

  let changeLevel: AlibabaWriteSampleSurfaceDriftDiff["changeLevel"] = "no_change";
  if (relevantToStatusToggle || significantStructureDrift) {
    changeLevel = "reopen_required";
  } else if (blockerChanged || tabDiff.added.length > 0 || tabDiff.removed.length > 0 || collapsedDiff.added.length > 0 || collapsedDiff.removed.length > 0 || hiddenMenuDiff.added.length > 0 || hiddenMenuDiff.removed.length > 0) {
    changeLevel = "suspicious_change";
  } else if (
    actionDiff.added.length > 0 ||
    actionDiff.removed.length > 0 ||
    fieldDiff.added.length > 0 ||
    fieldDiff.removed.length > 0 ||
    controlTypeDiff.added.length > 0 ||
    controlTypeDiff.removed.length > 0
  ) {
    changeLevel = "ordinary_change";
  }

  const summary =
    changeLevel === "reopen_required"
      ? "Relevant surface drift reached the reopen threshold; rerun the controlled detail-page reevaluation path."
      : changeLevel === "suspicious_change"
        ? "Surface changed, but not enough to reopen automatically. Keep the conclusion state and monitor the next probe."
        : changeLevel === "ordinary_change"
          ? "Surface changed in unrelated ways; keep the conclusion state and baseline."
          : "No relevant drift was detected against the previous conclusion-state baseline.";

  return {
    previousBaselineGeneratedAt: input.previousBaseline.generatedAt,
    currentBaselineGeneratedAt: input.currentBaseline.generatedAt,
    changeLevel,
    summary,
    addedActions: actionDiff.added,
    removedActions: actionDiff.removed,
    addedFields: fieldDiff.added,
    removedFields: fieldDiff.removed,
    addedTabs: tabDiff.added,
    removedTabs: tabDiff.removed,
    addedCollapsedSections: collapsedDiff.added,
    removedCollapsedSections: collapsedDiff.removed,
    addedHiddenMenus: hiddenMenuDiff.added,
    removedHiddenMenus: hiddenMenuDiff.removed,
    addedStatusSignals: statusDiff.added,
    removedStatusSignals: statusDiff.removed,
    addedControlTypes: controlTypeDiff.added,
    removedControlTypes: controlTypeDiff.removed,
    locatorStrategyChanged,
    detailUrlSignatureChanged,
    blockerChanged,
    relatedToStatusToggle: relevantToStatusToggle,
    reopenThresholdMet: changeLevel === "reopen_required",
    reasons,
  };
}

function buildReopenTriggerRules(): AlibabaWriteSampleReopenTriggerRules {
  return {
    ordinaryChanges: [
      "Unrelated copy or helper text changes that do not add status-specific signals.",
      "Unrelated action/field drift that does not alter the current blocker or detail URL signature.",
    ],
    suspiciousChanges: [
      "New tab/collapsed/hidden-menu surface appears, but it is not clearly status-related yet.",
      "The blocker or selector surface changes, but no credible status-specific control appears yet.",
    ],
    reopenChanges: [
      "A new status-specific field, menu item, or explicit toggle control appears.",
      "A new status-related control type appears on the same detail/edit surface.",
      "The same-item detail URL signature or edit-entry structure drifts enough to invalidate the current baseline.",
    ],
  };
}

function buildConclusionStateReevaluationPath(): AlibabaWriteTopologyNextPath {
  return {
    recommendedSurface: "detail_page",
    locatorWork: "Rerun the same-item detail-page deep probe on the stable edit-entry path and compare against the stored baseline.",
    preconditionToVerify: "A reopen-triggering surface change has been detected.",
    whyThisIsMinimal: "The list/detail surfaces have already been proven; only the same detail-page surface needs reevaluation when drift is relevant.",
  };
}

function deriveConclusionMonitoringState(
  latestDiff: AlibabaWriteSampleSurfaceDriftDiff,
): Pick<AlibabaWriteSampleConclusionStateReport, "monitoringState" | "comparisonOutcome" | "comparisonSummary"> {
  if (latestDiff.changeLevel === "reopen_required") {
    return {
      monitoringState: "reopen_recommended",
      comparisonOutcome: "reopen_recommended",
      comparisonSummary: "Relevant surface drift reached the reopen threshold. Recommend reopening the controlled detail-page reevaluation path.",
    };
  }
  if (latestDiff.changeLevel === "suspicious_change") {
    return {
      monitoringState: "conclusion_waiting",
      comparisonOutcome: "suspicious_change_no_reopen",
      comparisonSummary: "Suspicious surface drift was detected, but it did not cross the reopen threshold. Keep the conclusion state and continue monitoring.",
    };
  }
  if (latestDiff.changeLevel === "baseline_established") {
    return {
      monitoringState: "conclusion_waiting",
      comparisonOutcome: "baseline_established",
      comparisonSummary: "Baseline established. Continue waiting for a relevant surface change before reopening evaluation.",
    };
  }
  return {
    monitoringState: "conclusion_waiting",
    comparisonOutcome: "no_key_change",
    comparisonSummary: "No key change was detected. Continue keeping the conclusion state.",
  };
}

function renderConclusionStateReport(report: AlibabaWriteSampleConclusionStateReport): string {
  return [
    `# ${report.moduleName} Conclusion State`,
    `- actionName: ${report.actionName}`,
    `- monitoringState: ${report.monitoringState}`,
    `- comparisonOutcome: ${report.comparisonOutcome}`,
    `- comparisonSummary: ${report.comparisonSummary}`,
    `- currentState: ${report.conclusionStateContract.currentState}`,
    `- blockerType: ${report.conclusionStateContract.blockerType}`,
    "",
    "## Conclusion State Contract",
    `- conclusionBasis: ${report.conclusionStateContract.conclusionBasis.join(" | ") || "N/A"}`,
    `- forbiddenActions: ${report.conclusionStateContract.forbiddenActions.join(" | ") || "N/A"}`,
    `- reopenConditions: ${report.conclusionStateContract.reopenConditions.join(" | ") || "N/A"}`,
    "",
    "## Surface Baseline Snapshot",
    `- baselineGeneratedAt: ${report.baselineSnapshot.generatedAt}`,
    `- listActionTexts: ${report.baselineSnapshot.listSurface.keyActionTexts.join(" | ") || "N/A"}`,
    `- detailEntryTexts: ${report.baselineSnapshot.listSurface.detailEntryTexts.join(" | ") || "N/A"}`,
    `- listSelectorHints: ${report.baselineSnapshot.listSurface.selectorHints.join(" | ") || "N/A"}`,
    `- detailRawActionTexts: ${report.baselineSnapshot.detailSurface.rawActionTexts.join(" | ") || "N/A"}`,
    `- detailFieldLabels: ${report.baselineSnapshot.detailSurface.fieldLabels.join(" | ") || "N/A"}`,
    `- hiddenStateSignals: ${report.baselineSnapshot.detailSurface.hiddenStateSignals.join(" | ") || "N/A"}`,
    `- suspectedStatusSignals: ${report.baselineSnapshot.detailSurface.suspectedStatusSignals.join(" | ") || "N/A"}`,
    `- tabCandidates: ${report.baselineSnapshot.detailSurface.tabCandidates.join(" | ") || "N/A"}`,
    `- collapsedSectionCandidates: ${report.baselineSnapshot.detailSurface.collapsedSectionCandidates.join(" | ") || "N/A"}`,
    `- hiddenMenuCandidates: ${report.baselineSnapshot.detailSurface.hiddenMenuCandidates.join(" | ") || "N/A"}`,
    `- detailSelectorHints: ${report.baselineSnapshot.detailSurface.selectorHints.join(" | ") || "N/A"}`,
    `- detailControlTypes: ${report.baselineSnapshot.detailSurface.controlTypes.join(" | ") || "N/A"}`,
    `- detailUrlSignature: ${report.baselineSnapshot.detailSurface.detailUrlSignature ?? "N/A"}`,
    `- locatorStrategy: ${report.baselineSnapshot.detailSurface.locatorStrategy ?? "N/A"}`,
    `- candidateContractVersion: ${report.baselineSnapshot.candidateContractVersion}`,
    "",
    "## Reopen Trigger Rules",
    `- ordinaryChanges: ${report.reopenTriggerRules.ordinaryChanges.join(" | ") || "N/A"}`,
    `- suspiciousChanges: ${report.reopenTriggerRules.suspiciousChanges.join(" | ") || "N/A"}`,
    `- reopenChanges: ${report.reopenTriggerRules.reopenChanges.join(" | ") || "N/A"}`,
    "",
    "## Evidence-backed Drift Diff",
    `- previousBaselineGeneratedAt: ${report.latestDiff.previousBaselineGeneratedAt ?? "N/A"}`,
    `- currentBaselineGeneratedAt: ${report.latestDiff.currentBaselineGeneratedAt}`,
    `- changeLevel: ${report.latestDiff.changeLevel}`,
    `- reopenThresholdMet: ${report.latestDiff.reopenThresholdMet}`,
    `- relatedToStatusToggle: ${report.latestDiff.relatedToStatusToggle}`,
    `- summary: ${report.latestDiff.summary}`,
    `- reasons: ${report.latestDiff.reasons.join(" | ") || "N/A"}`,
    `- addedActions: ${report.latestDiff.addedActions.join(" | ") || "N/A"}`,
    `- removedActions: ${report.latestDiff.removedActions.join(" | ") || "N/A"}`,
    `- addedFields: ${report.latestDiff.addedFields.join(" | ") || "N/A"}`,
    `- removedFields: ${report.latestDiff.removedFields.join(" | ") || "N/A"}`,
    `- addedTabs: ${report.latestDiff.addedTabs.join(" | ") || "N/A"}`,
    `- removedTabs: ${report.latestDiff.removedTabs.join(" | ") || "N/A"}`,
    `- addedCollapsedSections: ${report.latestDiff.addedCollapsedSections.join(" | ") || "N/A"}`,
    `- removedCollapsedSections: ${report.latestDiff.removedCollapsedSections.join(" | ") || "N/A"}`,
    `- addedHiddenMenus: ${report.latestDiff.addedHiddenMenus.join(" | ") || "N/A"}`,
    `- removedHiddenMenus: ${report.latestDiff.removedHiddenMenus.join(" | ") || "N/A"}`,
    `- addedStatusSignals: ${report.latestDiff.addedStatusSignals.join(" | ") || "N/A"}`,
    `- removedStatusSignals: ${report.latestDiff.removedStatusSignals.join(" | ") || "N/A"}`,
    `- addedControlTypes: ${report.latestDiff.addedControlTypes.join(" | ") || "N/A"}`,
    `- removedControlTypes: ${report.latestDiff.removedControlTypes.join(" | ") || "N/A"}`,
    `- locatorStrategyChanged: ${report.latestDiff.locatorStrategyChanged}`,
    `- detailUrlSignatureChanged: ${report.latestDiff.detailUrlSignatureChanged}`,
    `- blockerChanged: ${report.latestDiff.blockerChanged}`,
    "",
    "## One Reevaluation Path",
    `- recommendedSurface: ${report.reevaluationPath.recommendedSurface}`,
    `- locatorWork: ${report.reevaluationPath.locatorWork}`,
    `- preconditionToVerify: ${report.reevaluationPath.preconditionToVerify}`,
    `- whyThisIsMinimal: ${report.reevaluationPath.whyThisIsMinimal}`,
    "",
    `- readonlyNotice: ${report.readonlyNotice}`,
  ].join("\n");
}

async function captureArtifacts(
  reportsDir: string,
  baseName: string,
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
): Promise<{ screenshotPath: string; snapshotPath: string; snapshotText: string }> {
  await ensureDir(reportsDir);
  const screenshotPath = path.join(reportsDir, `${baseName}.png`);
  const snapshotPath = path.join(reportsDir, `${baseName}.snapshot.md`);
  await page.screenshot({ path: screenshotPath, fullPage: true }).catch(() => undefined);
  const snapshotText = await page.locator("body").innerText().catch(() => "");
  await fs.writeFile(snapshotPath, snapshotText, "utf8");
  return { screenshotPath, snapshotPath, snapshotText };
}

async function collectRowObservations(page: Awaited<ReturnType<typeof launchBrowserSession>>["page"]): Promise<RowObservation[]> {
  const rows: RowObservation[] = [];
  const seen = new Set<string>();
  const contexts: Array<{
    frameUrl: string | null;
    locator: (selector: string) => ReturnType<typeof page.locator>;
  }> = [{ frameUrl: null, locator: page.locator.bind(page) }];
  for (const frame of page.frames()) {
    if (frame === page.mainFrame()) continue;
    contexts.push({ frameUrl: normalizeText(frame.url()) || "about:blank", locator: frame.locator.bind(frame) });
  }

  for (const ctx of contexts) {
    for (const selector of ROW_SELECTORS) {
      const locator = ctx.locator(selector);
      const count = await locator.count().catch(() => 0);
      const limit = Math.min(count, 40);
      for (let i = 0; i < limit; i += 1) {
        const row = locator.nth(i);
        const text = normalizeText(await row.innerText().catch(() => ""));
        if (!text || text.length < 8 || seen.has(text)) continue;
        seen.add(text);
        const title = normalizeText(text.split(/\n+/)[0] ?? "");
        const actions = (await row.locator("button,a,[role='button']").allInnerTexts().catch(() => []))
          .map((item) => normalizeText(item))
          .filter(Boolean)
          .slice(0, 20);
        const statusMatch = text.match(/(审核[^\n]{0,30}|上架|下架|停售|启用|停用|已发布|待发布|在线|离线|active|inactive)/i);
        rows.push({ rowTitle: title, statusText: statusMatch ? normalizeText(statusMatch[1]) : null, actions, selector, frameUrl: ctx.frameUrl });
      }
    }
  }
  return rows;
}

async function collectListSignals(page: Awaited<ReturnType<typeof launchBrowserSession>>["page"]): Promise<string[]> {
  const set = new Set<string>();
  const contexts = [page, ...page.frames().filter((f) => f !== page.mainFrame())];
  for (const ctx of contexts) {
    for (const selector of LIST_SELECTORS) {
      const count = await ctx.locator(selector).count().catch(() => 0);
      if (count > 0) set.add(selector);
    }
  }
  return [...set];
}

function buildRowDiagnostics(rows: RowObservation[]): AlibabaWriteSampleRowDiagnostic[] {
  return rows.map((row) => {
    const isToolbarRow = isGlobalToolbarRow(row.rowTitle, row.actions);
    const rawMatchedLowRiskAction = selectLowRiskAction(row.actions, row.statusText);
    let matchedLowRiskAction = rawMatchedLowRiskAction;
    const forbiddenOnly = row.actions.length > 0 && row.actions.every((action) => FORBIDDEN_PATTERN.test(action));
    const exclusionReasons: string[] = [];
    if (isToolbarRow) exclusionReasons.push("global_toolbar_row_not_single_item");
    if (row.actions.length <= 0) exclusionReasons.push("no_action_controls_visible");
    if (forbiddenOnly) exclusionReasons.push("only_forbidden_actions_detected");
    if (isToolbarRow && rawMatchedLowRiskAction) {
      exclusionReasons.push("low_risk_action_is_global_toolbar_level");
      matchedLowRiskAction = null;
    }
    if (!matchedLowRiskAction && row.actions.length > 0 && !forbiddenOnly && !isToolbarRow) {
      exclusionReasons.push("no_low_risk_toggle_action_label");
    }
    return {
      rowTitle: row.rowTitle,
      currentStatus: row.statusText,
      actions: row.actions,
      matchedLowRiskAction,
      selector: row.selector,
      frameUrl: row.frameUrl,
      exclusionReasons,
    };
  });
}

async function findMatchingRowLocator(page: SessionPage, rowTitle: string): Promise<{
  selector: string;
  frameUrl: string | null;
  rowText: string;
} | null> {
  const contexts: Array<{
    frameUrl: string | null;
    locator: (selector: string) => ReturnType<typeof page.locator>;
  }> = [{ frameUrl: null, locator: page.locator.bind(page) }];
  for (const frame of page.frames()) {
    if (frame === page.mainFrame()) continue;
    contexts.push({ frameUrl: normalizeText(frame.url()) || "about:blank", locator: frame.locator.bind(frame) });
  }

  for (const ctx of contexts) {
    for (const selector of ROW_SELECTORS) {
      const rows = ctx.locator(selector);
      const rowCount = await rows.count().catch(() => 0);
      const limit = Math.min(rowCount, 40);
      for (let i = 0; i < limit; i += 1) {
        const row = rows.nth(i);
        const rowText = normalizeText(await row.innerText().catch(() => ""));
        if (!rowText) continue;
        if (rowText.includes(rowTitle) || rowTitle.includes(rowText)) {
          return { selector, frameUrl: ctx.frameUrl, rowText };
        }
      }
    }
  }

  return null;
}

function resolveFrameForMatch(page: SessionPage, match: RowLocatorMatch | null) {
  if (!match) return null;
  return match.frameUrl
    ? page.frames().find((frame) => normalizeText(frame.url()) === normalizeText(match.frameUrl)) ?? null
    : page.mainFrame();
}

async function resolveStableEditEntryLocator(
  page: SessionPage,
  row: AlibabaWriteSampleRowDiagnostic | null,
): Promise<{
  locator: AlibabaWriteStableEditEntryLocator | null;
  rowIdentitySignals: string[];
  rejectedControls: string[];
}> {
  if (!row) {
    return {
      locator: null,
      rowIdentitySignals: [],
      rejectedControls: ["No single-item row with edit/detail signal was available."],
    };
  }

  const match = await findMatchingRowLocator(page, row.rowTitle);
  const context = resolveFrameForMatch(page, match);
  if (!match || !context) {
    return {
      locator: null,
      rowIdentitySignals: [],
      rejectedControls: ["Row locator could not be resolved for the sampled single-item row."],
    };
  }

  const rowLocator = context.locator(match.selector).filter({ hasText: row.rowTitle }).first();
  const rowAttributes = await rowLocator.evaluate((element) => ({
    rowKey: element.getAttribute("data-row-key") || element.getAttribute("data-id") || element.getAttribute("id"),
    className: element.getAttribute("class") || "",
  })).catch(() => ({ rowKey: null, className: "" }));
  const inferredItemId = extractItemId(match.rowText) ?? extractItemId(row.rowTitle);

  const controls = rowLocator.locator("a, button, [role='button']");
  const controlCount = await controls.count().catch(() => 0);
  let best:
    | {
        index: number;
        text: string | null;
        href: string | null;
        title: string | null;
        ariaLabel: string | null;
        score: number;
        reasons: string[];
      }
    | null = null;
  const rejectedControls: string[] = [];

  for (let index = 0; index < controlCount; index += 1) {
    const control = controls.nth(index);
    const text = normalizeText(await control.innerText().catch(() => ""));
    const href = normalizeText(await control.getAttribute("href").catch(() => "")) || null;
    const title = normalizeText(await control.getAttribute("title").catch(() => "")) || null;
    const ariaLabel = normalizeText(await control.getAttribute("aria-label").catch(() => "")) || null;
    const joined = [text, href, title, ariaLabel].filter(Boolean).join(" | ");
    let score = 0;
    const reasons: string[] = [];

    if (isEditOrDetailSignal(text)) {
      score += 4;
      reasons.push("control_text_matches_edit_signal");
    }
    if (isEditOrDetailSignal(title) || isEditOrDetailSignal(ariaLabel)) {
      score += 3;
      reasons.push("control_title_or_aria_matches_edit_signal");
    }
    if (/edit|detail|view|product|offer|manage/i.test(normalizeText(href))) {
      score += 2;
      reasons.push("href_looks_like_detail_navigation");
    }
    if (FORBIDDEN_PATTERN.test(text) || ACTION_PATTERN.test(text)) {
      score -= 10;
      reasons.push("control_looks_like_write_action_not_edit_navigation");
    }
    if (score <= 0) {
      rejectedControls.push(joined || `control_index_${index}`);
      continue;
    }
    if (!best || score > best.score) {
      best = { index, text: text || null, href, title, ariaLabel, score, reasons };
    }
  }

  if (!best) {
    if (inferredItemId) {
      const hrefLocator = page.locator(`a[href*="itemId=${inferredItemId}"]`).first();
      const hrefCount = await hrefLocator.count().catch(() => 0);
      if (hrefCount > 0) {
        const text = normalizeText(await hrefLocator.innerText().catch(() => "")) || null;
        const href = normalizeText(await hrefLocator.getAttribute("href").catch(() => "")) || null;
        const title = normalizeText(await hrefLocator.getAttribute("title").catch(() => "")) || null;
        const ariaLabel = normalizeText(await hrefLocator.getAttribute("aria-label").catch(() => "")) || null;
        return {
          locator: {
            rowTitle: row.rowTitle,
            rowKey: inferredItemId,
            rowSelector: match.selector,
            frameUrl: match.frameUrl,
            controlText: text,
            controlHref: href ? new URL(href, page.url()).toString() : null,
            controlTitle: title,
            controlAriaLabel: ariaLabel,
            locatorStrategy: [
              `rowSelector=${match.selector}`,
              `rowTitle~=${row.rowTitle}`,
              `itemId=${inferredItemId}`,
              `controlHref~=${href ? new URL(href, page.url()).toString() : ""}`,
            ].filter(Boolean).join(" ; "),
            stabilityReason: "The locator is anchored on the sampled row identity plus the row-level edit href itemId.",
            exclusionReasons: row.exclusionReasons,
          },
          rowIdentitySignals: dedupeTexts([row.rowTitle, inferredItemId, match.rowText], 12),
          rejectedControls,
        };
      }
    }
    return {
      locator: null,
      rowIdentitySignals: dedupeTexts([row.rowTitle, rowAttributes.rowKey, inferredItemId, match.rowText], 12),
      rejectedControls,
    };
  }

  const locator: AlibabaWriteStableEditEntryLocator = {
    rowTitle: row.rowTitle,
    rowKey: normalizeText(rowAttributes.rowKey) || inferredItemId,
    rowSelector: match.selector,
    frameUrl: match.frameUrl,
    controlText: best.text,
    controlHref: best.href ? new URL(best.href, page.url()).toString() : null,
    controlTitle: best.title,
    controlAriaLabel: best.ariaLabel,
    locatorStrategy: [
      `rowSelector=${match.selector}`,
      `rowTitle~=${row.rowTitle}`,
      rowAttributes.rowKey ? `rowKey=${rowAttributes.rowKey}` : null,
      best.text ? `controlText=${best.text}` : null,
      best.title ? `controlTitle=${best.title}` : null,
      best.ariaLabel ? `controlAriaLabel=${best.ariaLabel}` : null,
      best.href ? `controlHref=${new URL(best.href, page.url()).toString()}` : null,
      `controlIndex=${best.index}`,
    ].filter(Boolean).join(" ; "),
    stabilityReason: "The locator is anchored on a sampled non-toolbar row plus the row-level edit/detail control label or href.",
    exclusionReasons: row.exclusionReasons,
  };

  return {
    locator,
    rowIdentitySignals: dedupeTexts([row.rowTitle, rowAttributes.rowKey, match.rowText], 12),
    rejectedControls,
  };
}

async function reopenEditEntryLocator(page: SessionPage, locator: AlibabaWriteStableEditEntryLocator) {
  const itemId = extractItemId(locator.controlHref) ?? extractItemId(locator.rowKey);
  if (itemId) {
    const byItemId = page.locator(`a[href*="itemId=${itemId}"]`).first();
    const byItemIdCount = await byItemId.count().catch(() => 0);
    if (byItemIdCount > 0) {
      return byItemId;
    }
  }
  if (locator.controlHref) {
    const directByHref = page.locator(`a[href="${locator.controlHref.replace(page.url(), "")}"], a[href="${locator.controlHref}"]`).first();
    const hrefCount = await directByHref.count().catch(() => 0);
    if (hrefCount > 0) {
      return directByHref;
    }
  }
  if (!locator.rowSelector) return null;
  const match: RowLocatorMatch = {
    selector: locator.rowSelector,
    frameUrl: locator.frameUrl,
    rowText: locator.rowTitle,
  };
  const context = resolveFrameForMatch(page, match);
  if (!context) return null;

  const rows = context.locator(locator.rowSelector);
  const rowCount = await rows.count().catch(() => 0);
  for (let rowIndex = 0; rowIndex < Math.min(rowCount, 40); rowIndex += 1) {
    const row = rows.nth(rowIndex);
    const rowText = normalizeText(await row.innerText().catch(() => ""));
    const rowKey = normalizeText(await row.getAttribute("data-row-key").catch(() => ""))
      || normalizeText(await row.getAttribute("data-id").catch(() => ""))
      || normalizeText(await row.getAttribute("id").catch(() => ""));
    if (!rowText) continue;
    const titleMatch = rowText.includes(locator.rowTitle) || locator.rowTitle.includes(rowText);
    const keyMatch = locator.rowKey ? rowKey === locator.rowKey : true;
    if (!titleMatch || !keyMatch) continue;

    const controls = row.locator("a, button, [role='button']");
    const controlCount = await controls.count().catch(() => 0);
    for (let controlIndex = 0; controlIndex < controlCount; controlIndex += 1) {
      const control = controls.nth(controlIndex);
      const text = normalizeText(await control.innerText().catch(() => ""));
      const href = normalizeText(await control.getAttribute("href").catch(() => ""));
      const title = normalizeText(await control.getAttribute("title").catch(() => ""));
      const ariaLabel = normalizeText(await control.getAttribute("aria-label").catch(() => ""));
      const matchesText = locator.controlText ? text === locator.controlText : false;
      const matchesHref = locator.controlHref ? href && new URL(href, page.url()).toString() === locator.controlHref : false;
      const matchesTitle = locator.controlTitle ? title === locator.controlTitle : false;
      const matchesAria = locator.controlAriaLabel ? ariaLabel === locator.controlAriaLabel : false;
      if (matchesText || matchesHref || matchesTitle || matchesAria) {
        return control;
      }
    }
  }

  return null;
}

async function navigateViaEditEntry(
  page: SessionPage,
  locator: AlibabaWriteStableEditEntryLocator | null,
): Promise<{
  detailPage: SessionPage | null;
  detailUrl: string | null;
  detailTitle: string | null;
  navigationMode: "same_tab" | "new_page" | "none";
  evidence: string;
}> {
  if (!locator) {
    return {
      detailPage: null,
      detailUrl: null,
      detailTitle: null,
      navigationMode: "none",
      evidence: "No stable edit entry locator was available for navigation.",
    };
  }

  const control = await reopenEditEntryLocator(page, locator);
  if (!control) {
    return {
      detailPage: null,
      detailUrl: null,
      detailTitle: null,
      navigationMode: "none",
      evidence: "The stable edit entry locator could not be resolved on the live page.",
    };
  }

  const popupPromise = page.context().waitForEvent("page", { timeout: 4000 }).catch(() => null);
  const beforeUrl = page.url();
  await control.click({ timeout: 4000 }).catch(() => undefined);
  const popup = await popupPromise;

  if (popup) {
    await popup.waitForLoadState("domcontentloaded").catch(() => undefined);
    await popup.waitForTimeout(1800).catch(() => undefined);
    return {
      detailPage: popup,
      detailUrl: popup.url() || null,
      detailTitle: await popup.title().catch(() => null),
      navigationMode: "new_page",
      evidence: "Row-level edit entry opened a separate detail/edit page.",
    };
  }

  await page.waitForTimeout(2200);
  const afterUrl = page.url() || null;
  const changed = normalizeText(afterUrl) !== normalizeText(beforeUrl);
  return {
    detailPage: changed ? page : null,
    detailUrl: changed ? afterUrl : null,
    detailTitle: changed ? await page.title().catch(() => null) : null,
    navigationMode: changed ? "same_tab" : "none",
    evidence: changed
      ? "Row-level edit entry navigated within the same tab to a detail/edit surface."
      : "Clicking the sampled edit entry did not produce a stable detail/edit navigation signal.",
  };
}

async function collectDetailSurface(page: SessionPage | null): Promise<{
  actionMap: AlibabaWriteDetailActionSurfaceEntry[];
  rawActionTexts: string[];
  formSignals: string[];
  detailIdentitySignals: string[];
}> {
  if (!page) {
    return { actionMap: [], rawActionTexts: [], formSignals: [], detailIdentitySignals: [] };
  }

  const rawActionTexts = dedupeTexts(
    await page.locator("button, a, [role='button']").allInnerTexts().catch(() => []),
    60,
  );
  const formSignals = dedupeTexts(
    [
      ...(await page.locator("label, .next-form-item-label, .next-radio-label, .next-checkbox-label").allInnerTexts().catch(() => [])),
      ...(await page.locator("input[placeholder], textarea[placeholder]").evaluateAll((elements) =>
        elements.map((element) => element.getAttribute("placeholder") || ""),
      ).catch(() => [])),
    ],
    40,
  );
  const detailIdentitySignals = dedupeTexts([
    ...(await page.locator("h1, h2, h3, .next-breadcrumb, .next-page-title, .next-card-head").allInnerTexts().catch(() => [])),
    ...(await page.locator("[data-testid*='title'], [class*='title']").allInnerTexts().catch(() => [])),
    await page.title().catch(() => ""),
  ], 20);

  const categorize = (category: AlibabaWriteDetailActionCategory, predicate: (value: string) => boolean) => {
    const texts = rawActionTexts.filter((value) => predicate(value));
    return {
      category,
      visibleTexts: dedupeTexts(texts),
      area: "detail_or_edit_surface",
      selectorHints: ["button", "a", "[role='button']"],
      lowRiskCandidate: category === "status_toggle_related",
      supportsSingleProductStatusToggle: category === "status_toggle_related" && texts.length > 0,
    } satisfies AlibabaWriteDetailActionSurfaceEntry;
  };

  const actionMap: AlibabaWriteDetailActionSurfaceEntry[] = [
    categorize("status_toggle_related", (value) => ACTION_PATTERN.test(value) && !FORBIDDEN_PATTERN.test(value)),
    categorize("save_or_submit", (value) => isSaveOrSubmitSignal(value)),
    categorize("back_or_cancel", (value) => isBackOrCancelSignal(value)),
    categorize("high_risk", (value) => FORBIDDEN_PATTERN.test(value) || /delete|remove|clear/i.test(normalizeText(value))),
    categorize(
      "not_low_risk",
      (value) =>
        !ACTION_PATTERN.test(value) &&
        !isSaveOrSubmitSignal(value) &&
        !isBackOrCancelSignal(value) &&
        !(FORBIDDEN_PATTERN.test(value) || /delete|remove|clear/i.test(normalizeText(value))),
    ),
  ];

  return { actionMap, rawActionTexts, formSignals, detailIdentitySignals };
}

async function collectDetailDeepSurfaceScan(page: SessionPage | null): Promise<AlibabaWriteSampleDetailProbeReport["deepSurfaceScan"]> {
  if (!page) {
    return {
      scannedAreas: [],
      surfaceEntries: [],
      hiddenStateSignals: [],
      collapsedSectionCandidates: [],
      tabCandidates: [],
      hiddenMenuCandidates: [],
      footerActions: [],
      conclusion: "Detail/edit page is not available, so no deep surface scan could be produced.",
    };
  }

  const scannedAreas = [
    "visible_action_controls",
    "form_labels_and_fields",
    "collapsed_sections",
    "tabs_and_grouping",
    "hidden_menu_triggers",
    "footer_actions",
  ];

  const buttonEntries = await page.locator("button, [role='button']").evaluateAll((elements) =>
    elements.map((element) => ({
      name:
        (element.textContent || "").replace(/\s+/g, " ").trim() ||
        element.getAttribute("aria-label") ||
        element.getAttribute("title") ||
        "",
      selectorHints: [
        element.tagName.toLowerCase(),
        element.getAttribute("type") || "",
        element.getAttribute("class") || "",
        element.getAttribute("aria-haspopup") || "",
      ].filter(Boolean),
      expanded: element.getAttribute("aria-expanded"),
      hasPopup: element.getAttribute("aria-haspopup"),
      area: element.closest("footer, .next-form-submit, .next-affix, .next-btn-group, .next-form-bottom-button")
        ? "footer_actions"
        : "main_surface",
    })),
  ).catch(() => [] as Array<{ name: string; selectorHints: string[]; expanded: string | null; hasPopup: string | null; area: string }>);
  const linkEntries = await page.locator("a").evaluateAll((elements) =>
    elements.map((element) => ({
      name:
        (element.textContent || "").replace(/\s+/g, " ").trim() ||
        element.getAttribute("aria-label") ||
        element.getAttribute("title") ||
        "",
      selectorHints: [
        element.tagName.toLowerCase(),
        element.getAttribute("href") || "",
        element.getAttribute("class") || "",
      ].filter(Boolean),
      area: element.closest("footer, .next-form-submit, .next-affix, .next-btn-group, .next-form-bottom-button")
        ? "footer_actions"
        : "main_surface",
    })),
  ).catch(() => [] as Array<{ name: string; selectorHints: string[]; area: string }>);
  const selectEntries = await page.locator("select, [role='combobox']").evaluateAll((elements) =>
    elements.map((element) => ({
      name:
        element.getAttribute("aria-label") ||
        element.getAttribute("name") ||
        element.getAttribute("placeholder") ||
        "",
      selectorHints: [
        element.tagName.toLowerCase(),
        element.getAttribute("name") || "",
        element.getAttribute("class") || "",
      ].filter(Boolean),
    })),
  ).catch(() => [] as Array<{ name: string; selectorHints: string[] }>);
  const inputEntries = await page.locator("input, textarea").evaluateAll((elements) =>
    elements.map((element) => ({
      name:
        element.getAttribute("aria-label") ||
        element.getAttribute("name") ||
        element.getAttribute("placeholder") ||
        "",
      type: element.getAttribute("type") || element.tagName.toLowerCase(),
      checked: (element as HTMLInputElement).checked === true,
      selectorHints: [
        element.tagName.toLowerCase(),
        element.getAttribute("type") || "",
        element.getAttribute("name") || "",
        element.getAttribute("class") || "",
      ].filter(Boolean),
    })),
  ).catch(() => [] as Array<{ name: string; type: string; checked: boolean; selectorHints: string[] }>);
  const radioLabels = await page.locator("label, .next-radio-label, .next-checkbox-label, .next-form-item-label").allInnerTexts().catch(() => []);
  const collapsedCandidates = dedupeTexts([
    ...(await page.locator("[aria-expanded='false']").allInnerTexts().catch(() => [])),
    ...(await page.locator("details summary, .next-collapse-panel .next-collapse-header, .next-collapse-title").allInnerTexts().catch(() => [])),
  ], 24);
  const tabCandidates = dedupeTexts([
    ...(await page.locator("[role='tab'], .next-tabs-tab, .next-tab").allInnerTexts().catch(() => [])),
  ], 24);
  const hiddenMenuCandidates = dedupeTexts([
    ...(await page.locator("[aria-haspopup='menu'], .next-dropdown-trigger, .next-menu-trigger").allInnerTexts().catch(() => [])),
    ...buttonEntries.filter((entry) => DETAIL_MORE_PATTERN.test(entry.name) || normalizeText(entry.hasPopup).toLowerCase() === "menu").map((entry) => entry.name),
    ...linkEntries.filter((entry) => DETAIL_MORE_PATTERN.test(entry.name)).map((entry) => entry.name),
  ], 24);
  const footerActions = dedupeTexts([
    ...buttonEntries.filter((entry) => entry.area === "footer_actions").map((entry) => entry.name),
    ...linkEntries.filter((entry) => entry.area === "footer_actions").map((entry) => entry.name),
  ], 20);

  const surfaceEntries = dedupeTexts([
    ...buttonEntries.map((entry) => entry.name),
    ...linkEntries.map((entry) => entry.name),
    ...selectEntries.map((entry) => entry.name),
    ...inputEntries.map((entry) => entry.name),
    ...radioLabels,
    ...collapsedCandidates,
    ...tabCandidates,
  ], 120).map((name) => {
    const buttonEntry = buttonEntries.find((entry) => entry.name === name);
    const linkEntry = linkEntries.find((entry) => entry.name === name);
    const selectEntry = selectEntries.find((entry) => entry.name === name);
    const inputEntry = inputEntries.find((entry) => entry.name === name);
    const isCollapsed = collapsedCandidates.includes(name);
    const isTab = tabCandidates.includes(name);
    const isMenu = hiddenMenuCandidates.includes(name);
    const controlType =
      isTab ? "tab"
      : isCollapsed ? "section_toggle"
      : isMenu ? "menu_item"
      : buttonEntry ? "button"
      : linkEntry ? "link"
      : selectEntry ? "select"
      : inputEntry?.type === "radio" ? "radio"
      : inputEntry?.type === "checkbox" ? "switch"
      : inputEntry ? "input"
      : "input";
    const area =
      isTab ? "tab_or_group"
      : isCollapsed ? "collapsed_section"
      : isMenu ? "hidden_menu_trigger"
      : buttonEntry?.area === "footer_actions" || linkEntry?.area === "footer_actions" ? "footer_actions"
      : selectEntry || inputEntry ? "form_surface"
      : "main_surface";
    const visibility =
      isCollapsed ? "collapsed"
      : isMenu ? "hidden_menu"
      : "visible";
    const selectorHints = dedupeTexts([
      ...(buttonEntry?.selectorHints ?? []),
      ...(linkEntry?.selectorHints ?? []),
      ...(selectEntry?.selectorHints ?? []),
      ...(inputEntry?.selectorHints ?? []),
      isCollapsed ? "[aria-expanded='false']" : null,
      isTab ? "[role='tab']" : null,
    ], 8);
    return {
      name,
      area,
      controlType,
      statusRelated: DETAIL_STATUS_PATTERN.test(name),
      visibility,
      selectorHints,
    } satisfies AlibabaWriteSampleDetailProbeReport["deepSurfaceScan"]["surfaceEntries"][number];
  });

  const hiddenStateSignals = dedupeTexts(surfaceEntries.filter((entry) => entry.statusRelated).map((entry) => entry.name), 24);
  const conclusion =
    hiddenStateSignals.length > 0
      ? "Detail/edit deep scan found status-like signals, but they still need to be separated from generic save-only controls."
      : "Detail/edit deep scan covered visible controls, collapsed triggers, tabs, hidden-menu triggers, and footer actions without finding a credible low-risk status toggle surface.";

  return {
    scannedAreas,
    surfaceEntries,
    hiddenStateSignals,
    collapsedSectionCandidates: collapsedCandidates,
    tabCandidates,
    hiddenMenuCandidates,
    footerActions,
    conclusion,
  };
}

function classifyDetailActionSurface(report: {
  detailSurface: AlibabaWriteSampleDetailProbeReport["detailSurface"];
  deepSurfaceScan: AlibabaWriteSampleDetailProbeReport["deepSurfaceScan"];
}): AlibabaWriteSampleDetailProbeReport["detailActionClassification"] {
  const lowRiskCandidates = dedupeTexts([
    ...report.detailSurface.actionMap
      .filter((entry) => entry.lowRiskCandidate && entry.supportsSingleProductStatusToggle)
      .flatMap((entry) => entry.visibleTexts),
    ...report.deepSurfaceScan.surfaceEntries
      .filter((entry) =>
        entry.statusRelated &&
        ["button", "link", "radio", "switch", "select", "menu_item"].includes(entry.controlType) &&
        !/(\u6570\u91cf|quantity|\u670d\u52a1|service|support|\u5e2e\u52a9|help)/i.test(entry.name),
      )
      .map((entry) => entry.name),
  ], 20);
  const suspectedStatusSignals = dedupeTexts([
    ...report.deepSurfaceScan.hiddenStateSignals,
    ...report.detailSurface.formSignals.filter((value) => DETAIL_STATUS_PATTERN.test(value)),
  ], 20);
  const saveOnlyActions = dedupeTexts(
    report.detailSurface.actionMap
      .filter((entry) => entry.category === "save_or_submit")
      .flatMap((entry) => entry.visibleTexts),
    20,
  );
  const highRiskActions = dedupeTexts(
    report.detailSurface.actionMap
      .filter((entry) => entry.category === "high_risk")
      .flatMap((entry) => entry.visibleTexts),
    20,
  );
  const auxiliaryActions = dedupeTexts([
    ...report.detailSurface.actionMap
      .filter((entry) => entry.category === "back_or_cancel" || entry.category === "not_low_risk")
      .flatMap((entry) => entry.visibleTexts),
    ...report.deepSurfaceScan.footerActions.filter((value) => !saveOnlyActions.includes(value) && !highRiskActions.includes(value)),
  ], 20);
  const unrelatedActions = dedupeTexts([
    ...report.deepSurfaceScan.surfaceEntries
      .filter((entry) =>
        !entry.statusRelated &&
        !lowRiskCandidates.includes(entry.name) &&
        !saveOnlyActions.includes(entry.name) &&
        !highRiskActions.includes(entry.name) &&
        !auxiliaryActions.includes(entry.name),
      )
      .map((entry) => entry.name),
  ], 20);
  return {
    lowRiskCandidates,
    suspectedStatusSignals,
    saveOnlyActions,
    highRiskActions,
    auxiliaryActions,
    unrelatedActions,
  };
}

function classifyDeepDetailBlocker(input: {
  authSignals: string[];
  permissionSignals: string[];
  locatorAvailable: boolean;
  sameItemNavigation: boolean;
  detailSurfaceAvailable: boolean;
  deepSurfaceScan: AlibabaWriteSampleDetailProbeReport["deepSurfaceScan"];
  detailActionClassification: AlibabaWriteSampleDetailProbeReport["detailActionClassification"];
  detailActionConclusion: AlibabaWriteSampleDetailProbeReport["detailActionConclusion"];
}): {
  blockerType: AlibabaWriteSampleDetailProbeReport["blockerType"];
  nextSuccessPath: AlibabaWriteTopologyNextPath;
} {
  if (input.authSignals.length > 0 || input.permissionSignals.length > 0) {
    return {
      blockerType: "permission_or_state_limited",
      nextSuccessPath: {
        recommendedSurface: "detail_page",
        locatorWork: "Restore seller auth/permission first, then rerun the same detail/edit probe.",
        preconditionToVerify: "List page is reachable without auth or permission blockers.",
        whyThisIsMinimal: "The current probe cannot trust any detail surface until the seller page is accessible.",
      },
    };
  }
  if (!input.locatorAvailable || !input.detailSurfaceAvailable) {
    return {
      blockerType: "detail_probe_incomplete",
      nextSuccessPath: {
        recommendedSurface: "detail_page",
        locatorWork: "Keep the same list-row edit entry stable and make sure the detail/edit page can be reopened on repeat probe.",
        preconditionToVerify: "One sampled row exposes a resolvable edit/detail control for the same product.",
        whyThisIsMinimal: "Without a stable entry and detail surface, the scan cannot produce trustworthy evidence.",
      },
    };
  }
  if (!input.sameItemNavigation) {
    return {
      blockerType: "same_item_navigation_unstable",
      nextSuccessPath: {
        recommendedSurface: "detail_page",
        locatorWork: "Harden the edit-entry navigation proof so the detail surface can be tied back to the same product.",
        preconditionToVerify: "Row identity signals match visible detail-page identity signals for one sampled product.",
        whyThisIsMinimal: "The next safest step is to prove same-item navigation before reasoning about any write control.",
      },
    };
  }
  if (input.detailActionConclusion.exists) {
    return {
      blockerType: "detail_probe_incomplete",
      nextSuccessPath: {
        recommendedSurface: "detail_page",
        locatorWork: "Convert the proven detail-page action surface into a dry-run readiness check for the same sampled product.",
        preconditionToVerify: "The same status control remains visible for the same product on repeat probe.",
        whyThisIsMinimal: "The surface is proven; the next step is only to validate dry-run readiness without expanding scope.",
      },
    };
  }
  if (input.detailActionClassification.saveOnlyActions.length > 0 && input.detailActionClassification.suspectedStatusSignals.length <= 0) {
    return {
      blockerType: "detail_save_only_without_state_signal",
      nextSuccessPath: {
        recommendedSurface: "detail_page",
        locatorWork: "Treat the current detail surface as save-only and stop short of dry-run until a real status field or hidden status action is found.",
        preconditionToVerify: "A repeat deep scan exposes something stronger than save/submit plus generic helper actions.",
        whyThisIsMinimal: "Save buttons alone do not prove a safe status toggle surface.",
      },
    };
  }
  return {
    blockerType: "scan_complete_no_low_risk_toggle_surface",
    nextSuccessPath: {
      recommendedSurface: "detail_page",
      locatorWork: "Formally converge the current detail surface as having no credible low-risk status toggle, unless one new status-specific field or hidden menu action appears.",
      preconditionToVerify: "A repeat deep scan surfaces a status-specific control that is more than a generic save/submit action.",
      whyThisIsMinimal: "Same-item navigation is already proven, and the remaining uncertainty has been reduced to whether any new status-specific control ever appears on this verified detail surface.",
    },
  };
}

function buildSameItemNavigationProof(input: {
  locator: AlibabaWriteStableEditEntryLocator | null;
  rowIdentitySignals: string[];
  detailUrl: string | null;
  detailTitle: string | null;
  detailIdentitySignals: string[];
}): AlibabaWriteSameItemNavigationProof {
  const detailJoined = [input.detailUrl, input.detailTitle, ...input.detailIdentitySignals].filter(Boolean).join(" ").toLowerCase();
  const matchReasons: string[] = [];
  if (input.locator?.rowKey && detailJoined.includes(input.locator.rowKey.toLowerCase())) {
    matchReasons.push(`detail_surface_contains_row_key:${input.locator.rowKey}`);
  }
  if (input.locator?.rowTitle && detailJoined.includes(input.locator.rowTitle.toLowerCase())) {
    matchReasons.push(`detail_surface_contains_row_title:${input.locator.rowTitle}`);
  }
  for (const signal of input.rowIdentitySignals) {
    if (signal && detailJoined.includes(signal.toLowerCase())) {
      matchReasons.push(`detail_surface_contains_identity_signal:${signal}`);
    }
  }

  return {
    listItemTitle: input.locator?.rowTitle ?? null,
    listItemKey: input.locator?.rowKey ?? null,
    listItemIdentitySignals: dedupeTexts(input.rowIdentitySignals, 12),
    detailUrl: input.detailUrl,
    detailTitle: input.detailTitle,
    detailIdentitySignals: dedupeTexts(input.detailIdentitySignals, 12),
    matchReasons: dedupeTexts(matchReasons, 12),
    sameItemNavigation: matchReasons.length > 0,
  };
}

async function probeRowMenuSurface(page: SessionPage, row: AlibabaWriteSampleRowDiagnostic | null): Promise<{
  menuTriggerTexts: string[];
  menuItemTexts: string[];
  selectorHints: string[];
  evidence: string;
}> {
  if (!row) {
    return {
      menuTriggerTexts: [],
      menuItemTexts: [],
      selectorHints: [],
      evidence: "No single-item row with visible actions was found for menu probing.",
    };
  }

  const match = await findMatchingRowLocator(page, row.rowTitle);
  if (!match) {
    return {
      menuTriggerTexts: [],
      menuItemTexts: [],
      selectorHints: [],
      evidence: "Row locator could not be resolved on the current page snapshot.",
    };
  }

  const context = match.frameUrl
    ? page.frames().find((frame) => normalizeText(frame.url()) === normalizeText(match.frameUrl))
    : page.mainFrame();
  if (!context) {
    return {
      menuTriggerTexts: [],
      menuItemTexts: [],
      selectorHints: [],
      evidence: "Resolved row frame is no longer available.",
    };
  }

  const rowLocator = context.locator(match.selector).filter({ hasText: row.rowTitle }).first();
  const menuCandidates = rowLocator.locator("[aria-haspopup='menu'], .next-dropdown-trigger, .next-menu-trigger, button, a");
  const count = await menuCandidates.count().catch(() => 0);
  const triggerTexts: string[] = [];
  let triggerIndex = -1;

  for (let i = 0; i < count; i += 1) {
    const trigger = menuCandidates.nth(i);
    const text = normalizeText(await trigger.innerText().catch(() => ""));
    const ariaHasPopup = normalizeText(await trigger.getAttribute("aria-haspopup").catch(() => ""));
    if (text) triggerTexts.push(text);
    if (
      triggerIndex < 0 &&
      (/more|更多|操作/i.test(text) || ariaHasPopup.toLowerCase() === "menu")
    ) {
      triggerIndex = i;
    }
  }

  if (triggerIndex < 0) {
    return {
      menuTriggerTexts: dedupeTexts(triggerTexts),
      menuItemTexts: [],
      selectorHints: [match.selector],
      evidence: "No row-level menu trigger (more/menu) was found on the sampled single-item row.",
    };
  }

  const trigger = menuCandidates.nth(triggerIndex);
  await trigger.click({ timeout: 3000 }).catch(() => undefined);
  await page.waitForTimeout(800);
  const menuItemTexts = dedupeTexts(
    await page.locator("[role='menuitem'], .next-menu-item, .next-overlay-wrapper li, .next-overlay-inner li").allInnerTexts().catch(() => []),
    30,
  );
  await page.keyboard.press("Escape").catch(() => undefined);

  return {
    menuTriggerTexts: dedupeTexts(triggerTexts),
    menuItemTexts,
    selectorHints: [match.selector, "[aria-haspopup='menu']", "[role='menuitem']", ".next-menu-item"],
    evidence: menuItemTexts.length > 0
      ? "Opened a row-level menu trigger and collected menu items from the overlay."
      : "A possible row-level menu trigger exists, but no menu items were collected from the overlay.",
  };
}

async function probeDetailSurface(page: SessionPage, row: AlibabaWriteSampleRowDiagnostic | null): Promise<{
  detailEntryTexts: string[];
  detailPageActions: string[];
  detailUrl: string | null;
  evidence: string;
}> {
  if (!row) {
    return {
      detailEntryTexts: [],
      detailPageActions: [],
      detailUrl: null,
      evidence: "No single-item row was available for detail-entry probing.",
    };
  }

  const match = await findMatchingRowLocator(page, row.rowTitle);
  if (!match) {
    return {
      detailEntryTexts: [],
      detailPageActions: [],
      detailUrl: null,
      evidence: "Row locator could not be resolved for detail probing.",
    };
  }

  const context = match.frameUrl
    ? page.frames().find((frame) => normalizeText(frame.url()) === normalizeText(match.frameUrl))
    : page.mainFrame();
  if (!context) {
    return {
      detailEntryTexts: [],
      detailPageActions: [],
      detailUrl: null,
      evidence: "Resolved row frame is no longer available for detail probing.",
    };
  }

  const rowLocator = context.locator(match.selector).filter({ hasText: row.rowTitle }).first();
  const links = rowLocator.locator("a, button, [role='button']");
  const count = await links.count().catch(() => 0);
  let detailUrl: string | null = null;
  const detailEntryTexts: string[] = [];

  for (let i = 0; i < count; i += 1) {
    const item = links.nth(i);
    const text = normalizeText(await item.innerText().catch(() => ""));
    if (text) detailEntryTexts.push(text);
    const href = normalizeText(await item.getAttribute("href").catch(() => ""));
    if (!detailUrl && (/edit|detail|view|编辑|详情|查看/i.test(text) || /edit|detail|product/i.test(href))) {
      detailUrl = href
        ? new URL(href, page.url()).toString()
        : null;
    }
  }

  if (!detailUrl) {
    return {
      detailEntryTexts: dedupeTexts(detailEntryTexts),
      detailPageActions: [],
      detailUrl: null,
      evidence: "No navigable detail/edit link was found on the sampled single-item row.",
    };
  }

  const detailPage = await page.context().newPage();
  try {
    await detailPage.goto(detailUrl, { waitUntil: "domcontentloaded" });
    await detailPage.waitForTimeout(1500);
    const detailPageActions = dedupeTexts(
      await detailPage.locator("button, a, [role='button']").allInnerTexts().catch(() => []),
      30,
    );
    return {
      detailEntryTexts: dedupeTexts(detailEntryTexts),
      detailPageActions,
      detailUrl,
      evidence: detailPageActions.length > 0
        ? "Opened a product detail/edit surface in a separate page and collected visible action labels."
        : "Navigated to a detail/edit surface, but no action labels were collected from the page.",
    };
  } finally {
    await detailPage.close().catch(() => undefined);
  }
}

function refreshContractFromTopology(
  base: AlibabaWriteActionCandidateContract,
  existence: AlibabaWriteSingleItemActionExistenceProof,
  nextPath: AlibabaWriteTopologyNextPath,
): AlibabaWriteActionCandidateContract {
  if (existence.discoveredSurface === "row_inline") {
    return {
      ...base,
      preconditions: [
        "List page shows a real single-item row with an inline status toggle.",
        "The target row is not a global toolbar or batch-action row.",
        "Dry-run confirms execution_ready before human confirmation.",
      ],
      expectedPageSignals: ["Inline row action flips the product status signal on the same list page."],
    };
  }

  if (existence.discoveredSurface === "row_more_menu") {
    return {
      ...base,
      preconditions: [
        "List page shows a real single-item row with a row-level more/menu trigger.",
        "Menu probing confirms the status toggle is inside the row menu.",
        "Dry-run confirms execution_ready before human confirmation.",
      ],
      expectedPageSignals: ["Menu item reveals a row-level status toggle without entering a different module."],
    };
  }

  if (existence.discoveredSurface === "detail_page") {
    return {
      ...base,
      preconditions: [
        "List page provides a navigable single-item detail/edit entry.",
        "The detail page visibly exposes the single-product status toggle.",
        "Dry-run confirms execution_ready before human confirmation on the detail surface.",
      ],
      expectedPageSignals: ["Detail page status control changes the same product and can be read back after navigation."],
      requiredReadonlyEvidence: [...base.requiredReadonlyEvidence, "Detail page action snapshot before execution."],
    };
  }

  return {
    ...base,
    preconditions: [
      "Do not assume the list page can execute the action directly.",
      `Next probe surface: ${nextPath.recommendedSurface}.`,
      `Required precondition: ${nextPath.preconditionToVerify}`,
    ],
    expectedPageSignals: [`Current surface is not execution-ready. Next path: ${nextPath.locatorWork}`],
  };
}

function renderTopologyReport(report: AlibabaWriteSampleTopologyReport): string {
  const surfaceLines = report.actionSurfaceMap.map((surface, index) => [
    `${index + 1}. ${surface.surfaceKind}`,
    `   area: ${surface.area}`,
    `   texts: ${surface.visibleTexts.join(" | ") || "N/A"}`,
    `   selectors: ${surface.selectorHints.join(" | ") || "N/A"}`,
    `   singleItem: ${surface.singleItemScope}`,
    `   suitable: ${surface.suitableForLowRiskSample}`,
    `   confidence: ${surface.confidence}`,
    `   evidence: ${surface.evidence}`,
  ].join("\n"));

  return [
    `# ${report.moduleName} Action Surface Map`,
    `- actionName: ${report.actionName}`,
    `- targetUrl: ${report.targetUrl}`,
    `- finalUrl: ${report.finalUrl ?? "N/A"}`,
    `- pageTitle: ${report.pageTitle ?? "N/A"}`,
    `- pageType: ${report.pageType}`,
    `- blockerType: ${report.blockerType}`,
    `- singleItemToggleExists: ${report.singleItemActionExistence.exists}`,
    `- discoveredSurface: ${report.singleItemActionExistence.discoveredSurface}`,
    `- conclusion: ${report.singleItemActionExistence.conclusion}`,
    `- nextSuccessSurface: ${report.nextSuccessPath.recommendedSurface}`,
    `- nextSuccessLocatorWork: ${report.nextSuccessPath.locatorWork}`,
    "",
    "## Action Surface Map",
    ...(surfaceLines.length > 0 ? surfaceLines : ["N/A"]),
    "",
    "## Single-item Existence Proof",
    `- blocker: ${report.singleItemActionExistence.blockerType}`,
    `- evidence: ${report.singleItemActionExistence.evidence.join(" | ") || "N/A"}`,
    "",
    "## Refreshed Contract",
    `- preconditions: ${report.refreshedContract.preconditions.join(" | ")}`,
    `- expectedPageSignals: ${report.refreshedContract.expectedPageSignals.join(" | ")}`,
    "",
    `- readonlyNotice: ${report.readonlyNotice}`,
  ].join("\n");
}

function refreshContractFromDetailProbe(
  base: AlibabaWriteActionCandidateContract,
  report: AlibabaWriteSampleDetailProbeReport,
): AlibabaWriteActionCandidateContract {
  if (report.detailActionConclusion.exists) {
    return {
      ...base,
      preconditions: [
        "List page exposes a stable row-level edit entry for one product.",
        "Readonly probe proves navigation reaches the same product detail/edit surface.",
        "Detail/edit surface exposes a credible single-product status control.",
        "Dry-run must confirm execution-ready on the detail/edit surface before human confirmation.",
      ],
      expectedPageSignals: [
        "The same product can be located before and after navigation.",
        "The detail/edit surface shows the status control needed for single_product_status_toggle.",
      ],
      requiredReadonlyEvidence: [...base.requiredReadonlyEvidence, "Same-item navigation proof.", "Detail/edit action surface snapshot."],
    };
  }

  if (report.sameItemNavigation.sameItemNavigation) {
    return {
      ...base,
      preconditions: [
        "List page edit entry is stable for one sampled product.",
        "Same-item navigation has been proven.",
        "Do not execute until a credible detail-page status control is found.",
        `Current deep blocker: ${report.blockerType}.`,
      ],
      expectedPageSignals: [
        "Current detail/edit surface is still readonly-only.",
        `Deep scan conclusion: ${report.deepSurfaceScan.conclusion}`,
        `Next path: ${report.nextSuccessPath.locatorWork}`,
      ],
      requiredReadonlyEvidence: [
        ...base.requiredReadonlyEvidence,
        "Same-item navigation proof.",
        "Detail/edit deep surface scan.",
        "Refined blocker classification bound to evidence.",
      ],
    };
  }

  return {
    ...base,
    preconditions: [
      "Do not assume the current edit entry reliably reaches the same product detail/edit page.",
      `Required precondition: ${report.nextSuccessPath.preconditionToVerify}`,
    ],
    expectedPageSignals: [`Next path: ${report.nextSuccessPath.locatorWork}`],
  };
}

function renderDetailProbeReport(report: AlibabaWriteSampleDetailProbeReport): string {
  const locator = report.editEntryLocator;
  const locatorBlock = locator
    ? [
        `- rowTitle: ${locator.rowTitle}`,
        `- rowKey: ${locator.rowKey ?? "N/A"}`,
        `- rowSelector: ${locator.rowSelector ?? "N/A"}`,
        `- frameUrl: ${locator.frameUrl ?? "main"}`,
        `- controlText: ${locator.controlText ?? "N/A"}`,
        `- controlHref: ${locator.controlHref ?? "N/A"}`,
        `- locatorStrategy: ${locator.locatorStrategy}`,
        `- stabilityReason: ${locator.stabilityReason}`,
      ].join("\n")
    : "- No stable edit entry locator was resolved.";
  const actionLines = report.detailSurface.actionMap.map((entry, index) => [
    `${index + 1}. ${entry.category}`,
    `   texts: ${entry.visibleTexts.join(" | ") || "N/A"}`,
    `   area: ${entry.area}`,
    `   selectors: ${entry.selectorHints.join(" | ") || "N/A"}`,
    `   lowRiskCandidate: ${entry.lowRiskCandidate}`,
    `   supportsSingleProductStatusToggle: ${entry.supportsSingleProductStatusToggle}`,
  ].join("\n"));
  const deepSurfaceLines = report.deepSurfaceScan.surfaceEntries.map((entry, index) => [
    `${index + 1}. ${entry.name}`,
    `   area: ${entry.area}`,
    `   controlType: ${entry.controlType}`,
    `   statusRelated: ${entry.statusRelated}`,
    `   visibility: ${entry.visibility}`,
    `   selectors: ${entry.selectorHints.join(" | ") || "N/A"}`,
  ].join("\n"));

  return [
    `# ${report.moduleName} Detail/Edit Probe`,
    `- actionName: ${report.actionName}`,
    `- targetUrl: ${report.targetUrl}`,
    `- listFinalUrl: ${report.listFinalUrl ?? "N/A"}`,
    `- pageTitle: ${report.pageTitle ?? "N/A"}`,
    `- blockerType: ${report.blockerType}`,
    "",
    "## Stable Edit Entry Locator",
    locatorBlock,
    "",
    "## Same-item Navigation Proof",
    `- sameItemNavigation: ${report.sameItemNavigation.sameItemNavigation}`,
    `- listItemTitle: ${report.sameItemNavigation.listItemTitle ?? "N/A"}`,
    `- listItemKey: ${report.sameItemNavigation.listItemKey ?? "N/A"}`,
    `- listItemIdentitySignals: ${report.sameItemNavigation.listItemIdentitySignals.join(" | ") || "N/A"}`,
    `- detailUrl: ${report.sameItemNavigation.detailUrl ?? "N/A"}`,
    `- detailTitle: ${report.sameItemNavigation.detailTitle ?? "N/A"}`,
    `- detailIdentitySignals: ${report.sameItemNavigation.detailIdentitySignals.join(" | ") || "N/A"}`,
    `- matchReasons: ${report.sameItemNavigation.matchReasons.join(" | ") || "N/A"}`,
    "",
    "## Detail/Edit Action Surface",
    `- navigationMode: ${report.detailSurface.navigationMode}`,
    `- available: ${report.detailSurface.available}`,
    `- detailFinalUrl: ${report.detailSurface.finalUrl ?? "N/A"}`,
    `- detailPageTitle: ${report.detailSurface.pageTitle ?? "N/A"}`,
    `- formSignals: ${report.detailSurface.formSignals.join(" | ") || "N/A"}`,
    `- rawActionTexts: ${report.detailSurface.rawActionTexts.join(" | ") || "N/A"}`,
    ...(actionLines.length > 0 ? ["", ...actionLines] : ["", "N/A"]),
    "",
    "## Detail-page Deep Surface Scan",
    `- scannedAreas: ${report.deepSurfaceScan.scannedAreas.join(" | ") || "N/A"}`,
    `- hiddenStateSignals: ${report.deepSurfaceScan.hiddenStateSignals.join(" | ") || "N/A"}`,
    `- collapsedSectionCandidates: ${report.deepSurfaceScan.collapsedSectionCandidates.join(" | ") || "N/A"}`,
    `- tabCandidates: ${report.deepSurfaceScan.tabCandidates.join(" | ") || "N/A"}`,
    `- hiddenMenuCandidates: ${report.deepSurfaceScan.hiddenMenuCandidates.join(" | ") || "N/A"}`,
    `- footerActions: ${report.deepSurfaceScan.footerActions.join(" | ") || "N/A"}`,
    `- conclusion: ${report.deepSurfaceScan.conclusion}`,
    ...(deepSurfaceLines.length > 0 ? ["", ...deepSurfaceLines] : ["", "N/A"]),
    "",
    "## Hidden State Signal Discovery",
    `- suspectedStatusSignals: ${report.detailActionClassification.suspectedStatusSignals.join(" | ") || "N/A"}`,
    `- lowRiskCandidates: ${report.detailActionClassification.lowRiskCandidates.join(" | ") || "N/A"}`,
    `- saveOnlyActions: ${report.detailActionClassification.saveOnlyActions.join(" | ") || "N/A"}`,
    "",
    "## Detail Action Classification Refinement",
    `- highRiskActions: ${report.detailActionClassification.highRiskActions.join(" | ") || "N/A"}`,
    `- auxiliaryActions: ${report.detailActionClassification.auxiliaryActions.join(" | ") || "N/A"}`,
    `- unrelatedActions: ${report.detailActionClassification.unrelatedActions.join(" | ") || "N/A"}`,
    "",
    "## Detail-page Existence Conclusion",
    `- exists: ${report.detailActionConclusion.exists}`,
    `- kind: ${report.detailActionConclusion.kind}`,
    `- conclusion: ${report.detailActionConclusion.conclusion}`,
    `- evidence: ${report.detailActionConclusion.evidence.join(" | ") || "N/A"}`,
    "",
    "## Refreshed Contract",
    `- preconditions: ${report.refreshedContract.preconditions.join(" | ")}`,
    `- expectedPageSignals: ${report.refreshedContract.expectedPageSignals.join(" | ")}`,
    "",
    "## Next Success Path",
    `- recommendedSurface: ${report.nextSuccessPath.recommendedSurface}`,
    `- locatorWork: ${report.nextSuccessPath.locatorWork}`,
    `- preconditionToVerify: ${report.nextSuccessPath.preconditionToVerify}`,
    `- whyThisIsMinimal: ${report.nextSuccessPath.whyThisIsMinimal}`,
    "",
    `- readonlyNotice: ${report.readonlyNotice}`,
  ].join("\n");
}

function classifyBlockingType(input: {
  authSignals: string[];
  permissionSignals: string[];
  pageType: "list" | "unknown";
  rowCount: number;
  candidateCount: number;
  hasExpectedPostSignal: boolean;
}): AlibabaWriteSampleBlockingType {
  if (input.authSignals.length > 0) return "page_auth_or_login";
  if (input.permissionSignals.length > 0) return "page_permission_blocked";
  if (input.pageType !== "list") return "selector_rule_insufficient";
  if (input.rowCount <= 0) return "no_executable_target";
  if (input.candidateCount <= 0) return "action_label_mapping_issue";
  if (!input.hasExpectedPostSignal) return "verification_signal_insufficient";
  return "no_executable_target";
}

function blockerFix(type: AlibabaWriteSampleBlockingType): string {
  if (type === "page_auth_or_login") return "Refresh seller login in the same profile, then rerun dry-run.";
  if (type === "page_permission_blocked") return "Use a seller account with product operation permission.";
  if (type === "selector_rule_insufficient") return "Update selector rules based on current snapshot evidence.";
  if (type === "action_label_mapping_issue") return "Extend low-risk action label mapping for current page wording.";
  if (type === "verification_signal_insufficient") return "Add post-action signal mapping for this action label.";
  return "Wait for a row that contains a low-risk single-item action.";
}

function blockerNextPath(type: AlibabaWriteSampleBlockingType): string {
  if (type === "no_executable_target") return "Once one row has low-risk action, rerun dry-run then execute.";
  if (type === "page_auth_or_login") return "Relogin and rerun dry-run until executionReady=true.";
  if (type === "selector_rule_insufficient") return "Patch selectors and rerun dry-run.";
  if (type === "action_label_mapping_issue") return "Patch label mapping and rerun dry-run.";
  if (type === "verification_signal_insufficient") return "Patch expected post-action signals then rerun.";
  return "Switch account permission and rerun dry-run.";
}

function classifyTopologyBlocker(input: {
  authSignals: string[];
  permissionSignals: string[];
  rowDiagnostics: AlibabaWriteSampleRowDiagnostic[];
  menuItemTexts: string[];
  detailPageActions: string[];
}): AlibabaWriteSampleTopologyReport["blockerType"] {
  if (input.permissionSignals.length > 0) return "permission_limited";

  const nonToolbarRows = input.rowDiagnostics.filter((row) => !row.exclusionReasons.includes("global_toolbar_row_not_single_item"));
  const rowWithAnyAction = nonToolbarRows.find((row) => row.actions.length > 0);
  const rowWithEditOnly = nonToolbarRows.find((row) => hasEditOrDetailEntry(row));
  const menuHasToggle = input.menuItemTexts.some((text) => ACTION_PATTERN.test(text) && !FORBIDDEN_PATTERN.test(text));
  const detailHasToggle = input.detailPageActions.some((text) => ACTION_PATTERN.test(text) && !FORBIDDEN_PATTERN.test(text));

  if (input.authSignals.length > 0) return "permission_limited";
  if (menuHasToggle) return "menu_probe_needed";
  if (detailHasToggle || rowWithEditOnly) return "detail_page_probe_needed";
  if (rowWithAnyAction) return "action_label_mapping_issue";
  return "row_action_missing";
}

function buildTopologyNextPath(blockerType: AlibabaWriteSampleTopologyReport["blockerType"]): AlibabaWriteTopologyNextPath {
  if (blockerType === "menu_probe_needed") {
    return {
      recommendedSurface: "list_more_menu",
      locatorWork: "Probe row-level more/menu trigger and map overlay menu items to the status toggle.",
      preconditionToVerify: "A sampled single-item row exposes a menu trigger with stable overlay items.",
      whyThisIsMinimal: "It stays on the list page and only adds one missing surface probe.",
    };
  }
  if (blockerType === "detail_page_probe_needed") {
    return {
      recommendedSurface: "detail_page",
      locatorWork: "Follow the single-item edit/detail entry and map the detail-page status toggle.",
      preconditionToVerify: "A sampled single-item row exposes a stable detail/edit entry for the same product.",
      whyThisIsMinimal: "The list surface does not expose a trustworthy toggle, so the next closest surface is the product detail page.",
    };
  }
  return {
    recommendedSurface: "list_inline",
    locatorWork: "Harden row-level selectors and verify whether any real single-item inline toggle exists.",
    preconditionToVerify: "A sampled non-toolbar row exposes a visible status control that belongs to one product only.",
    whyThisIsMinimal: "It keeps execution on the current list page and first proves whether a direct single-item action exists at all.",
  };
}

function renderDryRun(report: AlibabaWriteSampleDryRunReport): string {
  const excluded = report.candidateRows
    .filter((row) => row.exclusionReasons.length > 0)
    .slice(0, 10)
    .map((row, index) =>
      [
        `${index + 1}. ${row.rowTitle || "N/A"}`,
        `   selector: ${row.selector}`,
        `   frameUrl: ${row.frameUrl ?? "main"}`,
        `   actions: ${row.actions.join(" | ") || "N/A"}`,
        `   exclusion: ${row.exclusionReasons.join(" | ") || "N/A"}`,
      ].join("\n"),
    )
    .join("\n");
  return [
    `# ${report.moduleName} Low-risk Write Dry-run`,
    `- status: ${report.status}`,
    `- executionReady: ${report.executionReady}`,
    `- targetUrl: ${report.targetUrl}`,
    `- finalUrl: ${report.finalUrl ?? "N/A"}`,
    `- pageTitle: ${report.pageTitle ?? "N/A"}`,
    `- pageType: ${report.pageType}`,
    `- recordCount: ${report.recordCount}`,
    `- candidateTargetCount: ${report.diagnostics.candidateTargetCount}`,
    `- targetObject: ${report.targetObject ? `${report.targetObject.rowTitle} / ${report.targetObject.actionLabel}` : "N/A"}`,
    `- preActionStateSignal: ${report.preActionStateSignal ?? "N/A"}`,
    `- expectedPostActionSignals: ${report.expectedPostActionSignals.join(" | ") || "N/A"}`,
    `- visibleActionLabels: ${report.diagnostics.visibleActionLabels.join(" | ") || "N/A"}`,
    `- executableReason: ${report.executableReason}`,
    `- missingConditions: ${report.missingConditions.join(" | ") || "N/A"}`,
    `- blockingType: ${report.diagnostics.blockingType ?? "N/A"}`,
    `- blockerPath: ${report.blockerPath ?? "N/A"}`,
    `- confirmationCode: ${report.confirmationCode ?? "N/A"}`,
    "",
    "## Excluded Candidates",
    excluded || "N/A",
    "",
    `- readonlyNotice: ${report.readonlyNotice}`,
  ].join("\n");
}

function renderExecution(report: AlibabaWriteSampleExecutionReport): string {
  return [
    `# ${report.moduleName} Low-risk Write Execution`,
    `- status: ${report.status}`,
    `- dryRunManifestPath: ${report.dryRunManifestPath}`,
    `- confirmationAccepted: ${report.confirmationAccepted}`,
    `- executionMessage: ${report.executionMessage}`,
    `- preActionStatus: ${report.stateComparison.preActionStatus ?? "N/A"}`,
    `- expectedSignals: ${report.stateComparison.expectedSignals.join(" | ") || "N/A"}`,
    `- postActionStatus: ${report.stateComparison.postActionStatus ?? "N/A"}`,
    `- postActionMatchedExpectedSignal: ${report.postActionReadback.matchedExpectedSignal}`,
    `- matchedSignals: ${report.postActionReadback.matchedSignals.join(" | ") || "N/A"}`,
    `- finalConclusion: ${report.finalConclusion}`,
  ].join("\n");
}

function outcomeConclusion(status: AlibabaWriteSampleExecutionReport["status"]): string {
  if (status === "execution_succeeded") return "Single low-risk action executed and verified by readonly readback.";
  if (status === "verification_failed") return "Click happened but post-action readonly readback did not match expectation.";
  if (status === "user_not_confirmed") return "Execution blocked by human confirmation gate.";
  if (status === "precheck_failed") return "Execution blocked because dry-run preconditions were not satisfied.";
  return "Execution failed before post-action verification.";
}

export async function executeAlibabaLowRiskWriteTopology(
  config: BrainConfig,
  options: { profileId?: string; accountId?: string; targetUrl?: string } = {},
): Promise<{ report: AlibabaWriteSampleTopologyReport; reportJsonPath: string; reportMarkdownPath: string; manifestPath: string }> {
  const profileId = options.profileId?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = options.accountId?.trim() || undefined;
  const targetUrl = options.targetUrl?.trim() || DEFAULT_ALIBABA_PRODUCT_LIST_URL;
  const readiness = await buildAlibabaLoginReadinessReport(config, { profileId, accountId, targetUrl });
  const baseContract = buildContract();

  if (readiness.readiness !== "ready") {
    const report: AlibabaWriteSampleTopologyReport = {
      generatedAt: new Date().toISOString(),
      moduleName: MODULE_NAME,
      actionName: "single_product_status_toggle",
      targetUrl,
      finalUrl: null,
      pageTitle: null,
      pageType: "unknown",
      listSignals: [],
      actionSurfaceMap: [],
      singleItemActionExistence: {
        actionName: "single_product_status_toggle",
        exists: false,
        discoveredSurface: "none",
        conclusion: "Seller profile is not ready, so the action surface cannot be mapped yet.",
        blockerType: "permission_or_state_limited",
        evidence: [readiness.recommendedNextStep],
      },
      blockerType: "permission_limited",
      refreshedContract: refreshContractFromTopology(baseContract, {
        actionName: "single_product_status_toggle",
        exists: false,
        discoveredSurface: "none",
        conclusion: "Seller profile is not ready, so the action surface cannot be mapped yet.",
        blockerType: "permission_or_state_limited",
        evidence: [readiness.recommendedNextStep],
      }, buildTopologyNextPath("permission_limited")),
      nextSuccessPath: buildTopologyNextPath("permission_limited"),
      evidencePaths: [],
      readonlyNotice: "Topology probing is readonly only; no write actions were executed.",
    };

    const baseName = `alibaba-write-sample-topology-${Date.now()}`;
    const { jsonPath, markdownPath } = await writeJsonAndMarkdown(config.app.reportsDir, baseName, report, renderTopologyReport(report));
    const manifestPath = path.join(config.app.reportsDir, `alibaba-write-sample-topology-manifest-${Date.now()}.json`);
    const manifest: AlibabaWriteTopologyRunManifest = {
      generatedAt: report.generatedAt,
      runKind: "topology",
      moduleName: report.moduleName,
      actionName: report.actionName,
      status: "blocked",
      summary: report.singleItemActionExistence.conclusion,
      reportJsonPath: jsonPath,
      reportMarkdownPath: markdownPath,
      evidencePaths: [jsonPath, markdownPath],
    };
    await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), "utf8");
    await refreshAlibabaLowRiskWriteConclusionStateIfReady(config);
    return { report, reportJsonPath: jsonPath, reportMarkdownPath: markdownPath, manifestPath };
  }

  const session = await launchBrowserSession({
    executablePath: config.browser.executablePath,
    channel: config.browser.channel,
    headless: config.browser.headless,
    slowMoMs: config.browser.slowMoMs,
    timeoutMs: config.browser.timeoutMs,
    profilesDir: config.browser.profilesDir,
    defaultProfileId: config.browser.defaultProfileId,
    defaultAccountId: config.browser.defaultAccountId,
    persistProfile: true,
    reuseCookies: true,
    storageStatePath: config.browser.storageStatePath,
    sessionConfig: { profileId, accountId, persistProfile: true, reuseCookies: true },
  });

  try {
    await session.page.goto(targetUrl, { waitUntil: "domcontentloaded" });
    await session.page.waitForTimeout(3500);
    const finalUrl = session.page.url() || null;
    const pageTitle = await session.page.title().catch(() => null);
    const artifacts = await captureArtifacts(config.app.reportsDir, `alibaba-write-sample-topology-snapshot-${Date.now()}`, session.page);
    const snapshotText = artifacts.snapshotText;
    const authSignals = AUTH_PATTERN.filter((p) => p.test(finalUrl ?? "") || p.test(pageTitle ?? "") || p.test(snapshotText)).map((p) => p.toString());
    const permissionSignals = PERMISSION_PATTERN.filter((p) => p.test(finalUrl ?? "") || p.test(pageTitle ?? "") || p.test(snapshotText)).map((p) => p.toString());
    const rows = authSignals.length > 0 ? [] : await collectRowObservations(session.page);
    const rowDiagnostics = buildRowDiagnostics(rows);
    const listSignals = await collectListSignals(session.page);
    const pageType = inferPageType(finalUrl, listSignals, rows.length);

    const toolbarRows = rowDiagnostics.filter((row) => row.exclusionReasons.includes("global_toolbar_row_not_single_item"));
    const singleItemRows = rowDiagnostics.filter((row) => !row.exclusionReasons.includes("global_toolbar_row_not_single_item"));
    const rowInlineCandidate = singleItemRows.find((row) => Boolean(row.matchedLowRiskAction)) ?? null;
    const menuProbeRow = singleItemRows.find((row) => row.actions.length > 0) ?? null;
    const detailProbeRow = singleItemRows.find((row) => hasEditOrDetailEntry(row)) ?? menuProbeRow ?? null;
    const menuProbe = await probeRowMenuSurface(session.page, menuProbeRow);
    const detailProbe = await probeDetailSurface(session.page, detailProbeRow);

    const globalToolbarActions = dedupeTexts(toolbarRows.flatMap((row) => row.actions));
    const rowInlineActions = dedupeTexts(singleItemRows.flatMap((row) => row.actions));
    const batchActions = dedupeTexts(globalToolbarActions.filter((action) => FORBIDDEN_PATTERN.test(action) || /batch|批量/i.test(action)));
    const notLowRiskActions = dedupeTexts(
      [...globalToolbarActions, ...rowInlineActions].filter((action) => FORBIDDEN_PATTERN.test(action) || /delete|删除|price|改价|batch|批量/i.test(action)),
    );

    const actionSurfaceCandidates = [
      {
        surfaceKind: "global_toolbar",
        area: "Product list global toolbar",
        visibleTexts: globalToolbarActions,
        selectorHints: ["[role='row']", ".next-table", ".next-pagination"],
        singleItemScope: false,
        suitableForLowRiskSample: false,
        confidence: toolbarRows.length > 0 ? "high" : "low",
        evidence: toolbarRows.length > 0
          ? "Toolbar rows were detected and explicitly excluded from single-item targeting."
          : "No dedicated toolbar row was resolved from the current snapshot.",
      },
      {
        surfaceKind: "row_inline",
        area: "Visible non-toolbar product rows",
        visibleTexts: rowInlineActions,
        selectorHints: dedupeTexts(singleItemRows.map((row) => row.selector)),
        singleItemScope: true,
        suitableForLowRiskSample: Boolean(rowInlineCandidate),
        confidence: singleItemRows.length > 0 ? "high" : "low",
        evidence: rowInlineCandidate
          ? `A non-toolbar row exposes a direct low-risk action: ${rowInlineCandidate.matchedLowRiskAction}.`
          : "Sampled non-toolbar rows do not expose a trustworthy inline single-item toggle.",
      },
      {
        surfaceKind: "row_more_menu",
        area: "Row-level more/menu trigger",
        visibleTexts: dedupeTexts([...menuProbe.menuTriggerTexts, ...menuProbe.menuItemTexts]),
        selectorHints: menuProbe.selectorHints,
        singleItemScope: true,
        suitableForLowRiskSample: menuProbe.menuItemTexts.some((text) => ACTION_PATTERN.test(text) && !FORBIDDEN_PATTERN.test(text)),
        confidence: menuProbe.menuItemTexts.length > 0 ? "medium" : "low",
        evidence: menuProbe.evidence,
      },
      {
        surfaceKind: "detail_entry",
        area: "List row detail/edit entry",
        visibleTexts: detailProbe.detailEntryTexts,
        selectorHints: ["a", "button", "[role='button']"],
        singleItemScope: true,
        suitableForLowRiskSample: Boolean(detailProbe.detailUrl),
        confidence: detailProbe.detailUrl ? "medium" : "low",
        evidence: detailProbe.evidence,
      },
      {
        surfaceKind: "detail_page_action",
        area: "Product detail or edit page",
        visibleTexts: detailProbe.detailPageActions,
        selectorHints: ["button", "a", "[role='button']"],
        singleItemScope: true,
        suitableForLowRiskSample: detailProbe.detailPageActions.some((text) => ACTION_PATTERN.test(text) && !FORBIDDEN_PATTERN.test(text)),
        confidence: detailProbe.detailPageActions.length > 0 ? "medium" : "low",
        evidence: detailProbe.detailUrl
          ? `Detail page was opened for inspection: ${detailProbe.detailUrl}`
          : "No detail page was opened because no stable detail entry was found.",
      },
      {
        surfaceKind: "batch_action",
        area: "Batch/global action cluster",
        visibleTexts: batchActions,
        selectorHints: ["toolbar", "batch-action", "button"],
        singleItemScope: false,
        suitableForLowRiskSample: false,
        confidence: batchActions.length > 0 ? "high" : "low",
        evidence: batchActions.length > 0
          ? "Batch-style actions are visible and excluded from the single-item sample contract."
          : "No explicit batch action label was sampled.",
      },
      {
        surfaceKind: "not_low_risk",
        area: "Unsafe or out-of-scope actions",
        visibleTexts: notLowRiskActions,
        selectorHints: ["button", "a"],
        singleItemScope: false,
        suitableForLowRiskSample: false,
        confidence: notLowRiskActions.length > 0 ? "high" : "low",
        evidence: "These actions are visible but outside the low-risk write sample scope.",
      },
    ] satisfies AlibabaWriteActionSurfaceEntry[];
    const actionSurfaceMap = actionSurfaceCandidates;

    const topologyBlockerType = classifyTopologyBlocker({
      authSignals,
      permissionSignals,
      rowDiagnostics,
      menuItemTexts: menuProbe.menuItemTexts,
      detailPageActions: detailProbe.detailPageActions,
    });
    const nextSuccessPath = buildTopologyNextPath(topologyBlockerType);

    let existence: AlibabaWriteSingleItemActionExistenceProof;
    if (rowInlineCandidate) {
      existence = {
        actionName: "single_product_status_toggle",
        exists: true,
        discoveredSurface: "row_inline",
        conclusion: "A trustworthy single-item status toggle is visible directly on a non-toolbar product row.",
        blockerType: "action_label_mapping_issue",
        evidence: [rowInlineCandidate.rowTitle, rowInlineCandidate.matchedLowRiskAction ?? ""].filter(Boolean),
      };
    } else if (menuProbe.menuItemTexts.some((text) => ACTION_PATTERN.test(text) && !FORBIDDEN_PATTERN.test(text))) {
      existence = {
        actionName: "single_product_status_toggle",
        exists: true,
        discoveredSurface: "row_more_menu",
        conclusion: "The single-item status toggle is not inline; it appears in the row-level menu surface.",
        blockerType: "action_hidden_in_menu",
        evidence: menuProbe.menuItemTexts,
      };
    } else if (detailProbe.detailPageActions.some((text) => ACTION_PATTERN.test(text) && !FORBIDDEN_PATTERN.test(text))) {
      existence = {
        actionName: "single_product_status_toggle",
        exists: true,
        discoveredSurface: "detail_page",
        conclusion: "The list page does not expose a safe single-item toggle, but the detail/edit page does.",
        blockerType: "detail_page_required",
        evidence: detailProbe.detailPageActions,
      };
    } else if (topologyBlockerType === "permission_limited" || topologyBlockerType === "state_limited") {
      existence = {
        actionName: "single_product_status_toggle",
        exists: false,
        discoveredSurface: "none",
        conclusion: "The current account or product state limits the appearance of the single-item action surface.",
        blockerType: "permission_or_state_limited",
        evidence: [...permissionSignals, ...authSignals],
      };
    } else if (topologyBlockerType === "detail_page_probe_needed") {
      existence = {
        actionName: "single_product_status_toggle",
        exists: false,
        discoveredSurface: "none",
        conclusion: "No trustworthy list-row toggle was found; the next credible surface is the product detail/edit page.",
        blockerType: "detail_page_required",
        evidence: detailProbe.detailEntryTexts.length > 0 ? detailProbe.detailEntryTexts : dedupeTexts(detailProbeRow?.actions ?? []),
      };
    } else if (topologyBlockerType === "menu_probe_needed") {
      existence = {
        actionName: "single_product_status_toggle",
        exists: false,
        discoveredSurface: "none",
        conclusion: "The list row likely hides the action in a menu, and the current probe needs to target that menu surface directly.",
        blockerType: "action_hidden_in_menu",
        evidence: menuProbe.menuTriggerTexts,
      };
    } else if (singleItemRows.some((row) => row.actions.length > 0)) {
      existence = {
        actionName: "single_product_status_toggle",
        exists: false,
        discoveredSurface: "none",
        conclusion: "Single-item rows are visible, but none of their current inline actions match a trustworthy status toggle.",
        blockerType: "action_label_mapping_issue",
        evidence: dedupeTexts(singleItemRows.flatMap((row) => row.actions)),
      };
    } else {
      existence = {
        actionName: "single_product_status_toggle",
        exists: false,
        discoveredSurface: "none",
        conclusion: "The current list page surface does not show any single-item action controls for a trustworthy status toggle sample.",
        blockerType: "row_action_missing",
        evidence: singleItemRows.map((row) => row.rowTitle).slice(0, 5),
      };
    }

    const refreshedContract = refreshContractFromTopology(baseContract, existence, nextSuccessPath);
    const report: AlibabaWriteSampleTopologyReport = {
      generatedAt: new Date().toISOString(),
      moduleName: MODULE_NAME,
      actionName: "single_product_status_toggle",
      targetUrl,
      finalUrl,
      pageTitle,
      pageType,
      listSignals,
      actionSurfaceMap,
      singleItemActionExistence: existence,
      blockerType: topologyBlockerType,
      refreshedContract,
      nextSuccessPath,
      evidencePaths: [artifacts.screenshotPath, artifacts.snapshotPath],
      readonlyNotice: "Topology probing is readonly only; no write actions were executed.",
    };

    const baseName = `alibaba-write-sample-topology-${Date.now()}`;
    const { jsonPath, markdownPath } = await writeJsonAndMarkdown(config.app.reportsDir, baseName, report, renderTopologyReport(report));
    const manifestPath = path.join(config.app.reportsDir, `alibaba-write-sample-topology-manifest-${Date.now()}.json`);
    const manifest: AlibabaWriteTopologyRunManifest = {
      generatedAt: report.generatedAt,
      runKind: "topology",
      moduleName: report.moduleName,
      actionName: report.actionName,
      status: existence.exists ? "completed" : "blocked",
      summary: report.singleItemActionExistence.conclusion,
      reportJsonPath: jsonPath,
      reportMarkdownPath: markdownPath,
      evidencePaths: [jsonPath, markdownPath, ...report.evidencePaths],
    };
    await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), "utf8");
    await refreshAlibabaLowRiskWriteConclusionStateIfReady(config);
    return { report, reportJsonPath: jsonPath, reportMarkdownPath: markdownPath, manifestPath };
  } finally {
    await session.close().catch(() => undefined);
  }
}

export async function executeAlibabaLowRiskWriteDetailProbe(
  config: BrainConfig,
  options: { profileId?: string; accountId?: string; targetUrl?: string } = {},
): Promise<{ report: AlibabaWriteSampleDetailProbeReport; reportJsonPath: string; reportMarkdownPath: string; manifestPath: string }> {
  const profileId = options.profileId?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = options.accountId?.trim() || undefined;
  const targetUrl = options.targetUrl?.trim() || DEFAULT_ALIBABA_PRODUCT_LIST_URL;
  const readiness = await buildAlibabaLoginReadinessReport(config, { profileId, accountId, targetUrl });
  const baseContract = buildContract();

  if (readiness.readiness !== "ready") {
    const report: AlibabaWriteSampleDetailProbeReport = {
      generatedAt: new Date().toISOString(),
      moduleName: MODULE_NAME,
      actionName: "single_product_status_toggle",
      targetUrl,
      listFinalUrl: null,
      pageTitle: null,
      editEntryLocator: null,
      sameItemNavigation: {
        listItemTitle: null,
        listItemKey: null,
        listItemIdentitySignals: [],
        detailUrl: null,
        detailTitle: null,
        detailIdentitySignals: [],
        matchReasons: [],
        sameItemNavigation: false,
      },
      detailSurface: {
        finalUrl: null,
        pageTitle: null,
        navigationMode: "none",
        available: false,
        actionMap: [],
        formSignals: [],
        rawActionTexts: [],
      },
      deepSurfaceScan: {
        scannedAreas: [],
        surfaceEntries: [],
        hiddenStateSignals: [],
        collapsedSectionCandidates: [],
        tabCandidates: [],
        hiddenMenuCandidates: [],
        footerActions: [],
        conclusion: "Seller profile is not ready, so no deep scan could be produced.",
      },
      detailActionClassification: {
        lowRiskCandidates: [],
        suspectedStatusSignals: [],
        saveOnlyActions: [],
        highRiskActions: [],
        auxiliaryActions: [],
        unrelatedActions: [],
      },
      detailActionConclusion: {
        exists: false,
        kind: "not_found",
        conclusion: "Seller profile is not ready, so the detail/edit probe cannot start yet.",
        evidence: [readiness.recommendedNextStep],
      },
      blockerType: "permission_or_state_limited",
      refreshedContract: baseContract,
      nextSuccessPath: {
        recommendedSurface: "detail_page",
        locatorWork: "Refresh seller login artifacts before probing the detail/edit surface.",
        preconditionToVerify: "Seller profile is ready and product management page is reachable.",
        whyThisIsMinimal: "Without a ready profile, the current probe cannot produce trustworthy detail-page evidence.",
      },
      evidencePaths: [],
      readonlyNotice: "Detail/edit probe is readonly only; no write actions were executed.",
    };

    const baseName = `alibaba-write-sample-detail-probe-${Date.now()}`;
    const { jsonPath, markdownPath } = await writeJsonAndMarkdown(
      config.app.reportsDir,
      baseName,
      report,
      renderDetailProbeReport(report),
    );
    const manifestPath = path.join(config.app.reportsDir, `alibaba-write-sample-detail-probe-manifest-${Date.now()}.json`);
    const manifest: AlibabaWriteDetailProbeRunManifest = {
      generatedAt: report.generatedAt,
      runKind: "detail_probe",
      moduleName: report.moduleName,
      actionName: report.actionName,
      status: "blocked",
      summary: report.detailActionConclusion.conclusion,
      reportJsonPath: jsonPath,
      reportMarkdownPath: markdownPath,
      evidencePaths: [jsonPath, markdownPath],
    };
    await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), "utf8");
    await refreshAlibabaLowRiskWriteConclusionStateIfReady(config);
    return { report, reportJsonPath: jsonPath, reportMarkdownPath: markdownPath, manifestPath };
  }

  const session = await launchBrowserSession({
    executablePath: config.browser.executablePath,
    channel: config.browser.channel,
    headless: config.browser.headless,
    slowMoMs: config.browser.slowMoMs,
    timeoutMs: config.browser.timeoutMs,
    profilesDir: config.browser.profilesDir,
    defaultProfileId: config.browser.defaultProfileId,
    defaultAccountId: config.browser.defaultAccountId,
    persistProfile: true,
    reuseCookies: true,
    storageStatePath: config.browser.storageStatePath,
    sessionConfig: { profileId, accountId, persistProfile: true, reuseCookies: true },
  });

  try {
    await session.page.goto(targetUrl, { waitUntil: "domcontentloaded" });
    await session.page.waitForTimeout(3500);
    const listFinalUrl = session.page.url() || null;
    const pageTitle = await session.page.title().catch(() => null);
    const listArtifacts = await captureArtifacts(config.app.reportsDir, `alibaba-write-sample-detail-list-${Date.now()}`, session.page);
    const snapshotText = listArtifacts.snapshotText;
    const authSignals = AUTH_PATTERN.filter((p) => p.test(listFinalUrl ?? "") || p.test(pageTitle ?? "") || p.test(snapshotText)).map((p) => p.toString());
    const permissionSignals = PERMISSION_PATTERN.filter((p) => p.test(listFinalUrl ?? "") || p.test(pageTitle ?? "") || p.test(snapshotText)).map((p) => p.toString());
    const rows = authSignals.length > 0 ? [] : await collectRowObservations(session.page);
    const rowDiagnostics = buildRowDiagnostics(rows);
    const singleItemRows = rowDiagnostics.filter((row) => !row.exclusionReasons.includes("global_toolbar_row_not_single_item"));
    const detailProbeRow = singleItemRows.find((row) => hasEditOrDetailEntry(row)) ?? null;
    const locatorResolution = await resolveStableEditEntryLocator(session.page, detailProbeRow);
    const navigation = authSignals.length > 0 || permissionSignals.length > 0
      ? {
          detailPage: null,
          detailUrl: null,
          detailTitle: null,
          navigationMode: "none" as const,
          evidence: "Detail/edit navigation was skipped because auth or permission signals were detected on the list page.",
        }
      : await navigateViaEditEntry(session.page, locatorResolution.locator);

    let detailArtifacts: { screenshotPath: string; snapshotPath: string; snapshotText: string } | null = null;
    let detailSurface = {
      finalUrl: navigation.detailUrl,
      pageTitle: navigation.detailTitle,
      navigationMode: navigation.navigationMode,
      available: Boolean(navigation.detailPage),
      actionMap: [] as AlibabaWriteDetailActionSurfaceEntry[],
      formSignals: [] as string[],
      rawActionTexts: [] as string[],
    };
    let detailIdentitySignals: string[] = [];

    if (navigation.detailPage) {
      detailArtifacts = await captureArtifacts(
        config.app.reportsDir,
        `alibaba-write-sample-detail-page-${Date.now()}`,
        navigation.detailPage,
      );
      const collected = await collectDetailSurface(navigation.detailPage);
      detailSurface = {
        finalUrl: navigation.detailUrl,
        pageTitle: navigation.detailTitle,
        navigationMode: navigation.navigationMode,
        available: true,
        actionMap: collected.actionMap,
        formSignals: collected.formSignals,
        rawActionTexts: collected.rawActionTexts,
      };
      detailIdentitySignals = collected.detailIdentitySignals;
    }

    const sameItemNavigation = buildSameItemNavigationProof({
      locator: locatorResolution.locator,
      rowIdentitySignals: locatorResolution.rowIdentitySignals,
      detailUrl: detailSurface.finalUrl,
      detailTitle: detailSurface.pageTitle,
      detailIdentitySignals,
    });

    const explicitToggle = detailSurface.actionMap.find((item) => item.category === "status_toggle_related" && item.visibleTexts.length > 0);
    const saveOrSubmit = detailSurface.actionMap.find((item) => item.category === "save_or_submit" && item.visibleTexts.length > 0);
    const formStatusSignals = detailSurface.formSignals.filter((signal) => isStatusFieldSignal(signal));
    const deepSurfaceScan = await collectDetailDeepSurfaceScan(navigation.detailPage);

    let detailActionConclusion: AlibabaWriteSampleDetailProbeReport["detailActionConclusion"];
    if (explicitToggle) {
      detailActionConclusion = {
        exists: true,
        kind: "explicit_toggle_action",
        conclusion: "A credible single-product status toggle is visible on the detail/edit surface.",
        evidence: explicitToggle.visibleTexts,
      };
    } else if (formStatusSignals.length > 0 && saveOrSubmit) {
      detailActionConclusion = {
        exists: true,
        kind: "form_field_with_save",
        conclusion: "The detail/edit surface appears to expose a status-related form field together with a save/submit action.",
        evidence: dedupeTexts([...formStatusSignals, ...saveOrSubmit.visibleTexts], 20),
      };
    } else {
      detailActionConclusion = {
        exists: false,
        kind: "not_found",
        conclusion: "The current detail/edit surface does not yet show a credible single-product status toggle.",
        evidence: dedupeTexts([
          navigation.evidence,
          ...(locatorResolution.locator ? [locatorResolution.locator.locatorStrategy] : []),
          ...detailSurface.rawActionTexts,
          ...detailSurface.formSignals,
        ], 20),
      };
    }

    const detailActionClassification = classifyDetailActionSurface({
      detailSurface,
      deepSurfaceScan,
    });
    const blockerDecision = classifyDeepDetailBlocker({
      authSignals,
      permissionSignals,
      locatorAvailable: Boolean(locatorResolution.locator),
      sameItemNavigation: sameItemNavigation.sameItemNavigation,
      detailSurfaceAvailable: detailSurface.available,
      deepSurfaceScan,
      detailActionClassification,
      detailActionConclusion,
    });
    const blockerType = blockerDecision.blockerType;
    const nextSuccessPath = blockerDecision.nextSuccessPath;

    const reportSeed: AlibabaWriteSampleDetailProbeReport = {
      generatedAt: new Date().toISOString(),
      moduleName: MODULE_NAME,
      actionName: "single_product_status_toggle",
      targetUrl,
      listFinalUrl,
      pageTitle,
      editEntryLocator: locatorResolution.locator,
      sameItemNavigation,
      detailSurface,
      deepSurfaceScan,
      detailActionClassification,
      detailActionConclusion,
      blockerType,
      refreshedContract: baseContract,
      nextSuccessPath,
      evidencePaths: dedupeTexts([
        listArtifacts.screenshotPath,
        listArtifacts.snapshotPath,
        detailArtifacts?.screenshotPath,
        detailArtifacts?.snapshotPath,
      ], 20),
      readonlyNotice: "Detail/edit probe is readonly only; no write actions were executed.",
    };

    const report: AlibabaWriteSampleDetailProbeReport = {
      ...reportSeed,
      refreshedContract: refreshContractFromDetailProbe(baseContract, reportSeed),
    };

    const baseName = `alibaba-write-sample-detail-probe-${Date.now()}`;
    const { jsonPath, markdownPath } = await writeJsonAndMarkdown(
      config.app.reportsDir,
      baseName,
      report,
      renderDetailProbeReport(report),
    );
    const manifestPath = path.join(config.app.reportsDir, `alibaba-write-sample-detail-probe-manifest-${Date.now()}.json`);
    const manifest: AlibabaWriteDetailProbeRunManifest = {
      generatedAt: report.generatedAt,
      runKind: "detail_probe",
      moduleName: report.moduleName,
      actionName: report.actionName,
      status: report.detailActionConclusion.exists ? "completed" : "blocked",
      summary: report.detailActionConclusion.conclusion,
      reportJsonPath: jsonPath,
      reportMarkdownPath: markdownPath,
      evidencePaths: [jsonPath, markdownPath, ...report.evidencePaths],
    };
    await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), "utf8");
    await refreshAlibabaLowRiskWriteConclusionStateIfReady(config);

    if (navigation.detailPage && navigation.detailPage !== session.page) {
      await navigation.detailPage.close().catch(() => undefined);
    }

    return { report, reportJsonPath: jsonPath, reportMarkdownPath: markdownPath, manifestPath };
  } finally {
    await session.close().catch(() => undefined);
  }
}

async function refreshAlibabaLowRiskWriteConclusionStateIfReady(config: BrainConfig): Promise<void> {
  try {
    await executeAlibabaLowRiskWriteConclusionState(config);
  } catch {
    // Conclusion-state refresh is best-effort. Topology/detail-probe should not fail when the paired evidence is missing.
  }
}

export async function executeAlibabaLowRiskWriteConclusionState(
  config: BrainConfig,
): Promise<{ report: AlibabaWriteSampleConclusionStateReport; reportJsonPath: string; reportMarkdownPath: string; manifestPath: string }> {
  const reportsDir = config.app.reportsDir;
  const topologyManifestPath = await findLatestReportFile(reportsDir, /^alibaba-write-sample-topology-manifest-\d+\.json$/i);
  const topologyManifest = await readJsonIfExists<AlibabaWriteTopologyRunManifest>(topologyManifestPath);
  const topologyReportPath = topologyManifest?.reportJsonPath ?? await findLatestReportFile(reportsDir, /^alibaba-write-sample-topology-\d+\.json$/i);
  const topologyReport = await readJsonIfExists<AlibabaWriteSampleTopologyReport>(topologyReportPath);
  const detailProbeManifestPath = await findLatestReportFile(reportsDir, /^alibaba-write-sample-detail-probe-manifest-\d+\.json$/i);
  const detailProbeManifest = await readJsonIfExists<AlibabaWriteDetailProbeRunManifest>(detailProbeManifestPath);
  const detailProbeReportPath = detailProbeManifest?.reportJsonPath ?? await findLatestReportFile(reportsDir, /^alibaba-write-sample-detail-probe-\d+\.json$/i);
  const detailProbeReport = await readJsonIfExists<AlibabaWriteSampleDetailProbeReport>(detailProbeReportPath);

  if (!topologyReport || !topologyReportPath) {
    throw new Error("Latest topology report is required before conclusion-state can be established.");
  }
  if (!detailProbeReport || !detailProbeReportPath) {
    throw new Error("Latest detail-probe report is required before conclusion-state can be established.");
  }

  const latestConclusionManifestPath = await findLatestReportFile(reportsDir, /^alibaba-write-sample-conclusion-state-manifest-\d+\.json$/i);
  const latestConclusionManifest = await readJsonIfExists<AlibabaWriteConclusionStateRunManifest>(latestConclusionManifestPath);
  const previousConclusionReport = await readJsonIfExists<AlibabaWriteSampleConclusionStateReport>(latestConclusionManifest?.reportJsonPath ?? null);

  const conclusionStateContract = buildConclusionStateContract(topologyReport, detailProbeReport);
  const baselineSnapshot = buildSurfaceBaselineSnapshot({
    topologyReport,
    topologyManifestPath,
    topologyReportPath,
    detailProbeReport,
    detailProbeManifestPath,
    detailProbeReportPath,
  });
  const reopenTriggerRules = buildReopenTriggerRules();
  const latestDiff = classifyConclusionStateDrift({
    previousBaseline: previousConclusionReport?.baselineSnapshot ?? null,
    currentBaseline: baselineSnapshot,
    previousBlockerType: previousConclusionReport?.conclusionStateContract.blockerType ?? null,
    currentBlockerType: detailProbeReport.blockerType,
  });
  const monitoring = deriveConclusionMonitoringState(latestDiff);
  const reevaluationPath = buildConclusionStateReevaluationPath();

  const report: AlibabaWriteSampleConclusionStateReport = {
    generatedAt: new Date().toISOString(),
    moduleName: MODULE_NAME,
    actionName: "single_product_status_toggle",
    monitoringState: monitoring.monitoringState,
    comparisonOutcome: monitoring.comparisonOutcome,
    comparisonSummary: monitoring.comparisonSummary,
    conclusionStateContract,
    baselineSnapshot,
    reopenTriggerRules,
    latestDiff,
    reevaluationPath,
    evidencePaths: dedupeTexts([
      topologyManifestPath,
      topologyReportPath,
      detailProbeManifestPath,
      detailProbeReportPath,
      ...(topologyManifest?.evidencePaths ?? []),
      ...(detailProbeManifest?.evidencePaths ?? []),
    ], 80),
    readonlyNotice: "Conclusion state only; no write actions were executed.",
  };

  const baseName = `alibaba-write-sample-conclusion-state-${Date.now()}`;
  const { jsonPath, markdownPath } = await writeJsonAndMarkdown(
    reportsDir,
    baseName,
    report,
    renderConclusionStateReport(report),
  );
  const manifestPath = path.join(reportsDir, `alibaba-write-sample-conclusion-state-manifest-${Date.now()}.json`);
  const manifest: AlibabaWriteConclusionStateRunManifest = {
    generatedAt: report.generatedAt,
    runKind: "conclusion_state",
    moduleName: report.moduleName,
    actionName: report.actionName,
    status: report.latestDiff.reopenThresholdMet ? "reopen_required" : "completed",
    summary: report.comparisonSummary,
    reportJsonPath: jsonPath,
    reportMarkdownPath: markdownPath,
    evidencePaths: [jsonPath, markdownPath, ...report.evidencePaths],
  };
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), "utf8");
  return { report, reportJsonPath: jsonPath, reportMarkdownPath: markdownPath, manifestPath };
}

export async function executeAlibabaLowRiskWriteDryRun(
  config: BrainConfig,
  options: { profileId?: string; accountId?: string; targetUrl?: string } = {},
): Promise<{ report: AlibabaWriteSampleDryRunReport; reportJsonPath: string; reportMarkdownPath: string; manifestPath: string }> {
  const profileId = options.profileId?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = options.accountId?.trim() || undefined;
  const targetUrl = options.targetUrl?.trim() || DEFAULT_ALIBABA_PRODUCT_LIST_URL;
  const readiness = await buildAlibabaLoginReadinessReport(config, { profileId, accountId, targetUrl });
  const contract = buildContract();

  let report: AlibabaWriteSampleDryRunReport;

  if (readiness.readiness !== "ready") {
    const blockingType: AlibabaWriteSampleBlockingType = "page_auth_or_login";
    const blocker: AlibabaWriteSampleBlockerEvidence = {
      generatedAt: new Date().toISOString(),
      moduleName: MODULE_NAME,
      actionName: "single_product_status_toggle",
      blockingType,
      targetUrl,
      finalUrl: null,
      pageTitle: null,
      pageType: "unknown",
      missingConditions: [readiness.recommendedNextStep],
      authSignals: ["seller_profile_not_ready"],
      permissionSignals: [],
      listSignals: [],
      visibleActionLabels: [],
      candidateTargetCount: 0,
      excludedCandidates: [],
      evidencePaths: [],
      minimalFixSuggestion: blockerFix(blockingType),
      nextLikelySuccessPath: blockerNextPath(blockingType),
    };

    report = {
      generatedAt: new Date().toISOString(),
      actionName: "single_product_status_toggle",
      moduleName: MODULE_NAME,
      status: "precheck_failed",
      riskLevel: "low",
      targetUrl,
      finalUrl: null,
      pageTitle: null,
      pageType: "unknown",
      recordCount: 0,
      precheckSatisfied: false,
      executionReady: false,
      targetObject: null,
      candidateRows: [],
      executableReason: "Seller profile is not ready for dry-run.",
      missingConditions: [readiness.recommendedNextStep],
      confirmationRequired: true,
      confirmationCode: null,
      preActionStateSignal: null,
      expectedPostActionSignals: [],
      diagnostics: {
        candidateTargetCount: 0,
        selectedTargetReason: null,
        visibleActionLabels: [],
        matchedRowSelectors: [],
        listSignals: [],
        authSignals: ["seller_profile_not_ready"],
        permissionSignals: [],
        blockingType,
        precheckChecks: {
          loginReady: false,
          pageLooksLikeList: false,
          hasRows: false,
          hasLowRiskAction: false,
          hasExpectedPostSignal: false,
        },
      },
      blocker,
      blockerPath: null,
      evidencePaths: [],
      readonlyNotice: "Dry-run only; no write actions were executed.",
    };
  } else {
    const session = await launchBrowserSession({
      executablePath: config.browser.executablePath,
      channel: config.browser.channel,
      headless: config.browser.headless,
      slowMoMs: config.browser.slowMoMs,
      timeoutMs: config.browser.timeoutMs,
      profilesDir: config.browser.profilesDir,
      defaultProfileId: config.browser.defaultProfileId,
      defaultAccountId: config.browser.defaultAccountId,
      persistProfile: true,
      reuseCookies: true,
      storageStatePath: config.browser.storageStatePath,
      sessionConfig: { profileId, accountId, persistProfile: true, reuseCookies: true },
    });

    try {
      await session.page.goto(targetUrl, { waitUntil: "domcontentloaded" });
      await session.page.waitForTimeout(3500);
      const finalUrl = session.page.url() || null;
      const pageTitle = await session.page.title().catch(() => null);
      const artifacts = await captureArtifacts(config.app.reportsDir, `alibaba-write-sample-dry-run-snapshot-${Date.now()}`, session.page);
      const snapshotText = artifacts.snapshotText;
      const authSignals = AUTH_PATTERN.filter((p) => p.test(finalUrl ?? "") || p.test(pageTitle ?? "") || p.test(snapshotText)).map((p) => p.toString());
      const permissionSignals = PERMISSION_PATTERN.filter((p) => p.test(finalUrl ?? "") || p.test(pageTitle ?? "") || p.test(snapshotText)).map((p) => p.toString());
      const rows = authSignals.length > 0 ? [] : await collectRowObservations(session.page);
      const listSignals = await collectListSignals(session.page);
      const rowDiagnostics = buildRowDiagnostics(rows);
      const visibleActionLabels = [...new Set(rowDiagnostics.flatMap((row) => row.actions))];
      const candidates = rowDiagnostics.filter((row) => Boolean(row.matchedLowRiskAction));
      const selected = candidates[0] ?? null;
      const targetObject = selected
        ? { rowTitle: selected.rowTitle, currentStatus: selected.currentStatus, actionLabel: selected.matchedLowRiskAction as string, frameUrl: selected.frameUrl, selector: selected.selector }
        : null;
      const expectedPostActionSignals = targetObject ? expectedStatusSignalsFromAction(targetObject.actionLabel) : [];
      const hasExpectedPostSignal = expectedPostActionSignals.length > 0;
      const pageType = inferPageType(finalUrl, listSignals, rows.length);
      const missingConditions: string[] = [];
      if (authSignals.length > 0) missingConditions.push("Auth/visitor signal detected.");
      if (permissionSignals.length > 0) missingConditions.push("Permission signal detected.");
      if (pageType !== "list") missingConditions.push("Target page not recognized as list.");
      if (rows.length <= 0) missingConditions.push("No visible product row detected.");
      if (candidates.length <= 0) missingConditions.push("No low-risk single-row status action found.");
      if (!hasExpectedPostSignal) missingConditions.push("No expected post-action signal resolved.");
      const executionReady = missingConditions.length === 0;
      const status: AlibabaWriteSampleDryRunReport["status"] = executionReady ? "dry_run_ready" : "precheck_failed";
      const blockingType = executionReady ? null : classifyBlockingType({
        authSignals,
        permissionSignals,
        pageType,
        rowCount: rows.length,
        candidateCount: candidates.length,
        hasExpectedPostSignal,
      });
      const blocker: AlibabaWriteSampleBlockerEvidence | null = blockingType
        ? {
            generatedAt: new Date().toISOString(),
            moduleName: MODULE_NAME,
            actionName: "single_product_status_toggle",
            blockingType,
            targetUrl,
            finalUrl,
            pageTitle,
            pageType,
            missingConditions,
            authSignals,
            permissionSignals,
            listSignals,
            visibleActionLabels,
            candidateTargetCount: candidates.length,
            excludedCandidates: rowDiagnostics.filter((row) => row.exclusionReasons.length > 0).slice(0, 20).map((row) => ({ rowTitle: row.rowTitle, actions: row.actions, exclusionReasons: row.exclusionReasons })),
            evidencePaths: [artifacts.screenshotPath, artifacts.snapshotPath],
            minimalFixSuggestion: blockerFix(blockingType),
            nextLikelySuccessPath: blockerNextPath(blockingType),
          }
        : null;

      report = {
        generatedAt: new Date().toISOString(),
        actionName: "single_product_status_toggle",
        moduleName: MODULE_NAME,
        status,
        riskLevel: "low",
        targetUrl,
        finalUrl,
        pageTitle,
        pageType,
        recordCount: rows.length,
        precheckSatisfied: executionReady,
        executionReady,
        targetObject,
        candidateRows: rowDiagnostics,
        executableReason: executionReady ? "Precheck passed. Ready for confirmed execution." : "Precheck failed. Resolve missing conditions first.",
        missingConditions,
        confirmationRequired: true,
        confirmationCode: executionReady ? `CONFIRM-${Date.now().toString(36).toUpperCase()}` : null,
        preActionStateSignal: targetObject?.currentStatus ?? null,
        expectedPostActionSignals,
        diagnostics: {
          candidateTargetCount: candidates.length,
          selectedTargetReason: targetObject ? "first_low_risk_target_candidate_selected" : null,
          visibleActionLabels,
          matchedRowSelectors: [...new Set(rows.map((row) => row.selector))],
          listSignals,
          authSignals,
          permissionSignals,
          blockingType,
          precheckChecks: {
            loginReady: true,
            pageLooksLikeList: pageType === "list",
            hasRows: rows.length > 0,
            hasLowRiskAction: candidates.length > 0,
            hasExpectedPostSignal,
          },
        },
        blocker,
        blockerPath: null,
        evidencePaths: [artifacts.screenshotPath, artifacts.snapshotPath],
        readonlyNotice: "Dry-run only; no write actions were executed.",
      };
    } finally {
      await session.close().catch(() => undefined);
    }
  }

  if (report.blocker) {
    const blockerPath = path.join(config.app.reportsDir, `alibaba-write-sample-dry-run-blocker-${Date.now()}.json`);
    await fs.writeFile(blockerPath, JSON.stringify(report.blocker, null, 2), "utf8");
    report.blockerPath = blockerPath;
    report.evidencePaths = [...report.evidencePaths, blockerPath];
  }

  const baseName = `alibaba-write-sample-dry-run-${Date.now()}`;
  const { jsonPath, markdownPath } = await writeJsonAndMarkdown(config.app.reportsDir, baseName, { contract, report }, renderDryRun(report));
  const manifest: AlibabaWriteSampleRunManifest = {
    generatedAt: new Date().toISOString(),
    runKind: "dry_run",
    actionName: report.actionName,
    moduleName: report.moduleName,
    status: report.status,
    summary: report.executableReason,
    reportJsonPath: jsonPath,
    reportMarkdownPath: markdownPath,
    blockerPath: report.blockerPath ?? undefined,
    evidencePaths: [...new Set([jsonPath, markdownPath, ...report.evidencePaths])],
  };
  const manifestPath = path.join(config.app.reportsDir, `alibaba-write-sample-dry-run-manifest-${Date.now()}.json`);
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), "utf8");
  return { report, reportJsonPath: jsonPath, reportMarkdownPath: markdownPath, manifestPath };
}

export async function executeAlibabaLowRiskWriteAction(
  config: BrainConfig,
  options: { dryRunManifestPath: string; confirmationCode?: string; confirmed?: boolean; profileId?: string; accountId?: string },
): Promise<{ report: AlibabaWriteSampleExecutionReport; reportJsonPath: string; reportMarkdownPath: string; manifestPath: string }> {
  const dryRunManifest = JSON.parse(await fs.readFile(options.dryRunManifestPath, "utf8")) as AlibabaWriteSampleRunManifest;
  const dryRunPayload = JSON.parse(await fs.readFile(dryRunManifest.reportJsonPath, "utf8")) as { report?: AlibabaWriteSampleDryRunReport };
  const dryRun = dryRunPayload.report;
  if (!dryRun) throw new Error("Dry-run payload is missing.");

  const confirmationAccepted =
    Boolean(options.confirmed) &&
    Boolean(dryRun.confirmationCode) &&
    normalizeText(options.confirmationCode) === dryRun.confirmationCode;

  let status: AlibabaWriteSampleExecutionReport["status"] = "execution_failed";
  let executionMessage = "";
  let targetStatusAfter: string | null = null;
  let actionLabelsAfter: string[] = [];
  let matchedSignals: string[] = [];
  let finalUrl: string | null = dryRun.finalUrl;
  let pageTitle: string | null = dryRun.pageTitle;

  if (!dryRun.executionReady || dryRun.status !== "dry_run_ready") {
    status = "precheck_failed";
    executionMessage = "Dry-run is not execution-ready.";
  } else if (!confirmationAccepted) {
    status = "user_not_confirmed";
    executionMessage = "Confirmation code missing or invalid.";
  } else if (!dryRun.targetObject) {
    status = "precheck_failed";
    executionMessage = "Dry-run target object is missing.";
  } else {
    const profileId = options.profileId?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
    const accountId = options.accountId?.trim() || undefined;
    const session = await launchBrowserSession({
      executablePath: config.browser.executablePath,
      channel: config.browser.channel,
      headless: config.browser.headless,
      slowMoMs: config.browser.slowMoMs,
      timeoutMs: config.browser.timeoutMs,
      profilesDir: config.browser.profilesDir,
      defaultProfileId: config.browser.defaultProfileId,
      defaultAccountId: config.browser.defaultAccountId,
      persistProfile: true,
      reuseCookies: true,
      storageStatePath: config.browser.storageStatePath,
      sessionConfig: { profileId, accountId, persistProfile: true, reuseCookies: true },
    });
    try {
      await session.page.goto(dryRun.targetUrl, { waitUntil: "domcontentloaded" });
      await session.page.waitForTimeout(2600);
      finalUrl = session.page.url() || null;
      pageTitle = await session.page.title().catch(() => null);

      const targetSelector = dryRun.targetObject.selector || ROW_SELECTORS[0]!;
      const contexts: Array<{
        frameUrl: string | null;
        locator: (selector: string) => ReturnType<typeof session.page.locator>;
      }> = [{ frameUrl: null, locator: session.page.locator.bind(session.page) }];
      for (const frame of session.page.frames()) {
        if (frame === session.page.mainFrame()) continue;
        contexts.push({ frameUrl: normalizeText(frame.url()) || "about:blank", locator: frame.locator.bind(frame) });
      }
      const preferred = normalizeText(dryRun.targetObject.frameUrl);
      const ordered = preferred
        ? [...contexts.filter((ctx) => normalizeText(ctx.frameUrl) === preferred), ...contexts.filter((ctx) => normalizeText(ctx.frameUrl) !== preferred)]
        : contexts;

      let clicked = false;
      let clickMessage = "Target row/action not found.";
      for (const ctx of ordered) {
        const rows = ctx.locator(targetSelector);
        const rowCount = await rows.count().catch(() => 0);
        for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
          const row = rows.nth(rowIndex);
          const rowText = normalizeText(await row.innerText().catch(() => ""));
          if (!rowText || !rowText.includes(dryRun.targetObject.rowTitle)) continue;
          const actions = row.locator("button,a,[role='button']");
          const actionCount = await actions.count().catch(() => 0);
          for (let actionIndex = 0; actionIndex < actionCount; actionIndex += 1) {
            const action = actions.nth(actionIndex);
            const actionText = normalizeText(await action.innerText().catch(() => ""));
            if (!actionText || !actionText.includes(dryRun.targetObject.actionLabel)) continue;
            await action.click({ timeout: 3000 });
            clicked = true;
            clickMessage = `Clicked ${actionText}`;
            break;
          }
          if (clicked) break;
        }
        if (clicked) break;
      }

      if (!clicked) {
        status = "execution_failed";
        executionMessage = clickMessage;
      } else {
        await session.page.waitForTimeout(2800);
        const rowsAfter = await collectRowObservations(session.page);
        const rowAfter = rowsAfter.find((row) =>
          row.rowTitle.includes(dryRun.targetObject!.rowTitle) || dryRun.targetObject!.rowTitle.includes(row.rowTitle),
        );
        targetStatusAfter = rowAfter?.statusText ?? null;
        actionLabelsAfter = rowAfter?.actions ?? [];
        const verification = evaluatePostActionMatch({
          preActionStatusSignal: dryRun.preActionStateSignal ?? null,
          postActionStatusSignal: targetStatusAfter,
          expectedPostSignals: dryRun.expectedPostActionSignals ?? [],
          actionLabelsAfter,
        });
        matchedSignals = verification.matchedSignals;
        status = verification.matched ? "execution_succeeded" : "verification_failed";
        executionMessage = clickMessage;
      }
    } catch (error) {
      status = "execution_failed";
      executionMessage = error instanceof Error ? error.message : String(error);
    } finally {
      await session.close().catch(() => undefined);
    }
  }

  const report: AlibabaWriteSampleExecutionReport = {
    generatedAt: new Date().toISOString(),
    actionName: dryRun.actionName,
    moduleName: dryRun.moduleName,
    status,
    riskLevel: dryRun.riskLevel,
    targetUrl: dryRun.targetUrl,
    finalUrl,
    pageTitle,
    dryRunManifestPath: options.dryRunManifestPath,
    dryRunStatus: dryRun.status,
    confirmationAccepted,
    confirmationCodeProvided: normalizeText(options.confirmationCode) || null,
    confirmationCodeExpected: dryRun.confirmationCode,
    targetObject: dryRun.targetObject,
    executionMessage,
    postActionReadback: {
      targetStatusAfter,
      actionLabelsAfter,
      matchedExpectedSignal: status === "execution_succeeded",
      matchedSignals,
      requiresManualIntervention: status === "verification_failed" || status === "execution_failed",
    },
    stateComparison: {
      preActionStatus: dryRun.preActionStateSignal ?? null,
      expectedSignals: dryRun.expectedPostActionSignals ?? [],
      postActionStatus: targetStatusAfter,
      matched: status === "execution_succeeded",
    },
    finalConclusion: outcomeConclusion(status),
    evidencePaths: [options.dryRunManifestPath, dryRunManifest.reportJsonPath, dryRunManifest.reportMarkdownPath],
    readonlyNotice: "Post-action readonly verification is mandatory.",
  };

  const baseName = `alibaba-write-sample-execution-${Date.now()}`;
  const { jsonPath, markdownPath } = await writeJsonAndMarkdown(config.app.reportsDir, baseName, report, renderExecution(report));
  const manifest: AlibabaWriteSampleRunManifest = {
    generatedAt: new Date().toISOString(),
    runKind: "execution",
    actionName: report.actionName,
    moduleName: report.moduleName,
    status: report.status,
    summary: report.finalConclusion,
    reportJsonPath: jsonPath,
    reportMarkdownPath: markdownPath,
    dryRunManifestPath: options.dryRunManifestPath,
    evidencePaths: [...new Set([jsonPath, markdownPath, ...report.evidencePaths])],
  };
  const manifestPath = path.join(config.app.reportsDir, `alibaba-write-sample-execution-manifest-${Date.now()}.json`);
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), "utf8");
  return { report, reportJsonPath: jsonPath, reportMarkdownPath: markdownPath, manifestPath };
}

export function buildAlibabaLowRiskWriteContractForPanel(): AlibabaWriteActionCandidateContract {
  return buildContract();
}

export const __test__ = {
  selectLowRiskAction,
  expectedStatusSignalsFromAction,
  evaluatePostActionMatch,
  isGlobalToolbarRow,
  classifyTopologyBlocker,
  buildTopologyNextPath,
  isEditOrDetailSignal,
  buildSameItemNavigationProof,
  classifyDeepDetailBlocker,
  classifyConclusionStateDrift,
};
