import path from "node:path";
import { promises as fs } from "node:fs";
import { spawn } from "node:child_process";

import { launchBrowserSession } from "@browser-brain/browser-worker";
import type { BrainConfig } from "@browser-brain/shared";

import {
  DEFAULT_ALIBABA_BULK_UPLOAD_URL,
  type AlibabaExcelBulkUploadLearningProbe,
} from "./alibaba_excel_bulk_upload_learning";
import {
  DEFAULT_ALIBABA_PRODUCT_LIST_URL,
  DEFAULT_ALIBABA_PROFILE_ID,
  type AlibabaRealReadonlyOptions,
} from "./alibaba_real_readonly";

interface TemplateFieldMeta {
  fieldKey: string;
  header: string | null;
  required: boolean;
  sampleValue: string | null;
  metadataPreview: string | null;
}

interface TemplateMetadataProbe {
  templatePath: string;
  requiredFieldKeys: string[];
  availableFieldKeys: string[];
  shippingTemplateField: TemplateFieldMeta | null;
  logisticsPropertyField: TemplateFieldMeta | null;
  detailFields: TemplateFieldMeta[];
}

interface ImageBankAsset {
  title: string | null;
  imageUrl: string | null;
  href: string | null;
}

interface ImageBankProbe {
  url: string | null;
  navHref: string | null;
  visibleAssetCount: number;
  assets: ImageBankAsset[];
}

interface FreightTemplateProbe {
  url: string | null;
  templateIds: string[];
  templateNameHints: string[];
  visibleRowCount: number;
  apiHits: string[];
  apiTemplateIds: string[];
}

interface SelectOptionProbe {
  label: string;
  currentTexts: string[];
  fieldValueHints: string[];
  options: Array<{
    text: string;
    value: string | null;
  }>;
}

interface PublishFormProbe {
  url: string | null;
  labels: string[];
  shippingTemplate: SelectOptionProbe | null;
  logisticsProperty: SelectOptionProbe | null;
  fieldHints: Array<{
    key: string;
    value: string | null;
  }>;
  htmlSnippets: string[];
  detailRequirementLines: string[];
}

export interface AlibabaPublishSupportSourcesReport {
  generatedAt: string;
  profileId: string;
  accountId?: string;
  productListUrl: string;
  bulkUploadUrl: string;
  templateMetadata: TemplateMetadataProbe;
  imageBank: ImageBankProbe;
  freightTemplates: FreightTemplateProbe;
  publishForm: PublishFormProbe;
  businessMeaning: string;
  readonlyBoundary: string;
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

function unique(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))];
}

async function ensureDir(dirPath: string) {
  await fs.mkdir(dirPath, { recursive: true });
}

function runPython(command: string) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn("python", ["-c", command], {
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
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(stderr || stdout || `python exited with code ${code}`));
    });
  });
}

