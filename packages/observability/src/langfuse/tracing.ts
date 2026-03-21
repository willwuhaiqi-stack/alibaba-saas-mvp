import { randomUUID } from "node:crypto";

import type { BrainConfig, TraceContext, TraceHandle, Tracer } from "@browser-brain/shared";

import { LangfuseClient } from "./client";

export class LangfuseTracer implements Tracer {
  private readonly client: LangfuseClient;

  constructor(config: BrainConfig) {
    this.client = new LangfuseClient(config);
  }

  async startSpan(name: string, context: TraceContext, input?: Record<string, unknown>): Promise<TraceHandle> {
    const id = randomUUID();
    const startedAt = Date.now();
    this.client.enqueue({
      id,
      type: "span-create",
      body: {
        id,
        traceId: context.runId,
        name,
        startTime: new Date(startedAt).toISOString(),
        metadata: {
          task_id: context.taskId,
          run_id: context.runId,
          step_id: context.stepId,
          node_name: context.nodeName,
          skill_name: context.skillName,
          model_name: context.modelName,
          prompt_version: context.promptVersion,
          ...(input ?? {}),
        },
      },
    });

    return {
      end: async (output) => {
        const endedAt = Date.now();
        this.client.enqueue({
          id,
          type: "span-end",
          body: {
            id,
            traceId: context.runId,
            endTime: new Date(endedAt).toISOString(),
            metadata: {
              latency_ms: endedAt - startedAt,
              ...(output ?? {}),
            },
          },
        });
      },
    };
  }

  async flush(): Promise<void> {
    await this.client.flush();
  }
}
