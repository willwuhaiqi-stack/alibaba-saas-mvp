import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";

import { describe, expect, it } from "vitest";

import { getRunFinalReport, getRunStatus } from "../src/panel/run_status";
import { renderReadonlyPanelPage } from "../src/panel/readonly_page";

class FakeClassList {
  constructor(private readonly element: FakeElement) {}

  add(...tokens: string[]) {
    const current = new Set(this.element.className.split(/\s+/).filter(Boolean));
    for (const token of tokens) {
      current.add(token);
    }
    this.element.className = [...current].join(" ");
  }

  remove(...tokens: string[]) {
    const current = new Set(this.element.className.split(/\s+/).filter(Boolean));
    for (const token of tokens) {
      current.delete(token);
    }
    this.element.className = [...current].join(" ");
  }
}

class FakeElement {
  public textContent = "";
  public value = "";
  public className = "";
  public innerHTML = "";
  public children: FakeElement[] = [];
  public readonly classList = new FakeClassList(this);
  private readonly listeners = new Map<string, Array<(event: { preventDefault(): void }) => unknown>>();

  constructor(public readonly id: string) {}

  addEventListener(type: string, listener: (event: { preventDefault(): void }) => unknown) {
    const current = this.listeners.get(type) ?? [];
    current.push(listener);
    this.listeners.set(type, current);
  }

  appendChild(child: FakeElement) {
    this.children.push(child);
    return child;
  }

  async dispatch(type: string) {
    for (const listener of this.listeners.get(type) ?? []) {
      await listener({ preventDefault() {} });
    }
  }
}

function createFakeDocument() {
  const ids = [
    "health-badge",
    "provider-badge",
    "health-json",
    "provider-json",
    "draft-form",
    "task-prompt-input",
    "draft-message",
    "draft-result",
    "plan-form",
    "plan-task-file-input",
    "plan-task-payload-input",
    "plan-message",
    "plan-result",
    "approve-row",
    "approve-run-button",
    "run-task-message",
    "run-task-result",
    "runs-message",
    "runs-list",
    "run-form",
    "run-id-input",
    "run-message",
    "run-evidence",
    "steps-message",
    "steps-list",
    "step-detail-message",
    "step-detail",
    "step-evidence-message",
    "step-evidence",
    "final-report-message",
    "final-report",
    "run-runId",
    "run-status",
    "run-taskFile",
    "run-startedAt",
    "run-finishedAt",
    "run-provider",
    "run-model",
    "run-summary",
  ];

  const elements = new Map(ids.map((id) => [id, new FakeElement(id)]));
  elements.get("approve-row")!.className = "button-row hidden";
  elements.get("draft-message")!.textContent =
    "Draft Task converts a natural-language prompt into a validated taskPayloadDraft. It does not preview or run automatically.";
  elements.get("draft-result")!.textContent = "No task draft loaded yet.";
  elements.get("plan-message")!.textContent =
    "Provide exactly one of taskFile or taskPayload JSON, then preview the real planner result.";
  elements.get("plan-result")!.textContent = "No plan preview loaded yet.";
  elements.get("run-task-message")!.textContent = "Preview must succeed before a run can start.";
  elements.get("run-task-result")!.textContent = "No run start result loaded yet.";
  elements.get("runs-message")!.textContent = "Loading recent runs...";
  elements.get("run-message")!.textContent = "Enter an existing runId to load the real run summary.";
  elements.get("steps-message")!.textContent = "Select a recent run or load a runId to view steps.";
  elements.get("step-detail-message")!.textContent = "Select a step to view minimal detail.";
  elements.get("step-evidence-message")!.textContent = "Select a step to view minimal evidence.";
  elements.get("step-evidence")!.textContent = "No step evidence selected.";
  elements.get("final-report-message")!.textContent = "Load a run to view the final report.";
  elements.get("final-report")!.textContent = "No final report loaded yet.";
  elements.get("step-detail")!.innerHTML = '<div class="empty-state">No step selected.</div>';

  return {
    getElementById(id: string) {
      return elements.get(id) ?? null;
    },
    createElement(tagName: string) {
      return new FakeElement(tagName);
    },
    elements,
  };
}

function createJsonResponse(status: number, body: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return body;
    },
  };
}

function extractScript(html: string) {
  const match = html.match(/<script>([\s\S]*)<\/script>/);
  if (!match?.[1]) {
    throw new Error("Inline script was not found in readonly panel page.");
  }
  return match[1];
}

