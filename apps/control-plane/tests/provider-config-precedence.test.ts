import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

function readEnvLocalModelConfig() {
  const currentFile = fileURLToPath(import.meta.url);
  const workspaceRoot = path.resolve(path.dirname(currentFile), "../../..");
  const envLocalPath = path.resolve(workspaceRoot, ".env.local");
  const envLocal = readFileSync(envLocalPath, "utf8");
  const entries = new Map(
    envLocal
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith("#"))
      .map((line) => {
        const separatorIndex = line.indexOf("=");
        return separatorIndex === -1
          ? [line, ""]
          : [line.slice(0, separatorIndex), line.slice(separatorIndex + 1)];
      }),
  );

  return {
    providerName: entries.get("MINIMAX_PROVIDER_NAME") ?? "minimax",
    baseUrl: entries.get("MINIMAX_BASE_URL") ?? "",
    plannerModel: entries.get("MINIMAX_PLANNER_MODEL") ?? "",
    verifierModel: entries.get("MINIMAX_VERIFIER_MODEL") ?? "",
    browserAssistModel: entries.get("MINIMAX_BROWSER_ASSIST_MODEL") ?? "",
  };
}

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
    const expected = readEnvLocalModelConfig();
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

    expect(snapshot.minimax.providerName).toBe(expected.providerName);
    expect(snapshot.minimax.baseUrl).toBe(expected.baseUrl);
    expect(snapshot.minimax.plannerModel).toBe(expected.plannerModel);
    expect(snapshot.minimax.verifierModel).toBe(expected.verifierModel);
    expect(snapshot.minimax.browserAssistModel).toBe(expected.browserAssistModel);

    expect(snapshot.planner).toEqual({
      provider: "minimax",
      providerName: expected.providerName,
      model: expected.plannerModel,
      mode: "real_provider",
    });
    expect(snapshot.verifier).toEqual({
      provider: "minimax",
      providerName: expected.providerName,
      model: expected.verifierModel,
      mode: "real_provider",
    });
    expect(snapshot.browserAssist).toEqual({
      provider: "minimax",
      providerName: expected.providerName,
      model: expected.browserAssistModel,
      mode: "real_provider",
    });
  });
});
