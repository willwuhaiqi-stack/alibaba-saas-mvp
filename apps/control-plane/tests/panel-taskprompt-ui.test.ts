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
    "health-badge", "provider-badge", "health-json", "provider-json",
    "draft-form", "task-prompt-input", "draft-message", "draft-result",
    "plan-form", "plan-task-file-input", "plan-task-payload-input", "plan-message", "plan-result",
    "approve-row", "approve-run-button", "run-task-message", "run-task-result",
    "runs-message", "runs-list", "run-form", "run-id-input", "run-message", "run-evidence",
    "steps-message", "steps-list", "step-detail-message", "step-detail", "step-evidence-message", "step-evidence",
    "final-report-message", "final-report",
    "run-runId", "run-status", "run-taskFile", "run-startedAt", "run-finishedAt", "run-provider", "run-model", "run-summary",
  ];

  const elements = new Map(ids.map((id) => [id, new FakeElement(id)]));
  elements.get("approve-row")!.className = "button-row hidden";
  elements.get("draft-message")!.textContent = "Draft Task converts a natural-language prompt into a validated taskPayloadDraft. It does not preview or run automatically.";
  elements.get("draft-result")!.textContent = "No task draft loaded yet.";
  elements.get("plan-message")!.textContent = "Provide exactly one of taskFile or taskPayload JSON, then preview the real planner result.";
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

describe("panel taskPrompt UI", () => {
  it("drafts taskPrompt into taskPayload without auto-previewing or auto-running", async () => {
    const document = createFakeDocument();
    const fetchCalls: Array<{ url: string; method: string; body: unknown }> = [];

    const fetchMock = async (url: string, init?: { method?: string; body?: string }) => {
      const method = init?.method ?? "GET";
      const parsedBody = init?.body ? JSON.parse(init.body) : undefined;
      fetchCalls.push({ url, method, body: parsedBody });

      if (url === "/api/panel/health") {
        return createJsonResponse(200, { ok: true, status: "alive" });
      }
      if (url === "/api/panel/provider") {
        return createJsonResponse(200, { provider: "minimax", mode: "real_provider" });
      }
      if (url === "/api/panel/runs") {
        return createJsonResponse(200, { runs: [] });
      }
      if (url === "/api/panel/task-draft" && method === "POST") {
        if (parsedBody?.taskPrompt === "Open the page and summarize findings.") {
          return createJsonResponse(200, {
            draftProvider: "minimax",
            draftModel: "MiniMax-M2.1",
            draftMode: "real_provider",
            taskPayloadDraft: {
              taskId: "draft-task",
              title: "Draft task",
              goal: "Open the page and summarize findings.",
              startUrl: "https://example.com",
              allowedDomains: ["example.com"],
              expectedOutcome: "A readonly summary report.",
              expectedOutput: "A summary report.",
              mode: "read_only",
              preferredSkills: ["open_page", "summarize_findings"],
            },
          });
        }

        return createJsonResponse(400, {
          ok: false,
          error: "invalid_request",
          message: "taskPrompt is too vague to draft safely.",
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
    const planTaskFileInput = document.elements.get("plan-task-file-input")!;
    const planTaskPayloadInput = document.elements.get("plan-task-payload-input")!;
    const planMessage = document.elements.get("plan-message")!;
    const runTaskMessage = document.elements.get("run-task-message")!;
    const approveRow = document.elements.get("approve-row")!;

    taskPromptInput.value = "Open the page and summarize findings.";
    planTaskFileInput.value = "apps/control-plane/demo/real-site-readonly-task.json";
    await draftForm.dispatch("submit");
    await flushMicrotasks();

    expect(draftMessage.textContent).toContain("Loaded taskPayloadDraft into the taskPayload JSON field");
    expect(draftResult.textContent).toContain("draft-task");
    expect(planTaskFileInput.value).toBe("");
    expect(planTaskPayloadInput.value).toContain("\"taskId\": \"draft-task\"");
    expect(planMessage.textContent).toContain("Task draft loaded. Review the generated taskPayload, then Preview Plan.");
    expect(runTaskMessage.textContent).toContain("Draft loaded into taskPayload. Preview Plan to continue.");
    expect(approveRow.classList.contains("hidden")).toBe(true);
    expect(fetchCalls.some((call) => call.url === "/api/panel/plan")).toBe(false);
    expect(fetchCalls.some((call) => call.url === "/api/panel/run")).toBe(false);

    taskPromptInput.value = "帮我弄一下";
    await draftForm.dispatch("submit");
    await flushMicrotasks();

    expect(draftMessage.textContent).toContain("taskPrompt is too vague to draft safely.");
  });
});
