import path from "node:path";
import { promises as fs } from "node:fs";
import { spawn } from "node:child_process";

import type { BrainConfig } from "@browser-brain/shared";

import { runAlibabaBulkUploadPrecheck } from "./alibaba_bulk_upload_precheck";
import {
  resolveAlibabaStoreKey,
  resolveBulkPriceFromStoreConfig,
  upsertAlibabaStoreBulkUploadConfig,
} from "./alibaba_bulk_upload_store_config";
import {
  buildAlibabaBulkUploadTemplateProfile,
  upsertAlibabaBulkUploadTemplateProfile,
} from "./alibaba_bulk_upload_template_profile";
import {
  collectAlibabaPublishSupportSources,
  type AlibabaPublishSupportSourcesReport,
} from "./alibaba_publish_support_sources";
import { DEFAULT_ALIBABA_PROFILE_ID, type AlibabaRealReadonlyOptions } from "./alibaba_real_readonly";

export interface AlibabaPreparedBulkUploadAttachmentReport {
  generatedAt: string;
  profileId: string;
  accountId: string | null;
  filePath: string;
  fileName: string;
  productTitle: string;
  shippingTemplateId: string | null;
  logisticsProperty: string;
  imageUrl: string | null;
  businessMeaning: string;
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

async function ensureDir(dirPath: string) {
  await fs.mkdir(dirPath, { recursive: true });
}

function pickLogisticsProperty(report: AlibabaPublishSupportSourcesReport) {
  const options = report.publishForm.logisticsProperty?.options ?? [];
  const direct =
    options.find((item) => item.text === "普货") ??
    options.find((item) => item.text.includes("普货")) ??
    null;
  if (direct) {
    return direct.text;
  }
  return "普货";
}

function pickShippingTemplateId(report: AlibabaPublishSupportSourcesReport) {
  return report.freightTemplates.apiTemplateIds[0] ?? report.freightTemplates.templateIds[0] ?? null;
}

function resolveBulkPriceUsd(): string {
  const raw = process.env.ALIBABA_BULK_PRICE_USD?.trim();
  const parsed = raw ? Number(raw) : 300.88;
  if (!Number.isFinite(parsed) || parsed < 300.88) {
    return "300.88";
  }
  return parsed.toFixed(2);
}

async function createPreparedAttachment(
  tmpDir: string,
  supportSources: AlibabaPublishSupportSourcesReport,
  resolved: {
    shippingTemplateId: string | null;
    logisticsProperty: string;
    bulkPriceUsd: string;
  },
): Promise<AlibabaPreparedBulkUploadAttachmentReport> {
  await ensureDir(tmpDir);
  const uniqueSuffix = String(Date.now());
  const fileName = `alibaba-official-template-ready-${uniqueSuffix}.xlsx`;
  const filePath = path.join(tmpDir, fileName);
  const templatePath = supportSources.templateMetadata.templatePath;
  const imageUrl = supportSources.imageBank.assets.find((asset) => asset.imageUrl)?.imageUrl ?? null;
  const shippingTemplateId = resolved.shippingTemplateId;
  const logisticsProperty = resolved.logisticsProperty;
  const bulkPriceUsd = resolved.bulkPriceUsd;
  const productTitle = `Antique Bronzed Sculpture Circle Iron Art Sculpture Home Decoration TEST DRAFT ${uniqueSuffix}`;
  const python = [
    "from openpyxl import load_workbook",
    "from pathlib import Path",
    `template_path = Path(r'''${templatePath}''')`,
    `file_path = Path(r'''${filePath}''')`,
    `product_title = r'''${productTitle}'''`,
    `image_url = r'''${imageUrl ?? ""}'''`,
    `shipping_template_id = r'''${shippingTemplateId ?? ""}'''`,
    `logistics_property = r'''${logisticsProperty}'''`,
    "wb = load_workbook(template_path)",
    "ws = wb['Template']",
    "hidden = wb['Template_hide']",
    "keys = [hidden.cell(row=3, column=i).value for i in range(1, hidden.max_column + 1)]",
    "index = {str(key): idx for idx, key in enumerate(keys, start=1) if key}",
    "row = 4",
    "values = {",
    "  'productTitle': product_title,",
    "  'scImages.0': image_url,",
    "  'detailImage.copyId': '1600070702670',",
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
    "    if col:",
    "        ws.cell(row=row, column=col).value = value",
    "wb.save(file_path)",
  ].join("\n");
  await runPython(python);

  return {
    generatedAt: new Date().toISOString(),
    profileId: supportSources.profileId,
    accountId: supportSources.accountId ?? null,
    filePath,
    fileName,
    productTitle,
    shippingTemplateId,
    logisticsProperty,
    imageUrl,
    businessMeaning:
      "已生成一份基于阿里官方模板的预填附件，可直接用于批量发品页上传测试，减少手工补字段。",
  };
}

export async function prepareAlibabaBulkUploadAttachment(
  config: BrainConfig,
  options: AlibabaRealReadonlyOptions = {},
) {
  const profileId = options.profileId?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = options.accountId?.trim() || null;
  const supportSources = await collectAlibabaPublishSupportSources(config, { profileId, accountId: accountId ?? undefined });
  const fallbackPriceUsd = Number(resolveBulkPriceUsd());
  const storeConfigSnapshot = await upsertAlibabaStoreBulkUploadConfig(config.app.rootDir, {
    profileId,
    accountId,
    shippingTemplateId: pickShippingTemplateId(supportSources),
    logisticsProperty: pickLogisticsProperty(supportSources),
    minPriceUsd: 300.88,
    defaultPriceUsd: fallbackPriceUsd,
    source: "learned",
  });
  const resolvedShippingTemplateId =
    storeConfigSnapshot.config.shippingTemplateId ?? pickShippingTemplateId(supportSources);
  const resolvedLogisticsProperty =
    storeConfigSnapshot.config.logisticsProperty ?? pickLogisticsProperty(supportSources);
  const resolvedPriceUsd = resolveBulkPriceFromStoreConfig(
    storeConfigSnapshot.config,
    process.env.ALIBABA_BULK_PRICE_USD,
  );

  const templateProfile = buildAlibabaBulkUploadTemplateProfile(
    supportSources,
    process.env.ALIBABA_BULK_CATEGORY_ID?.trim() || "default-first-category",
    process.env.ALIBABA_BULK_CATEGORY_LABEL?.trim() || "default-first-category",
  );
  await upsertAlibabaBulkUploadTemplateProfile(config.app.rootDir, templateProfile);

  const precheck = runAlibabaBulkUploadPrecheck({
    minPriceUsd: storeConfigSnapshot.config.minPriceUsd,
    targetPriceUsd: resolvedPriceUsd,
    shippingTemplateId: resolvedShippingTemplateId,
    logisticsProperty: resolvedLogisticsProperty,
    logisticsPropertyOptions:
      supportSources.publishForm.logisticsProperty?.options.map((item) => item.text).filter(Boolean) ?? [],
    imageUrl: supportSources.imageBank.assets.find((asset) => asset.imageUrl)?.imageUrl ?? null,
    availableFieldKeys: supportSources.templateMetadata.availableFieldKeys ?? [],
  });
  if (!precheck.passed) {
    const storeKey = resolveAlibabaStoreKey(profileId, accountId);
    throw new Error(`Alibaba prepare attachment precheck failed for ${storeKey}: ${precheck.errors.join(" | ")}`);
  }

  return createPreparedAttachment(path.join(config.app.rootDir, "tmp"), supportSources, {
    shippingTemplateId: resolvedShippingTemplateId,
    logisticsProperty: resolvedLogisticsProperty,
    bulkPriceUsd: resolvedPriceUsd.toFixed(2),
  });
}
