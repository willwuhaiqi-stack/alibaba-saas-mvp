import { LiteLLMRouter } from "@browser-brain/model-gateway";
import { createBrainGraph } from "./graph/builder";
import { applyHumanDecision } from "./graph/human";
import { createInitialBrainState } from "./graph/state";
import { PlannerService } from "./planner/planner_service";
import { SkillRegistry } from "./skills/registry";
import { VerifierService } from "./verifier/verifier_service";
export function createBrainOrchestrator(config, worker, tracer, checkpointStore) {
    const gateway = new LiteLLMRouter(config, tracer);
    const runtime = {
        config,
        worker,
        gateway,
        tracer,
        checkpointStore,
        planner: new PlannerService(config, gateway),
        verifier: new VerifierService(config, gateway),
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
//# sourceMappingURL=index.js.map