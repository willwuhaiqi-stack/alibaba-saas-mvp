import { describe, expect, it } from "vitest";

import { renderOperationsConsolePage } from "../src/panel/operations_console_page";

describe("operations console page", () => {
  it("renders customer console and product-center full-width workspace", () => {
    const html = renderOperationsConsolePage();

    expect(html).toContain("电商自动化运营平台");
    expect(html).toContain("店铺报告");
    expect(html).toContain("商品中心");
    expect(html).toContain("打开技术调试台");
    expect(html).toContain("product-center-summary");
    expect(html).toContain("product-center-stats");
    expect(html).toContain("product-center-state-tabs");
    expect(html).toContain("product-center-search");
    expect(html).toContain("product-center-owner-filter");
    expect(html).toContain("product-center-group-filter");
    expect(html).toContain("product-center-page-size");
    expect(html).toContain("product-center-column-toggle");
    expect(html).toContain("product-center-batch-bar");
    expect(html).toContain("product-center-readonly-tip");
    expect(html).toContain("product-center-pagination");
    expect(html).toContain("product-center-items");
    expect(html).toContain("product-center-drawer-mask");
    expect(html).toContain("product-center-drawer");
    expect(html).toContain("商品信息");
    expect(html).toContain("月曝光量");
    expect(html).toContain("自定义显示列");
    expect(html).toContain("分配给");
    expect(html).toContain("编辑（未开放）");
    expect(html).toContain("inquiry-center-title");
    expect(html).toContain("inquiry-center-summary");
    expect(html).toContain("inquiry-center-list");
    expect(html).toContain("inquiry-center-detail-title");
    expect(html).toContain("inquiry-center-detail-summary");
    expect(html).toContain("inquiry-center-detail-grid");
    expect(html).toContain("inquiry-center-detail-message");
    expect(html).toContain("inquiry-center-draft-risk");
    expect(html).toContain("inquiry-center-draft-reply");
    expect(html).toContain("inquiry-center-draft-checklist");
    expect(html).toContain("inquiry-center-history");
    expect(html).toContain("inquiry-center-detail-open");
    expect(html).toContain("inquiry-center-ollama-summary");
    expect(html).toContain("inquiry-center-priority");
    expect(html).toContain("inquiry-center-actions");
    expect(html).toContain("renderInquiryCenter");
    expect(html).toContain("renderInquiryDetail");
    expect(html).toContain("data.inquiryCenter");
    expect(html).toContain("/api/panel/backoffice/summary");
    expect(html).toContain("productCenter");
  });
});
