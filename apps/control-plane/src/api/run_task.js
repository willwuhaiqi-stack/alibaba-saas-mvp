import { createBrainOrchestrator } from "@browser-brain/brain";
import { StagehandAdapter } from "@browser-brain/browser-worker";
import { LangfuseTracer } from "@browser-brain/observability";
import { JsonCheckpointStore } from "../runs/json_checkpoint_store";
export async function runTask(config, taskSpec, options) {
    const worker = new StagehandAdapter({
        executablePath: config.browser.executablePath,
        channel: config.browser.channel,
        headless: config.browser.headless,
        slowMoMs: config.browser.slowMoMs,
        timeoutMs: config.browser.timeoutMs,
        stagehandEnabled: config.browser.stagehandEnabled,
        screenshotsDir: config.browser.screenshotsDir,
        profilesDir: config.browser.profilesDir,
        profileId: config.browser.defaultProfileId,
        accountId: config.browser.defaultAccountId,
        persistProfile: config.browser.persistProfile,
        reuseCookies: config.browser.reuseCookies,
        storageStatePath: config.browser.storageStatePath,
        sessionConfig: taskSpec.browserSession,
    });
    const tracer = new LangfuseTracer(config);
    const checkpointStore = new JsonCheckpointStore(config.app.checkpointDir);
    const orchestrator = createBrainOrchestrator(config, worker, tracer, checkpointStore);
    return orchestrator.runTask(taskSpec, options);
}
//# sourceMappingURL=run_task.js.map