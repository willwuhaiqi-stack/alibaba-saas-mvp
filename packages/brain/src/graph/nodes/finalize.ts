import { nowIso, type BrainState, type CapabilityInvocationDecision, type FinalReport } from "@browser-brain/shared";

import {
  buildDeterministicListingResults,
  enrichListingItemsWithLinkedMetadata,
} from "../../skills/browser/summarize_findings";
import { appendStepRecord } from "../state";

function parseDeliverableItems(summary: string) {
  const items: Array<{ title: string; href: string | null; summary: string }> = [];

  for (const pattern of [
    /\d+\.\s*title:\s*([^\n]+)\n\s*link:\s*([^\n]+)\n\s*summary:\s*([^\n]+)/gi,
    /\d+\.\s*标题[:：]\s*([^\n]+)\n\s*链接[:：]\s*([^\n]+)\n\s*摘要[:：]\s*([^\n]+)/g,
  ]) {
    for (const match of summary.matchAll(pattern)) {
      items.push({
        title: match[1]?.trim() ?? "",
        href:
          match[2]?.trim() &&
          !/No stable visible link extracted from current page perception\.?|当前页面感知未提取到稳定可见链接/i.test(
            match[2].trim(),
          )
            ? match[2].trim()
            : null,
        summary: match[3]?.trim() ?? "",
      });
    }

    if (items.length > 0) {
      return items;
    }
  }

  return items;
}

function extractDeliverableItems(state: BrainState): FinalReport["deliverableItems"] {
  const items = state.lastActionResult?.data?.items;
  if (Array.isArray(items)) {
    const normalized = items
      .filter((item): item is { title?: unknown; href?: unknown; summary?: unknown } => Boolean(item) && typeof item === "object")
      .map((item) => ({
        title: typeof item.title === "string" ? item.title.trim() : "",
        href: typeof item.href === "string" && item.href.trim().length > 0 ? item.href.trim() : null,
        summary: typeof item.summary === "string" ? item.summary.trim() : "",
      }))
      .filter((item) => item.title.length > 0 && item.summary.length > 0);

    if (normalized.length > 0) {
      return normalized;
    }
  }

  for (let index = state.stepRecords.length - 1; index >= 0; index -= 1) {
    const record = state.stepRecords[index];
    if (!record) {
      continue;
    }

    if (record.nodeName !== "execute_skill" || record.skillName !== "summarize_findings" || record.status !== "completed") {
      continue;
    }

    const summary = typeof record.details?.summary === "string" ? record.details.summary : null;
    if (!summary) {
      continue;
    }

    const parsed = parseDeliverableItems(summary).filter((item) => item.title.length > 0 && item.summary.length > 0);
    if (parsed.length > 0) {
      return parsed;
    }
  }

  return undefined;
}

function extractPageSections(state: BrainState): NonNullable<FinalReport["pageSections"]> {
  const sections: NonNullable<FinalReport["pageSections"]> = [];

  for (const record of state.stepRecords) {
    if (record.nodeName !== "execute_skill" || record.skillName !== "summarize_findings" || record.status !== "completed") {
      continue;
    }

    const pageKind = typeof record.details?.pageKind === "string" ? record.details.pageKind : null;
    const heading =
      typeof record.details?.pageLabel === "string" && record.details.pageLabel.trim().length > 0
        ? record.details.pageLabel.trim()
        : null;
    const summary =
      typeof record.details?.finalSummary === "string" && record.details.finalSummary.trim().length > 0
        ? record.details.finalSummary.trim()
        : typeof record.details?.summary === "string" && record.details.summary.trim().length > 0
          ? record.details.summary.trim()
          : null;

    if (!pageKind || !heading || !summary) {
      continue;
    }

    const metrics = Array.isArray(record.details?.metrics)
      ? record.details.metrics
          .filter((metric): metric is { label?: unknown; value?: unknown; trend?: unknown } => Boolean(metric) && typeof metric === "object")
          .map((metric) => ({
            label: typeof metric.label === "string" ? metric.label.trim() : "",
            value: typeof metric.value === "string" ? metric.value.trim() : "",
            trend: typeof metric.trend === "string" ? metric.trend.trim() : null,
          }))
          .filter((metric) => metric.label.length > 0 && metric.value.length > 0)
      : undefined;

    const keySignals = Array.isArray(record.details?.keySignals)
      ? record.details.keySignals.filter((signal): signal is string => typeof signal === "string" && signal.trim().length > 0)
      : undefined;

    const deliverableItems = Array.isArray(record.details?.items)
      ? record.details.items
          .filter((item): item is { title?: unknown; href?: unknown; summary?: unknown } => Boolean(item) && typeof item === "object")
          .map((item) => ({
            title: typeof item.title === "string" ? item.title.trim() : "",
            href: typeof item.href === "string" && item.href.trim().length > 0 ? item.href.trim() : null,
            summary: typeof item.summary === "string" ? item.summary.trim() : "",
          }))
          .filter((item) => item.title.length > 0 && item.summary.length > 0)
      : undefined;

    sections.push({
      pageKind,
      heading,
      summary,
      visibleRowCount: typeof record.details?.visibleRowCount === "number" ? record.details.visibleRowCount : undefined,
      columnHeaders: Array.isArray(record.details?.columnHeaders)
        ? record.details.columnHeaders.filter((header): header is string => typeof header === "string" && header.trim().length > 0)
        : undefined,
      metrics,
      keySignals,
      deliverableItems,
    });
  }

  return sections;
}

