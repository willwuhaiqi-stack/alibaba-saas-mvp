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

describe("panel taskPrompt end-to-end UI", () => {
  it("drafts from taskPrompt, waits for manual preview, then approves and completes a real run", async () => {
    const document = createFakeDocument();
    const validTaskPrompt = "Open the target page, observe page content, read the form, search Ready to ship, and produce a readonly summary report.";
    const vagueTaskPrompt = "帮我弄一下";
    const draftPayload = {
      taskId: "draft-task",
      title: "Draft task",
      goal: "Open the page and summarize findings.",
      startUrl: "https://example.com",
      allowedDomains: ["example.com"],
      expectedOutcome: "A readonly summary report.",
      expectedOutput: "A summary report.",
      mode: "read_only",
      preferredSkills: ["open_page", "observe_page", "read_form", "search_keyword", "summarize_findings"],
      searchKeywords: ["Ready to ship"],
    };

    let currentPreviewToken = "draft-preview-token-1";
    const runs: Array<{
      runId: string;
      status: string;
      taskFile: string | null;
      startedAt: string;
      finishedAt: string;
      provider: string;
      model: string;
      summary: string;
    }> = [
      {
        runId: "seed-run",
        status: "completed",
        taskFile: "D:\\3.21agent\\apps\\control-plane\\demo\\real-site-readonly-task.json",
        startedAt: "2026-03-21T12:00:00.000Z",
        finishedAt: "2026-03-21T12:01:00.000Z",
        provider: "minimax",
        model: "MiniMax-M2.1",
        summary: "Completed 5 steps.",
      },
    ];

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
        return createJsonResponse(200, { runs });
      }

      if (url === "/api/panel/task-draft" && method === "POST") {
        if (parsedBody?.taskPrompt === validTaskPrompt) {
          return createJsonResponse(200, {
            draftProvider: "minimax",
            draftModel: "MiniMax-M2.1",
            draftMode: "real_provider",
            taskPayloadDraft: draftPayload,
          });
        }

        return createJsonResponse(400, {
          ok: false,
          error: "invalid_request",
          message: "taskPrompt is too vague to draft safely.",
        });
      }

      if (url === "/api/panel/plan" && method === "POST") {
        expect(parsedBody).toEqual({ taskPayload: draftPayload });
        currentPreviewToken = "draft-preview-token-2";
        return createJsonResponse(200, {
          plannerProvider: "minimax",
          plannerModel: "MiniMax-M2.1",
          plannerMode: "real_provider",
          previewToken: currentPreviewToken,
          taskSummary: {
            taskId: "draft-task",
            title: "Draft task",
            goal: "Open the page and summarize findings.",
            mode: "read_only",
            taskFile: null,
          },
          planSteps: [
            { stepIndex: 1, title: "open_page", kind: "read_only", tool: "open_page", summary: "open_page" },
          ],
        });
      }

      if (url === "/api/panel/run" && method === "POST") {
        expect(parsedBody).toEqual({
          taskPayload: draftPayload,
          previewToken: "draft-preview-token-2",
        });

        const runId = "draft-approved-run";
        runs.unshift({
          runId,
          status: "completed",
          taskFile: null,
          startedAt: "2026-03-21T12:10:00.000Z",
          finishedAt: "2026-03-21T12:11:00.000Z",
          provider: "minimax",
          model: "MiniMax-M2.1",
          summary: "Completed 4 steps.",
        });

        return createJsonResponse(200, {
          runId,
          status: "completed",
          taskFile: null,
          startedAt: "2026-03-21T12:10:00.000Z",
          provider: "minimax",
          model: "MiniMax-M2.1",
        });
      }

      if (url === "/api/panel/runs/draft-approved-run") {
        return createJsonResponse(200, {
          runId: "draft-approved-run",
          status: "completed",
          taskFile: null,
          startedAt: "2026-03-21T12:10:00.000Z",
          finishedAt: "2026-03-21T12:11:00.000Z",
          provider: "minimax",
          model: "MiniMax-M2.1",
          resultSummary: "Completed 4 steps.",
          evidencePaths: {},
        });
      }

      if (url === "/api/panel/runs/draft-approved-run/final-report") {
        return createJsonResponse(200, {
          runId: "draft-approved-run",
          status: "completed",
          finalSummary: "Completed 4 steps.",
          reportMarkdown: "# Draft Approved Run\n\n- summary: Completed 4 steps.",
          reportJsonPath: "D:\\3.21agent\\reports\\draft-approved-run.json",
          reportMarkdownPath: "D:\\3.21agent\\reports\\draft-approved-run.md",
        });
      }

      if (url === "/api/panel/runs/draft-approved-run/steps") {
        return createJsonResponse(200, {
          steps: [
            {
              runId: "draft-approved-run",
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

    const draftForm = document.elements.get("draft-form")!;
    const taskPromptInput = document.elements.get("task-prompt-input")!;
    const draftMessage = document.elements.get("draft-message")!;
    const draftResult = document.elements.get("draft-result")!;
    const planForm = document.elements.get("plan-form")!;
    const planTaskPayloadInput = document.elements.get("plan-task-payload-input")!;
    const planMessage = document.elements.get("plan-message")!;
    const planResult = document.elements.get("plan-result")!;
    const approveRow = document.elements.get("approve-row")!;
    const approveRunButton = document.elements.get("approve-run-button")!;
    const runTaskMessage = document.elements.get("run-task-message")!;
    const runTaskResult = document.elements.get("run-task-result")!;
    const runsMessage = document.elements.get("runs-message")!;
    const runsList = document.elements.get("runs-list")!;
    const runRunId = document.elements.get("run-runId")!;
    const runStatus = document.elements.get("run-status")!;

    taskPromptInput.value = validTaskPrompt;
    await draftForm.dispatch("submit");
    await flushMicrotasks();

    expect(draftMessage.textContent).toContain("Loaded taskPayloadDraft into the taskPayload JSON field");
    expect(draftResult.textContent).toContain("\"taskId\": \"draft-task\"");
    expect(planTaskPayloadInput.value).toContain("\"taskId\": \"draft-task\"");
    expect(approveRow.classList.contains("hidden")).toBe(true);
    expect(fetchCalls.some((call) => call.url === "/api/panel/plan")).toBe(false);
    expect(fetchCalls.some((call) => call.url === "/api/panel/run")).toBe(false);

    await planForm.dispatch("submit");
    await flushMicrotasks();

    expect(planMessage.textContent).toContain("Loaded real taskPayload plan preview");
    expect(planResult.textContent).toContain("draft-preview-token-2");
    expect(approveRow.classList.contains("hidden")).toBe(false);
    expect(runTaskMessage.textContent).toContain("Approve & Run is now available.");

    await approveRunButton.dispatch("click");
    await flushMicrotasks();
    await flushMicrotasks();

    expect(runTaskMessage.textContent).toContain("Started and completed a real run.");
    expect(runTaskResult.textContent).toContain("draft-approved-run");
    expect(runRunId.textContent).toBe("draft-approved-run");
    expect(runStatus.textContent).toBe("completed");
    expect(runsMessage.textContent).toContain("Recent runs loaded");
    expect(runsList.children.length).toBeGreaterThan(0);

    taskPromptInput.value = vagueTaskPrompt;
    await draftForm.dispatch("submit");
    await flushMicrotasks();

    expect(draftMessage.textContent).toContain("taskPrompt is too vague to draft safely.");
  });
});
