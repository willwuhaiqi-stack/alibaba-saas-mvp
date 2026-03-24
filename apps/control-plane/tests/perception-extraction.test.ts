import { chromium } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { collectStructuredPerception } from "../../../packages/browser-worker/src/extraction/perception";

let browser: Awaited<ReturnType<typeof chromium.launch>>;

beforeAll(async () => {
  browser = await chromium.launch({ headless: true });
});

afterAll(async () => {
  await browser.close();
});

describe("perception extraction", () => {
  it("collects visible headline-like text, dedupes links, and removes hidden blocks", async () => {
    const page = await browser.newPage();
    await page.setContent(`
      <html>
        <body>
          <main>
            <h1>Operations Dashboard</h1>
            <a href="http://localhost:3000/news/1">Headline One</a>
            <a href="http://localhost:3000/news/1">Headline One</a>
            <div>Product card: bestseller dress</div>
            <div style="display:none">Hidden content should not appear</div>
            <table>
              <tr><th>Product</th><th>Stock</th></tr>
              <tr><td>Dress</td><td>28</td></tr>
            </table>
          </main>
        </body>
      </html>
    `);

    const perception = await collectStructuredPerception(page);

    expect(perception.visibleTextBlocks).toEqual(expect.arrayContaining(["Headline One", "Product card: bestseller dress"]));
    expect(perception.linkSummaries).toEqual(
      expect.arrayContaining([{ text: "Headline One", href: "http://localhost:3000/news/1" }]),
    );
    expect(perception.linkSummaries?.filter((link) => link.text === "Headline One")).toHaveLength(1);
    expect(perception.visibleTextBlocks.filter((text) => text === "Headline One")).toHaveLength(1);
    expect(perception.visibleTextBlocks).not.toContain("Hidden content should not appear");
    expect(perception.tableSummaries[0]?.headers).toEqual(["Product", "Stock"]);

    await page.close();
  });

  it("collects meaningful content and links below the first viewport instead of only top navigation noise", async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.setContent(`
      <html>
        <body style="margin:0">
          <header style="height: 220px;">
            <nav>
              <a href="/">首页</a>
              <a href="/news">新闻</a>
              <a href="/sports">体育</a>
            </nav>
          </header>
          <main style="padding-top: 820px;">
            <article>
              <a href="https://example.com/story-1"><h2>国务院部署新一轮稳增长政策</h2></a>
              <p>这是首页下方第一条真正新闻摘要。</p>
            </article>
            <article>
              <a href="https://example.com/story-2"><h2>跨境卖家关注平台费率调整</h2></a>
              <p>这是首页下方第二条真正新闻摘要。</p>
            </article>
          </main>
        </body>
      </html>
    `);

    const perception = await collectStructuredPerception(page);

    expect(perception.visibleTextBlocks).toContain("国务院部署新一轮稳增长政策");
    expect(perception.visibleTextBlocks).toContain("跨境卖家关注平台费率调整");
    expect(perception.linkSummaries).toEqual(
      expect.arrayContaining([
        { text: "国务院部署新一轮稳增长政策", href: "https://example.com/story-1" },
        { text: "跨境卖家关注平台费率调整", href: "https://example.com/story-2" },
      ]),
    );
    expect(perception.visibleTextBlocks).not.toContain("首页");
    expect(perception.visibleTextBlocks).not.toContain("新闻");

    await page.close();
  });

  it("filters obvious navigation and service links so headline candidates remain visible", async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.setContent(`
      <html>
        <body style="margin:0">
          <header>
            <nav>
              <a href="https://www.163.com/">网易首页</a>
              <a href="https://mail.163.com/">注册免费邮箱</a>
              <a href="https://vip.163.com/">VIP 邮箱</a>
              <a href="https://sports.163.com/">体育</a>
              <a href="https://money.163.com/">财经</a>
            </nav>
          </header>
          <main style="padding-top: 260px;">
            <article>
              <a href="https://www.163.com/news/article-1.html"><h2>工体将迎5.5万球迷！北京警方发布文明观赛提示</h2></a>
              <p>北京警方发布观赛提示，提醒球迷文明观赛。</p>
            </article>
            <article>
              <a href="https://www.163.com/news/article-2.html"><h2>桥上突发！大雨中，红衣男子徒手按下几十公斤重钢板</h2></a>
              <p>现场视频显示，男子冒雨稳定桥面钢板。</p>
            </article>
            <article>
              <a href="https://www.163.com/news/article-3.html"><h2>“1元购车”商家拒发货，法院驳回消费者诉请</h2></a>
              <p>法院认为合同不成立，驳回消费者诉讼请求。</p>
            </article>
          </main>
        </body>
      </html>
    `);

    const perception = await collectStructuredPerception(page);
    const headlineLinks = (perception.linkSummaries ?? []).slice(0, 5).map((link) => link.text);

    expect(perception.linkSummaries).toEqual(
      expect.arrayContaining([
        { text: "工体将迎5.5万球迷！北京警方发布文明观赛提示", href: "https://www.163.com/news/article-1.html" },
        { text: "桥上突发！大雨中，红衣男子徒手按下几十公斤重钢板", href: "https://www.163.com/news/article-2.html" },
        { text: "“1元购车”商家拒发货，法院驳回消费者诉请", href: "https://www.163.com/news/article-3.html" },
      ]),
    );
    expect(perception.linkSummaries?.some((link) => link.text.includes("注册免费邮箱"))).toBe(false);
    expect(perception.linkSummaries?.some((link) => link.text === "VIP 邮箱")).toBe(false);
    expect(perception.linkSummaries?.some((link) => link.text === "体育")).toBe(false);
    expect(headlineLinks).toEqual(
      expect.arrayContaining([
        "工体将迎5.5万球迷！北京警方发布文明观赛提示",
        "桥上突发！大雨中，红衣男子徒手按下几十公斤重钢板",
        "“1元购车”商家拒发货，法院驳回消费者诉请",
      ]),
    );

    await page.close();
  });

  it("treats aria-grid backend rows as a structured table summary", async () => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.setContent(`
      <html>
        <body>
          <div role="row"><div role="gridcell">Filters</div><div role="gridcell">Status</div><div role="gridcell">Price</div></div>
          <div role="row">
            <div role="columnheader">Product</div>
            <div role="columnheader">Status</div>
            <div role="columnheader">Price</div>
            <div role="columnheader">Updated</div>
            <div role="columnheader">Actions</div>
          </div>
          <div role="row">
            <div role="gridcell">Solar Garden Light</div>
            <div role="gridcell">Active</div>
            <div role="gridcell">US $12.50</div>
            <div role="gridcell">2026-03-21 09:12</div>
            <div role="gridcell">Edit</div>
          </div>
          <div role="row">
            <div role="gridcell">Portable Blender Bottle</div>
            <div role="gridcell">Draft</div>
            <div role="gridcell">US $18.90</div>
            <div role="gridcell">2026-03-21 08:40</div>
            <div role="gridcell">Preview</div>
          </div>
        </body>
      </html>
    `);

    const perception = await collectStructuredPerception(page);

    expect(perception.tableSummaries[0]?.headers).toEqual(["Product", "Status", "Price", "Updated", "Actions"]);
    expect(perception.tableSummaries[0]?.rowCount).toBeGreaterThanOrEqual(2);
    expect(perception.tableSummaries[0]?.rows[0]).toEqual([
      "Solar Garden Light",
      "Active",
      "US $12.50",
      "2026-03-21 09:12",
      "Edit",
    ]);

    await page.close();
  });

  it("collects rows from an internal scroll container instead of only the initial visible slice", async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.setContent(`
      <html>
        <body>
          <div id="seller-micro-base-root" style="height: 260px; overflow-y: auto;">
            <div style="height: 180px;">Top dashboard content</div>
            <div role="row">
              <div role="columnheader">Product</div>
              <div role="columnheader">Status</div>
              <div role="columnheader">Price</div>
              <div role="columnheader">Updated</div>
              <div role="columnheader">Actions</div>
            </div>
            <div role="row">
              <div role="gridcell">Solar Garden Light</div>
              <div role="gridcell">Active</div>
              <div role="gridcell">US $12.50</div>
              <div role="gridcell">2026-03-21 09:12</div>
              <div role="gridcell">Edit</div>
            </div>
            <div role="row">
              <div role="gridcell">Portable Blender Bottle</div>
              <div role="gridcell">Draft</div>
              <div role="gridcell">US $18.90</div>
              <div role="gridcell">2026-03-21 08:40</div>
              <div role="gridcell">Preview</div>
            </div>
            <div role="row">
              <div role="gridcell">Bamboo Laptop Stand</div>
              <div role="gridcell">Active</div>
              <div role="gridcell">US $21.00</div>
              <div role="gridcell">2026-03-20 19:05</div>
              <div role="gridcell">Edit</div>
            </div>
            <div role="row">
              <div role="gridcell">Wireless Charging Pad</div>
              <div role="gridcell">Draft</div>
              <div role="gridcell">US $9.80</div>
              <div role="gridcell">2026-03-20 17:32</div>
              <div role="gridcell">Preview</div>
            </div>
            <div role="row">
              <div role="gridcell">Minimalist Desk Clock</div>
              <div role="gridcell">Active</div>
              <div role="gridcell">US $15.20</div>
              <div role="gridcell">2026-03-20 16:18</div>
              <div role="gridcell">Edit</div>
            </div>
          </div>
        </body>
      </html>
    `);

    const perception = await collectStructuredPerception(page);

    expect(perception.tableSummaries[0]?.headers).toEqual(["Product", "Status", "Price", "Updated", "Actions"]);
    expect(perception.tableSummaries[0]?.rows).toEqual(
      expect.arrayContaining([
        ["Solar Garden Light", "Active", "US $12.50", "2026-03-21 09:12", "Edit"],
        ["Portable Blender Bottle", "Draft", "US $18.90", "2026-03-21 08:40", "Preview"],
        ["Bamboo Laptop Stand", "Active", "US $21.00", "2026-03-20 19:05", "Edit"],
        ["Wireless Charging Pad", "Draft", "US $9.80", "2026-03-20 17:32", "Preview"],
        ["Minimalist Desk Clock", "Active", "US $15.20", "2026-03-20 16:18", "Edit"],
      ]),
    );

    await page.close();
  });
});
