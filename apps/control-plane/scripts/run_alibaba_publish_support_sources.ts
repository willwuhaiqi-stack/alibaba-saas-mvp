import { loadAppConfig } from "../src/config/load";
import { DEFAULT_ALIBABA_PROFILE_ID } from "../src/runs/alibaba_real_readonly";
import {
  collectAlibabaPublishSupportSources,
  writeAlibabaPublishSupportSourcesReport,
} from "../src/runs/alibaba_publish_support_sources";

async function main() {
  const config = loadAppConfig();
  const profileId = process.env.ALIBABA_PROFILE_ID?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = process.env.ALIBABA_ACCOUNT_ID?.trim() || undefined;
  const report = await collectAlibabaPublishSupportSources(config, { profileId, accountId });
  const paths = await writeAlibabaPublishSupportSourcesReport(config.app.reportsDir, report);

  console.log(
    JSON.stringify(
      {
        profileId,
        accountId,
        businessMeaning: report.businessMeaning,
        imageBankVisibleAssetCount: report.imageBank.visibleAssetCount,
        shippingTemplateOptions: report.publishForm.shippingTemplate?.options.length ?? 0,
        logisticsPropertyOptions: report.publishForm.logisticsProperty?.options.length ?? 0,
        detailRequirementLines: report.publishForm.detailRequirementLines.length,
        jsonPath: paths.jsonPath,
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
