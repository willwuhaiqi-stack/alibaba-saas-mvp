import { z } from "zod";
import { actionResultSchema } from "@browser-brain/shared";
import { buildActionResult, buildFailedActionResult, withBrowserSpan } from "./helpers";
export const observePageSkill = {
    skillName: "observe_page",
    description: "Collect structured page perception.",
    inputSchema: z.object({}).passthrough(),
    outputSchema: actionResultSchema,
    riskLevel: "read_only",
    readOnly: true,
    retryPolicy: { maxAttempts: 1 },
    async execute(_input, context) {
        const startedAtMs = Date.now();
        try {
            const perception = await withBrowserSpan(context, "observe_page", "observe", {
                instruction: "Observe the current page.",
            }, () => context.worker.observe("Observe the current page."));
            return buildActionResult(context.state, "observe_page", "Collected structured page perception.", { perception }, [], startedAtMs);
        }
        catch (error) {
            return buildFailedActionResult(context.state, "observe_page", error, startedAtMs);
        }
    },
};
//# sourceMappingURL=observe_page.js.map