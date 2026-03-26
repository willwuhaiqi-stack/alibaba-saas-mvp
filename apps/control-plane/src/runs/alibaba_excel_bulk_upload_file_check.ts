import path from "node:path";
import { promises as fs } from "node:fs";
import { spawn } from "node:child_process";

import { launchBrowserSession } from "@browser-brain/browser-worker";
import type { BrainConfig } from "@browser-brain/shared";

import {
  DEFAULT_ALIBABA_BULK_UPLOAD_URL,
  type AlibabaExcelBulkUploadLearningProbe,
} from "./alibaba_excel_bulk_upload_learning";
import { runAlibabaBulkUploadPrecheck, type AlibabaBulkUploadPrecheckResult } from "./alibaba_bulk_upload_precheck";
import {
  resolveAlibabaStoreKey,
  resolveBulkPriceFromStoreConfig,
  upsertAlibabaStoreBulkUploadConfig,
  type AlibabaStoreBulkUploadConfig,
} from "./alibaba_bulk_upload_store_config";
import {
  buildAlibabaBulkUploadTemplateProfile,
  upsertAlibabaBulkUploadTemplateProfile,
} from "./alibaba_bulk_upload_template_profile";
import { collectAlibabaPublishSupportSources, type AlibabaPublishSupportSourcesReport } from "./alibaba_publish_support_sources";
import { DEFAULT_ALIBABA_PROFILE_ID, type AlibabaRealReadonlyOptions } from "./alibaba_real_readonly";
import { inspectFormFieldState, type FormFieldState } from "./probes/form_state_probe";
import { captureFirstMatchingNetworkResponse, type NetworkProbeExchange, captureMatchingNetworkExchanges } from "./probes/network_probe";
import { capturePageProbe } from "./probes/page_probe";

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

function resolveBulkPriceUsd(): string {
  const raw = process.env.ALIBABA_BULK_PRICE_USD?.trim();
  const parsed = raw ? Number(raw) : 300.88;
  if (!Number.isFinite(parsed) || parsed < 300.88) {
    return "300.88";
  }
  return parsed.toFixed(2);
}

function pickPreferredShippingTemplateId(supportSources: AlibabaPublishSupportSourcesReport) {
  return supportSources.freightTemplates.apiTemplateIds[0] ?? supportSources.freightTemplates.templateIds[0] ?? null;
}

function pickPreferredLogisticsProperty(
  supportSources: AlibabaPublishSupportSourcesReport,
  runtimeOptions: string[],
): string {
  const options = runtimeOptions.length > 0
    ? runtimeOptions
    : supportSources.publishForm.logisticsProperty?.options.map((item) => item.text).filter(Boolean) ?? [];
  return options.find((item) => item === "鏅揣")
    ?? options.find((item) => item.includes("鏅揣"))
    ?? options[0]
    ?? "鏅揣";
}

async function createOfficialTemplateFilledFile(
  tmpDir: string,
  supportSources: AlibabaPublishSupportSourcesReport,
  input: {
    logisticsProperty: string;
    shippingTemplateId: string | null;
    bulkPriceUsd: number;
  },
) {
  await ensureDir(tmpDir);
  const templatePath = supportSources.templateMetadata.templatePath;
  const uniqueSuffix = Date.now();
  const filePath = path.join(tmpDir, `alibaba-official-template-filled-logistics-${uniqueSuffix}.xlsx`);
  const imageUrls = supportSources.imageBank.assets
    .map((asset) => asset.imageUrl ?? "")
    .filter((item): item is string => Boolean(item));
  const imageUrl = imageUrls[0] ?? "";
  const distinctDetailImages = imageUrls.filter((item) => item && item !== imageUrl);
  const detailImagesPool = distinctDetailImages.length > 0 ? distinctDetailImages : imageUrls;
  const detailImage160 = detailImagesPool[0] ?? imageUrl;
  const detailImage200 = detailImagesPool[1] ?? detailImage160;
  const detailImage300 = detailImagesPool[2] ?? detailImage200;
  const detailImage350 = detailImagesPool[3] ?? detailImage300;
  const shippingTemplateId = input.shippingTemplateId ?? "";
  const bulkPriceUsd = input.bulkPriceUsd.toFixed(2);
  const python = [
    "from openpyxl import load_workbook",
    "from pathlib import Path",
    `template_path = Path(r'''${templatePath}''')`,
    `file_path = Path(r'''${filePath}''')`,
    `logistics_property = r'''${input.logisticsProperty}'''`,
    `image_url = r'''${imageUrl}'''`,
    `detail_image_160 = r'''${detailImage160}'''`,
    `detail_image_200 = r'''${detailImage200}'''`,
    `detail_image_300 = r'''${detailImage300}'''`,
    `detail_image_350 = r'''${detailImage350}'''`,
    `shipping_template_id = r'''${shippingTemplateId}'''`,
    "wb = load_workbook(template_path)",
    "ws = wb['Template']",
    "hidden = wb['Template_hide']",
    "keys = [hidden.cell(row=3, column=i).value for i in range(1, hidden.max_column + 1)]",
    "index = {str(key): idx for idx, key in enumerate(keys, start=1) if key}",
    "row = 4",
    "values = {",
    `  'productTitle': 'Antique Bronzed Sculpture Circle Iron Art Sculpture Home Decoration TEST DRAFT ${uniqueSuffix}',`,
    "  'scImages.0': image_url,",
    "  'detailImage.160': detail_image_160,",
    "  'detailImage.200': detail_image_200,",
    "  'detailImage.300': detail_image_300,",
    "  'detailImage.350': detail_image_350,",
    "  'textDesc': 'Handcrafted bronze-style metal home decoration for draft import testing.',",
    "  'companyDesc': 'Draft-only import test for Alibaba seller backend. Do not publish.',",
    `  'price': '${bulkPriceUsd}',`,
    "  'marketMinOrderQuantity': '10',",
    "  'priceUnit': '92',",
    "  'ladderPrice.quantity.0': '10',",
    `  'ladderPrice.price.0': '${bulkPriceUsd}',`,
    "  'ladderPeriod.quantity.0': '10',",
    "  'ladderPeriod.day.0': '15',",
    "  'shippingTemplateId': shipping_template_id,",
    "  'logisticsProperty': logistics_property,",
    "}",
    "for key, value in values.items():",
    "    col = index.get(key)",
    "    if not col:",
    "        continue",
    "    ws.cell(row=row, column=col).value = value",
    "wb.save(file_path)",
  ].join("\n");
  await runPython(python);
  return {
    filePath,
    shippingTemplateId,
    logisticsProperty: input.logisticsProperty,
    imageUrl,
    uniqueSuffix: String(uniqueSuffix),
  };
}

