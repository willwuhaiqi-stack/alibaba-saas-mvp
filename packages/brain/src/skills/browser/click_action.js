import { z } from "zod";
import { actionResultSchema } from "@browser-brain/shared";
import { buildActionResult, buildFailedActionResult, withBrowserSpan } from "./helpers";
export const clickActionSkill = {
    skillName: "click_action",
    description: "Perform a single click action.",
    inputSchema: z.object({ selector: z.string().optional(), targetText: z.string().optional() }),
    outputSchema: actionResultSchema,
    riskLevel: "low_risk_write",
    readOnly: false,
    retryPolicy: { maxAttempts: 1 },
    async execute(input, context) {
        const startedAtMs = Date.now();
        try {
            const meta = await withBrowserSpan(context, "click_action", "act", {
                instruction: "Click the requested action.",
                selector: input.selector,
                targetText: input.targetText,
            }, () => context.worker.act("Click the requested action.", {
                action: "click",
                selector: input.selector ? String(input.selector) : undefined,
                targetText: input.targetText ? String(input.targetText) : undefined,
                riskLevel: "low_risk_write",
            }));
            return buildActionResult(context.state, "click_action", "Click action completed.", { ...meta }, [], startedAtMs);
        }
        catch (error) {
            return buildFailedActionResult(context.state, "click_action", error, startedAtMs);
        }
    },
};
//# sourceMappingURL=click_action.js.map