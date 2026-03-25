import { loadAppConfig } from "../src/config/load";
import {
  collectAlibabaExcelBulkUploadLearning,
  writeAlibabaExcelBulkUploadLearningReport,
} from "../src/runs/alibaba_excel_bulk_upload_learning";
import { DEFAULT_ALIBABA_PROFILE_ID } from "../src/runs/alibaba_real_readonly";

async function main() {
  const config = loadAppConfig();
  const profileId = process.env.ALIBABA_PROFILE_ID?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = process.env.ALIBABA_ACCOUNT_ID?.trim() || undefined;

  const report = await collectAlibabaExcelBulkUploadLearning(config, {
    profileId,
    accountId,
  });
  const paths = await writeAlibabaExcelBulkUploadLearningReport(config.app.reportsDir, report);

  console.log(
    JSON.stringify(
      {
        profileId,
        accountId,
        ...paths,
        capability: report.capability,
        learningSummary: report.learningSummary,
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
