import { resolveModelCandidates } from "@browser-brain/model-gateway";
import type { BrainConfig, ModelRole } from "@browser-brain/shared";

interface ProviderRoleStatus {
  role: ModelRole;
  provider: string | null;
  providerName: string | null;
  model: string | null;
  qualifiedModel: string | null;
  mode: string | null;
  baseUrl: string | null;
}

function buildRoleStatus(config: BrainConfig, role: ModelRole): ProviderRoleStatus {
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

export function buildProviderStatus(config: BrainConfig) {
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
