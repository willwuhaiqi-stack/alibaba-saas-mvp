import { nowIso, type BrainState } from "@browser-brain/shared";

import { appendStepRecord } from "../state";

export async function intakeNode(state: BrainState): Promise<Partial<BrainState>> {
  return {
    status: "running",
    currentUrl: state.taskSpec.startUrl,
    resumeNode: "plan",
    stepRecords: appendStepRecord(state, {
      stepId: "intake",
      nodeName: "intake",
      status: "completed",
      timestamp: nowIso(),
      details: {
        title: state.taskSpec.title,
      },
    }),
  };
}
