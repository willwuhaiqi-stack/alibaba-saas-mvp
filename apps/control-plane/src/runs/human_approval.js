export function loadRunTaskOptionsFromEnv() {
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
//# sourceMappingURL=human_approval.js.map