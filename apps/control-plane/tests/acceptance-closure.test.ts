import { describe, expect, it } from "vitest";

import { buildAcceptanceClosureEvidence } from "../src/panel/acceptance_closure";

describe("acceptance closure guardrail", () => {
  it("rejects mixed runIds across report, api, and ui evidence", () => {
    expect(() =>
      buildAcceptanceClosureEvidence({
        runId: "run-1",
        reportJsonPath: "D:\\3.21agent\\reports\\run-1.json",
        reportMarkdownPath: "D:\\3.21agent\\reports\\run-1.md",
        apiRunId: "run-2",
        uiRunId: "run-1",
      }),
    ).toThrow(/same runId across report\/api\/ui/);
  });

  it("accepts a single runId shared by report, api, and ui evidence", () => {
    const result = buildAcceptanceClosureEvidence({
      runId: "run-1",
      reportJsonPath: "D:\\3.21agent\\reports\\run-1.json",
      reportMarkdownPath: "D:\\3.21agent\\reports\\run-1.md",
      apiRunId: "run-1",
      uiRunId: "run-1",
    });

    expect(result.runId).toBe("run-1");
    expect(result.apiRunId).toBe("run-1");
    expect(result.uiRunId).toBe("run-1");
  });

  it("rejects using a demo-style runId when the closure requires a 163 representative-task runId", () => {
    expect(() =>
      buildAcceptanceClosureEvidence({
        runId: "real-site-selenium-form-1774171754587",
        reportJsonPath: "D:\\3.21agent\\reports\\real-site-selenium-form-1774171754587.json",
        reportMarkdownPath: "D:\\3.21agent\\reports\\real-site-selenium-form-1774171754587.md",
        apiRunId: "real-site-selenium-form-1774171754587",
        uiRunId: "real-site-selenium-form-1774171754587",
        requiredRunIdPrefix: "163-",
      }),
    ).toThrow(/must start with 163-/);
  });

  it("rejects using a non-alibaba runId when the closure requires the backend product-list representative task", () => {
    expect(() =>
      buildAcceptanceClosureEvidence({
        runId: "163-5562edbd-1774172842013",
        reportJsonPath: "D:\\3.21agent\\reports\\163-5562edbd-1774172842013.json",
        reportMarkdownPath: "D:\\3.21agent\\reports\\163-5562edbd-1774172842013.md",
        apiRunId: "163-5562edbd-1774172842013",
        uiRunId: "163-5562edbd-1774172842013",
        requiredRunIdPrefix: "alibaba-product-list-readonly-",
      }),
    ).toThrow(/must start with alibaba-product-list-readonly-/);
  });
});
