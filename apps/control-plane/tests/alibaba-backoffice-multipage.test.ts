import { describe, expect, it } from "vitest";

import { loadBrainConfig, type BrainState, type StepPlan } from "@browser-brain/shared";

import {
  buildAlibabaBackofficeMultipageReadonlyTask,
  buildAlibabaRealReadonlyTask,
  buildAlibabaSellerDataReadonlyTask,
  buildAlibabaSellerHomeReadonlyTask,
} from "../src/runs/alibaba_real_readonly";
import { buildDeterministicAlibabaAuditPlan } from "../../../packages/brain/src/planner/planner_service";
import { createInitialBrainState } from "../../../packages/brain/src/graph/state";
import { VerifierService } from "../../../packages/brain/src/verifier/verifier_service";

function createConfig() {
  return loadBrainConfig("D:/3.21agent");
}

function buildStep(skillName: StepPlan["skillName"], stepId: string, input: Record<string, unknown>): StepPlan {
  return {
    stepId,
    title: stepId,
    skillName,
    intent: stepId,
    expectedOutcome: stepId,
    riskLevel: "read_only",
    readOnly: true,
    input,
  };
}

function buildDashboardSummaryState(pageKind: string, metrics: Array<{ label: string; value: string }>, keySignals: string[]): BrainState {
  const taskSpec = buildAlibabaBackofficeMultipageReadonlyTask({ profileId: "alibaba-seller" });
  const state = createInitialBrainState(taskSpec, `audit-${pageKind}-run`);
  const step = buildStep("summarize_findings", `step-summary-${pageKind}`, {
    pageKind,
    pageLabel: pageKind,
  });

  return {
    ...state,
    currentStep: step,
    currentSkill: "summarize_findings",
    lastPerception: {
      url: "https://i.alibaba.com/index.htm",
      title: "Alibaba Seller Center",
      domSummary: ["seller dashboard"],
      visibleTextBlocks: [],
      linkSummaries: [],
      tableSummaries: [],
      formSummaries: [],
      controlSummaries: [],
      stateTags: [],
      navigationContext: [],
    },
    lastActionResult: {
      stepId: step.stepId,
      skillName: "summarize_findings",
      status: "success",
      summary: `${pageKind} summary`,
      data: {
        pageKind,
        pageLabel: pageKind,
        finalSummary: `${pageKind} summary`,
        metrics,
        keySignals,
      },
      artifacts: [],
      startedAt: "2026-03-23T00:00:00.000Z",
      completedAt: "2026-03-23T00:00:01.000Z",
      durationMs: 1000,
    },
  };
}

function buildDashboardSummaryStateUsingTaskLevelPageKind(
  pageKind: string,
  metrics: Array<{ label: string; value: string }>,
  keySignals: string[],
): BrainState {
  const taskSpec = buildAlibabaBackofficeMultipageReadonlyTask({ profileId: "alibaba-seller" });
  taskSpec.input = {
    ...(taskSpec.input ?? {}),
    pageKind,
    pageLabel: pageKind,
  };
  const state = createInitialBrainState(taskSpec, `audit-task-level-${pageKind}-run`);
  const step = buildStep("summarize_findings", `step-summary-${pageKind}`, {});

  return {
    ...state,
    currentStep: step,
    currentSkill: "summarize_findings",
    lastPerception: {
      url: "https://i.alibaba.com/index.htm",
      title: "Alibaba Seller Center",
      domSummary: ["seller dashboard"],
      visibleTextBlocks: [],
      linkSummaries: [],
      tableSummaries: [],
      formSummaries: [],
      controlSummaries: [],
      stateTags: [],
      navigationContext: [],
    },
    lastActionResult: {
      stepId: step.stepId,
      skillName: "summarize_findings",
      status: "success",
      summary: `${pageKind} summary`,
      data: {
        pageKind,
        pageLabel: pageKind,
        finalSummary: `${pageKind} summary`,
        metrics,
        keySignals,
      },
      artifacts: [],
      startedAt: "2026-03-23T00:00:00.000Z",
      completedAt: "2026-03-23T00:00:01.000Z",
      durationMs: 1000,
    },
  };
}

