export type ModelRole = "planner_model" | "verifier_model" | "browser_assist_model";
export type BrainProviderName = "minimax" | "codex_local" | "mock";
export type ModelRuntimeMode = "real_provider" | "local_provider" | "mock_fallback";

export interface ModelCandidate {
  role: ModelRole;
  provider: BrainProviderName;
  providerName: string;
  model: string;
  qualifiedModel: string;
  baseUrl?: string;
  apiKey?: string;
  runtimeMode: ModelRuntimeMode;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ModelInvocationMetadata {
  taskId: string;
  runId: string;
  stepId?: string;
  nodeName: string;
  skillName?: string;
  promptVersion: string;
}

export interface ModelInvocationResult {
  role: ModelRole;
  model: string;
  provider: BrainProviderName;
  providerName: string;
  runtimeMode: ModelRuntimeMode;
  content: string;
  latencyMs: number;
}
