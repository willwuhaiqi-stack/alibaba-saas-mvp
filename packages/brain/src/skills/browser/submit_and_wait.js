import { z } from "zod";
import { actionResultSchema } from "@browser-brain/shared";
import { buildActionResult, buildFailedActionResult, withBrowserSpan } from "./helpers";
export const submitAndWaitSkill = {
    skillName: "submit_and_wait",
    description: "Submit a form and wait for the next page state.",
    inputSchema: z.object({ selector: z.string().optional(), targetText: z.string().optional() }),
    outputSchema: actionResultSchema,
    riskLevel: "high_risk_write",
    readOnly: false,
    retryPolicy: { maxAttempts: 1 },
    async execute(input, context) {
        const startedAtMs = Date.now();
        try {
            const meta = await withBrowserSpan(context, "submit_and_wait", "act", {
                instruction: "Submit and wait.",
                selector: input.selector,
                targetText: input.targetText,
            }, () => context.worker.act("Submit and wait.", {
                action: "submit",
                selector: input.selector ? String(input.selector) : undefined,
                targetText: input.targetText ? String(input.targetText) : undefined,
                riskLevel: "high_risk_write",
            }));
            return buildActionResult(context.state, "submit_and_wait", "Submit action completed.", { ...meta }, [], startedAtMs);
        }
        catch (error) {
            return buildFailedActionResult(context.state, "submit_and_wait", error, startedAtMs);
        }
    },
};
//# sourceMappingURL=submit_and_wait.js.map