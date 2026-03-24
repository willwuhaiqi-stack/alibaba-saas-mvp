import { describe, expect, it } from "vitest";

import { renderOperationsConsolePage } from "../src/panel/operations_console_page";

describe("operations console page", () => {
  it("renders a customer-facing operations console shell without exposing the technical debug structure as the main path", () => {
    const html = renderOperationsConsolePage();

    expect(html).toContain("电商自动化运营平台");
    expect(html).toContain("核心大脑");
    expect(html).toContain("商品中心");
    expect(html).toContain("营销中心");
    expect(html).toContain("客服中心");
    expect(html).toContain("订单中心");
    expect(html).toContain("数据中心");
    expect(html).toContain("系统设置");
    expect(html).toContain("老板扫码登录（开发中）");
    expect(html).toContain("打开技术调试台");
    expect(html).toContain("当前已支持能力");
    expect(html).toContain("最近结果");
    expect(html).toContain("开发中");
    expect(html).toContain("/api/panel/backoffice/summary");
    expect(html).toContain("/api/panel/runs");
    expect(html).toContain("/?runId=");
  });
});
