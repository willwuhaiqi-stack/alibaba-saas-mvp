import { LiteLLMRouter } from "@browser-brain/model-gateway";

import type { BrowserWorker } from "@browser-brain/browser-worker";
import type { BrainConfig, BrainState, CheckpointStore, TaskSpec, Tracer } from "@browser-brain/shared";

import { createBrainGraph } from "./graph/builder";
import { applyHumanDecision, type HumanDecisionInput } from "./graph/human";
import type { BrainRuntime } from "./graph/runtime";
import { createInitialBrainState } from "./graph/state";
import { PlannerService } from "./planner/planner_service";
import { UnsupportedCapabilityInvoker, type CapabilityInvoker } from "./capabilities/base";
import { SkillRegistry } from "./skills/registry";
import { VerifierService } from "./verifier/verifier_service";

export interface BrainOrchestrator {
  runTask(taskSpec: TaskSpec, options?: { runId?: string; humanDecision?: HumanDecisionInput }): Promise<BrainState>;
}

export type { HumanDecisionInput } from "./graph/human";

export function createBrainOrchestrator(
  config: BrainConfig,
  worker: BrowserWorker,
  tracer: Tracer,
  checkpointStore: CheckpointStore,
  capabilityInvoker: CapabilityInvoker = new UnsupportedCapabilityInvoker(),
): BrainOrchestrator {
  const gateway = new LiteLLMRouter(config, tracer);
  const runtime: BrainRuntime = {
    config,
    worker,
    gateway,
    tracer,
    checkpointStore,
    planner: new PlannerService(config, gateway),
    verifier: new VerifierService(config, gateway),
    capabilityInvoker,
    skills: new SkillRegistry(),
  };

  const graph = createBrainGraph(runtime);

  return {
    async runTask(taskSpec, options) {
      const runId = options?.runId ?? `${taskSpec.taskId}-${Date.now()}`;
      const savedState = await checkpointStore.load(runId);
      if ((savedState?.status === "waiting_human" || savedState?.status === "completed" || savedState?.status === "failed") && !options?.humanDecision) {
        return savedState;
      }

      let initialState = savedState ?? createInitialBrainState(taskSpec, runId);
      if (options?.humanDecision) {
        initialState = applyHumanDecision(initialState, options.humanDecision);
      }

      const browserSession = await worker.initSession();
      if (initialState.currentUrl && initialState.currentUrl !== "about:blank" && (savedState || options?.humanDecision)) {
        const pageMeta = await worker.getPageMeta().catch(() => null);
        if (!pageMeta || pageMeta.url === "about:blank" || pageMeta.url !== initialState.currentUrl) {
          await worker.openPage(initialState.currentUrl);
        }
      }
      initialState = {
        ...initialState,
        browserSession,
      };

      const result = await graph.invoke(initialState, {
        configurable: {
          thread_id: runId,
        },
      });
      const finalState = {
        ...result,
        browserSession: await worker.getSessionInfo().catch(() => result.browserSession),
      };
      await checkpointStore.save(finalState);
      await tracer.flush();
      await worker.closeSession();
      return finalState;
    },
  };
}
