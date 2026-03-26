import { describe, expect, it } from "vitest";

import {
  buildAlibabaBulkUploadTemplateProfile,
  buildAlibabaTemplateVersion,
} from "../src/runs/alibaba_bulk_upload_template_profile";

describe("alibaba bulk upload template profile", () => {
  it("builds stable template version with same inputs", () => {
    const required = ["price", "shippingTemplateId", "logisticsProperty"];
    const available = ["productTitle", "scImages.0", "price", "shippingTemplateId", "logisticsProperty"];
    const v1 = buildAlibabaTemplateVersion("D:/tmp/template.xlsx", required, available);
    const v2 = buildAlibabaTemplateVersion("D:/tmp/template.xlsx", required, available);

    expect(v1).toBe(v2);
    expect(v1.length).toBe(12);
  });

  it("builds profile with key field mapping", () => {
    const supportSources = {
      templateMetadata: {
        templatePath: "D:/tmp/template.xlsx",
        requiredFieldKeys: ["price", "shippingTemplateId"],
        availableFieldKeys: [
          "productTitle",
          "scImages.0",
          "price",
          "ladderPrice.price.0",
          "shippingTemplateId",
          "logisticsProperty",
        ],
        detailFields: [{ fieldKey: "textDesc" }],
      },
    } as any;

    const profile = buildAlibabaBulkUploadTemplateProfile(supportSources, "100008", "工艺品");
    expect(profile.categoryId).toBe("100008");
    expect(profile.fieldMap.price).toBe("price");
    expect(profile.fieldMap.shippingTemplate).toBe("shippingTemplateId");
    expect(profile.fieldMap.logisticsProperty).toBe("logisticsProperty");
  });
});

