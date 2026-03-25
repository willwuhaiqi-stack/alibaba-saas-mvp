import path from "node:path";
import { promises as fs } from "node:fs";

import { launchBrowserSession } from "@browser-brain/browser-worker";
import type { BrainConfig } from "@browser-brain/shared";

import { DEFAULT_ALIBABA_PROFILE_ID, type AlibabaRealReadonlyOptions } from "./alibaba_real_readonly";

export interface AlibabaProductDraftLearningPageProbe {
  url: string;
  title: string;
  labels: string[];
  buttons: string[];
  inputs: Array<{
    tag: string;
    type: string | null;
    name: string | null;
    placeholder: string | null;
    valuePreview: string | null;
    required: boolean;
  }>;
  requiredFieldHints: string[];
  saveButtonTexts: string[];
  notices: string[];
  bodyPreview: string;
  screenshotPath: string | null;
  snapshotPath: string | null;
}

export interface AlibabaProductDraftLearningReport {
  generatedAt: string;
  profileId: string;
  accountId?: string;
  targetUrl: string;
  entryProbe: AlibabaProductDraftLearningPageProbe;
  draftFormProbe: AlibabaProductDraftLearningPageProbe;
  saveProbe: AlibabaProductDraftLearningPageProbe;
  entryCapability: {
    publishSimilarVisible: boolean;
    popupTitleVisible: boolean;
  };
  businessMeaning: string;
  readonlyBoundary: string;
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

async function ensureReportsDir(reportsDir: string) {
  await fs.mkdir(reportsDir, { recursive: true });
}

async function captureProbe(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  reportsDir: string,
  basename: string,
): Promise<AlibabaProductDraftLearningPageProbe> {
  await ensureReportsDir(reportsDir);
  const screenshotPath = path.join(reportsDir, `${basename}.png`);
  const snapshotPath = path.join(reportsDir, `${basename}.snapshot.md`);
  await page.screenshot({ path: screenshotPath, fullPage: true }).catch(() => undefined);

  const raw = await page.evaluate(() => {
    const norm = (value: unknown) => String(value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
    const labelNodes = Array.from(
      document.querySelectorAll("label, .form-item-label, .next-form-item-label, .next-field label, .label, h1, h2, h3"),
    );
    const labels = labelNodes.map((node) => norm((node as HTMLElement).innerText)).filter(Boolean).slice(0, 200);
    const buttonNodes = Array.from(document.querySelectorAll("button, [role='button'], .next-btn"));
    const buttons = buttonNodes.map((node) => norm((node as HTMLElement).innerText)).filter(Boolean).slice(0, 200);
    const inputNodes = Array.from(document.querySelectorAll("input, textarea, select")).slice(0, 300);
    const inputs = inputNodes.map((node) => {
      const el = node as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
      return {
        tag: el.tagName.toLowerCase(),
        type: el.getAttribute("type"),
        name: el.getAttribute("name"),
        placeholder: el.getAttribute("placeholder"),
        valuePreview: "value" in el ? norm(el.value).slice(0, 120) : null,
        required:
          el.hasAttribute("required") ||
          el.getAttribute("aria-required") === "true" ||
          (el.closest("[class*='required'], .required, [data-required='true']") ? true : false),
      };
    });
    const notices = Array.from(
      document.querySelectorAll("[role='alert'], .next-message, .next-notice, .next-overlay-wrapper, .next-dialog"),
    )
      .map((node) => norm((node as HTMLElement).innerText))
      .filter(Boolean)
      .slice(0, 60);
    const bodyText = norm(document.body?.innerText ?? "");
    return {
      url: location.href,
      title: document.title,
      labels,
      buttons,
      inputs,
      notices,
      bodyText,
    };
  });

  await fs.writeFile(snapshotPath, raw.bodyText, "utf8");

  const requiredFieldHints = Array.from(
    new Set([
      ...raw.labels.filter((label) => /商品名称|商品类目|价格|物流|商品描述|主图|图片|属性|关键词|Agreement|协议|必填|请完整选择/i.test(label)),
      ...raw.inputs
        .filter((input) => input.required)
        .map((input) => [input.name, input.placeholder].filter(Boolean).join(" / "))
        .filter(Boolean),
    ]),
  ).slice(0, 60);

  const saveButtonTexts = raw.buttons.filter((text) => /保存|草稿|save|draft/i.test(text));

  return {
    url: raw.url,
    title: raw.title,
    labels: raw.labels,
    buttons: raw.buttons,
    inputs: raw.inputs,
    requiredFieldHints,
    saveButtonTexts,
    notices: raw.notices,
    bodyPreview: raw.bodyText.slice(0, 4000),
    screenshotPath,
    snapshotPath,
  };
}

export async function runAlibabaProductDraftLearning(
  config: BrainConfig,
  options: AlibabaRealReadonlyOptions & {
    targetUrl?: string;
    waitForContinue: (message: string) => Promise<void>;
  },
): Promise<AlibabaProductDraftLearningReport> {
  const profileId = options.profileId ?? DEFAULT_ALIBABA_PROFILE_ID;
  const targetUrl = options.targetUrl ?? "https://post.alibaba.com/product/easyListing.htm?from=en";
  const session = await launchBrowserSession({
    executablePath: config.browser.executablePath,
    channel: config.browser.channel,
    headless: false,
    slowMoMs: config.browser.slowMoMs,
    timeoutMs: config.browser.timeoutMs,
    profilesDir: config.browser.profilesDir,
    defaultProfileId: config.browser.defaultProfileId,
    defaultAccountId: config.browser.defaultAccountId,
    persistProfile: true,
    reuseCookies: true,
    storageStatePath: config.browser.storageStatePath,
    sessionConfig: {
      profileId,
      accountId: options.accountId,
      persistProfile: true,
      reuseCookies: true,
    },
  });

  try {
    const page = session.page;
    await page.goto(targetUrl, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(6000);
    await page.locator("button").filter({ hasText: "发布类似" }).first().click({ force: true }).catch(() => undefined);
    await page.waitForTimeout(3000);

    const entryProbe = await captureProbe(page, config.app.reportsDir, `alibaba-product-draft-learning-entry-${Date.now()}`);

    await options.waitForContinue(
      "发布类似弹窗已打开。请手动选中一条已有商品，并点击底部“确定”进入复制后的商品表单。完成后按 Enter 继续。",
    );

    await page.waitForTimeout(2500);
    const draftFormProbe = await captureProbe(
      page,
      config.app.reportsDir,
      `alibaba-product-draft-learning-form-${Date.now()}`,
    );

    await options.waitForContinue(
      "现在请你在商品表单里手动执行“保存草稿/保存”。不要提交上架。看到保存成功后，按 Enter 继续。",
    );

    await page.waitForTimeout(2500);
    const saveProbe = await captureProbe(page, config.app.reportsDir, `alibaba-product-draft-learning-save-${Date.now()}`);

    return {
      generatedAt: new Date().toISOString(),
      profileId,
      accountId: options.accountId,
      targetUrl,
      entryProbe,
      draftFormProbe,
      saveProbe,
      entryCapability: {
        publishSimilarVisible: entryProbe.buttons.some((text) => text.includes("发布类似")),
        popupTitleVisible:
          entryProbe.notices.some((text) => text.includes("选择产品")) || entryProbe.bodyPreview.includes("选择产品"),
      },
      businessMeaning:
        "已完成商品发布草稿学习链路验证：从商品发布入口进入“发布类似”，复制已有商品进入表单，并人工保存草稿成功，未执行上架。",
      readonlyBoundary:
        "本链路用于学习和验证商品草稿保存流程，不执行提交上架，不做真实发布。",
    };
  } finally {
    await session.close().catch(() => undefined);
  }
}

export async function writeAlibabaProductDraftLearningReport(
  reportsDir: string,
  report: AlibabaProductDraftLearningReport,
): Promise<{ jsonPath: string; markdownPath: string; latestJsonPath: string }> {
  await ensureReportsDir(reportsDir);
  const stamp = Date.now();
  const jsonPath = path.join(reportsDir, `alibaba-product-draft-learning-${stamp}.json`);
  const markdownPath = path.join(reportsDir, `alibaba-product-draft-learning-${stamp}.md`);
  const latestJsonPath = path.join(reportsDir, "alibaba-product-draft-learning-latest.json");

  await fs.writeFile(jsonPath, JSON.stringify(report, null, 2), "utf8");
  await fs.writeFile(latestJsonPath, JSON.stringify(report, null, 2), "utf8");
  await fs.writeFile(
    markdownPath,
    [
      "# Alibaba Product Draft Learning",
      "",
      `- generatedAt: ${report.generatedAt}`,
      `- targetUrl: ${report.targetUrl}`,
      `- businessMeaning: ${report.businessMeaning}`,
      `- readonlyBoundary: ${report.readonlyBoundary}`,
      "",
      "## Entry Capability",
      `- publishSimilarVisible: ${report.entryCapability.publishSimilarVisible}`,
      `- popupTitleVisible: ${report.entryCapability.popupTitleVisible}`,
      "",
      "## Entry Probe",
      `- url: ${report.entryProbe.url}`,
      `- title: ${report.entryProbe.title}`,
      `- saveButtons: ${report.entryProbe.saveButtonTexts.join(" | ") || "n/a"}`,
      `- requiredFieldHints: ${report.entryProbe.requiredFieldHints.join(" | ") || "n/a"}`,
      `- notices: ${report.entryProbe.notices.join(" | ") || "n/a"}`,
      "",
      "## Draft Form Probe",
      `- url: ${report.draftFormProbe.url}`,
      `- title: ${report.draftFormProbe.title}`,
      `- saveButtons: ${report.draftFormProbe.saveButtonTexts.join(" | ") || "n/a"}`,
      `- requiredFieldHints: ${report.draftFormProbe.requiredFieldHints.join(" | ") || "n/a"}`,
      `- notices: ${report.draftFormProbe.notices.join(" | ") || "n/a"}`,
      "",
      "## Save Probe",
      `- url: ${report.saveProbe.url}`,
      `- title: ${report.saveProbe.title}`,
      `- saveButtons: ${report.saveProbe.saveButtonTexts.join(" | ") || "n/a"}`,
      `- requiredFieldHints: ${report.saveProbe.requiredFieldHints.join(" | ") || "n/a"}`,
      `- notices: ${report.saveProbe.notices.join(" | ") || "n/a"}`,
    ].join("\n"),
    "utf8",
  );

  return { jsonPath, markdownPath, latestJsonPath };
}
