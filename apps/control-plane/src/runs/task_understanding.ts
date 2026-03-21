import { createHash } from "node:crypto";

import { LiteLLMRouter } from "@browser-brain/model-gateway";
import { taskSpecSchema, type BrainConfig, type TaskSpec, type Tracer } from "@browser-brain/shared";

interface ProviderTaskSpecDraft {
  taskId?: unknown;
  title?: unknown;
  goal?: unknown;
  startUrl?: unknown;
  allowedDomains?: unknown;
  expectedOutcome?: unknown;
  expectedOutput?: unknown;
  constraints?: unknown;
  mode?: unknown;
  preferredSkills?: unknown;
  searchKeywords?: unknown;
  approvalTokens?: unknown;
  browserSession?: unknown;
  input?: unknown;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "task";
}

function extractQuotedStrings(input: string): string[] {
  const matches = [...input.matchAll(/"([^"]+)"/g)];
  return matches.map((match) => match[1]).filter((value): value is string => Boolean(value));
}

function deriveTitle(input: string): string {
  const sentence = input.split(/[.!?]/)[0]?.trim() ?? input.trim();
  return sentence.length <= 80 ? sentence : `${sentence.slice(0, 77)}...`;
}

function deriveStartUrl(input: string): string {
  const explicitUrl = input.match(/https?:\/\/[^\s"']+/i)?.[0];
  if (explicitUrl) {
    return explicitUrl;
  }

  if (/selenium/i.test(input) && /form/i.test(input)) {
    return "https://www.selenium.dev/selenium/web/web-form.html";
  }

  return "https://example.com";
}

function deriveAllowedDomains(startUrl: string): string[] {
  const url = new URL(startUrl);
  return [url.hostname];
}

function derivePreferredSkills(input: string): TaskSpec["preferredSkills"] {
  const normalized = input.toLowerCase();
  const skills: NonNullable<TaskSpec["preferredSkills"]> = ["open_page"];

  if (/observe|inspect|look at|analyze|观察|查看/i.test(normalized)) {
    skills.push("observe_page");
  }
  if (/table|list|inventory|catalog|表格|库存/i.test(normalized)) {
    skills.push("read_table");
  }
  if (/form|field|input|表单|字段/i.test(normalized)) {
    skills.push("read_form");
  }
  if (/verify|confirm|check|验证|确认/i.test(normalized)) {
    skills.push("verify_status");
  }
  if (/summar|摘要|总结|报告/i.test(normalized)) {
    skills.push("summarize_findings");
  }

  return Array.from(new Set(skills));
}

function deriveSearchKeywords(input: string): string[] | undefined {
  const quoted = extractQuotedStrings(input);
  if (quoted.length > 0) {
    return quoted;
  }

  const readyToShipMatch = input.match(/Ready to ship/i)?.[0];
  if (readyToShipMatch) {
    return [readyToShipMatch];
  }

  return undefined;
}

function deriveMode(input: string): NonNullable<TaskSpec["mode"]> {
  const normalized = input.toLowerCase();
  if (/submit|fill|click|edit|write|提交|填写|点击|修改/.test(normalized)) {
    return /observe|read|search|verify|观察|读取|搜索|验证/.test(normalized) ? "read_then_write" : "write";
  }

  return "read_only";
}

function normalizeStringList(value: string[] | string | undefined): string[] | undefined {
  if (Array.isArray(value)) {
    return value.map((item) => item.trim()).filter(Boolean);
  }

  if (typeof value !== "string") {
    return undefined;
  }

  return value
    .split(/\r?\n|[,;、，；]+/)
    .map((item) => item.replace(/^[-*]\s*/, "").trim())
    .filter(Boolean);
}

function normalizeRecordValue(value: unknown): Record<string, unknown> | undefined {
  if (!value) {
    return undefined;
  }

  if (typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  if (typeof value !== "string") {
    return undefined;
  }

  try {
    const parsed = JSON.parse(value) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    return undefined;
  }

  return undefined;
}

function extractStructuredJson(content: string): unknown {
  const stripped = content
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^```json\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  try {
    return JSON.parse(stripped);
  } catch {
    const firstBrace = stripped.indexOf("{");
    const lastBrace = stripped.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(stripped.slice(firstBrace, lastBrace + 1));
    }
  }

  throw new Error(`Unable to parse taskSpec JSON from model output: ${content.slice(0, 200)}`);
}

function normalizeSkillNames(value: unknown, fallback: TaskSpec["preferredSkills"]): TaskSpec["preferredSkills"] {
  if (!Array.isArray(value)) {
    return fallback;
  }

  return value
    .filter((item): item is string => typeof item === "string")
    .filter((item): item is NonNullable<TaskSpec["preferredSkills"]>[number] =>
      [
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
      ].includes(item),
    );
}

function normalizeTaskSpecFromProvider(result: ProviderTaskSpecDraft, fallback: TaskSpec): TaskSpec {
  const normalizedConstraints = normalizeStringList(result.constraints as string[] | string | undefined) ?? fallback.constraints;
  const normalizedSearchKeywords = normalizeStringList(result.searchKeywords as string[] | string | undefined) ?? fallback.searchKeywords;
  const normalizedBrowserSession = normalizeRecordValue(result.browserSession) ?? fallback.browserSession;
  const normalizedInput = normalizeRecordValue(result.input) ?? fallback.input;
  const normalizedAllowedDomains = Array.isArray(result.allowedDomains)
    ? result.allowedDomains.filter((item): item is string => typeof item === "string" && Boolean(item.trim()))
    : fallback.allowedDomains;
  const normalizedApprovalTokens = Array.isArray(result.approvalTokens)
    ? result.approvalTokens.filter((item): item is string => typeof item === "string" && Boolean(item.trim()))
    : fallback.approvalTokens;

  return taskSpecSchema.parse({
    ...fallback,
    ...result,
    taskId: typeof result.taskId === "string" ? result.taskId : fallback.taskId,
    title: typeof result.title === "string" ? result.title : fallback.title,
    goal: typeof result.goal === "string" ? result.goal : fallback.goal,
    startUrl: typeof result.startUrl === "string" ? result.startUrl : fallback.startUrl,
    expectedOutcome: typeof result.expectedOutcome === "string" ? result.expectedOutcome : fallback.expectedOutcome,
    allowedDomains: normalizedAllowedDomains,
    constraints: normalizedConstraints,
    searchKeywords: normalizedSearchKeywords,
    browserSession: normalizedBrowserSession,
    input: normalizedInput,
    expectedOutput: typeof result.expectedOutput === "string" ? result.expectedOutput : fallback.expectedOutput,
    mode:
      result.mode === "read_only" || result.mode === "read_then_write" || result.mode === "write"
        ? result.mode
        : fallback.mode,
    preferredSkills: normalizeSkillNames(result.preferredSkills, fallback.preferredSkills),
    approvalTokens: normalizedApprovalTokens,
  });
}

export function understandNaturalLanguageTask(input: string): TaskSpec {
  const normalizedInput = input.trim();
  const title = deriveTitle(normalizedInput);
  const startUrl = deriveStartUrl(normalizedInput);
  const searchKeywords = deriveSearchKeywords(normalizedInput);
  const expectedText = searchKeywords?.[0];
  const startHost = new URL(startUrl).hostname;
  const taskIdSeed = createHash("sha1").update(normalizedInput).digest("hex").slice(0, 8);
  const mode = deriveMode(normalizedInput);
  const constraints = [
    "Use skill-level planning only; do not emit selector-level browser actions.",
    mode === "read_only" ? "Readonly task: no form submission or state-changing actions." : "Only perform actions explicitly required by the task.",
    `Stay within allowed domains derived from ${startHost}.`,
  ];
  const expectedOutput = "A structured task spec for a browser workflow plus a final summary report after execution.";

  return taskSpecSchema.parse({
    taskId: `${slugify(title)}-${taskIdSeed}`,
    title,
    goal: normalizedInput,
    startUrl,
    allowedDomains: deriveAllowedDomains(startUrl),
    expectedOutcome: "Produce a structured readonly report of the requested website findings.",
    expectedOutput,
    constraints,
    mode,
    preferredSkills: derivePreferredSkills(normalizedInput),
    searchKeywords,
    browserSession: {
      profileId: startHost.replace(/\./g, "-"),
      persistProfile: true,
      reuseCookies: true,
      loginCheck: {
        urlIncludes: [new URL(startUrl).pathname.split("/").filter(Boolean).slice(-1)[0] ?? startHost],
        ...(expectedText ? { textIncludes: [expectedText] } : {}),
      },
    },
    input: {
      ...(expectedText ? { expectedText } : {}),
      expectedUrlIncludes: new URL(startUrl).pathname || "/",
    },
  });
}

export async function understandNaturalLanguageTaskWithProvider(
  input: string,
  config: BrainConfig,
  tracer: Tracer,
  options?: {
    runId?: string;
    taskId?: string;
  },
): Promise<TaskSpec> {
  const router = new LiteLLMRouter(config, tracer);
  const runId = options?.runId ?? `task-understanding-${Date.now()}`;
  const fallback = understandNaturalLanguageTask(input);

  const rawResponse = await router.invokeText({
    role: "planner_model",
    messages: [
      {
        role: "system",
        content: [
          "You convert a natural-language browser task into a structured taskSpec JSON object.",
          "Return JSON only.",
          "Do not emit selector-level browser actions, XPath, coordinates, or raw click/type scripts.",
          "Keep the result at the goal/constraint/skill-planning level.",
          "Always include these fields:",
          "taskId, title, goal, startUrl, allowedDomains, expectedOutcome, expectedOutput, constraints, mode, preferredSkills, searchKeywords, browserSession, input.",
          "If the task does not specify a concrete URL, use https://example.com as a placeholder startUrl and constrain the domain to example.com.",
          "For readonly reading/report tasks, set mode to read_only.",
          "preferredSkills must only use these values: open_page, observe_page, read_table, read_form, search_keyword, click_action, fill_form, submit_and_wait, verify_status, summarize_findings.",
        ].join("\n"),
      },
      {
        role: "user",
        content: [
          "Natural-language task:",
          input.trim(),
          "",
          "Return a valid taskSpec JSON object.",
        ].join("\n"),
      },
    ],
    metadata: {
      taskId: options?.taskId ?? "task-understanding",
      runId,
      nodeName: "task_understanding",
      promptVersion: config.langfuse.promptVersion,
    },
    fallbackValue: () => JSON.stringify(fallback),
  });

  const parsedResult = extractStructuredJson(rawResponse) as ProviderTaskSpecDraft;
  const normalizedResult = normalizeTaskSpecFromProvider(parsedResult, fallback);
  const ensuredResult = taskSpecSchema.parse({
    ...normalizedResult,
    expectedOutput: normalizedResult.expectedOutput ?? fallback.expectedOutput,
    constraints: normalizedResult.constraints?.length ? normalizedResult.constraints : fallback.constraints,
    mode: normalizedResult.mode ?? fallback.mode,
  });

  if (!ensuredResult.expectedOutput || !ensuredResult.constraints?.length || !ensuredResult.mode) {
    throw new Error("Provider task understanding response did not include required fields: expectedOutput, constraints, or mode.");
  }

  return ensuredResult;
}
