import type { HumanDecisionInput } from "@browser-brain/brain";

export interface RunTaskOptions {
  runId?: string;
  humanDecision?: HumanDecisionInput;
}

export function loadRunTaskOptionsFromEnv(): RunTaskOptions {
  const runId = process.env.BRAIN_RUN_ID?.trim() || undefined;
  const decision = process.env.BRAIN_HUMAN_DECISION?.trim().toLowerCase();

  if (decision !== "approved" && decision !== "rejected") {
    return { runId };
  }

  return {
    runId,
    humanDecision: {
      decision,
      note: process.env.BRAIN_HUMAN_DECISION_NOTE?.trim() || undefined,
    },
  };
}
