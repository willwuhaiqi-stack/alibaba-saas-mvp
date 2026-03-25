import path from "node:path";
import { promises as fs } from "node:fs";

import { launchBrowserSession } from "@browser-brain/browser-worker";
import type { BrainConfig } from "@browser-brain/shared";

import { DEFAULT_ALIBABA_PROFILE_ID, type AlibabaRealReadonlyOptions } from "./alibaba_real_readonly";

export const DEFAULT_ALIBABA_BULK_UPLOAD_URL = "https://post.alibaba.com/product/management/bulkUpload.htm";
export const DEFAULT_ALIBABA_BULK_UPLOAD_TUTORIAL_URL =
  "https://so.alibaba.com/s/cgs/category?categoryId=1000084539&questionId=1000130720&spm=a2700.bulkUpload.0.0.2f6a3e5fSCAtNI&pageId=127&category=1000084539&knowledge=1000130720&language=zh#%E4%BA%8C%E3%80%81%E9%80%9A%E8%BF%87Excel%E6%89%B9%E9%87%8F%E4%B8%8A%E4%BC%A0%E5%A4%9A%E4%B8%AA%E4%BA%A7%E5%93%81";

export interface AlibabaExcelBulkUploadLearningProbe {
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

export interface AlibabaExcelBulkUploadLearningReport {
  generatedAt: string;
  profileId: string;
  accountId?: string;
  bulkUploadUrl: string;
  tutorialUrl: string;
  bulkUploadProbe: AlibabaExcelBulkUploadLearningProbe;
  tutorialProbe: AlibabaExcelBulkUploadLearningProbe;
  capability: {
    excelUploadEntryVisible: boolean;
    fileInputVisible: boolean;
    downloadTemplateVisible: boolean;
    checkFileVisible: boolean;
    confirmUploadVisible: boolean;
    uploadHistoryVisible: boolean;
  };
  learningSummary: {
    entry: string[];
    template: string[];
    requiredFields: string[];
    fileCheck: string[];
    feedback: string[];
    draftPath: string[];
  };
  businessMeaning: string;
  readonlyBoundary: string;
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

function extractTutorialKnowledgeLines(body: string) {
  const lines = body
    .replace(/([。；])/g, "$1\n")
    .replace(/(路径\d+：|Step\d+|注意：|字段介绍：|●|○)/g, "\n$1")
    .split(/\r?\n/)
    .map((line) => normalizeText(line))
    .filter(Boolean);

  const pick = (patterns: RegExp[]) =>
    unique(
      lines.filter((line) =>
        patterns.some((pattern) => pattern.test(line)),
      ),
    ).slice(0, 20);

  return {
    entry: pick([/路径1|路径2|批量上传|Excel发品|批量发品/i]),
    template: pick([/下载模板|模板|Excel模板|必读填写帮助文档|Valid Values/i]),
    requiredFields: pick([/必填字段|必填|库存|物流信息|发货期|运费模版|物流属性|类目/i]),
    fileCheck: pick([/检查文件|检测记录|导入文件|不会直接将商品发布至线上/i]),
    feedback: pick([/上传成功|进入草稿箱|上传失败|查看详情|失败原因|质量分/i]),
    draftPath: pick([/草稿箱|存储到草稿箱|进入草稿箱/i]),
  };
}

async function ensureReportsDir(reportsDir: string) {
  await fs.mkdir(reportsDir, { recursive: true });
}

async function captureProbe(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  reportsDir: string,
  basename: string,
): Promise<AlibabaExcelBulkUploadLearningProbe> {
  await ensureReportsDir(reportsDir);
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
  const inputs = [];
  for (const handle of inputHandles.slice(0, 200)) {
    const [tagName, type, name, placeholder, accept] = await Promise.all([
      handle.evaluate((node) => (node as Element).tagName.toLowerCase()).catch(() => "input"),
      handle.getAttribute("type"),
      handle.getAttribute("name"),
      handle.getAttribute("placeholder"),
      handle.getAttribute("accept"),
    ]);
    inputs.push({
      tag: tagName,
      type,
      name,
      placeholder,
      accept,
    });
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

export async function collectAlibabaExcelBulkUploadLearning(
  config: BrainConfig,
  options: AlibabaRealReadonlyOptions & {
    targetUrl?: string;
    tutorialUrl?: string;
  } = {},
): Promise<AlibabaExcelBulkUploadLearningReport> {
  const profileId = options.profileId ?? DEFAULT_ALIBABA_PROFILE_ID;
  const bulkUploadUrl = options.targetUrl ?? DEFAULT_ALIBABA_BULK_UPLOAD_URL;
  const tutorialUrl = options.tutorialUrl ?? DEFAULT_ALIBABA_BULK_UPLOAD_TUTORIAL_URL;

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
    const bulkPage = session.page;
    await bulkPage.goto(bulkUploadUrl, { waitUntil: "domcontentloaded" });
    await bulkPage.waitForTimeout(5000);
    const bulkUploadProbe = await captureProbe(
      bulkPage,
      config.app.reportsDir,
      `alibaba-excel-bulk-upload-entry-${Date.now()}`,
    );

    const tutorialPage = await bulkPage.context().newPage();
    await tutorialPage.goto(tutorialUrl, { waitUntil: "domcontentloaded" });
    await tutorialPage.waitForTimeout(2500);
    const tutorialProbe = await captureProbe(
      tutorialPage,
      config.app.reportsDir,
      `alibaba-excel-bulk-upload-tutorial-${Date.now()}`,
    );
    await tutorialPage.close().catch(() => undefined);

    const knowledge = extractTutorialKnowledgeLines(tutorialProbe.bodyPreview);
    const visibleTexts = [
      ...bulkUploadProbe.buttons,
      ...bulkUploadProbe.links,
      ...bulkUploadProbe.labels,
      bulkUploadProbe.bodyPreview,
    ].join("\n");

    const capability = {
      excelUploadEntryVisible: /Excel发品|批量发品|批量上传/i.test(visibleTexts),
      fileInputVisible: bulkUploadProbe.inputs.some((input) => input.type === "file" || /xlsx|xls|csv/i.test(input.accept ?? "")),
      downloadTemplateVisible: /下载模板|模板/i.test(visibleTexts) || knowledge.template.length > 0,
      checkFileVisible: /检查文件/i.test(visibleTexts) || knowledge.fileCheck.some((line) => line.includes("检查文件")),
      confirmUploadVisible: /确认上传|上传产品|导入文件/i.test(visibleTexts),
      uploadHistoryVisible: /上传历史|检测记录/i.test(visibleTexts),
    };

    return {
      generatedAt: new Date().toISOString(),
      profileId,
      accountId: options.accountId,
      bulkUploadUrl,
      tutorialUrl,
      bulkUploadProbe,
      tutorialProbe,
      capability,
      learningSummary: {
        entry: knowledge.entry,
        template: knowledge.template,
        requiredFields: knowledge.requiredFields,
        fileCheck: knowledge.fileCheck,
        feedback: knowledge.feedback,
        draftPath: knowledge.draftPath,
      },
      businessMeaning:
        "已完成阿里 Excel 批量发品非破坏式学习：确认了批量发品入口、模板下载/帮助文档、必填字段规则、检查文件路径、上传反馈和草稿箱路径，当前未执行正式上传。",
      readonlyBoundary:
        "本链路只用于学习和记录阿里批量发品能力，不执行确认上传，不导入真实商品，不触发正式发布。",
    };
  } finally {
    await session.close().catch(() => undefined);
  }
}

export async function writeAlibabaExcelBulkUploadLearningReport(
  reportsDir: string,
  report: AlibabaExcelBulkUploadLearningReport,
): Promise<{ jsonPath: string; markdownPath: string; latestJsonPath: string }> {
  await ensureReportsDir(reportsDir);
  const stamp = Date.now();
  const jsonPath = path.join(reportsDir, `alibaba-excel-bulk-upload-learning-${stamp}.json`);
  const markdownPath = path.join(reportsDir, `alibaba-excel-bulk-upload-learning-${stamp}.md`);
  const latestJsonPath = path.join(reportsDir, "alibaba-excel-bulk-upload-learning-latest.json");

  await fs.writeFile(jsonPath, JSON.stringify(report, null, 2), "utf8");
  await fs.writeFile(latestJsonPath, JSON.stringify(report, null, 2), "utf8");
  await fs.writeFile(
    markdownPath,
    [
      "# Alibaba Excel Bulk Upload Learning",
      "",
      `- generatedAt: ${report.generatedAt}`,
      `- bulkUploadUrl: ${report.bulkUploadUrl}`,
      `- tutorialUrl: ${report.tutorialUrl}`,
      `- businessMeaning: ${report.businessMeaning}`,
      `- readonlyBoundary: ${report.readonlyBoundary}`,
      "",
      "## Capability",
      `- excelUploadEntryVisible: ${report.capability.excelUploadEntryVisible}`,
      `- fileInputVisible: ${report.capability.fileInputVisible}`,
      `- downloadTemplateVisible: ${report.capability.downloadTemplateVisible}`,
      `- checkFileVisible: ${report.capability.checkFileVisible}`,
      `- confirmUploadVisible: ${report.capability.confirmUploadVisible}`,
      `- uploadHistoryVisible: ${report.capability.uploadHistoryVisible}`,
      "",
      "## Entry",
      ...report.learningSummary.entry.map((line) => `- ${line}`),
      "",
      "## Template",
      ...report.learningSummary.template.map((line) => `- ${line}`),
      "",
      "## Required Fields",
      ...report.learningSummary.requiredFields.map((line) => `- ${line}`),
      "",
      "## File Check",
      ...report.learningSummary.fileCheck.map((line) => `- ${line}`),
      "",
      "## Feedback",
      ...report.learningSummary.feedback.map((line) => `- ${line}`),
      "",
      "## Draft Path",
      ...report.learningSummary.draftPath.map((line) => `- ${line}`),
    ].join("\n"),
    "utf8",
  );

  return { jsonPath, markdownPath, latestJsonPath };
}
