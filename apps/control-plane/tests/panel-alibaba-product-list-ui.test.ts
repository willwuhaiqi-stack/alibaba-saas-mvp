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
  await new Promise((resolve) => setImmediate(resolve));
}

function extractScript(html: string) {
  const match = html.match(/<script>([\s\S]*)<\/script>/);
  if (!match?.[1]) {
    throw new Error("Inline script was not found in readonly panel page.");
  }
  return match[1];
}

describe("panel alibaba product list final report ui", () => {
  it("renders backend page summary and five visible product items in the final report area", async () => {
    const document = createFakeDocument();
    const fetchMock = async (url: string) => {
      if (url === "/api/panel/health") {
        return createJsonResponse(200, { ok: true, status: "alive" });
      }
      if (url === "/api/panel/provider") {
        return createJsonResponse(200, { provider: "minimax", mode: "real_provider" });
      }
      if (url === "/api/panel/runs") {
        return createJsonResponse(200, { runs: [] });
      }
      if (url === "/api/panel/runs/alibaba-product-run") {
        return createJsonResponse(200, {
          runId: "alibaba-product-run",
          status: "completed",
          taskFile: "apps/control-plane/demo/alibaba-product-list-readonly-task.json",
          startedAt: "2026-03-22T10:00:00.000Z",
          finishedAt: "2026-03-22T10:01:00.000Z",
          provider: "minimax",
          model: "MiniMax-M2.7",
          resultSummary:
            "Detected backend product list page with 6 visible product rows. Columns: Product, Status, Price, Updated, Actions. Read-only only; no write actions were executed.",
          evidencePaths: {},
        });
      }
      if (url === "/api/panel/runs/alibaba-product-run/final-report") {
        return createJsonResponse(200, {
          runId: "alibaba-product-run",
          status: "completed",
          finalSummary:
            "Detected backend product list page with 6 visible product rows. Columns: Product, Status, Price, Updated, Actions. Read-only only; no write actions were executed.",
          reportMarkdown: [
            "# Alibaba International Seller Center Product List Readonly Audit",
            "",
            "- summary: Detected backend product list page with 6 visible product rows. Columns: Product, Status, Price, Updated, Actions. Read-only only; no write actions were executed.",
            "",
            "## Final Deliverable",
            "1. title: Solar Garden Light",
            "   link: https://hz.my.alibaba.com/product/sku-001",
            "   summary: status: Active; price: US $12.50; updated: 2026-03-21 09:12.",
            "",
            "2. title: Portable Blender Bottle",
            "   link: https://hz.my.alibaba.com/product/sku-002",
            "   summary: status: Active; price: US $18.90; updated: 2026-03-21 08:40.",
            "",
            "3. title: Bamboo Laptop Stand",
            "   link: https://hz.my.alibaba.com/product/sku-003",
            "   summary: status: Active; price: US $21.00; updated: 2026-03-20 19:05.",
            "",
            "4. title: Wireless Charging Pad",
            "   link: https://hz.my.alibaba.com/product/sku-004",
            "   summary: status: Draft; price: US $9.80; updated: 2026-03-20 17:32.",
            "",
            "5. title: Minimalist Desk Clock",
            "   link: https://hz.my.alibaba.com/product/sku-005",
            "   summary: status: Active; price: US $15.20; updated: 2026-03-20 16:18.",
          ].join("\\n"),
          reportJsonPath: "D:\\3.21agent\\reports\\alibaba-product-run.json",
          reportMarkdownPath: "D:\\3.21agent\\reports\\alibaba-product-run.md",
        });
      }
      if (url === "/api/panel/runs/alibaba-product-run/steps") {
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
    const finalReport = document.elements.get("final-report")!;

    runInput.value = "alibaba-product-run";
    await runForm.dispatch("submit");
    await flushMicrotasks();
    await flushMicrotasks();

    expect(finalReportMessage.textContent).toContain("Loaded final report from real artifacts.");
    expect(finalReport.textContent).toContain("Detected backend product list page with 6 visible product rows.");
    expect(finalReport.textContent).toContain("Columns: Product, Status, Price, Updated, Actions.");
    expect(finalReport.textContent).toContain("Read-only only; no write actions were executed.");
    expect(finalReport.textContent).toContain("1. title: Solar Garden Light");
    expect(finalReport.textContent).toContain("https://hz.my.alibaba.com/product/sku-001");
    expect(finalReport.textContent).toContain("summary: status: Draft; price: US $9.80; updated: 2026-03-20 17:32.");
    expect(finalReport.textContent).toContain("5. title: Minimalist Desk Clock");
    expect(finalReport.textContent).not.toContain("Captured 3 visible listing items");
  });
});
