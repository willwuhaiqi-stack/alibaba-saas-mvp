import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { getRunStepEvidence } from "../src/panel/run_status";

function createConfig(reportsDir: string) {
  return {
    app: {
      rootDir: reportsDir,
      reportsDir,
    },
  } as const;
}

describe("panel step evidence normalization", () => {
  it("deduplicates repeated artifacts and notes for the same step", () => {
    const reportsDir = mkdtempSync(path.join(os.tmpdir(), "panel-step-evidence-"));
    try {
      const runId = "run-dedupe";
      writeFileSync(
        path.join(reportsDir, `${runId}.json`),
        JSON.stringify(
          {
            runId,
            status: "completed",
            finalReport: {
              artifactPaths: [
                "D:\\artifacts\\open-page.png",
                "D:\\artifacts\\open-page.png",
              ],
            },
            artifacts: [
              { path: "D:\\artifacts\\open-page.png" },
              { path: "D:\\artifacts\\open-page.png" },
            ],
            stepRecords: [
              {
                stepId: "step-open-page",
                nodeName: "execute_skill",
                skillName: "open_page",
                status: "completed",
                details: {
                  summary: "Opened Web form",
                  browserProfileId: "selenium-public",
                },
              },
              {
                stepId: "step-open-page",
                nodeName: "verify_step",
                skillName: "open_page",
                status: "completed",
                details: {
                  reason: "Opened Web form",
                },
              },
            ],
          },
          null,
          2,
        ),
        "utf8",
      );

      const result = getRunStepEvidence(createConfig(reportsDir) as never, runId, 1);

      expect(result).not.toBeNull();
      expect(result?.evidence).not.toBeNull();
      expect(result?.evidence?.artifacts).toEqual(["D:\\artifacts\\open-page.png"]);
      expect(result?.evidence?.notes).toEqual([
        "Opened Web form",
        "browserProfileId=selenium-public",
      ]);
      expect(result?.evidence?.verifierSummary).toBe("Opened Web form");
    } finally {
      rmSync(reportsDir, { recursive: true, force: true });
    }
  });

  it("returns explicit empty evidence content when the step has no evidence data", () => {
    const reportsDir = mkdtempSync(path.join(os.tmpdir(), "panel-step-evidence-"));
    try {
      const runId = "run-empty";
      writeFileSync(
        path.join(reportsDir, `${runId}.json`),
        JSON.stringify(
          {
            runId,
            status: "completed",
            stepRecords: [
              {
                stepId: "step-plan",
                nodeName: "plan",
                status: "completed",
                details: {},
              },
            ],
          },
          null,
          2,
        ),
        "utf8",
      );

      const result = getRunStepEvidence(createConfig(reportsDir) as never, runId, 1);

      expect(result).not.toBeNull();
      expect(result?.evidence).not.toBeNull();
      expect(result?.evidence?.artifacts).toEqual([]);
      expect(result?.evidence?.notes).toEqual([]);
      expect(result?.evidence?.verifierSummary).toBeNull();
    } finally {
      rmSync(reportsDir, { recursive: true, force: true });
    }
  });

  it("keeps missing run and missing step behavior stable", () => {
    const reportsDir = mkdtempSync(path.join(os.tmpdir(), "panel-step-evidence-"));
    try {
      const runId = "run-missing-step";
      writeFileSync(
        path.join(reportsDir, `${runId}.json`),
        JSON.stringify(
          {
            runId,
            status: "completed",
            stepRecords: [
              {
                stepId: "step-1",
                nodeName: "execute_skill",
                status: "completed",
                details: {
                  summary: "Only one step",
                },
              },
            ],
          },
          null,
          2,
        ),
        "utf8",
      );

      expect(getRunStepEvidence(createConfig(reportsDir) as never, "does-not-exist-run", 1)).toBeNull();
      expect(getRunStepEvidence(createConfig(reportsDir) as never, runId, 999)).toEqual({
        runId,
        evidence: null,
      });
    } finally {
      rmSync(reportsDir, { recursive: true, force: true });
    }
  });
});