async function readLogisticsPropertyOptionsFromPublishPage(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
) {
  await gotoWithRetry(page, "https://post.alibaba.com/product/publish.htm?itemId=1600070702670");
  await page.waitForTimeout(10000);
  const trigger = page.locator("#logisticsProperty button").first();
  if ((await trigger.count()) === 0) {
    return [] as string[];
  }
  await trigger.click({ force: true });
  await page.waitForTimeout(2500);
  const values = await page
    .evaluate(() => {
      const normalize = (value: string | null | undefined) => String(value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
      const dialog = document.querySelector(".product-attr-dialog") as HTMLElement | null;
      if (!dialog) {
        return [];
      }
      return Array.from(dialog.querySelectorAll(".tagWrapper .tag, .tagWrapper span"))
        .map((element) => normalize((element as HTMLElement).innerText))
        .filter(Boolean)
        .filter((item) => item !== "取消" && item !== "确认" && item !== "商品物流属性")
        .filter((item) => !item.startsWith("提示"));
    })
    .catch(() => [] as string[]);
  await page.keyboard.press("Escape").catch(() => undefined);
  await page.waitForTimeout(500);
  return [...new Set(values)];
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

async function openCategoryDialog(page: Awaited<ReturnType<typeof launchBrowserSession>>["page"]) {
  const trigger = page.locator("button.next-btn").nth(0);
  if ((await trigger.count()) === 0) {
    return false;
  }
  await trigger.click({ force: true });
  return await page
    .waitForSelector("iframe[name='category']", { timeout: 15000 })
    .then(() => true)
    .catch(() => false);
}

async function selectFirstCategory(page: Awaited<ReturnType<typeof launchBrowserSession>>["page"]) {
  const iframeElement = await page.waitForSelector("iframe[name='category']", { timeout: 15000 }).catch(() => null);
  if (!iframeElement) {
    return {
      categoryFrameFound: false,
      selectedCategory: null as string | null,
      selectedCategoryId: null as string | null,
      confirmReady: false,
    };
  }

  const frame = await iframeElement.contentFrame();
  if (!frame) {
    return {
      categoryFrameFound: false,
      selectedCategory: null as string | null,
      selectedCategoryId: null as string | null,
      confirmReady: false,
    };
  }

  await frame.waitForTimeout(1200);
  await frame.waitForSelector(".category-list li", { timeout: 15000 }).catch(() => null);
  const firstCategory = frame.locator(".category-list li").first();
  if ((await firstCategory.count()) === 0) {
    return { categoryFrameFound: true, selectedCategory: null, selectedCategoryId: null, confirmReady: false };
  }

  let selectedCategory: string | null = null;
  let selectedCategoryId: string | null = null;
  let confirmReady = false;
  for (let attempt = 0; attempt < 5 && !confirmReady; attempt += 1) {
    await firstCategory.click({ force: true }).catch(() => undefined);
    await frame.waitForTimeout(400);
    const selection = await frame.evaluate(() => {
      const selected = document.querySelector(".category-list li.selected") as HTMLElement | null;
      if (!selected) {
        return { text: null, id: null };
      }
      const id =
        selected.getAttribute("data-id") ||
        selected.getAttribute("cateid") ||
        selected.getAttribute("categoryid") ||
        selected.getAttribute("id") ||
        null;
      return {
        text: String(selected.innerText || "").replace(/\s+/g, " ").trim() || null,
        id: id ? String(id).trim() : null,
      };
    });
    selectedCategory = selection.text;
    selectedCategoryId = selection.id;
    confirmReady = await page
      .waitForFunction(
        () => {
          const button = document.querySelector(".next-dialog-footer button.next-btn-primary") as HTMLButtonElement | null;
          return Boolean(button && !button.disabled);
        },
        { timeout: 1500 },
      )
      .then(() => true)
      .catch(() => false);
    if (confirmReady) {
      break;
    }
    await frame.evaluate(() => {
      const first = document.querySelector(".category-list li") as HTMLElement | null;
      if (!first) {
        return;
      }
      first.click();
    });
    await frame.waitForTimeout(400);
    const selectionRetry = await frame.evaluate(() => {
      const selected = document.querySelector(".category-list li.selected") as HTMLElement | null;
      if (!selected) {
        return { text: null, id: null };
      }
      const id =
        selected.getAttribute("data-id") ||
        selected.getAttribute("cateid") ||
        selected.getAttribute("categoryid") ||
        selected.getAttribute("id") ||
        null;
      return {
        text: String(selected.innerText || "").replace(/\s+/g, " ").trim() || null,
        id: id ? String(id).trim() : null,
      };
    });
    selectedCategory = selectionRetry.text;
    selectedCategoryId = selectionRetry.id;
    confirmReady = await page
      .waitForFunction(
        () => {
          const button = document.querySelector(".next-dialog-footer button.next-btn-primary") as HTMLButtonElement | null;
          return Boolean(button && !button.disabled);
        },
        { timeout: 1500 },
      )
      .then(() => true)
      .catch(() => false);
  }

  if (!selectedCategory && confirmReady) {
    selectedCategory = await firstCategory.innerText().then(normalizeText).catch(() => null);
  }

  return { categoryFrameFound: true, selectedCategory, selectedCategoryId, confirmReady };
}

async function confirmCategorySelection(page: Awaited<ReturnType<typeof launchBrowserSession>>["page"]) {
  const confirmButton = page.locator(".next-dialog-footer button.next-btn-primary").first();
  await confirmButton.waitFor({ state: "visible", timeout: 15000 }).catch(() => undefined);
  await page
    .waitForFunction(
      () => {
        const button = document.querySelector(".next-dialog-footer button.next-btn-primary") as HTMLButtonElement | null;
        return Boolean(button && !button.disabled);
      },
      { timeout: 15000 },
    )
    .catch(() => undefined);
  if ((await confirmButton.count()) === 0 || !(await confirmButton.isEnabled().catch(() => false))) {
    return false;
  }
  await confirmButton.click({ force: true });
  return await page
    .waitForSelector("iframe[name='category']", { state: "hidden", timeout: 15000 })
    .then(() => true)
    .catch(() => false);
}

async function checkAgreement(page: Awaited<ReturnType<typeof launchBrowserSession>>["page"]) {
  const checkbox = page.locator(".next-checkbox input").first();
  if ((await checkbox.count()) === 0) {
    return false;
  }
  const checked = await checkbox.isChecked().catch(() => false);
  if (!checked) {
    await checkbox.check({ force: true }).catch(() => undefined);
    await page.waitForTimeout(300);
  }
  return await checkbox.isChecked().catch(() => false);
}

async function attachUploadFile(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  filePath: string,
) {
  const button = page.locator(".compo-upload .next-upload-inner button").first();
  if ((await button.count()) === 0) {
    await page.locator("input[type=file]").first().setInputFiles(filePath);
    return true;
  }
  const chooserPromise = page.waitForEvent("filechooser").catch(() => null);
  await button.click({ force: true }).catch(() => undefined);
  const chooser = await chooserPromise;
  if (chooser) {
    await chooser.setFiles(filePath);
  } else {
    await page.locator("input[type=file]").first().setInputFiles(filePath);
  }
  return true;
}

async function ensureFileAttached(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  fileName: string,
) {
  return await page
    .waitForFunction(
      (targetFileName) => {
        const input = document.querySelector("input[type=file]") as HTMLInputElement | null;
        if (input?.files?.[0]?.name === targetFileName) {
          return true;
        }
        return (document.body.innerText || "").includes(targetFileName);
      },
      fileName,
      { timeout: 15000 },
    )
    .then(() => true)
    .catch(() => false);
}

async function triggerCheckFile(page: Awaited<ReturnType<typeof launchBrowserSession>>["page"]) {
  const button = page.locator('button[successtitle="Pre-screening Complete"]').first();
  if ((await button.count()) === 0) {
    return false;
  }
  await button.click({ force: true });
  return true;
}

async function dismissPreScreeningDialog(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
) {
  const dialogConfirm = page.locator(".next-dialog-footer button.next-btn-primary").last();
  const dialogVisible = await page
    .waitForFunction(
      () => {
        const dialogs = Array.from(document.querySelectorAll(".next-dialog"));
        return dialogs.some((dialog) => {
          const text = (dialog.textContent || "").replace(/\s+/g, " ").trim();
          return text.includes("Pre-screening Complete") || text.includes("商品数据同步中");
        });
      },
      { timeout: 15000 },
    )
    .then(() => true)
    .catch(() => false);
  if (!dialogVisible) {
    return false;
  }
  if ((await dialogConfirm.count()) === 0) {
    return false;
  }
  await dialogConfirm.click({ force: true });
  await page.waitForTimeout(1000);
  return true;
}

async function triggerSubmitUpload(page: Awaited<ReturnType<typeof launchBrowserSession>>["page"]) {
  const selector = '[successtitle="Submit Complete"]';
  const candidates = page.locator(selector);
  const total = await candidates.count();
  if (total === 0) {
    return {
      clicked: false,
      confirmDialogSeen: false,
      confirmDialogClicked: false,
      dialogTexts: [] as string[],
      submitCandidates: [] as Array<{
        index: number;
        tag: string;
        text: string;
        className: string;
        ariaDisabled: string | null;
        disabled: boolean;
        visible: boolean;
      }>,
      clickStrategy: "none" as const,
      attempts: [] as string[],
    };
  }

  const submitCandidates = await page.evaluate((query) => {
    return Array.from(document.querySelectorAll(query)).map((node, index) => {
      const element = node as HTMLElement;
      const button = node as HTMLButtonElement;
      const style = window.getComputedStyle(element);
      const visible = style.display !== "none" && style.visibility !== "hidden" && element.offsetParent !== null;
      return {
        index,
        tag: element.tagName.toLowerCase(),
        text: String(element.innerText || element.textContent || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim(),
        className: String(element.className || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim(),
        ariaDisabled: element.getAttribute("aria-disabled"),
        disabled: Boolean((button as HTMLButtonElement).disabled),
        visible,
      };
    });
  }, selector);

  const attempts: string[] = [];
  const visibleButton = page.locator(`${selector}:visible`).first();
  let clickStrategy: "visible-click" | "fallback-click" | "dom-click" = "visible-click";
  if ((await visibleButton.count()) > 0) {
    await visibleButton.click({ force: true }).catch(() => undefined);
    attempts.push("visible-click");
  } else {
    clickStrategy = "fallback-click";
    const first = candidates.first();
    await first.click({ force: true }).catch(() => undefined);
    attempts.push("fallback-click");
  }
  await page.waitForTimeout(300);
  // Some Alibaba buttons bind to native click handlers on wrapped nodes; fallback to DOM click.
  await page
    .evaluate((query) => {
      const element = document.querySelector(query) as HTMLElement | null;
      if (element) {
        element.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
        element.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true }));
        element.click();
      }
    }, selector)
    .catch(() => undefined);
  attempts.push("dom-click");
  await visibleButton.focus().catch(() => undefined);
  await page.keyboard.press("Enter").catch(() => undefined);
  attempts.push("keyboard-enter");
  clickStrategy = clickStrategy === "visible-click" ? "dom-click" : clickStrategy;

  await page.waitForTimeout(500);
  const dialogTexts = await page
    .evaluate(() => {
      const normalize = (value: string | null | undefined) =>
        String(value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
      return Array.from(document.querySelectorAll(".next-dialog"))
        .map((dialog) => normalize(dialog.textContent))
        .filter(Boolean)
        .slice(0, 5);
    })
    .catch(() => [] as string[]);
  const confirmDialogSeen = dialogTexts.length > 0;
  let confirmDialogClicked = false;
  if (confirmDialogSeen) {
    const confirmButton = page.locator(".next-dialog-footer button.next-btn-primary").last();
    if ((await confirmButton.count()) > 0) {
      const disabled = await confirmButton.isDisabled().catch(() => true);
      if (!disabled) {
        await confirmButton.click({ force: true }).catch(() => undefined);
        confirmDialogClicked = true;
      }
    }
  }
  return {
    clicked: true,
    confirmDialogSeen,
    confirmDialogClicked,
    dialogTexts,
    submitCandidates,
    clickStrategy,
    attempts,
  };
}

async function collectSubmitErrorHints(page: Awaited<ReturnType<typeof launchBrowserSession>>["page"]) {
  return await page
    .evaluate(() => {
      const normalize = (value: string | null | undefined) =>
        String(value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
      const selectors = [
        ".compo-upload.error",
        ".compo-agreement.error",
        ".next-form-item-error",
        ".next-form-item-help",
        ".next-message-content",
      ];
      const values: string[] = [];
      for (const selector of selectors) {
        for (const node of Array.from(document.querySelectorAll(selector))) {
          const text = normalize(node.textContent);
          if (text) {
            values.push(text);
          }
        }
      }
      return values.slice(0, 20);
    })
    .catch(() => [] as string[]);
}

async function captureUploadActionPayload(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  timeoutMs = 15000,
) {
  return new Promise<{ url: string; body: string | null } | null>((resolve) => {
    const timeout = setTimeout(() => {
      page.off("response", onResponse);
      resolve(null);
    }, timeoutMs);

    const onResponse = async (response: { url: () => string; text: () => Promise<string> }) => {
      const url = response.url();
      if (!/asyncOpt\.htm\?optType=/.test(url) || !/(import|submit|upload|batch)/i.test(url)) {
        return;
      }
      clearTimeout(timeout);
      page.off("response", onResponse);
      const body = await response.text().catch(() => null);
      resolve({ url, body });
    };

    page.on("response", onResponse);
  });
}

async function captureAsyncRecordQueryUrlDuring(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  action: () => Promise<void>,
  timeoutMs = 12000,
) {
  let matchedUrl: string | null = null;
  const onResponse = (response: { url: () => string }) => {
    const url = response.url();
    if (!url.includes("asyncOpt.htm?optType=batchFileQueryNewAsyncOpt")) {
      return;
    }
    matchedUrl = url;
  };
  page.on("response", onResponse);
  try {
    await action();
    const startedAt = Date.now();
    while (Date.now() - startedAt <= timeoutMs) {
      if (matchedUrl) {
        break;
      }
      await page.waitForTimeout(300);
    }
    return matchedUrl;
  } finally {
    page.off("response", onResponse);
  }
}

async function fetchAsyncRecordPayload(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  queryUrl: string | null,
) {
  if (!queryUrl) {
    return null;
  }

  const freshUrl = (() => {
    const url = new URL(queryUrl);
    url.searchParams.set("_ts", String(Date.now()));
    url.searchParams.set("_rnd", String(Math.floor(Math.random() * 1_000_000)));
    return url.toString();
  })();

  return await page
    .evaluate(async (url) => {
      const response = await fetch(url, {
        credentials: "include",
        cache: "no-store",
        headers: {
          pragma: "no-cache",
          "cache-control": "no-cache",
        },
      });
      return await response.text();
    }, freshUrl)
    .catch(() => null);
}

function normalizeRecordFileName(value: string | null | undefined) {
  return normalizeText(value).toLowerCase();
}

function normalizeRecordToken(value: string | null | undefined) {
  return normalizeRecordFileName(value).replace(/\.xlsx$/i, "");
}

function parseAsyncRecordRows(payload: string | null) {
  if (!payload) {
    return [];
  }

  try {
    const parsed = JSON.parse(payload) as {
      data?: {
        history?: Array<{
          id?: number;
          loginId?: string;
          gmtCreate?: string;
          status?: string;
          fileName?: string;
          resultStatus?: string;
          resultFilePath?: string;
          failureCount?: number;
          draftCount?: number;
          postCount?: number;
          successCount?: number;
          canImport?: boolean;
        }>;
      };
    };

    return (parsed.data?.history ?? []).map((entry) => ({
      id: entry.id ?? null,
      fileName: entry.fileName ?? null,
      loginId: entry.loginId ?? null,
      gmtCreate: entry.gmtCreate ?? null,
      status: entry.status ?? null,
      resultStatus: entry.resultStatus ?? null,
      resultFilePath: entry.resultFilePath ?? null,
      failureCount: entry.failureCount ?? null,
      draftCount: entry.draftCount ?? null,
      postCount: entry.postCount ?? null,
      successCount: entry.successCount ?? null,
      canImport: entry.canImport ?? null,
    }));
  } catch {
    return [];
  }
}

function findRecordRowByFileName(
  rows: ReturnType<typeof parseAsyncRecordRows>,
  targetFileName: string,
) {
  const normalizedTarget = normalizeRecordFileName(targetFileName);
  const exact = rows.find((row) => normalizeRecordFileName(row.fileName) === normalizedTarget) ?? null;
  if (exact) {
    return exact;
  }

  const token = normalizeRecordToken(targetFileName);
  if (!token) {
    return null;
  }
  const fuzzy = rows.find((row) => normalizeRecordToken(row.fileName).includes(token)) ?? null;
  if (fuzzy) {
    return fuzzy;
  }

  const suffixMatch = token.match(/(\d{8,})$/)?.[1] ?? null;
  if (!suffixMatch) {
    return null;
  }
  return rows.find((row) => normalizeRecordToken(row.fileName).includes(suffixMatch)) ?? null;
}

async function pollAsyncRecordRows(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  queryUrl: string | null,
  targetFileName: string,
  timeoutMs = 180000,
  intervalMs = 5000,
) {
  const startedAt = Date.now();
  let lastPayload: string | null = null;
  let lastRows: ReturnType<typeof parseAsyncRecordRows> = [];
  let matchedRow: ReturnType<typeof findRecordRowByFileName> = null;
  let attempts = 0;

  while (Date.now() - startedAt <= timeoutMs) {
    attempts += 1;
    lastPayload = await fetchAsyncRecordPayload(page, queryUrl);
    lastRows = parseAsyncRecordRows(lastPayload);
    matchedRow = findRecordRowByFileName(lastRows, targetFileName);
    if (matchedRow) {
      break;
    }
    if (attempts % 6 === 0) {
      await page.reload({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => undefined);
      await page.waitForTimeout(3000);
    }
    await page.waitForTimeout(intervalMs);
  }

  return {
    payload: lastPayload,
    rows: lastRows,
    matchedRow,
    attempts,
    exhausted: !matchedRow,
  };
}

async function downloadResultReport(
  resultFilePath: string | null | undefined,
  tmpDir: string,
  basename: string,
) {
  if (!resultFilePath) {
    return null;
  }
  await ensureDir(tmpDir);
  const filePath = path.join(tmpDir, `${basename}.xlsx`);
  const response = await fetch(resultFilePath);
  if (!response.ok) {
    throw new Error(`failed to download result report: ${response.status}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  await fs.writeFile(filePath, buffer);
  return filePath;
}

async function parseResultReport(reportPath: string | null) {
  if (!reportPath) {
    return {
      reportPath: null,
      detailLines: [] as string[],
    };
  }

  const python = [
    "import json",
    "from openpyxl import load_workbook",
    `path = r'''${reportPath}'''`,
    "wb = load_workbook(path, data_only=True)",
    "lines = []",
    "for ws in wb.worksheets:",
    "    for row in ws.iter_rows(values_only=True):",
    "        values = [str(cell).strip() for cell in row if cell is not None and str(cell).strip()]",
    "        if values:",
    "            lines.append(' | '.join(values))",
    "print(json.dumps(lines[:80], ensure_ascii=False))",
  ].join("\n");

  return await new Promise<{ reportPath: string; detailLines: string[] }>((resolve, reject) => {
    const child = spawn("python", ["-c", python], {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += String(chunk);
    });
    child.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(stderr || `python exited with code ${code}`));
        return;
      }
      resolve({
        reportPath,
        detailLines: JSON.parse(stdout || "[]") as string[],
      });
    });
  });
}

export interface AlibabaExcelBulkUploadFileCheckReport {
  generatedAt: string;
  profileId: string;
  accountId?: string;
  bulkUploadUrl: string;
  testExcelPath: string;
  templateMode: "minimal" | "official";
  selectedShippingTemplateId?: string | null;
  selectedLogisticsProperty?: string | null;
  selectedImageUrl?: string | null;
  logisticsPropertyOptions?: string[];
  entryProbe: AlibabaExcelBulkUploadLearningProbe;
  resultProbe: AlibabaExcelBulkUploadLearningProbe;
  categorySelection: {
    dialogOpened: boolean;
    categoryFrameFound: boolean;
    selectedCategory: string | null;
    selectedCategoryId: string | null;
    confirmed: boolean;
  };
  storeConfig: {
    storeKey: string;
    minPriceUsd: number;
    defaultPriceUsd: number;
    shippingTemplateId: string | null;
    logisticsProperty: string | null;
    source: AlibabaStoreBulkUploadConfig["source"];
  } | null;
  templateProfile: {
    categoryId: string;
    categoryLabel: string | null;
    templateVersion: string;
    cachePersisted: boolean;
  } | null;
  uploadCheck: {
    preUploadPrecheck: AlibabaBulkUploadPrecheckResult | null;
    fileAttached: boolean;
    preSubmitValidation: {
      fileAttached: boolean;
      agreementChecked: boolean;
    };
    uploadActionPayload: {
      url: string;
      status: number | null;
      method: string | null;
      requestBody: string | null;
      responseBody: string | null;
    } | null;
    checkNetworkExchanges: NetworkProbeExchange[];
    submitNetworkExchanges: NetworkProbeExchange[];
    submitTrace: {
      clicked: boolean;
      confirmDialogSeen: boolean;
      confirmDialogClicked: boolean;
      dialogTexts: string[];
      submitCandidates: Array<{
        index: number;
        tag: string;
        text: string;
        className: string;
        ariaDisabled: string | null;
        disabled: boolean;
        visible: boolean;
      }>;
      clickStrategy: "none" | "visible-click" | "fallback-click" | "dom-click";
      attempts: string[];
      errorHintsAfterSubmit: string[];
      consoleErrorsAfterSubmit: string[];
    };
    agreementChecked: boolean;
    formState: {
      upload: FormFieldState;
      agreement: FormFieldState;
      submit: FormFieldState;
    };
    checkTriggered: boolean;
    uploadSubmitted: boolean;
    detectionRecordVisible: boolean;
    feedbackLines: string[];
    recordQueryUrl: string | null;
    recordQueryPayload: string | null;
    recordPollingAttempts: number;
    recordPollingExhausted: boolean;
    matchedRecordRow: {
      id: number | null;
      fileName: string | null;
      loginId: string | null;
      gmtCreate: string | null;
      status: string | null;
      resultStatus: string | null;
      resultFilePath: string | null;
      failureCount: number | null;
      draftCount: number | null;
      postCount: number | null;
      successCount: number | null;
      canImport: boolean | null;
    } | null;
    resultReport: {
      reportPath: string | null;
      detailLines: string[];
    };
    uiDetectionRows: Array<{
      fileName: string | null;
      account: string | null;
      uploadTime: string | null;
      status: string | null;
      publishable: number | null;
      draftable: number | null;
      failed: number | null;
      actionText: string | null;
      importEnabled: boolean;
      rawLine: string | null;
    }>;
    uiDetailLines: string[];
    recordRows: Array<{
      id: number | null;
      fileName: string | null;
      loginId: string | null;
      gmtCreate: string | null;
      status: string | null;
      resultStatus: string | null;
      resultFilePath: string | null;
      failureCount: number | null;
      draftCount: number | null;
      postCount: number | null;
      successCount: number | null;
      canImport: boolean | null;
    }>;
  };
  businessMeaning: string;
  readonlyBoundary: string;
}

async function switchToDetectionRecordTab(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
) {
  const switched = await page
    .evaluate(() => {
      const normalize = (value: string | null | undefined) =>
        String(value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
      const tabs = Array.from(document.querySelectorAll(".next-tabs-tab, [role='tab']")) as HTMLElement[];
      if (tabs.length === 0) {
        return false;
      }

      const byMeaning = tabs.find((tab) => {
        const text = normalize(tab.innerText || tab.textContent).toLowerCase();
        return text.includes("检测") || text.includes("record") || text.includes("sync");
      });
      if (byMeaning) {
        byMeaning.click();
        return true;
      }

      if (tabs.length >= 2) {
        const second = tabs.at(1);
        if (!second) {
          return false;
        }
        second.click();
        return true;
      }
      return false;
    })
    .catch(() => false);

  if (!switched) {
    return false;
  }

  await page.waitForTimeout(1200);
  await page
    .waitForFunction(() => {
      const text = (document.body.innerText || "").toLowerCase();
      return text.includes("sync") || text.includes("查看详情") || text.includes("下载报告");
    }, { timeout: 12000 })
    .catch(() => undefined);
  return true;
}

async function readDetectionRowsFromUi(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
) {
  return await page
    .evaluate(() => {
      const normalize = (value: string | null | undefined) =>
        String(value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
      const toInt = (value: string | null | undefined) => {
        const match = normalize(value).match(/\d+/);
        return match ? Number(match[0]) : null;
      };
      const rowNodes = Array.from(document.querySelectorAll("table tbody tr, .next-table-body .next-table-row"));
      const rows = rowNodes.filter((row) => {
        const text = normalize((row as HTMLElement).innerText || row.textContent);
        return (
          text.includes(".xlsx") ||
          /查看详情|下载报告|导入文件|Sync|同步|success|failed/i.test(text)
        );
      });
      return rows.slice(0, 20).map((row) => {
        const cellNodes = row.querySelectorAll("td, .next-table-cell, .next-table-cell-wrapper");
        const cells = Array.from(cellNodes).map((cell) => normalize((cell as HTMLElement).innerText || cell.textContent));
        const lineCells =
          cells.length > 0
            ? cells
            : normalize((row as HTMLElement).innerText || row.textContent)
                .split(/\n+/)
                .map((item) => normalize(item))
                .filter(Boolean);
        const rowText = normalize((row as HTMLElement).innerText || row.textContent);
        const actionText = lineCells[lineCells.length - 1] ?? null;
        const importEnabled = /\u5bfc\u5165\u6587\u4ef6/.test(rowText) && !/\u7070|disabled|forbid|不可/i.test(rowText);
        return {
          fileName: lineCells[0] ?? null,
          account: lineCells[1] ?? null,
          uploadTime: lineCells[2] ?? null,
          status: lineCells[3] ?? null,
          publishable: toInt(lineCells[4] ?? null),
          draftable: toInt(lineCells[5] ?? null),
          failed: toInt(lineCells[6] ?? null),
          actionText,
          importEnabled,
          rawLine: rowText || null,
        };
      });
    })
    .catch(() => [] as Array<{
      fileName: string | null;
      account: string | null;
      uploadTime: string | null;
      status: string | null;
      publishable: number | null;
      draftable: number | null;
      failed: number | null;
      actionText: string | null;
      importEnabled: boolean;
      rawLine: string | null;
    }>);
}

function parseDetectionRowsFromBodyPreview(bodyPreview: string) {
  const text = normalizeText(bodyPreview);
  const regex = /([A-Za-z0-9._-]+\.xlsx)\s+([A-Za-z0-9_]+)\s+(\d{4}-\d{2}-\d{2})\s+([^\s]+)\s+(\d+)\s+(\d+)\s+(\d+)/g;
  const rows: Array<{
    fileName: string | null;
    account: string | null;
    uploadTime: string | null;
    status: string | null;
    publishable: number | null;
    draftable: number | null;
    failed: number | null;
    actionText: string | null;
    importEnabled: boolean;
    rawLine: string | null;
  }> = [];

  for (const match of text.matchAll(regex)) {
    rows.push({
      fileName: match[1] ?? null,
      account: match[2] ?? null,
      uploadTime: match[3] ?? null,
      status: match[4] ?? null,
      publishable: match[5] ? Number(match[5]) : null,
      draftable: match[6] ? Number(match[6]) : null,
      failed: match[7] ? Number(match[7]) : null,
      actionText: null,
      importEnabled: false,
      rawLine: normalizeText(match[0]),
    });
  }

  return rows;
}

async function openFirstDetailAndReadLines(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  targetFileName: string,
) {
  const targetToken = normalizeRecordToken(targetFileName);
  const detailClicked = await page
    .evaluate((token) => {
      const normalize = (value: string | null | undefined) =>
        String(value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
      const normalizeToken = (value: string | null | undefined) => normalize(value).toLowerCase().replace(/\.xlsx$/i, "");
      const rows = Array.from(document.querySelectorAll("table tbody tr, .next-table-body .next-table-row")) as HTMLElement[];
      const sorted = rows
        .map((row) => {
          const rowText = normalize(row.innerText || row.textContent);
          const rowToken = normalizeToken(rowText);
          const score = token && rowToken.includes(token) ? 10 : rowText.includes(".xlsx") ? 5 : 0;
          return { row, rowText, score };
        })
        .sort((a, b) => b.score - a.score);
      for (const candidateRow of sorted) {
        const actionNodes = Array.from(candidateRow.row.querySelectorAll("a, button, span"));
        const detailNode = actionNodes.find((node) => {
          const text = normalize((node as HTMLElement).innerText || node.textContent);
          return text.includes("查看详情") || text.toLowerCase().includes("detail");
        });
        if (detailNode) {
          (detailNode as HTMLElement).click();
          return true;
        }
      }

      const fallback = Array.from(document.querySelectorAll("a, button, span")).find((node) => {
        const text = normalize((node as HTMLElement).innerText || node.textContent);
        return text.includes("查看详情") || text.toLowerCase().includes("detail");
      });
      if (fallback) {
        (fallback as HTMLElement).click();
        return true;
      }
      return false;
    }, targetToken)
    .catch(() => false);
  if (!detailClicked) {
    return [] as string[];
  }
  const dialogVisible = await page
    .waitForFunction(() => {
      const dialogs = Array.from(document.querySelectorAll(".next-dialog"));
      return dialogs.some((dialog) => {
        const style = window.getComputedStyle(dialog);
        return style.display !== "none" && style.visibility !== "hidden";
      });
    }, { timeout: 10000 })
    .then(() => true)
    .catch(() => false);
  if (!dialogVisible) {
    return [] as string[];
  }
  const lines = await page
    .evaluate(() => {
      const normalize = (value: string | null | undefined) =>
        String(value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
      const dialogs = Array.from(document.querySelectorAll(".next-dialog")).filter((dialog) => {
        const style = window.getComputedStyle(dialog);
        return style.display !== "none" && style.visibility !== "hidden";
      });
      const dialog = dialogs.at(-1);
      if (!dialog) {
        return [];
      }
      const text = normalize((dialog as HTMLElement).innerText || dialog.textContent);
      return text
        .split(/\n+/)
        .map((item) => normalize(item))
        .filter(Boolean)
        .slice(0, 200);
    })
    .catch(() => [] as string[]);

  const confirm = page.locator(".next-dialog-footer button").last();
  if ((await confirm.count()) > 0) {
    await confirm.click({ force: true }).catch(() => undefined);
  }
  await page.waitForTimeout(300);
  return lines;
}

export async function runAlibabaExcelBulkUploadFileCheck(
  config: BrainConfig,
  options: AlibabaRealReadonlyOptions & {
    targetUrl?: string;
    submitUpload?: boolean;
    useOfficialTemplate?: boolean;
  } = {},
): Promise<AlibabaExcelBulkUploadFileCheckReport> {
  const profileId = options.profileId ?? DEFAULT_ALIBABA_PROFILE_ID;
  const bulkUploadUrl = options.targetUrl ?? DEFAULT_ALIBABA_BULK_UPLOAD_URL;
  const tmpDir = path.join(config.app.rootDir, "tmp");
  let testExcelPath = await createTestExcelFile(tmpDir);
  let templateMode: "minimal" | "official" = "minimal";
  let selectedShippingTemplateId: string | null = null;
  let selectedLogisticsProperty: string | null = null;
  let selectedImageUrl: string | null = null;
  let logisticsPropertyOptions: string[] = [];
  let supportSources: AlibabaPublishSupportSourcesReport | null = null;
  let storeConfigSnapshot: AlibabaExcelBulkUploadFileCheckReport["storeConfig"] = null;
  let templateProfileSnapshot: AlibabaExcelBulkUploadFileCheckReport["templateProfile"] = null;
  let preUploadPrecheck: AlibabaBulkUploadPrecheckResult | null = null;

  if (options.useOfficialTemplate) {
    supportSources = await collectAlibabaPublishSupportSources(config, {
      profileId,
      accountId: options.accountId,
    });
  }

  const session = await launchBrowserSession({
    executablePath: config.browser.executablePath,
    channel: config.browser.channel,
    headless: false,
    slowMoMs: config.browser.slowMoMs,
    timeoutMs: 60000,
    profilesDir: config.browser.profilesDir,
    defaultProfileId: config.browser.defaultProfileId,
    defaultAccountId: config.browser.defaultAccountId,
    persistProfile: false,
    reuseCookies: true,
    storageStatePath: config.browser.storageStatePath,
    sessionConfig: {
      profileId,
      accountId: options.accountId,
      persistProfile: false,
      reuseCookies: true,
    },
  });

  try {
    const page = session.page;
    await page.setViewportSize({ width: 1440, height: 900 });
    if (options.useOfficialTemplate && supportSources) {
      logisticsPropertyOptions = await readLogisticsPropertyOptionsFromPublishPage(page);
      if (logisticsPropertyOptions.length === 0) {
        logisticsPropertyOptions = ["普货"];
      }
      selectedLogisticsProperty =
        logisticsPropertyOptions.find((item) => item === "普货") ??
        logisticsPropertyOptions.find((item) => item.includes("普货")) ??
        "普货";
      const officialTemplate = await createOfficialTemplateFilledFile(tmpDir, supportSources, {
        logisticsProperty: selectedLogisticsProperty,
        shippingTemplateId: pickPreferredShippingTemplateId(supportSources),
        bulkPriceUsd: Number(resolveBulkPriceUsd()),
      });
      testExcelPath = officialTemplate.filePath;
      templateMode = "official";
      selectedShippingTemplateId = officialTemplate.shippingTemplateId || null;
      selectedImageUrl = officialTemplate.imageUrl || null;

      const persistedStore = await upsertAlibabaStoreBulkUploadConfig(config.app.rootDir, {
        profileId,
        accountId: options.accountId ?? null,
        shippingTemplateId: selectedShippingTemplateId,
        logisticsProperty: selectedLogisticsProperty,
        minPriceUsd: 300.88,
        defaultPriceUsd: Number(resolveBulkPriceUsd()),
        source: "learned",
      });
      const resolvedPriceUsd = resolveBulkPriceFromStoreConfig(
        persistedStore.config,
        process.env.ALIBABA_BULK_PRICE_USD,
      );
      const rebuiltTemplate = await createOfficialTemplateFilledFile(tmpDir, supportSources, {
        logisticsProperty: persistedStore.config.logisticsProperty ?? selectedLogisticsProperty,
        shippingTemplateId: persistedStore.config.shippingTemplateId ?? selectedShippingTemplateId,
        bulkPriceUsd: resolvedPriceUsd,
      });
      testExcelPath = rebuiltTemplate.filePath;
      selectedShippingTemplateId = rebuiltTemplate.shippingTemplateId || selectedShippingTemplateId;
      selectedImageUrl = rebuiltTemplate.imageUrl || selectedImageUrl;
      const resolvedStoreKey = resolveAlibabaStoreKey(profileId, options.accountId ?? null);
      storeConfigSnapshot = {
        storeKey: resolvedStoreKey,
        minPriceUsd: persistedStore.config.minPriceUsd,
        defaultPriceUsd: resolvedPriceUsd,
        shippingTemplateId: persistedStore.config.shippingTemplateId,
        logisticsProperty: persistedStore.config.logisticsProperty,
        source: persistedStore.config.source,
      };

      preUploadPrecheck = runAlibabaBulkUploadPrecheck({
        minPriceUsd: persistedStore.config.minPriceUsd,
        targetPriceUsd: resolvedPriceUsd,
        shippingTemplateId: persistedStore.config.shippingTemplateId,
        logisticsProperty: persistedStore.config.logisticsProperty,
        logisticsPropertyOptions,
        imageUrl: selectedImageUrl,
        availableFieldKeys: supportSources.templateMetadata.availableFieldKeys ?? [],
      });
      if (!preUploadPrecheck.passed) {
        throw new Error(`Alibaba bulk-upload precheck blocked: ${preUploadPrecheck.errors.join(" | ")}`);
      }

      const templateProfile = buildAlibabaBulkUploadTemplateProfile(
        supportSources,
        process.env.ALIBABA_BULK_CATEGORY_ID?.trim() || "pending-first-category",
        process.env.ALIBABA_BULK_CATEGORY_LABEL?.trim() || "pending-first-category",
      );
      await upsertAlibabaBulkUploadTemplateProfile(config.app.rootDir, templateProfile);
      templateProfileSnapshot = {
        categoryId: templateProfile.categoryId,
        categoryLabel: templateProfile.categoryLabel,
        templateVersion: templateProfile.templateVersion,
        cachePersisted: true,
      };
    }

    await gotoWithRetry(page, bulkUploadUrl);
    await page.waitForTimeout(3000);

    const entryProbe = await capturePageProbe(
      page,
      config.app.reportsDir,
      `alibaba-excel-bulk-upload-file-check-entry-${Date.now()}`,
    );

    const dialogOpened = await openCategoryDialog(page);
    let categoryFrameFound = false;
    let selectedCategory: string | null = null;
    let selectedCategoryId: string | null = null;
    let confirmed = false;

    if (dialogOpened) {
      const selection = await selectFirstCategory(page);
      categoryFrameFound = selection.categoryFrameFound;
      selectedCategory = selection.selectedCategory;
      selectedCategoryId = selection.selectedCategoryId;
      if (selection.confirmReady || selectedCategory) {
        confirmed = await confirmCategorySelection(page);
      }
    }

    if (options.useOfficialTemplate && supportSources && templateProfileSnapshot) {
      const categoryIdForProfile = selectedCategoryId ?? selectedCategory ?? templateProfileSnapshot.categoryId;
      const categoryLabelForProfile = selectedCategory ?? templateProfileSnapshot.categoryLabel;
      const resolvedTemplateProfile = buildAlibabaBulkUploadTemplateProfile(
        supportSources,
        categoryIdForProfile,
        categoryLabelForProfile,
      );
      await upsertAlibabaBulkUploadTemplateProfile(config.app.rootDir, resolvedTemplateProfile);
      templateProfileSnapshot = {
        categoryId: resolvedTemplateProfile.categoryId,
        categoryLabel: resolvedTemplateProfile.categoryLabel,
        templateVersion: resolvedTemplateProfile.templateVersion,
        cachePersisted: true,
      };
    }

    await attachUploadFile(page, testExcelPath);
    await page.waitForTimeout(1200);
    const fileAttached = await ensureFileAttached(page, path.basename(testExcelPath));

    const agreementChecked = await checkAgreement(page);
    await page.waitForTimeout(600);
    const uploadFieldState = await inspectFormFieldState(page, ".compo-upload");
    const agreementFieldState = await inspectFormFieldState(page, ".compo-agreement .next-checkbox input");

    const checkNetworkExchanges = await captureMatchingNetworkExchanges(
      page,
      /^https?:\/\/(post\.alibaba\.com\/product\/|arms-retcode\.aliyuncs\.com\/)/i,
      async () => {
        await triggerCheckFile(page);
      },
      4000,
    );
    const checkTriggered = checkNetworkExchanges.length > 0 || await triggerCheckFile(page);
    await page.waitForTimeout(10000);
    if (checkTriggered) {
      await dismissPreScreeningDialog(page).catch(() => false);
      await page.waitForTimeout(1500);
    }

    let fileAttachedBeforeSubmit = await ensureFileAttached(page, path.basename(testExcelPath));
    if (!fileAttachedBeforeSubmit) {
      await attachUploadFile(page, testExcelPath);
      await page.waitForTimeout(1200);
      fileAttachedBeforeSubmit = await ensureFileAttached(page, path.basename(testExcelPath));
    }
    const agreementCheckedBeforeSubmit = await checkAgreement(page);

    const uploadActionPayloadPromise = options.submitUpload
      ? captureFirstMatchingNetworkResponse(page, /asyncOpt\.htm\?optType=.*(import|submit|upload|batch)/i)
      : Promise.resolve(null);
    const submitFieldStateBefore = await inspectFormFieldState(page, 'button[successtitle="Submit Complete"]');
    let submitTrace: {
      clicked: boolean;
      confirmDialogSeen: boolean;
      confirmDialogClicked: boolean;
      dialogTexts: string[];
      submitCandidates: Array<{
        index: number;
        tag: string;
        text: string;
        className: string;
        ariaDisabled: string | null;
        disabled: boolean;
        visible: boolean;
      }>;
      clickStrategy: "none" | "visible-click" | "fallback-click" | "dom-click";
      attempts: string[];
    } = {
      clicked: false,
      confirmDialogSeen: false,
      confirmDialogClicked: false,
      dialogTexts: [] as string[],
      submitCandidates: [] as Array<{
        index: number;
        tag: string;
        text: string;
        className: string;
        ariaDisabled: string | null;
        disabled: boolean;
        visible: boolean;
      }>,
      clickStrategy: "none",
      attempts: [] as string[],
    };
    const submitConsoleErrors: string[] = [];
    const onSubmitConsole = (message: { type: () => string; text: () => string }) => {
      const type = message.type?.() ?? "";
      if (type === "error" || type === "warning") {
        const text = normalizeText(message.text?.() ?? "");
        if (text) {
          submitConsoleErrors.push(`${type}: ${text}`);
        }
      }
    };
    page.on("console", onSubmitConsole);
    const submitNetworkExchanges = options.submitUpload
      ? await captureMatchingNetworkExchanges(
          page,
          /^https?:\/\//i,
          async () => {
            submitTrace = await triggerSubmitUpload(page);
            if (submitTrace.clicked) {
              await page.waitForTimeout(12000);
            }
          },
          6000,
        )
      : [];
    page.off("console", onSubmitConsole);
    const uploadSubmitted = options.submitUpload ? submitTrace.clicked : false;
    const errorHintsAfterSubmit = options.submitUpload ? await collectSubmitErrorHints(page) : [];
    const uploadActionPayload = await uploadActionPayloadPromise;

    const recordQueryUrl = await captureAsyncRecordQueryUrlDuring(page, async () => {
      const switched = await switchToDetectionRecordTab(page);
      if (!switched) {
        await page.waitForTimeout(1200);
      }
      await page.reload({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => undefined);
      await page.waitForTimeout(2000);
      await switchToDetectionRecordTab(page).catch(() => false);
    });
    const polledRecords = await pollAsyncRecordRows(
      page,
      recordQueryUrl,
      path.basename(testExcelPath),
    );
    const recordQueryPayload = polledRecords.payload;
    const recordRows = polledRecords.rows;
    const resultReportPath = await downloadResultReport(
      polledRecords.matchedRow?.resultFilePath,
      tmpDir,
      `alibaba-excel-bulk-upload-result-${Date.now()}`,
    ).catch(() => null);
    const resultReport = await parseResultReport(resultReportPath).catch(() => ({
      reportPath: resultReportPath,
      detailLines: [] as string[],
    }));

    const resultProbe = await capturePageProbe(
      page,
      config.app.reportsDir,
      `alibaba-excel-bulk-upload-file-check-result-${Date.now()}`,
    );

    const submitRelevantNetworkExchanges = submitNetworkExchanges.filter((item) => {
      const url = item.url.toLowerCase();
      return (
        url.includes("post.alibaba.com/product/") ||
        url.includes("asyncopt") ||
        url.includes("batch") ||
        url.includes("upload") ||
        url.includes("import") ||
        url.includes("arms-retcode.aliyuncs.com")
      );
    });

    const uiDetectionRowsRaw = await readDetectionRowsFromUi(page);
    const uiDetectionRows =
      uiDetectionRowsRaw.length > 0 ? uiDetectionRowsRaw : parseDetectionRowsFromBodyPreview(resultProbe.bodyPreview);
    const detectionRecordVisible =
      uiDetectionRows.length > 0 || /sync|detail|download|report|xlsx/i.test(resultProbe.bodyPreview);
    const feedbackLines = resultProbe.bodyPreview
      .split(/(?<=[銆傦紱])/)
      .map((line) => normalizeText(line))
      .filter((line) => /sync|draft|xlsx|upload|report|detail|error|failed|success/i.test(line))
      .slice(0, 20);
    const uiDetailLines = await openFirstDetailAndReadLines(page, path.basename(testExcelPath));

    return {
      generatedAt: new Date().toISOString(),
      profileId,
      accountId: options.accountId,
      bulkUploadUrl,
      testExcelPath,
      templateMode,
      selectedShippingTemplateId,
      selectedLogisticsProperty,
      selectedImageUrl,
      logisticsPropertyOptions,
      entryProbe,
      resultProbe,
      categorySelection: {
        dialogOpened,
        categoryFrameFound,
        selectedCategory,
        selectedCategoryId,
        confirmed,
      },
      storeConfig: storeConfigSnapshot,
      templateProfile: templateProfileSnapshot,
      uploadCheck: {
        preUploadPrecheck,
        fileAttached,
        preSubmitValidation: {
          fileAttached: fileAttachedBeforeSubmit,
          agreementChecked: agreementCheckedBeforeSubmit,
        },
        uploadActionPayload,
        checkNetworkExchanges,
        submitNetworkExchanges: submitRelevantNetworkExchanges,
        submitTrace: {
          ...submitTrace,
          errorHintsAfterSubmit,
          consoleErrorsAfterSubmit: submitConsoleErrors.slice(0, 30),
        },
        agreementChecked,
        formState: {
          upload: uploadFieldState,
          agreement: agreementFieldState,
          submit: submitFieldStateBefore,
        },
        checkTriggered,
        uploadSubmitted,
        detectionRecordVisible,
        feedbackLines,
        recordQueryUrl,
        recordQueryPayload,
        recordPollingAttempts: polledRecords.attempts,
        recordPollingExhausted: polledRecords.exhausted,
        matchedRecordRow: polledRecords.matchedRow,
        resultReport,
        uiDetectionRows,
        uiDetailLines,
        recordRows,
      },
      businessMeaning: options.useOfficialTemplate
        ? options.submitUpload
          ? "已完成阿里官方模板回填后的真实上传验证：自动读取物流属性真实值、回填官方模板、上传并确认上传，随后读取检测记录与结果反馈，不执行上架。"
          : "已完成阿里官方模板回填后的检查文件验证：自动读取物流属性真实值、回填官方模板、上传并触发检查文件，不执行确认上传。"
        : options.submitUpload
          ? "已完成阿里 Excel 批量发品测试文件生成、检查文件与确认上传链路验证：自动生成测试 Excel、选中类目、上传文件并执行确认上传，随后读取检测记录与结果反馈，不执行上架。"
          : "已完成阿里 Excel 批量发品测试文件生成与检查文件链路验证：自动生成测试 Excel、选中类目、上传文件并触发检查文件，只记录检测反馈，不执行确认上传。",
      readonlyBoundary: options.submitUpload
        ? "本链路会产生真实上传记录；当平台将 actionType=post 判定为可发布时，可能进入“可发布上线商品”计数。请仅在测试店铺执行。"
        : "本链路只用于非破坏式批量发品学习与文件检测，不点击确认上传，不执行正式发布，不触发上架。",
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
      `- selectedCategoryId: ${report.categorySelection.selectedCategoryId ?? "n/a"}`,
      `- confirmed: ${report.categorySelection.confirmed}`,
      "",
      "## Store Config",
      `- storeKey: ${report.storeConfig?.storeKey ?? "n/a"}`,
      `- minPriceUsd: ${report.storeConfig?.minPriceUsd ?? "n/a"}`,
      `- defaultPriceUsd: ${report.storeConfig?.defaultPriceUsd ?? "n/a"}`,
      `- shippingTemplateId: ${report.storeConfig?.shippingTemplateId ?? "n/a"}`,
      `- logisticsProperty: ${report.storeConfig?.logisticsProperty ?? "n/a"}`,
      `- source: ${report.storeConfig?.source ?? "n/a"}`,
      "",
      "## Template Profile",
      `- categoryId: ${report.templateProfile?.categoryId ?? "n/a"}`,
      `- categoryLabel: ${report.templateProfile?.categoryLabel ?? "n/a"}`,
      `- templateVersion: ${report.templateProfile?.templateVersion ?? "n/a"}`,
      `- cachePersisted: ${report.templateProfile?.cachePersisted ?? false}`,
      "",
      "## Upload Check",
      `- preUploadPrecheck: ${report.uploadCheck.preUploadPrecheck?.passed ?? false}`,
      ...((report.uploadCheck.preUploadPrecheck?.errors ?? []).map((error) => `- precheckError: ${error}`)),
      ...((report.uploadCheck.preUploadPrecheck?.warnings ?? []).map((warning) => `- precheckWarning: ${warning}`)),
      `- fileAttached: ${report.uploadCheck.fileAttached}`,
      `- agreementChecked: ${report.uploadCheck.agreementChecked}`,
      `- checkTriggered: ${report.uploadCheck.checkTriggered}`,
      `- uploadSubmitted: ${report.uploadCheck.uploadSubmitted}`,
      `- detectionRecordVisible: ${report.uploadCheck.detectionRecordVisible}`,
      `- recordQueryUrl: ${report.uploadCheck.recordQueryUrl ?? "n/a"}`,
      `- recordQueryPayload: ${report.uploadCheck.recordQueryPayload ?? "n/a"}`,
      `- recordPollingAttempts: ${report.uploadCheck.recordPollingAttempts}`,
      `- recordPollingExhausted: ${report.uploadCheck.recordPollingExhausted}`,
      `- matchedRecordRow: ${
        report.uploadCheck.matchedRecordRow
          ? `file=${report.uploadCheck.matchedRecordRow.fileName ?? "n/a"}, status=${report.uploadCheck.matchedRecordRow.status ?? "n/a"}, resultStatus=${report.uploadCheck.matchedRecordRow.resultStatus ?? "n/a"}, draft=${report.uploadCheck.matchedRecordRow.draftCount ?? "n/a"}, post=${report.uploadCheck.matchedRecordRow.postCount ?? "n/a"}, fail=${report.uploadCheck.matchedRecordRow.failureCount ?? "n/a"}, success=${report.uploadCheck.matchedRecordRow.successCount ?? "n/a"}, resultFilePath=${report.uploadCheck.matchedRecordRow.resultFilePath ?? "n/a"}`
          : "n/a"
      }`,
      `- resultReportPath: ${report.uploadCheck.resultReport.reportPath ?? "n/a"}`,
      ...report.uploadCheck.resultReport.detailLines.map((line) => `- resultReport: ${line}`),
      ...report.uploadCheck.uiDetectionRows.map(
        (row) =>
          `- uiRow: file=${row.fileName ?? "n/a"}, account=${row.account ?? "n/a"}, time=${row.uploadTime ?? "n/a"}, status=${row.status ?? "n/a"}, publishable=${row.publishable ?? "n/a"}, draftable=${row.draftable ?? "n/a"}, failed=${row.failed ?? "n/a"}`,
      ),
      ...report.uploadCheck.uiDetailLines.map((line) => `- uiDetail: ${line}`),
      ...report.uploadCheck.recordRows.map(
        (row) =>
          `- row: file=${row.fileName ?? "n/a"}, status=${row.status ?? "n/a"}, resultStatus=${row.resultStatus ?? "n/a"}, draft=${row.draftCount ?? "n/a"}, post=${row.postCount ?? "n/a"}, fail=${row.failureCount ?? "n/a"}, success=${row.successCount ?? "n/a"}, resultFilePath=${row.resultFilePath ?? "n/a"}`,
      ),
      ...report.uploadCheck.feedbackLines.map((line) => `- ${line}`),
    ].join("\n"),
    "utf8",
  );

  return { jsonPath, markdownPath, latestJsonPath };
}

