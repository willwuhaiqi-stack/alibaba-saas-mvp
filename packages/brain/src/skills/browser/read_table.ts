import { z } from "zod";

import { actionResultSchema, tableSummarySchema } from "@browser-brain/shared";

import { buildActionResult, buildFailedActionResult, withBrowserSpan } from "./helpers";
import type { SkillDefinition } from "../base";

export const readTableSkill: SkillDefinition = {
  skillName: "read_table",
  description: "Read visible table data.",
  inputSchema: z.object({}).passthrough(),
  outputSchema: actionResultSchema,
  riskLevel: "read_only",
  readOnly: true,
  retryPolicy: { maxAttempts: 1 },
  async execute(_input, context) {
    const startedAtMs = Date.now();
    try {
      const tables = await withBrowserSpan(context, "read_table", "extract", {
        instruction: "Extract visible table data.",
        mode: "table",
      }, () =>
        context.worker.extract<z.infer<typeof tableSummarySchema>[]>(
          "Extract visible table data.",
          z.array(tableSummarySchema),
          "table",
        ));
      const firstTable = tables[0] ?? null;
      return buildActionResult(context.state, "read_table", firstTable ? `Read table ${firstTable.name}` : "No table found.", {
        tables,
        rowCount: firstTable?.rowCount ?? 0,
      }, [], startedAtMs);
    } catch (error) {
      return buildFailedActionResult(context.state, "read_table", error as Error, startedAtMs);
    }
  },
};
