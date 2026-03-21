import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import type { BrainConfig } from "@browser-brain/shared";

interface ReportStepRecord {
  stepId?: string;
  nodeName?: string;
  status?: string;
  skillName?: string;
  timestamp?: string;
  details?: Record<string, unknown>;
}

interface ReportArtifact {
  kind?: string;
  label?: string;
  path?: string;
}

interface RunReport {
  taskId?: string;
  runId?: string;
  status?: string;
  stepRecords?: ReportStepRecord[];
  finalReport?: {
    summary?: string;
    verificationSummary?: string;
    artifactPaths?: string[];
  };
  artifacts?: ReportArtifact[];
}

interface TraceEvent {
  type?: string;
  body?: {
    traceId?: string;
    metadata?: {
      run_id?: string;
      provider?: string;
      model_name?: string;
    };
  };
}

interface RunSummary {
  runId: string;
  status: string;
  taskFile: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  provider: string | null;
  model: string | null;
  summary: string | null;
}

interface RunStepSummary {
  runId: string;
  stepIndex: number;
  title: string;
  status: string;
  kind: string;
  tool: string | null;
  summary: string | null;
}

interface RunStepDetail extends RunStepSummary {
  inputSummary: string | null;
  outputSummary: string | null;
  verifierSummary: string | null;
}

interface RunStepEvidence {
  runId: string;
  stepIndex: number;
  evidencePaths: {
    reportJson: string;
    reportMarkdown: string | null;
    trace: string | null;
  };
  artifacts: string[];
  notes: string[];
  verifierSummary: string | null;
}

interface RunFinalReport {
  runId: string;
  status: string;
  finalSummary: string | null;
  reportMarkdown: string | null;
  reportJsonPath: string;
  reportMarkdownPath: string | null;
}

function resolveReportPaths(config: BrainConfig, runId: string) {
  return {
    jsonPath: path.join(config.app.reportsDir, `${runId}.json`),
    markdownPath: path.join(config.app.reportsDir, `${runId}.md`),
    tracePath: path.join(config.app.reportsDir, "langfuse-events.jsonl"),
  };
}

function readJsonFile<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, "utf8").replace(/^\uFEFF/, "")) as T;
}

function resolveTaskFile(rootDir: string, taskId: string | undefined): string | null {
  if (!taskId) {
    return null;
  }

  const demoDir = path.join(rootDir, "apps/control-plane/demo");
  if (!existsSync(demoDir)) {
    return null;
  }

  for (const entry of readdirSync(demoDir)) {
    if (!entry.endsWith(".json")) {
      continue;
    }

    const candidatePath = path.join(demoDir, entry);
    try {
      const candidate = readJsonFile<{ taskId?: string }>(candidatePath);
      if (candidate.taskId === taskId) {
        return candidatePath;
      }
    } catch {
      continue;
    }
  }

  return null;
}

function resolveProviderAndModel(tracePath: string, runId: string) {
  if (!existsSync(tracePath)) {
    return { provider: null, model: null };
  }

  const lines = readFileSync(tracePath, "utf8")
    .split(/\r?\n/)
    .filter(Boolean);

  for (const line of lines) {
    try {
      const event = JSON.parse(line) as TraceEvent;
      const matchesRun =
        event.body?.traceId === runId || event.body?.metadata?.run_id === runId;

      if (!matchesRun || event.type !== "span-end") {
        continue;
      }

      const provider = event.body?.metadata?.provider ?? null;
      const model = event.body?.metadata?.model_name ?? null;
      if (provider || model) {
        return { provider, model };
      }
    } catch {
      continue;
    }
  }

  return { provider: null, model: null };
}

export function getRunStatus(config: BrainConfig, runId: string) {
  const paths = resolveReportPaths(config, runId);
  if (!existsSync(paths.jsonPath)) {
    return null;
  }

  const report = readJsonFile<RunReport>(paths.jsonPath);
  const summary = buildRunSummary(config, report, paths.tracePath);
  if (!summary) {
    return null;
  }
  const artifactPaths = [
    ...(report.finalReport?.artifactPaths ?? []),
    ...(report.artifacts ?? []).map((artifact) => artifact.path).filter((value): value is string => Boolean(value)),
  ];

  return {
    runId: summary.runId,
    status: summary.status,
    taskFile: summary.taskFile,
    startedAt: summary.startedAt,
    finishedAt: summary.finishedAt,
    provider: summary.provider,
    model: summary.model,
    resultSummary: report.finalReport?.summary ?? null,
    evidencePaths: {
      reportJson: paths.jsonPath,
      reportMarkdown: existsSync(paths.markdownPath) ? paths.markdownPath : null,
      trace: existsSync(paths.tracePath) ? paths.tracePath : null,
      artifacts: artifactPaths,
    },
  };
}

