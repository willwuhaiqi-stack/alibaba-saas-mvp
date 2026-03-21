import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

function runConfigSnapshot(envOverrides: Record<string, string>) {
  const currentFile = fileURLToPath(import.meta.url);
  const workspaceRoot = path.resolve(path.dirname(currentFile), "../../..");
  const script = [
    'import { loadBrainConfig } from "./packages/shared/src/index.ts";',
    'import { resolveModelCandidates } from "./packages/model-gateway/src/litellm/models.ts";',
    `const config = loadBrainConfig(${JSON.stringify(workspaceRoot)});`,
    'const planner = resolveModelCandidates(config, "planner_model")[0];',
    'const verifier = resolveModelCandidates(config, "verifier_model")[0];',
    'const browserAssist = resolveModelCandidates(config, "browser_assist_model")[0];',
    'console.log(JSON.stringify({',
    '  defaultProvider: config.litellm.defaultProvider,',
    '  litellmEnabled: config.litellm.enabled,',
    '  allowMockFallback: config.litellm.allowMockFallback,',
    '  minimax: {',
    '    providerName: config.litellm.providers.minimax.providerName,',
    '    baseUrl: config.litellm.providers.minimax.baseUrl,',
    '    plannerModel: config.litellm.providers.minimax.plannerModel,',
    '    verifierModel: config.litellm.providers.minimax.verifierModel,',
    '    browserAssistModel: config.litellm.providers.minimax.browserAssistModel,',
    '  },',
    '  planner: planner ? { provider: planner.provider, providerName: planner.providerName, model: planner.model, mode: planner.runtimeMode } : null,',
    '  verifier: verifier ? { provider: verifier.provider, providerName: verifier.providerName, model: verifier.model, mode: verifier.runtimeMode } : null,',
    '  browserAssist: browserAssist ? { provider: browserAssist.provider, providerName: browserAssist.providerName, model: browserAssist.model, mode: browserAssist.runtimeMode } : null,',
    '}));',
  ].join("\n");

  const stdout = execFileSync(
    process.execPath,
    ["--import", "tsx", "--eval", script],
    {
      cwd: workspaceRoot,
      env: {
        ...process.env,
        ...envOverrides,
      },
      encoding: "utf8",
    },
  );

  return JSON.parse(stdout) as {
    defaultProvider: string;
    litellmEnabled: boolean;
    allowMockFallback: boolean;
    minimax: {
      providerName: string;
      baseUrl: string;
      plannerModel: string;
      verifierModel: string;
      browserAssistModel: string;
    };
    planner: { provider: string; providerName: string; model: string; mode: string } | null;
    verifier: { provider: string; providerName: string; model: string; mode: string } | null;
    browserAssist: { provider: string; providerName: string; model: string; mode: string } | null;
  };
}

describe("provider config precedence", () => {
  it("prefers the current .env.local MiniMax provider configuration over stale environment variables", () => {
    const snapshot = runConfigSnapshot({
      BRAIN_DEFAULT_PROVIDER: "mock",
      LITELLM_ENABLED: "false",
      BRAIN_ALLOW_MOCK_FALLBACK: "true",
      MINIMAX_API_KEY: "stale-key-that-should-not-win",
      MINIMAX_BASE_URL: "https://stale.invalid/v1",
      MINIMAX_PROVIDER_NAME: "stale_minimax",
      MINIMAX_PLANNER_MODEL: "stale-planner-model",
      MINIMAX_VERIFIER_MODEL: "stale-verifier-model",
      MINIMAX_BROWSER_ASSIST_MODEL: "stale-browser-model",
    });

    expect(snapshot.defaultProvider).toBe("minimax");
    expect(snapshot.litellmEnabled).toBe(true);
    expect(snapshot.allowMockFallback).toBe(false);

    expect(snapshot.minimax.providerName).toBe("minimax");
    expect(snapshot.minimax.baseUrl).toBe("https://api.minimaxi.com/v1");
    expect(snapshot.minimax.plannerModel).toBe("MiniMax-M2.1");
    expect(snapshot.minimax.verifierModel).toBe("MiniMax-M2.1");
    expect(snapshot.minimax.browserAssistModel).toBe("MiniMax-M2.1");

    expect(snapshot.planner).toEqual({
      provider: "minimax",
      providerName: "minimax",
      model: "MiniMax-M2.1",
      mode: "real_provider",
    });
    expect(snapshot.verifier).toEqual({
      provider: "minimax",
      providerName: "minimax",
      model: "MiniMax-M2.1",
      mode: "real_provider",
    });
    expect(snapshot.browserAssist).toEqual({
      provider: "minimax",
      providerName: "minimax",
      model: "MiniMax-M2.1",
      mode: "real_provider",
    });
  });
});
