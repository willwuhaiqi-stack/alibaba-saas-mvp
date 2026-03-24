import type { BrowserWorker } from "@browser-brain/browser-worker";
import type { LiteLLMRouter } from "@browser-brain/model-gateway";
import type { BrainConfig, CheckpointStore, Tracer } from "@browser-brain/shared";

import type { PlannerService } from "../planner/planner_service";
import type { CapabilityInvoker } from "../capabilities/base";
import type { SkillRegistry } from "../skills/registry";
import type { VerifierService } from "../verifier/verifier_service";

export interface BrainRuntime {
  config: BrainConfig;
  worker: BrowserWorker;
  gateway: LiteLLMRouter;
  tracer: Tracer;
  checkpointStore: CheckpointStore;
  planner: PlannerService;
  verifier: VerifierService;
  capabilityInvoker: CapabilityInvoker;
  skills: SkillRegistry;
}
