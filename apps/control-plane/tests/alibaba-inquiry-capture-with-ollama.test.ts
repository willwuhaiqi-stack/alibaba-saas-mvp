import { describe, expect, it } from "vitest";

import { extractJsonObject } from "../src/runs/alibaba_inquiry_capture_with_ollama";

describe("alibaba inquiry capture with ollama helpers", () => {
  it("extracts direct json payload", () => {
    expect(extractJsonObject('{"summary":"ok"}')).toBe('{"summary":"ok"}');
  });

  it("extracts fenced json payload", () => {
    expect(extractJsonObject('```json\n{"summary":"ok"}\n```')).toBe('{"summary":"ok"}');
  });

  it("extracts json object from wrapped content", () => {
    expect(extractJsonObject('Result: {"summary":"ok","businessMeaning":"done"} end')).toBe(
      '{"summary":"ok","businessMeaning":"done"}',
    );
  });
});