function extractCapabilityInvocations(state: BrainState): NonNullable<FinalReport["capabilityInvocations"]> {
  return state.stepRecords
    .filter((record) => record.nodeName === "execute_skill" && record.skillName === "invoke_capability")
    .map((record) => {
      const verifyRecord = state.stepRecords.find(
        (candidate) => candidate.nodeName === "verify_step" && candidate.stepId === record.stepId,
      );
      const evidenceSummary = Array.isArray(record.details?.evidenceSummary)
        ? record.details.evidenceSummary.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        : [];
      const capabilityId = typeof record.details?.capabilityId === "string" ? record.details.capabilityId : "";
      const operation = typeof record.details?.operation === "string" ? record.details.operation : "";
      const selectionReason =
        typeof record.details?.selectionReason === "string" ? record.details.selectionReason : "Selection reason unavailable.";
      const resultObject =
        record.details?.result && typeof record.details.result === "object" && !Array.isArray(record.details.result)
          ? (record.details.result as Record<string, unknown>)
          : null;
      const businessMeaning =
        typeof resultObject?.surfaceState === "string" &&
        resultObject.surfaceState === "empty" &&
        typeof resultObject?.reachabilityState === "string" &&
        resultObject.reachabilityState === "reachable_but_empty"
          ? "businessMeaning=页面可达但当前无数据，不是技术失败"
          : typeof resultObject?.reachabilityState === "string" && resultObject.reachabilityState === "reachable_with_data"
            ? "businessMeaning=页面可达且当前有数据，属于成功的只读业务判断"
            : typeof resultObject?.currentState === "string" && resultObject.currentState === "verified_readonly"
              ? "businessMeaning=只读监控已完成，当前状态稳定"
              : null;
      const resultSummaryCandidates = [
        typeof resultObject?.currentState === "string" ? `currentState=${resultObject.currentState}` : null,
        typeof resultObject?.monitoringState === "string" ? `monitoringState=${resultObject.monitoringState}` : null,
        typeof resultObject?.comparisonOutcome === "string" ? `comparisonOutcome=${resultObject.comparisonOutcome}` : null,
        typeof resultObject?.executionEligibility === "string"
          ? `executionEligibility=${resultObject.executionEligibility}`
          : null,
        typeof resultObject?.surfaceState === "string" ? `surfaceState=${resultObject.surfaceState}` : null,
        typeof resultObject?.reachabilityState === "string" ? `reachabilityState=${resultObject.reachabilityState}` : null,
        typeof resultObject?.recordCount === "number" ? `recordCount=${resultObject.recordCount}` : null,
        businessMeaning,
      ].filter((item): item is string => Boolean(item));
      const verifierDecision: CapabilityInvocationDecision =
        verifyRecord?.details?.bridgeDecision === "retry" ||
        verifyRecord?.details?.bridgeDecision === "replan" ||
        verifyRecord?.details?.bridgeDecision === "await_human_approval" ||
        verifyRecord?.details?.bridgeDecision === "finalize"
          ? verifyRecord.details.bridgeDecision
          : record.details?.verifierDecision === "retry" ||
              record.details?.verifierDecision === "replan" ||
              record.details?.verifierDecision === "await_human_approval" ||
              record.details?.verifierDecision === "finalize"
            ? record.details.verifierDecision
          : "replan";

      return {
        capabilityId,
        operation,
        status: typeof record.details?.invocationStatus === "string" ? record.details.invocationStatus : record.status,
        selectionReason,
        resultSummary:
          resultSummaryCandidates.length > 0
            ? resultSummaryCandidates.join(" | ")
            : typeof record.details?.summary === "string"
              ? record.details.summary
              : "Capability invocation returned no summary.",
        verifierDecision,
        verificationReason:
          typeof verifyRecord?.details?.reason === "string"
            ? verifyRecord.details.reason
            : typeof record.details?.verificationReason === "string"
              ? record.details.verificationReason
            : typeof record.details?.summary === "string"
              ? record.details.summary
            : typeof record.details?.nextActionReason === "string"
              ? record.details.nextActionReason
              : "Verification reason unavailable.",
        nextAction:
          typeof record.details?.nextActionDecision === "string"
            ? `${record.details.nextActionDecision}${
                typeof record.details?.nextActionPathId === "string" && record.details.nextActionPathId.trim().length > 0
                  ? ` (${record.details.nextActionPathId})`
                  : ""
              }`
            : "unknown",
        evidenceSummary,
      };
    })
    .filter((item) => item.capabilityId.length > 0 && item.operation.length > 0);
}

