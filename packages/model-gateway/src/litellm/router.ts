import pRetry from "p-retry";
import type { ZodTypeAny } from "zod";

import {
  ModelGatewayError,
  type BrainConfig,
  type ChatMessage,
  type ModelCandidate,
  type ModelInvocationMetadata,
  type ModelRole,
  type Tracer,
} from "@browser-brain/shared";

import { LiteLLMClient } from "./client";
import { resolveModelCandidates } from "./models";

export interface StructuredInvocation<T> {
  role: ModelRole;
  schema: ZodTypeAny;
  messages: ChatMessage[];
  metadata: ModelInvocationMetadata;
  fallbackValue: () => T;
}

export interface TextInvocation {
  role: ModelRole;
  messages: ChatMessage[];
  metadata: ModelInvocationMetadata;
  fallbackValue: () => string;
}

export class LiteLLMRouter {
  private readonly client: LiteLLMClient;

  constructor(
    private readonly config: BrainConfig,
    private readonly tracer: Tracer,
    ) {
    this.client = new LiteLLMClient(config);
  }

  async invokeStructured<T>(request: StructuredInvocation<T>): Promise<T> {
    return this.invokeWithFallback(
      request,
      async (candidate) => {
        const completion = await pRetry(
          async () =>
            this.client.complete({
              candidate,
              messages: request.messages,
              timeoutMs: this.config.litellm.timeoutMs,
              expectsJson: true,
            }),
          { retries: this.config.litellm.retries },
        );

        return {
          parsed: request.schema.parse(parseStructuredJson(completion.content)) as T,
          completion,
        };
      },
    );
  }

  async invokeText(request: TextInvocation): Promise<string> {
    return this.invokeWithFallback(
      request,
      async (candidate) => {
        const completion = await pRetry(
          async () =>
            this.client.complete({
              candidate,
              messages: request.messages,
              timeoutMs: this.config.litellm.timeoutMs,
              expectsJson: false,
            }),
          { retries: this.config.litellm.retries },
        );

        return {
          parsed: completion.content,
          completion,
        };
      },
    );
  }

  private async invokeWithFallback<T>(
    request: Pick<StructuredInvocation<T>, "role" | "messages" | "metadata" | "fallbackValue">,
    parser: (candidate: ModelCandidate) => Promise<{ parsed: T; completion: Awaited<ReturnType<LiteLLMClient["complete"]>> }>,
  ): Promise<T> {
    const span = await this.tracer.startSpan(
      `model:${request.role}`,
      {
        taskId: request.metadata.taskId,
        runId: request.metadata.runId,
        stepId: request.metadata.stepId,
        nodeName: request.metadata.nodeName,
        skillName: request.metadata.skillName,
        modelName: resolveModelCandidates(this.config, request.role)[0]?.qualifiedModel,
        promptVersion: request.metadata.promptVersion,
      },
      { prompt_version: request.metadata.promptVersion },
    );

    const candidates = resolveModelCandidates(this.config, request.role);
    if (candidates.length === 0) {
      throw new ModelGatewayError(`No model candidates resolved for role ${request.role}.`, {
        role: request.role,
        defaultProvider: this.config.litellm.defaultProvider,
      });
    }

    if (!this.config.litellm.enabled && candidates[0]?.provider !== "mock") {
      throw new ModelGatewayError("A real provider was selected but LITELLM is disabled.", {
        role: request.role,
        provider: candidates[0]?.provider,
      });
    }

    if (candidates[0]?.provider === "mock") {
      const fallbackValue = request.fallbackValue();
      await span.end({
        success: true,
        mode: "mock_fallback",
        provider: "mock",
        provider_name: "mock",
        model_name: candidates[0].model,
        latency_ms: 0,
      });
      return fallbackValue;
    }

    const errors: string[] = [];

    for (const candidate of candidates) {
      try {
        const result = await parser(candidate);
        await span.end({
          success: true,
          mode: result.completion.runtimeMode,
          model_name: result.completion.model,
          provider: result.completion.provider,
          provider_name: result.completion.providerName,
          latency_ms: result.completion.latencyMs,
        });
        return result.parsed;
      } catch (error) {
        errors.push(`${candidate.qualifiedModel}: ${(error as Error).message}`);
      }
    }

    if (this.config.litellm.allowMockFallback) {
      const fallbackValue = request.fallbackValue();
      await span.end({
        success: false,
        mode: "mock_fallback",
        provider: "mock",
        provider_name: "mock",
        errors,
        latency_ms: 0,
      });
      return fallbackValue;
    }

    await span.end({
      success: false,
      mode: candidates[0]?.runtimeMode ?? "real_provider",
      provider: candidates[0]?.provider,
      provider_name: candidates[0]?.providerName,
      errors,
      latency_ms: 0,
    });
    throw new ModelGatewayError(`All model candidates failed for role ${request.role}.`, {
      role: request.role,
      provider: candidates[0]?.provider,
      providerName: candidates[0]?.providerName,
      model: candidates[0]?.qualifiedModel,
      errors,
    });
  }

  fail(message: string, details?: Record<string, unknown>): never {
    throw new ModelGatewayError(message, details);
  }
}

function parseStructuredJson(content: string): unknown {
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

    const firstBracket = stripped.indexOf("[");
    const lastBracket = stripped.lastIndexOf("]");
    if (firstBracket >= 0 && lastBracket > firstBracket) {
      return JSON.parse(stripped.slice(firstBracket, lastBracket + 1));
    }

    throw new Error(`Unable to parse structured JSON from model output: ${content.slice(0, 200)}`);
  }
}
