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
    "backoffice-reports-message", "backoffice-alibaba-latest-meta", "backoffice-platform-latest-meta",
    "backoffice-alibaba-latest-content", "backoffice-platform-latest-content",
    "backoffice-p1-message", "backoffice-p1-summary", "backoffice-actions-message", "backoffice-action-result",
    "backoffice-state-guide", "backoffice-action-audit", "backoffice-action-inventory",
    "backoffice-action-p1-upgrade", "backoffice-action-platform",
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
  elements.get("backoffice-reports-message")!.textContent = "Loading latest backoffice reports...";
  elements.get("backoffice-alibaba-latest-content")!.textContent = "No Alibaba backoffice report loaded yet.";
  elements.get("backoffice-platform-latest-content")!.textContent = "No platform capability report loaded yet.";
  elements.get("backoffice-p1-message")!.textContent = "Loading P1 upgrade status...";
  elements.get("backoffice-p1-summary")!.textContent = "No P1 upgrade status loaded yet.";
  elements.get("backoffice-actions-message")!.textContent = "Backoffice actions have not started yet.";
  elements.get("backoffice-action-result")!.textContent = "No backoffice action executed yet.";
  elements.get("backoffice-state-guide")!.textContent = "No backoffice state guide loaded yet.";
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
  if (!match?.[1]) {
    throw new Error("Inline script was not found in readonly panel page.");
  }
  return match[1];
}