function summarizeStepDetails(details: Record<string, unknown> | undefined): string | null {
  if (!details) {
    return null;
  }

  const summaryCandidates = [
    details.summary,
    details.reason,
    details.selectedStep,
    details.title,
  ];

  for (const value of summaryCandidates) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value;
    }
  }

  if (typeof details.stepCount === "number") {
    return `stepCount=${details.stepCount}`;
  }

  return null;
}

function summarizeInput(details: Record<string, unknown> | undefined): string | null {
  if (!details) {
    return null;
  }

  if (typeof details.selectedStep === "string" && details.selectedStep.trim().length > 0) {
    return details.selectedStep;
  }

  if (typeof details.title === "string" && details.title.trim().length > 0) {
    return details.title;
  }

  if (Array.isArray(details.skills) && details.skills.length > 0) {
    return `skills=${details.skills.join(", ")}`;
  }

  return null;
}

function summarizeOutput(details: Record<string, unknown> | undefined): string | null {
  if (!details) {
    return null;
  }

  if (typeof details.summary === "string" && details.summary.trim().length > 0) {
    return details.summary;
  }

  if (typeof details.browserProfileId === "string" && details.browserProfileId.trim().length > 0) {
    return `browserProfileId=${details.browserProfileId}`;
  }

  if (typeof details.stepCount === "number") {
    return `stepCount=${details.stepCount}`;
  }

  return null;
}

function summarizeVerifier(details: Record<string, unknown> | undefined): string | null {
  if (!details) {
    return null;
  }

  if (typeof details.reason === "string" && details.reason.trim().length > 0) {
    return details.reason;
  }

  if (typeof details.passed === "boolean") {
    return `passed=${details.passed}`;
  }

  return null;
}

function mapRunStep(runId: string, record: ReportStepRecord, index: number): RunStepDetail {
  const details = record.details;
  const title =
    (typeof details?.selectedStep === "string" && details.selectedStep) ||
    (typeof details?.title === "string" && details.title) ||
    record.stepId ||
    record.nodeName ||
    `step-${index + 1}`;

  return {
    runId,
    stepIndex: index + 1,
    title,
    status: record.status ?? "unknown",
    kind: record.nodeName ?? "unknown",
    tool: record.skillName ?? record.nodeName ?? null,
    summary: summarizeStepDetails(details),
    inputSummary: summarizeInput(details),
    outputSummary: summarizeOutput(details),
    verifierSummary: summarizeVerifier(details),
  };
}

function resolveStepVerifierSummary(records: ReportStepRecord[], recordIndex: number): string | null {
  const current = records[recordIndex];
  const currentReason = summarizeVerifier(current?.details);
  if (currentReason) {
    return currentReason;
  }

  const currentStepId = current?.stepId;
  if (!currentStepId) {
    return null;
  }

  for (let index = recordIndex + 1; index < records.length; index += 1) {
    const candidate = records[index];
    if (candidate?.stepId !== currentStepId) {
      break;
    }

    if (candidate.nodeName === "verify_step") {
      return summarizeVerifier(candidate.details);
    }
  }

  return null;
}

function resolveStepArtifacts(report: RunReport, record: ReportStepRecord): string[] {
  const artifacts = Array.from(new Set([
    ...(report.finalReport?.artifactPaths ?? []),
    ...(report.artifacts ?? []).map((artifact) => artifact.path).filter((value): value is string => Boolean(value)),
  ]));

  if (!artifacts.length) {
    return [];
  }

  const labelCandidates = new Set<string>();
  if (record.skillName) {
    labelCandidates.add(record.skillName.replace(/_/g, "-"));
  }
  if (record.stepId) {
    labelCandidates.add(record.stepId.replace(/^step-/, "").replace(/_/g, "-"));
  }

  const filtered = artifacts.filter((artifactPath) => {
    const normalized = artifactPath.toLowerCase();
    for (const candidate of labelCandidates) {
      if (candidate && normalized.includes(candidate.toLowerCase())) {
        return true;
      }
    }
    return false;
  });

  return filtered.length > 0 ? Array.from(new Set(filtered)) : artifacts;
}

function resolveStepNotes(record: ReportStepRecord): string[] {
  const notes: string[] = [];
  const details = record.details;

  const summary = summarizeStepDetails(details);
  if (summary) {
    notes.push(summary);
  }

  if (typeof details?.browserProfileId === "string" && details.browserProfileId.trim().length > 0) {
    notes.push(`browserProfileId=${details.browserProfileId}`);
  }

  if (typeof details?.approvalRequired === "boolean") {
    notes.push(`approvalRequired=${details.approvalRequired}`);
  }

  return Array.from(new Set(notes));
}

