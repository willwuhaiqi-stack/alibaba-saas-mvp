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
    expect(html).toContain("/api/panel/backoffice/summary");
    expect(html).toContain("productCenter");
  });
});