async function parseTemplateMetadata(templatePath: string, tmpDir: string): Promise<TemplateMetadataProbe> {
  const outputPath = path.join(tmpDir, "alibaba-template-metadata.json");
  const scriptPath = path.join(tmpDir, "parse_alibaba_template_metadata.py");
  const python = [
    "import json",
    "from pathlib import Path",
    "from openpyxl import load_workbook",
    `template_path = Path(r'''${templatePath}''')`,
    `output_path = Path(r'''${outputPath}''')`,
    "wb = load_workbook(template_path, data_only=False)",
    "template = wb['Template']",
    "template_hide = wb['Template_hide']",
    "keys = [template_hide.cell(row=3, column=i).value for i in range(1, template_hide.max_column + 1)]",
    "headers = [template.cell(row=1, column=i).value for i in range(1, template.max_column + 1)]",
    "metas = [template_hide.cell(row=5, column=i).value for i in range(1, template_hide.max_column + 1)]",
    "samples = [template.cell(row=2, column=i).value for i in range(1, template.max_column + 1)]",
    "fields = []",
    "for idx, key in enumerate(keys, start=1):",
    "    if not key:",
    "        continue",
    "    meta = metas[idx - 1]",
    "    meta_text = str(meta) if meta is not None else ''",
    "    required = '\"isRequired\":true' in meta_text or \"'isRequired':true\" in meta_text",
    "    fields.append({",
    "        'fieldKey': str(key),",
    "        'header': None if headers[idx - 1] is None else str(headers[idx - 1]),",
    "        'required': required,",
    "        'sampleValue': None if samples[idx - 1] is None else str(samples[idx - 1]),",
    "        'metadataPreview': meta_text[:500] if meta_text else None,",
    "    })",
    "required_keys = [field['fieldKey'] for field in fields if field['required']]",
    "available_keys = [field['fieldKey'] for field in fields]",
    "shipping_field = next((field for field in fields if field['fieldKey'] == 'shippingTemplateId'), None)",
    "logistics_field = next((field for field in fields if field['fieldKey'] == 'logisticsProperty'), None)",
    "detail_fields = [field for field in fields if 'detail' in field['fieldKey'].lower() or 'desc' in field['fieldKey'].lower()]",
    "output = {",
    "    'templatePath': str(template_path),",
    "    'requiredFieldKeys': required_keys,",
    "    'availableFieldKeys': available_keys,",
    "    'shippingTemplateField': shipping_field,",
    "    'logisticsPropertyField': logistics_field,",
    "    'detailFields': detail_fields,",
    "}",
    "output_path.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding='utf-8')",
  ].join("\n");
  await fs.writeFile(scriptPath, python, "utf8");
  await runPython(`exec(open(r'''${scriptPath}''', encoding='utf-8').read())`);
  return JSON.parse(await fs.readFile(outputPath, "utf8")) as TemplateMetadataProbe;
}

async function openCategoryDialog(page: Awaited<ReturnType<typeof launchBrowserSession>>["page"]) {
  const trigger = page.locator("button.next-btn").first();
  if ((await trigger.count()) === 0) {
    return false;
  }
  await trigger.click({ force: true });
  return true;
}

async function selectFirstCategory(page: Awaited<ReturnType<typeof launchBrowserSession>>["page"]) {
  const iframeElement = await page.waitForSelector("iframe[name='category']", { timeout: 15000 }).catch(() => null);
  if (!iframeElement) {
    return false;
  }
  const frame = await iframeElement.contentFrame();
  if (!frame) {
    return false;
  }

  await frame.waitForTimeout(1200);
  const firstCategory = frame.locator(".category-list li").first();
  if ((await firstCategory.count()) === 0) {
    return false;
  }
  await firstCategory.click({ force: true }).catch(() => undefined);
  await frame.waitForTimeout(500);

  const confirmButton = page.locator(".next-dialog-footer button.next-btn-primary").last();
  if ((await confirmButton.count()) === 0) {
    return false;
  }
  await confirmButton.click({ force: true });
  return await page
    .waitForSelector("iframe[name='category']", { state: "hidden", timeout: 15000 })
    .then(() => true)
    .catch(() => false);
}

