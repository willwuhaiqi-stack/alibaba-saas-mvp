import { z } from "zod";
import { actionResultSchema } from "@browser-brain/shared";
import { buildActionResult, buildFailedActionResult, withBrowserSpan } from "./helpers";
export const searchKeywordSkill = {
    skillName: "search_keyword",
    description: "Search the current structured perception for a keyword.",
    inputSchema: z.object({ keyword: z.string().min(1) }),
    outputSchema: actionResultSchema,
    riskLevel: "read_only",
    readOnly: true,
    retryPolicy: { maxAttempts: 1 },
    async execute(input, context) {
        const startedAtMs = Date.now();
        try {
            const keyword = String(input.keyword);
            const perception = await withBrowserSpan(context, "search_keyword", "observe", {
                instruction: `Search ${keyword}.`,
            }, () => context.worker.observe(`Search ${keyword}.`));
            const matchCount = perception.visibleTextBlocks.filter((block) => block.toLowerCase().includes(keyword.toLowerCase())).length;
            return buildActionResult(context.state, "search_keyword", `Keyword ${keyword} matched ${matchCount} blocks.`, {
                keyword,
                matchCount,
            }, [], startedAtMs);
        }
        catch (error) {
            return buildFailedActionResult(context.state, "search_keyword", error, startedAtMs);
        }
    },
};
//# sourceMappingURL=search_keyword.js.map