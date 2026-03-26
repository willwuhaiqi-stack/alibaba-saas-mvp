export interface AlibabaBulkUploadPrecheckInput {
  minPriceUsd: number;
  targetPriceUsd: number;
  shippingTemplateId: string | null;
  logisticsProperty: string | null;
  logisticsPropertyOptions: string[];
  imageUrl: string | null;
  availableFieldKeys: string[];
}

export interface AlibabaBulkUploadPrecheckResult {
  passed: boolean;
  errors: string[];
  warnings: string[];
  normalized: {
    minPriceUsd: number;
    targetPriceUsd: number;
    shippingTemplateId: string | null;
    logisticsProperty: string | null;
    imageUrl: string | null;
  };
  fieldCoverage: {
    missingCoreFieldKeys: string[];
    presentCoreFieldKeys: string[];
  };
}

const CORE_FIELD_KEYS = [
  "productTitle",
  "scImages.0",
  "price",
  "ladderPrice.price.0",
  "ladderPrice.quantity.0",
  "marketMinOrderQuantity",
  "priceUnit",
  "shippingTemplateId",
  "logisticsProperty",
];

function toNumber(value: number) {
  if (!Number.isFinite(value)) {
    return Number.NaN;
  }
  return Number(value.toFixed(2));
}

export function runAlibabaBulkUploadPrecheck(input: AlibabaBulkUploadPrecheckInput): AlibabaBulkUploadPrecheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const availableFieldKeys = new Set(input.availableFieldKeys.map((item) => item.trim()).filter(Boolean));

  const minPriceUsd = toNumber(input.minPriceUsd);
  const targetPriceUsd = toNumber(input.targetPriceUsd);
  const shippingTemplateId = input.shippingTemplateId?.trim() || null;
  const logisticsProperty = input.logisticsProperty?.trim() || null;
  const imageUrl = input.imageUrl?.trim() || null;

  if (!Number.isFinite(minPriceUsd) || minPriceUsd <= 0) {
    errors.push("minPriceUsd 非法，必须是正数。");
  }
  if (!Number.isFinite(targetPriceUsd) || targetPriceUsd <= 0) {
    errors.push("targetPriceUsd 非法，必须是正数。");
  } else if (Number.isFinite(minPriceUsd) && targetPriceUsd < minPriceUsd) {
    errors.push(`targetPriceUsd 低于下限：${targetPriceUsd} < ${minPriceUsd}`);
  }

  if (!shippingTemplateId) {
    errors.push("shippingTemplateId 为空。");
  } else if (!/^\d+$/.test(shippingTemplateId)) {
    errors.push(`shippingTemplateId 非纯数字：${shippingTemplateId}`);
  }

  if (!logisticsProperty) {
    errors.push("logisticsProperty 为空。");
  } else if (input.logisticsPropertyOptions.length > 0 && !input.logisticsPropertyOptions.includes(logisticsProperty)) {
    errors.push(`logisticsProperty 不在可选值中：${logisticsProperty}`);
  }

  if (!imageUrl) {
    errors.push("商品主图 URL 为空。");
  } else {
    if (!/^https?:\/\//i.test(imageUrl)) {
      errors.push(`商品主图 URL 非法：${imageUrl}`);
    }
    if (!/alicdn\.com/i.test(imageUrl)) {
      warnings.push(`商品主图 URL 非阿里图床域名：${imageUrl}`);
    }
  }

  const presentCoreFieldKeys = CORE_FIELD_KEYS.filter((fieldKey) => availableFieldKeys.has(fieldKey));
  const missingCoreFieldKeys = CORE_FIELD_KEYS.filter((fieldKey) => !availableFieldKeys.has(fieldKey));
  if (missingCoreFieldKeys.length > 0) {
    errors.push(`模板缺少核心字段：${missingCoreFieldKeys.join(", ")}`);
  }

  return {
    passed: errors.length === 0,
    errors,
    warnings,
    normalized: {
      minPriceUsd,
      targetPriceUsd,
      shippingTemplateId,
      logisticsProperty,
      imageUrl,
    },
    fieldCoverage: {
      missingCoreFieldKeys,
      presentCoreFieldKeys,
    },
  };
}

