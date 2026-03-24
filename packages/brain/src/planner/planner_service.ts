import { buildMockPlan, buildPlannerPrompt, LiteLLMRouter } from "@browser-brain/model-gateway";
import {
  stepPlanSchema,
  type BrainConfig,
  type CapabilityInvocationStepContract,
  type StepPlan,
  type TaskSpec,
} from "@browser-brain/shared";

interface PlannerDraftStep {
  stepId?: unknown;
  title?: unknown;
  skillName?: unknown;
  intent?: unknown;
  expectedOutcome?: unknown;
  riskLevel?: unknown;
  readOnly?: unknown;
  input?: unknown;
  skill?: unknown;
  action?: unknown;
  parameters?: unknown;
}

interface PlannerDraftResponse {
  steps?: unknown;
  plan?: unknown;
}

interface ToolCallDraftStep extends PlannerDraftStep {
  tool?: unknown;
}

interface PageAuditTarget {
  pageKind: string;
  pageLabel: string;
  url: string;
}

const ALIBABA_AUDIT_PAGE_KINDS = new Set([
  "seller_home_dashboard",
  "backend_product_list",
  "seller_data_dashboard",
  "seller_trade_list",
  "seller_message_list",
]);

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
        try {
          const jsonishBlock = extractJsonishBlock(stripped);
          if (jsonishBlock) {
            return jsonishBlock;
          }
        } catch {
          // fall through to tool-call parsing
        }
      }
    }

    const toolCallResponse = extractToolCallResponse(stripped);
    if (toolCallResponse) {
      return toolCallResponse;
    }
  }

  throw new Error(`Unable to parse planner JSON from model output: ${content.slice(0, 200)}`);
}

function extractToolCallResponse(content: string): PlannerDraftResponse | null {
  const bracketToolCallResponse = extractBracketToolCallResponse(content);
  if (bracketToolCallResponse) {
    return bracketToolCallResponse;
  }

  const toolCodeResponse = extractToolCodeResponse(content);
  if (toolCodeResponse) {
    return toolCodeResponse;
  }

  const invokeMatches = [...content.matchAll(/<invoke\s+name="([^"]+)"\s*>([\s\S]*?)<\/invoke>/gi)];
  if (invokeMatches.length === 0) {
    return null;
  }

  const steps = invokeMatches.map((match) => {
    const toolName = match[1]?.trim() ?? "";
    const body = match[2] ?? "";
    const parameters = Object.fromEntries(
      [...body.matchAll(/<parameter\s+name="([^"]+)"\s*>([\s\S]*?)<\/parameter>/gi)].map((parameterMatch) => [
        parameterMatch[1] ?? "",
        (parameterMatch[2] ?? "").trim(),
      ]),
    );

    const normalizedStep: ToolCallDraftStep = {
      skillName: toolName,
      title: toolName.replace(/_/g, " "),
      intent: toolName.replace(/_/g, " "),
      expectedOutcome: toolName.replace(/_/g, " "),
      input: parameters,
      tool: toolName,
    };

    return normalizedStep;
  });

  return { steps };
}

function normalizeBracketToolCallStep(step: unknown): ToolCallDraftStep | null {
  if (!step || typeof step !== "object") {
    return null;
  }

  const record = step as Record<string, unknown>;
  const toolName = [record.name, record.tool, record.skillName]
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .find(Boolean);
  if (!toolName) {
    return null;
  }

  const parameters = normalizeInput(record.parameters ?? record.arguments ?? record.input);
  return {
    skillName: toolName,
    title: toolName.replace(/_/g, " "),
    intent: toolName.replace(/_/g, " "),
    expectedOutcome: toolName.replace(/_/g, " "),
    input: parameters,
    tool: toolName,
  };
}

