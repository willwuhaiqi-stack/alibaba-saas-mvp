function qualifyModel(model, provider) {
    return `${provider}/${model}`;
}
function buildCandidate(role, provider, providerName, model, options) {
    return {
        role,
        provider,
        providerName,
        model,
        qualifiedModel: provider === "mock" ? qualifyModel(model, providerName) : model,
        baseUrl: options?.baseUrl,
        apiKey: options?.apiKey,
        runtimeMode: options?.runtimeMode ?? (provider === "codex_local" ? "local_provider" : "real_provider"),
    };
}
export function resolveModelCandidates(config, role) {
    const defaultProvider = config.litellm.defaultProvider;
    const minimax = config.litellm.providers.minimax;
    const codexLocal = config.litellm.providers.codexLocal;
    const providerOverride = (role === "planner_model"
        ? config.litellm.plannerProvider
        : role === "verifier_model"
            ? config.litellm.verifierProvider
            : config.litellm.browserAssistProvider);
    const selectedProvider = providerOverride ?? defaultProvider;
    if (selectedProvider === "minimax") {
        const primaryModel = role === "planner_model"
            ? minimax.plannerModel
            : role === "verifier_model"
                ? minimax.verifierModel
                : minimax.browserAssistModel;
        const fallbacks = role === "planner_model"
            ? config.litellm.plannerFallbacks
            : role === "verifier_model"
                ? config.litellm.verifierFallbacks
                : config.litellm.browserAssistFallbacks;
        return [
            buildCandidate(role, "minimax", minimax.providerName, primaryModel, {
                baseUrl: minimax.baseUrl,
                apiKey: minimax.apiKey,
                runtimeMode: "real_provider",
            }),
            ...fallbacks.map((model) => buildCandidate(role, "minimax", minimax.providerName, model, {
                baseUrl: minimax.baseUrl,
                apiKey: minimax.apiKey,
                runtimeMode: "real_provider",
            })),
        ];
    }
    if (selectedProvider === "codex_local") {
        if (!codexLocal.model) {
            return [];
        }
        return [
            buildCandidate(role, "codex_local", codexLocal.providerName, codexLocal.model, {
                baseUrl: codexLocal.baseUrl,
                apiKey: codexLocal.apiKey,
                runtimeMode: "local_provider",
            }),
        ];
    }
    return [
        buildCandidate(role, "mock", "mock", role, {
            runtimeMode: "mock_fallback",
        }),
    ];
}
//# sourceMappingURL=models.js.map