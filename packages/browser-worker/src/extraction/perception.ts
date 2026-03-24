import type { Page } from "playwright";

import { structuredPerceptionSchema, type StructuredPerception } from "@browser-brain/shared";

function normalizeText(value: string): string {
  return value.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

function dedupeText(values: string[]): string[] {
  return Array.from(new Set(values.map(normalizeText).filter(Boolean)));
}

function dedupeObjects<T>(items: T[]): T[] {
  const seen = new Set<string>();
  const deduped: T[] = [];
  for (const item of items) {
    const key = JSON.stringify(item);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    deduped.push(item);
  }
  return deduped;
}

function isLikelyNoise(text: string): boolean {
  const normalized = normalizeText(text);
  const lower = normalized.toLowerCase();
  if (!normalized) {
    return true;
  }

  if (normalized.length <= 1) {
    return true;
  }

  if (
    /^(?:home|homepage|news|sports|finance|tech|ent|entertainment|education|auto|house|travel|game|live|lottery)$/i.test(
      lower,
    )
  ) {
    return true;
  }

  if (
    /^(?:网易首页|进入关怀版|首页|新闻|体育|财经|科技|娱乐|教育|汽车|房产|直播|彩票|邮箱|登录|注册|服务|客户端|公开课|严选|云课堂|游戏)$/u.test(
      normalized,
    )
  ) {
    return true;
  }

  return /注册免费邮箱|免费邮箱|vip邮箱|企业邮箱|邮箱大师|登录|注册|服务|客户端|公开课|严选|云课堂|lofter|uu加速器|mumu/u.test(
    lower,
  );
}

function isLikelyNoiseHref(href: string): boolean {
  try {
    const url = new URL(href);
    const pathname = url.pathname.replace(/\/+/g, "/");
    const is163Family = /(^|\.)163\.com$/i.test(url.hostname);
    if (/^(?:mail|vip|sports|money|tech|ent|edu|auto|house|travel|game)\.163\.com$/i.test(url.hostname)) {
      return true;
    }

    if (is163Family && (pathname === "/" || pathname === "")) {
      return true;
    }

    if (is163Family && /^\/[a-z0-9-]+\/?$/i.test(pathname) && !/article|news\/article/i.test(pathname)) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

function isLikelyLinkNoise(text: string, href = ""): boolean {
  const normalized = normalizeText(text);
  if (isLikelyNoise(normalized)) {
    return true;
  }

  if (normalized.length < 10) {
    return true;
  }

  if (isLikelyNoiseHref(href) && normalized.length < 24) {
    return true;
  }

  return false;
}

function scoreVisibleText(text: string): number {
  const normalized = normalizeText(text);
  const punctuationBonus = /[“”"'!?！？]/u.test(normalized) ? 3 : 0;
  const lengthBonus = normalized.length >= 12 && normalized.length <= 42 ? 4 : 0;
  const chineseBonus = /[\u4e00-\u9fff]/u.test(normalized) ? 2 : 0;
  const denseMenuPenalty = (normalized.match(/\s/g) ?? []).length >= 5 ? -8 : 0;
  const noisePenalty = isLikelyNoise(normalized) ? -30 : 0;

  return punctuationBonus + lengthBonus + chineseBonus + denseMenuPenalty + noisePenalty;
}

function scoreLink(link: { text: string; href: string }): number {
  const normalized = normalizeText(link.text);
  const punctuationBonus = /[“”"'!?！？]/u.test(normalized) ? 3 : 0;
  const lengthBonus = normalized.length >= 12 && normalized.length <= 48 ? 4 : 0;
  const chineseBonus = /[\u4e00-\u9fff]/u.test(normalized) ? 2 : 0;
  const hrefBonus = !isLikelyNoiseHref(link.href) ? 8 : -14;
  const noisePenalty = isLikelyLinkNoise(normalized, link.href) ? -30 : 0;
  return punctuationBonus + lengthBonus + chineseBonus + hrefBonus + noisePenalty;
}

type PerceptionSnapshot = StructuredPerception;

async function collectViewportSnapshot(page: Page): Promise<PerceptionSnapshot> {
  const result = (await page.evaluate(`
    (() => {
      const normalize = (value) => value.replace(/\\u00a0/g, " ").replace(/\\s+/g, " ").trim();
      const isVisible = (element) => {
        const style = window.getComputedStyle(element);
        if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
          return false;
        }
        if (element.getAttribute("aria-hidden") === "true") {
          return false;
        }
        const rect = element.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) {
          return false;
        }
        return rect.bottom >= 0 && rect.top <= window.innerHeight;
      };
      const isRendered = (element) => {
        const style = window.getComputedStyle(element);
        if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
          return false;
        }
        if (element.getAttribute("aria-hidden") === "true") {
          return false;
        }
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      };
      const toText = (element) => normalize(element.textContent || "");

      const domSummary = Array.from(document.querySelectorAll("main, section, article, nav, aside, h1, h2"))
        .filter(isVisible)
        .map(toText)
        .filter(Boolean)
        .slice(0, 16);

      const headlineBlocks = Array.from(
        document.querySelectorAll(
          "article h1, article h2, article h3, section h1, section h2, section h3, h1, h2, h3, [class*='title'] a, [class*='headline'] a, a",
        ),
      )
        .filter(isVisible)
        .map(toText)
        .filter((text) => text.length >= 4 && text.length < 220)
        .slice(0, 40);

      const bodyBlocks = Array.from(document.querySelectorAll("p, li, td, th, span, div"))
        .filter(isVisible)
        .map(toText)
        .filter((text) => text.length >= 4 && text.length < 240)
        .slice(0, 60);

      const visibleTextBlocks = Array.from(new Set([...headlineBlocks, ...bodyBlocks])).slice(0, 60);

      const linkSummaries = Array.from(document.querySelectorAll("a[href]"))
        .filter(isVisible)
        .map((anchor) => ({
          text: normalize(anchor.textContent || anchor.getAttribute("aria-label") || anchor.getAttribute("title") || ""),
          href: anchor.href || "",
        }))
        .filter((link) => link.text.length >= 4 && link.text.length <= 220)
        .filter((link) => link.href.length > 0 && !link.href.startsWith("javascript:") && !link.href.endsWith("#"))
        .slice(0, 80);

      const ariaGridTableSummaries = Array.from(document.querySelectorAll("[role='row']"))
        .filter(isRendered)
        .map((row) => {
          const cells = Array.from(row.querySelectorAll("[role='columnheader'], [role='gridcell']"))
            .filter(isRendered)
            .map(toText)
            .filter(Boolean);
          return cells;
        })
        .filter((cells) => cells.length >= 3);

      const headerRowIndex = ariaGridTableSummaries.findIndex((cells) => {
        const joined = cells.join(" ").toLowerCase();
        return (
          /(product|title|name|\u5546\u54c1|\u4ea7\u54c1)/i.test(joined) &&
          /(price|status|updated|time|\u4ef7\u683c|\u72b6\u6001|\u66f4\u65b0|\u65f6\u95f4)/i.test(joined)
        );
      });

      const ariaTableSummaries =
        headerRowIndex >= 0
          ? [
              {
                name: "aria-grid-1",
                headers: ariaGridTableSummaries[headerRowIndex],
                rowCount: Math.max(0, ariaGridTableSummaries.length - headerRowIndex - 1),
                rows: ariaGridTableSummaries
                  .slice(headerRowIndex + 1)
                  .filter((cells) => cells.length >= Math.max(3, ariaGridTableSummaries[headerRowIndex].length - 2))
                  .slice(0, 10),
              },
            ]
          : [];

      const nativeTableSummaries = Array.from(document.querySelectorAll("table"))
        .filter(isVisible)
        .slice(0, 5)
        .map((table, index) => {
          const headers = Array.from(table.querySelectorAll("th")).map(toText).filter(Boolean);
          const rows = Array.from(table.querySelectorAll("tr"))
            .slice(1, 6)
            .map((row) => Array.from(row.querySelectorAll("td, th")).map(toText).filter(Boolean))
            .filter((rowValues) => rowValues.length > 0);

          return {
            name: table.getAttribute("aria-label") || table.id || "table-" + (index + 1),
            headers,
            rowCount: table.querySelectorAll("tbody tr").length || rows.length,
            rows,
          };
        });

      const tableSummaries = [...ariaTableSummaries, ...nativeTableSummaries].slice(0, 5);

      const formSummaries = Array.from(document.querySelectorAll("form"))
        .filter(isVisible)
        .slice(0, 3)
        .map((form, index) => {
          const fields = Array.from(form.querySelectorAll("input, textarea, select"))
            .filter(isVisible)
            .map((field) => {
              const label =
                form.querySelector('label[for="' + field.id + '"]')?.textContent ||
                field.getAttribute("aria-label") ||
                field.getAttribute("placeholder") ||
                field.name;
              return {
                label: normalize(label || ""),
                name: field.name || field.id || "field-" + index,
                type: field.getAttribute("type") || field.tagName.toLowerCase(),
                value: "value" in field ? String(field.value || "") : "",
              };
            })
            .filter((field) => field.label || field.name);

          return {
            name: form.getAttribute("aria-label") || form.id || "form-" + (index + 1),
            fields,
          };
        });

      const controlSummaries = Array.from(document.querySelectorAll("button, a, input[type=button], input[type=submit]"))
        .filter(isVisible)
        .slice(0, 30)
        .map((control) => ({
          role: control.tagName.toLowerCase(),
          text: normalize(control.textContent || "") || control.getAttribute("aria-label") || control.getAttribute("value") || "",
          disabled: !!control.disabled,
        }))
        .filter((control) => control.text.length > 0);

      const stateTags = [
        document.querySelector("[role='dialog']") ? "dialog_open" : null,
        document.querySelector("table") ? "has_table" : null,
        document.querySelector("form") ? "has_form" : null,
      ].filter(Boolean);

      const navigationContext = Array.from(document.querySelectorAll("nav a, header a, [aria-label='breadcrumb'] a"))
        .filter(isVisible)
        .map(toText)
        .filter(Boolean)
        .slice(0, 12);

      return {
        url: window.location.href,
        title: document.title || "Untitled Page",
        domSummary,
        visibleTextBlocks,
        linkSummaries,
        tableSummaries,
        formSummaries,
        controlSummaries,
        stateTags,
        navigationContext,
      };
    })()
  `)) as StructuredPerception;

  result.domSummary = dedupeText(result.domSummary).filter((text) => !isLikelyNoise(text));
  result.visibleTextBlocks = dedupeText(result.visibleTextBlocks)
    .filter((text) => !isLikelyNoise(text))
    .sort((left, right) => scoreVisibleText(right) - scoreVisibleText(left));
  result.linkSummaries = dedupeObjects(
    (result.linkSummaries ?? []).filter((link) => !isLikelyLinkNoise(link.text, link.href)),
  ).sort((left, right) => scoreLink(right) - scoreLink(left));
  result.navigationContext = dedupeText(result.navigationContext);
  return structuredPerceptionSchema.parse(result);
}

function mergePerceptionSnapshots(snapshots: PerceptionSnapshot[]): StructuredPerception {
  const latest = snapshots.at(-1);
  if (!latest) {
    throw new Error("No perception snapshots collected.");
  }

  const mergedVisibleTextBlocks = dedupeText(
    snapshots.flatMap((snapshot) => snapshot.visibleTextBlocks).filter((text) => !isLikelyNoise(text)),
  ).sort((left, right) => scoreVisibleText(right) - scoreVisibleText(left));

  const mergedLinkSummaries = dedupeObjects(
    snapshots
      .flatMap((snapshot) => snapshot.linkSummaries ?? [])
      .filter((link) => !isLikelyLinkNoise(link.text, link.href)),
  ).sort((left, right) => scoreLink(right) - scoreLink(left));

  const mergedTableSummaries = Array.from(
    snapshots
      .flatMap((snapshot) => snapshot.tableSummaries)
      .reduce((accumulator, table) => {
        const key = `${table.name}::${table.headers.join("|")}`;
        const previous = accumulator.get(key);
        if (!previous || table.rowCount > previous.rowCount || table.rows.length > previous.rows.length) {
          accumulator.set(key, table);
        }
        return accumulator;
      }, new Map<string, StructuredPerception["tableSummaries"][number]>() )
      .values(),
  );

  return structuredPerceptionSchema.parse({
    url: latest.url,
    title: latest.title,
    domSummary: dedupeText(snapshots.flatMap((snapshot) => snapshot.domSummary)).filter((text) => !isLikelyNoise(text)),
    visibleTextBlocks: mergedVisibleTextBlocks.slice(0, 80),
    linkSummaries: mergedLinkSummaries.slice(0, 80),
    tableSummaries: mergedTableSummaries.slice(0, 6),
    formSummaries: dedupeObjects(snapshots.flatMap((snapshot) => snapshot.formSummaries)).slice(0, 4),
    controlSummaries: dedupeObjects(snapshots.flatMap((snapshot) => snapshot.controlSummaries)).slice(0, 30),
    stateTags: dedupeText(snapshots.flatMap((snapshot) => snapshot.stateTags)),
    navigationContext: dedupeText(snapshots.flatMap((snapshot) => snapshot.navigationContext)),
  });
}

async function buildScrollOffsets(page: Page): Promise<number[]> {
  const { viewportHeight, maxScrollTop } = await page.evaluate(() => {
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
    const maxScrollTop = Math.max(
      0,
      document.documentElement.scrollHeight - viewportHeight,
      document.body.scrollHeight - viewportHeight,
    );
    return { viewportHeight, maxScrollTop };
  });

  if (viewportHeight <= 0 || maxScrollTop <= 0) {
    return [0];
  }

  const offsets = [0];
  const step = Math.max(Math.floor(viewportHeight * 0.9), 400);
  for (let next = step; next < maxScrollTop && offsets.length < 4; next += step) {
    offsets.push(next);
  }
  offsets.push(maxScrollTop);
  return Array.from(new Set(offsets)).sort((left, right) => left - right);
}

async function buildContainerScrollOffsets(page: Page, selector: string): Promise<number[]> {
  const metrics = await page.evaluate((targetSelector) => {
    const target = document.querySelector<HTMLElement>(targetSelector);
    if (!target) {
      return null;
    }

    const clientHeight = target.clientHeight || 0;
    const scrollHeight = target.scrollHeight || 0;
    const maxScrollTop = Math.max(0, scrollHeight - clientHeight);
    return {
      clientHeight,
      maxScrollTop,
      initialScrollTop: target.scrollTop || 0,
    };
  }, selector);

  if (!metrics || metrics.clientHeight <= 0 || metrics.maxScrollTop <= 0) {
    return [];
  }

  const offsets = [metrics.initialScrollTop, 0];
  const step = Math.max(Math.floor(metrics.clientHeight * 0.9), 300);
  for (let next = step; next < metrics.maxScrollTop && offsets.length < 5; next += step) {
    offsets.push(next);
  }
  offsets.push(metrics.maxScrollTop);
  return Array.from(new Set(offsets)).sort((left, right) => left - right);
}

export async function collectStructuredPerception(page: Page): Promise<StructuredPerception> {
  const originalScrollTop = await page.evaluate(() => window.scrollY || document.documentElement.scrollTop || 0);
  const scrollOffsets = await buildScrollOffsets(page);
  const snapshots: PerceptionSnapshot[] = [];

  for (const offset of scrollOffsets) {
    await page.evaluate((scrollTop) => {
      window.scrollTo(0, scrollTop);
    }, offset);
    await page.waitForTimeout(120);
    snapshots.push(await collectViewportSnapshot(page));
  }

  const containerSelectors = [
    "#seller-micro-base-root",
    "[role='grid']",
    "[class*='virtual-list']",
    "[class*='table-body']",
    "[class*='list-body']",
  ];

  for (const selector of containerSelectors) {
    const containerOffsets = await buildContainerScrollOffsets(page, selector);
    if (containerOffsets.length === 0) {
      continue;
    }

    for (const offset of containerOffsets) {
      await page.evaluate(
        ({ targetSelector, scrollTop }) => {
          const target = document.querySelector<HTMLElement>(targetSelector);
          if (target) {
            target.scrollTop = scrollTop;
          }
        },
        { targetSelector: selector, scrollTop: offset },
      );
      await page.waitForTimeout(150);
      snapshots.push(await collectViewportSnapshot(page));
    }
  }

  await page.evaluate((scrollTop) => {
    window.scrollTo(0, scrollTop);
  }, originalScrollTop);

  return mergePerceptionSnapshots(snapshots);
}