function extractBracketToolCallResponse(content: string): PlannerDraftResponse | null {
  const taggedToolCallIndex = content.search(/\[TOOL_CALLS?\]/i);
  if (taggedToolCallIndex < 0) {
    return null;
  }

  const taggedContent = content.slice(taggedToolCallIndex);
  const contentAfterTag = taggedContent.replace(/^\[TOOL_CALLS?\]\s*/i, "");
  const jsonBlock = extractFirstJsonBlock(contentAfterTag);
  if (jsonBlock) {
    const parsed = (() => {
      try {
        return JSON.parse(jsonBlock) as unknown;
      } catch {
        return JSON.parse(normalizeJsonishBlock(jsonBlock)) as unknown;
      }
    })();
    const rawSteps = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === "object" && Array.isArray((parsed as Record<string, unknown>).steps)
        ? ((parsed as Record<string, unknown>).steps as unknown[])
        : [parsed];
    const steps = rawSteps
      .map((step) => normalizeBracketToolCallStep(step))
      .filter((step): step is ToolCallDraftStep => step !== null);
    if (steps.length > 0) {
      return { steps };
    }
  }

  const inlineMatch = taggedContent.match(/\[TOOL_CALLS?\]\s*([a-z_]+)\s*([\s\S]*)/i);
  if (!inlineMatch) {
    return null;
  }

  const toolName = inlineMatch[1]?.trim() ?? "";
  if (!toolName) {
    return null;
  }

  const parametersBlock = extractFirstJsonBlock(inlineMatch[2] ?? "");
  const parameters = parametersBlock ? normalizeInput(JSON.parse(parametersBlock)) : {};
  return {
    steps: [
      {
        skillName: toolName,
        title: toolName.replace(/_/g, " "),
        intent: toolName.replace(/_/g, " "),
        expectedOutcome: toolName.replace(/_/g, " "),
        input: parameters,
        tool: toolName,
      },
    ],
  };
}

