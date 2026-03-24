import { buildMockVerification, buildVerifierPrompt, LiteLLMRouter } from "@browser-brain/model-gateway";
import { type BrainConfig, type BrainState, type VerificationResult } from "@browser-brain/shared";

import { buildDeterministicListingResults } from "../skills/browser/summarize_findings";

interface VerificationDraft {
  passed?: unknown;
  reason?: unknown;
  shouldRetry?: unknown;
  shouldReplan?: unknown;
  shouldInterrupt?: unknown;
  nextHint?: unknown;
  errorType?: unknown;
  status?: unknown;
  verdict?: unknown;
  recommendation?: unknown;
  summary?: unknown;
  explanation?: unknown;
  hint?: unknown;
}

interface ParsedSummaryItem {
  title: string;
  href: string | null;
  summary: string | null;
}

function isContentOrListingTask(state: BrainState): boolean {
  const combined = [
    state.taskSpec.title,
    state.taskSpec.goal,
    state.taskSpec.expectedOutcome,
    state.taskSpec.startUrl,
    ...(state.taskSpec.searchKeywords ?? []),
  ]
    .join(" ")
    .toLowerCase();

  return /news|headline|article|homepage|portal|listing|catalog|home page|163\.com|news\/article|news-homepage|棣栭〉|鏂伴椈|澶存潯|鏂囩珷|鍒楄〃|鍗＄墖|鍟嗗搧/.test(
    combined,
  );
}

function isBackendProductListTask(state: BrainState): boolean {
  const combined = [
    state.taskSpec.title,
    state.taskSpec.goal,
    state.taskSpec.expectedOutcome,
    state.taskSpec.expectedOutput ?? "",
    state.taskSpec.startUrl,
    ...(state.taskSpec.constraints ?? []),
  ]
    .join(" ")
    .toLowerCase();

  const expectedPageType =
    typeof (state.taskSpec.input as Record<string, unknown> | undefined)?.expectedPageType === "string"
      ? String((state.taskSpec.input as Record<string, unknown>).expectedPageType).toLowerCase()
      : "";

  return (
    expectedPageType === "backend_product_list" ||
    /alibaba|seller center|seller backend|my\.alibaba|product list|product management|backend product|卖家后台|产品列表|商品列表|商品管理|产品管理/.test(
      combined,
    )
  );
}

function inferTargetCount(state: BrainState): number {
  const explicit = Number((state.taskSpec.input as Record<string, unknown> | undefined)?.targetCount ?? 0);
  if (Number.isFinite(explicit) && explicit > 0) {
    return explicit;
  }

  const combined = `${state.taskSpec.title} ${state.taskSpec.goal}`;
  if (/(?:^|\D)3(?:\D|$)|三条/u.test(combined)) {
    return 3;
  }

  return 3;
}

function inferVisibleRowMinimum(state: BrainState): number {
  const explicit = Number((state.taskSpec.input as Record<string, unknown> | undefined)?.visibleRowMinimum ?? 0);
  if (Number.isFinite(explicit) && explicit > 0) {
    return explicit;
  }

  return inferTargetCount(state);
}

