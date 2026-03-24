import path from "node:path";
import { fileURLToPath } from "node:url";

import { createBrainOrchestrator } from "@browser-brain/brain";
import type { BrowserWorker } from "@browser-brain/browser-worker";
import { LangfuseTracer } from "@browser-brain/observability";
import type {
  BrainConfig,
  BrainState,
  BrowserActionInstruction,
  BrowserSessionInfo,
  PageMeta,
  StructuredPerception,
} from "@browser-brain/shared";
import { loadBrainConfig } from "@browser-brain/shared";

import { writeRunReport } from "../src/reports/write_report";
import { createControlPlaneCapabilityInvoker } from "../src/runs/brain_capability_invocation";
import { understandNaturalLanguageTask } from "../src/runs/task_understanding";

class InMemoryCheckpointStore {
  private state: BrainState | null = null;

  async save(state: BrainState): Promise<void> {
    this.state = state;
  }

  async load(): Promise<BrainState | null> {
    return this.state;
  }
}

class FakeBrowserWorker implements BrowserWorker {
  async initSession(): Promise<BrowserSessionInfo> {
    return this.getSessionInfo();
  }

  async openPage(url: string): Promise<PageMeta> {
    return {
      url,
      title: "Capability Invocation Demo",
      loadState: "domcontentloaded",
    };
  }

  async observe(): Promise<StructuredPerception> {
    return {
      url: "https://data.alibaba.com/",
      title: "Alibaba Data Insights",
      domSummary: ["Readonly capability invocation demo"],
      visibleTextBlocks: ["Alibaba data insights readonly monitor demo"],
      linkSummaries: [],
      tableSummaries: [],
      formSummaries: [],
      controlSummaries: [],
      stateTags: ["readonly_capability_invocation"],
      navigationContext: [],
    };
  }

  async extract<T>(): Promise<T> {
    return [] as T;
  }

  async act(_instruction: string, action: BrowserActionInstruction): Promise<PageMeta> {
    return {
      url: action.waitForUrlIncludes ? `https://data.alibaba.com/${action.waitForUrlIncludes.replace(/^\/+/, "")}` : "https://data.alibaba.com/",
      title: "Capability Invocation Demo",
      loadState: "domcontentloaded",
    };
  }

  async screenshot(): Promise<string> {
    return "memory://capability-invocation-demo-screenshot";
  }

  async getPageMeta(): Promise<PageMeta> {
    return {
      url: "https://data.alibaba.com/",
      title: "Alibaba Data Insights",
      loadState: "domcontentloaded",
    };
  }

  async getSessionInfo(): Promise<BrowserSessionInfo> {
    return {
      profileId: "capability-invocation-demo",
      accountId: "readonly-demo",
      persistent: true,
      profileDir: "memory://profile",
      storageStatePath: "memory://storage",
      cookieStatePath: "memory://cookies",
      cookies: ["sessionid"],
      loginState: {
        isLoggedIn: true,
        detectionMode: "cookie_heuristic",
        checkedAt: new Date().toISOString(),
        evidence: ["sessionid"],
      },
    };
  }

  async closeSession(): Promise<void> {
    return;
  }
}

function createDemoConfig(rootDir: string): BrainConfig {
  const baseConfig = loadBrainConfig(rootDir);
  return {
    ...baseConfig,
    litellm: {
      ...baseConfig.litellm,
      enabled: false,
      defaultProvider: "mock",
      allowMockFallback: true,
      providers: {
        ...baseConfig.litellm.providers,
        minimax: {
          ...baseConfig.litellm.providers.minimax,
          enabled: false,
        },
        codexLocal: {
          ...baseConfig.litellm.providers.codexLocal,
          enabled: false,
        },
      },
    },
    langfuse: {
      ...baseConfig.langfuse,
      enabled: false,
    },
  };
}

export async function runBrainCapabilityInvocationDemo(options?: {
  rootDir?: string;
  outputDir?: string;
  runId?: string;
  capabilityPreset?:
    | "dashboard_readonly_monitor"
    | "trade_management_list_state_monitor"
    | "inquiry_communication_list_state_monitor";
}) {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const rootDir = options?.rootDir ?? path.resolve(currentDir, "../../..");
  const config = createDemoConfig(rootDir);
  const reportsDir = options?.outputDir ?? config.app.reportsDir;
  const tracer = new LangfuseTracer(config);
  const orchestrator = createBrainOrchestrator(
    config,
    new FakeBrowserWorker(),
    tracer,
    new InMemoryCheckpointStore(),
    createControlPlaneCapabilityInvoker(config),
  );

  const capabilityPreset = options?.capabilityPreset ?? "dashboard_readonly_monitor";
  const taskPrompt =
    capabilityPreset === "trade_management_list_state_monitor"
      ? "Run Alibaba trade management readonly list-state monitor and confirm whether the page is reachable but empty, with evidence summary and next evaluation path."
      : capabilityPreset === "inquiry_communication_list_state_monitor"
        ? "Run Alibaba inquiry communication readonly list-state monitor and confirm whether the conversation list is reachable but empty, with evidence summary and next evaluation path."
      : "Run Alibaba data insights readonly monitor and summarize the current dashboard state, evidence summary, and next evaluation path.";
  const taskSpec = understandNaturalLanguageTask(taskPrompt);
  const runId =
    options?.runId ??
    (capabilityPreset === "trade_management_list_state_monitor"
      ? `brain-capability-invocation-trade-demo-${Date.now()}`
      : capabilityPreset === "inquiry_communication_list_state_monitor"
        ? `brain-capability-invocation-inquiry-demo-${Date.now()}`
        : `brain-capability-invocation-demo-${Date.now()}`);
  const state = await orchestrator.runTask(taskSpec, { runId });
  const reportPaths = await writeRunReport(reportsDir, state);

  return {
    runId,
    taskSpec,
    state,
    reportJsonPath: reportPaths.jsonPath,
    reportMarkdownPath: reportPaths.markdownPath,
  };
}

async function main() {
  const capabilityPreset = process.argv.includes("--trade-management")
    ? "trade_management_list_state_monitor"
    : process.argv.includes("--inquiry-communication")
      ? "inquiry_communication_list_state_monitor"
      : "dashboard_readonly_monitor";
  const result = await runBrainCapabilityInvocationDemo({ capabilityPreset });
  console.log(
    JSON.stringify(
      {
        status: result.state.finalReport?.status ?? result.state.status,
        runId: result.runId,
        capabilityId: result.state.finalReport?.capabilityInvocations?.[0]?.capabilityId ?? null,
        verifierDecision: result.state.finalReport?.capabilityInvocations?.[0]?.verifierDecision ?? null,
        summary: result.state.finalReport?.summary ?? null,
        capabilityPreset,
        reportJsonPath: result.reportJsonPath,
        reportMarkdownPath: result.reportMarkdownPath,
      },
      null,
      2,
    ),
  );
}

const currentModulePath = fileURLToPath(import.meta.url);
const isMainModule = process.argv[1] ? path.resolve(process.argv[1]) === currentModulePath : false;

if (isMainModule) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
