import { loadAppConfig } from "../src/config/load";
import {
  runAlibabaExcelBulkUploadFileCheck,
  writeAlibabaExcelBulkUploadFileCheckReport,
} from "../src/runs/alibaba_excel_bulk_upload_file_check";
import { DEFAULT_ALIBABA_PROFILE_ID } from "../src/runs/alibaba_real_readonly";

async function main() {
  const config = loadAppConfig();
  const profileId = process.env.ALIBABA_PROFILE_ID?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = process.env.ALIBABA_ACCOUNT_ID?.trim() || undefined;

  const report = await runAlibabaExcelBulkUploadFileCheck(config, {
    profileId,
    accountId,
    submitUpload: process.env.ALIBABA_SUBMIT_UPLOAD === "1",
    useOfficialTemplate: process.env.ALIBABA_USE_OFFICIAL_TEMPLATE === "1",
  });
  const paths = await writeAlibabaExcelBulkUploadFileCheckReport(config.app.reportsDir, report);

  console.log(
    JSON.stringify(
      {
        profileId,
        accountId,
        ...paths,
        categorySelection: report.categorySelection,
        uploadCheck: report.uploadCheck,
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
