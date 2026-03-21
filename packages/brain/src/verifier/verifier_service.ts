import { buildMockVerification, buildVerifierPrompt, LiteLLMRouter } from "@browser-brain/model-gateway";
import {
  type BrainConfig,
  type BrainState,
  type VerificationResult,
} from "@browser-brain/shared";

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
  const status = typeof parsed.status === "string" ? parsed.status.toLowerCase() : typeof parsed.verdict === "string" ? parsed.verdict.toLowerCase() : null;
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
    shouldRetry: normalizeBoolean(parsed.shouldRetry, recommendation.includes("retry") || status === "retry" ? true : fallback.shouldRetry),
    shouldReplan: normalizeBoolean(parsed.shouldReplan, recommendation.includes("replan") || status === "replan" ? true : fallback.shouldReplan),
    shouldInterrupt: normalizeBoolean(parsed.shouldInterrupt, recommendation.includes("interrupt") || recommendation.includes("approval") || status === "interrupt" ? true : fallback.shouldInterrupt),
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
