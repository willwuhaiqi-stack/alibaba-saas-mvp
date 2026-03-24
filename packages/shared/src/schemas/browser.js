import { z } from "zod";
export const tableSummarySchema = z.object({
    name: z.string(),
    headers: z.array(z.string()),
    rowCount: z.number().nonnegative(),
    rows: z.array(z.array(z.string())),
});
export const formSummarySchema = z.object({
    name: z.string(),
    fields: z.array(z.object({
        label: z.string(),
        name: z.string(),
        type: z.string(),
        value: z.string(),
    })),
});
export const controlSummarySchema = z.object({
    role: z.string(),
    text: z.string(),
    disabled: z.boolean(),
});
export const linkSummarySchema = z.object({
    text: z.string(),
    href: z.string(),
});
export const structuredPerceptionSchema = z.object({
    url: z.string().min(1),
    title: z.string().min(1),
    domSummary: z.array(z.string()),
    visibleTextBlocks: z.array(z.string()),
    linkSummaries: z.array(linkSummarySchema).default([]),
    tableSummaries: z.array(tableSummarySchema),
    formSummaries: z.array(formSummarySchema),
    controlSummaries: z.array(controlSummarySchema),
    stateTags: z.array(z.string()),
    navigationContext: z.array(z.string()),
});
//# sourceMappingURL=browser.js.map