async function downloadOfficialTemplate(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  tmpDir: string,
): Promise<string> {
  await ensureDir(tmpDir);
  const templatePath = path.join(tmpDir, "alibaba-official-template.xlsx");
  await page.goto(DEFAULT_ALIBABA_BULK_UPLOAD_URL, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(4000);
  await openCategoryDialog(page);
  await selectFirstCategory(page);
  await page.waitForTimeout(1500);

  let downloadTrigger = page.locator("button.next-btn").filter({ hasText: "下载模板" }).first();
  if ((await downloadTrigger.count()) === 0) {
    const allButtons = page.locator("button.next-btn");
    const count = await allButtons.count().catch(() => 0);
    if (count >= 2) {
      downloadTrigger = allButtons.nth(1);
    }
  }
  if ((await downloadTrigger.count()) === 0) {
    throw new Error("download template button not found");
  }

  const download = await Promise.all([
    page.waitForEvent("download", { timeout: 30000 }).catch(() => null),
    downloadTrigger.click({ force: true }),
  ]).then(([item]) => item);

  if (download) {
    await download.saveAs(templatePath);
    return templatePath;
  }

  const fallbackExists = await fs
    .access(templatePath)
    .then(() => true)
    .catch(() => false);
  if (!fallbackExists) {
    throw new Error("download template event not observed and no cached template exists");
  }
  return templatePath;
}

async function readImageBank(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
): Promise<ImageBankProbe> {
  await page.goto(DEFAULT_ALIBABA_PRODUCT_LIST_URL, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(4000);

  const anchorHandles = await page.locator("a[href]").elementHandles();
  let navHref: string | null = null;
  for (const handle of anchorHandles) {
    const [text, href] = await Promise.all([
      handle.innerText().then(normalizeText).catch(() => ""),
      handle.getAttribute("href").then((value) => normalizeText(value)).catch(() => ""),
    ]);
    if (text.includes("图片银行") || href.includes("imagebank")) {
      navHref = href.startsWith("http") ? href : new URL(href, page.url()).toString();
      break;
    }
  }

  if (!navHref) {
    return {
      url: null,
      navHref: null,
      visibleAssetCount: 0,
      assets: [],
    };
  }

  await page.goto(navHref, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => undefined);
  await page.waitForTimeout(5000);
  const bankResponses: string[] = [];
  const onResponse = async (response: Awaited<ReturnType<typeof page.waitForResponse>>) => {
    const url = response.url();
    if (!url.includes("/fetch/bank?action=default")) {
      return;
    }
    const text = await response.text().catch(() => "");
    if (text) {
      bankResponses.push(text);
    }
  };
  page.on("response", onResponse);
  await page.reload({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => undefined);
  await page.waitForTimeout(6000);
  page.off("response", onResponse);

  const parsedAssets = bankResponses.flatMap((payload) => {
    try {
      const parsed = JSON.parse(payload) as {
        data?: {
          total?: number;
          list?: Array<{
            displayName?: string | null;
            filename?: string | null;
            imageUrl?: string | null;
            sizeImageUrl?: string | null;
          }>;
        };
      };
      return (parsed.data?.list ?? []).map((item) => ({
        title: normalizeText(item.displayName) || normalizeText(item.filename) || null,
        imageUrl:
          normalizeText(item.imageUrl).replace(/^\/\//, "https://") ||
          normalizeText(item.sizeImageUrl).replace(/^\/\//, "https://") ||
          null,
        href: null,
      }));
    } catch {
      return [];
    }
  });

  const assets = parsedAssets
    .filter((asset) => asset.imageUrl && /sc\d+\.alicdn\.com|alicdn\.com/i.test(asset.imageUrl))
    .slice(0, 12);

  return {
    url: page.url(),
    navHref,
    visibleAssetCount: assets.length,
    assets,
  };
}

async function openFirstEditForm(page: Awaited<ReturnType<typeof launchBrowserSession>>["page"]): Promise<string | null> {
  await page.goto(DEFAULT_ALIBABA_PRODUCT_LIST_URL, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(5000);

  const actionHandles = await page.locator("a[href], button, [role='button']").elementHandles();
  let editHref: string | null = null;
  let clicked = false;
  for (const handle of actionHandles) {
    const text = normalizeText(await handle.innerText().catch(() => ""));
    if (!text.includes("编辑")) {
      continue;
    }
    const href = normalizeText(await handle.getAttribute("href").catch(() => ""));
    if (href) {
      editHref = href.startsWith("http") ? href : new URL(href, page.url()).toString();
    } else {
      await handle.click().catch(() => undefined);
      clicked = true;
    }
    break;
  }

  if (editHref) {
    await page.goto(editHref, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => undefined);
  } else if (!clicked) {
    return null;
  }

  await page.waitForTimeout(6000);
  return page.url();
}

async function readFreightTemplates(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
): Promise<FreightTemplateProbe> {
  const freightUrl = "https://scm.alibaba.com/freight/list.htm";
  const apiHits: string[] = [];
  const apiBodies: string[] = [];
  const onResponse = async (response: any) => {
    const url = response.url();
    if (!/freight|template|dispatch|logistics/i.test(url)) {
      return;
    }
    apiHits.push(url);
    const contentType = response.headers()["content-type"] || "";
    if (!/json|javascript|text/i.test(contentType)) {
      return;
    }
    const body = await response.text().catch(() => "");
    if (body) {
      apiBodies.push(body.slice(0, 20000));
    }
  };
  page.on("response", onResponse);
  await page.goto(freightUrl, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => undefined);
  await page.waitForTimeout(5000);
  page.off("response", onResponse);

  const body = normalizeText(await page.locator("body").innerText().catch(() => ""));
  const html = await page.content().catch(() => "");

  const templateIds = unique(
    Array.from(html.matchAll(/ftId(?:=|%3D|\\u003d|:|\\":\\")(\d+)/gi)).map((item) => normalizeText(item[1])),
  ).slice(0, 50);

  const templateNameHints = unique(
    body
      .split(/(?=[\r\n])|(?<=[。！？])/)
      .map((line) => normalizeText(line))
      .filter((line) => /模板/.test(line) && line.length <= 80)
      .slice(0, 30),
  );

  const visibleRowCount = await page
    .locator("tr, .next-table-row, .table-row, li")
    .count()
    .catch(() => 0);

  const apiTemplateIds = unique(
    apiBodies.flatMap((payload) =>
      Array.from(payload.matchAll(/ftId(?:\\?":|=|:|\\u003d)(\d+)/gi)).map((item) => normalizeText(item[1])),
    ),
  ).slice(0, 50);

  return {
    url: page.url(),
    templateIds,
    templateNameHints,
    visibleRowCount,
    apiHits: unique(apiHits).slice(0, 30),
    apiTemplateIds,
  };
}

async function readSelectOptionsByLabel(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  labelText: string,
): Promise<SelectOptionProbe | null> {
  const labelHandles = await page.locator("label, .next-form-item-label, .form-item-label, .label").elementHandles();
  let opened = false;
  let currentTexts: string[] = [];
  let fieldValueHints: string[] = [];
  for (const handle of labelHandles) {
    const text = normalizeText(await handle.innerText().catch(() => ""));
    if (!text.includes(labelText)) {
      continue;
    }
    const containerProbe = await handle
      .evaluate((node) => {
        const label = node as HTMLElement;
        const container =
          label.closest(".next-form-item, .form-item, .next-field, tr, td, .item") ??
          label.parentElement ??
          label;
        const texts = Array.from(container.querySelectorAll("*"))
          .map((element) => String((element as HTMLElement).innerText || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim())
          .filter(Boolean)
          .slice(0, 20);
        const values = Array.from(container.querySelectorAll("input, select, textarea"))
          .map((element) => {
            const field = element as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
            const name = field.getAttribute("name") || "";
            const value = "value" in field ? String(field.value || "").trim() : "";
            return [name, value].filter(Boolean).join("=");
          })
          .filter(Boolean)
          .slice(0, 20);
        const trigger = container.querySelector(
          ".next-select, .next-select-trigger, .next-select-inner, .next-input, input, .next-btn",
        ) as HTMLElement | null;
        if (!trigger) {
          return { opened: false, texts, values };
        }
        trigger.click();
        return { opened: true, texts, values };
      })
      .catch(() => ({ opened: false, texts: [], values: [] as string[] }));
    currentTexts = containerProbe.texts.map((item) => normalizeText(item)).filter(Boolean);
    fieldValueHints = containerProbe.values.map((item) => normalizeText(item)).filter(Boolean);
    opened = await handle
      .evaluate((node) => {
        const label = node as HTMLElement;
        const container =
          label.closest(".next-form-item, .form-item, .next-field, tr, td, .item") ??
          label.parentElement ??
          label;
        const trigger = container.querySelector(
          ".next-select, .next-select-trigger, .next-select-inner, .next-input, input, .next-btn",
        ) as HTMLElement | null;
        if (!trigger) {
          return false;
        }
        return true;
      })
      .catch(() => false);
    if (opened) {
      break;
    }
  }

  if (!opened) {
    return null;
  }

  await page.waitForTimeout(1200);
  const optionHandles = await page
    .locator(".next-menu-item, .next-select-menu-item, [role='option'], .next-list-item")
    .elementHandles();
  const options: Array<{ text: string; value: string | null }> = [];
  for (const handle of optionHandles.slice(0, 30)) {
    const [text, dataValue, value] = await Promise.all([
      handle.innerText().then(normalizeText).catch(() => ""),
      handle.getAttribute("data-value").catch(() => null),
      handle.getAttribute("value").catch(() => null),
    ]);
    if (!text) {
      continue;
    }
    options.push({
      text,
      value: normalizeText(dataValue) || normalizeText(value) || null,
    });
  }

  await page.keyboard.press("Escape").catch(() => undefined);
  await page.waitForTimeout(300);

  return {
    label: labelText,
    currentTexts: unique(currentTexts),
    fieldValueHints: unique(fieldValueHints),
    options,
  };
}

async function readPublishForm(page: Awaited<ReturnType<typeof launchBrowserSession>>["page"]): Promise<PublishFormProbe> {
  const url = await openFirstEditForm(page);
  const labels = await page
    .locator("label, .next-form-item-label, .form-item-label, h1, h2, h3")
    .allInnerTexts()
    .then((items) => items.map((item) => normalizeText(item)).filter(Boolean).slice(0, 200))
    .catch(() => []);

  const fieldHintHandles = await page.locator("input, select, textarea").elementHandles();
  const fieldHints: Array<{ key: string; value: string | null }> = [];
  for (const handle of fieldHintHandles) {
    const [name, id, dataName, value] = await Promise.all([
      handle.getAttribute("name").catch(() => null),
      handle.getAttribute("id").catch(() => null),
      handle.getAttribute("data-name").catch(() => null),
      handle
        .evaluate((node) => {
          const field = node as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
          return "value" in field ? String(field.value ?? "") : "";
        })
        .catch(() => ""),
    ]);
    const key = normalizeText(name) || normalizeText(id) || normalizeText(dataName);
    if (!/(shippingTemplate|logisticsProperty|detail|desc)/i.test(key)) {
      continue;
    }
    fieldHints.push({
      key,
      value: normalizeText(value) || null,
    });
  }

  const html = await page.content().catch(() => "");
  const htmlSnippets = unique(
    [
      ...Array.from(html.matchAll(/shippingTemplateId.{0,180}/gi)).map((item) => normalizeText(item[0])),
      ...Array.from(html.matchAll(/logisticsProperty.{0,180}/gi)).map((item) => normalizeText(item[0])),
      ...Array.from(html.matchAll(/detailImage.{0,180}/gi)).map((item) => normalizeText(item[0])),
      ...Array.from(html.matchAll(/textDesc.{0,180}/gi)).map((item) => normalizeText(item[0])),
    ],
  ).slice(0, 20);

  const shippingTemplate = await readSelectOptionsById(page, "#shippingTemplate", "运费模板");
  const logisticsProperty = await readLogisticsPropertyDialog(page);

  const body = normalizeText(await page.locator("body").innerText().catch(() => ""));
  const detailRequirementLines = body
    .split(/(?<=[。！？])/)
    .map((line) => normalizeText(line))
    .filter((line) => /详情|结构化|描述/.test(line))
    .slice(0, 20);

  return {
    url,
    labels,
    shippingTemplate,
    logisticsProperty,
    fieldHints,
    htmlSnippets,
    detailRequirementLines: unique(detailRequirementLines),
  };
}

async function readSelectOptionsById(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
  selector: string,
  label: string,
): Promise<SelectOptionProbe | null> {
  const container = page.locator(selector).first();
  if ((await container.count()) === 0) {
    return null;
  }

  const currentTexts = await container
    .locator("*")
    .allInnerTexts()
    .then((items) => items.map((item) => normalizeText(item)).filter(Boolean).slice(0, 20))
    .catch(() => []);

  const trigger = container.locator(".next-select, .next-select-trigger, .next-select-inner, .next-btn, input").first();
  if ((await trigger.count()) === 0) {
    return {
      label,
      currentTexts: unique(currentTexts),
      fieldValueHints: [],
      options: [],
    };
  }

  await trigger.click({ force: true }).catch(() => undefined);
  await page.waitForTimeout(1200);

  const options = await page
    .locator(".next-menu-item, .next-select-menu-item, [role='option'], .next-list-item")
    .elementHandles()
    .then(async (handles) => {
      const rows: Array<{ text: string; value: string | null }> = [];
      for (const handle of handles.slice(0, 40)) {
        const [text, dataValue, value] = await Promise.all([
          handle.innerText().then(normalizeText).catch(() => ""),
          handle.getAttribute("data-value").catch(() => null),
          handle.getAttribute("value").catch(() => null),
        ]);
        if (!text) {
          continue;
        }
        rows.push({
          text,
          value: normalizeText(dataValue) || normalizeText(value) || null,
        });
      }
      return rows;
    })
    .catch(() => []);

  await page.keyboard.press("Escape").catch(() => undefined);
  await page.waitForTimeout(300);

  return {
    label,
    currentTexts: unique(currentTexts),
    fieldValueHints: [],
    options,
  };
}

async function readLogisticsPropertyDialog(
  page: Awaited<ReturnType<typeof launchBrowserSession>>["page"],
): Promise<SelectOptionProbe | null> {
  const trigger = page.locator("#logisticsProperty button").first();
  if ((await trigger.count()) === 0) {
    return null;
  }

  const currentTexts = await page
    .locator("#logisticsProperty *")
    .allInnerTexts()
    .then((items) => items.map((item) => normalizeText(item)).filter(Boolean).slice(0, 20))
    .catch(() => []);

  await trigger.click({ force: true }).catch(() => undefined);
  const dialogHandle = await page.waitForSelector(".product-attr-dialog", { timeout: 5000 }).catch(() => null);
  if (!dialogHandle) {
    return {
      label: "物流属性",
      currentTexts: unique(currentTexts),
      fieldValueHints: [],
      options: [],
    };
  }

  await page.waitForTimeout(1200);
  const dialog = page.locator(".product-attr-dialog").last();
  const options = await page
    .evaluate(() => {
      const normalize = (value: string | null | undefined) => String(value ?? "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
      const dialogNode = document.querySelector(".product-attr-dialog") as HTMLElement | null;
      if (!dialogNode) {
        return [];
      }
      const values = Array.from(dialogNode.querySelectorAll(".tagWrapper .tag, .tagWrapper span"))
        .map((element) => normalize((element as HTMLElement).innerText))
        .filter(Boolean)
        .filter((item) => item !== "取消" && item !== "确认" && item !== "商品物流属性")
        .filter((item) => !item.startsWith("提示："));
      return [...new Set(values)].map((text) => ({ text, value: text }));
    })
    .catch(() => []);

  const closeButton = dialog.locator(".next-dialog-close, .next-dialog-close-btn, .next-dialog-header button").first();
  if ((await closeButton.count()) > 0) {
    await closeButton.click({ force: true }).catch(() => undefined);
  } else {
    await page.keyboard.press("Escape").catch(() => undefined);
  }
  await page.waitForTimeout(300);

  return {
    label: "物流属性",
    currentTexts: unique(currentTexts),
    fieldValueHints: [],
    options,
  };
}

export async function collectAlibabaPublishSupportSources(
  config: BrainConfig,
  options: AlibabaRealReadonlyOptions = {},
): Promise<AlibabaPublishSupportSourcesReport> {
  const profileId = options.profileId ?? DEFAULT_ALIBABA_PROFILE_ID;
  const tmpDir = path.join(config.app.reportsDir, "..", "tmp");
  const session = await launchBrowserSession({
    executablePath: config.browser.executablePath,
    channel: config.browser.channel,
    headless: false,
    slowMoMs: config.browser.slowMoMs,
    timeoutMs: config.browser.timeoutMs,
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
    const templatePath = await downloadOfficialTemplate(page, tmpDir);
    const templateMetadata = await parseTemplateMetadata(templatePath, tmpDir);
    const imageBank = await readImageBank(page);
    const freightTemplates = await readFreightTemplates(page);
    const publishForm = await readPublishForm(page);

    return {
      generatedAt: new Date().toISOString(),
      profileId,
      accountId: options.accountId,
      productListUrl: DEFAULT_ALIBABA_PRODUCT_LIST_URL,
      bulkUploadUrl: DEFAULT_ALIBABA_BULK_UPLOAD_URL,
      templateMetadata,
      imageBank,
      freightTemplates,
      publishForm,
      businessMeaning:
        "已完成阿里发品支持字段源真实读取：拿到了官方模板中的必填字段与运费/物流字段、图片银行可见素材、以及发品表单中的运费模板/物流属性/结构化详情提示。",
      readonlyBoundary: "本链路只读取模板、页面字段和素材来源，不保存、不上传、不上架。",
    };
  } finally {
    await session.close().catch(() => undefined);
  }
}

export async function writeAlibabaPublishSupportSourcesReport(
  reportsDir: string,
  report: AlibabaPublishSupportSourcesReport,
) {
  await ensureDir(reportsDir);
  const stamp = Date.now();
  const jsonPath = path.join(reportsDir, `alibaba-publish-support-sources-${stamp}.json`);
  const markdownPath = path.join(reportsDir, `alibaba-publish-support-sources-${stamp}.md`);
  const latestJsonPath = path.join(reportsDir, "alibaba-publish-support-sources-latest.json");

  await fs.writeFile(jsonPath, JSON.stringify(report, null, 2), "utf8");
  await fs.writeFile(latestJsonPath, JSON.stringify(report, null, 2), "utf8");
  await fs.writeFile(
    markdownPath,
    [
      "# Alibaba Publish Support Sources",
      "",
      `- generatedAt: ${report.generatedAt}`,
      `- businessMeaning: ${report.businessMeaning}`,
      `- readonlyBoundary: ${report.readonlyBoundary}`,
      "",
      "## Template Metadata",
      `- templatePath: ${report.templateMetadata.templatePath}`,
      `- requiredFieldKeys: ${report.templateMetadata.requiredFieldKeys.join(" | ")}`,
      `- availableFieldKeyCount: ${report.templateMetadata.availableFieldKeys.length}`,
      `- shippingTemplateField: ${report.templateMetadata.shippingTemplateField?.sampleValue ?? "n/a"}`,
      `- logisticsPropertyField: ${report.templateMetadata.logisticsPropertyField?.sampleValue ?? "n/a"}`,
      `- detailFields: ${report.templateMetadata.detailFields.map((item) => item.fieldKey).join(" | ") || "n/a"}`,
      "",
      "## Image Bank",
      `- url: ${report.imageBank.url ?? "n/a"}`,
      `- navHref: ${report.imageBank.navHref ?? "n/a"}`,
      `- visibleAssetCount: ${report.imageBank.visibleAssetCount}`,
      ...report.imageBank.assets.slice(0, 5).map((asset) => `- asset: ${asset.title ?? "n/a"} | ${asset.imageUrl ?? "n/a"}`),
      "",
      "## Freight Templates",
      `- url: ${report.freightTemplates.url ?? "n/a"}`,
      `- templateIds: ${report.freightTemplates.templateIds.join(" | ") || "n/a"}`,
      `- templateNameHints: ${report.freightTemplates.templateNameHints.join(" | ") || "n/a"}`,
      `- visibleRowCount: ${report.freightTemplates.visibleRowCount}`,
      "",
      "## Publish Form",
      `- url: ${report.publishForm.url ?? "n/a"}`,
      `- shippingTemplateOptions: ${report.publishForm.shippingTemplate?.options.map((item) => `${item.text}${item.value ? `(${item.value})` : ""}`).join(" | ") || "n/a"}`,
      `- logisticsPropertyOptions: ${report.publishForm.logisticsProperty?.options.map((item) => `${item.text}${item.value ? `(${item.value})` : ""}`).join(" | ") || "n/a"}`,
      `- fieldHints: ${report.publishForm.fieldHints.map((item) => `${item.key}=${item.value ?? ""}`).join(" | ") || "n/a"}`,
      `- htmlSnippets: ${report.publishForm.htmlSnippets.join(" | ") || "n/a"}`,
      ...report.publishForm.detailRequirementLines.map((line) => `- detail: ${line}`),
    ].join("\n"),
    "utf8",
  );

  return { jsonPath, markdownPath, latestJsonPath };
}
