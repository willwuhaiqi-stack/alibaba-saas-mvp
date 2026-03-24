import { createBrainOrchestrator } from "@browser-brain/brain";
import { StagehandAdapter } from "@browser-brain/browser-worker";
import { LangfuseTracer } from "@browser-brain/observability";
import type { BrainConfig, BrainState, TaskSpec } from "@browser-brain/shared";

import { JsonCheckpointStore } from "../runs/json_checkpoint_store";
import type { RunTaskOptions } from "../runs/human_approval";
import { createControlPlaneCapabilityInvoker } from "../runs/brain_capability_invocation";

export async function runTask(config: BrainConfig, taskSpec: TaskSpec, options?: RunTaskOptions): Promise<BrainState> {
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
  const orchestrator = createBrainOrchestrator(
    config,
    worker,
    tracer,
    checkpointStore,
    createControlPlaneCapabilityInvoker(config),
  );
  return orchestrator.runTask(taskSpec, options);
}