export function getRunSteps(config: BrainConfig, runId: string) {
  const paths = resolveReportPaths(config, runId);
  if (!existsSync(paths.jsonPath)) {
    return null;
  }

  const report = readJsonFile<RunReport>(paths.jsonPath);
  const steps: RunStepSummary[] = (report.stepRecords ?? []).map((record, index) => mapRunStep(runId, record, index));

  return {
    runId,
    steps,
  };
}

export function getRunStepDetail(config: BrainConfig, runId: string, stepIndex: number) {
  const paths = resolveReportPaths(config, runId);
  if (!existsSync(paths.jsonPath)) {
    return null;
  }

  const report = readJsonFile<RunReport>(paths.jsonPath);
  const records = report.stepRecords ?? [];
  const record = records[stepIndex - 1];
  if (!record) {
    return {
      runId,
      step: null,
    };
  }

  return {
    runId,
    step: mapRunStep(runId, record, stepIndex - 1),
  };
}

export function getRunStepEvidence(config: BrainConfig, runId: string, stepIndex: number) {
  const paths = resolveReportPaths(config, runId);
  if (!existsSync(paths.jsonPath)) {
    return null;
  }

  const report = readJsonFile<RunReport>(paths.jsonPath);
  const records = report.stepRecords ?? [];
  const recordIndex = stepIndex - 1;
  const record = records[recordIndex];
  if (!record) {
    return {
      runId,
      evidence: null,
    };
  }

  const evidence: RunStepEvidence = {
    runId,
    stepIndex,
    evidencePaths: {
      reportJson: paths.jsonPath,
      reportMarkdown: existsSync(paths.markdownPath) ? paths.markdownPath : null,
      trace: existsSync(paths.tracePath) ? paths.tracePath : null,
    },
    artifacts: resolveStepArtifacts(report, record),
    notes: resolveStepNotes(record),
    verifierSummary: resolveStepVerifierSummary(records, recordIndex),
  };

  return {
    runId,
    evidence,
  };
}

export function getRunFinalReport(config: BrainConfig, runId: string): RunFinalReport | null {
  const paths = resolveReportPaths(config, runId);
  if (!existsSync(paths.jsonPath)) {
    return null;
  }

  const report = readJsonFile<RunReport>(paths.jsonPath);
  if (!report.runId || !report.status) {
    return null;
  }

  const hasMarkdown = existsSync(paths.markdownPath);

  return {
    runId: report.runId,
    status: report.status,
    finalSummary:
      report.finalReport?.summary ??
      report.finalReport?.verificationSummary ??
      null,
    reportMarkdown: hasMarkdown ? readFileSync(paths.markdownPath, "utf8") : null,
    reportJsonPath: paths.jsonPath,
    reportMarkdownPath: hasMarkdown ? paths.markdownPath : null,
  };
}

function buildRunSummary(config: BrainConfig, report: RunReport, tracePath: string): RunSummary | null {
  if (!report.runId || !report.status) {
    return null;
  }

  const timestamps = (report.stepRecords ?? [])
    .map((record) => record.timestamp)
    .filter((value): value is string => Boolean(value));
  const providerAndModel = resolveProviderAndModel(tracePath, report.runId);

  return {
    runId: report.runId,
    status: report.status,
    taskFile: resolveTaskFile(config.app.rootDir, report.taskId),
    startedAt: timestamps[0] ?? null,
    finishedAt: timestamps[timestamps.length - 1] ?? null,
    provider: providerAndModel.provider,
    model: providerAndModel.model,
    summary: report.finalReport?.summary ?? null,
  };
}

export function listRecentRuns(config: BrainConfig, limit = 10) {
  if (!existsSync(config.app.reportsDir)) {
    return [];
  }

  const tracePath = path.join(config.app.reportsDir, "langfuse-events.jsonl");
  const summaries = readdirSync(config.app.reportsDir)
    .filter((entry) => entry.endsWith(".json") && entry !== "langfuse-events.jsonl")
    .map((entry) => path.join(config.app.reportsDir, entry))
    .map((filePath) => {
      try {
        const report = readJsonFile<RunReport>(filePath);
        return buildRunSummary(config, report, tracePath);
      } catch {
        return null;
      }
    })
    .filter((value): value is RunSummary => Boolean(value))
    .sort((left, right) => {
      const leftTime = Date.parse(left.finishedAt ?? left.startedAt ?? "1970-01-01T00:00:00.000Z");
      const rightTime = Date.parse(right.finishedAt ?? right.startedAt ?? "1970-01-01T00:00:00.000Z");
      return rightTime - leftTime;
    });

  return summaries.slice(0, limit);
}
