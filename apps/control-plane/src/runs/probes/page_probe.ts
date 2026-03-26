import path from "node:path";
import { promises as fs } from "node:fs";

import { launchBrowserSession } from "@browser-brain/browser-worker";

export interface PageProbeSnapshot {
  url: string;
  title: string;
  buttons: string[];
  links: string[];
  labels: string[];
  inputs: Array<{
    tag: string;
    type: string | null;
    name: string | null;
    placeholder: string | null;
    accept: string | null;
  }>;
  bodyPreview: string;
  screenshotPath: string | null;
  snapshotPath: string | null;
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

async function ensureDir(dirPath: string) {
  await fs.mkdir(dirPath, { recursive: true });
}

export async function capturePageProbe(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  reportsDir: string,
  basename: string,
): Promise<PageProbeSnapshot> {
  await ensureDir(reportsDir);
  const screenshotPath = path.join(reportsDir, `${basename}.png`);
  const snapshotPath = path.join(reportsDir, `${basename}.snapshot.md`);
  await page.screenshot({ path: screenshotPath, fullPage: true }).catch(() => undefined);

  const [url, title, buttons, links, labels, bodyText] = await Promise.all([
    page.url(),
    page.title(),
    page
      .locator("button, [role='button'], .next-btn")
      .allInnerTexts()
      .then((items) => items.map((item) => normalizeText(item)).filter(Boolean).slice(0, 200))
      .catch(() => []),
    page
      .locator("a")
      .allInnerTexts()
      .then((items) => items.map((item) => normalizeText(item)).filter(Boolean).slice(0, 200))
      .catch(() => []),
    page
      .locator("label, h1, h2, h3, h4, .label, .next-form-item-label")
      .allInnerTexts()
      .then((items) => items.map((item) => normalizeText(item)).filter(Boolean).slice(0, 300))
      .catch(() => []),
    page
      .locator("body")
      .innerText()
      .then((text) => normalizeText(text))
      .catch(() => ""),
  ]);

  const inputHandles = await page.locator("input, textarea, select").elementHandles();
  const inputs: PageProbeSnapshot["inputs"] = [];
  for (const handle of inputHandles.slice(0, 200)) {
    const [tagName, type, name, placeholder, accept] = await Promise.all([
      handle.evaluate((node) => (node as Element).tagName.toLowerCase()).catch(() => "input"),
      handle.getAttribute("type"),
      handle.getAttribute("name"),
      handle.getAttribute("placeholder"),
      handle.getAttribute("accept"),
    ]);
    inputs.push({ tag: tagName, type, name, placeholder, accept });
  }

  await fs.writeFile(snapshotPath, bodyText, "utf8");

  return {
    url,
    title,
    buttons,
    links,
    labels,
    inputs,
    bodyPreview: bodyText.slice(0, 12000),
    screenshotPath,
    snapshotPath,
  };
}
