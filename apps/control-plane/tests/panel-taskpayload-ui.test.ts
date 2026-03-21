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

describe("panel taskPayload approve gate UI", () => {
  it("allows taskPayload preview and approve-run while preserving taskFile preview/run flow", async () => {
    const document = createFakeDocument();
    const validTaskFile = "apps/control-plane/demo/real-site-readonly-task.json";
    const invalidTaskPayload = '{"taskId":"bad-inline"}';
    const validTaskPayload = JSON.stringify({
      taskId: "inline-panel-preview",
      title: "Inline panel preview",
      goal: "Open the target page, observe it, search Ready to ship, and summarize findings.",
      startUrl: "https://example.com",
      allowedDomains: ["example.com"],
      expectedOutcome: "Produce a readonly summary report.",
      expectedOutput: "A summary of observations and Ready to ship matches.",
      mode: "read_only",
      preferredSkills: ["open_page", "observe_page", "search_keyword", "summarize_findings"],
      searchKeywords: ["Ready to ship"],
    });

    let latestTaskFileToken = "token-file-1";
    let latestTaskPayloadToken = "token-payload-1";
    const fetchCalls: Array<{ url: string; method: string; body: unknown }> = [];

    const fetchMock = async (url: string, init?: { method?: string; body?: string }) => {
      const method = init?.method ?? "GET";
      const parsedBody = init?.body ? JSON.parse(init.body) : undefined;
      fetchCalls.push({ url, method, body: parsedBody });

      if (url === "/api/panel/health") {
        return createJsonResponse(200, { ok: true, status: "alive" });
      }

      if (url === "/api/panel/provider") {
        return createJsonResponse(200, {
          defaultProvider: "minimax",
          provider: "minimax",
          mode: "real_provider",
          modelMapping: { planner: { model: "MiniMax-M2.1" } },
        });
      }

      if (url === "/api/panel/runs") {
        return createJsonResponse(200, { runs: [] });
      }

      if (url === "/api/panel/plan" && method === "POST") {
        if (parsedBody?.taskFile === validTaskFile) {
          latestTaskFileToken = "token-file-2";
          return createJsonResponse(200, {
            plannerProvider: "minimax",
            plannerModel: "MiniMax-M2.1",
            plannerMode: "real_provider",
            previewToken: latestTaskFileToken,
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

        if (parsedBody?.taskPayload?.taskId === "inline-panel-preview") {
          latestTaskPayloadToken = "token-payload-2";
          return createJsonResponse(200, {
            plannerProvider: "minimax",
            plannerModel: "MiniMax-M2.1",
            plannerMode: "real_provider",
            previewToken: latestTaskPayloadToken,
            taskSummary: {
              taskId: "inline-panel-preview",
              title: "Inline panel preview",
              goal: "Open the target page, observe it, search Ready to ship, and summarize findings.",
              mode: "read_only",
              taskFile: null,
            },
            planSteps: [
              { stepIndex: 1, title: "open_page", kind: "read_only", tool: "open_page", summary: "open_page" },
            ],
          });
        }

        if (parsedBody?.taskPayload?.taskId === "bad-inline") {
          return createJsonResponse(400, {
            ok: false,
            error: "invalid_request",
            message: "taskPayload is invalid: title: Required; goal: Required; startUrl: Required",
          });
        }

        return createJsonResponse(400, {
          ok: false,
          error: "invalid_request",
          message: "taskFile is required.",
        });
      }

      if (url === "/api/panel/run" && method === "POST") {
        if (
          parsedBody?.taskPayload?.taskId === "inline-panel-preview" &&
          parsedBody?.previewToken === latestTaskPayloadToken
        ) {
          return createJsonResponse(200, {
            runId: "task-payload-run",
            status: "completed",
            taskFile: null,
            startedAt: "2026-03-21T12:00:30.000Z",
            provider: "minimax",
            model: "MiniMax-M2.1",
          });
        }

        if (parsedBody?.taskFile !== validTaskFile || parsedBody?.previewToken !== latestTaskFileToken) {
          return createJsonResponse(400, {
            ok: false,
            error: "invalid_request",
            message: "previewToken is invalid or has been replaced by a newer preview for taskFile: D:\\3.21agent\\apps\\control-plane\\demo\\real-site-readonly-task.json",
          });
        }

        return createJsonResponse(200, {
          runId: "task-file-run",
          status: "completed",
          taskFile: "D:\\3.21agent\\apps\\control-plane\\demo\\real-site-readonly-task.json",
          startedAt: "2026-03-21T12:00:00.000Z",
          provider: "minimax",
          model: "MiniMax-M2.1",
        });
      }

      if (url === "/api/panel/runs/task-file-run") {
        return createJsonResponse(200, {
          runId: "task-file-run",
          status: "completed",
          taskFile: "D:\\3.21agent\\apps\\control-plane\\demo\\real-site-readonly-task.json",
          startedAt: "2026-03-21T12:00:00.000Z",
          finishedAt: "2026-03-21T12:01:00.000Z",
          provider: "minimax",
          model: "MiniMax-M2.1",
          resultSummary: "Completed 5 steps.",
          evidencePaths: {},
        });
      }

      if (url === "/api/panel/runs/task-file-run/final-report") {
        return createJsonResponse(200, {
          runId: "task-file-run",
          status: "completed",
          finalSummary: "Completed 5 steps.",
          reportMarkdown: "# Task File Run\n\n- summary: Completed 5 steps.",
          reportJsonPath: "D:\\3.21agent\\reports\\task-file-run.json",
          reportMarkdownPath: "D:\\3.21agent\\reports\\task-file-run.md",
        });
      }

      if (url === "/api/panel/runs/task-file-run/steps") {
        return createJsonResponse(200, { steps: [] });
      }

      if (url === "/api/panel/runs/task-payload-run") {
        return createJsonResponse(200, {
          runId: "task-payload-run",
          status: "completed",
          taskFile: null,
          startedAt: "2026-03-21T12:00:30.000Z",
          finishedAt: "2026-03-21T12:01:30.000Z",
          provider: "minimax",
          model: "MiniMax-M2.1",
          resultSummary: "Completed 4 steps.",
          evidencePaths: {},
        });
      }

      if (url === "/api/panel/runs/task-payload-run/final-report") {
        return createJsonResponse(200, {
          runId: "task-payload-run",
          status: "completed",
          finalSummary: "Completed 4 steps.",
          reportMarkdown: "# Task Payload Run\n\n- summary: Completed 4 steps.",
          reportJsonPath: "D:\\3.21agent\\reports\\task-payload-run.json",
          reportMarkdownPath: "D:\\3.21agent\\reports\\task-payload-run.md",
        });
      }

      if (url === "/api/panel/runs/task-payload-run/steps") {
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
    const planForm = document.elements.get("plan-form")!;
    const planTaskFileInput = document.elements.get("plan-task-file-input")!;
    const planTaskPayloadInput = document.elements.get("plan-task-payload-input")!;
    const planMessage = document.elements.get("plan-message")!;
    const runTaskMessage = document.elements.get("run-task-message")!;
    const planResult = document.elements.get("plan-result")!;
    const runTaskResult = document.elements.get("run-task-result")!;
    const approveRunButton = document.elements.get("approve-run-button")!;

    planTaskFileInput.value = "";
    planTaskPayloadInput.value = validTaskPayload;
    await planForm.dispatch("submit");
    await flushMicrotasks();

    expect(planMessage.textContent).toContain("Loaded real taskPayload plan preview");
    expect(runTaskMessage.textContent).toContain("Approve & Run is now available.");
    expect(approveRow.classList.contains("hidden")).toBe(false);
    expect(planResult.textContent).toContain("inline-panel-preview");

    await approveRunButton.dispatch("click");
    await flushMicrotasks();

    expect(runTaskResult.textContent).toContain("task-payload-run");

    const payloadRunCall = fetchCalls.find(
      (call) => call.url === "/api/panel/run" &&
        call.method === "POST" &&
        (call.body as { taskPayload?: { taskId?: string } } | undefined)?.taskPayload?.taskId === "inline-panel-preview",
    );
    expect(payloadRunCall).toBeDefined();
    expect(payloadRunCall!.body).toEqual({
      taskPayload: {
        taskId: "inline-panel-preview",
        title: "Inline panel preview",
        goal: "Open the target page, observe it, search Ready to ship, and summarize findings.",
        startUrl: "https://example.com",
        allowedDomains: ["example.com"],
        expectedOutcome: "Produce a readonly summary report.",
        expectedOutput: "A summary of observations and Ready to ship matches.",
        mode: "read_only",
        preferredSkills: ["open_page", "observe_page", "search_keyword", "summarize_findings"],
        searchKeywords: ["Ready to ship"],
      },
      previewToken: "token-payload-2",
    });

    planTaskPayloadInput.value = JSON.stringify({
      taskId: "inline-panel-preview",
      title: "Inline panel preview changed",
      goal: "Changed goal.",
      startUrl: "https://example.com",
      allowedDomains: ["example.com"],
      expectedOutcome: "Changed output.",
      expectedOutput: "Changed summary.",
      mode: "read_only",
      preferredSkills: ["open_page"],
      searchKeywords: ["Ready to ship"],
    });
    await planTaskPayloadInput.dispatch("input");
    await flushMicrotasks();

    expect(approveRow.classList.contains("hidden")).toBe(true);
    expect(runTaskMessage.textContent).toContain("taskPayload changed");

    planTaskPayloadInput.value = "{";
    await planForm.dispatch("submit");
    await flushMicrotasks();

    expect(planMessage.textContent).toContain("taskPayload must be valid JSON.");
    expect(approveRow.classList.contains("hidden")).toBe(true);

    planTaskPayloadInput.value = invalidTaskPayload;
    await planForm.dispatch("submit");
    await flushMicrotasks();

    expect(planMessage.textContent).toContain("taskPayload is invalid");
    expect(approveRow.classList.contains("hidden")).toBe(true);

    planTaskPayloadInput.value = "";
    planTaskFileInput.value = validTaskFile;
    await planForm.dispatch("submit");
    await flushMicrotasks();

    expect(planMessage.textContent).toContain("Loaded real plan preview");
    expect(runTaskMessage.textContent).toContain("Approve & Run");
    expect(approveRow.classList.contains("hidden")).toBe(false);

    await approveRunButton.dispatch("click");
    await flushMicrotasks();

    expect(runTaskResult.textContent).toContain("task-file-run");

    const runCall = fetchCalls.find(
      (call) => call.url === "/api/panel/run" &&
        call.method === "POST" &&
        (call.body as { taskFile?: string } | undefined)?.taskFile === validTaskFile,
    );
    expect(runCall).toBeDefined();
    expect(runCall!.body).toEqual({
      taskFile: validTaskFile,
      previewToken: "token-file-2",
    });
  });
});
