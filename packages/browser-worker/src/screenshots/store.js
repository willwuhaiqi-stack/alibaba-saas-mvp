import { promises as fs } from "node:fs";
import path from "node:path";
export async function persistScreenshot(page, screenshotsDir, label) {
    await fs.mkdir(screenshotsDir, { recursive: true });
    const safeLabel = label.replace(/[^a-z0-9-_]+/gi, "-").toLowerCase();
    const filePath = path.join(screenshotsDir, `${Date.now()}-${safeLabel}.png`);
    await page.screenshot({ path: filePath, fullPage: true });
    return filePath;
}
//# sourceMappingURL=store.js.map