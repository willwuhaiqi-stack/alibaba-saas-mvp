import { nowIso } from "@browser-brain/shared";
import { appendStepRecord } from "../state";
export async function finalizeNode(state) {
    const completedSteps = Array.from(new Set(state.stepRecords
        .filter((record) => record.nodeName === "verify_step" && record.status === "completed")
        .map((record) => record.stepId)));
    const finalStatus = state.status === "failed" ? "failed" : state.status === "waiting_human" ? "waiting_human" : "completed";
    const finalReport = {
        status: finalStatus,
        summary: finalStatus === "completed"
            ? `Completed ${completedSteps.length} steps.`
            : finalStatus === "waiting_human"
                ? "Execution paused for human approval."
                : state.error?.message ?? "Execution failed.",
        completedSteps,
        failedStepId: finalStatus === "failed" ? state.currentStep?.stepId : undefined,
        verificationSummary: state.verificationResult?.reason ?? "No verification recorded.",
        fallbackSummary: "Planner and verifier fall back to deterministic logic when LiteLLM is unavailable, while browser observation stays structured-first.",
        artifactPaths: state.artifacts.map((artifact) => artifact.path),
    };
    return {
        status: finalStatus,
        finalReport,
        resumeNode: finalStatus === "waiting_human" ? state.resumeNode : "finalize",
        stepRecords: appendStepRecord(state, {
            stepId: "finalize",
            nodeName: "finalize",
            status: "completed",
            timestamp: nowIso(),
            details: { ...finalReport },
        }),
    };
}
//# sourceMappingURL=finalize.js.map