import fs from "node:fs";
import path from "node:path";

import { loadAppConfig } from "../apps/control-plane/src/config/load";
import { launchBrowserSession } from "../packages/browser-worker/src/index";
import { DEFAULT_ALIBABA_PROFILE_ID } from "../apps/control-plane/src/runs/alibaba_real_readonly";

async function main() {
  const config = loadAppConfig();
  const tmpDir = path.join(config.app.rootDir, "tmp");
  const file = fs
    .readdirSync(tmpDir)
    .filter((name) => name.startsWith("alibaba-official-template-filled-logistics-") && name.endsWith(".xlsx"))
    .sort()
    .at(-1);
  if (!file) {
    throw new Error("No filled template file found");
  }
  const filePath = path.join(tmpDir, file);

  const session = await launchBrowserSession({
    executablePath: config.browser.executablePath,
    channel: config.browser.channel,
    headless: false,
    slowMoMs: 0,
    timeoutMs: 60000,
    profilesDir: config.browser.profilesDir,
    defaultProfileId: config.browser.defaultProfileId,
    defaultAccountId: config.browser.defaultAccountId,
    persistProfile: false,
    reuseCookies: true,
    storageStatePath: config.browser.storageStatePath,
    sessionConfig: { profileId: DEFAULT_ALIBABA_PROFILE_ID, persistProfile: false, reuseCookies: true },
  });

  const page = session.page;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("https://post.alibaba.com/product/management/bulkUpload.htm?spm=a2700.batch-easy-listing.0.0.4d553e5f6bfBMy", {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await page.waitForTimeout(4000);

  await page.locator("button.next-btn").nth(0).click({ force: true });
  const frameEl = await page.waitForSelector("iframe[name='category']", { timeout: 15000 });
  const frame = await frameEl.contentFrame();
  if (!frame) {
    throw new Error("No category frame");
  }

  await frame.locator(".category-list li").first().click({ force: true });
  await page.waitForFunction(() => {
    const button = document.querySelector(".next-dialog-footer button.next-btn-primary") as HTMLButtonElement | null;
    return Boolean(button && !button.disabled);
  }, { timeout: 15000 });
  await page.locator(".next-dialog-footer button.next-btn-primary").first().click({ force: true });
  await page.waitForSelector("iframe[name='category']", { state: "hidden", timeout: 15000 });

  const chooserPromise = page.waitForEvent("filechooser");
  await page.locator(".compo-upload .next-upload-inner button").click({ force: true });
  const chooser = await chooserPromise;
  await chooser.setFiles(filePath);
  await page.waitForTimeout(1500);

  const checkbox = page.locator(".next-checkbox input").first();
  const checked = await checkbox.isChecked().catch(() => false);
  if (!checked) {
    await checkbox.check({ force: true }).catch(() => undefined);
    await page.waitForTimeout(500);
  }

  await page.locator('button[successtitle="Pre-screening Complete"]').first().click({ force: true });
  await page.waitForTimeout(10000);

  const markerPath = path.join(tmpDir, "manual_hold_bulk_upload_ready.json");
  fs.writeFileSync(
    markerPath,
    JSON.stringify(
      {
        ready: true,
        filePath,
        instruction: "Manually click the Pre-screening Complete dialog confirm, then click 确认上传, then tell Codex what appears.",
        timestamp: new Date().toISOString(),
      },
      null,
      2,
    ),
    "utf8",
  );

  // Keep the browser session alive for manual interaction.
  await new Promise(() => {});
}

main().catch((error) => {
  const config = loadAppConfig();
  const markerPath = path.join(config.app.rootDir, "tmp", "manual_hold_bulk_upload_ready.json");
  fs.writeFileSync(
    markerPath,
    JSON.stringify(
      {
        ready: false,
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      },
      null,
      2,
    ),
    "utf8",
  );
  process.exitCode = 1;
});
