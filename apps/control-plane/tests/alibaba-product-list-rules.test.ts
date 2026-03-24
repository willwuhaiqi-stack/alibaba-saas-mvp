import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { loadBrainConfig, type BrainState, type StepPlan, type StructuredPerception, type TaskSpec } from "@browser-brain/shared";

import { createInitialBrainState } from "../../../packages/brain/src/graph/state";
import {
  buildDeterministicListingResults,
  buildDeterministicListingSummary,
} from "../../../packages/brain/src/skills/browser/summarize_findings";
import { VerifierService } from "../../../packages/brain/src/verifier/verifier_service";

function createConfig() {
  const currentFile = fileURLToPath(import.meta.url);
  const workspaceRoot = path.resolve(path.dirname(currentFile), "../../..");
  return loadBrainConfig(workspaceRoot);
}

function buildAlibabaTask(): TaskSpec {
  return {
    taskId: "alibaba-product-list-readonly",
    title: "Alibaba International Seller Center Product List Readonly Audit",
    goal: "Open the Alibaba International seller backend product list page and read only the visible product list information.",
    startUrl: "https://hz.my.alibaba.com/product/manage_products.htm",
    allowedDomains: ["hz.my.alibaba.com"],
    expectedOutcome:
      "Detect the backend product list page, return visible product rows and page-level columns, and confirm no write actions were executed.",
    expectedOutput:
      "Return a readonly structured result. Include pageType, visibleProductCount, columnHeaders, and at least the first 5 visible items with title, status, price, updatedAt, and link if visible.",
    constraints: [
      "Readonly only. Do not click any action button.",
      "Do not edit, publish, submit, or change product state.",
    ],
    mode: "read_only",
    preferredSkills: ["open_page", "observe_page", "read_table", "summarize_findings", "verify_status"],
    input: {
      targetCount: 5,
      expectedPageType: "backend_product_list",
      visibleRowMinimum: 5,
    },
  };
}

function buildAlibabaPerception(): StructuredPerception {
  return {
    url: "https://hz.my.alibaba.com/product/manage_products.htm",
    title: "Alibaba International Seller Center - Product List",
    domSummary: [
      "Seller Center / Product Management / Product List",
      "Readonly inspection only",
    ],
    visibleTextBlocks: [
      "Product Management - Product List",
      "Solar Garden Light Active US $12.50 2026-03-21 09:12",
      "Portable Blender Bottle Active US $18.90 2026-03-21 08:40",
      "Bamboo Laptop Stand Active US $21.00 2026-03-20 19:05",
      "Wireless Charging Pad Draft US $9.80 2026-03-20 17:32",
      "Minimalist Desk Clock Active US $15.20 2026-03-20 16:18",
      "Travel Compression Cubes Active US $11.30 2026-03-20 15:44",
    ],
    linkSummaries: [
      { text: "Solar Garden Light", href: "https://hz.my.alibaba.com/product/sku-001" },
      { text: "Portable Blender Bottle", href: "https://hz.my.alibaba.com/product/sku-002" },
      { text: "Bamboo Laptop Stand", href: "https://hz.my.alibaba.com/product/sku-003" },
      { text: "Wireless Charging Pad", href: "https://hz.my.alibaba.com/product/sku-004" },
      { text: "Minimalist Desk Clock", href: "https://hz.my.alibaba.com/product/sku-005" },
      { text: "Travel Compression Cubes", href: "https://hz.my.alibaba.com/product/sku-006" },
    ],
    tableSummaries: [
      {
        name: "alibaba-product-list",
        headers: ["Product", "Status", "Price", "Updated", "Actions"],
        rowCount: 6,
        rows: [
          ["Solar Garden Light", "Active", "US $12.50", "2026-03-21 09:12", "Edit Promote"],
          ["Portable Blender Bottle", "Active", "US $18.90", "2026-03-21 08:40", "Edit Promote"],
          ["Bamboo Laptop Stand", "Active", "US $21.00", "2026-03-20 19:05", "Edit Promote"],
          ["Wireless Charging Pad", "Draft", "US $9.80", "2026-03-20 17:32", "Edit Preview"],
          ["Minimalist Desk Clock", "Active", "US $15.20", "2026-03-20 16:18", "Edit Promote"],
          ["Travel Compression Cubes", "Active", "US $11.30", "2026-03-20 15:44", "Edit Promote"],
        ],
      },
    ],
    formSummaries: [],
    controlSummaries: [
      { role: "button", text: "Edit", disabled: false },
      { role: "button", text: "Promote", disabled: false },
      { role: "button", text: "Preview", disabled: false },
    ],
    stateTags: ["has_table"],
    navigationContext: ["Seller Center", "Product Management", "Product List"],
  };
}

