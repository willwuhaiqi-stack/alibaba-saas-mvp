import { promises as fs } from "node:fs";
import path from "node:path";
import type { Page } from "playwright";

export async function persistScreenshot(page: Page, screenshotsDir: string, label: string): Promise<string> {
  await fs.mkdir(screenshotsDir, { recursive: true });
  const safeLabel = label.replace(/[^a-z0-9-_]+/gi, "-").toLowerCase();
  const filePath = path.join(screenshotsDir, `${Date.now()}-${safeLabel}.png`);
  await page.screenshot({ path: filePath, fullPage: true });
  return filePath;
}

