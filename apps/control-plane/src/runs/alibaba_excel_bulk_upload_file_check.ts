import path from "node:path";
import { promises as fs } from "node:fs";
import { spawn } from "node:child_process";

import { launchBrowserSession } from "@browser-brain/browser-worker";
import type { BrainConfig } from "@browser-brain/shared";

import {
  DEFAULT_ALIBABA_BULK_UPLOAD_URL,
  type AlibabaExcelBulkUploadLearningProbe,
} from "./alibaba_excel_bulk_upload_learning";
import { DEFAULT_ALIBABA_PROFILE_ID, type AlibabaRealReadonlyOptions } from "./alibaba_real_readonly";

function normalizeText(value: string | null | undefined): string {
  return (value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

async function ensureDir(dirPath: string) {
  await fs.mkdir(dirPath, { recursive: true });
}

async function captureProbe(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  reportsDir: string,
  basename: string,
): Promise<AlibabaExcelBulkUploadLearningProbe> {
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

function runPython(command: string) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn("python", ["-c", command], {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });

    let stderr = "";
    child.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(stderr || `python exited with code ${code}`));
    });
  });
}

async function createTestExcelFile(tmpDir: string) {
  await ensureDir(tmpDir);
  const filePath = path.join(tmpDir, "alibaba-bulk-upload-test.xlsx");
  const python = [
    "from openpyxl import Workbook",
    "from pathlib import Path",
    `path = Path(r'''${filePath}''')`,
    "path.parent.mkdir(parents=True, exist_ok=True)",
    "wb = Workbook()",
    "ws = wb.active",
    "ws.title = 'Products'",
    "ws['A1'] = 'Test Product Name'",
    "ws['B1'] = 'Test SKU'",
    "ws['C1'] = 'US $9.90 / Piece'",
    "ws['D1'] = 'James wu'",
    "ws['E1'] = 'Non-destructive check only'",
    "wb.save(path)",
  ].join(";");
  await runPython(python);
  return filePath;
}

async function gotoWithRetry(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  url: string,
  attempts = 3,
) {
  let lastError: unknown;
  for (let i = 0; i < attempts; i += 1) {
    try {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
      return;
    } catch (error) {
      lastError = error;
      await page.waitForTimeout(2000);
    }
  }
  throw lastError;
}