describe("panel final report ui", () => {
  it("renders three real deliverable items in the final report area instead of only a generic status line", async () => {
    const document = createFakeDocument();
    const firstTitle = "\u5de5\u4f53\u5c06\u8fce5.5\u4e07\u7403\u8ff7\uff01\u5317\u4eac\u8b66\u65b9\u53d1\u5e03\u6587\u660e\u89c2\u8d5b\u63d0\u793a";
    const secondTitle = "\u6865\u4e0a\u7a81\u53d1\uff01\u5927\u96e8\u4e2d\uff0c\u7ea2\u8863\u7537\u5b50\u5f92\u624b\u6309\u4e0b\u51e0\u5341\u516c\u65a4\u91cd\u94a2\u677f";
    const thirdTitle = "\"1\u5143\u8d2d\u8f66\"\u5546\u5bb6\u62d2\u53d1\u8d27\uff0c\u6cd5\u9662\u9a73\u56de\u6d88\u8d39\u8005\u8bc9\u8bf7";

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
      if (url === "/api/panel/backoffice/summary") {
        return createJsonResponse(200, {
          generatedAt: "2026-03-23T09:00:00.000Z",
          latestReports: [],
          p1UpgradeStatus: null,
          stateGuide: [],
        });
      }
      if (url === "/api/panel/runs/news-run") {
        return createJsonResponse(200, {
          runId: "news-run",
          status: "completed",
          taskFile: null,
          startedAt: "2026-03-22T09:00:00.000Z",
          finishedAt: "2026-03-22T09:01:00.000Z",
          provider: "minimax",
          model: "MiniMax-M2.7",
          resultSummary: "Captured 3 visible listing items with title, link, and summary.",
          evidencePaths: {},
        });
      }
      if (url === "/api/panel/runs/news-run/final-report") {
        return createJsonResponse(200, {
          runId: "news-run",
          status: "completed",
          finalSummary: "Captured 3 visible listing items with title, link, and summary.",
          reportMarkdown: [
            "# \u8bfb\u53d6 163 \u9996\u9875\u4e09\u6761\u65b0\u95fb",
            "",
            "- summary: Captured 3 visible listing items with title, link, and summary.",
            "",
            "## Final Deliverable",
            `1. title: ${firstTitle}`,
            "   link: https://www.163.com/news/article-1.html",
            "   summary: \u5317\u4eac\u8b66\u65b9\u53d1\u5e03\u89c2\u8d5b\u63d0\u793a\uff0c\u63d0\u9192\u7403\u8ff7\u6587\u660e\u89c2\u8d5b\u3002",
            "",
            `2. title: ${secondTitle}`,
            "   link: https://www.163.com/news/article-2.html",
            "   summary: \u7537\u5b50\u5728\u96e8\u4e2d\u7a33\u4f4f\u91cd\u94a2\u677f\uff0c\u907f\u514d\u6b21\u751f\u98ce\u9669\u3002",
            "",
            `3. title: ${thirdTitle}`,
            "   link: https://www.163.com/dy/article/KOJR4T0K0514R9M0.html?clickfrom=w_yw",
            "   summary: \u6cd5\u9662\u8ba4\u5b9a\u5408\u540c\u4e0d\u6210\u7acb\uff0c\u9a73\u56de\u6d88\u8d39\u8005\u8bc9\u8bf7\u3002",
          ].join("\\n"),
          reportJsonPath: "D:\\3.21agent\\reports\\news-run.json",
          reportMarkdownPath: "D:\\3.21agent\\reports\\news-run.md",
        });
      }
      if (url === "/api/panel/runs/news-run/steps") {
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

    runInput.value = "news-run";
    await runForm.dispatch("submit");
    await flushMicrotasks();
    await flushMicrotasks();

    expect(finalReportMessage.textContent).toContain("Loaded final report from real artifacts.");
    expect(finalReport.textContent).toContain("## Final Deliverable");
    expect(finalReport.textContent).toContain(firstTitle);
    expect(finalReport.textContent).toContain("https://www.163.com/news/article-1.html");
    expect(finalReport.textContent).toContain(secondTitle);
    expect(finalReport.textContent).toContain(thirdTitle);
    expect(finalReport.textContent).toContain("\u6cd5\u9662\u8ba4\u5b9a\u5408\u540c\u4e0d\u6210\u7acb\uff0c\u9a73\u56de\u6d88\u8d39\u8005\u8bc9\u8bf7\u3002");
    expect(finalReport.textContent).not.toBe("Final Summary\nCaptured 3 visible listing items with title, link, and summary.");
  });

  it("renders multipage Alibaba backoffice audit content in the final report area", async () => {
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
      if (url === "/api/panel/backoffice/summary") {
        return createJsonResponse(200, {
          generatedAt: "2026-03-23T09:00:00.000Z",
          latestReports: [],
          p1UpgradeStatus: null,
          stateGuide: [],
        });
      }
      if (url === "/api/panel/runs/alibaba-audit-run") {
        return createJsonResponse(200, {
          runId: "alibaba-audit-run",
          status: "completed",
          taskFile: null,
          startedAt: "2026-03-23T09:00:00.000Z",
          finishedAt: "2026-03-23T09:01:00.000Z",
          provider: "minimax",
          model: "MiniMax-M2.7",
          resultSummary: "Completed readonly audit across 3 backend pages.",
          evidencePaths: {},
        });
      }
      if (url === "/api/panel/runs/alibaba-audit-run/final-report") {
        return createJsonResponse(200, {
          runId: "alibaba-audit-run",
          status: "completed",
          finalSummary: "Completed readonly audit across 3 backend pages.",
          reportMarkdown: [
            "# Alibaba Seller Backoffice Multi-page Readonly Audit",
            "",
            "- summary: Completed readonly audit across 3 backend pages.",
            "",
            "## 后台首页",
            "- summary: Captured seller home dashboard signals including store exposure warnings and optimization recommendations.",
            "- metric: 近7日全店曝光 = 3021 (同行均值 14945)",
            "",
            "## 商品管理",
            "- summary: Detected backend product list page with 10 visible product rows.",
            "1. title: Antique Bronzed Sculpture Circle Iron Art Sculpture Home Decoration",
            "   link: No stable visible link extracted from current page perception.",
            "   summary: status: 审核不通过退回原因国别管控中(原因); price: US $305.00 - 395.00 / Piece; updated: 2026-03-22.",
            "",
            "## 数据参谋",
            "- summary: Captured seller data dashboard metrics including exposure, clicks, visitors, and response quality.",
            "- metric: 全店曝光次数 = 405 (较上周 -52.8%)",
          ].join("\\n"),
          reportJsonPath: "D:\\3.21agent\\reports\\alibaba-audit-run.json",
          reportMarkdownPath: "D:\\3.21agent\\reports\\alibaba-audit-run.md",
        });
      }
      if (url === "/api/panel/runs/alibaba-audit-run/steps") {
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
    const finalReport = document.elements.get("final-report")!;

    runInput.value = "alibaba-audit-run";
    await runForm.dispatch("submit");
    await flushMicrotasks();
    await flushMicrotasks();

    expect(finalReport.textContent).toContain("## 后台首页");
    expect(finalReport.textContent).toContain("近7日全店曝光 = 3021");
    expect(finalReport.textContent).toContain("## 商品管理");
    expect(finalReport.textContent).toContain("Antique Bronzed Sculpture Circle Iron Art Sculpture Home Decoration");
    expect(finalReport.textContent).toContain("## 数据参谋");
    expect(finalReport.textContent).toContain("全店曝光次数 = 405");
  });
});
