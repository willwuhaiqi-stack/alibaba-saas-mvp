import path from "node:path";
import { promises as fs } from "node:fs";

export interface AlibabaStoreBulkUploadConfig {
  storeKey: string;
  profileId: string;
  accountId: string | null;
  currency: "USD";
  minPriceUsd: number;
  defaultPriceUsd: number;
  shippingTemplateId: string | null;
  logisticsProperty: string | null;
  source: "bootstrap" | "learned" | "manual";
  updatedAt: string;
}

interface AlibabaStoreBulkUploadConfigCenter {
  version: 1;
  stores: Record<string, AlibabaStoreBulkUploadConfig>;
}

const CONFIG_CENTER_FILENAME = "alibaba-store-bulk-upload-config.v1.json";

function normalizeStoreKeyRaw(value: string) {
  return value.replace(/\s+/g, "_").replace(/[^a-zA-Z0-9_\-:.@]/g, "").trim();
}

export function resolveAlibabaStoreKey(profileId: string, accountId?: string | null) {
  const raw = (accountId?.trim() || profileId.trim() || "default-store").toLowerCase();
  return normalizeStoreKeyRaw(raw) || "default-store";
}

function toSafePrice(value: number, fallback: number) {
  if (!Number.isFinite(value) || value <= 0) {
    return fallback;
  }
  return Number(value.toFixed(2));
}

function normalizeStoreConfig(input: AlibabaStoreBulkUploadConfig): AlibabaStoreBulkUploadConfig {
  const minPriceUsd = toSafePrice(input.minPriceUsd, 300.88);
  const defaultPriceUsd = Math.max(toSafePrice(input.defaultPriceUsd, minPriceUsd), minPriceUsd);
  return {
    ...input,
    storeKey: normalizeStoreKeyRaw(input.storeKey) || resolveAlibabaStoreKey(input.profileId, input.accountId),
    currency: "USD",
    minPriceUsd,
    defaultPriceUsd,
    shippingTemplateId: input.shippingTemplateId?.trim() || null,
    logisticsProperty: input.logisticsProperty?.trim() || null,
    updatedAt: input.updatedAt || new Date().toISOString(),
  };
}

function getConfigPath(rootDir: string) {
  return path.join(rootDir, "storage", "alibaba", CONFIG_CENTER_FILENAME);
}

async function ensureParentDir(filePath: string) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
}

export async function loadAlibabaStoreBulkUploadConfigCenter(rootDir: string) {
  const configPath = getConfigPath(rootDir);
  const raw = await fs.readFile(configPath, "utf8").catch(() => null);
  if (!raw) {
    return {
      configPath,
      center: {
        version: 1 as const,
        stores: {},
      },
    };
  }
  try {
    const parsed = JSON.parse(raw) as AlibabaStoreBulkUploadConfigCenter;
    const stores = Object.fromEntries(
      Object.entries(parsed.stores ?? {}).map(([key, value]) => [key, normalizeStoreConfig(value)]),
    );
    return {
      configPath,
      center: {
        version: 1 as const,
        stores,
      },
    };
  } catch {
    return {
      configPath,
      center: {
        version: 1 as const,
        stores: {},
      },
    };
  }
}

async function saveAlibabaStoreBulkUploadConfigCenter(rootDir: string, center: AlibabaStoreBulkUploadConfigCenter) {
  const configPath = getConfigPath(rootDir);
  await ensureParentDir(configPath);
  await fs.writeFile(configPath, JSON.stringify(center, null, 2), "utf8");
  return configPath;
}

export async function upsertAlibabaStoreBulkUploadConfig(
  rootDir: string,
  input: Omit<AlibabaStoreBulkUploadConfig, "storeKey" | "currency" | "updatedAt"> & {
    source?: AlibabaStoreBulkUploadConfig["source"];
  },
) {
  const { center } = await loadAlibabaStoreBulkUploadConfigCenter(rootDir);
  const storeKey = resolveAlibabaStoreKey(input.profileId, input.accountId);
  const previous = center.stores[storeKey];
  const merged = normalizeStoreConfig({
    storeKey,
    profileId: input.profileId,
    accountId: input.accountId ?? null,
    currency: "USD",
    minPriceUsd: input.minPriceUsd,
    defaultPriceUsd: input.defaultPriceUsd,
    shippingTemplateId: input.shippingTemplateId ?? previous?.shippingTemplateId ?? null,
    logisticsProperty: input.logisticsProperty ?? previous?.logisticsProperty ?? null,
    source: input.source ?? previous?.source ?? "bootstrap",
    updatedAt: new Date().toISOString(),
  });
  center.stores[storeKey] = merged;
  const configPath = await saveAlibabaStoreBulkUploadConfigCenter(rootDir, center);
  return { storeKey, configPath, config: merged };
}

export function resolveBulkPriceFromStoreConfig(
  storeConfig: Pick<AlibabaStoreBulkUploadConfig, "defaultPriceUsd" | "minPriceUsd"> | null,
  envPriceRaw?: string | null,
) {
  const envPrice = envPriceRaw?.trim() ? Number(envPriceRaw.trim()) : Number.NaN;
  const minPrice = storeConfig?.minPriceUsd ?? 300.88;
  if (Number.isFinite(envPrice) && envPrice >= minPrice) {
    return Number(envPrice.toFixed(2));
  }
  const fallback = storeConfig?.defaultPriceUsd ?? minPrice;
  return Number(Math.max(fallback, minPrice).toFixed(2));
}

