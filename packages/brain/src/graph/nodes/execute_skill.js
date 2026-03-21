import { nowIso } from "@browser-brain/shared";
import { appendStepRecord } from "../state";
export function createExecuteSkillNode(runtime) {
    return async function executeSkillNode(state) {
        if (!state.currentStep || !state.currentSkill) {
            return {
                status: "failed",
                error: {
                    code: "MISSING_CURRENT_STEP",
                    message: "No current step selected before execute_skill.",
                },
            };
        }
        const result = await runtime.skills.execute(state.currentSkill, state.currentStep.input, {
            config: runtime.config,
            state,
            worker: runtime.worker,
            gateway: runtime.gateway,
            tracer: runtime.tracer,
        });
        const browserSession = await runtime.worker.getSessionInfo().catch(() => state.browserSession);
        const data = result.data ?? {};
        const perception = "perception" in data ? data.perception : state.lastPerception;
        const currentUrl = typeof data.url === "string"
            ? data.url
            : perception?.url ?? state.currentUrl;
        return {
            currentUrl,
            browserSession: browserSession ?? null,
            lastPerception: perception ?? state.lastPerception,
            lastActionResult: result,
            resumeNode: "verify_step",
            artifacts: [...state.artifacts, ...result.artifacts],
            stepRecords: appendStepRecord(state, {
                stepId: state.currentStep.stepId,
                nodeName: "execute_skill",
                status: result.status === "success" ? "completed" : "failed",
                skillName: state.currentSkill,
                timestamp: nowIso(),
                details: {
                    summary: result.summary,
                    browserProfileId: browserSession?.profileId,
                },
            }),
        };
    };
}
//# sourceMappingURL=execute_skill.js.map