async function clickButtonByText(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  text: string,
) {
  const position = await page.evaluate((targetText) => {
    const target = Array.from(document.querySelectorAll("button, [role='button'], .next-btn")).find((element) =>
      String((element as HTMLElement).innerText ?? "")
        .replace(/\u00a0/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .includes(targetText),
    ) as HTMLElement | undefined;
    if (!target) {
      return null;
    }
    const rect = target.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  }, text);

  if (!position) {
    return false;
  }

  await page.mouse.click(position.x, position.y);
  return true;
}

export interface AlibabaExcelBulkUploadFileCheckReport {
  generatedAt: string;
  profileId: string;
  accountId?: string;
  bulkUploadUrl: string;
  testExcelPath: string;
  entryProbe: AlibabaExcelBulkUploadLearningProbe;
  resultProbe: AlibabaExcelBulkUploadLearningProbe;
  categorySelection: {
    dialogOpened: boolean;
    categoryFrameFound: boolean;
    selectedCategory: string | null;
    confirmed: boolean;
  };
  uploadCheck: {
    fileAttached: boolean;
    agreementChecked: boolean;
    checkTriggered: boolean;
    detectionRecordVisible: boolean;
    feedbackLines: string[];
  };
  businessMeaning: string;
  readonlyBoundary: string;
}

export async function runAlibabaExcelBulkUploadFileCheck(
  config: BrainConfig,
  options: AlibabaRealReadonlyOptions & {
    targetUrl?: string;
  } = {},
): Promise<AlibabaExcelBulkUploadFileCheckReport> {
  const profileId = options.profileId ?? DEFAULT_ALIBABA_PROFILE_ID;
  const bulkUploadUrl = options.targetUrl ?? DEFAULT_ALIBABA_BULK_UPLOAD_URL;
  const tmpDir = path.join(config.app.rootDir, "tmp");
  const testExcelPath = await createTestExcelFile(tmpDir);

  const session = await launchBrowserSession({
    executablePath: config.browser.executablePath,
    channel: config.browser.channel,
    headless: false,
    slowMoMs: config.browser.slowMoMs,
    timeoutMs: 60000,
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
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoWithRetry(page, bulkUploadUrl);
    await page.waitForTimeout(3000);

    const entryProbe = await captureProbe(
      page,
      config.app.reportsDir,
      `alibaba-excel-bulk-upload-file-check-entry-${Date.now()}`,
    );

    const dialogOpened = await clickButtonByText(page, "选择类目");
    let categoryFrameFound = false;
    let selectedCategory: string | null = null;
    let confirmed = false;

    if (dialogOpened) {
      const iframeElement = await page.waitForSelector("iframe[name='category']", { timeout: 10000 }).catch(() => null);
      if (iframeElement) {
        const frame = await iframeElement.contentFrame();
        if (frame) {
          categoryFrameFound = true;
          await frame.waitForTimeout(1200);
          const firstCategory = frame.locator(".category-list li").first();
          if ((await firstCategory.count()) > 0) {
            await firstCategory.waitFor({ state: "visible", timeout: 10000 }).catch(() => undefined);
            const candidateText = normalizeText(await firstCategory.innerText().catch(() => ""));
            await firstCategory.click().catch(() => undefined);
            await frame.waitForTimeout(800);
            const selectedClass = await firstCategory.getAttribute("class").catch(() => "");
            if ((selectedClass ?? "").includes("selected")) {
              selectedCategory = candidateText;
            }
          }
        }
      }

      if (selectedCategory) {
        confirmed = await clickButtonByText(page, "确定");
        await page.waitForTimeout(2500);
      }
    }

    await page.locator("input[type=file]").first().setInputFiles(testExcelPath);
    await page.waitForTimeout(1200);

    const agreementControl = page.locator(".next-checkbox").first();
    const agreementCheckedBefore = await agreementControl.getAttribute("class").catch(() => "");
    await agreementControl.click().catch(() => undefined);
    await page.waitForTimeout(600);
    const agreementCheckedAfter = await agreementControl.getAttribute("class").catch(() => "");
    const agreementChecked =
      (agreementCheckedBefore?.includes("checked") ?? false) || (agreementCheckedAfter?.includes("checked") ?? false);

    const checkTriggered = await clickButtonByText(page, "检查文件");
    await page.waitForTimeout(10000);

    const resultProbe = await captureProbe(
      page,
      config.app.reportsDir,
      `alibaba-excel-bulk-upload-file-check-result-${Date.now()}`,
    );

    const detectionRecordVisible = /检测记录|上传成功|进入草稿箱|上传失败/.test(resultProbe.bodyPreview);
    const feedbackLines = resultProbe.bodyPreview
      .split(/(?<=[。；])/)
      .map((line) => normalizeText(line))
      .filter((line) => /检测记录|上传成功|进入草稿箱|上传失败|草稿|文件|模板|类目|规则/.test(line))
      .slice(0, 20);

    return {
      generatedAt: new Date().toISOString(),
      profileId,
      accountId: options.accountId,
      bulkUploadUrl,
      testExcelPath,
      entryProbe,
      resultProbe,
      categorySelection: {
        dialogOpened,
        categoryFrameFound,
        selectedCategory,
        confirmed,
      },
      uploadCheck: {
        fileAttached: resultProbe.bodyPreview.includes(path.basename(testExcelPath)),
        agreementChecked,
        checkTriggered,
        detectionRecordVisible,
        feedbackLines,
      },
      businessMeaning:
        "已完成阿里 Excel 批量发品测试文件生成与检查文件链路验证：自动生成测试 Excel、进入批量上传页、尝试选择类目、上传文件并触发检查文件，只记录检测反馈，不执行确认上传。",
      readonlyBoundary:
        "本链路只用于非破坏式批量发品学习与文件检测，不点击确认上传，不执行正式发布，不触发上架。",
    };
  } finally {
    await session.close().catch(() => undefined);
  }
}

export async function writeAlibabaExcelBulkUploadFileCheckReport(
  reportsDir: string,
  report: AlibabaExcelBulkUploadFileCheckReport,
) {
  await ensureDir(reportsDir);
  const stamp = Date.now();
  const jsonPath = path.join(reportsDir, `alibaba-excel-bulk-upload-file-check-${stamp}.json`);
  const markdownPath = path.join(reportsDir, `alibaba-excel-bulk-upload-file-check-${stamp}.md`);
  const latestJsonPath = path.join(reportsDir, "alibaba-excel-bulk-upload-file-check-latest.json");

  await fs.writeFile(jsonPath, JSON.stringify(report, null, 2), "utf8");
  await fs.writeFile(latestJsonPath, JSON.stringify(report, null, 2), "utf8");
  await fs.writeFile(
    markdownPath,
    [
      "# Alibaba Excel Bulk Upload File Check",
      "",
      `- generatedAt: ${report.generatedAt}`,
      `- bulkUploadUrl: ${report.bulkUploadUrl}`,
      `- testExcelPath: ${report.testExcelPath}`,
      `- businessMeaning: ${report.businessMeaning}`,
      `- readonlyBoundary: ${report.readonlyBoundary}`,
      "",
      "## Category Selection",
      `- dialogOpened: ${report.categorySelection.dialogOpened}`,
      `- categoryFrameFound: ${report.categorySelection.categoryFrameFound}`,
      `- selectedCategory: ${report.categorySelection.selectedCategory ?? "n/a"}`,
      `- confirmed: ${report.categorySelection.confirmed}`,
      "",
      "## Upload Check",
      `- fileAttached: ${report.uploadCheck.fileAttached}`,
      `- agreementChecked: ${report.uploadCheck.agreementChecked}`,
      `- checkTriggered: ${report.uploadCheck.checkTriggered}`,
      `- detectionRecordVisible: ${report.uploadCheck.detectionRecordVisible}`,
      ...report.uploadCheck.feedbackLines.map((line) => `- ${line}`),
    ].join("\n"),
    "utf8",
  );

  return { jsonPath, markdownPath, latestJsonPath };
}
