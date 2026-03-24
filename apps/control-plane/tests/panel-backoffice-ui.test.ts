import vm from "node:vm";

import { describe, expect, it } from "vitest";

import { renderReadonlyPanelPage } from "../src/panel/readonly_page";

class FakeClassList {
  constructor(private readonly element: FakeElement) {}

  add(...tokens: string[]) {
    const current = new Set(this.element.className.split(/\s+/).filter(Boolean));
    for (const token of tokens) current.add(token);
    this.element.className = [...current].join(" ");
  }

  remove(...tokens: string[]) {
    const current = new Set(this.element.className.split(/\s+/).filter(Boolean));
    for (const token of tokens) current.delete(token);
    this.element.className = [...current].join(" ");
  }

  contains(token: string) {
    return this.element.className.split(/\s+/).filter(Boolean).includes(token);
  }
}

class FakeElement {
  private innerHtmlValue = "";
  private textContentValue = "";
  public value = "";
  public className = "";
  public style: Record<string, string> = {};
  public children: FakeElement[] = [];
  public readonly classList = new FakeClassList(this);
  private readonly listeners = new Map<string, Array<(event: { preventDefault(): void }) => unknown>>();

  constructor(public readonly id: string) {}

  get textContent() {
    return this.textContentValue;
  }

  set textContent(value: string) {
    this.textContentValue = value;
  }

  get innerHTML() {
    return this.innerHtmlValue;
  }

  set innerHTML(value: string) {
    this.innerHtmlValue = value;
    this.children = [];
  }

  addEventListener(type: string, listener: (event: { preventDefault(): void }) => unknown) {
    const current = this.listeners.get(type) ?? [];
    current.push(listener);
    this.listeners.set(type, current);
  }

  appendChild(child: FakeElement) {
    this.children.push(child);
    this.innerHtmlValue += child.innerHTML || child.textContent || "";
    return child;
  }

  insertBefore(child: FakeElement, before: FakeElement | null) {
    if (!before) {
      return this.appendChild(child);
    }
    const index = this.children.indexOf(before);
    if (index === -1) {
      return this.appendChild(child);
    }
    this.children.splice(index, 0, child);
    this.innerHtmlValue = this.children.map((item) => item.innerHTML || item.textContent || "").join("");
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
    "delivery-overview-version", "delivery-overview-mode", "delivery-overview-capability-count", "delivery-overview-shape", "delivery-overview-entry",
    "delivery-overview-status", "delivery-overview-demo-summary", "delivery-overview-supported-scope",
    "delivery-overview-supported-list", "delivery-overview-excluded-scope", "delivery-overview-recommended-runs",
    "task-workbench-toggle", "task-workbench-hint", "task-workbench-body",
    "draft-form", "task-prompt-input", "draft-message", "draft-result",
    "plan-form", "plan-task-file-input", "plan-task-payload-input", "plan-message", "plan-result",
    "approve-row", "approve-run-button", "run-task-message", "run-task-result",
    "backoffice-reports-message", "backoffice-alibaba-latest-meta", "backoffice-platform-latest-meta", "backoffice-readonly-delivery-latest-meta",
    "backoffice-alibaba-latest-summary", "backoffice-platform-latest-summary", "backoffice-readonly-delivery-latest-summary",
    "backoffice-alibaba-latest-content", "backoffice-platform-latest-content", "backoffice-readonly-delivery-latest-content",
    "backoffice-p1-message", "backoffice-p1-summary",
    "backoffice-history-message", "backoffice-history",
    "backoffice-changes-message", "backoffice-changes",
    "backoffice-brain-message", "backoffice-brain", "backoffice-capability-overview", "backoffice-capability-summary",
    "backoffice-capability-supported-list", "backoffice-capability-guarded-list",
    "backoffice-write-message", "backoffice-write-capability", "backoffice-write-capability-result", "backoffice-write-contract", "backoffice-write-topology", "backoffice-write-topology-result", "backoffice-write-detail-probe", "backoffice-write-detail-probe-result", "backoffice-write-dry-run",
    "backoffice-write-conclusion-state", "backoffice-write-conclusion-result",
    "backoffice-write-dry-run-manifest", "backoffice-write-confirm-code", "backoffice-write-confirm-text",
    "backoffice-write-execute", "backoffice-write-dry-run-result", "backoffice-write-execution-result",
    "backoffice-actions-message", "backoffice-action-result",
    "backoffice-state-guide", "backoffice-action-audit", "backoffice-action-inventory",
    "backoffice-action-p1-upgrade", "backoffice-action-platform",
    "workspace-recommended-runs", "run-highlight", "llm-usage-message", "run-llm-usage",
    "runs-message", "runs-list", "run-form", "run-id-input", "run-message", "run-evidence",
    "steps-message", "steps-list", "step-detail-message", "step-detail", "step-evidence-message", "step-evidence",
    "final-report-message", "final-report",
    "run-runId", "run-status", "run-taskFile", "run-startedAt", "run-finishedAt", "run-provider", "run-model", "run-summary",
  ];

