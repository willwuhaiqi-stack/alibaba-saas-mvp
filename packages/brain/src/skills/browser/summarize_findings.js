import { z } from "zod";
import { buildBrowserAssistPrompt, buildMockBrowserAssistSummary } from "@browser-brain/model-gateway";
import { actionResultSchema } from "@browser-brain/shared";
import { buildActionResult, buildFailedActionResult, withBrowserSpan } from "./helpers";
export const summarizeFindingsSkill = {
    skillName: "summarize_findings",
    description: "Summarize the latest structured findings.",
    inputSchema: z.object({}).passthrough(),
    outputSchema: actionResultSchema,
    riskLevel: "read_only",
    readOnly: true,
    retryPolicy: { maxAttempts: 1 },
    async execute(_input, context) {
        const startedAtMs = Date.now();
        try {
            const perception = context.state.lastPerception ?? (await withBrowserSpan(context, "summarize_findings", "observe", {
                instruction: "Summarize findings.",
            }, () => context.worker.observe("Summarize findings.")));
            const summary = await context.gateway.invokeText({
                role: "browser_assist_model",
                messages: [
                    { role: "system", content: "Return plain text only." },
                    { role: "user", content: buildBrowserAssistPrompt(context.state, perception) },
                ],
                metadata: {
                    taskId: context.state.taskId,
                    runId: context.state.runId,
                    stepId: context.state.currentStep?.stepId,
                    nodeName: "execute_skill",
                    skillName: "summarize_findings",
                    promptVersion: context.config.langfuse.promptVersion,
                },
                fallbackValue: () => buildMockBrowserAssistSummary(perception),
            });
            return buildActionResult(context.state, "summarize_findings", summary, { summary, perception }, [], startedAtMs);
        }
        catch (error) {
            return buildFailedActionResult(context.state, "summarize_findings", error, startedAtMs);
        }
    },
};
//# sourceMappingURL=summarize_findings.js.map