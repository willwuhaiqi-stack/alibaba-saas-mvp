import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

import { launchBrowserSession } from "@browser-brain/browser-worker";

import { loadAppConfig } from "../src/config/load";
import { DEFAULT_ALIBABA_LOGIN_URL, DEFAULT_ALIBABA_PROFILE_ID } from "../src/runs/alibaba_real_readonly";

async function main() {
  const config = loadAppConfig();
  const profileId = process.env.ALIBABA_PROFILE_ID?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = process.env.ALIBABA_ACCOUNT_ID?.trim() || undefined;
  const loginUrl = process.env.ALIBABA_LOGIN_URL?.trim() || DEFAULT_ALIBABA_LOGIN_URL;

  const session = await launchBrowserSession({
    executablePath: config.browser.executablePath,
    channel: config.browser.channel,
    headless: false,
    slowMoMs: config.browser.slowMoMs,
    timeoutMs: config.browser.timeoutMs,
    profilesDir: config.browser.profilesDir,
    defaultProfileId: config.browser.defaultProfileId,
    defaultAccountId: config.browser.defaultAccountId,
    persistProfile: true,
    reuseCookies: true,
    storageStatePath: config.browser.storageStatePath,
    sessionConfig: {
      profileId,
      accountId,
      persistProfile: true,
      reuseCookies: true,
    },
  });

  const sessionInfo = await session.getSessionInfo();
  await session.page.goto(loginUrl, { waitUntil: "domcontentloaded" });

  console.log(
    JSON.stringify(
      {
        status: "awaiting_manual_login",
        profileId,
        loginUrl,
        profileDir: sessionInfo.profileDir,
        storageStatePath: sessionInfo.storageStatePath,
        cookieStatePath: sessionInfo.cookieStatePath,
        instructions: [
          "Complete the Alibaba seller login in the opened browser window.",
          "After the real product-list page is reachable, return to this terminal and press Enter.",
        ],
      },
      null,
      2,
    ),
  );

  const rl = readline.createInterface({ input, output });
  await rl.question("");
  rl.close();

  const saved = await session.saveState();
  await session.close();

  console.log(
    JSON.stringify(
      {
        status: "saved",
        profileId,
        profileDir: saved.profileDir,
        storageStatePath: saved.storageStatePath,
        cookieStatePath: saved.cookieStatePath,
        loginState: saved.loginState,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