  const elements = new Map(ids.map((id) => [id, new FakeElement(id)]));
  elements.get("approve-row")!.className = "button-row hidden";
  elements.get("task-workbench-body")!.className = "hidden";
  elements.get("task-workbench-toggle")!.textContent = "展开任务工作台";
  elements.get("task-workbench-hint")!.textContent = "当前以交付验收优先。只有需要临时起草任务、预览计划或手动启动 run 时，再展开任务工作台。";
  elements.get("delivery-overview-version")!.textContent = "Readonly Invocation Delivery Baseline V1";
  elements.get("delivery-overview-mode")!.textContent = "readonly only";
  elements.get("delivery-overview-capability-count")!.textContent = "3";
  elements.get("delivery-overview-status")!.textContent = "No delivery status loaded yet.";
  elements.get("delivery-overview-demo-summary")!.textContent = "No delivery demo summary loaded yet.";
  elements.get("draft-message")!.textContent = "Draft Task converts a natural-language prompt into a validated taskPayloadDraft. It does not preview or run automatically.";
  elements.get("draft-result")!.textContent = "No task draft loaded yet.";
  elements.get("plan-message")!.textContent = "Provide exactly one of taskFile or taskPayload JSON, then preview the real planner result.";
  elements.get("plan-result")!.textContent = "No plan preview loaded yet.";
  elements.get("run-task-message")!.textContent = "Preview must succeed before a run can start.";
  elements.get("run-task-result")!.textContent = "No run start result loaded yet.";
  elements.get("backoffice-reports-message")!.textContent = "Loading latest backoffice reports...";
  elements.get("backoffice-alibaba-latest-summary")!.textContent = "No Alibaba summary loaded yet.";
  elements.get("backoffice-platform-latest-summary")!.textContent = "No platform summary loaded yet.";
  elements.get("backoffice-readonly-delivery-latest-summary")!.textContent = "No readonly delivery summary loaded yet.";
  elements.get("backoffice-alibaba-latest-content")!.textContent = "No Alibaba backoffice report loaded yet.";
  elements.get("backoffice-platform-latest-content")!.textContent = "No backoffice platform report loaded yet.";
  elements.get("backoffice-readonly-delivery-latest-content")!.textContent = "No readonly invocation delivery baseline report loaded yet.";
  elements.get("backoffice-p1-message")!.textContent = "Loading P1 upgrade status...";
  elements.get("backoffice-p1-summary")!.textContent = "No P1 upgrade status loaded yet.";
  elements.get("backoffice-history-message")!.textContent = "Loading recent backoffice runs...";
  elements.get("backoffice-history")!.textContent = "No recent backoffice runs loaded yet.";
  elements.get("backoffice-changes-message")!.textContent = "Loading changes since previous...";
  elements.get("backoffice-changes")!.textContent = "No change summary loaded yet.";
  elements.get("backoffice-brain-message")!.textContent = "Loading operations brain...";
  elements.get("backoffice-brain")!.textContent = "No operations brain loaded yet.";
  elements.get("backoffice-capability-overview")!.textContent = "No capability overview loaded yet.";
  elements.get("backoffice-capability-summary")!.textContent = "No capability grouped summary loaded yet.";
  elements.get("backoffice-write-message")!.textContent = "Loading low-risk write sample...";
  elements.get("backoffice-write-capability-result")!.textContent = "No platform capability object loaded yet.";
  elements.get("backoffice-write-contract")!.textContent = "No write contract loaded yet.";
  elements.get("backoffice-write-topology-result")!.textContent = "No write topology loaded yet.";
  elements.get("backoffice-write-detail-probe-result")!.textContent = "No write detail probe loaded yet.";
  elements.get("backoffice-write-conclusion-result")!.textContent = "No write conclusion state loaded yet.";
  elements.get("backoffice-write-dry-run-result")!.textContent = "No write dry-run loaded yet.";
  elements.get("backoffice-write-execution-result")!.textContent = "No write execution loaded yet.";
  elements.get("backoffice-actions-message")!.textContent = "Backoffice actions can be triggered from here.";
  elements.get("backoffice-action-result")!.textContent = "No backoffice action executed yet.";
  elements.get("backoffice-state-guide")!.textContent = "No backoffice state guide loaded yet.";
  elements.get("runs-message")!.textContent = "Loading recent runs...";
  elements.get("run-message")!.textContent = "Enter an existing runId to load the real run summary.";
  elements.get("run-highlight")!.innerHTML = '<div class="empty-state">尚未加载运行摘要亮点。</div>';
  elements.get("llm-usage-message")!.textContent = "加载一个 run 后即可查看 token 采集结果。";
  elements.get("run-llm-usage")!.innerHTML = '<div class="empty-state">尚未加载 token usage。</div>';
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

describe("panel backoffice ui", () => {
  it("shows delivery overview first and keeps the task workbench collapsible without breaking the existing task controls", async () => {
    const document = createFakeDocument();

    const fetchMock = async (url: string) => {
      if (url === "/api/panel/health") {
        return createJsonResponse(200, { ok: true, status: "alive" });
      }

      if (url === "/api/panel/provider") {
        return createJsonResponse(200, { provider: "mock", model: "mock-model" });
      }

      if (url === "/api/panel/runs") {
        return createJsonResponse(200, {
          runs: [
            {
              runId: "brain-capability-invocation-demo-1774359846253",
              status: "completed",
              summary: "Completed dashboard readonly invocation.",
            },
            {
              runId: "brain-capability-invocation-trade-demo-1774359854399",
              status: "completed",
              summary: "Completed trade readonly invocation.",
            },
            {
              runId: "brain-capability-invocation-inquiry-demo-1774359864274",
              status: "completed",
              summary: "Completed inquiry readonly invocation.",
            },
          ],
        });
      }

      if (url === "/api/panel/backoffice/summary") {
        return createJsonResponse(200, {
          latestReports: [
            {
              key: "readonly_invocation_delivery_latest",
              title: "Readonly Invocation Delivery Baseline V1",
              updatedAt: "2026-03-24T12:00:00.000Z",
              path: "D:\\3.21agent\\reports\\brain-readonly-invocation-delivery-v1-latest.md",
              content: [
                "# Readonly Invocation Delivery Baseline V1",
                "- versionName: Readonly Invocation Delivery Baseline V1",
                "## Delivery Scope Freeze",
                "- Current readonly invocation delivery baseline is ready for responsible-person demo review.",
                "## Out Of Scope",
                "- product_management 写执行",
                "### alibaba.data_insights.dashboard_readonly_monitor",
                "- latestRunId: brain-capability-invocation-demo-1774359846253",
                "- verifierDecision: finalize",
                "- resultSummary: currentState=verified_readonly | executionEligibility=readonly_only | businessMeaning=只读监控已完成，当前状态稳定",
                "### alibaba.trade_management.list_state_monitor",
                "- latestRunId: brain-capability-invocation-trade-demo-1774359854399",
                "- verifierDecision: finalize",
                "- resultSummary: currentState=list_state_verified | executionEligibility=readonly_only | surfaceState=empty | reachabilityState=reachable_but_empty | recordCount=0 | businessMeaning=页面可达但当前无数据，不是技术失败",
                "### alibaba.inquiry_communication.list_state_monitor",
                "- latestRunId: brain-capability-invocation-inquiry-demo-1774359864274",
                "- verifierDecision: finalize",
                "- resultSummary: currentState=list_state_verified | executionEligibility=readonly_only | surfaceState=empty | reachabilityState=reachable_but_empty | recordCount=0 | businessMeaning=页面可达但当前无数据，不是技术失败",
              ].join("\\n"),
            },
          ],
          p1UpgradeStatus: null,
          recentRuns: [],
          changesSincePrevious: null,
          operationsBrain: null,
          capabilityOverview: {
            generatedAt: "2026-03-24T12:00:00.000Z",
            capabilityCount: 4,
            capabilityTypes: ["guarded_write_sample", "readonly_monitor", "list_state_monitor"],
            platformAssemblyPath: ["adapter contract input", "platform normalization", "capability decision chain", "capability summary", "panel / report / manifest / recent runs"],
            reusedMechanisms: ["baseline", "monitoring", "guardrail"],
            onboardingEvidence: ["3 readonly invocation capabilities are already supported."],
            platformPublic: ["Capability schema"],
            alibabaAdapter: ["Alibaba routes"],
            manifestPath: "manifest",
            reportJsonPath: "report.json",
            reportMarkdownPath: "report.md",
            capabilities: [
              {
                capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
                capabilityType: "readonly_monitor",
                currentState: "verified_readonly",
                monitoringState: "monitoring_active",
                executionEligibility: "readonly_only",
                evidenceSummary: ["dashboard readonly monitoring is stable"],
                stateEvidence: {},
                guardrails: { readonlyOnly: true, dryRunAllowed: false, executionReadyEvaluationAllowed: false, realExecutionForbidden: true },
                nextEvaluationPath: { pathId: "seller_data_dashboard_reobserve", recommendedSurface: "dashboard" },
                adapterContract: { adapterSource: "alibaba_backoffice.data_insights", blockerCandidate: "", surfaceSignals: [], reachabilitySignals: [], recordSignals: [] },
              },
              {
                capabilityId: "alibaba.trade_management.list_state_monitor",
                capabilityType: "list_state_monitor",
                currentState: "list_state_verified",
                monitoringState: "monitoring_active",
                executionEligibility: "readonly_only",
                stateEvidence: { surfaceState: "empty", reachabilityState: "reachable_but_empty", recordCount: 0 },
                evidenceSummary: ["页面可达但当前无数据，不是技术失败"],
                guardrails: { readonlyOnly: true, dryRunAllowed: false, executionReadyEvaluationAllowed: false, realExecutionForbidden: true },
                nextEvaluationPath: { pathId: "seller_trade_list_reobserve", recommendedSurface: "list" },
                adapterContract: { adapterSource: "alibaba_backoffice.trade_management", blockerCandidate: "", surfaceSignals: ["surfaceState=empty"], reachabilitySignals: ["reachable_but_empty"], recordSignals: ["recordCount=0"] },
              },
              {
                capabilityId: "alibaba.inquiry_communication.list_state_monitor",
                capabilityType: "list_state_monitor",
                currentState: "list_state_verified",
                monitoringState: "monitoring_active",
                executionEligibility: "readonly_only",
                stateEvidence: { surfaceState: "empty", reachabilityState: "reachable_but_empty", recordCount: 0 },
                evidenceSummary: ["页面可达但当前无数据，不是技术失败"],
                guardrails: { readonlyOnly: true, dryRunAllowed: false, executionReadyEvaluationAllowed: false, realExecutionForbidden: true },
                nextEvaluationPath: { pathId: "seller_message_list_reobserve", recommendedSurface: "list" },
                adapterContract: { adapterSource: "alibaba_backoffice.inquiry_communication", blockerCandidate: "", surfaceSignals: ["surfaceState=empty"], reachabilitySignals: ["reachable_but_empty"], recordSignals: ["recordCount=0"] },
              },
              {
                capabilityId: "alibaba.product_management.single_product_status_toggle",
                capabilityType: "guarded_write_sample",
                currentState: "blocked_concluded",
                monitoringState: "conclusion_waiting",
                executionEligibility: "blocked_by_conclusion_state",
                blockerType: "scan_complete_no_low_risk_toggle_surface",
                evidenceSummary: ["当前没有可信低风险状态切换表面"],
                stateEvidence: {},
                guardrails: { readonlyOnly: false, dryRunAllowed: true, executionReadyEvaluationAllowed: false, realExecutionForbidden: true },
                nextEvaluationPath: { pathId: "detail_page_reprobe", recommendedSurface: "detail_page" },
                adapterContract: { adapterSource: "alibaba_backoffice.product_management", blockerCandidate: "scan_complete_no_low_risk_toggle_surface", surfaceSignals: [], reachabilitySignals: [], recordSignals: [] },
              },
            ],
          },
          writeSample: null,
          stateGuide: null,
        });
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
      setImmediate,
    });

    await flushMicrotasks();
    await flushMicrotasks();

    expect(document.elements.get("delivery-overview-version")!.textContent).toContain("Readonly Invocation Delivery Baseline V1");
    expect(document.elements.get("delivery-overview-mode")!.textContent).toContain("readonly only");
    expect(document.elements.get("delivery-overview-capability-count")!.textContent).toBe("3");
    expect(document.elements.get("delivery-overview-status")!.textContent).toContain("readonly invocation");
    expect(document.elements.get("delivery-overview-demo-summary")!.textContent).toContain("3 条真实 readonly invocation");
    expect(document.elements.get("delivery-overview-supported-list")!.children).toHaveLength(3);
    expect(document.elements.get("delivery-overview-excluded-scope")!.textContent).toContain("product_management 写执行");
    expect(document.elements.get("workspace-recommended-runs")!.children).toHaveLength(3);
    expect(document.elements.get("workspace-recommended-runs")!.innerHTML).toContain("brain-capability-invocation-trade-demo-1774359854399");
    expect(document.elements.get("workspace-recommended-runs")!.innerHTML).toContain("查看这次结果");
    expect(document.elements.get("workspace-recommended-runs")!.innerHTML).toContain("判定: finalize");
    expect(document.elements.get("workspace-recommended-runs")!.innerHTML).toContain("这次结果");

    expect(document.elements.get("task-workbench-body")!.classList.contains("hidden")).toBe(true);
    await document.elements.get("task-workbench-toggle")!.dispatch("click");
    expect(document.elements.get("task-workbench-body")!.classList.contains("hidden")).toBe(false);
    await document.elements.get("task-workbench-toggle")!.dispatch("click");
    expect(document.elements.get("task-workbench-body")!.classList.contains("hidden")).toBe(true);
    expect(document.elements.get("draft-form")).not.toBeNull();
    expect(document.elements.get("plan-form")).not.toBeNull();
    expect(document.elements.get("run-form")).not.toBeNull();

    expect(document.elements.get("backoffice-capability-supported-list")!.children).toHaveLength(3);
    expect(document.elements.get("backoffice-capability-guarded-list")!.children).toHaveLength(1);
  });

  it("shows trade-management empty semantics directly in the run detail panel without requiring raw JSON inspection", async () => {
    const document = createFakeDocument();
    const runId = "brain-capability-invocation-trade-demo-1774346828178";

    const fetchMock = async (url: string, init?: { method?: string; body?: string }) => {
      const method = init?.method || "GET";

      if (url === "/api/panel/health") {
        return createJsonResponse(200, { ok: true, status: "alive" });
      }

      if (url === "/api/panel/provider") {
        return createJsonResponse(200, { provider: "mock", model: "mock-model" });
      }

      if (url === "/api/panel/backoffice/summary") {
        return createJsonResponse(200, {
          latestReports: [],
          p1UpgradeStatus: null,
          recentRuns: [],
          changesSincePrevious: null,
          operationsBrain: null,
          capabilityOverview: null,
          writeSample: null,
          stateGuide: null,
        });
      }

      if (url === "/api/panel/runs") {
        return createJsonResponse(200, { runs: [] });
      }

      if (url === `/api/panel/runs/${runId}`) {
        return createJsonResponse(200, {
          runId,
          status: "completed",
          taskFile: null,
          startedAt: "2026-03-24T10:07:08.220Z",
          finishedAt: "2026-03-24T10:07:08.542Z",
          provider: "mock",
          model: "mock-model",
          resultSummary: "Completed 1 capability invocation step.",
          evidencePaths: {
            reportJson: "D:\\3.21agent\\reports\\brain-capability-invocation-trade-demo-1774346828178.json",
            reportMarkdown: "D:\\3.21agent\\reports\\brain-capability-invocation-trade-demo-1774346828178.md",
            trace: null,
            artifacts: [],
          },
          llmUsage: {
            available: true,
            promptTokens: 128,
            completionTokens: 42,
            totalTokens: 170,
            modelCalls: 1,
            models: ["gpt-5.4"],
            note: "已从真实 trace 聚合 LLM token usage。",
          },
        });
      }

      if (url === `/api/panel/runs/${runId}/steps`) {
        return createJsonResponse(200, {
          runId,
          steps: [
            {
              runId,
              stepIndex: 4,
              title: "alibaba.trade_management.list_state_monitor / monitor_list_state",
              status: "completed",
              kind: "execute_skill",
              tool: "invoke_capability",
              summary:
                "capability=alibaba.trade_management.list_state_monitor; operation=monitor_list_state; status=success; decision=finalize",
            },
          ],
        });
      }

      if (url === `/api/panel/runs/${runId}/steps/4`) {
        return createJsonResponse(200, {
          runId,
          step: {
            runId,
            stepIndex: 4,
            title: "alibaba.trade_management.list_state_monitor / monitor_list_state",
            status: "completed",
            kind: "execute_skill",
            tool: "invoke_capability",
            summary:
              "capability=alibaba.trade_management.list_state_monitor; operation=monitor_list_state; status=success; decision=finalize",
            inputSummary:
              "selectionReason=The task explicitly asks for Alibaba trade-management list-state readonly monitoring.; target=seller_trade_list",
            outputSummary:
              "currentState=list_state_verified; monitoringState=monitoring_active; comparisonOutcome=no_key_change; executionEligibility=readonly_only; surfaceState=empty; reachabilityState=reachable_but_empty; recordCount=0; businessMeaning=页面可达但当前无数据，不是技术失败",
            verifierSummary:
              "finalize: Capability alibaba.trade_management.list_state_monitor confirmed that the trade-management list is reachable but currently empty. This is a successful readonly business-state observation, not a technical failure.",
          },
        });
      }

      if (url === `/api/panel/runs/${runId}/steps/4/evidence`) {
        return createJsonResponse(200, {
          runId,
          evidence: {
            runId,
            stepIndex: 4,
            evidencePaths: {
              reportJson: "D:\\3.21agent\\reports\\brain-capability-invocation-trade-demo-1774346828178.json",
              reportMarkdown: "D:\\3.21agent\\reports\\brain-capability-invocation-trade-demo-1774346828178.md",
              trace: null,
            },
            artifacts: [],
            notes: [
              "capabilityId=alibaba.trade_management.list_state_monitor",
              "surfaceState=empty",
              "reachabilityState=reachable_but_empty",
              "businessMeaning=页面可达但当前无数据，不是技术失败",
            ],
            verifierSummary:
              "finalize: Capability alibaba.trade_management.list_state_monitor confirmed that the trade-management list is reachable but currently empty. This is a successful readonly business-state observation, not a technical failure.",
          },
        });
      }

      if (url === `/api/panel/runs/${runId}/final-report`) {
        return createJsonResponse(200, {
          runId,
          status: "completed",
          finalSummary: "Completed 1 capability invocation step.",
          reportMarkdown: `## Capability Invocation
capabilityId: alibaba.trade_management.list_state_monitor
status: success
resultSummary: currentState=list_state_verified | monitoringState=monitoring_active | comparisonOutcome=no_key_change | executionEligibility=readonly_only | surfaceState=empty | reachabilityState=reachable_but_empty | recordCount=0 | businessMeaning=页面可达但当前无数据，不是技术失败
verifierDecision: finalize
verificationReason: Capability alibaba.trade_management.list_state_monitor confirmed that the trade-management list is reachable but currently empty. This is a successful readonly business-state observation, not a technical failure.`,
        });
      }

      throw new Error(`Unhandled fetch call: ${method} ${url}`);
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
      setImmediate,
    });

    await flushMicrotasks();
    await flushMicrotasks();

    document.elements.get("run-id-input")!.value = runId;
    await document.elements.get("run-form")!.dispatch("submit");
    await flushMicrotasks();
    await flushMicrotasks();

    expect(document.elements.get("final-report")!.textContent).toContain("surfaceState=empty");
    expect(document.elements.get("final-report")!.textContent).toContain("reachabilityState=reachable_but_empty");
    expect(document.elements.get("final-report")!.textContent).toContain("businessMeaning=页面可达但当前无数据，不是技术失败");

    expect(document.elements.get("steps-list")!.children).toHaveLength(1);
    await document.elements.get("steps-list")!.children[0]!.dispatch("click");
    await flushMicrotasks();
    await flushMicrotasks();

    expect(document.elements.get("step-detail")!.innerHTML).toContain("surfaceState=empty");
    expect(document.elements.get("step-detail")!.innerHTML).toContain("reachabilityState=reachable_but_empty");
    expect(document.elements.get("step-detail")!.innerHTML).toContain("businessMeaning=页面可达但当前无数据，不是技术失败");
    expect(document.elements.get("step-detail")!.innerHTML).toContain("finalize");
    expect(document.elements.get("step-evidence")!.textContent).toContain("businessMeaning=页面可达但当前无数据，不是技术失败");
    expect(document.elements.get("run-highlight")!.innerHTML).toContain("capabilityId=alibaba.trade_management.list_state_monitor");
    expect(document.elements.get("run-highlight")!.innerHTML).toContain("operation=monitor_list_state");
    expect(document.elements.get("run-highlight")!.innerHTML).toContain("surfaceState=empty");
    expect(document.elements.get("run-highlight")!.innerHTML).toContain("reachabilityState=reachable_but_empty");
    expect(document.elements.get("run-highlight")!.innerHTML).toContain("recordCount=0");
    expect(document.elements.get("run-highlight")!.innerHTML).toContain("businessMeaning=页面可达但当前无数据，不是技术失败");
    expect(document.elements.get("run-highlight")!.innerHTML).toContain("verifierDecision=finalize");
    expect(document.elements.get("run-llm-usage")!.innerHTML).toContain("totalTokens=170");
    expect(document.elements.get("run-llm-usage")!.innerHTML).toContain("promptTokens=128");
    expect(document.elements.get("run-llm-usage")!.innerHTML).toContain("completionTokens=42");
    expect(document.elements.get("run-llm-usage")!.innerHTML).toContain("models=gpt-5.4");
    expect(document.elements.get("llm-usage-message")!.textContent).toContain("已加载当前 run 的 token usage 摘要");
  });

  it("shows inquiry-communication empty semantics directly in the run detail panel without requiring raw JSON inspection", async () => {
    const document = createFakeDocument();
    const runId = "brain-capability-invocation-inquiry-demo-1774349000000";

    const fetchMock = async (url: string) => {
      if (url === "/api/panel/health") {
        return createJsonResponse(200, { ok: true, status: "alive" });
      }

      if (url === "/api/panel/provider") {
        return createJsonResponse(200, { provider: "mock", model: "mock-model" });
      }

      if (url === "/api/panel/backoffice/summary") {
        return createJsonResponse(200, {
          latestReports: [],
          p1UpgradeStatus: null,
          recentRuns: [],
          changesSincePrevious: null,
          operationsBrain: null,
          capabilityOverview: null,
          writeSample: null,
          stateGuide: null,
        });
      }

      if (url === "/api/panel/runs") {
        return createJsonResponse(200, { runs: [] });
      }

      if (url === `/api/panel/runs/${runId}`) {
        return createJsonResponse(200, {
          runId,
          status: "completed",
          taskFile: null,
          startedAt: "2026-03-24T11:10:00.000Z",
          finishedAt: "2026-03-24T11:10:01.000Z",
          provider: "mock",
          model: "mock-model",
          resultSummary: "Completed 1 capability invocation step.",
          evidencePaths: {
            reportJson: `D:\\3.21agent\\reports\\${runId}.json`,
            reportMarkdown: `D:\\3.21agent\\reports\\${runId}.md`,
            trace: null,
            artifacts: [],
          },
          llmUsage: {
            available: false,
            promptTokens: null,
            completionTokens: null,
            totalTokens: null,
            modelCalls: 1,
            models: ["gpt-5.4"],
            note: "当前 run 有模型调用记录，但 trace 里还没有 token usage 采集。",
          },
        });
      }

      if (url === `/api/panel/runs/${runId}/steps`) {
        return createJsonResponse(200, {
          runId,
          steps: [
            {
              runId,
              stepIndex: 4,
              title: "alibaba.inquiry_communication.list_state_monitor / monitor_list_state",
              status: "completed",
              kind: "execute_skill",
              tool: "invoke_capability",
              summary:
                "capability=alibaba.inquiry_communication.list_state_monitor; operation=monitor_list_state; status=success; decision=finalize",
            },
          ],
        });
      }

      if (url === `/api/panel/runs/${runId}/steps/4`) {
        return createJsonResponse(200, {
          runId,
          step: {
            runId,
            stepIndex: 4,
            title: "alibaba.inquiry_communication.list_state_monitor / monitor_list_state",
            status: "completed",
            kind: "execute_skill",
            tool: "invoke_capability",
            summary:
              "capability=alibaba.inquiry_communication.list_state_monitor; operation=monitor_list_state; status=success; decision=finalize",
            inputSummary:
              "selectionReason=The task explicitly asks for Alibaba inquiry-communication list-state readonly monitoring.; target=seller_message_list",
            outputSummary:
              "currentState=list_state_verified; monitoringState=monitoring_active; comparisonOutcome=no_key_change; executionEligibility=readonly_only; surfaceState=empty; reachabilityState=reachable_but_empty; recordCount=0; businessMeaning=页面可达但当前无数据，不是技术失败",
            verifierSummary:
              "finalize: Capability alibaba.inquiry_communication.list_state_monitor confirmed that the Alibaba Inquiry Communication list is reachable but currently empty. This is a successful readonly business-state observation, not a technical failure.",
          },
        });
      }

      if (url === `/api/panel/runs/${runId}/steps/4/evidence`) {
        return createJsonResponse(200, {
          runId,
          evidence: {
            runId,
            stepIndex: 4,
            evidencePaths: {
              reportJson: `D:\\3.21agent\\reports\\${runId}.json`,
              reportMarkdown: `D:\\3.21agent\\reports\\${runId}.md`,
              trace: null,
            },
            artifacts: [],
            notes: [
              "capabilityId=alibaba.inquiry_communication.list_state_monitor",
              "surfaceState=empty",
              "reachabilityState=reachable_but_empty",
              "businessMeaning=页面可达但当前无数据，不是技术失败",
            ],
            verifierSummary:
              "finalize: Capability alibaba.inquiry_communication.list_state_monitor confirmed that the Alibaba Inquiry Communication list is reachable but currently empty. This is a successful readonly business-state observation, not a technical failure.",
          },
        });
      }

      if (url === `/api/panel/runs/${runId}/final-report`) {
        return createJsonResponse(200, {
          runId,
          status: "completed",
          finalSummary: "Completed 1 capability invocation step.",
          reportMarkdown: `## Capability Invocation
capabilityId: alibaba.inquiry_communication.list_state_monitor
status: success
resultSummary: currentState=list_state_verified | monitoringState=monitoring_active | comparisonOutcome=no_key_change | executionEligibility=readonly_only | surfaceState=empty | reachabilityState=reachable_but_empty | recordCount=0 | businessMeaning=页面可达但当前无数据，不是技术失败
verifierDecision: finalize
verificationReason: Capability alibaba.inquiry_communication.list_state_monitor confirmed that the Alibaba Inquiry Communication list is reachable but currently empty. This is a successful readonly business-state observation, not a technical failure.`,
        });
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
      setImmediate,
    });

    await flushMicrotasks();
    await flushMicrotasks();

    document.elements.get("run-id-input")!.value = runId;
    await document.elements.get("run-form")!.dispatch("submit");
    await flushMicrotasks();
    await flushMicrotasks();

    expect(document.elements.get("final-report")!.textContent).toContain("alibaba.inquiry_communication.list_state_monitor");
    expect(document.elements.get("final-report")!.textContent).toContain("surfaceState=empty");
    expect(document.elements.get("final-report")!.textContent).toContain("reachabilityState=reachable_but_empty");
    expect(document.elements.get("final-report")!.textContent).toContain("businessMeaning=页面可达但当前无数据，不是技术失败");

    expect(document.elements.get("steps-list")!.children).toHaveLength(1);
    await document.elements.get("steps-list")!.children[0]!.dispatch("click");
    await flushMicrotasks();
    await flushMicrotasks();

    expect(document.elements.get("step-detail")!.innerHTML).toContain("alibaba.inquiry_communication.list_state_monitor");
    expect(document.elements.get("step-detail")!.innerHTML).toContain("surfaceState=empty");
    expect(document.elements.get("step-detail")!.innerHTML).toContain("reachabilityState=reachable_but_empty");
    expect(document.elements.get("step-detail")!.innerHTML).toContain("businessMeaning=页面可达但当前无数据，不是技术失败");
    expect(document.elements.get("step-detail")!.innerHTML).toContain("finalize");
    expect(document.elements.get("step-evidence")!.textContent).toContain("businessMeaning=页面可达但当前无数据，不是技术失败");
    expect(document.elements.get("run-highlight")!.innerHTML).toContain("capabilityId=alibaba.inquiry_communication.list_state_monitor");
    expect(document.elements.get("run-highlight")!.innerHTML).toContain("operation=monitor_list_state");
    expect(document.elements.get("run-highlight")!.innerHTML).toContain("businessMeaning=页面可达但当前无数据，不是技术失败");
    expect(document.elements.get("run-highlight")!.innerHTML).toContain("verifierDecision=finalize");
    expect(document.elements.get("run-llm-usage")!.innerHTML).toContain("trace 里还没有 token usage 采集");
    expect(document.elements.get("llm-usage-message")!.textContent).toContain("当前 run 暂未采集 token usage");
  });

  it("renders operations brain together with latest reports, run history, and change summary, then refreshes after a backoffice action", async () => {
    const document = createFakeDocument();

    const baseOperationsBrain = {
      generatedAt: "2026-03-23T20:10:00.000Z",
      globalAssessment: {
        verifiedModuleCount: 5,
        emptyModuleCount: 2,
        pendingUpgradeModuleCount: 2,
        blockedModuleCount: 0,
        overallMaturity: "已形成首批真实后台样板，并进入可持续运营决策阶段。",
        projectLevel: "当前项目已从巡检/验收层进入运营决策层 V1。",
        evidencePaths: ["D:\\3.21agent\\reports\\alibaba-backoffice-multipage-readonly-1774255798272.json"],
      },
      modulePriorityRanking: [
        {
          moduleKey: "backend_product_list",
          moduleName: "商品管理",
          currentStatus: "已真实验证且有数据",
          priorityLevel: "P0",
          rankingReason: "商品管理已完成真实列表页验证。",
          recommendedNextAction: "继续作为列表页标准样板。",
          evidencePaths: ["D:\\3.21agent\\reports\\alibaba-backoffice-multipage-readonly-1774255798272.json"],
        },
      ],
      nextBestActions: [
        {
          title: "保持 Alibaba 多页面只读审计作为日常基线",
          actionType: "继续巡检",
          priority: "高",
          dependency: "seller profile 保持有效",
          riskLevel: "低",
          expectedBenefit: "持续刷新全局经营状态",
          commandOrPanelEntry: "控制面板 Actions -> alibaba:real:audit",
          evidencePaths: ["D:\\3.21agent\\reports\\alibaba-backoffice-multipage-readonly-1774255798272.json"],
        },
      ],
      upgradeReadiness: [
        {
          moduleKey: "trade_management",
          moduleName: "交易管理",
          stage: "仅可巡检",
          reason: "页面可达但业务数据为空，不是技术失败。",
          evidencePaths: ["D:\\3.21agent\\reports\\alibaba-p1-upgrade-run-1774263242280.json"],
        },
      ],
      futureAutomationCandidates: [
        {
          taskName: "订单跟进动作样板",
          moduleName: "交易管理",
          whyCandidate: "一旦出现真实订单，价值很高。",
          missingPrerequisites: "当前缺真实订单数据。",
          riskPoints: "涉及真实订单处理。",
          evidencePaths: ["D:\\3.21agent\\reports\\alibaba-p1-upgrade-run-1774263242280.json"],
        },
      ],
    };

    const platformReport = {
      key: "platform_latest",
      title: "Backoffice Platform Capabilities V1",
      path: "D:\\3.21agent\\reports\\backoffice-platform-capabilities-v1-latest.md",
      updatedAt: "2026-03-23T20:08:00.000Z",
      content: "# Platform latest\n\nCurrent platform capability result.",
    } as const;

    const readonlyInvocationDeliveryReport = {
      key: "readonly_invocation_delivery_latest",
      title: "Readonly Invocation Delivery Baseline V1",
      path: "D:\\3.21agent\\reports\\brain-readonly-invocation-delivery-v1-latest.md",
      updatedAt: "2026-03-24T12:00:00.000Z",
      content: "# Readonly Invocation Delivery Baseline V1\n\nSupports 3 readonly invocation capabilities.",
    } as const;

    const messageCenterModule = {
      moduleKey: "message_center",
      moduleName: "商机沟通",
      outcomeKind: "empty",
      recordCount: 0,
      summary: "页面可达，但当前无真实商机数据。",
      verificationStatus: "verified_reachable_but_empty",
      dataState: "empty",
      finalUrl: "https://message.alibaba.com/message/default.htm",
      pageTitle: "商机沟通",
    } as const;

    let backofficeSummary: any = {
      generatedAt: "2026-03-23T20:10:00.000Z",
      latestReports: [
        {
          key: "alibaba_latest",
          title: "Alibaba Backoffice Latest Report",
          path: "D:\\3.21agent\\reports\\alibaba-backoffice-report-v1-latest.md",
          updatedAt: "2026-03-23T20:09:00.000Z",
          content: "# Alibaba latest\n\nCurrent empty-state result.",
        },
        platformReport,
        readonlyInvocationDeliveryReport,
      ],
      p1UpgradeStatus: {
        generatedAt: "2026-03-23T20:07:00.000Z",
        summary: "交易管理:empty | 商机沟通:empty",
        manifestPath: "D:\\3.21agent\\reports\\alibaba-p1-upgrade-run-1774263242280.json",
        bossReportUpdated: true,
        platformReportUpdated: true,
        modules: [
          {
            moduleKey: "trade_management",
            moduleName: "交易管理",
            outcomeKind: "empty",
            recordCount: 0,
            summary: "页面可达，但当前无真实订单数据。",
            verificationStatus: "verified_reachable_but_empty",
            dataState: "empty",
            finalUrl: "https://biz.alibaba.com/ta/list/scene/mainList.htm",
            pageTitle: "所有订单",
          },
          messageCenterModule,
        ],
      },
      recentRuns: [
        {
          generatedAt: "2026-03-23T20:07:00.000Z",
          action: "alibaba:p1:upgrade",
          status: "completed",
          summary: "交易管理:empty | 商机沟通:empty",
          manifestPath: "D:\\3.21agent\\reports\\alibaba-p1-upgrade-run-1774263242280.json",
          artifactPaths: ["D:\\3.21agent\\reports\\alibaba-p1-upgrade-run-1774263242280.json"],
          bossReportUpdated: true,
          platformReportUpdated: true,
        },
      ],
      changesSincePrevious: {
        generatedAt: "2026-03-23T20:07:00.000Z",
        basedOnAction: "alibaba:p1:upgrade",
        currentManifestPath: "D:\\3.21agent\\reports\\alibaba-p1-upgrade-run-1774263242280.json",
        previousManifestPath: "D:\\3.21agent\\reports\\alibaba-p1-upgrade-run-1774262549947.json",
        overallChange: "no_change",
        summary: "本次运行成功，与上次相比无状态变化。",
        tradeManagement: {
          moduleKey: "trade_management",
          moduleName: "交易管理",
          previousOutcome: "empty",
          currentOutcome: "empty",
          previousRecordCount: 0,
          currentRecordCount: 0,
          changeType: "no_change",
        },
        messageCenter: {
          moduleKey: "message_center",
          moduleName: "商机沟通",
          previousOutcome: "empty",
          currentOutcome: "empty",
          previousRecordCount: 0,
          currentRecordCount: 0,
          changeType: "no_change",
        },
        bossReportUpdated: true,
        platformReportUpdated: true,
      },
      capabilityOverview: {
        generatedAt: "2026-03-23T20:10:40.000Z",
        status: "completed",
        manifestPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-manifest-1774268776600.json",
        reportJsonPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776600.json",
        reportMarkdownPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776600.md",
        summary: "Validated 4 capability instances under the shared platform framework.",
        capabilityCount: 4,
        capabilityTypes: ["guarded_write_sample", "readonly_monitor", "list_state_monitor"],
        platformAssemblyPath: [
          "adapter contract input",
          "platform normalization",
          "capability decision chain",
          "capability summary",
          "panel / report / manifest / recent runs",
        ],
        reusedMechanisms: ["Capability object schema", "Lifecycle stage tracking", "Baseline and drift comparison"],
        platformPublic: ["Capability lifecycle stage model", "Baseline and drift classification"],
        alibabaAdapter: ["Alibaba routes", "Alibaba itemId linkage"],
        capabilities: [
          {
            generatedAt: "2026-03-23T20:10:40.000Z",
            status: "completed",
            manifestPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-manifest-1774268776600.json",
            reportJsonPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776600.json",
            reportMarkdownPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776600.md",
            summary: "Validated 4 capability instances under the shared platform framework.",
            capabilityId: "alibaba.product_management.single_product_status_toggle",
            capabilityType: "guarded_write_sample",
            adapterSource: "alibaba_backoffice.product_management",
            moduleName: "Alibaba Product Management",
            pageSurface: "product_list + same_item_detail_page",
            currentState: "blocked_concluded",
            monitoringState: "conclusion_waiting",
            comparisonOutcome: "no_key_change",
            blockerType: "scan_complete_no_low_risk_toggle_surface",
            baselineVersion: "2026-03-23T20:10:30.000Z",
            reopenThresholdMet: false,
            nextEvaluationPath: "Rerun the same-item detail-page deep probe on the stable edit-entry path and compare against the stored baseline.",
            executionEligibility: "blocked_by_conclusion_state",
            surfaceState: "no_low_risk_toggle_surface",
            reachabilityState: "same_item_detail_page_proven",
            verificationStatus: null,
            dataState: null,
            recordCount: null,
            evidenceSummary: ["currentState=blocked_concluded", "comparisonOutcome=no_key_change"],
            adapterContract: {
              adapterSource: "alibaba_backoffice.product_management",
              blockerCandidate: "scan_complete_no_low_risk_toggle_surface",
              nextEvaluationPathCandidate: { pathId: "detail_page_reprobe" },
              surfaceSignals: ["topologyBlocker=detail_page_probe_needed"],
              reachabilitySignals: ["sameItemNavigation=true"],
              recordSignals: [],
            },
            platformPublic: ["Capability lifecycle stage model", "Baseline and drift classification"],
            alibabaAdapter: ["Alibaba routes", "Alibaba itemId linkage"],
            evidencePaths: ["D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776600.json"],
          },
          {
            generatedAt: "2026-03-23T20:10:40.000Z",
            status: "completed",
            manifestPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-manifest-1774268776600.json",
            reportJsonPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776600.json",
            reportMarkdownPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776600.md",
            summary: "Validated 4 capability instances under the shared platform framework.",
            capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
            capabilityType: "readonly_monitor",
            adapterSource: "alibaba_backoffice.data_insights",
            moduleName: "Alibaba Data Insights",
            pageSurface: "dashboard",
            currentState: "verified_readonly",
            monitoringState: "monitoring_active",
            comparisonOutcome: "no_key_change",
            blockerType: "not_applicable_readonly",
            baselineVersion: "2026-03-23T08:49:58.272Z",
            reopenThresholdMet: false,
            nextEvaluationPath: "Rerun the verified seller_data_dashboard readonly observation and compare visible KPI labels against the stored baseline.",
            executionEligibility: "readonly_only",
            surfaceState: "dashboard_verified_with_data",
            reachabilityState: "reachable_with_data",
            verificationStatus: "verified_reachable_with_data",
            dataState: "non-empty",
            recordCount: null,
            evidenceSummary: ["currentState=verified_readonly", "comparisonOutcome=no_key_change"],
            adapterContract: {
              adapterSource: "alibaba_backoffice.data_insights",
              blockerCandidate: "not_applicable_readonly",
              nextEvaluationPathCandidate: { pathId: "seller_data_dashboard_reobserve" },
              surfaceSignals: ["metricLabelCount=3"],
              reachabilitySignals: ["verificationStatus=verified_reachable_with_data"],
              recordSignals: [],
            },
            platformPublic: ["Capability lifecycle stage model", "Baseline and drift classification"],
            alibabaAdapter: ["Alibaba routes", "Alibaba itemId linkage"],
            evidencePaths: ["D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776600.json"],
          },
          {
            generatedAt: "2026-03-23T20:10:40.000Z",
            status: "completed",
            manifestPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-manifest-1774268776600.json",
            reportJsonPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776600.json",
            reportMarkdownPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776600.md",
            summary: "Validated 4 capability instances under the shared platform framework.",
            capabilityId: "alibaba.trade_management.list_state_monitor",
            capabilityType: "list_state_monitor",
            adapterSource: "alibaba_backoffice.trade_management",
            moduleName: "Alibaba Trade Management",
            pageSurface: "list",
            currentState: "list_state_verified",
            monitoringState: "monitoring_active",
            comparisonOutcome: "no_key_change",
            blockerType: "not_applicable_list_monitor",
            baselineVersion: "2026-03-23T20:07:00.000Z",
            reopenThresholdMet: false,
            nextEvaluationPath: "Rerun the verified seller_trade_list readonly check through alibaba:p1:upgrade and compare the current list-state signal against the stored baseline.",
            executionEligibility: "readonly_only",
            surfaceState: "empty",
            reachabilityState: "reachable_but_empty",
            verificationStatus: "verified_reachable_but_empty",
            dataState: "empty",
            recordCount: 0,
            evidenceSummary: ["currentState=list_state_verified", "surfaceState=empty", "reachableButEmpty=true"],
            adapterContract: {
              adapterSource: "alibaba_backoffice.trade_management",
              blockerCandidate: "not_applicable_list_monitor",
              nextEvaluationPathCandidate: { pathId: "seller_trade_list_reobserve" },
              surfaceSignals: ["surfaceState=empty"],
              reachabilitySignals: ["reachabilityState=reachable_but_empty"],
              recordSignals: ["recordCount=0"],
            },
            platformPublic: ["Capability lifecycle stage model", "Baseline and drift classification"],
            alibabaAdapter: ["Alibaba routes", "Alibaba itemId linkage"],
            evidencePaths: ["D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776600.json"],
          },
          {
            generatedAt: "2026-03-23T20:10:40.000Z",
            status: "completed",
            manifestPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-manifest-1774268776600.json",
            reportJsonPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776600.json",
            reportMarkdownPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776600.md",
            summary: "Validated 4 capability instances under the shared platform framework.",
            capabilityId: "alibaba.inquiry_communication.list_state_monitor",
            capabilityType: "list_state_monitor",
            adapterSource: "alibaba_backoffice.inquiry_communication",
            moduleName: "Alibaba Inquiry Communication",
            pageSurface: "list",
            currentState: "list_state_verified",
            monitoringState: "monitoring_active",
            comparisonOutcome: "no_key_change",
            blockerType: "not_applicable_list_monitor",
            baselineVersion: "2026-03-23T20:07:00.000Z",
            reopenThresholdMet: false,
            nextEvaluationPath: "Rerun the verified seller_message_list readonly check through alibaba:p1:upgrade and compare the current list-state signal against the stored baseline.",
            executionEligibility: "readonly_only",
            surfaceState: "empty",
            reachabilityState: "reachable_but_empty",
            verificationStatus: "verified_reachable_but_empty",
            dataState: "empty",
            recordCount: 0,
            evidenceSummary: ["currentState=list_state_verified", "surfaceState=empty", "reachableButEmpty=true"],
            adapterContract: {
              adapterSource: "alibaba_backoffice.inquiry_communication",
              blockerCandidate: "not_applicable_list_monitor",
              nextEvaluationPathCandidate: { pathId: "seller_message_list_reobserve" },
              surfaceSignals: ["surfaceState=empty"],
              reachabilitySignals: ["reachabilityState=reachable_but_empty"],
              recordSignals: ["recordCount=0"],
            },
            platformPublic: ["Capability lifecycle stage model", "Baseline and drift classification"],
            alibabaAdapter: ["Alibaba routes", "Alibaba itemId linkage"],
            evidencePaths: ["D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776600.json"],
          },
        ],
        evidencePaths: ["D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776600.json"],
      },
      writeSample: {
        latestCapability: {
          generatedAt: "2026-03-23T20:10:40.000Z",
          status: "completed",
          manifestPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-manifest-1774268776600.json",
          reportJsonPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776600.json",
          reportMarkdownPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776600.md",
          summary: "No key change was detected. Continue keeping the conclusion state.",
          capabilityId: "alibaba.product_management.single_product_status_toggle",
          capabilityType: "guarded_write_sample",
          adapterSource: "alibaba_backoffice.product_management",
          moduleName: "Alibaba Product Management",
          pageSurface: "product_list + same_item_detail_page",
          currentState: "blocked_concluded",
          monitoringState: "conclusion_waiting",
          comparisonOutcome: "no_key_change",
          blockerType: "scan_complete_no_low_risk_toggle_surface",
          baselineVersion: "2026-03-23T20:10:30.000Z",
          reopenThresholdMet: false,
          nextEvaluationPath: "Rerun the same-item detail-page deep probe on the stable edit-entry path and compare against the stored baseline.",
          executionEligibility: "blocked_by_conclusion_state",
          evidenceSummary: ["currentState=blocked_concluded", "comparisonOutcome=no_key_change"],
          adapterContract: {
            adapterSource: "alibaba_backoffice.product_management",
            blockerCandidate: "scan_complete_no_low_risk_toggle_surface",
            nextEvaluationPathCandidate: { pathId: "detail_page_reprobe" },
            surfaceSignals: ["topologyBlocker=detail_page_probe_needed"],
            reachabilitySignals: ["sameItemNavigation=true"],
            recordSignals: [],
          },
          platformPublic: ["Capability lifecycle stage model", "Baseline and drift classification"],
          alibabaAdapter: ["Alibaba routes", "Alibaba itemId linkage"],
          evidencePaths: ["D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776600.json"],
        },
        contract: {
          actionName: "single_product_status_toggle",
          moduleName: "商品管理",
          riskLevel: "low",
          preconditions: ["seller profile ready", "single visible row found"],
          forbiddenConditions: ["batch action", "delete", "price change"],
          expectedPageSignals: ["action label toggled"],
          requiredReadonlyEvidence: ["dry-run snapshot", "target row summary"],
          postActionReadonlyVerification: ["readback row status"],
          rollbackOrManualFallback: "manual rollback",
          readonlyNotice: "Single item only. No batch/high-risk writes.",
        },
        latestConclusionState: {
          generatedAt: "2026-03-23T20:10:30.000Z",
          status: "completed",
          manifestPath: "D:\\3.21agent\\reports\\alibaba-write-sample-conclusion-state-manifest-1774268776500.json",
          reportJsonPath: "D:\\3.21agent\\reports\\alibaba-write-sample-conclusion-state-1774268776500.json",
          reportMarkdownPath: "D:\\3.21agent\\reports\\alibaba-write-sample-conclusion-state-1774268776500.md",
          summary: "No relevant drift was detected against the previous conclusion-state baseline.",
          monitoringState: "conclusion_waiting",
          comparisonOutcome: "no_key_change",
          comparisonSummary: "No key change was detected. Continue keeping the conclusion state.",
          currentState: "concluded_no_low_risk_toggle_surface",
          blockerType: "scan_complete_no_low_risk_toggle_surface",
          baselineGeneratedAt: "2026-03-23T20:10:30.000Z",
          latestDiffLevel: "no_change",
          latestDiffSummary: "No relevant drift was detected against the previous conclusion-state baseline.",
          reopenThresholdMet: false,
          reasons: ["no_relevant_drift"],
          forbiddenActions: ["Do not enter execution-ready.", "Do not execute any real write action."],
          reopenConditions: ["A new status-specific field appears.", "A new status-specific menu item appears."],
          latestSuspiciousChanges: [],
          reevaluationSurface: "detail_page",
          reevaluationLocatorWork: "Rerun the same-item detail-page deep probe on the stable edit-entry path and compare against the stored baseline.",
          evidencePaths: ["D:\\3.21agent\\reports\\alibaba-write-sample-conclusion-state-1774268776500.json"],
        },
        latestTopology: null,
        latestDetailProbe: null,
        latestDryRun: null,
        latestExecution: null,
      },
      operationsBrain: baseOperationsBrain,
      stateGuide: [
        { state: "技术失败", meaning: "页面没有正常到达。" },
        { state: "页面可达但无业务数据", meaning: "页面结构正常，但当前没有真实记录。" },
      ],
    };

    const fetchMock = async (url: string, init?: { method?: string; body?: string }) => {
      const method = init?.method ?? "GET";

      if (url === "/api/panel/health") return createJsonResponse(200, { ok: true, status: "alive" });
      if (url === "/api/panel/provider") return createJsonResponse(200, { provider: "minimax", mode: "real_provider" });
      if (url === "/api/panel/runs") return createJsonResponse(200, { runs: [] });
      if (url === "/api/panel/backoffice/summary") return createJsonResponse(200, backofficeSummary);

      if (url === "/api/panel/backoffice/write-sample/capability" && method === "POST") {
        backofficeSummary = {
          ...backofficeSummary,
          capabilityOverview: {
            ...backofficeSummary.capabilityOverview,
            generatedAt: "2026-03-23T20:10:45.000Z",
            summary: "Capability object refreshed from the current conclusion-state baseline.",
          },
          writeSample: {
            ...backofficeSummary.writeSample,
            latestCapability: {
              ...backofficeSummary.writeSample.latestCapability,
              generatedAt: "2026-03-23T20:10:45.000Z",
              summary: "Capability object refreshed from the current conclusion-state baseline.",
            },
          },
          recentRuns: [
            {
              generatedAt: "2026-03-23T20:10:45.000Z",
              action: "backoffice:operation-capability:v1",
              status: "completed",
              summary: "Capability object refreshed from the current conclusion-state baseline.",
              manifestPath: "D:\\3.21agent\\reports\\backoffice-operation-capability-v1-manifest-1774268776650.json",
              artifactPaths: ["D:\\3.21agent\\reports\\backoffice-operation-capability-v1-1774268776650.json"],
              bossReportUpdated: false,
              platformReportUpdated: false,
            },
            ...backofficeSummary.recentRuns,
          ],
        };
        return createJsonResponse(200, {
          ok: true,
          kind: "operation_capability",
          manifestPath: backofficeSummary.writeSample.latestCapability.manifestPath,
          status: backofficeSummary.writeSample.latestCapability.currentState,
          summary: backofficeSummary,
        });
      }

      if (url === "/api/panel/backoffice/write-sample/topology" && method === "POST") {
        backofficeSummary = {
          ...backofficeSummary,
          writeSample: {
            ...backofficeSummary.writeSample,
            contract: {
              ...backofficeSummary.writeSample.contract,
              preconditions: ["detail page required", "stable edit entry"],
              expectedPageSignals: ["detail page status toggle"],
            },
            latestTopology: {
              generatedAt: "2026-03-23T20:11:30.000Z",
              status: "blocked",
              manifestPath: "D:\\3.21agent\\reports\\alibaba-write-sample-topology-manifest-1774268777000.json",
              reportJsonPath: "D:\\3.21agent\\reports\\alibaba-write-sample-topology-1774268777000.json",
              reportMarkdownPath: "D:\\3.21agent\\reports\\alibaba-write-sample-topology-1774268777000.md",
              summary: "List page does not expose a trustworthy single-item toggle; detail page is the next credible surface.",
              blockerType: "detail_page_probe_needed",
              singleItemActionExists: false,
              discoveredSurface: "none",
              conclusion: "List page does not expose a trustworthy single-item toggle; detail page is the next credible surface.",
              nextSuccessSurface: "detail_page",
              nextSuccessLocatorWork: "Follow edit entry and map detail-page toggle.",
              evidencePaths: ["D:\\3.21agent\\reports\\alibaba-write-sample-topology-1774268777000.json"],
            },
          },
          recentRuns: [
            {
              generatedAt: "2026-03-23T20:11:30.000Z",
              action: "alibaba:write:sample:topology",
              status: "completed",
              summary: "List page does not expose a trustworthy single-item toggle; detail page is the next credible surface.",
              manifestPath: "D:\\3.21agent\\reports\\alibaba-write-sample-topology-manifest-1774268777000.json",
              artifactPaths: ["D:\\3.21agent\\reports\\alibaba-write-sample-topology-1774268777000.json"],
              bossReportUpdated: false,
              platformReportUpdated: false,
            },
            ...backofficeSummary.recentRuns,
          ],
        };
        return createJsonResponse(200, {
          ok: true,
          kind: "topology",
          manifestPath: backofficeSummary.writeSample.latestTopology.manifestPath,
          summary: backofficeSummary,
        });
      }

      if (url === "/api/panel/backoffice/write-sample/detail-probe" && method === "POST") {
        backofficeSummary = {
          ...backofficeSummary,
          writeSample: {
            ...backofficeSummary.writeSample,
            contract: {
              ...backofficeSummary.writeSample.contract,
              preconditions: ["stable edit entry", "same-item detail navigation", "detail-page status control visible"],
              expectedPageSignals: ["same product detail page reached", "detail-page status control visible"],
            },
            latestDetailProbe: {
              generatedAt: "2026-03-23T20:11:45.000Z",
              status: "completed",
              manifestPath: "D:\\3.21agent\\reports\\alibaba-write-sample-detail-probe-manifest-1774268785000.json",
              reportJsonPath: "D:\\3.21agent\\reports\\alibaba-write-sample-detail-probe-1774268785000.json",
              reportMarkdownPath: "D:\\3.21agent\\reports\\alibaba-write-sample-detail-probe-1774268785000.md",
              summary: "A credible single-product status toggle is visible on the detail/edit surface.",
              blockerType: "detail_probe_incomplete",
              sameItemNavigation: true,
              detailActionExists: true,
              detailActionKind: "explicit_toggle_action",
              navigationMode: "same_tab",
              locatorStrategy: "rowSelector=[role='row'] ; rowTitle~=sample product ; rowKey=offer-1 ; controlText=edit",
              deepScanConclusion: "Detail/edit deep scan found status-like signals, but they still need to be separated from generic save-only controls.",
              hiddenStateSignals: ["publish toggle"],
              suspectedStatusSignals: ["publish toggle"],
              saveOnlyActions: ["save"],
              collapsedSectionCandidateCount: 0,
              tabCandidateCount: 0,
              hiddenMenuCandidateCount: 0,
              nextSuccessSurface: "detail_page",
              nextSuccessLocatorWork: "Convert the proven detail-page action surface into a dry-run readiness check for the same sampled product.",
              evidencePaths: ["D:\\3.21agent\\reports\\alibaba-write-sample-detail-probe-1774268785000.json"],
            },
          },
          recentRuns: [
            {
              generatedAt: "2026-03-23T20:11:45.000Z",
              action: "alibaba:write:sample:detail-probe",
              status: "completed",
              summary: "A credible single-product status toggle is visible on the detail/edit surface.",
              manifestPath: "D:\\3.21agent\\reports\\alibaba-write-sample-detail-probe-manifest-1774268785000.json",
              artifactPaths: ["D:\\3.21agent\\reports\\alibaba-write-sample-detail-probe-1774268785000.json"],
              bossReportUpdated: false,
              platformReportUpdated: false,
            },
            ...backofficeSummary.recentRuns,
          ],
        };
        return createJsonResponse(200, {
          ok: true,
          kind: "detail_probe",
          manifestPath: backofficeSummary.writeSample.latestDetailProbe.manifestPath,
          summary: backofficeSummary,
        });
      }

      if (url === "/api/panel/backoffice/write-sample/conclusion-state" && method === "POST") {
        backofficeSummary = {
          ...backofficeSummary,
          writeSample: {
            ...backofficeSummary.writeSample,
            latestConclusionState: {
              generatedAt: "2026-03-23T20:11:50.000Z",
              status: "completed",
              manifestPath: "D:\\3.21agent\\reports\\alibaba-write-sample-conclusion-state-manifest-1774268788000.json",
              reportJsonPath: "D:\\3.21agent\\reports\\alibaba-write-sample-conclusion-state-1774268788000.json",
              reportMarkdownPath: "D:\\3.21agent\\reports\\alibaba-write-sample-conclusion-state-1774268788000.md",
              summary: "No relevant drift was detected against the previous conclusion-state baseline.",
              monitoringState: "conclusion_waiting",
              comparisonOutcome: "no_key_change",
              comparisonSummary: "No key change was detected. Continue keeping the conclusion state.",
              currentState: "concluded_no_low_risk_toggle_surface",
              blockerType: "scan_complete_no_low_risk_toggle_surface",
              baselineGeneratedAt: "2026-03-23T20:11:50.000Z",
              latestDiffLevel: "no_change",
              latestDiffSummary: "No relevant drift was detected against the previous conclusion-state baseline.",
              reopenThresholdMet: false,
              reasons: ["no_relevant_drift"],
              forbiddenActions: ["Do not enter execution-ready.", "Do not execute any real write action."],
              reopenConditions: ["A new status-specific field appears.", "A new status-specific menu item appears."],
              latestSuspiciousChanges: [],
              reevaluationSurface: "detail_page",
              reevaluationLocatorWork: "Rerun the same-item detail-page deep probe on the stable edit-entry path and compare against the stored baseline.",
              evidencePaths: ["D:\\3.21agent\\reports\\alibaba-write-sample-conclusion-state-1774268788000.json"],
            },
          },
          recentRuns: [
            {
              generatedAt: "2026-03-23T20:11:50.000Z",
              action: "alibaba:write:sample:conclusion-state",
              status: "completed",
              summary: "No relevant drift was detected against the previous conclusion-state baseline.",
              manifestPath: "D:\\3.21agent\\reports\\alibaba-write-sample-conclusion-state-manifest-1774268788000.json",
              artifactPaths: ["D:\\3.21agent\\reports\\alibaba-write-sample-conclusion-state-1774268788000.json"],
              bossReportUpdated: false,
              platformReportUpdated: false,
            },
            ...backofficeSummary.recentRuns,
          ],
        };
        return createJsonResponse(200, {
          ok: true,
          kind: "conclusion_state",
          manifestPath: backofficeSummary.writeSample.latestConclusionState.manifestPath,
          status: backofficeSummary.writeSample.latestConclusionState.latestDiffLevel,
          summary: backofficeSummary,
        });
      }

      if (url === "/api/panel/backoffice/write-sample/dry-run" && method === "POST") {
        backofficeSummary = {
          ...backofficeSummary,
          writeSample: {
            ...backofficeSummary.writeSample,
            latestDryRun: {
              generatedAt: "2026-03-23T20:12:00.000Z",
              status: "dry_run_ready",
              manifestPath: "D:\\3.21agent\\reports\\alibaba-write-sample-dry-run-manifest-1774268888000.json",
              reportJsonPath: "D:\\3.21agent\\reports\\alibaba-write-sample-dry-run-1774268888000.json",
              reportMarkdownPath: "D:\\3.21agent\\reports\\alibaba-write-sample-dry-run-1774268888000.md",
              summary: "Precheck passed. Waiting for human confirmation.",
              precheckSatisfied: true,
              recordCount: 10,
              targetObject: "sample product / 下架",
              confirmationCode: "CONFIRM-UI",
              evidencePaths: ["D:\\3.21agent\\reports\\alibaba-write-sample-dry-run-1774268888000.json"],
            },
            latestExecution: null,
          },
        };
        return createJsonResponse(200, {
          ok: true,
          kind: "dry_run",
          manifestPath: backofficeSummary.writeSample.latestDryRun.manifestPath,
          confirmationCode: backofficeSummary.writeSample.latestDryRun.confirmationCode,
          summary: backofficeSummary,
        });
      }

      if (url === "/api/panel/backoffice/write-sample/execute" && method === "POST") {
        const payload = init?.body ? JSON.parse(init.body) as { confirmed?: boolean; confirmationCode?: string; dryRunManifestPath?: string } : {};
        if (!payload.confirmed || payload.confirmationCode !== "CONFIRM-UI") {
          return createJsonResponse(500, {
            ok: false,
            error: "backoffice_write_sample_execution_failed",
            message: "Confirmation code missing or invalid.",
          });
        }

        backofficeSummary = {
          ...backofficeSummary,
          writeSample: {
            ...backofficeSummary.writeSample,
            latestExecution: {
              generatedAt: "2026-03-23T20:13:00.000Z",
              status: "execution_succeeded",
              manifestPath: "D:\\3.21agent\\reports\\alibaba-write-sample-execution-manifest-1774268889000.json",
              reportJsonPath: "D:\\3.21agent\\reports\\alibaba-write-sample-execution-1774268889000.json",
              reportMarkdownPath: "D:\\3.21agent\\reports\\alibaba-write-sample-execution-1774268889000.md",
              summary: "Single low-risk action executed and verified by readonly readback.",
              dryRunManifestPath: payload.dryRunManifestPath ?? "",
              confirmationAccepted: true,
              targetObject: "sample product / 下架",
              requiresManualIntervention: false,
              evidencePaths: ["D:\\3.21agent\\reports\\alibaba-write-sample-execution-1774268889000.json"],
            },
          },
        };

        return createJsonResponse(200, {
          ok: true,
          kind: "execution",
          manifestPath: backofficeSummary.writeSample.latestExecution.manifestPath,
          status: "execution_succeeded",
          summary: backofficeSummary,
        });
      }

      if (url === "/api/panel/backoffice/actions/alibaba:p1:upgrade" && method === "POST") {
        backofficeSummary = {
          ...backofficeSummary,
          generatedAt: "2026-03-23T20:20:00.000Z",
          latestReports: [
            {
              key: "alibaba_latest",
              title: "Alibaba Backoffice Latest Report",
              path: "D:\\3.21agent\\reports\\alibaba-backoffice-report-v1-latest.md",
              updatedAt: "2026-03-23T20:20:00.000Z",
              content: "# Alibaba latest\n\nTrade moved to few_records.",
            },
            platformReport,
            readonlyInvocationDeliveryReport,
          ],
          p1UpgradeStatus: {
            ...backofficeSummary.p1UpgradeStatus,
            generatedAt: "2026-03-23T20:20:00.000Z",
            summary: "交易管理:few_records | 商机沟通:empty",
            modules: [
              {
                moduleKey: "trade_management",
                moduleName: "交易管理",
                outcomeKind: "few_records",
                recordCount: 3,
                summary: "已出现少量真实订单，可做初步观察。",
                verificationStatus: "verified_reachable_with_data",
                dataState: "non-empty",
                finalUrl: "https://biz.alibaba.com/ta/list/scene/mainList.htm",
                pageTitle: "所有订单",
              },
              messageCenterModule,
            ],
          },
          recentRuns: [
            {
              generatedAt: "2026-03-23T20:20:00.000Z",
              action: "alibaba:p1:upgrade",
              status: "completed",
              summary: "交易管理:few_records | 商机沟通:empty",
              manifestPath: "D:\\3.21agent\\reports\\alibaba-p1-upgrade-run-1774269999999.json",
              artifactPaths: ["D:\\3.21agent\\reports\\alibaba-p1-upgrade-run-1774269999999.json"],
              bossReportUpdated: true,
              platformReportUpdated: true,
            },
            ...backofficeSummary.recentRuns,
          ],
          changesSincePrevious: {
            generatedAt: "2026-03-23T20:20:00.000Z",
            basedOnAction: "alibaba:p1:upgrade",
            currentManifestPath: "D:\\3.21agent\\reports\\alibaba-p1-upgrade-run-1774269999999.json",
            previousManifestPath: "D:\\3.21agent\\reports\\alibaba-p1-upgrade-run-1774263242280.json",
            overallChange: "upgraded",
            summary: "本次运行成功，至少一个 P1 模块状态较上次升级。",
            tradeManagement: {
              moduleKey: "trade_management",
              moduleName: "交易管理",
              previousOutcome: "empty",
              currentOutcome: "few_records",
              previousRecordCount: 0,
              currentRecordCount: 3,
              changeType: "upgraded",
            },
            messageCenter: {
              moduleKey: "message_center",
              moduleName: "商机沟通",
              previousOutcome: "empty",
              currentOutcome: "empty",
              previousRecordCount: 0,
              currentRecordCount: 0,
              changeType: "no_change",
            },
            bossReportUpdated: true,
            platformReportUpdated: true,
          },
          operationsBrain: {
            ...baseOperationsBrain,
            generatedAt: "2026-03-23T20:20:00.000Z",
            globalAssessment: {
              ...baseOperationsBrain.globalAssessment,
              emptyModuleCount: 1,
            },
            modulePriorityRanking: [
              {
                moduleKey: "backend_product_list",
                moduleName: "商品管理",
                currentStatus: "已真实验证且有数据",
                priorityLevel: "P0",
                rankingReason: "商品管理已完成真实列表页验证。",
                recommendedNextAction: "继续作为列表页标准样板。",
                evidencePaths: ["D:\\3.21agent\\reports\\alibaba-backoffice-multipage-readonly-1774255798272.json"],
              },
              {
                moduleKey: "trade_management",
                moduleName: "交易管理",
                currentStatus: "已出现少量真实记录",
                priorityLevel: "P1",
                rankingReason: "订单已开始出现，适合初步业务观察。",
                recommendedNextAction: "继续观察并等待进入完整审计门槛。",
                evidencePaths: ["D:\\3.21agent\\reports\\alibaba-p1-upgrade-run-1774269999999.json"],
              },
            ],
            nextBestActions: [
              {
                title: "持续监控交易管理与商机沟通的数据出现",
                actionType: "等待数据",
                priority: "高",
                dependency: "交易管理或商机沟通出现真实记录",
                riskLevel: "低",
                expectedBenefit: "一旦有真实数据即可升级路径",
                commandOrPanelEntry: "控制面板 Actions -> alibaba:p1:upgrade",
                evidencePaths: ["D:\\3.21agent\\reports\\alibaba-p1-upgrade-run-1774269999999.json"],
              },
            ],
            upgradeReadiness: [
              {
                moduleKey: "trade_management",
                moduleName: "交易管理",
                stage: "可持续验收",
                reason: "已出现少量真实订单，可做初步观察。",
                evidencePaths: ["D:\\3.21agent\\reports\\alibaba-p1-upgrade-run-1774269999999.json"],
              },
            ],
            futureAutomationCandidates: [
              {
                taskName: "订单跟进动作样板",
                moduleName: "交易管理",
                whyCandidate: "少量真实订单已经出现。",
                missingPrerequisites: "仍需审批和差异预览。",
                riskPoints: "涉及真实订单处理。",
                evidencePaths: ["D:\\3.21agent\\reports\\alibaba-p1-upgrade-run-1774269999999.json"],
              },
            ],
          },
        };

        return createJsonResponse(200, {
          action: "alibaba:p1:upgrade",
          status: "completed",
          exitCode: 0,
          stdout: "ok",
          stderr: "",
          summary: backofficeSummary,
        });
      }

      throw new Error(`Unhandled fetch call: ${method} ${url}`);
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
      setImmediate,
    });

    await flushMicrotasks();
    await flushMicrotasks();

    expect(document.elements.get("backoffice-reports-message")!.textContent).toContain("Loaded latest Alibaba backoffice reports.");
    expect(document.elements.get("backoffice-readonly-delivery-latest-meta")!.textContent).toContain("brain-readonly-invocation-delivery-v1-latest.md");
    expect(document.elements.get("backoffice-readonly-delivery-latest-summary")!.textContent).toContain("Supports 3 readonly invocation capabilities.");
    expect(document.elements.get("backoffice-readonly-delivery-latest-content")!.textContent).toContain("Supports 3 readonly invocation capabilities.");
    expect(document.elements.get("delivery-overview-version")!.textContent).toContain("Readonly Invocation Delivery Baseline V1");
    expect(document.elements.get("delivery-overview-capability-count")!.textContent).toBe("3");
    expect(document.elements.get("delivery-overview-supported-list")!.children.length).toBeGreaterThan(0);
    expect(document.elements.get("delivery-overview-recommended-runs")!.children.length).toBeGreaterThan(0);
    expect(document.elements.get("backoffice-history-message")!.textContent).toContain("Loaded recent backoffice runs.");
    expect(document.elements.get("backoffice-changes-message")!.textContent).toContain("Loaded changes since previous.");
    expect(document.elements.get("backoffice-brain-message")!.textContent).toContain("Loaded operations brain assessment.");
    expect(document.elements.get("backoffice-history")!.textContent).toContain("alibaba:p1:upgrade");
    expect(document.elements.get("backoffice-changes")!.textContent).toContain("本次运行成功，与上次相比无状态变化");
    expect(document.elements.get("backoffice-changes")!.textContent).toContain("变化类型: no_change");
    expect(document.elements.get("backoffice-brain")!.textContent).toContain("后台全局研判");
    expect(document.elements.get("backoffice-brain")!.textContent).toContain("商品管理");
    expect(document.elements.get("backoffice-brain")!.textContent).toContain("保持 Alibaba 多页面只读审计作为日常基线");
    expect(document.elements.get("backoffice-capability-overview")!.textContent).toContain("Capability Overview");
    expect(document.elements.get("backoffice-capability-overview")!.textContent).toContain("alibaba.product_management.single_product_status_toggle");
    expect(document.elements.get("backoffice-capability-overview")!.textContent).toContain("alibaba.data_insights.dashboard_readonly_monitor");
    expect(document.elements.get("backoffice-capability-overview")!.textContent).toContain("alibaba.trade_management.list_state_monitor");
    expect(document.elements.get("backoffice-capability-overview")!.textContent).toContain("alibaba.inquiry_communication.list_state_monitor");
    expect(document.elements.get("backoffice-capability-overview")!.textContent).toContain("readonly_monitor");
    expect(document.elements.get("backoffice-capability-overview")!.textContent).toContain("list_state_monitor");
    expect(document.elements.get("backoffice-capability-overview")!.textContent).toContain("平台组装路径: adapter contract input -> platform normalization -> capability decision chain -> capability summary -> panel / report / manifest / recent runs");
    expect(document.elements.get("backoffice-capability-overview")!.textContent).toContain("adapterSource: alibaba_backoffice.product_management");
    expect(document.elements.get("backoffice-capability-overview")!.textContent).toContain("adapter.blockerCandidate: scan_complete_no_low_risk_toggle_surface");
    expect(document.elements.get("backoffice-capability-overview")!.textContent).toContain("surfaceState: empty");
    expect(document.elements.get("backoffice-capability-overview")!.textContent).toContain("reachabilityState: reachable_but_empty");
    expect(document.elements.get("backoffice-capability-supported-list")!.children.length).toBe(3);
    expect(document.elements.get("backoffice-capability-guarded-list")!.children.length).toBe(1);
    expect(document.elements.get("backoffice-capability-summary")!.textContent).toContain("按 invocation 支持情况分组");

    expect(document.elements.get("backoffice-write-capability-result")!.textContent).toContain("Operation Capability Object");
    expect(document.elements.get("backoffice-write-capability-result")!.textContent).toContain("alibaba.product_management.single_product_status_toggle");
    expect(document.elements.get("backoffice-write-capability-result")!.textContent).toContain("blocked_concluded");
    expect(document.elements.get("backoffice-write-capability-result")!.textContent).toContain("no_key_change");
    expect(document.elements.get("backoffice-write-capability-result")!.textContent).toContain("adapterSource: alibaba_backoffice.product_management");
    expect(document.elements.get("backoffice-write-capability-result")!.textContent).toContain("adapter.blockerCandidate: scan_complete_no_low_risk_toggle_surface");
    expect(document.elements.get("backoffice-write-contract")!.textContent).toContain("Action Candidate Contract");
    expect(document.elements.get("backoffice-write-conclusion-result")!.textContent).toContain("Conclusion State");
    expect(document.elements.get("backoffice-write-conclusion-result")!.textContent).toContain("conclusion_waiting");
    expect(document.elements.get("backoffice-write-conclusion-result")!.textContent).toContain("no_key_change");
    expect(document.elements.get("backoffice-write-conclusion-result")!.textContent).toContain("concluded_no_low_risk_toggle_surface");
    expect(document.elements.get("backoffice-write-conclusion-result")!.textContent).toContain("scan_complete_no_low_risk_toggle_surface");
    expect(document.elements.get("backoffice-write-detail-probe-result")!.textContent).toContain("尚未找到详情/编辑页探测结果");
    expect(document.elements.get("backoffice-write-topology-result")!.textContent).toContain("尚未找到动作拓扑结果");

    await document.elements.get("backoffice-write-capability")!.dispatch("click");
    await flushMicrotasks();
    await flushMicrotasks();

    expect(document.elements.get("backoffice-write-message")!.textContent).toContain("Platform capability object refreshed");
    expect(document.elements.get("backoffice-write-capability-result")!.textContent).toContain("Operation Capability Object");
    expect(document.elements.get("backoffice-write-capability-result")!.textContent).toContain("executionEligibility: blocked_by_conclusion_state");
    expect(document.elements.get("backoffice-capability-overview")!.textContent).toContain("Capability Overview");
    expect(document.elements.get("backoffice-history")!.textContent).toContain("backoffice:operation-capability:v1");

    await document.elements.get("backoffice-write-topology")!.dispatch("click");
    await flushMicrotasks();
    await flushMicrotasks();

    expect(document.elements.get("backoffice-write-message")!.textContent).toContain("Action topology probe completed");
    expect(document.elements.get("backoffice-write-topology-result")!.textContent).toContain("Action Surface Map");
    expect(document.elements.get("backoffice-write-topology-result")!.textContent).toContain("detail_page_probe_needed");
    expect(document.elements.get("backoffice-write-contract")!.textContent).toContain("detail page required");

    await document.elements.get("backoffice-write-detail-probe")!.dispatch("click");
    await flushMicrotasks();
    await flushMicrotasks();

    expect(document.elements.get("backoffice-write-message")!.textContent).toContain("Detail/edit probe completed");
    expect(document.elements.get("backoffice-write-detail-probe-result")!.textContent).toContain("Detail/Edit Probe");
    expect(document.elements.get("backoffice-write-detail-probe-result")!.textContent).toContain("same-item navigation: 是");
    expect(document.elements.get("backoffice-write-detail-probe-result")!.textContent).toContain("explicit_toggle_action");
    expect(document.elements.get("backoffice-write-detail-probe-result")!.textContent).toContain("深探结论:");
    expect(document.elements.get("backoffice-write-detail-probe-result")!.textContent).toContain("隐藏状态信号:");
    expect(document.elements.get("backoffice-write-contract")!.textContent).toContain("same-item detail navigation");

    await document.elements.get("backoffice-write-conclusion-state")!.dispatch("click");
    await flushMicrotasks();
    await flushMicrotasks();

    expect(document.elements.get("backoffice-write-message")!.textContent).toContain("Conclusion-state refreshed");
    expect(document.elements.get("backoffice-write-conclusion-result")!.textContent).toContain("Conclusion State");
    expect(document.elements.get("backoffice-write-conclusion-result")!.textContent).toContain("no_change");
    expect(document.elements.get("backoffice-history")!.textContent).toContain("alibaba:write:sample:conclusion-state");

    await document.elements.get("backoffice-write-dry-run")!.dispatch("click");
    await flushMicrotasks();
    await flushMicrotasks();

    expect(document.elements.get("backoffice-write-message")!.textContent).toContain("Dry-run completed");
    expect(document.elements.get("backoffice-write-dry-run-result")!.textContent).toContain("dry_run_ready");
    expect(document.elements.get("backoffice-write-dry-run-result")!.textContent).toContain("候选目标数量:");
    expect(document.elements.get("backoffice-write-dry-run-result")!.textContent).toContain("阻塞类型:");
    expect(document.elements.get("backoffice-write-dry-run-manifest")!.value).toContain("dry-run-manifest");
    expect(document.elements.get("backoffice-write-confirm-code")!.value).toBe("CONFIRM-UI");

    await document.elements.get("backoffice-write-execute")!.dispatch("click");
    await flushMicrotasks();
    expect(document.elements.get("backoffice-write-message")!.textContent).toContain("请输入 CONFIRM");

    document.elements.get("backoffice-write-confirm-text")!.value = "CONFIRM";
    await document.elements.get("backoffice-write-execute")!.dispatch("click");
    await flushMicrotasks();
    await flushMicrotasks();

    expect(document.elements.get("backoffice-write-execution-result")!.textContent).toContain("execution_succeeded");
    expect(document.elements.get("backoffice-write-execution-result")!.textContent).toContain("执行后复核命中:");

    await document.elements.get("backoffice-action-p1-upgrade")!.dispatch("click");
    await flushMicrotasks();
    await flushMicrotasks();

    expect(document.elements.get("backoffice-actions-message")!.textContent).toContain("Completed alibaba:p1:upgrade");
    expect(document.elements.get("backoffice-alibaba-latest-content")!.textContent).toContain("Trade moved to few_records.");
    expect(document.elements.get("backoffice-p1-summary")!.textContent).toContain("检查结果: few_records");
    expect(document.elements.get("backoffice-history")!.textContent).toContain("交易管理:few_records | 商机沟通:empty");
    expect(document.elements.get("backoffice-changes")!.textContent).toContain("至少一个 P1 模块状态较上次升级");
    expect(document.elements.get("backoffice-changes")!.textContent).toContain("变化类型: upgraded");
    expect(document.elements.get("backoffice-brain")!.textContent).toContain("交易管理");
    expect(document.elements.get("backoffice-brain")!.textContent).toContain("可持续验收");
  });
});