async function flushMicrotasks() {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
  await new Promise((resolve) => setImmediate(resolve));
}

function readJson<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, "utf8").replace(/^\uFEFF/, "")) as T;
}

describe("panel 163 representative closure", () => {
  it("renders the same representative-task runId closure in the final report area with 3 title/link/summary items", async () => {
    const rootDir = path.resolve("D:/3.21agent");
    const manifestPath = path.join(rootDir, "reports", "acceptance-closure-run-manifest-163-5562edbd-1774172842013.json");
    const manifest = readJson<{
      runId: string;
      reportJsonPath: string;
      reportMarkdownPath: string;
    }>(manifestPath);

    expect(manifest.runId.startsWith("163-")).toBe(true);

    const bundlePath = path.join(rootDir, "reports", `acceptance-closure-bundle-${manifest.runId}.json`);
    const bundle = readJson<{ runId: string; apiRunId: string; uiRunId: string; requiredRunIdPrefix: string | null }>(
      bundlePath,
    );
    expect(bundle.runId).toBe(manifest.runId);
    expect(bundle.apiRunId).toBe(manifest.runId);
    expect(bundle.uiRunId).toBe(manifest.runId);
    expect(bundle.requiredRunIdPrefix).toBe("163-");

    const reportJson = readJson<{ finalReport?: { deliverableItems?: Array<{ title?: string; href?: string; link?: string; summary?: string }> } }>(
      manifest.reportJsonPath,
    );
    const finalItems = reportJson.finalReport?.deliverableItems ?? [];
    expect(finalItems).toHaveLength(3);
    for (const item of finalItems) {
      expect(item.title).toBeTruthy();
      const itemLink = item.link ?? item.href;
      expect(itemLink).toMatch(/^https?:\/\//);
      expect(item.summary).toBeTruthy();
    }

    const panelConfig = {
      app: {
        rootDir,
        reportsDir: path.join(rootDir, "reports"),
      },
    } as const;

    const document = createFakeDocument();
    const runStatus = getRunStatus(panelConfig as never, manifest.runId);
    const finalReport = getRunFinalReport(panelConfig as never, manifest.runId);

    if (!runStatus || !finalReport) {
      throw new Error(`Representative task run ${manifest.runId} could not be loaded from reports.`);
    }

    const fetchMock = async (url: string) => {
      if (url === "/api/panel/health") {
        return createJsonResponse(200, { ok: true, status: "alive" });
      }
      if (url === "/api/panel/provider") {
        return createJsonResponse(200, { provider: "minimax", mode: "real_provider" });
      }
      if (url === "/api/panel/runs") {
        return createJsonResponse(200, {
          runs: [
            {
              runId: manifest.runId,
              status: runStatus.status,
              taskFile: runStatus.taskFile,
              startedAt: runStatus.startedAt,
              finishedAt: runStatus.finishedAt,
              provider: runStatus.provider,
              model: runStatus.model,
              summary: runStatus.resultSummary,
            },
          ],
        });
      }
      if (url === `/api/panel/runs/${manifest.runId}`) {
        return createJsonResponse(200, runStatus);
      }
      if (url === `/api/panel/runs/${manifest.runId}/final-report`) {
        return createJsonResponse(200, finalReport);
      }
      if (url === `/api/panel/runs/${manifest.runId}/steps`) {
        return createJsonResponse(200, { steps: [] });
      }
      throw new Error(`Unhandled fetch call: GET ${url}`);
    };

    vm.runInNewContext(extractScript(renderReadonlyPanelPage()), {
      document,
      fetch: fetchMock,
      console,
      JSON,
      Object,
      Array,
      encodeURIComponent,
      Error,
    });

    await flushMicrotasks();

    const runForm = document.elements.get("run-form")!;
    const runInput = document.elements.get("run-id-input")!;
    const finalReportMessage = document.elements.get("final-report-message")!;
    const finalReportElement = document.elements.get("final-report")!;

    runInput.value = manifest.runId;
    await runForm.dispatch("submit");
    await flushMicrotasks();
    await flushMicrotasks();

    expect(finalReportMessage.textContent).toContain("Loaded final report from real artifacts.");
    expect(finalReportElement.textContent).toContain("## Final Deliverable");

    for (const item of finalItems) {
      const itemLink = item.link ?? item.href ?? "";
      expect(finalReportElement.textContent).toContain(item.title ?? "");
      expect(finalReportElement.textContent).toContain(itemLink);
      expect(finalReportElement.textContent).toContain(item.summary ?? "");
    }
  });
});
