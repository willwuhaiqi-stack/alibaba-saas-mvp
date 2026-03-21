import { cpSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { loadBrainConfig } from "@browser-brain/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockedRunTask, mockedWriteRunReport, mockedGetRunStatus } = vi.hoisted(() => ({
  mockedRunTask: vi.fn(),
  mockedWriteRunReport: vi.fn(),
  mockedGetRunStatus: vi.fn(),
}));

vi.mock("../src/api/run_task", () => ({
  runTask: mockedRunTask,
}));

vi.mock("../src/reports/write_report", () => ({
  writeRunReport: mockedWriteRunReport,
}));

vi.mock("../src/panel/run_status", () => ({
  getRunStatus: mockedGetRunStatus,
}));

import { buildPlanPreview } from "../src/panel/plan_preview";
import { startPanelRun } from "../src/panel/run_start";

function createPanelTestConfig(workspaceRoot: string, reportsDir: string) {
  const baseConfig = loadBrainConfig(workspaceRoot);
  return {
    ...baseConfig,
    app: {
      ...baseConfig.app,
      rootDir: workspaceRoot,
      reportsDir,
    },
    litellm: {
      ...baseConfig.litellm,
      enabled: false,
      defaultProvider: "mock" as const,
      allowMockFallback: true,
      providers: {
        ...baseConfig.litellm.providers,
        minimax: { ...baseConfig.litellm.providers.minimax, enabled: false },
        codexLocal: { ...baseConfig.litellm.providers.codexLocal, enabled: false },
      },
    },
    langfuse: {
      ...baseConfig.langfuse,
      enabled: false,
    },
  };
}

function createValidTaskPayload() {
  return {
    taskId: "inline-panel-preview",
    title: "Inline panel preview",
    goal: "Open the target page, observe it, search Ready to ship, and summarize findings.",
    startUrl: "https://example.com",
    allowedDomains: ["example.com"],
    expectedOutcome: "Produce a readonly summary report.",
    expectedOutput: "A summary of observations and Ready to ship matches.",
    mode: "read_only" as const,
    preferredSkills: ["open_page", "observe_page", "search_keyword", "summarize_findings"] as const,
    searchKeywords: ["Ready to ship"],
  };
}

describe("panel taskPayload preview-and-run boundary", () => {
  beforeEach(() => {
    mockedRunTask.mockReset();
    mockedWriteRunReport.mockReset();
    mockedGetRunStatus.mockReset();
  });

  it("keeps taskFile preview/run valid while requiring a matching preview token for taskPayload run", async () => {
    const currentFile = fileURLToPath(import.meta.url);
    const workspaceRoot = path.resolve(path.dirname(currentFile), "../../..");
    const tempDir = mkdtempSync(path.join(os.tmpdir(), "panel-taskpayload-preview-"));

    try {
      const sourceTaskFile = path.join(workspaceRoot, "apps/control-plane/demo/real-site-readonly-task.json");
      const taskFile = path.join(tempDir, "real-site-readonly-task.json");
      cpSync(sourceTaskFile, taskFile);

      const config = createPanelTestConfig(workspaceRoot, tempDir);

      mockedRunTask.mockResolvedValue({
        runId: "taskpayload-preview-run",
        status: "completed",
        finalReport: { status: "completed" },
      });
      mockedWriteRunReport.mockResolvedValue(undefined);
      mockedGetRunStatus.mockReturnValue({
        runId: "taskpayload-preview-run",
        status: "completed",
        startedAt: "2026-03-21T12:00:00.000Z",
        provider: "mock",
        model: "planner-model",
      });

      const taskFilePreview = await buildPlanPreview(config, { taskFile });
      expect(taskFilePreview.previewToken).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      );
      expect(taskFilePreview.taskSummary.taskFile).toBe(taskFile);
      expect(taskFilePreview.planSteps.length).toBeGreaterThan(0);

      const taskPayloadPreview = await buildPlanPreview(config, { taskPayload: createValidTaskPayload() });
      expect(taskPayloadPreview.previewToken).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      );
      expect(taskPayloadPreview.taskSummary.taskFile).toBeNull();
      expect(taskPayloadPreview.taskSummary.taskId).toBe("inline-panel-preview");
      expect(taskPayloadPreview.planSteps.length).toBeGreaterThan(0);

      await expect(
        buildPlanPreview(config, {
          taskPayload: {
            taskId: "bad-inline",
          },
        }),
      ).rejects.toThrow("taskPayload is invalid");

      await expect(
        startPanelRun(config, {
          previewToken: taskPayloadPreview.previewToken,
        }),
      ).rejects.toThrow("Provide exactly one of taskFile or taskPayload");

      await expect(
        startPanelRun(config, {
          taskPayload: createValidTaskPayload(),
        }),
      ).rejects.toThrow("previewToken is required");

      await expect(
        startPanelRun(config, {
          taskPayload: {
            ...createValidTaskPayload(),
            title: "Changed inline panel preview",
          },
          previewToken: taskPayloadPreview.previewToken,
        }),
      ).rejects.toThrow("previewToken does not match taskPayload");

      const taskPayloadRunResult = await startPanelRun(config, {
        taskPayload: createValidTaskPayload(),
        previewToken: taskPayloadPreview.previewToken,
      });

      expect(taskPayloadRunResult).toEqual({
        runId: "taskpayload-preview-run",
        status: "completed",
        taskFile: null,
        startedAt: "2026-03-21T12:00:00.000Z",
        provider: "mock",
        model: "planner-model",
      });

      const runResult = await startPanelRun(config, {
        taskFile,
        previewToken: taskFilePreview.previewToken,
      });

      expect(runResult).toEqual({
        runId: "taskpayload-preview-run",
        status: "completed",
        taskFile,
        startedAt: "2026-03-21T12:00:00.000Z",
        provider: "mock",
        model: "planner-model",
      });
      expect(mockedRunTask).toHaveBeenCalledTimes(2);
      expect(mockedWriteRunReport).toHaveBeenCalledTimes(2);
      expect(mockedGetRunStatus).toHaveBeenCalledTimes(2);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
