import { describe, expect, it } from "vitest";

import { runAlibabaBulkUploadPrecheck } from "../src/runs/alibaba_bulk_upload_precheck";

describe("alibaba bulk upload precheck", () => {
  it("passes when price/shipping/logistics/image and core fields are valid", () => {
    const result = runAlibabaBulkUploadPrecheck({
      minPriceUsd: 300.88,
      targetPriceUsd: 999.22,
      shippingTemplateId: "123456",
      logisticsProperty: "普货",
      logisticsPropertyOptions: ["普货", "带电"],
      imageUrl: "https://sc04.alicdn.com/kf/abc123.jpg",
      availableFieldKeys: [
        "productTitle",
        "scImages.0",
        "price",
        "ladderPrice.price.0",
        "ladderPrice.quantity.0",
        "marketMinOrderQuantity",
        "priceUnit",
        "shippingTemplateId",
        "logisticsProperty",
      ],
    });

    expect(result.passed).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it("blocks when target price is below floor", () => {
    const result = runAlibabaBulkUploadPrecheck({
      minPriceUsd: 300.88,
      targetPriceUsd: 299.99,
      shippingTemplateId: "123456",
      logisticsProperty: "普货",
      logisticsPropertyOptions: ["普货"],
      imageUrl: "https://sc04.alicdn.com/kf/abc123.jpg",
      availableFieldKeys: [
        "productTitle",
        "scImages.0",
        "price",
        "ladderPrice.price.0",
        "ladderPrice.quantity.0",
        "marketMinOrderQuantity",
        "priceUnit",
        "shippingTemplateId",
        "logisticsProperty",
      ],
    });

    expect(result.passed).toBe(false);
    expect(result.errors.join(" ")).toContain("低于下限");
  });

  it("blocks when template misses core field coverage", () => {
    const result = runAlibabaBulkUploadPrecheck({
      minPriceUsd: 300.88,
      targetPriceUsd: 500.0,
      shippingTemplateId: "123456",
      logisticsProperty: "普货",
      logisticsPropertyOptions: ["普货"],
      imageUrl: "https://sc04.alicdn.com/kf/abc123.jpg",
      availableFieldKeys: ["productTitle", "scImages.0", "price"],
    });

    expect(result.passed).toBe(false);
    expect(result.fieldCoverage.missingCoreFieldKeys.length).toBeGreaterThan(0);
  });
});

