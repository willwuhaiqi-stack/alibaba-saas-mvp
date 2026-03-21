import { nowIso } from "@browser-brain/shared";
import { appendStepRecord } from "../state";
export async function intakeNode(state) {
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
//# sourceMappingURL=intake.js.map