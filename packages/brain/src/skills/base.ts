import type { ZodTypeAny } from "zod";

import type { BrowserWorker } from "@browser-brain/browser-worker";
import type { LiteLLMRouter } from "@browser-brain/model-gateway";
import type { Tracer } from "@browser-brain/shared";
import type { ActionResult, BrainConfig, BrainState, SkillName } from "@browser-brain/shared";
import type { CapabilityInvoker } from "../capabilities/base";

export interface SkillExecutionContext {
  config: BrainConfig;
  worker: BrowserWorker;
  gateway: LiteLLMRouter;
  tracer: Tracer;
  capabilityInvoker: CapabilityInvoker;
  state: BrainState;
}

export interface SkillDefinition {
  skillName: SkillName;
  description: string;
  inputSchema: ZodTypeAny;
  outputSchema: ZodTypeAny;
  riskLevel: BrainState["riskLevel"];
  readOnly: boolean;
  retryPolicy: {
    maxAttempts: number;
  };
  execute(input: Record<string, unknown>, context: SkillExecutionContext): Promise<ActionResult>;
}
