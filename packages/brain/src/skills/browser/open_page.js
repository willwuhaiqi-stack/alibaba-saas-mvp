import { z } from "zod";
import { actionResultSchema } from "@browser-brain/shared";
import { assertAllowedUrl, buildActionResult, buildFailedActionResult } from "./helpers";
export const openPageSkill = {
    skillName: "open_page",
    description: "Open the target page in the browser worker.",
    inputSchema: z.object({ url: z.string().url().optional() }),
    outputSchema: actionResultSchema,
    riskLevel: "read_only",
    readOnly: true,
    retryPolicy: { maxAttempts: 1 },
    async execute(input, context) {
        const startedAtMs = Date.now();
        try {
            const targetUrl = input.url ?? context.state.taskSpec.startUrl;
            assertAllowedUrl(context.state, targetUrl);
            const meta = await context.worker.openPage(targetUrl);
            const screenshot = await context.worker.screenshot("open-page");
            return buildActionResult(context.state, "open_page", `Opened ${meta.title}`, { ...meta }, [
                { kind: "screenshot", label: "open-page", path: screenshot },
            ], startedAtMs);
        }
        catch (error) {
            return buildFailedActionResult(context.state, "open_page", error, startedAtMs);
        }
    },
};
//# sourceMappingURL=open_page.js.map