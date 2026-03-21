import { resolveModelCandidates } from "@browser-brain/model-gateway";
function buildRoleStatus(config, role) {
    const candidate = resolveModelCandidates(config, role)[0];
    return {
        role,
        provider: candidate?.provider ?? null,
        providerName: candidate?.providerName ?? null,
        model: candidate?.model ?? null,
        qualifiedModel: candidate?.qualifiedModel ?? null,
        mode: candidate?.runtimeMode ?? null,
        baseUrl: candidate?.baseUrl ?? null,
    };
}
export function buildProviderStatus(config) {
    const planner = buildRoleStatus(config, "planner_model");
    const verifier = buildRoleStatus(config, "verifier_model");
    const browserAssist = buildRoleStatus(config, "browser_assist_model");
    const modes = new Set([planner.mode, verifier.mode, browserAssist.mode].filter(Boolean));
    const providers = new Set([planner.provider, verifier.provider, browserAssist.provider].filter(Boolean));
    return {
        defaultProvider: config.litellm.defaultProvider,
        provider: providers.size === 1 ? planner.provider : "mixed",
        modelMapping: {
            planner,
            verifier,
            browserAssist,
        },
        mode: modes.size === 1 ? planner.mode : "mixed",
        litellmEnabled: config.litellm.enabled,
        allowMockFallback: config.litellm.allowMockFallback,
        checkedAt: new Date().toISOString(),
    };
}
//# sourceMappingURL=provider_status.js.map