function buildDashboardObserveState(pageKind: string, url: string, visibleTextBlocks: string[]): BrainState {
  const taskSpec = buildAlibabaBackofficeMultipageReadonlyTask({ profileId: "alibaba-seller" });
  const state = createInitialBrainState(taskSpec, `audit-observe-${pageKind}-run`);
  const step = buildStep("observe_page", `step-observe-${pageKind}`, {
    pageKind,
    pageLabel: pageKind,
  });

  return {
    ...state,
    currentStep: step,
    currentSkill: "observe_page",
    currentUrl: url,
    lastPerception: {
      url,
      title: "Alibaba Seller Center",
      domSummary: ["dashboard"],
      visibleTextBlocks,
      linkSummaries: [],
      tableSummaries: [],
      formSummaries: [],
      controlSummaries: [],
      stateTags: [],
      navigationContext: [],
    },
    lastActionResult: {
      stepId: step.stepId,
      skillName: "observe_page",
      status: "success",
      summary: "Collected structured page perception.",
      data: {
        perception: {
          url,
          title: "Alibaba Seller Center",
          domSummary: ["dashboard"],
          visibleTextBlocks,
          linkSummaries: [],
          tableSummaries: [],
          formSummaries: [],
          controlSummaries: [],
          stateTags: [],
          navigationContext: [],
        },
      },
      artifacts: [],
      startedAt: "2026-03-23T00:00:00.000Z",
      completedAt: "2026-03-23T00:00:01.000Z",
      durationMs: 1000,
    },
  };
}