function isGenericCompletedSummary(summary: string | null | undefined): boolean {
  return typeof summary === "string" && /^Completed \d+ steps\.$/i.test(summary.trim());
}

function extractExplicitFinalSummary(state: BrainState): string | null {
  const explicit =
    typeof state.lastActionResult?.data?.finalSummary === "string" && state.lastActionResult.data.finalSummary.trim().length > 0
      ? state.lastActionResult.data.finalSummary.trim()
      : null;

  return explicit;
}

function extractMeaningfulFinalSummary(state: BrainState): string | null {
  const lastActionSummary =
    typeof state.lastActionResult?.summary === "string" && state.lastActionResult.summary.trim().length > 0
      ? state.lastActionResult.summary.trim()
      : null;

  if (lastActionSummary && !isGenericCompletedSummary(lastActionSummary)) {
    return lastActionSummary;
  }

  for (let index = state.stepRecords.length - 1; index >= 0; index -= 1) {
    const record = state.stepRecords[index];
    const summary =
      typeof record?.details?.summary === "string" && record.details.summary.trim().length > 0
        ? record.details.summary.trim()
        : null;

    if (!summary || isGenericCompletedSummary(summary)) {
      continue;
    }

    return summary;
  }

  return null;
}

export async function finalizeNode(state: BrainState): Promise<Partial<BrainState>> {
  const completedSteps = Array.from(
    new Set(
      state.stepRecords
        .filter((record) => record.nodeName === "verify_step" && record.status === "completed")
        .map((record) => record.stepId),
    ),
  );

  const finalStatus =
    state.status === "failed" ? "failed" : state.status === "waiting_human" ? "waiting_human" : "completed";
  const pageSections = extractPageSections(state);
  const capabilityInvocations = extractCapabilityInvocations(state);
  const extractedDeliverableItems = extractDeliverableItems(state);
  const sectionDeliverableItems = pageSections.find((section) => section.pageKind === "backend_product_list")?.deliverableItems;
  const deliverableItems =
    sectionDeliverableItems && sectionDeliverableItems.length > 0
      ? sectionDeliverableItems
      : extractedDeliverableItems && extractedDeliverableItems.length > 0
      ? extractedDeliverableItems
      : await enrichListingItemsWithLinkedMetadata(
          state.taskSpec,
          state.lastPerception ? buildDeterministicListingResults(state.taskSpec, state.lastPerception) : null,
        ) ?? undefined;
  const explicitFinalSummary = extractExplicitFinalSummary(state);
  const meaningfulFinalSummary = extractMeaningfulFinalSummary(state);

  const finalReport: FinalReport = {
    status: finalStatus,
    summary:
      finalStatus === "completed" && pageSections.length > 0
        ? `Completed readonly audit across ${pageSections.length} backend pages.`
        : finalStatus === "completed" && capabilityInvocations.length > 0
        ? `Completed ${capabilityInvocations.length} capability invocation step${capabilityInvocations.length > 1 ? "s" : ""}.`
        : finalStatus === "completed" && deliverableItems && deliverableItems.length > 0
        ? explicitFinalSummary ?? `Captured ${deliverableItems.length} visible listing items with title, link, and summary.`
        : finalStatus === "completed"
          ? meaningfulFinalSummary ?? `Completed ${completedSteps.length} steps.`
          : finalStatus === "waiting_human"
            ? "Execution paused for human approval."
            : state.error?.message ?? "Execution failed.",
    completedSteps,
    failedStepId: finalStatus === "failed" ? state.currentStep?.stepId : undefined,
    verificationSummary: state.verificationResult?.reason ?? "No verification recorded.",
    fallbackSummary:
      "Planner and verifier fall back to deterministic logic when LiteLLM is unavailable, while browser observation stays structured-first.",
    artifactPaths: state.artifacts.map((artifact) => artifact.path),
    deliverableItems,
    pageSections: pageSections.length > 0 ? pageSections : undefined,
    capabilityInvocations: capabilityInvocations.length > 0 ? capabilityInvocations : undefined,
  };

  return {
    status: finalStatus,
    finalReport,
    resumeNode: finalStatus === "waiting_human" ? state.resumeNode : "finalize",
    stepRecords: appendStepRecord(state, {
      stepId: "finalize",
      nodeName: "finalize",
      status: "completed",
      timestamp: nowIso(),
      details: { ...finalReport },
    }),
  };
}
