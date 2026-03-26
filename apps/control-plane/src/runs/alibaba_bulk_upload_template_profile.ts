import path from "node:path";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";

import type { AlibabaPublishSupportSourcesReport } from "./alibaba_publish_support_sources";

export interface AlibabaBulkUploadTemplateProfile {
  categoryId: string;
  categoryLabel: string | null;
  templateVersion: string;
  templatePath: string;
  requiredFieldKeys: string[];
  availableFieldKeys: string[];
  fieldMap: {
    productTitle: string | null;
    image: string | null;
    price: string | null;
    ladderPrice: string | null;
    shippingTemplate: string | null;
    logisticsProperty: string | null;
    detailFields: string[];
  };
  updatedAt: string;
}

interface AlibabaBulkUploadTemplateProfileCache {
  version: 1;
  entries: Record<string, AlibabaBulkUploadTemplateProfile>;
}

const CACHE_FILENAME = "alibaba-bulk-upload-template-profile.v1.json";

function toKey(categoryId: string, templateVersion: string) {
  return `${categoryId}::${templateVersion}`;
}

function normalizeCategoryId(categoryId: string) {
  const normalized = categoryId.trim().toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_\-:.]/g, "");
  return normalized || "unknown-category";
}

function unique(values: Array<string | null | undefined>) {
  return [...new Set(values.map((item) => (item ?? "").trim()).filter(Boolean))];
}

export function buildAlibabaTemplateVersion(
  templatePath: string,
  requiredFieldKeys: string[],
  availableFieldKeys: string[],
) {
  const payload = [
    path.basename(templatePath).toLowerCase(),
    unique(requiredFieldKeys).sort().join("|"),
    unique(availableFieldKeys).sort().join("|"),
  ].join("::");
  return createHash("sha1").update(payload).digest("hex").slice(0, 12);
}

function pickFirstAvailable(availableFieldKeys: string[], candidates: string[]) {
  const normalizedSet = new Set(availableFieldKeys.map((item) => item.toLowerCase()));
  for (const candidate of candidates) {
    if (normalizedSet.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
  return null;
}

export function buildAlibabaBulkUploadTemplateProfile(
  supportSources: AlibabaPublishSupportSourcesReport,
  categoryId: string,
  categoryLabel: string | null,
): AlibabaBulkUploadTemplateProfile {
  const availableFieldKeys = unique([
    ...(supportSources.templateMetadata.availableFieldKeys ?? []),
    ...(supportSources.templateMetadata.requiredFieldKeys ?? []),
  ]);
  const requiredFieldKeys = unique(supportSources.templateMetadata.requiredFieldKeys ?? []);
  const detailFieldKeys = unique((supportSources.templateMetadata.detailFields ?? []).map((item) => item.fieldKey));
  const templateVersion = buildAlibabaTemplateVersion(
    supportSources.templateMetadata.templatePath,
    requiredFieldKeys,
    availableFieldKeys,
  );

  return {
    categoryId: normalizeCategoryId(categoryId),
    categoryLabel: categoryLabel?.trim() || null,
    templateVersion,
    templatePath: supportSources.templateMetadata.templatePath,
    requiredFieldKeys,
    availableFieldKeys,
    fieldMap: {
      productTitle: pickFirstAvailable(availableFieldKeys, ["productTitle"]),
      image: pickFirstAvailable(availableFieldKeys, ["scImages.0", "scImages"]),
      price: pickFirstAvailable(availableFieldKeys, ["price"]),
      ladderPrice: pickFirstAvailable(availableFieldKeys, ["ladderPrice.price.0", "ladderPrice.price"]),
      shippingTemplate: pickFirstAvailable(availableFieldKeys, ["shippingTemplateId"]),
      logisticsProperty: pickFirstAvailable(availableFieldKeys, ["logisticsProperty"]),
      detailFields: detailFieldKeys,
    },
    updatedAt: new Date().toISOString(),
  };
}

function cachePath(rootDir: string) {
  return path.join(rootDir, "storage", "alibaba", CACHE_FILENAME);
}

async function ensureParentDir(filePath: string) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
}

async function loadCache(rootDir: string): Promise<AlibabaBulkUploadTemplateProfileCache> {
  const filePath = cachePath(rootDir);
  const raw = await fs.readFile(filePath, "utf8").catch(() => null);
  if (!raw) {
    return { version: 1, entries: {} };
  }
  try {
    const parsed = JSON.parse(raw) as AlibabaBulkUploadTemplateProfileCache;
    return {
      version: 1,
      entries: parsed.entries ?? {},
    };
  } catch {
    return { version: 1, entries: {} };
  }
}

async function saveCache(rootDir: string, cache: AlibabaBulkUploadTemplateProfileCache) {
  const filePath = cachePath(rootDir);
  await ensureParentDir(filePath);
  await fs.writeFile(filePath, JSON.stringify(cache, null, 2), "utf8");
  return filePath;
}

export async function upsertAlibabaBulkUploadTemplateProfile(rootDir: string, profile: AlibabaBulkUploadTemplateProfile) {
  const cache = await loadCache(rootDir);
  const key = toKey(normalizeCategoryId(profile.categoryId), profile.templateVersion);
  cache.entries[key] = profile;
  const filePath = await saveCache(rootDir, cache);
  return { key, filePath, profile };
}

export async function getAlibabaBulkUploadTemplateProfile(
  rootDir: string,
  categoryId: string,
  templateVersion: string,
) {
  const cache = await loadCache(rootDir);
  const key = toKey(normalizeCategoryId(categoryId), templateVersion);
  return cache.entries[key] ?? null;
}

