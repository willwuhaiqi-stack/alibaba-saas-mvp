import { loadAppConfig } from "../src/config/load";
import { prepareAlibabaBulkUploadAttachment } from "../src/runs/alibaba_prepare_bulk_upload_attachment";
import { DEFAULT_ALIBABA_PROFILE_ID } from "../src/runs/alibaba_real_readonly";

async function main() {
  const config = loadAppConfig();
  const profileId = process.env.ALIBABA_PROFILE_ID?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = process.env.ALIBABA_ACCOUNT_ID?.trim() || undefined;
  const report = await prepareAlibabaBulkUploadAttachment(config, { profileId, accountId });

  console.log(
    JSON.stringify(
      {
        profileId,
        accountId,
        filePath: report.filePath,
        fileName: report.fileName,
        productTitle: report.productTitle,
        shippingTemplateId: report.shippingTemplateId,
        logisticsProperty: report.logisticsProperty,
        imageUrl: report.imageUrl,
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