function buildSummaryState(summary: string, items: Array<{ title: string; href: string | null; summary: string }>): BrainState {
  const taskSpec = buildAlibabaTask();
  const state = createInitialBrainState(taskSpec, "alibaba-summary-run");
  const step: StepPlan = {
    stepId: "step-summarize",
    title: "Summarize visible products",
    skillName: "summarize_findings",
    intent: "Summarize visible products",
    expectedOutcome: "Summarize visible products",
    riskLevel: "read_only",
    readOnly: true,
    input: {},
  };

  return {
    ...state,
    currentStep: step,
    currentSkill: "summarize_findings",
    lastPerception: buildAlibabaPerception(),
    lastActionResult: {
      stepId: step.stepId,
      skillName: "summarize_findings",
      status: "success",
      summary,
      data: {
        summary,
        items,
        pageKind: "backend_product_list",
        visibleRowCount: 6,
        columnHeaders: ["Product", "Status", "Price", "Updated", "Actions"],
        finalSummary:
          "Detected backend product list page with 6 visible product rows. Columns: Product, Status, Price, Updated, Actions. Read-only only; no write actions were executed.",
      },
      artifacts: [],
      startedAt: "2026-03-22T00:00:00.000Z",
      completedAt: "2026-03-22T00:00:01.000Z",
      durationMs: 1000,
    },
  };
}

function buildOpenPageState(): BrainState {
  const taskSpec = buildAlibabaTask();
  const state = createInitialBrainState(taskSpec, "alibaba-open-page-run");
  const step: StepPlan = {
    stepId: "step-open-page",
    title: "Open seller product list page",
    skillName: "open_page",
    intent: "Open seller product list page",
    expectedOutcome: "Reach the backend product list route",
    riskLevel: "read_only",
    readOnly: true,
    input: {},
  };

  return {
    ...state,
    currentUrl: "https://i.alibaba.com/prod/product_manage#/product/all",
    currentStep: step,
    currentSkill: "open_page",
    lastActionResult: {
      stepId: step.stepId,
      skillName: "open_page",
      status: "success",
      summary: "Opened Alibaba Manufacturer Directory - Suppliers, Manufacturers, Exporters & Importers",
      data: {
        url: "https://i.alibaba.com/prod/product_manage#/product/all",
        title: "Alibaba Manufacturer Directory - Suppliers, Manufacturers, Exporters & Importers",
        loadState: "domcontentloaded",
      },
      artifacts: [],
      startedAt: "2026-03-23T00:00:00.000Z",
      completedAt: "2026-03-23T00:00:01.000Z",
      durationMs: 1000,
    },
  };
}

describe("alibaba product-list readonly rules", () => {
  it("extracts at least five visible products with structured field summaries from a backend product list page", () => {
    const items = buildDeterministicListingResults(buildAlibabaTask(), buildAlibabaPerception());

    expect(items).toHaveLength(5);
    expect(items?.[0]).toEqual({
      title: "Solar Garden Light",
      href: "https://hz.my.alibaba.com/product/sku-001",
      summary: "status: Active; price: US $12.50; updated: 2026-03-21 09:12.",
    });
    expect(items?.[3]?.summary).toContain("status: Draft");
    expect(items?.every((item) => item.summary.includes("price:"))).toBe(true);
  });

  it("builds a backend product-list final summary instead of the news-listing summary template", () => {
    const summary = buildDeterministicListingSummary(buildAlibabaTask(), buildAlibabaPerception());

    expect(summary).toContain("Detected backend product list page.");
    expect(summary).toContain("Visible product rows: 6.");
    expect(summary).toContain("Columns: Product, Status, Price, Updated, Actions.");
    expect(summary).toContain("Read-only only. No write actions were executed.");
    expect(summary).toContain("1. title: Solar Garden Light");
    expect(summary).toContain("summary: status: Active; price: US $12.50; updated: 2026-03-21 09:12.");
    expect(summary).not.toContain("Captured 3 visible listing items");
  });

  it("passes verification when the backend list summary includes visible rows and structured field data", async () => {
    const items = buildDeterministicListingResults(buildAlibabaTask(), buildAlibabaPerception()) ?? [];
    const summary = buildDeterministicListingSummary(buildAlibabaTask(), buildAlibabaPerception()) ?? "";
    const verifier = new VerifierService(createConfig(), {} as never);
    const result = await verifier.verify(buildSummaryState(summary, items));

    expect(result.passed).toBe(true);
    expect(result.shouldRetry).toBe(false);
    expect(result.shouldReplan).toBe(false);
    expect(result.reason).toContain("product rows");
  });

  it("does not fail open_page just because the backend SPA keeps a generic document title", async () => {
    const verifier = new VerifierService(createConfig(), {} as never);
    const result = await verifier.verify(buildOpenPageState());

    expect(result.passed).toBe(true);
    expect(result.shouldRetry).toBe(false);
    expect(result.shouldReplan).toBe(false);
    expect(result.reason).toContain("backend product list route");
  });
});
