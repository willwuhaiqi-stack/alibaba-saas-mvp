import vm from "node:vm";

import { describe, expect, it } from "vitest";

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

  contains(token: string) {
    return this.element.className.split(/\s+/).filter(Boolean).includes(token);
  }
}

class FakeElement {
  public textContent = "";
  public value = "";
  public type = "";
  public className = "";
  public children: FakeElement[] = [];
  public innerHTML = "";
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
    const listeners = this.listeners.get(type) ?? [];
    for (const listener of listeners) {
      await listener({
        preventDefault() {},
      });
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
  elements.get("run-task-message")!.textContent = "Preview must succeed before a task-file run can start.";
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

async function flushMicrotasks() {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
  await new Promise((resolve) => setImmediate(resolve));
}

function extractScript(html: string) {
  const match = html.match(/<script>([\s\S]*)<\/script>/);
  const script = match?.[1];
  if (!script) {
    throw new Error("Inline script was not found in readonly panel page.");
  }
  return script;
}

describe("panel approve gate UI", () => {
  it("enforces preview-first behavior and keeps readonly sections working", async () => {
    const document = createFakeDocument();
    const healthBody = {
      ok: true,
      service: "control-plane-panel",
      status: "alive",
      checkedAt: "2026-03-21T10:00:00.000Z",
    };
    const providerBody = {
      defaultProvider: "minimax",
      provider: "minimax",
      mode: "real_provider",
      modelMapping: {
        planner: { model: "MiniMax-M2.1" },
      },
    };

    let previewCounter = 0;
    let currentValidToken: string | null = null;
    const validTaskFile = "apps/control-plane/demo/real-site-readonly-task.json";
    const invalidTaskFile = "apps/control-plane/demo/does-not-exist.json";
    const runs = [
      {
        runId: "seed-run",
        status: "completed",
        taskFile: "D:\\3.21agent\\apps\\control-plane\\demo\\real-site-readonly-task.json",
        startedAt: "2026-03-21T09:00:00.000Z",
        finishedAt: "2026-03-21T09:01:00.000Z",
        provider: "minimax",
        model: "MiniMax-M2.1",
        summary: "Completed 5 steps.",
      },
    ];

    const runSummaries = new Map<string, unknown>([
      [
        "seed-run",
        {
          runId: "seed-run",
          status: "completed",
          taskFile: "D:\\3.21agent\\apps\\control-plane\\demo\\real-site-readonly-task.json",
          startedAt: "2026-03-21T09:00:00.000Z",
          finishedAt: "2026-03-21T09:01:00.000Z",
          provider: "minimax",
          model: "MiniMax-M2.1",
          resultSummary: "Completed 5 steps.",
          evidencePaths: {
            reportJson: "D:\\3.21agent\\reports\\seed-run.json",
          },
        },
      ],
    ]);

    const fetchCalls: Array<{ url: string; method: string; body: unknown }> = [];

    const fetchMock = async (url: string, init?: { method?: string; body?: string }) => {
      const method = init?.method ?? "GET";
      const parsedBody = init?.body ? JSON.parse(init.body) : undefined;
      fetchCalls.push({ url, method, body: parsedBody });

      if (url === "/api/panel/health") {
        return createJsonResponse(200, healthBody);
      }

      if (url === "/api/panel/provider") {
        return createJsonResponse(200, providerBody);
      }

      if (url === "/api/panel/runs") {
        return createJsonResponse(200, { runs });
      }

      if (url === "/api/panel/plan" && method === "POST") {
        if (!parsedBody?.taskFile) {
          return createJsonResponse(400, {
            ok: false,
            error: "invalid_request",
            message: "taskFile is required.",
          });
        }

        if (parsedBody.taskFile === invalidTaskFile) {
          return createJsonResponse(400, {
            ok: false,
            error: "invalid_request",
            message: `Task file was not found: ${invalidTaskFile}`,
          });
        }

        previewCounter += 1;
        currentValidToken = `token-${previewCounter}`;
        return createJsonResponse(200, {
          plannerProvider: "minimax",
          plannerModel: "MiniMax-M2.1",
          plannerMode: "real_provider",
          previewToken: currentValidToken,
          taskSummary: {
            taskId: "real-site-selenium-form",
            title: "Selenium Public Web Form Read",
            goal: "Read and summarize.",
            taskFile: "D:\\3.21agent\\apps\\control-plane\\demo\\real-site-readonly-task.json",
          },
          planSteps: [
            { stepIndex: 1, title: "open_page", kind: "read_only", tool: "open_page", summary: "open_page" },
          ],
        });
      }

      if (url === "/api/panel/run" && method === "POST") {
        if (!parsedBody?.previewToken) {
          return createJsonResponse(400, {
            ok: false,
            error: "invalid_request",
            message: "previewToken is required.",
          });
        }

        if (parsedBody.taskFile !== validTaskFile || parsedBody.previewToken !== currentValidToken) {
          return createJsonResponse(400, {
            ok: false,
            error: "invalid_request",
            message:
              "previewToken is invalid or has been replaced by a newer preview for taskFile: D:\\3.21agent\\apps\\control-plane\\demo\\real-site-readonly-task.json",
          });
        }

        const runId = "approved-run";
        const runSummary = {
          runId,
          status: "completed",
          taskFile: "D:\\3.21agent\\apps\\control-plane\\demo\\real-site-readonly-task.json",
          startedAt: "2026-03-21T10:10:00.000Z",
          finishedAt: "2026-03-21T10:11:00.000Z",
          provider: "minimax",
          model: "MiniMax-M2.1",
          resultSummary: "Completed 6 steps.",
          evidencePaths: {
            reportJson: "D:\\3.21agent\\reports\\approved-run.json",
          },
        };

        runs.unshift({
          runId,
          status: "completed",
          taskFile: "D:\\3.21agent\\apps\\control-plane\\demo\\real-site-readonly-task.json",
          startedAt: "2026-03-21T10:10:00.000Z",
          finishedAt: "2026-03-21T10:11:00.000Z",
          provider: "minimax",
          model: "MiniMax-M2.1",
          summary: "Completed 6 steps.",
        });
        runSummaries.set(runId, runSummary);

        return createJsonResponse(200, {
          runId,
          status: "completed",
          taskFile: "D:\\3.21agent\\apps\\control-plane\\demo\\real-site-readonly-task.json",
          startedAt: "2026-03-21T10:10:00.000Z",
          provider: "minimax",
          model: "MiniMax-M2.1",
        });
      }

      if (url === "/api/panel/runs/approved-run") {
        return createJsonResponse(200, runSummaries.get("approved-run"));
      }

      if (url === "/api/panel/runs/approved-run/final-report") {
        return createJsonResponse(200, {
          runId: "approved-run",
          status: "completed",
          finalSummary: "Completed 6 steps.",
          reportMarkdown: "# Approved Run\n\n- summary: Completed 6 steps.",
          reportJsonPath: "D:\\3.21agent\\reports\\approved-run.json",
          reportMarkdownPath: "D:\\3.21agent\\reports\\approved-run.md",
        });
      }

      if (url === "/api/panel/runs/approved-run/steps") {
        return createJsonResponse(200, {
          steps: [
            {
              runId: "approved-run",
              stepIndex: 1,
              title: "open_page",
              status: "completed",
              kind: "execute_skill",
              tool: "open_page",
              summary: "Opened page",
            },
          ],
        });
      }

      if (url === "/api/panel/runs/seed-run") {
        return createJsonResponse(200, runSummaries.get("seed-run"));
      }

      if (url === "/api/panel/runs/seed-run/final-report") {
        return createJsonResponse(200, {
          runId: "seed-run",
          status: "completed",
          finalSummary: "Completed 5 steps.",
          reportMarkdown: "# Seed Run\n\n- summary: Completed 5 steps.",
          reportJsonPath: "D:\\3.21agent\\reports\\seed-run.json",
          reportMarkdownPath: "D:\\3.21agent\\reports\\seed-run.md",
        });
      }

      if (url === "/api/panel/runs/seed-run/steps") {
        return createJsonResponse(200, { steps: [] });
      }

      throw new Error(`Unhandled fetch call: ${method} ${url}`);
    };

    const html = renderReadonlyPanelPage();
    const script = extractScript(html);

    vm.runInNewContext(script, {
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

    const approveRow = document.elements.get("approve-row")!;
    const planTaskFileInput = document.elements.get("plan-task-file-input")!;
    const planTaskPayloadInput = document.elements.get("plan-task-payload-input")!;
    const planForm = document.elements.get("plan-form")!;
    const approveRunButton = document.elements.get("approve-run-button")!;
    const planMessage = document.elements.get("plan-message")!;
    const runTaskMessage = document.elements.get("run-task-message")!;
    const runTaskResult = document.elements.get("run-task-result")!;
    const runsMessage = document.elements.get("runs-message")!;
    const runsList = document.elements.get("runs-list")!;
    const runIdInput = document.elements.get("run-id-input")!;
    const runStatus = document.elements.get("run-status")!;
    const stepsMessage = document.elements.get("steps-message")!;
    const stepDetail = document.elements.get("step-detail")!;
    const stepEvidence = document.elements.get("step-evidence")!;

    expect(approveRow.classList.contains("hidden")).toBe(true);
    expect(runTaskMessage.textContent).toContain("Preview must succeed");
    expect(runsMessage.textContent).toContain("Recent runs loaded");

    planTaskFileInput.value = validTaskFile;
    planTaskPayloadInput.value = "";
    await planForm.dispatch("submit");
    await flushMicrotasks();

    expect(planMessage.textContent).toContain("Loaded real plan preview");
    expect(approveRow.classList.contains("hidden")).toBe(false);
    expect(runTaskMessage.textContent).toContain("Approve & Run");
    expect(document.elements.get("plan-result")!.textContent).toContain("previewToken");

    planTaskFileInput.value = invalidTaskFile;
    planTaskPayloadInput.value = "";
    await planTaskFileInput.dispatch("input");
    await flushMicrotasks();

    expect(approveRow.classList.contains("hidden")).toBe(true);
    expect(runTaskMessage.textContent).toContain("taskFile changed");

    await planForm.dispatch("submit");
    await flushMicrotasks();

    expect(planMessage.textContent).toContain(`Task file was not found: ${invalidTaskFile}`);
    expect(approveRow.classList.contains("hidden")).toBe(true);

    planTaskFileInput.value = validTaskFile;
    planTaskPayloadInput.value = "";
    await planForm.dispatch("submit");
    await flushMicrotasks();

    expect(approveRow.classList.contains("hidden")).toBe(false);

    await approveRunButton.dispatch("click");
    await flushMicrotasks();
    await flushMicrotasks();

    expect(runTaskMessage.textContent).toContain("Started and completed a real run");
    expect(runTaskResult.textContent).toContain("approved-run");
    expect(runStatus.textContent).toBe("completed");
    expect(runsList.children.length).toBeGreaterThan(0);
    expect(stepsMessage.textContent).toContain("Loaded real step list");
    expect(stepDetail.innerHTML).toContain("No step selected");
    expect(stepEvidence.textContent).toContain("No step evidence selected");

    const runCall = fetchCalls.find(
      (call) => call.url === "/api/panel/run" && call.method === "POST" && (call.body as { previewToken?: string } | undefined)?.previewToken,
    );
    expect(runCall).toBeDefined();
    expect((runCall!.body as { previewToken: string }).previewToken).toBe("token-2");
  });
});
