import { describe, expect, it } from "vitest";

import { DEFAULT_ALIBABA_BULK_UPLOAD_TUTORIAL_URL } from "../src/runs/alibaba_excel_bulk_upload_learning";

describe("alibaba excel bulk upload learning constants", () => {
  it("keeps the official tutorial url", () => {
    expect(DEFAULT_ALIBABA_BULK_UPLOAD_TUTORIAL_URL).toContain("so.alibaba.com");
    expect(DEFAULT_ALIBABA_BULK_UPLOAD_TUTORIAL_URL).toContain("questionId=1000130720");
  });
});
