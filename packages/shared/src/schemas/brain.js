import { z } from "zod";
export const riskLevelSchema = z.enum(["read_only", "low_risk_write", "high_risk_write"]);
export const skillNameSchema = z.enum([
    "open_page",
    "observe_page",
    "read_table",
    "read_form",
    "search_keyword",
    "click_action",
    "fill_form",
    "submit_and_wait",
    "verify_status",
    "summarize_findings",
]);
export const stepPlanSchema = z.object({
    stepId: z.string().min(1),
    title: z.string().min(1),
    skillName: skillNameSchema,
    intent: z.string().min(1),
    expectedOutcome: z.string().min(1),
    riskLevel: riskLevelSchema,
    readOnly: z.boolean(),
    input: z.record(z.unknown()),
});
export const taskSpecSchema = z.object({
    taskId: z.string().min(1),
    title: z.string().min(1),
    goal: z.string().min(1),
    startUrl: z.string().min(1),
    allowedDomains: z.array(z.string().min(1)),
    expectedOutcome: z.string().min(1),
    expectedOutput: z.string().min(1).optional(),
    constraints: z.array(z.string().min(1)).optional(),
    mode: z.enum(["read_only", "read_then_write", "write"]).optional(),
    preferredSkills: z.array(skillNameSchema).optional(),
    searchKeywords: z.array(z.string().min(1)).optional(),
    approvalTokens: z.array(z.string().min(1)).optional(),
    browserSession: z
        .object({
        profileId: z.string().optional(),
        accountId: z.string().optional(),
        persistProfile: z.boolean().optional(),
        reuseCookies: z.boolean().optional(),
        storageStatePath: z.string().optional(),
        loginCheck: z
            .object({
            urlIncludes: z.array(z.string()).optional(),
            cookieNames: z.array(z.string()).optional(),
            textIncludes: z.array(z.string()).optional(),
        })
            .optional(),
    })
        .optional(),
    input: z.record(z.unknown()).optional(),
});
export const actionArtifactSchema = z.object({
    kind: z.enum(["screenshot", "json", "text", "html", "trace"]),
    label: z.string().min(1),
    path: z.string().min(1),
});
export const actionResultSchema = z.object({
    stepId: z.string().min(1),
    skillName: skillNameSchema,
    status: z.enum(["success", "failed", "blocked"]),
    summary: z.string().min(1),
    data: z.record(z.unknown()).optional(),
    artifacts: z.array(actionArtifactSchema),
    startedAt: z.string().min(1),
    completedAt: z.string().min(1),
    durationMs: z.number().nonnegative(),
    error: z
        .object({
        code: z.string().min(1),
        message: z.string().min(1),
    })
        .optional(),
});
export const verificationResultSchema = z.object({
    passed: z.boolean(),
    reason: z.string().min(1),
    shouldRetry: z.boolean(),
    shouldReplan: z.boolean(),
    shouldInterrupt: z.boolean(),
    nextHint: z.string().nullable(),
    errorType: z.string().optional(),
});
//# sourceMappingURL=brain.js.map