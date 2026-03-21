import { buildMockPlan, buildPlannerPrompt, LiteLLMRouter } from "@browser-brain/model-gateway";
import { stepPlanSchema, type BrainConfig, type StepPlan, type TaskSpec } from "@browser-brain/shared";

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
      return JSON.parse(extracted);
    }
  }

  throw new Error(`Unable to parse planner JSON from model output: ${content.slice(0, 200)}`);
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

export class PlannerService {
  constructor(
    private readonly config: BrainConfig,
    private readonly router: LiteLLMRouter,
  ) {}

  async buildPlan(taskSpec: TaskSpec, runId: string): Promise<StepPlan[]> {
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

    return normalizePlannerResponse(response, fallback).slice(0, this.config.execution.maxPlanSteps);
  }
}
