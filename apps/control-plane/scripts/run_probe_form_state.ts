import { launchBrowserSession } from "@browser-brain/browser-worker";

import { loadAppConfig } from "../src/config/load";
import { DEFAULT_ALIBABA_PROFILE_ID } from "../src/runs/alibaba_real_readonly";
import { inspectFormFieldState } from "../src/runs/probes/form_state_probe";

function parseSelectors(value: string | undefined) {
  const raw = (value ?? "").trim();
  if (!raw) {
    return [
      ".compo-upload",
      ".compo-agreement .next-checkbox input",
      'button[successtitle="Pre-screening Complete"]',
      'button[successtitle="Submit Complete"]',
    ];
  }
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

async function main() {
  const config = loadAppConfig();
  const profileId = process.env.ALIBABA_PROFILE_ID?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = process.env.ALIBABA_ACCOUNT_ID?.trim() || config.browser.defaultAccountId;
  const url = process.env.PROBE_URL?.trim() || "https://post.alibaba.com/product/management/bulkUpload.htm";
  const selectors = parseSelectors(process.env.PROBE_SELECTORS);
  const { page, close } = await launchBrowserSession({
    executablePath: config.browser.executablePath,
    channel: config.browser.channel,
    headless: false,
    slowMoMs: config.browser.slowMoMs,
    timeoutMs: config.browser.timeoutMs,
    profilesDir: config.browser.profilesDir,
    defaultProfileId: config.browser.defaultProfileId,
    defaultAccountId: config.browser.defaultAccountId,
    persistProfile: config.browser.persistProfile,
    reuseCookies: config.browser.reuseCookies,
    storageStatePath: config.browser.storageStatePath,
    sessionConfig: {
      profileId,
      accountId,
      persistProfile: true,
      reuseCookies: true,
    },
  });
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForTimeout(3000);
    const states = [];
    for (const selector of selectors) {
      states.push(await inspectFormFieldState(page, selector));
    }
    console.log(
      JSON.stringify(
        {
          url,
          selectors,
          states,
        },
        null,
        2,
      ),
    );
  } finally {
    await close().catch(() => undefined);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
