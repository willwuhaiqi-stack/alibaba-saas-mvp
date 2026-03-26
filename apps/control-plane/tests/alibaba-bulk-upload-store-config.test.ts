import { describe, expect, it } from "vitest";

import {
  resolveAlibabaStoreKey,
  resolveBulkPriceFromStoreConfig,
} from "../src/runs/alibaba_bulk_upload_store_config";

describe("alibaba bulk upload store config", () => {
  it("resolves store key from account first", () => {
    expect(resolveAlibabaStoreKey("alibaba-seller", "CN15758A")).toBe("cn15758a");
    expect(resolveAlibabaStoreKey("alibaba-seller", null)).toBe("alibaba-seller");
  });

  it("applies min-price floor when env price is below floor", () => {
    const result = resolveBulkPriceFromStoreConfig(
      {
        minPriceUsd: 300.88,
        defaultPriceUsd: 500.0,
      },
      "100",
    );
    expect(result).toBe(500.0);
  });
});

