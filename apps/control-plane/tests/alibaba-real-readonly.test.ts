import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";

import { loadBrainConfig, type BrainState } from "@browser-brain/shared";
import { afterEach, describe, expect, it } from "vitest";

import {
  aggregateAlibabaBackofficeAuditStates,
  DEFAULT_ALIBABA_ATTACH_PROFILE_ID,
  buildAlibabaBackofficeMultipageReadonlyTask,
  buildAlibabaReadonlyTaskForPageTarget,
  buildAlibabaLoginReadinessReport,
  buildAlibabaRealReadonlyTask,
  buildAlibabaSellerDataReadonlyTask,
  buildAlibabaSellerHomeReadonlyTask,
  inspectAlibabaLoginArtifacts,
  isAlibabaProductListUrl,
  writeAlibabaBlockerEvidence,
  writeAlibabaLoginReadinessReport,
} from "../src/runs/alibaba_real_readonly";

const tempPaths: string[] = [];

async function createTempWorkspace(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "alibaba-real-readonly-"));
  tempPaths.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(tempPaths.splice(0).map((target) => fs.rm(target, { recursive: true, force: true })));
});

describe("alibaba real readonly rerun helpers", () => {
  it("builds the real readonly task with the fixed product-list URL and readonly constraints", () => {
    const task = buildAlibabaRealReadonlyTask({
      profileId: "alibaba-seller",
      targetUrl: "https://i.alibaba.com/prod/product_manage#/product/all",
    });

    expect(task.startUrl).toBe("https://i.alibaba.com/prod/product_manage#/product/all");
    expect(task.mode).toBe("read_only");
    expect(task.browserSession?.profileId).toBe("alibaba-seller");
    expect(task.constraints).toContain("Do not edit, publish, submit, or change product status.");
  });

  it("builds the multipage readonly audit task with home, product, and data dashboard targets", () => {
    const task = buildAlibabaBackofficeMultipageReadonlyTask({
      profileId: "alibaba-seller",
      targetUrl: "https://i.alibaba.com/prod/product_manage#/product/all",
    });

    const targets = (task.input?.pageAuditTargets as Array<{ pageKind?: string; pageLabel?: string; url?: string }>) ?? [];
    expect(task.startUrl).toContain("i.alibaba.com/index.htm");
    expect(task.mode).toBe("read_only");
    expect(targets.map((target) => target.pageKind)).toEqual([
      "seller_home_dashboard",
      "backend_product_list",
      "seller_data_dashboard",
    ]);
    expect(targets[1]?.url).toBe("https://i.alibaba.com/prod/product_manage#/product/all");
    expect(targets[2]?.url).toBe("https://data.alibaba.com/");
  });

  it("builds dedicated readonly tasks for seller home and seller data pages", () => {
    const homeTask = buildAlibabaSellerHomeReadonlyTask({ profileId: "alibaba-seller" });
    const dataTask = buildAlibabaSellerDataReadonlyTask({ profileId: "alibaba-seller" });

    expect(homeTask.startUrl).toContain("i.alibaba.com/index.htm");
    expect(homeTask.input?.pageKind).toBe("seller_home_dashboard");
    expect(dataTask.startUrl).toBe("https://data.alibaba.com/");
    expect(dataTask.input?.pageKind).toBe("seller_data_dashboard");
  });

  it("maps multipage targets to dedicated single-page readonly tasks", () => {
    const homeTask = buildAlibabaReadonlyTaskForPageTarget({
      pageKind: "seller_home_dashboard",
      pageLabel: "后台首页",
      url: "https://i.alibaba.com/index.htm",
    });
    const productTask = buildAlibabaReadonlyTaskForPageTarget({
      pageKind: "backend_product_list",
      pageLabel: "商品管理",
      url: "https://i.alibaba.com/prod/product_manage#/product/all",
    });
    const dataTask = buildAlibabaReadonlyTaskForPageTarget({
      pageKind: "seller_data_dashboard",
      pageLabel: "数据参谋",
      url: "https://data.alibaba.com/",
    });

    expect(homeTask.taskId).toBe("alibaba-seller-home-real-readonly");
    expect(productTask.taskId).toBe("alibaba-product-list-real-readonly");
    expect(dataTask.taskId).toBe("alibaba-seller-data-real-readonly");
  });

  it("can build a CDP-attached readonly task for an existing Chrome window", () => {
    const task = buildAlibabaRealReadonlyTask({
      profileId: DEFAULT_ALIBABA_ATTACH_PROFILE_ID,
      targetUrl: "https://i.alibaba.com/prod/product_manage#/product/all",
      cdpEndpointUrl: "http://127.0.0.1:9222",
      attachUrlIncludes: ["i.alibaba.com", "/prod/product_manage"],
    });

    expect(task.browserSession?.cdpEndpointUrl).toBe("http://127.0.0.1:9222");
    expect(task.browserSession?.attachUrlIncludes).toEqual(["i.alibaba.com", "/prod/product_manage"]);
    expect(task.browserSession?.persistProfile).toBe(true);
    expect(task.browserSession?.profileId).toBe(DEFAULT_ALIBABA_ATTACH_PROFILE_ID);
  });

  it("recognizes the real seller product-list routes as product-list pages", () => {
    expect(isAlibabaProductListUrl("https://i.alibaba.com/prod/product_manage#/product/all")).toBe(true);
    expect(isAlibabaProductListUrl("https://hz.my.alibaba.com/product/manage_products.htm")).toBe(true);
    expect(isAlibabaProductListUrl("https://i.alibaba.com/index.htm")).toBe(false);
    expect(isAlibabaProductListUrl("https://login.alibaba.com/newlogin/icbuLogin.htm")).toBe(false);
  });

  it("detects the no-login case when the profile contains no alibaba cookies or origins", async () => {
    const rootDir = await createTempWorkspace();
    const profileDir = path.join(rootDir, "storage", "browser-profiles", "alibaba-seller");
    await fs.mkdir(profileDir, { recursive: true });
    await fs.writeFile(
      path.join(profileDir, "storage-state.json"),
      JSON.stringify({ cookies: [{ name: "_ntes", domain: ".163.com" }], origins: [] }, null, 2),
      "utf8",
    );
    await fs.writeFile(path.join(profileDir, "cookies.json"), JSON.stringify([{ name: "_ntes", domain: ".163.com" }]), "utf8");

    const config = loadBrainConfig(rootDir);
    const artifacts = await inspectAlibabaLoginArtifacts(config, { profileId: "alibaba-seller" });

    expect(artifacts.hasAlibabaAuthCookie).toBe(false);
    expect(artifacts.hasMyAlibabaSession).toBe(false);
    expect(artifacts.profileDir).toBe(profileDir);
    expect(artifacts.profileExists).toBe(true);
    expect(artifacts.storageStateExists).toBe(true);
    expect(artifacts.cookieStateExists).toBe(true);
  });

  it("builds a blocked readiness report when the profile exists but seller login artifacts are incomplete", async () => {
    const rootDir = await createTempWorkspace();
    const profileDir = path.join(rootDir, "storage", "browser-profiles", "alibaba-seller");
    await fs.mkdir(profileDir, { recursive: true });
    await fs.writeFile(
      path.join(profileDir, "storage-state.json"),
      JSON.stringify({ cookies: [{ name: "xman_us_f", domain: ".alibaba.com" }], origins: [] }, null, 2),
      "utf8",
    );
    await fs.writeFile(
      path.join(profileDir, "cookies.json"),
      JSON.stringify([{ name: "xman_us_f", domain: ".alibaba.com" }], null, 2),
      "utf8",
    );

    const config = loadBrainConfig(rootDir);
    const report = await buildAlibabaLoginReadinessReport(config, { profileId: "alibaba-seller" });

    expect(report.readiness).toBe("missing_login_artifacts");
    expect(report.profileExists).toBe(true);
    expect(report.storageStateExists).toBe(true);
    expect(report.cookieStateExists).toBe(true);
    expect(report.hasAlibabaAuthCookie).toBe(true);
    expect(report.hasMyAlibabaSession).toBe(false);
    expect(report.hasSellerWorkbenchSession).toBe(false);
    expect(report.recommendedNextStep).toContain("i.alibaba.com or my.alibaba.com");
  });

  it("treats an i.alibaba.com session as a reusable seller workbench login", async () => {
    const rootDir = await createTempWorkspace();
    const profileDir = path.join(rootDir, "storage", "browser-profiles", "alibaba-seller");
    await fs.mkdir(profileDir, { recursive: true });
    await fs.writeFile(
      path.join(profileDir, "storage-state.json"),
      JSON.stringify(
        {
          cookies: [
            { name: "xman_us_f", domain: ".alibaba.com" },
            { name: "seller_session", domain: "i.alibaba.com" },
          ],
          origins: [{ origin: "https://i.alibaba.com" }],
        },
        null,
        2,
      ),
      "utf8",
    );
    await fs.writeFile(
      path.join(profileDir, "cookies.json"),
      JSON.stringify(
        [
          { name: "xman_us_f", domain: ".alibaba.com" },
          { name: "seller_session", domain: "i.alibaba.com" },
        ],
        null,
        2,
      ),
      "utf8",
    );

    const config = loadBrainConfig(rootDir);
    const artifacts = await inspectAlibabaLoginArtifacts(config, { profileId: "alibaba-seller" });
    const report = await buildAlibabaLoginReadinessReport(config, { profileId: "alibaba-seller" });

    expect(artifacts.hasAlibabaAuthCookie).toBe(true);
    expect(artifacts.hasMyAlibabaSession).toBe(false);
    expect(artifacts.hasSellerWorkbenchSession).toBe(true);
    expect(report.readiness).toBe("ready");
  });

  it("writes structured blocker evidence with the required fields", async () => {
    const reportsDir = await createTempWorkspace();
    const blockerPath = await writeAlibabaBlockerEvidence(reportsDir, {
      targetUrl: "https://hz.my.alibaba.com/product/manage_products.htm",
      finalUrl: "https://login.alibaba.com/newlogin/icbuLogin.htm",
      pageTitle: "Alibaba Login",
      matchedLoginSelectors: ["input[type=password]", "button:has-text(Sign in)"],
      matchedProductListSelectors: [],
      hasAlibabaAuthCookie: false,
      hasMyAlibabaSession: false,
      hasSellerWorkbenchSession: false,
      blockingLayer: "login_required",
      unblockRequirement: "Inject a real seller profile.",
      timestamp: "2026-03-22T14:00:00.000Z",
      profileId: "alibaba-seller",
      profileDir: "D:\\3.21agent\\storage\\browser-profiles\\alibaba-seller",
      storageStatePath: "D:\\3.21agent\\storage\\browser-profiles\\alibaba-seller\\storage-state.json",
      cookieStatePath: "D:\\3.21agent\\storage\\browser-profiles\\alibaba-seller\\cookies.json",
      navigationError: null,
    });

    const written = JSON.parse(await fs.readFile(blockerPath, "utf8"));
    expect(written.targetUrl).toBe("https://hz.my.alibaba.com/product/manage_products.htm");
    expect(written.finalUrl).toContain("login.alibaba.com");
    expect(written.blockingLayer).toBe("login_required");
    expect(written.matchedLoginSelectors).toHaveLength(2);
  });

  it("writes the login readiness report to reports with the expected fields", async () => {
    const reportsDir = await createTempWorkspace();
    const reportPath = await writeAlibabaLoginReadinessReport(reportsDir, {
      targetUrl: "https://hz.my.alibaba.com/product/manage_products.htm",
      timestamp: "2026-03-22T15:00:00.000Z",
      profileId: "alibaba-seller",
      accountId: undefined,
      profileDir: "D:\\3.21agent\\storage\\browser-profiles\\alibaba-seller",
      storageStatePath: "D:\\3.21agent\\storage\\browser-profiles\\alibaba-seller\\storage-state.json",
      cookieStatePath: "D:\\3.21agent\\storage\\browser-profiles\\alibaba-seller\\cookies.json",
      profileExists: true,
      storageStateExists: true,
      cookieStateExists: true,
      hasAlibabaAuthCookie: true,
      hasMyAlibabaSession: false,
      hasSellerWorkbenchSession: false,
      cookieDomains: [".alibaba.com"],
      origins: [],
      readiness: "missing_login_artifacts",
      recommendedNextStep: "Refresh the persistent seller login.",
    });

    const written = JSON.parse(await fs.readFile(reportPath, "utf8"));
    expect(written.targetUrl).toBe("https://hz.my.alibaba.com/product/manage_products.htm");
    expect(written.readiness).toBe("missing_login_artifacts");
    expect(written.recommendedNextStep).toContain("Refresh");
  });

  it("aggregates per-page readonly states into a single multipage audit state", () => {
    const taskSpec = buildAlibabaBackofficeMultipageReadonlyTask({ profileId: "alibaba-seller" });
    const pageStates: BrainState[] = [
      {
        taskId: "home-task",
        runId: "home-run",
        taskSpec: buildAlibabaSellerHomeReadonlyTask({ profileId: "alibaba-seller" }),
        status: "completed",
        currentUrl: "https://i.alibaba.com/index.htm",
        pageSummary: [],
        stepQueue: [],
        currentStep: null,
        currentSkill: null,
        currentStepIndex: 3,
        lastPerception: null,
        lastActionResult: {
          stepId: "step-home-summary",
          skillName: "summarize_findings",
          status: "success",
          summary: "Captured seller home dashboard signals.",
          data: {
            pageKind: "seller_home_dashboard",
            pageLabel: "后台首页",
            finalSummary: "Captured seller home dashboard signals.",
            metrics: [{ label: "近7日全店曝光", value: "3021", trend: "同行均值 14945" }],
            keySignals: ["审核不通过产品15"],
          },
          artifacts: [],
          startedAt: "2026-03-23T00:00:00.000Z",
          completedAt: "2026-03-23T00:00:01.000Z",
          durationMs: 1000,
        },
        verificationResult: null,
        retryCount: 0,
        riskLevel: "read_only",
        needsHumanApproval: false,
        humanDecision: null,
        humanDecisionAt: null,
        humanDecisionNote: null,
        pendingHumanReason: null,
        browserSession: null,
        resumeNode: "finalize",
        artifacts: [],
        stepRecords: [],
        finalReport: null,
        error: null,
      },
      {
        taskId: "product-task",
        runId: "product-run",
        taskSpec: buildAlibabaRealReadonlyTask({ profileId: "alibaba-seller" }),
        status: "completed",
        currentUrl: "https://i.alibaba.com/prod/product_manage#/product/all",
        pageSummary: [],
        stepQueue: [],
        currentStep: null,
        currentSkill: null,
        currentStepIndex: 3,
        lastPerception: null,
        lastActionResult: {
          stepId: "step-product-summary",
          skillName: "summarize_findings",
          status: "success",
          summary: "Detected backend product list page with 10 visible product rows.",
          data: {
            pageKind: "backend_product_list",
            pageLabel: "商品管理",
            finalSummary: "Detected backend product list page with 10 visible product rows.",
            visibleRowCount: 10,
            columnHeaders: ["营销品名", "状态", "价格"],
            items: [
              {
                title: "Product A",
                href: null,
                summary: "status: 审核不通过; price: US $100.00.",
              },
            ],
          },
          artifacts: [],
          startedAt: "2026-03-23T00:00:02.000Z",
          completedAt: "2026-03-23T00:00:03.000Z",
          durationMs: 1000,
        },
        verificationResult: null,
        retryCount: 0,
        riskLevel: "read_only",
        needsHumanApproval: false,
        humanDecision: null,
        humanDecisionAt: null,
        humanDecisionNote: null,
        pendingHumanReason: null,
        browserSession: null,
        resumeNode: "finalize",
        artifacts: [],
        stepRecords: [],
        finalReport: null,
        error: null,
      },
      {
        taskId: "data-task",
        runId: "data-run",
        taskSpec: buildAlibabaSellerDataReadonlyTask({ profileId: "alibaba-seller" }),
        status: "completed",
        currentUrl: "https://data.alibaba.com/",
        pageSummary: [],
        stepQueue: [],
        currentStep: null,
        currentSkill: null,
        currentStepIndex: 3,
        lastPerception: null,
        lastActionResult: {
          stepId: "step-data-summary",
          skillName: "summarize_findings",
          status: "success",
          summary: "Captured seller data dashboard metrics including exposure and clicks.",
          data: {
            pageKind: "seller_data_dashboard",
            pageLabel: "数据参谋",
            finalSummary: "Captured seller data dashboard metrics including exposure and clicks.",
            metrics: [{ label: "全店曝光次数", value: "405", trend: "-52.8%" }],
            keySignals: ["国家及地区TOP10"],
          },
          artifacts: [],
          startedAt: "2026-03-23T00:00:04.000Z",
          completedAt: "2026-03-23T00:00:05.000Z",
          durationMs: 1000,
        },
        verificationResult: null,
        retryCount: 0,
        riskLevel: "read_only",
        needsHumanApproval: false,
        humanDecision: null,
        humanDecisionAt: null,
        humanDecisionNote: null,
        pendingHumanReason: null,
        browserSession: null,
        resumeNode: "finalize",
        artifacts: [],
        stepRecords: [],
        finalReport: null,
        error: null,
      },
    ];

    const aggregate = aggregateAlibabaBackofficeAuditStates(taskSpec, pageStates, "aggregate-run");

    expect(aggregate.runId).toBe("aggregate-run");
    expect(aggregate.finalReport?.summary).toBe("Completed readonly audit across 3 backend pages.");
    expect(aggregate.finalReport?.pageSections).toHaveLength(3);
    expect(aggregate.finalReport?.deliverableItems?.[0]?.title).toBe("Product A");
    expect(aggregate.finalReport?.pageSections?.[2]?.metrics?.[0]?.label).toBe("全店曝光次数");
  });

  it("falls back to finalized page sections when the child state no longer exposes pageKind on lastActionResult", () => {
    const taskSpec = buildAlibabaBackofficeMultipageReadonlyTask({ profileId: "alibaba-seller" });
    const pageStates: BrainState[] = [
      {
        taskId: "home-task",
        runId: "home-run",
        taskSpec: buildAlibabaSellerHomeReadonlyTask({ profileId: "alibaba-seller" }),
        status: "completed",
        currentUrl: "https://i.alibaba.com/index.htm",
        pageSummary: [],
        stepQueue: [],
        currentStep: null,
        currentSkill: null,
        currentStepIndex: 3,
        lastPerception: null,
        lastActionResult: null,
        verificationResult: null,
        retryCount: 0,
        riskLevel: "read_only",
        needsHumanApproval: false,
        humanDecision: null,
        humanDecisionAt: null,
        humanDecisionNote: null,
        pendingHumanReason: null,
        browserSession: null,
        resumeNode: "finalize",
        artifacts: [],
        stepRecords: [],
        finalReport: {
          status: "completed",
          summary: "Completed readonly audit across 1 backend pages.",
          completedSteps: ["后台首页"],
          verificationSummary: "Verified readonly audit across 后台首页.",
          fallbackSummary: "fallback",
          artifactPaths: [],
          pageSections: [
            {
              pageKind: "seller_home_dashboard",
              heading: "后台首页",
              summary: "Captured seller home dashboard signals.",
              metrics: [{ label: "近7日全店曝光", value: "3021", trend: "同行均值 14945" }],
              keySignals: ["审核不通过产品15"],
            },
          ],
        },
        error: null,
      },
    ];

    const aggregate = aggregateAlibabaBackofficeAuditStates(taskSpec, pageStates, "aggregate-finalized-run");

    expect(aggregate.finalReport?.pageSections).toHaveLength(1);
    expect(aggregate.finalReport?.pageSections?.[0]?.heading).toBe("后台首页");
    expect(aggregate.finalReport?.pageSections?.[0]?.metrics?.[0]?.value).toBe("3021");
  });

  it("synthesizes a product-list page section from finalReport deliverableItems when the child ends on read_form", () => {
    const taskSpec = buildAlibabaBackofficeMultipageReadonlyTask({ profileId: "alibaba-seller" });
    const productTask = buildAlibabaRealReadonlyTask({ profileId: "alibaba-seller" });
    const pageStates: BrainState[] = [
      {
        taskId: "product-task",
        runId: "product-run",
        taskSpec: productTask,
        status: "completed",
        currentUrl: "https://i.alibaba.com/prod/product_manage#/product/all",
        pageSummary: [],
        stepQueue: [],
        currentStep: null,
        currentSkill: null,
        currentStepIndex: 5,
        lastPerception: null,
        lastActionResult: {
          stepId: "step-read-form",
          skillName: "read_form",
          status: "success",
          summary: "Read form form-1",
          data: {
            fieldCount: 7,
          },
          artifacts: [],
          startedAt: "2026-03-23T00:00:00.000Z",
          completedAt: "2026-03-23T00:00:01.000Z",
          durationMs: 1000,
        },
        verificationResult: null,
        retryCount: 0,
        riskLevel: "read_only",
        needsHumanApproval: false,
        humanDecision: null,
        humanDecisionAt: null,
        humanDecisionNote: null,
        pendingHumanReason: null,
        browserSession: null,
        resumeNode: "finalize",
        artifacts: [],
        stepRecords: [
          {
            stepId: "step-summary",
            nodeName: "execute_skill",
            status: "completed",
            skillName: "summarize_findings",
            timestamp: "2026-03-23T00:00:00.500Z",
            details: {
              summary:
                "Detected backend product list page. Visible product rows: 10. Columns: 营销品名, 状态, 价格. Read-only only. No write actions were executed.\n\n1. title: Product A\n   link: No stable visible link extracted from current page perception.\n   summary: status: 审核不通过; price: US $100.00.",
            },
          },
        ],
        finalReport: {
          status: "completed",
          summary: "Captured 1 visible listing items with title, link, and summary.",
          completedSteps: ["step-open-page", "step-observe-page", "step-summary", "step-read-form"],
          verificationSummary: "Step completed successfully. Read form form-1.",
          fallbackSummary: "fallback",
          artifactPaths: [],
          deliverableItems: [
            {
              title: "Product A",
              href: null,
              summary: "status: 审核不通过; price: US $100.00.",
            },
          ],
        },
        error: null,
      },
    ];

    const aggregate = aggregateAlibabaBackofficeAuditStates(taskSpec, pageStates, "aggregate-product-run");
    const productSection = aggregate.finalReport?.pageSections?.[0];

    expect(productSection?.pageKind).toBe("backend_product_list");
    expect(productSection?.heading).toBe("商品管理");
    expect(productSection?.visibleRowCount).toBe(10);
    expect(productSection?.columnHeaders).toEqual(["营销品名", "状态", "价格"]);
    expect(productSection?.deliverableItems?.[0]?.title).toBe("Product A");
    expect(aggregate.finalReport?.deliverableItems?.[0]?.title).toBe("Product A");
  });
});
