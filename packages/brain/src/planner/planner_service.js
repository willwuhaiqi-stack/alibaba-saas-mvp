import { buildMockPlan, buildPlannerPrompt } from "@browser-brain/model-gateway";
import { stepPlanSchema } from "@browser-brain/shared";
function extractStructuredJson(content) {
    const stripped = content
        .replace(/<think>[\s\S]*?<\/think>/gi, "")
        .replace(/^```json\s*/i, "")
        .replace(/```$/i, "")
        .trim();
    try {
        return JSON.parse(stripped);
    }
    catch {
        const firstBrace = stripped.indexOf("{");
        const lastBrace = stripped.lastIndexOf("}");
        if (firstBrace >= 0 && lastBrace > firstBrace) {
            return JSON.parse(stripped.slice(firstBrace, lastBrace + 1));
        }
    }
    throw new Error(`Unable to parse planner JSON from model output: ${content.slice(0, 200)}`);
}
function isSkillName(value) {
    return [
        "open_page",
        "observe_page",
        "read_table",
        "read_form",
        "search_keyword",
        "click_action",
        "fill_form",
        "submit_and_wait",
        "verify_status",
        "summarize_findings",
    ].includes(String(value));
}
function normalizeInput(value) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
        return value;
    }
    return {};
}
function deriveRiskLevel(skillName) {
    if (skillName === "submit_and_wait") {
        return "high_risk_write";
    }
    if (skillName === "click_action" || skillName === "fill_form") {
        return "low_risk_write";
    }
    return "read_only";
}
function normalizeDraftStep(step, index) {
    const skillName = isSkillName(step.skillName) ? step.skillName : isSkillName(step.skill) ? step.skill : null;
    if (!skillName) {
        return null;
    }
    const title = typeof step.title === "string"
        ? step.title
        : typeof step.action === "string"
            ? step.action
            : `${skillName} step ${index + 1}`;
    const input = normalizeInput(step.input ?? step.parameters);
    const normalized = {
        stepId: typeof step.stepId === "string" ? step.stepId : `step-${skillName}-${index + 1}`,
        title,
        skillName,
        intent: typeof step.intent === "string" ? step.intent : title,
        expectedOutcome: typeof step.expectedOutcome === "string" ? step.expectedOutcome : title,
        riskLevel: step.riskLevel === "read_only" || step.riskLevel === "low_risk_write" || step.riskLevel === "high_risk_write"
            ? step.riskLevel
            : deriveRiskLevel(skillName),
        readOnly: typeof step.readOnly === "boolean" ? step.readOnly : deriveRiskLevel(skillName) === "read_only",
        input,
    };
    return stepPlanSchema.parse(normalized);
}
function normalizePlannerResponse(content, fallback) {
    const parsed = extractStructuredJson(content);
    const rawSteps = Array.isArray(parsed.steps) ? parsed.steps : Array.isArray(parsed.plan) ? parsed.plan : [];
    const normalized = rawSteps
        .map((step, index) => normalizeDraftStep((step ?? {}), index))
        .filter((step) => step !== null);
    return normalized.length > 0 ? normalized : fallback;
}
export class PlannerService {
    config;
    router;
    constructor(config, router) {
        this.config = config;
        this.router = router;
    }
    async buildPlan(taskSpec, runId) {
        const prompt = buildPlannerPrompt(taskSpec);
        const fallback = buildMockPlan(taskSpec, this.config.execution.maxPlanSteps);
        const response = await this.router.invokeText({
            role: "planner_model",
            messages: [
                { role: "system", content: "Return JSON only." },
                { role: "user", content: prompt },
            ],
            metadata: {
                taskId: taskSpec.taskId,
                runId,
                nodeName: "plan",
                promptVersion: this.config.langfuse.promptVersion,
            },
            fallbackValue: () => JSON.stringify({ steps: fallback }),
        });
        return normalizePlannerResponse(response, fallback).slice(0, this.config.execution.maxPlanSteps);
    }
}
//# sourceMappingURL=planner_service.js.map