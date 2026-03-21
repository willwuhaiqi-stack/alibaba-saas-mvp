import { z } from "zod";
import { actionResultSchema } from "@browser-brain/shared";
import { buildActionResult, buildFailedActionResult, withBrowserSpan } from "./helpers";
export const fillFormSkill = {
    skillName: "fill_form",
    description: "Fill a form with named values.",
    inputSchema: z.object({ values: z.record(z.string()) }),
    outputSchema: actionResultSchema,
    riskLevel: "low_risk_write",
    readOnly: false,
    retryPolicy: { maxAttempts: 1 },
    async execute(input, context) {
        const startedAtMs = Date.now();
        try {
            const values = input.values;
            const meta = await withBrowserSpan(context, "fill_form", "act", {
                instruction: "Fill the requested form.",
                fieldCount: Object.keys(values).length,
            }, () => context.worker.act("Fill the requested form.", {
                action: "fill",
                formValues: values,
                riskLevel: "low_risk_write",
            }));
            return buildActionResult(context.state, "fill_form", "Form fields were filled.", {
                ...meta,
                fieldCount: Object.keys(values).length,
            }, [], startedAtMs);
        }
        catch (error) {
            return buildFailedActionResult(context.state, "fill_form", error, startedAtMs);
        }
    },
};
//# sourceMappingURL=fill_form.js.map