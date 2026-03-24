import { describe, expect, it } from "vitest";

import { type StepPlan, type TaskSpec } from "@browser-brain/shared";
import { applyPlannerGuardrails, buildDeterministicAlibabaAuditPlan } from "../../../packages/brain/src/planner/planner_service";

function buildStep(skillName: StepPlan["skillName"], index: number): StepPlan {
  return {
    stepId: `step-${skillName}-${index + 1}`,
    title: `${skillName} step ${index + 1}`,
    skillName,
    intent: `${skillName} step ${index + 1}`,
    expectedOutcome: `${skillName} step ${index + 1}`,
    riskLevel: "read_only",
    readOnly: true,
    input: {},
  };
}

describe("planner skill guardrails", () => {
  it("rewrites read_table to observe_page for news-style tasks", () => {
    const taskSpec: TaskSpec = {
      taskId: "news-homepage",
      title: "Read three headlines from the homepage",
      goal: "Open the homepage, observe the news page, and summarize three headlines.",
      startUrl: "https://www.163.com/",
      allowedDomains: ["www.163.com"],
      expectedOutcome: "A readonly summary of the homepage headlines.",
      mode: "read_only" as const,
    };

    const guarded = applyPlannerGuardrails(taskSpec, [
      buildStep("open_page", 0),
      buildStep("read_table", 1),
      buildStep("summarize_findings", 2),
    ]);

    expect(guarded.map((step) => step.skillName)).toEqual(["open_page", "observe_page", "summarize_findings"]);
  });

  it("rewrites read_form to observe_page for news-style tasks so replans stay in listing semantics", () => {
    const taskSpec: TaskSpec = {
      taskId: "news-homepage-read-form",
      title: "Read three headlines from the homepage",
      goal: "Open the homepage, observe the news page, and summarize three headlines.",
      startUrl: "https://163.com/",
      allowedDomains: ["163.com"],
      expectedOutcome: "A readonly summary of the homepage headlines.",
      mode: "read_only" as const,
      preferredSkills: ["open_page", "observe_page", "summarize_findings"],
    };

    const guarded = applyPlannerGuardrails(taskSpec, [
      buildStep("open_page", 0),
      buildStep("observe_page", 1),
      buildStep("read_form", 2),
    ]);

    expect(guarded.map((step) => step.skillName)).toEqual(["open_page", "observe_page", "summarize_findings"]);
  });

  it("keeps read_table for explicit table/report tasks", () => {
    const taskSpec: TaskSpec = {
      taskId: "inventory-report",
      title: "Check inventory table",
      goal: "Open the backend inventory report table and verify the stock rows.",
      startUrl: "https://seller.taobao.com/",
      allowedDomains: ["seller.taobao.com"],
      expectedOutcome: "Read the visible inventory report table.",
      mode: "read_only" as const,
    };

    const guarded = applyPlannerGuardrails(taskSpec, [
      buildStep("open_page", 0),
      buildStep("read_table", 1),
      buildStep("verify_status", 2),
    ]);

    expect(guarded.map((step) => step.skillName)).toEqual(["open_page", "observe_page", "read_table", "verify_status"]);
  });

  it("expands an obviously incomplete open_page-only plan using preferredSkills coverage", () => {
    const taskSpec: TaskSpec = {
      taskId: "selenium-form",
      title: "Read the Selenium web form",
      goal: "Open the page, observe it, read the form, verify expected text, and summarize findings.",
      startUrl: "https://www.selenium.dev/selenium/web/web-form.html",
      allowedDomains: ["www.selenium.dev"],
      expectedOutcome: "A final readonly summary based on the visible form.",
      preferredSkills: ["open_page", "observe_page", "read_form", "verify_status", "summarize_findings"],
      searchKeywords: ["Text input", "Submit"],
      input: { expectedText: "Text input" },
      mode: "read_only" as const,
    };

    const guarded = applyPlannerGuardrails(taskSpec, [buildStep("open_page", 0)]);

    expect(guarded.map((step) => step.skillName)).toEqual([
      "open_page",
      "observe_page",
      "read_form",
      "verify_status",
      "summarize_findings",
    ]);
  });

  it("drops generic listing keyword searches for news-style tasks and keeps summarize coverage", () => {
    const taskSpec: TaskSpec = {
      taskId: "news-homepage-generic-keywords",
      title: "Read three homepage headlines",
      goal: "Open the homepage, observe the news cards, and summarize three headlines.",
      startUrl: "https://163.com",
      allowedDomains: ["163.com"],
      expectedOutcome: "A readonly summary of homepage headlines.",
      mode: "read_only",
      preferredSkills: ["open_page", "observe_page", "search_keyword", "summarize_findings"],
      searchKeywords: ["163", "新闻", "首页"],
    };

    const guarded = applyPlannerGuardrails(taskSpec, [buildStep("open_page", 0), buildStep("observe_page", 1)]);

    expect(guarded.map((step) => step.skillName)).toEqual(["open_page", "observe_page", "summarize_findings"]);
  });

  it("expands Alibaba backoffice multipage audit targets into a deterministic per-page readonly plan", () => {
    const taskSpec: TaskSpec = {
      taskId: "alibaba-backoffice-audit",
      title: "Alibaba Seller Backoffice Multi-page Readonly Audit",
      goal: "Read seller home, product list, and data dashboard pages and consolidate a readonly audit report.",
      startUrl: "https://i.alibaba.com/index.htm",
      allowedDomains: ["i.alibaba.com", "data.alibaba.com", "alibaba.com"],
      expectedOutcome: "A readonly consolidated backoffice audit report.",
      mode: "read_only",
      input: {
        pageAuditTargets: [
          { pageKind: "seller_home_dashboard", url: "https://i.alibaba.com/index.htm", pageLabel: "后台首页" },
          { pageKind: "backend_product_list", url: "https://i.alibaba.com/prod/product_manage#/product/all", pageLabel: "商品管理" },
          { pageKind: "seller_data_dashboard", url: "https://data.alibaba.com/", pageLabel: "数据参谋" },
        ],
      },
    };

    const plan = buildDeterministicAlibabaAuditPlan(taskSpec);

    expect(plan.map((step) => `${step.skillName}:${String(step.input.pageKind ?? "")}`)).toEqual([
      "open_page:seller_home_dashboard",
      "observe_page:seller_home_dashboard",
      "summarize_findings:seller_home_dashboard",
      "open_page:backend_product_list",
      "observe_page:backend_product_list",
      "summarize_findings:backend_product_list",
      "open_page:seller_data_dashboard",
      "observe_page:seller_data_dashboard",
      "summarize_findings:seller_data_dashboard",
    ]);
    expect(plan[0]?.input.url).toBe("https://i.alibaba.com/index.htm");
    expect(plan[3]?.input.url).toBe("https://i.alibaba.com/prod/product_manage#/product/all");
    expect(plan[6]?.input.url).toBe("https://data.alibaba.com/");
  });
});