function extractToolCodeResponse(content: string): PlannerDraftResponse | null {
  const blocks = [...content.matchAll(/<tool_code>\s*([\s\S]*?)<\/tool_code>/gi)];
  if (blocks.length === 0) {
    return null;
  }

  const steps: ToolCallDraftStep[] = [];
  for (const match of blocks) {
    const body = (match[1] ?? "").trim();
    const lines = body.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const toolName = lines[0]?.replace(/[^a-z_]/gi, "") ?? "";
    if (!toolName) {
      continue;
    }

    const parameters = Object.fromEntries(
      [...body.matchAll(/<([a-z_][\w-]*)>\s*([\s\S]*?)\s*<\/\1>/gi)].map((parameterMatch) => [
        parameterMatch[1] ?? "",
        (parameterMatch[2] ?? "").replace(/^"|"$/g, "").trim(),
      ]),
    );

    steps.push({
      skillName: toolName,
      title: toolName.replace(/_/g, " "),
      intent: toolName.replace(/_/g, " "),
      expectedOutcome: toolName.replace(/_/g, " "),
      input: parameters,
      tool: toolName,
    });
  }

  return steps.length > 0 ? { steps } : null;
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
  const normalizedArrows = withoutTrailingCommas.replace(/=>/g, ":");
  const quotedKeys = normalizedArrows.replace(/([{,]\s*)([A-Za-z_][\w-]*)(\s*:)/g, '$1"$2"$3');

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

function isSkillName(value: unknown): value is StepPlan["skillName"] {
  return [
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
  ].includes(String(value));
}

function normalizeInput(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  return {};
}

function deriveRiskLevel(skillName: StepPlan["skillName"]): StepPlan["riskLevel"] {
  if (skillName === "submit_and_wait") {
    return "high_risk_write";
  }

  if (skillName === "click_action" || skillName === "fill_form") {
    return "low_risk_write";
  }

  return "read_only";
}

function normalizeDraftStep(step: PlannerDraftStep, index: number): StepPlan | null {
  const skillName = isSkillName(step.skillName) ? step.skillName : isSkillName(step.skill) ? step.skill : null;
  if (!skillName) {
    return null;
  }

  const title =
    typeof step.title === "string"
      ? step.title
      : typeof step.action === "string"
        ? step.action
        : `${skillName} step ${index + 1}`;
  const input = normalizeInput(step.input ?? step.parameters);
  const normalized: StepPlan = {
    stepId: typeof step.stepId === "string" ? step.stepId : `step-${skillName}-${index + 1}`,
    stepType: "skill",
    title,
    skillName,
    intent: typeof step.intent === "string" ? step.intent : title,
    expectedOutcome: typeof step.expectedOutcome === "string" ? step.expectedOutcome : title,
    riskLevel:
      step.riskLevel === "read_only" || step.riskLevel === "low_risk_write" || step.riskLevel === "high_risk_write"
        ? step.riskLevel
        : deriveRiskLevel(skillName),
    readOnly: typeof step.readOnly === "boolean" ? step.readOnly : deriveRiskLevel(skillName) === "read_only",
    input,
  };

  return stepPlanSchema.parse(normalized);
}

function normalizePlannerResponse(content: string, fallback: StepPlan[]): StepPlan[] {
  const parsed = extractStructuredJson(content) as PlannerDraftResponse;
  const rawSteps = Array.isArray(parsed.steps) ? parsed.steps : Array.isArray(parsed.plan) ? parsed.plan : [];
  const normalized = rawSteps
    .map((step, index) => normalizeDraftStep((step ?? {}) as PlannerDraftStep, index))
    .filter((step): step is StepPlan => step !== null);

  return normalized.length > 0 ? normalized : fallback;
}

function hasExplicitTableIntent(taskSpec: TaskSpec): boolean {
  const combined = [
    taskSpec.title,
    taskSpec.goal,
    taskSpec.expectedOutcome,
    taskSpec.expectedOutput ?? "",
    ...(taskSpec.constraints ?? []),
  ]
    .join(" ")
    .toLowerCase();

  return /table|grid|report|spreadsheet|inventory table|order table|product table|琛ㄦ牸|鏁版嵁琛▅鎶ヨ〃|璁㈠崟鍒楄〃|鍟嗗搧鍒楄〃|搴撳瓨鍒楄〃/.test(
    combined,
  );
}

function isContentOrListingTask(taskSpec: TaskSpec): boolean {
  const combined = [
    taskSpec.title,
    taskSpec.goal,
    taskSpec.expectedOutcome,
    taskSpec.startUrl,
    ...(taskSpec.searchKeywords ?? []),
  ]
    .join(" ")
    .toLowerCase();

  return /news|headline|article|homepage|portal|listing|catalog|首页|新闻|头条|文章|列表|卡片|店铺|商品/.test(combined);
}

function hasGenericListingKeywords(taskSpec: TaskSpec): boolean {
  const keywords = taskSpec.searchKeywords ?? [];
  if (keywords.length === 0) {
    return false;
  }

  const allowedDomainTokens = new Set(
    taskSpec.allowedDomains
      .flatMap((domain) => domain.toLowerCase().split(/[^a-z0-9]+/))
      .filter(Boolean),
  );

  return keywords.every((keyword) => {
    const normalized = keyword.trim().toLowerCase();
    if (!normalized) {
      return true;
    }

    if (allowedDomainTokens.has(normalized)) {
      return true;
    }

    return /^(news|headline|headlines|top|home|homepage|index|portal|推荐|新闻|要闻|首页|头条|163|163\.com|netease|网易)$/i.test(
      normalized,
    );
  });
}

function createObserveFallbackStep(index: number): StepPlan {
  return stepPlanSchema.parse({
    stepId: `step-observe-page-${index + 1}`,
    title: "Observe the current page before deeper extraction",
    skillName: "observe_page",
    intent: "Observe the current page before deeper extraction",
    expectedOutcome: "Structured page perception is available",
    riskLevel: "read_only",
    readOnly: true,
    input: {},
  });
}

function createCoverageStep(
  skillName: StepPlan["skillName"],
  index: number,
  taskSpec: TaskSpec,
): StepPlan {
  const titleBySkill: Record<StepPlan["skillName"], string> = {
    open_page: "Open the target page",
    observe_page: "Observe the current page",
    read_table: "Read the visible table data",
    read_form: "Read the visible form fields",
    search_keyword: "Search for the requested keywords on the page",
    click_action: "Perform the required click action",
    fill_form: "Fill the required form fields",
    submit_and_wait: "Submit and wait for the resulting state",
    verify_status: "Verify the expected page state",
    summarize_findings: "Summarize findings",
    invoke_capability: "Invoke the selected capability",
  };

  const input: Record<string, unknown> = {};
  if (skillName === "open_page") {
    input.url = taskSpec.startUrl;
  }
  if (skillName === "search_keyword" && taskSpec.searchKeywords?.length) {
    input.keyword = taskSpec.searchKeywords[0];
  }
  if (skillName === "verify_status") {
    input.expected = taskSpec.input ?? {};
  }

  const title = titleBySkill[skillName];
  return stepPlanSchema.parse({
    stepId: `step-${skillName}-${index + 1}`,
    stepType: "skill",
    title,
    skillName,
    intent: title,
    expectedOutcome: title,
    riskLevel: deriveRiskLevel(skillName),
    readOnly: deriveRiskLevel(skillName) === "read_only",
    input,
  });
}

function normalizePageAuditTargets(taskSpec: TaskSpec): PageAuditTarget[] {
  const rawTargets = (taskSpec.input as Record<string, unknown> | undefined)?.pageAuditTargets;
  if (!Array.isArray(rawTargets)) {
    return [];
  }

  return rawTargets
    .filter((target): target is Record<string, unknown> => Boolean(target) && typeof target === "object")
    .map((target) => ({
      pageKind: typeof target.pageKind === "string" ? target.pageKind.trim() : "",
      pageLabel: typeof target.pageLabel === "string" ? target.pageLabel.trim() : "",
      url: typeof target.url === "string" ? target.url.trim() : "",
    }))
    .filter((target) => target.pageKind.length > 0 && target.pageLabel.length > 0 && target.url.length > 0);
}

function normalizeSinglePageAuditTarget(taskSpec: TaskSpec): PageAuditTarget | null {
  const input = (taskSpec.input as Record<string, unknown> | undefined) ?? {};
  const pageKind = typeof input.pageKind === "string" ? input.pageKind.trim() : "";
  const pageLabel = typeof input.pageLabel === "string" ? input.pageLabel.trim() : "";
  const url = typeof taskSpec.startUrl === "string" ? taskSpec.startUrl.trim() : "";

  if (pageKind.length === 0 || pageLabel.length === 0 || url.length === 0) {
    return null;
  }

  if (!ALIBABA_AUDIT_PAGE_KINDS.has(pageKind)) {
    return null;
  }

  return {
    pageKind,
    pageLabel,
    url,
  };
}

function createAuditStep(
  skillName: StepPlan["skillName"],
  pageTarget: PageAuditTarget,
  pageIndex: number,
  phaseIndex: number,
): StepPlan {
  const titleBySkill: Record<StepPlan["skillName"], string> = {
    open_page: `Open ${pageTarget.pageLabel}`,
    observe_page: `Observe ${pageTarget.pageLabel}`,
    read_table: `Read ${pageTarget.pageLabel} table`,
    read_form: `Read ${pageTarget.pageLabel} form`,
    search_keyword: `Search within ${pageTarget.pageLabel}`,
    click_action: `Click within ${pageTarget.pageLabel}`,
    fill_form: `Fill fields in ${pageTarget.pageLabel}`,
    submit_and_wait: `Submit on ${pageTarget.pageLabel}`,
    verify_status: `Verify ${pageTarget.pageLabel}`,
    summarize_findings: `Summarize ${pageTarget.pageLabel}`,
    invoke_capability: `Invoke capability for ${pageTarget.pageLabel}`,
  };
  const title = titleBySkill[skillName];

  return stepPlanSchema.parse({
    stepId: `step-${pageTarget.pageKind}-${skillName}-${pageIndex + 1}-${phaseIndex + 1}`,
    stepType: "skill",
    title,
    skillName,
    intent: title,
    expectedOutcome: title,
    riskLevel: deriveRiskLevel(skillName),
    readOnly: deriveRiskLevel(skillName) === "read_only",
    input: {
      pageKind: pageTarget.pageKind,
      pageLabel: pageTarget.pageLabel,
      url: pageTarget.url,
      expectedUrlIncludes: pageTarget.url,
    },
  });
}

function normalizeCapabilityInvocationContract(taskSpec: TaskSpec): CapabilityInvocationStepContract | null {
  const preferredSkills = Array.isArray(taskSpec.preferredSkills) ? taskSpec.preferredSkills : [];
  if (!preferredSkills.includes("invoke_capability")) {
    return null;
  }

  const routingMode =
    typeof (taskSpec.input as Record<string, unknown> | undefined)?.capabilityInvocationRouting === "string"
      ? String((taskSpec.input as Record<string, unknown>).capabilityInvocationRouting).trim()
      : "";
  if (routingMode !== "explicit") {
    return null;
  }

  const rawContract = (taskSpec.input as Record<string, unknown> | undefined)?.capabilityInvocation;
  if (!rawContract || typeof rawContract !== "object" || Array.isArray(rawContract)) {
    return null;
  }

  const contract = rawContract as Record<string, unknown>;
  const capabilityId = typeof contract.capabilityId === "string" ? contract.capabilityId.trim() : "";
  const operation = typeof contract.operation === "string" ? contract.operation.trim() : "";
  const target = typeof contract.target === "string" ? contract.target.trim() : "";
  const expectedResult = typeof contract.expectedResult === "string" ? contract.expectedResult.trim() : "";
  const selectionReason = typeof contract.selectionReason === "string" ? contract.selectionReason.trim() : "";

  if (!capabilityId || !operation || !target || !expectedResult || !selectionReason) {
    return null;
  }

  return {
    capabilityId,
    operation,
    target,
    payload:
      contract.payload && typeof contract.payload === "object" && !Array.isArray(contract.payload)
        ? (contract.payload as Record<string, unknown>)
        : {},
    constraints: Array.isArray(contract.constraints)
      ? contract.constraints.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      : [],
    expectedResult,
    verifierHints: Array.isArray(contract.verifierHints)
      ? contract.verifierHints.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      : [],
    approvalRequirement: contract.approvalRequirement === "human_before_execute" ? "human_before_execute" : "none",
    selectionReason,
  };
}

function buildDeterministicCapabilityInvocationPlan(taskSpec: TaskSpec): StepPlan[] {
  const contract = normalizeCapabilityInvocationContract(taskSpec);
  if (!contract) {
    return [];
  }

  return [
    stepPlanSchema.parse({
      stepId: `step-capability-${contract.capabilityId.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`,
      stepType: "capability_invocation",
      title: `Invoke capability ${contract.capabilityId}`,
      skillName: "invoke_capability",
      intent: contract.selectionReason,
      expectedOutcome: contract.expectedResult,
      riskLevel: "read_only",
      readOnly: true,
      input: {
        capabilityId: contract.capabilityId,
        operation: contract.operation,
        target: contract.target,
        selectionReason: contract.selectionReason,
      },
      capabilityInvocation: contract,
    }),
  ];
}

export function buildDeterministicAlibabaAuditPlan(taskSpec: TaskSpec): StepPlan[] {
  const pageTargets = normalizePageAuditTargets(taskSpec);
  const targets = pageTargets.length > 0 ? pageTargets : [normalizeSinglePageAuditTarget(taskSpec)].filter(Boolean) as PageAuditTarget[];
  if (targets.length === 0) {
    return [];
  }

  return targets.flatMap((pageTarget, pageIndex) => [
    createAuditStep("open_page", pageTarget, pageIndex, 0),
    createAuditStep("observe_page", pageTarget, pageIndex, 1),
    createAuditStep("summarize_findings", pageTarget, pageIndex, 2),
  ]);
}

function ensureMinimumCoverage(taskSpec: TaskSpec, steps: StepPlan[]): StepPlan[] {
  const preferred = taskSpec.preferredSkills ?? [];
  if (preferred.length === 0) {
    return steps;
  }

  const safeOrderedSkills: StepPlan["skillName"][] = [
    "open_page",
    "observe_page",
    "search_keyword",
    "read_table",
    "read_form",
    "verify_status",
    "summarize_findings",
  ];
  const expectedSkills = safeOrderedSkills.filter((skillName) => preferred.includes(skillName));
  if (expectedSkills.length === 0) {
    return steps;
  }

  const stepBySkill = new Map(steps.map((step) => [step.skillName, step] as const));
  const expanded: StepPlan[] = [];

  for (const skillName of expectedSkills) {
    const existingStep = stepBySkill.get(skillName);
    if (existingStep) {
      expanded.push(existingStep);
      stepBySkill.delete(skillName);
    } else {
      expanded.push(createCoverageStep(skillName, expanded.length, taskSpec));
    }
  }

  for (const step of steps) {
    if (!expanded.some((existingStep) => existingStep.stepId === step.stepId)) {
      expanded.push(step);
    }
  }

  return expanded;
}

export function applyPlannerGuardrails(taskSpec: TaskSpec, steps: StepPlan[]): StepPlan[] {
  const explicitTableIntent = hasExplicitTableIntent(taskSpec);
  let guarded = ensureMinimumCoverage(taskSpec, steps).map((step, index) => {
    if (
      (isContentOrListingTask(taskSpec) || !explicitTableIntent) &&
      (step.skillName === "read_table" || (isContentOrListingTask(taskSpec) && step.skillName === "read_form"))
    ) {
      return createObserveFallbackStep(index);
    }
    return step;
  });

  if (isContentOrListingTask(taskSpec) && hasGenericListingKeywords(taskSpec)) {
    guarded = guarded.filter((step) => step.skillName !== "search_keyword");
  }

  const hasObserveStep = guarded.some((step) => step.skillName === "observe_page");
  const firstNonOpenStepIndex = guarded.findIndex((step) => step.skillName !== "open_page");
  const firstNonOpenStep = firstNonOpenStepIndex >= 0 ? guarded[firstNonOpenStepIndex] : null;

  if (
    !hasObserveStep &&
    firstNonOpenStep &&
    ["read_table", "read_form", "search_keyword", "verify_status", "summarize_findings"].includes(firstNonOpenStep.skillName)
  ) {
    guarded.splice(firstNonOpenStepIndex, 0, createObserveFallbackStep(firstNonOpenStepIndex));
  }

  guarded = guarded.filter(
    (step, index, allSteps) =>
      index === 0 ||
      step.skillName !== "observe_page" ||
      allSteps[index - 1]?.skillName !== "observe_page",
  );

  if (isContentOrListingTask(taskSpec)) {
    let seenObserveStep = false;
    guarded = guarded.filter((step) => {
      if (step.skillName !== "observe_page") {
        return true;
      }
      if (seenObserveStep) {
        return false;
      }
      seenObserveStep = true;
      return true;
    });
  }

  return guarded;
}

export class PlannerService {
  constructor(
    private readonly config: BrainConfig,
    private readonly router: LiteLLMRouter,
  ) {}

  async buildPlan(taskSpec: TaskSpec, runId: string): Promise<StepPlan[]> {
    const deterministicCapabilityPlan = buildDeterministicCapabilityInvocationPlan(taskSpec);
    if (deterministicCapabilityPlan.length > 0) {
      return deterministicCapabilityPlan.slice(0, this.config.execution.maxPlanSteps);
    }

    const deterministicAuditPlan = buildDeterministicAlibabaAuditPlan(taskSpec);
    if (deterministicAuditPlan.length > 0) {
      return deterministicAuditPlan.slice(0, this.config.execution.maxPlanSteps);
    }

    const prompt = buildPlannerPrompt(taskSpec);
    const fallback = buildMockPlan(taskSpec, this.config.execution.maxPlanSteps);

    const response = await this.router.invokeText({
      role: "planner_model",
      messages: [
        { role: "system", content: "Return JSON only." },
        { role: "user", content: prompt },
      ],
      metadata: {
        taskId: taskSpec.taskId,
        runId,
        nodeName: "plan",
        promptVersion: this.config.langfuse.promptVersion,
      },
      fallbackValue: () => JSON.stringify({ steps: fallback }),
    });

    return applyPlannerGuardrails(taskSpec, normalizePlannerResponse(response, fallback)).slice(
      0,
      this.config.execution.maxPlanSteps,
    );
  }
}