function wantsLinks(state: BrainState): boolean {
  const combined = [
    state.taskSpec.title,
    state.taskSpec.goal,
    state.taskSpec.expectedOutcome,
    state.taskSpec.expectedOutput,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return /\blink\b|href|url|閾炬帴/.test(combined);
}

function isRequestedBackendProductListPage(state: BrainState): boolean {
  const pageKind =
    typeof state.currentStep?.input?.pageKind === "string"
      ? state.currentStep.input.pageKind
      : typeof (state.taskSpec.input as Record<string, unknown> | undefined)?.pageKind === "string"
        ? String((state.taskSpec.input as Record<string, unknown>).pageKind)
        : "";

  const expectedPageType =
    typeof (state.taskSpec.input as Record<string, unknown> | undefined)?.expectedPageType === "string"
      ? String((state.taskSpec.input as Record<string, unknown>).expectedPageType)
      : "";

  return pageKind === "backend_product_list" || expectedPageType === "backend_product_list";
}

function isRequestedAlibabaOperationalListPage(state: BrainState): boolean {
  const pageKind =
    typeof state.currentStep?.input?.pageKind === "string"
      ? state.currentStep.input.pageKind
      : typeof (state.taskSpec.input as Record<string, unknown> | undefined)?.pageKind === "string"
        ? String((state.taskSpec.input as Record<string, unknown>).pageKind)
        : "";

  const expectedPageType =
    typeof (state.taskSpec.input as Record<string, unknown> | undefined)?.expectedPageType === "string"
      ? String((state.taskSpec.input as Record<string, unknown>).expectedPageType)
      : "";

  return (
    pageKind === "seller_trade_list" ||
    pageKind === "seller_message_list" ||
    expectedPageType === "alibaba_operational_list"
  );
}

function parseStructuredListingSummary(summary: string): ParsedSummaryItem[] {
  const items: ParsedSummaryItem[] = [];

  for (const pattern of [/\d+\.\s*title:\s*([^\n]+)\n\s*link:\s*([^\n]+)\n\s*summary:\s*([^\n]+)/gi]) {
    for (const match of summary.matchAll(pattern)) {
      items.push({
        title: match[1]?.trim() ?? "",
        href:
          match[2]?.trim() &&
          !/No stable visible link extracted from current page perception\.?|褰撳墠椤甸潰鎰熺煡鏈彁鍙栧埌绋冲畾鍙閾炬帴/i.test(
            match[2].trim(),
          )
            ? match[2].trim()
            : null,
        summary: match[3]?.trim() ?? null,
      });
    }

    if (items.length > 0) {
      return items;
    }
  }

  return items;
}

function parseItemsFromActionData(items: unknown): ParsedSummaryItem[] {
  if (!Array.isArray(items)) {
    return [];
  }

  return items
    .filter((item): item is { title?: unknown; href?: unknown; summary?: unknown } => Boolean(item) && typeof item === "object")
    .map((item) => ({
      title: typeof item.title === "string" ? item.title.trim() : "",
      href: typeof item.href === "string" && item.href.trim().length > 0 ? item.href.trim() : null,
      summary: typeof item.summary === "string" && item.summary.trim().length > 0 ? item.summary.trim() : null,
    }))
    .filter((item) => item.title.length > 0);
}

function collectPerceptionText(state: BrainState): string {
  const perception = state.lastPerception;
  if (!perception) {
    return "";
  }

  return [
    perception.url,
    perception.title,
    ...(perception.domSummary ?? []),
    ...(perception.visibleTextBlocks ?? []),
    ...(perception.navigationContext ?? []),
    ...(perception.stateTags ?? []),
  ]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .join("\n");
}

function buildDeterministicVerification(state: BrainState): VerificationResult | null {
  const currentStep = state.currentStep;
  const lastResult = state.lastActionResult;
  if (!currentStep || !lastResult) {
    return null;
  }

  const data = lastResult.data ?? {};
  if (
    currentStep.stepType === "capability_invocation" &&
    data.capabilityInvocationResult &&
    typeof data.capabilityInvocationResult === "object"
  ) {
    const invocation = data.capabilityInvocationResult as {
      status?: unknown;
      verification?: {
        passed?: unknown;
        reason?: unknown;
        decision?: unknown;
      };
      blocker?: {
        type?: unknown;
      } | null;
    };
    const decision =
      invocation.verification?.decision === "retry" ||
      invocation.verification?.decision === "replan" ||
      invocation.verification?.decision === "await_human_approval" ||
      invocation.verification?.decision === "finalize"
        ? invocation.verification.decision
        : "replan";
    const status =
      invocation.status === "success" || invocation.status === "blocked" || invocation.status === "failed"
        ? invocation.status
        : "failed";
    const passed = status === "success" && invocation.verification?.passed === true && decision === "finalize";
    const shouldRetry = !passed && status === "success" && decision === "retry";
    const shouldReplan = !passed && decision === "replan";
    const shouldInterrupt = !passed && decision === "await_human_approval";

    return {
      passed,
      reason:
        typeof invocation.verification?.reason === "string" && invocation.verification.reason.trim().length > 0
          ? invocation.verification.reason
          : `Capability invocation ${currentStep.capabilityInvocation?.capabilityId ?? currentStep.stepId} returned ${decision}.`,
      shouldRetry,
      shouldReplan,
      shouldInterrupt,
      nextHint:
        passed
          ? "Capability invocation completed successfully; finalize the run."
          : null,
      errorType:
        typeof invocation.blocker?.type === "string" && invocation.blocker.type.trim().length > 0
          ? invocation.blocker.type
          : undefined,
    };
  }

  if (lastResult.status !== "success") {
    return null;
  }

  if (currentStep.skillName === "open_page" && isRequestedBackendProductListPage(state)) {
    const currentUrl = typeof data.url === "string" ? data.url : state.currentUrl;
    if (/i\.alibaba\.com\/prod\/product_manage|my\.alibaba\.com\/product\/manage_products/i.test(currentUrl ?? "")) {
      return {
        passed: true,
        reason: `Opened backend product list route at ${currentUrl}. Continue with page observation to confirm visible rows and columns.`,
        shouldRetry: false,
        shouldReplan: false,
        shouldInterrupt: false,
        nextHint: null,
        errorType: undefined,
      };
    }
  }

  if (currentStep.skillName === "open_page") {
    const currentUrl = typeof data.url === "string" ? data.url : state.currentUrl;
    const expectedUrlIncludes = currentStep.input.expectedUrlIncludes;
    const expectedValues = Array.isArray(expectedUrlIncludes)
      ? expectedUrlIncludes.filter((value): value is string => typeof value === "string" && value.trim().length > 0)
      : typeof expectedUrlIncludes === "string" && expectedUrlIncludes.trim().length > 0
        ? [expectedUrlIncludes.trim()]
        : [];

    if (currentUrl && expectedValues.some((expected) => currentUrl.includes(expected))) {
      return {
        passed: true,
        reason: `Opened expected page route at ${currentUrl}.`,
        shouldRetry: false,
        shouldReplan: false,
        shouldInterrupt: false,
        nextHint: null,
        errorType: undefined,
      };
    }
  }

  if (currentStep.skillName === "search_keyword") {
    const matchCount = Number(data.matchCount ?? 0);
    if (matchCount > 0) {
      return {
        passed: true,
        reason: `Keyword search matched ${matchCount} visible blocks.`,
        shouldRetry: false,
        shouldReplan: false,
        shouldInterrupt: false,
        nextHint: null,
        errorType: undefined,
      };
    }

    if (isContentOrListingTask(state) && (state.lastPerception?.visibleTextBlocks?.length ?? 0) > 0) {
      return {
        passed: false,
        reason: "No keyword match was found, but the page perception is available for direct summarization.",
        shouldRetry: false,
        shouldReplan: false,
        shouldInterrupt: false,
        nextHint: "Skip keyword search and summarize the visible listing content.",
        errorType: "no_keyword_match",
      };
    }
  }

  if (currentStep.skillName === "observe_page" && state.lastPerception) {
    const pageKind =
      typeof currentStep.input.pageKind === "string"
        ? currentStep.input.pageKind
        : typeof data.pageKind === "string"
          ? data.pageKind
          : typeof (state.taskSpec.input as Record<string, unknown> | undefined)?.pageKind === "string"
            ? String((state.taskSpec.input as Record<string, unknown>).pageKind)
            : null;
    const currentUrl = state.lastPerception.url ?? state.currentUrl ?? "";
    const perceptionText = collectPerceptionText(state);

    if (pageKind === "seller_home_dashboard") {
      const normalizedSignalMatches = [
        /my alibaba/i,
        /\u5546\u54c1\u7ba1\u7406/u,
        /\u5e97\u94fa\u7ba1\u7406/u,
        /\u66dd\u5149/u,
        /\u5ba1\u6838\u4e0d\u901a\u8fc7/u,
      ].filter((pattern) => pattern.test(perceptionText)).length;
      const normalizedPassed = /i\.alibaba\.com/i.test(currentUrl) && normalizedSignalMatches >= 2;

      return {
        passed: normalizedPassed,
        reason: normalizedPassed
          ? `Observed seller home dashboard at ${currentUrl} with ${normalizedSignalMatches} recognizable dashboard signals.`
          : "Observed page did not expose enough seller home dashboard signals.",
        shouldRetry: false,
        shouldReplan: false,
        shouldInterrupt: false,
        nextHint: normalizedPassed ? null : "Capture visible store-level exposure and pending issue signals from the seller home dashboard.",
        errorType: normalizedPassed ? undefined : "missing_dashboard_signals",
      };
      const signalMatches = [
        /my alibaba/i,
        /商品管理|鍟嗗搧绠＄悊/u,
        /店铺管理|搴楅摵绠＄悊/u,
        /曝光|鏇濆厜/u,
        /审核不通过|瀹℃牳涓嶉€氳繃/u,
      ].filter((pattern) => pattern.test(perceptionText)).length;
      const passed = /i\.alibaba\.com/i.test(currentUrl) && signalMatches >= 2;

      return {
        passed,
        reason: passed
          ? `Observed seller home dashboard at ${currentUrl} with ${signalMatches} recognizable dashboard signals.`
          : "Observed page did not expose enough seller home dashboard signals.",
        shouldRetry: false,
        shouldReplan: false,
        shouldInterrupt: false,
        nextHint: passed ? null : "Capture visible store-level exposure and pending issue signals from the seller home dashboard.",
        errorType: passed ? undefined : "missing_dashboard_signals",
      };
    }

    if (pageKind === "seller_data_dashboard") {
      const normalizedMetricMatches = [
        /\u5168\u5e97\u66dd\u5149\u6b21\u6570/u,
        /\u5168\u5e97\u70b9\u51fb\u6b21\u6570/u,
        /\u5e97\u94fa\u8bbf\u95ee\u4eba\u6570/u,
        /\u5546\u673a\u91cf/u,
        /\u641c\u7d22\u66dd\u5149\u6b21\u6570/u,
        /\u641c\u7d22\u70b9\u51fb\u6b21\u6570/u,
        /\u53ca\u65f6\u56de\u590d\u7387|\u6781\u901f\u56de\u590d\u7387|\u5e73\u5747\u56de\u590d\u65f6\u957f/u,
        /\u56fd\u5bb6\u53ca\u5730\u533aTOP10/u,
      ].filter((pattern) => pattern.test(perceptionText)).length;
      const normalizedPassed = /data\.alibaba\.com/i.test(currentUrl) && normalizedMetricMatches >= 3;

      return {
        passed: normalizedPassed,
        reason: normalizedPassed
          ? `Observed seller data dashboard at ${currentUrl} with ${normalizedMetricMatches} recognizable KPI signals.`
          : "Observed page did not expose enough seller data dashboard KPI signals.",
        shouldRetry: false,
        shouldReplan: false,
        shouldInterrupt: false,
        nextHint: normalizedPassed ? null : "Capture the visible exposure, click, visitor, inquiry, and response metrics from the seller data dashboard.",
        errorType: normalizedPassed ? undefined : "missing_dashboard_metrics",
      };
      const metricMatches = [
        /全店曝光|鍏ㄥ簵鏇濆厜/u,
        /全店点击|鍏ㄥ簵鐐瑰嚮/u,
        /店铺访问人数|搴楅摵璁块棶浜烘暟/u,
        /商机量|鍟嗘満閲?/u,
        /搜索曝光|鎼滅储鏇濆厜/u,
        /搜索点击|鎼滅储鐐瑰嚮/u,
        /及时回复率|鍙婃椂鍥炲鐜?/u,
        /国家及地区TOP10|鍥藉鍙婂湴鍖篢OP10/u,
      ].filter((pattern) => pattern.test(perceptionText)).length;
      const passed = /data\.alibaba\.com/i.test(currentUrl) && metricMatches >= 3;

      return {
        passed,
        reason: passed
          ? `Observed seller data dashboard at ${currentUrl} with ${metricMatches} recognizable KPI signals.`
          : "Observed page did not expose enough seller data dashboard KPI signals.",
        shouldRetry: false,
        shouldReplan: false,
        shouldInterrupt: false,
        nextHint: passed ? null : "Capture the visible exposure, click, visitor, inquiry, and response metrics from the seller data dashboard.",
        errorType: passed ? undefined : "missing_dashboard_metrics",
      };
    }
  }

  if (currentStep.skillName === "summarize_findings" && state.lastPerception) {
    const pageKind =
      typeof data.pageKind === "string"
        ? data.pageKind
        : typeof currentStep.input.pageKind === "string"
          ? currentStep.input.pageKind
          : typeof (state.taskSpec.input as Record<string, unknown> | undefined)?.pageKind === "string"
            ? String((state.taskSpec.input as Record<string, unknown>).pageKind)
            : null;

    if (pageKind === "seller_home_dashboard") {
      const metrics = Array.isArray(data.metrics) ? data.metrics : [];
      const keySignals = Array.isArray(data.keySignals) ? data.keySignals : [];
      const passed = metrics.length >= 2 && keySignals.length >= 2;

      return {
        passed,
        reason: passed
          ? `Captured seller home dashboard signals with ${metrics.length} structured metrics.`
          : "Seller home dashboard summary did not include enough structured metrics and signals.",
        shouldRetry: false,
        shouldReplan: false,
        shouldInterrupt: false,
        nextHint: passed ? null : "Capture store-level exposure warnings, optimization signals, and pending issue counts.",
        errorType: passed ? undefined : "missing_dashboard_signals",
      };
    }

    if (pageKind === "seller_data_dashboard") {
      const metrics = Array.isArray(data.metrics) ? data.metrics : [];
      const passed = metrics.length >= 4;

      return {
        passed,
        reason: passed
          ? `Captured seller data dashboard with ${metrics.length} structured KPI metrics.`
          : "Seller data dashboard summary did not include enough KPI metrics.",
        shouldRetry: false,
        shouldReplan: false,
        shouldInterrupt: false,
        nextHint: passed ? null : "Capture exposure, clicks, visitors, inquiry, and response metrics from the current dashboard.",
        errorType: passed ? undefined : "missing_dashboard_metrics",
      };
    }

    if (isRequestedBackendProductListPage(state)) {
      const actualSummary = String(data.summary ?? lastResult.summary ?? "");
      const actualItems = parseItemsFromActionData(data.items);
      const parsedItems = actualItems.length > 0 ? actualItems : parseStructuredListingSummary(actualSummary);
      const targetCount = inferTargetCount(state);
      const visibleRowMinimum = inferVisibleRowMinimum(state);
      const columnHeaders = Array.isArray(data.columnHeaders)
        ? data.columnHeaders.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        : [];
      const visibleRowCount = Number(data.visibleRowCount ?? 0);
      const hasStructuredFields = parsedItems
        .slice(0, targetCount)
        .every((item) => Boolean(item.summary) && /(status:|price:|updated:)/i.test(item.summary ?? ""));

      const passed =
        pageKind === "backend_product_list" &&
        parsedItems.length >= targetCount &&
        columnHeaders.length >= 3 &&
        visibleRowCount >= visibleRowMinimum &&
        hasStructuredFields;

      let reason = `Detected backend product list page with ${visibleRowCount} visible product rows.`;
      let nextHint: string | null = null;
      let errorType: string | undefined;

      if (pageKind !== "backend_product_list") {
        reason = "Summary did not confirm the backend product list page type.";
        nextHint = "Confirm the page type as backend_product_list before summarizing visible products.";
        errorType = "page_type_mismatch";
      } else if (parsedItems.length < targetCount || visibleRowCount < visibleRowMinimum) {
        reason = `Summary only captured ${parsedItems.length} visible product items; expected at least ${targetCount}.`;
        nextHint = "Read the visible product rows directly from the current product table.";
        errorType = "insufficient_visible_rows";
      } else if (columnHeaders.length < 3) {
        reason = "Summary did not include the main visible product columns.";
        nextHint = "Include the visible product list columns before summarizing row items.";
        errorType = "missing_column_headers";
      } else if (!hasStructuredFields) {
        reason = "Summary did not include the visible status/price/updated fields for the product rows.";
        nextHint = "Summarize each visible product row with status, price, and updated time when visible.";
        errorType = "missing_product_fields";
      }

      return {
        passed,
        reason,
        shouldRetry: false,
        shouldReplan: false,
        shouldInterrupt: false,
        nextHint,
        errorType,
      };
    }

    if (isRequestedAlibabaOperationalListPage(state)) {
      const actualSummary = String(data.summary ?? lastResult.summary ?? "");
      const actualItems = parseItemsFromActionData(data.items);
      const parsedItems = actualItems.length > 0 ? actualItems : parseStructuredListingSummary(actualSummary);
      const targetCount = inferTargetCount(state);
      const visibleRowMinimum = inferVisibleRowMinimum(state);
      const columnHeaders = Array.isArray(data.columnHeaders)
        ? data.columnHeaders.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        : [];
      const visibleRowCount = Number(data.visibleRowCount ?? 0);
      const pageKind =
        typeof data.pageKind === "string"
          ? data.pageKind
          : typeof currentStep.input.pageKind === "string"
            ? currentStep.input.pageKind
            : typeof (state.taskSpec.input as Record<string, unknown> | undefined)?.pageKind === "string"
              ? String((state.taskSpec.input as Record<string, unknown>).pageKind)
              : null;
      const hasStructuredFields = parsedItems
        .slice(0, targetCount)
        .every((item) => Boolean(item.summary) && /(status:|time:|owner:|amount\/stage:|action:)/i.test(item.summary ?? ""));
      const passed =
        (pageKind === "seller_trade_list" || pageKind === "seller_message_list") &&
        parsedItems.length >= targetCount &&
        columnHeaders.length >= 3 &&
        visibleRowCount >= visibleRowMinimum &&
        hasStructuredFields;

      let reason = `Detected operational list page with ${visibleRowCount} visible records.`;
      let nextHint: string | null = null;
      let errorType: string | undefined;

      if (pageKind !== "seller_trade_list" && pageKind !== "seller_message_list") {
        reason = "Summary did not confirm the expected Alibaba operational list page type.";
        nextHint = "Confirm the page type before summarizing the visible list records.";
        errorType = "page_type_mismatch";
      } else if (parsedItems.length < targetCount || visibleRowCount < visibleRowMinimum) {
        reason = `Summary only captured ${parsedItems.length} visible records; expected at least ${targetCount}.`;
        nextHint = "Read the visible rows directly from the current list table.";
        errorType = "insufficient_visible_rows";
      } else if (columnHeaders.length < 3) {
        reason = "Summary did not include the main visible list columns.";
        nextHint = "Include the visible operational list columns before summarizing row items.";
        errorType = "missing_column_headers";
      } else if (!hasStructuredFields) {
        reason = "Summary did not include the visible status/time/owner/action fields for the list rows.";
        nextHint = "Summarize each visible row with status, time, owner, and action when visible.";
        errorType = "missing_list_fields";
      }

      return {
        passed,
        reason,
        shouldRetry: false,
        shouldReplan: false,
        shouldInterrupt: false,
        nextHint,
        errorType,
      };
    }

    const expectedItems = buildDeterministicListingResults(state.taskSpec, state.lastPerception);
    if (expectedItems) {
      const actualSummary = String(data.summary ?? lastResult.summary ?? "");
      const actualItems = parseStructuredListingSummary(actualSummary);
      const targetCount = inferTargetCount(state);
      const matchedTitles = expectedItems.filter((item) => actualItems.some((actual) => actual.title === item.title));
      const hasRequiredLinks = !wantsLinks(state) || actualItems.slice(0, targetCount).every((item) => Boolean(item.href));

      const passed = actualItems.length >= targetCount && matchedTitles.length >= targetCount && hasRequiredLinks;

      let reason = `Summary captured ${matchedTitles.length} visible listing headlines.`;
      let nextHint: string | null = null;
      let errorType: string | undefined;

      if (actualItems.length < targetCount) {
        reason = `Summary only captured ${actualItems.length} listing items; expected ${targetCount}.`;
        nextHint = "Summarize the visible listing content with one structured item per required result.";
        errorType = "summary_incomplete";
      } else if (matchedTitles.length < targetCount) {
        reason = "Summary did not include the required visible listing headlines.";
        nextHint = "Summarize the visible listing headlines directly from page perception.";
        errorType = "summary_incomplete";
      } else if (!hasRequiredLinks) {
        reason = "Summary captured the headlines, but did not include the required visible links.";
        nextHint = "Bind each visible headline to its anchor href and include that link in the summary.";
        errorType = "missing_links";
      }

      return {
        passed,
        reason,
        shouldRetry: false,
        shouldReplan: false,
        shouldInterrupt: false,
        nextHint,
        errorType,
      };
    }
  }

  return null;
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
    const firstBrace = stripped.indexOf("{");
    const lastBrace = stripped.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(stripped.slice(firstBrace, lastBrace + 1));
    }
  }

  throw new Error(`Unable to parse verifier JSON from model output: ${content.slice(0, 200)}`);
}

function normalizeBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["true", "yes", "pass", "passed", "success"].includes(normalized)) {
      return true;
    }
    if (["false", "no", "fail", "failed", "retry", "replan", "interrupt"].includes(normalized)) {
      return false;
    }
  }

  return fallback;
}

function normalizeVerificationResult(content: string, fallback: VerificationResult): VerificationResult {
  const parsed = extractStructuredJson(content) as VerificationDraft;
  const status =
    typeof parsed.status === "string"
      ? parsed.status.toLowerCase()
      : typeof parsed.verdict === "string"
        ? parsed.verdict.toLowerCase()
        : null;
  const recommendation =
    typeof parsed.recommendation === "string"
      ? parsed.recommendation.toLowerCase()
      : typeof parsed.nextHint === "string"
        ? parsed.nextHint.toLowerCase()
        : "";

  const inferredPassed =
    status === "passed" || status === "success"
      ? true
      : status === "failed" || status === "retry" || status === "replan" || status === "interrupt"
        ? false
        : fallback.passed;

  return {
    passed: normalizeBoolean(parsed.passed, inferredPassed),
    reason:
      typeof parsed.reason === "string"
        ? parsed.reason
        : typeof parsed.explanation === "string"
          ? parsed.explanation
          : typeof parsed.summary === "string"
            ? parsed.summary
            : fallback.reason,
    shouldRetry: normalizeBoolean(
      parsed.shouldRetry,
      recommendation.includes("retry") || status === "retry" ? true : fallback.shouldRetry,
    ),
    shouldReplan: normalizeBoolean(
      parsed.shouldReplan,
      recommendation.includes("replan") || status === "replan" ? true : fallback.shouldReplan,
    ),
    shouldInterrupt: normalizeBoolean(
      parsed.shouldInterrupt,
      recommendation.includes("interrupt") || recommendation.includes("approval") || status === "interrupt"
        ? true
        : fallback.shouldInterrupt,
    ),
    nextHint:
      typeof parsed.nextHint === "string"
        ? parsed.nextHint
        : typeof parsed.hint === "string"
          ? parsed.hint
          : fallback.nextHint,
    errorType: typeof parsed.errorType === "string" ? parsed.errorType : fallback.errorType,
  };
}

export class VerifierService {
  constructor(
    private readonly config: BrainConfig,
    private readonly router: LiteLLMRouter,
  ) {}

  async verify(state: BrainState): Promise<VerificationResult> {
    const deterministic = buildDeterministicVerification(state);
    if (deterministic) {
      return deterministic;
    }

    const prompt = buildVerifierPrompt(state);
    const fallback = buildMockVerification(state);
    const response = await this.router.invokeText({
      role: "verifier_model",
      messages: [
        { role: "system", content: "Return JSON only." },
        { role: "user", content: prompt },
      ],
      metadata: {
        taskId: state.taskId,
        runId: state.runId,
        stepId: state.currentStep?.stepId,
        nodeName: "verify_step",
        skillName: state.currentSkill ?? undefined,
        promptVersion: this.config.langfuse.promptVersion,
      },
      fallbackValue: () => JSON.stringify(fallback),
    });

    return normalizeVerificationResult(response, fallback);
  }
}
