import { loadAppConfig } from "../apps/control-plane/src/config/load";
import { launchBrowserSession } from "../packages/browser-worker/src/index";
import { DEFAULT_ALIBABA_PROFILE_ID } from "../apps/control-plane/src/runs/alibaba_real_readonly";

async function main() {
  const config = loadAppConfig();
  const session = await launchBrowserSession({
    executablePath: config.browser.executablePath,
    channel: config.browser.channel,
    headless: false,
    slowMoMs: config.browser.slowMoMs,
    timeoutMs: 60000,
    profilesDir: config.browser.profilesDir,
    defaultProfileId: config.browser.defaultProfileId,
    defaultAccountId: config.browser.defaultAccountId,
    persistProfile: false,
    reuseCookies: true,
    storageStatePath: config.browser.storageStatePath,
    sessionConfig: {
      profileId: DEFAULT_ALIBABA_PROFILE_ID,
      persistProfile: false,
      reuseCookies: true,
    },
  });

  try {
    const page = session.page;
    await page.goto("https://post.alibaba.com/product/publish.htm?itemId=1601727215969", {
      waitUntil: "domcontentloaded",
      timeout: 90000,
    });
    await page.waitForTimeout(12000);

    const input = page.locator('input[placeholder="输入价格"]').first();
    await input.click({ force: true });
    await input.fill("");
    await input.type("999.22", { delay: 60 });
    await page.keyboard.press("Tab");
    await page.waitForTimeout(800);

    const requests: Array<{ url: string; method: string; body: string | null }> = [];
    const onRequest = (request: { url: () => string; method: () => string; postData: () => string | null }) => {
      const url = request.url();
      if (/submitDraft\.json/i.test(url)) {
        requests.push({
          url,
          method: request.method(),
          body: request.postData(),
        });
      }
    };

    page.on("request", onRequest);
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll("button")) as HTMLButtonElement[];
      const target = buttons.find((button) => {
        const text = String(button.innerText || button.textContent || "")
          .replace(/\u00a0/g, " ")
          .replace(/\s+/g, " ")
          .trim();
        return text === "保存";
      });
      if (target) {
        target.click();
      }
    });
    await page.waitForTimeout(7000);
    page.off("request", onRequest);

    const uiValue = await input.inputValue().catch(() => null);
    console.log(
      JSON.stringify(
        {
          uiValue,
          submitDraftRequest: requests[0] ?? null,
        },
        null,
        2,
      ),
    );
  } finally {
    await session.close().catch(() => undefined);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
