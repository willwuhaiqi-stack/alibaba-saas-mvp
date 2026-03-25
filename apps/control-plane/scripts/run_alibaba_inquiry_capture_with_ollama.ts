import { loadAppConfig } from "../src/config/load";
import {
  collectAlibabaInquiryCaptureWithOllama,
  writeAlibabaInquiryCaptureWithOllamaReport,
} from "../src/runs/alibaba_inquiry_capture_with_ollama";
import { DEFAULT_ALIBABA_MESSAGE_LIST_URL, DEFAULT_ALIBABA_PROFILE_ID } from "../src/runs/alibaba_real_readonly";

async function main() {
  const config = loadAppConfig();
  const profileId = process.env.ALIBABA_PROFILE_ID?.trim() || DEFAULT_ALIBABA_PROFILE_ID;
  const accountId = process.env.ALIBABA_ACCOUNT_ID?.trim() || undefined;
  const targetUrl = process.env.ALIBABA_MESSAGE_LIST_URL?.trim() || DEFAULT_ALIBABA_MESSAGE_LIST_URL;
  const ollamaModel = process.env.OLLAMA_MODEL?.trim() || "qwen2.5:7b";

  const report = await collectAlibabaInquiryCaptureWithOllama(config, {
    profileId,
    accountId,
    targetUrl,
    ollamaModel,
  });
  const paths = await writeAlibabaInquiryCaptureWithOllamaReport(config.app.reportsDir, report);

  console.log(
    JSON.stringify(
      {
        profileId,
        accountId,
        targetUrl,
        ollamaModel,
        ...paths,
        totalResultCount: report.totalResultCount,
        visibleRowCount: report.visibleRowCount,
        businessMeaning: report.businessMeaning,
        ollamaSummary: report.ollama?.summary ?? null,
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
