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

describe("panel preview token approval gate", () => {
  beforeEach(() => {
    mockedRunTask.mockReset();
    mockedWriteRunReport.mockReset();
    mockedGetRunStatus.mockReset();
  });

  it("returns previewToken on successful plan preview", async () => {
    const currentFile = fileURLToPath(import.meta.url);
    const workspaceRoot = path.resolve(path.dirname(currentFile), "../../..");
    const tempDir = mkdtempSync(path.join(os.tmpdir(), "panel-preview-token-"));

    try {
      const sourceTaskFile = path.join(workspaceRoot, "apps/control-plane/demo/real-site-readonly-task.json");
      const taskFile = path.join(tempDir, "real-site-readonly-task.json");
      cpSync(sourceTaskFile, taskFile);

      const config = createPanelTestConfig(workspaceRoot, tempDir);
      const preview = await buildPlanPreview(config, { taskFile });

      expect(preview.previewToken).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      );
      expect(preview.taskSummary.taskFile).toBe(taskFile);
      expect(preview.planSteps.length).toBeGreaterThan(0);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it("rejects missing or stale preview tokens and accepts the latest matching token", async () => {
    const currentFile = fileURLToPath(import.meta.url);
    const workspaceRoot = path.resolve(path.dirname(currentFile), "../../..");
    const tempDir = mkdtempSync(path.join(os.tmpdir(), "panel-preview-token-"));

    try {
      const sourceTaskFile = path.join(workspaceRoot, "apps/control-plane/demo/real-site-readonly-task.json");
      const taskFile = path.join(tempDir, "real-site-readonly-task.json");
      const otherTaskFile = path.join(tempDir, "other-real-site-readonly-task.json");
      cpSync(sourceTaskFile, taskFile);
      cpSync(sourceTaskFile, otherTaskFile);

      const config = createPanelTestConfig(workspaceRoot, tempDir);

      mockedRunTask.mockResolvedValue({
        runId: "preview-token-run",
        status: "completed",
        finalReport: { status: "completed" },
      });
      mockedWriteRunReport.mockResolvedValue(undefined);
      mockedGetRunStatus.mockReturnValue({
        runId: "preview-token-run",
        status: "completed",
        startedAt: "2026-03-21T10:00:00.000Z",
        provider: "mock",
        model: "planner-model",
      });

      await expect(startPanelRun(config, { taskFile })).rejects.toThrow("previewToken is required.");

      const preview1 = await buildPlanPreview(config, { taskFile });

      await expect(
        startPanelRun(config, {
          taskFile: otherTaskFile,
          previewToken: preview1.previewToken,
        }),
      ).rejects.toThrow("previewToken does not match taskFile");

      const preview2 = await buildPlanPreview(config, { taskFile });

      await expect(
        startPanelRun(config, {
          taskFile,
          previewToken: preview1.previewToken,
        }),
      ).rejects.toThrow("previewToken is invalid or has been replaced by a newer preview");

      const result = await startPanelRun(config, {
        taskFile,
        previewToken: preview2.previewToken,
      });

      expect(result).toEqual({
        runId: "preview-token-run",
        status: "completed",
        taskFile,
        startedAt: "2026-03-21T10:00:00.000Z",
        provider: "mock",
        model: "planner-model",
      });
      expect(mockedRunTask).toHaveBeenCalledTimes(1);
      expect(mockedWriteRunReport).toHaveBeenCalledTimes(1);
      expect(mockedGetRunStatus).toHaveBeenCalledTimes(1);
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
