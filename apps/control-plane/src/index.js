import { loadAppConfig } from "./config/load";
import { runTask } from "./api/run_task";
import { writeRunReport } from "./reports/write_report";
import { loadRunTaskOptionsFromEnv } from "./runs/human_approval";
import { loadTaskSpec } from "./runs/load_task";
async function main() {
    const config = loadAppConfig();
    const taskSpec = await loadTaskSpec(config.app.defaultTaskPath, config.app.rootDir);
    const runOptions = loadRunTaskOptionsFromEnv();
    const state = await runTask(config, taskSpec, runOptions);
    const reportPaths = await writeRunReport(config.app.reportsDir, state);
    console.log(JSON.stringify({
        taskId: state.taskId,
        runId: state.runId,
        status: state.finalReport?.status ?? state.status,
        summary: state.finalReport?.summary,
        reportPaths,
        browserSession: state.browserSession,
    }, null, 2));
}
main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
//# sourceMappingURL=index.js.map