describe("alibaba backoffice multipage readonly orchestration", () => {
  it("builds a deterministic three-page readonly audit plan", () => {
    const task = buildAlibabaBackofficeMultipageReadonlyTask({ profileId: "alibaba-seller" });
    const plan = buildDeterministicAlibabaAuditPlan(task);

    expect(plan.map((step) => [step.skillName, String(step.input.pageKind ?? "")])).toEqual([
      ["open_page", "seller_home_dashboard"],
      ["observe_page", "seller_home_dashboard"],
      ["summarize_findings", "seller_home_dashboard"],
      ["open_page", "backend_product_list"],
      ["observe_page", "backend_product_list"],
      ["summarize_findings", "backend_product_list"],
      ["open_page", "seller_data_dashboard"],
      ["observe_page", "seller_data_dashboard"],
      ["summarize_findings", "seller_data_dashboard"],
    ]);
  });

  it("builds a deterministic single-page readonly plan for seller data dashboard tasks", () => {
    const task = buildAlibabaSellerDataReadonlyTask({ profileId: "alibaba-seller" });
    const plan = buildDeterministicAlibabaAuditPlan(task);

    expect(plan.map((step) => [step.skillName, String(step.input.pageKind ?? "")])).toEqual([
      ["open_page", "seller_data_dashboard"],
      ["observe_page", "seller_data_dashboard"],
      ["summarize_findings", "seller_data_dashboard"],
    ]);
  });

  it("builds a deterministic single-page readonly plan for seller home dashboard tasks", () => {
    const task = buildAlibabaSellerHomeReadonlyTask({ profileId: "alibaba-seller" });
    const plan = buildDeterministicAlibabaAuditPlan(task);

    expect(plan.map((step) => [step.skillName, String(step.input.pageKind ?? "")])).toEqual([
      ["open_page", "seller_home_dashboard"],
      ["observe_page", "seller_home_dashboard"],
      ["summarize_findings", "seller_home_dashboard"],
    ]);
  });

  it("builds a deterministic single-page readonly plan for backend product list tasks", () => {
    const task = buildAlibabaRealReadonlyTask({ profileId: "alibaba-seller" });
    const plan = buildDeterministicAlibabaAuditPlan(task);

    expect(plan.map((step) => [step.skillName, String(step.input.pageKind ?? "")])).toEqual([
      ["open_page", "backend_product_list"],
      ["observe_page", "backend_product_list"],
      ["summarize_findings", "backend_product_list"],
    ]);
  });

  it("does not misclassify non-Alibaba tasks as deterministic Alibaba audits", () => {
    const plan = buildDeterministicAlibabaAuditPlan({
      taskId: "ordinary-readonly-page",
      title: "Read a public page",
      goal: "Open a public page and summarize the visible content.",
      startUrl: "https://www.example.com/",
      allowedDomains: ["www.example.com"],
      expectedOutcome: "A readonly page summary.",
      mode: "read_only",
      input: {
        pageKind: "public_page",
        pageLabel: "Public page",
      },
    });

    expect(plan).toEqual([]);
  });

  it("verifies seller home dashboard summaries using structured signals instead of listing heuristics", async () => {
    const verifier = new VerifierService(createConfig(), {} as never);
    const result = await verifier.verify(
      buildDashboardSummaryState(
        "seller_home_dashboard",
        [
          { label: "近7日全店曝光", value: "3021" },
          { label: "审核不通过产品", value: "15" },
        ],
        ["优化3个推荐商品", "打造10个优爆品", "产品关键词待优化0"],
      ),
    );

    expect(result.passed).toBe(true);
    expect(result.reason).toContain("seller home dashboard");
  });

  it("verifies seller home dashboard observe_page deterministically", async () => {
    const verifier = new VerifierService(createConfig(), {} as never);
    const result = await verifier.verify(
      buildDashboardObserveState("seller_home_dashboard", "https://i.alibaba.com/index.htm", [
        "My Alibaba",
        "店铺管理",
        "商品管理",
        "近7日全店曝光仅3021",
        "审核不通过产品15",
      ]),
    );

    expect(result.passed).toBe(true);
    expect(result.reason).toContain("seller home dashboard");
  });

  it("verifies seller data dashboard summaries using captured KPI metrics", async () => {
    const verifier = new VerifierService(createConfig(), {} as never);
    const result = await verifier.verify(
      buildDashboardSummaryState(
        "seller_data_dashboard",
        [
          { label: "全店曝光次数", value: "405" },
          { label: "全店点击次数", value: "7" },
          { label: "店铺访问人数", value: "6" },
          { label: "商机量", value: "0" },
          { label: "搜索曝光次数", value: "359" },
        ],
        ["及时回复率100.00%", "极速回复率63.64%", "平均回复时长0.36"],
      ),
    );

    expect(result.passed).toBe(true);
    expect(result.reason).toContain("seller data dashboard");
  });

  it("falls back to task-level pageKind for dashboard summaries when the step input omits it", async () => {
    const verifier = new VerifierService(createConfig(), {} as never);
    const result = await verifier.verify(
      buildDashboardSummaryStateUsingTaskLevelPageKind(
        "seller_home_dashboard",
        [
          { label: "近7日全店曝光", value: "3021" },
          { label: "审核不通过产品", value: "15" },
        ],
        ["审核不通过产品15", "打造10个优爆品"],
      ),
    );

    expect(result.passed).toBe(true);
    expect(result.reason).toContain("seller home dashboard");
  });

  it("verifies seller data dashboard observe_page deterministically", async () => {
    const verifier = new VerifierService(createConfig(), {} as never);
    const result = await verifier.verify(
      buildDashboardObserveState("seller_data_dashboard", "https://data.alibaba.com/", [
        "全店曝光次数",
        "全店点击次数",
        "店铺访问人数",
        "商机量",
        "搜索曝光次数",
        "国家及地区TOP10",
      ]),
    );

    expect(result.passed).toBe(true);
    expect(result.reason).toContain("seller data dashboard");
  });
});
