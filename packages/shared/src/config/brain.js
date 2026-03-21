import path from "node:path";
import { existsSync, readFileSync } from "node:fs";
import { config as loadDotEnv } from "dotenv";
import { parse as parseDotEnv } from "dotenv";
import { z } from "zod";
const fallbackListSchema = z.preprocess((value) => {
    if (Array.isArray(value)) {
        return value;
    }
    if (typeof value !== "string" || value.trim().length === 0) {
        return [];
    }
    return value.split(",").map((item) => item.trim()).filter(Boolean);
}, z.array(z.string()));
const brainConfigSchema = z.object({
    app: z.object({
        rootDir: z.string(),
        reportsDir: z.string(),
        checkpointDir: z.string(),
        artifactsDir: z.string(),
        defaultTaskPath: z.string(),
    }),
    browser: z.object({
        headless: z.boolean(),
        timeoutMs: z.number().int().positive(),
        slowMoMs: z.number().int().nonnegative(),
        executablePath: z.string().optional(),
        channel: z.string().optional(),
        stagehandEnabled: z.boolean(),
        stagehandModel: z.string(),
        screenshotsDir: z.string(),
        profilesDir: z.string(),
        defaultProfileId: z.string(),
        defaultAccountId: z.string().optional(),
        persistProfile: z.boolean(),
        reuseCookies: z.boolean(),
        storageStatePath: z.string().optional(),
    }),
    litellm: z.object({
        enabled: z.boolean(),
        timeoutMs: z.number().int().positive(),
        retries: z.number().int().nonnegative(),
        defaultProvider: z.enum(["minimax", "codex_local", "mock"]),
        allowMockFallback: z.boolean(),
        plannerProvider: z.string().optional(),
        verifierProvider: z.string().optional(),
        browserAssistProvider: z.string().optional(),
        plannerFallbacks: fallbackListSchema,
        verifierFallbacks: fallbackListSchema,
        browserAssistFallbacks: fallbackListSchema,
        providers: z.object({
            minimax: z.object({
                enabled: z.boolean(),
                providerName: z.string(),
                baseUrl: z.string(),
                apiKey: z.string().optional(),
                plannerModel: z.string(),
                verifierModel: z.string(),
                browserAssistModel: z.string(),
            }),
            codexLocal: z.object({
                enabled: z.boolean(),
                providerName: z.string(),
                baseUrl: z.string().optional(),
                apiKey: z.string().optional(),
                model: z.string().optional(),
            }),
        }),
    }),
    langfuse: z.object({
        enabled: z.boolean(),
        baseUrl: z.string(),
        publicKey: z.string().optional(),
        secretKey: z.string().optional(),
        promptVersion: z.string(),
        flushAt: z.number().int().positive(),
    }),
    execution: z.object({
        maxRetriesPerStep: z.number().int().nonnegative(),
        maxPlanSteps: z.number().int().positive(),
        autoApproveLowRisk: z.boolean(),
        autoApproveHighRisk: z.boolean(),
    }),
});
function getBoolean(value, fallback) {
    if (value === undefined) {
        return fallback;
    }
    return ["1", "true", "yes", "on"].includes(value.toLowerCase());
}
function getNumber(value, fallback) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
}
let envLoaded = false;
let envLocalKeys = new Set();
const providerEnvKeys = new Set([
    "BRAIN_DEFAULT_PROVIDER",
    "LITELLM_ENABLED",
    "BRAIN_ALLOW_MOCK_FALLBACK",
    "MINIMAX_API_KEY",
    "MINIMAX_BASE_URL",
    "MINIMAX_PROVIDER_NAME",
    "MINIMAX_PLANNER_MODEL",
    "MINIMAX_VERIFIER_MODEL",
    "MINIMAX_BROWSER_ASSIST_MODEL",
    "CODEX_LOCAL_ENABLED",
    "CODEX_LOCAL_PROVIDER_NAME",
    "CODEX_LOCAL_BASE_URL",
    "CODEX_LOCAL_API_KEY",
    "CODEX_LOCAL_MODEL",
]);
function loadEnvironmentFiles(rootDir) {
    if (envLoaded) {
        return;
    }
    const explicitEnvKeys = new Set(Object.keys(process.env).filter((key) => process.env[key] !== undefined));
    loadDotEnv({ path: path.resolve(rootDir, ".env"), override: false });
    const envLocalPath = path.resolve(rootDir, ".env.local");
    if (existsSync(envLocalPath)) {
        const envLocal = parseDotEnv(readFileSync(envLocalPath, "utf8"));
        envLocalKeys = new Set(Object.keys(envLocal));
        for (const [key, value] of Object.entries(envLocal)) {
            if (providerEnvKeys.has(key) || !explicitEnvKeys.has(key)) {
                process.env[key] = value;
            }
        }
    }
    envLoaded = true;
}
export function loadBrainConfig(rootDir) {
    loadEnvironmentFiles(rootDir);
    const reportsDir = path.resolve(rootDir, process.env.BRAIN_REPORTS_DIR ?? "reports");
    const checkpointDir = path.resolve(rootDir, process.env.BRAIN_CHECKPOINT_DIR ?? "storage/checkpoints");
    const artifactsDir = path.resolve(rootDir, process.env.BRAIN_ARTIFACTS_DIR ?? "storage/artifacts");
    const defaultProvider = (process.env.BRAIN_DEFAULT_PROVIDER?.trim() || "minimax");
    return brainConfigSchema.parse({
        app: {
            rootDir,
            reportsDir,
            checkpointDir,
            artifactsDir,
            defaultTaskPath: path.resolve(rootDir, process.env.BRAIN_TASK_FILE ?? "apps/control-plane/demo/demo-task.json"),
        },
        browser: {
            headless: getBoolean(process.env.BRAIN_HEADLESS, true),
            timeoutMs: getNumber(process.env.BRAIN_TIMEOUT_MS, 20_000),
            slowMoMs: getNumber(process.env.BRAIN_SLOW_MO_MS, 0),
            executablePath: process.env.BRAIN_BROWSER_EXECUTABLE?.trim() || undefined,
            channel: process.env.BRAIN_BROWSER_CHANNEL?.trim() || undefined,
            stagehandEnabled: getBoolean(process.env.STAGEHAND_ENABLE, false),
            stagehandModel: process.env.STAGEHAND_MODEL ?? "gpt-4.1-mini",
            screenshotsDir: path.resolve(artifactsDir, "screenshots"),
            profilesDir: path.resolve(rootDir, process.env.BRAIN_BROWSER_PROFILES_DIR ?? "storage/browser-profiles"),
            defaultProfileId: process.env.BRAIN_BROWSER_PROFILE_ID ?? "default",
            defaultAccountId: process.env.BRAIN_BROWSER_ACCOUNT_ID?.trim() || undefined,
            persistProfile: getBoolean(process.env.BRAIN_BROWSER_PERSIST_PROFILE, true),
            reuseCookies: getBoolean(process.env.BRAIN_BROWSER_REUSE_COOKIES, true),
            storageStatePath: process.env.BRAIN_BROWSER_STORAGE_STATE_PATH?.trim()
                ? path.resolve(rootDir, process.env.BRAIN_BROWSER_STORAGE_STATE_PATH)
                : undefined,
        },
        litellm: {
            enabled: getBoolean(process.env.LITELLM_ENABLED, false),
            timeoutMs: getNumber(process.env.LITELLM_TIMEOUT_MS, 45_000),
            retries: getNumber(process.env.LITELLM_RETRIES, 1),
            defaultProvider,
            allowMockFallback: getBoolean(envLocalKeys.has("BRAIN_ALLOW_MOCK_FALLBACK") ? process.env.BRAIN_ALLOW_MOCK_FALLBACK : undefined, defaultProvider === "mock"),
            plannerProvider: process.env.LITELLM_PLANNER_PROVIDER?.trim() || undefined,
            verifierProvider: process.env.LITELLM_VERIFIER_PROVIDER?.trim() || undefined,
            browserAssistProvider: process.env.LITELLM_BROWSER_ASSIST_PROVIDER?.trim() || undefined,
            plannerFallbacks: process.env.LITELLM_PLANNER_FALLBACKS,
            verifierFallbacks: process.env.LITELLM_VERIFIER_FALLBACKS,
            browserAssistFallbacks: process.env.LITELLM_BROWSER_ASSIST_FALLBACKS,
            providers: {
                minimax: {
                    enabled: getBoolean(process.env.LITELLM_ENABLED, false) && defaultProvider === "minimax",
                    providerName: process.env.MINIMAX_PROVIDER_NAME ?? "minimax",
                    baseUrl: process.env.MINIMAX_BASE_URL ?? "https://api.minimaxi.com/v1",
                    apiKey: process.env.MINIMAX_API_KEY?.trim() || undefined,
                    plannerModel: process.env.MINIMAX_PLANNER_MODEL ?? "MiniMax-M2.1",
                    verifierModel: process.env.MINIMAX_VERIFIER_MODEL ?? "MiniMax-M2.1",
                    browserAssistModel: process.env.MINIMAX_BROWSER_ASSIST_MODEL ?? "MiniMax-M2.1",
                },
                codexLocal: {
                    enabled: getBoolean(process.env.CODEX_LOCAL_ENABLED, false),
                    providerName: process.env.CODEX_LOCAL_PROVIDER_NAME ?? "codex_local",
                    baseUrl: process.env.CODEX_LOCAL_BASE_URL?.trim() || undefined,
                    apiKey: process.env.CODEX_LOCAL_API_KEY?.trim() || undefined,
                    model: process.env.CODEX_LOCAL_MODEL?.trim() || undefined,
                },
            },
        },
        langfuse: {
            enabled: getBoolean(process.env.LANGFUSE_ENABLED, false),
            baseUrl: process.env.LANGFUSE_BASE_URL ?? "http://127.0.0.1:3001",
            publicKey: process.env.LANGFUSE_PUBLIC_KEY?.trim() || undefined,
            secretKey: process.env.LANGFUSE_SECRET_KEY?.trim() || undefined,
            promptVersion: process.env.LANGFUSE_PROMPT_VERSION ?? "v1",
            flushAt: getNumber(process.env.LANGFUSE_FLUSH_AT, 10),
        },
        execution: {
            maxRetriesPerStep: getNumber(process.env.BRAIN_MAX_RETRIES_PER_STEP, 2),
            maxPlanSteps: getNumber(process.env.BRAIN_MAX_PLAN_STEPS, 8),
            autoApproveLowRisk: getBoolean(process.env.BRAIN_AUTO_APPROVE_LOW_RISK, true),
            autoApproveHighRisk: getBoolean(process.env.BRAIN_AUTO_APPROVE_HIGH_RISK, false),
        },
    });
}
//# sourceMappingURL=brain.js.map