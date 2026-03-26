import { describe, expect, it } from "vitest";

import { DEFAULT_ALIBABA_BULK_UPLOAD_URL } from "../src/runs/alibaba_excel_bulk_upload_learning";

describe("alibaba publish support sources constants", () => {
  it("keeps the real bulk upload entry for support-source learning", () => {
    expect(DEFAULT_ALIBABA_BULK_UPLOAD_URL).toContain("post.alibaba.com");
    expect(DEFAULT_ALIBABA_BULK_UPLOAD_URL).toContain("bulkUpload.htm");
  });
});
