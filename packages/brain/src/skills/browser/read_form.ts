import { z } from "zod";

import { actionResultSchema, formSummarySchema } from "@browser-brain/shared";

import { buildActionResult, buildFailedActionResult, withBrowserSpan } from "./helpers";
import type { SkillDefinition } from "../base";

export const readFormSkill: SkillDefinition = {
  skillName: "read_form",
  description: "Read visible form fields.",
  inputSchema: z.object({}).passthrough(),
  outputSchema: actionResultSchema,
  riskLevel: "read_only",
  readOnly: true,
  retryPolicy: { maxAttempts: 1 },
  async execute(_input, context) {
    const startedAtMs = Date.now();
    try {
      const forms = await withBrowserSpan(context, "read_form", "extract", {
        instruction: "Extract visible forms.",
        mode: "form",
      }, () =>
        context.worker.extract<z.infer<typeof formSummarySchema>[]>(
          "Extract visible forms.",
          z.array(formSummarySchema),
          "form",
        ));
      const firstForm = forms[0] ?? null;
      return buildActionResult(context.state, "read_form", firstForm ? `Read form ${firstForm.name}` : "No form found.", {
        forms,
        fieldCount: firstForm?.fields.length ?? 0,
      }, [], startedAtMs);
    } catch (error) {
      return buildFailedActionResult(context.state, "read_form", error as Error, startedAtMs);
    }
  },
};
