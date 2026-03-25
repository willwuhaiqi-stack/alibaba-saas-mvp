import { loadAppConfig } from "../src/config/load";
import {
  collectAlibabaProductCenterFullReadonly,
  writeAlibabaProductCenterFullReadonlyReport,
} from "../src/runs/alibaba_product_center_full_readonly";
import { DEFAULT_ALIBABA_PRODUCT_LIST_URL, DEFAULT_ALIBABA_PROFILE_ID } from "../src/runs/alibaba_real_readonly";

async function main() {
  const config = loadAppConfig();
  const profileId = process.env.ALIBABA_PROFILE_ID?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = process.env.ALIBABA_ACCOUNT_ID?.trim() || undefined;
  const targetUrl = process.env.ALIBABA_PRODUCT_LIST_URL?.trim() || DEFAULT_ALIBABA_PRODUCT_LIST_URL;

  const report = await collectAlibabaProductCenterFullReadonly(config, {
    profileId,
    accountId,
    targetUrl,
  });
  const paths = await writeAlibabaProductCenterFullReadonlyReport(config.app.reportsDir, report);

  console.log(
    JSON.stringify(
      {
        profileId,
        accountId,
        targetUrl,
        ...paths,
        totalProductCount: report.totalProductCount,
        scannedPageCount: report.scannedPageCount,
        scannedItemCount: report.scannedItemCount,
        businessMeaning: report.businessMeaning,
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
