import { z } from "zod";
import { actionResultSchema } from "@browser-brain/shared";
import { buildActionResult, buildFailedActionResult, withBrowserSpan } from "./helpers";
export const verifyStatusSkill = {
    skillName: "verify_status",
    description: "Verify the current page status against expectations.",
    inputSchema: z.object({
        expectedText: z.string().optional(),
        expectedUrlIncludes: z.string().optional(),
    }),
    outputSchema: actionResultSchema,
    riskLevel: "read_only",
    readOnly: true,
    retryPolicy: { maxAttempts: 1 },
    async execute(input, context) {
        const startedAtMs = Date.now();
        try {
            const perception = await withBrowserSpan(context, "verify_status", "observe", {
                instruction: "Verify current status.",
            }, () => context.worker.observe("Verify current status."));
            const passed = (input.expectedText ? perception.visibleTextBlocks.some((block) => block.includes(String(input.expectedText))) : true) &&
                (input.expectedUrlIncludes ? perception.url.includes(String(input.expectedUrlIncludes)) : true);
            return buildActionResult(context.state, "verify_status", passed ? "Expected status confirmed." : "Expected status not confirmed.", {
                passed,
                expectedText: input.expectedText,
                expectedUrlIncludes: input.expectedUrlIncludes,
            }, [], startedAtMs);
        }
        catch (error) {
            return buildFailedActionResult(context.state, "verify_status", error, startedAtMs);
        }
    },
};
//# sourceMappingURL=verify_status.js.map