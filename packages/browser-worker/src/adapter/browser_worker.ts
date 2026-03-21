import type { ZodTypeAny } from "zod";

import type { BrowserActionInstruction, BrowserSessionInfo, PageMeta, StructuredPerception } from "@browser-brain/shared";

export interface BrowserWorker {
  initSession(): Promise<BrowserSessionInfo>;
  openPage(url: string): Promise<PageMeta>;
  observe(instruction: string): Promise<StructuredPerception>;
  extract<T>(instruction: string, schema: ZodTypeAny, mode?: "table" | "form" | "generic"): Promise<T>;
  act(instruction: string, action: BrowserActionInstruction): Promise<PageMeta>;
  screenshot(label: string): Promise<string>;
  getPageMeta(): Promise<PageMeta>;
  getSessionInfo(): Promise<BrowserSessionInfo>;
  closeSession(): Promise<void>;
}
