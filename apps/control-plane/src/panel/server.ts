import http from "node:http";

import { loadAppConfig } from "../config/load";
import { buildPlanPreview } from "./plan_preview";
import { getBackofficePanelSummary, getBackofficeActionCommand, runBackofficeAction, type BackofficeActionName } from "./backoffice_hub";
import { buildProviderStatus } from "./provider_status";
import { renderOperationsConsolePage } from "./operations_console_page";
import { renderReadonlyPanelPage } from "./readonly_page";
import { startPanelRun } from "./run_start";
import { getRunFinalReport, getRunStatus, getRunStepDetail, getRunStepEvidence, getRunSteps, listRecentRuns } from "./run_status";
import { buildTaskDraft } from "./task_draft";
import {
  executeAlibabaLowRiskWriteAction,
  executeAlibabaLowRiskWriteConclusionState,
  executeAlibabaLowRiskWriteDetailProbe,
  executeAlibabaLowRiskWriteDryRun,
  executeAlibabaLowRiskWriteTopology,
} from "../runs/alibaba_low_risk_write_sample";
import { executeBackofficeOperationCapabilityV1 } from "../runs/backoffice_operation_capability";

function sendJson(response: http.ServerResponse, statusCode: number, payload: unknown): void {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(payload, null, 2));
}

function sendHtml(response: http.ServerResponse, statusCode: number, payload: string): void {
  response.writeHead(statusCode, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(payload);
}

async function readJsonBody(request: http.IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) {
    return {};
  }

  return JSON.parse(raw);
}

async function main() {
  const config = loadAppConfig();
  const host = process.env.BRAIN_PANEL_HOST?.trim() || "127.0.0.1";
  const port = Number(process.env.BRAIN_PANEL_PORT ?? "4310");

  const server = http.createServer(async (request, response) => {
    const method = request.method ?? "GET";
    const url = new URL(request.url ?? "/", `http://${host}:${port}`);

    if (method === "GET" && url.pathname === "/") {
      sendHtml(response, 200, renderReadonlyPanelPage());
      return;
    }

    if (method === "GET" && url.pathname === "/ops") {
      sendHtml(response, 200, renderOperationsConsolePage());
      return;
    }

    if (method === "GET" && url.pathname === "/api/panel/health") {
      sendJson(response, 200, {
        ok: true,
        service: "control-plane-panel",
        status: "alive",
        checkedAt: new Date().toISOString(),
      });
      return;
    }

    if (method === "GET" && url.pathname === "/api/panel/provider") {
      sendJson(response, 200, buildProviderStatus(config));
      return;
    }

    if (method === "GET" && url.pathname === "/api/panel/backoffice/summary") {
      sendJson(response, 200, getBackofficePanelSummary(config));
      return;
    }

    if (method === "POST" && url.pathname === "/api/panel/backoffice/write-sample/dry-run") {
      try {
        const body = (await readJsonBody(request)) as {
          profileId?: string;
          accountId?: string;
          targetUrl?: string;
        };
        const result = await executeAlibabaLowRiskWriteDryRun(config, {
          profileId: body.profileId,
          accountId: body.accountId,
          targetUrl: body.targetUrl,
        });
        sendJson(response, 200, {
          ok: true,
          kind: "dry_run",
          manifestPath: result.manifestPath,
          reportJsonPath: result.reportJsonPath,
          reportMarkdownPath: result.reportMarkdownPath,
          status: result.report.status,
          confirmationCode: result.report.confirmationCode,
          summary: getBackofficePanelSummary(config),
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        sendJson(response, 500, {
          ok: false,
          error: "backoffice_write_sample_dry_run_failed",
          message,
        });
      }
      return;
    }

    if (method === "POST" && url.pathname === "/api/panel/backoffice/write-sample/topology") {
      try {
        const body = (await readJsonBody(request)) as {
          profileId?: string;
          accountId?: string;
          targetUrl?: string;
        };
        const result = await executeAlibabaLowRiskWriteTopology(config, {
          profileId: body.profileId,
          accountId: body.accountId,
          targetUrl: body.targetUrl,
        });
        sendJson(response, 200, {
          ok: true,
          kind: "topology",
          manifestPath: result.manifestPath,
          reportJsonPath: result.reportJsonPath,
          reportMarkdownPath: result.reportMarkdownPath,
          summary: getBackofficePanelSummary(config),
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        sendJson(response, 500, {
          ok: false,
          error: "backoffice_write_sample_topology_failed",
          message,
        });
      }
      return;
    }

    if (method === "POST" && url.pathname === "/api/panel/backoffice/write-sample/detail-probe") {
      try {
        const body = (await readJsonBody(request)) as {
          profileId?: string;
          accountId?: string;
          targetUrl?: string;
        };
        const result = await executeAlibabaLowRiskWriteDetailProbe(config, {
          profileId: body.profileId,
          accountId: body.accountId,
          targetUrl: body.targetUrl,
        });
        sendJson(response, 200, {
          ok: true,
          kind: "detail_probe",
          manifestPath: result.manifestPath,
          reportJsonPath: result.reportJsonPath,
          reportMarkdownPath: result.reportMarkdownPath,
          summary: getBackofficePanelSummary(config),
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        sendJson(response, 500, {
          ok: false,
          error: "backoffice_write_sample_detail_probe_failed",
          message,
        });
      }
      return;
    }

    if (method === "POST" && url.pathname === "/api/panel/backoffice/write-sample/conclusion-state") {
      try {
        const result = await executeAlibabaLowRiskWriteConclusionState(config);
        sendJson(response, 200, {
          ok: true,
          kind: "conclusion_state",
          manifestPath: result.manifestPath,
          reportJsonPath: result.reportJsonPath,
          reportMarkdownPath: result.reportMarkdownPath,
          status: result.report.latestDiff.changeLevel,
          summary: getBackofficePanelSummary(config),
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        sendJson(response, 500, {
          ok: false,
          error: "backoffice_write_sample_conclusion_state_failed",
          message,
        });
      }
      return;
    }

    if (method === "POST" && url.pathname === "/api/panel/backoffice/write-sample/capability") {
      try {
        const result = await executeBackofficeOperationCapabilityV1(config.app.reportsDir);
        sendJson(response, 200, {
          ok: true,
          kind: "operation_capability",
          manifestPath: result.manifestPath,
          reportJsonPath: result.reportJsonPath,
          reportMarkdownPath: result.reportMarkdownPath,
          status: result.report.capability.currentState,
          summary: getBackofficePanelSummary(config),
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        sendJson(response, 500, {
          ok: false,
          error: "backoffice_operation_capability_failed",
          message,
        });
      }
      return;
    }

    if (method === "POST" && url.pathname === "/api/panel/backoffice/write-sample/execute") {
      try {
        const body = (await readJsonBody(request)) as {
          dryRunManifestPath?: string;
          confirmationCode?: string;
          confirmed?: boolean;
          profileId?: string;
          accountId?: string;
        };
        if (!body.dryRunManifestPath?.trim()) {
          sendJson(response, 400, {
            ok: false,
            error: "invalid_request",
            message: "dryRunManifestPath is required",
          });
          return;
        }

        const result = await executeAlibabaLowRiskWriteAction(config, {
          dryRunManifestPath: body.dryRunManifestPath.trim(),
          confirmationCode: body.confirmationCode,
          confirmed: body.confirmed,
          profileId: body.profileId,
          accountId: body.accountId,
        });
        sendJson(response, 200, {
          ok: true,
          kind: "execution",
          manifestPath: result.manifestPath,
          reportJsonPath: result.reportJsonPath,
          reportMarkdownPath: result.reportMarkdownPath,
          status: result.report.status,
          summary: getBackofficePanelSummary(config),
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        sendJson(response, 500, {
          ok: false,
          error: "backoffice_write_sample_execution_failed",
          message,
        });
      }
      return;
    }

    const backofficeActionMatch = method === "POST"
      ? url.pathname.match(/^\/api\/panel\/backoffice\/actions\/([^/]+)$/)
      : null;
    if (backofficeActionMatch) {
      const actionName = decodeURIComponent(backofficeActionMatch[1] ?? "") as BackofficeActionName;
      if (!getBackofficeActionCommand(actionName)) {
        sendJson(response, 404, {
          ok: false,
          error: "not_found",
          message: `Unsupported backoffice action: ${actionName}`,
        });
        return;
      }

      try {
        const result = await runBackofficeAction(config, actionName);
        sendJson(response, result.status === "completed" ? 200 : 500, result);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        sendJson(response, 500, {
          ok: false,
          error: "backoffice_action_failed",
          message,
        });
      }
      return;
    }

    if (method === "GET" && url.pathname === "/api/panel/runs") {
      sendJson(response, 200, {
        runs: listRecentRuns(config, 10),
      });
      return;
    }

    if (method === "POST" && url.pathname === "/api/panel/plan") {
      try {
        const body = await readJsonBody(request);
        const preview = await buildPlanPreview(config, (body ?? {}) as { taskFile?: string; taskPayload?: unknown });
        sendJson(response, 200, preview);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const statusCode =
          message.includes("taskFile is required") ||
          message.includes("Provide exactly one of taskFile or taskPayload") ||
          message.includes("taskPayload is invalid") ||
          message.includes("Task file was not found") ||
          message.includes("Unexpected token")
            ? 400
            : 500;
        sendJson(response, statusCode, {
          ok: false,
          error: statusCode === 400 ? "invalid_request" : "planner_failed",
          message,
        });
      }
      return;
    }

    if (method === "POST" && url.pathname === "/api/panel/task-draft") {
      try {
        const body = await readJsonBody(request);
        const draft = await buildTaskDraft(config, (body ?? {}) as { taskPrompt?: string });
        sendJson(response, 200, draft);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const statusCode =
          message.includes("taskPrompt must not be empty") ||
          message.includes("taskPrompt is too vague") ||
          message.includes("Unable to draft") ||
          message.includes("Unable to parse taskSpec JSON") ||
          message.includes("Provider task understanding response did not include required fields")
            ? 400
            : 500;
        sendJson(response, statusCode, {
          ok: false,
          error: statusCode === 400 ? "invalid_request" : "draft_failed",
          message,
        });
      }
      return;
    }

    if (method === "POST" && url.pathname === "/api/panel/run") {
      try {
        const body = await readJsonBody(request);
        const result = await startPanelRun(config, (body ?? {}) as { taskFile?: string; previewToken?: string });
        sendJson(response, 200, result);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const statusCode =
          message.includes("taskFile is required") ||
          message.includes("Provide exactly one of taskFile or taskPayload") ||
          message.includes("taskPayload is invalid") ||
          message.includes("previewToken is required") ||
          message.includes("No active preview token exists") ||
          message.includes("previewToken is invalid") ||
          message.includes("previewToken does not match") ||
          message.includes("Task file was not found") ||
          message.includes("Unexpected token")
            ? 400
            : 500;
        sendJson(response, statusCode, {
          ok: false,
          error: statusCode === 400 ? "invalid_request" : "run_failed",
          message,
        });
      }
      return;
    }

    const runStepEvidenceMatch = method === "GET"
      ? url.pathname.match(/^\/api\/panel\/runs\/([^/]+)\/steps\/(\d+)\/evidence$/)
      : null;
    if (runStepEvidenceMatch) {
      const runId = runStepEvidenceMatch[1];
      const stepIndexRaw = runStepEvidenceMatch[2];
      if (!runId || !stepIndexRaw) {
        sendJson(response, 404, {
          ok: false,
          error: "not_found",
          message: "Run identifier or step index is missing",
        });
        return;
      }

      const decodedRunId = decodeURIComponent(runId);
      const stepIndex = Number(stepIndexRaw);
      const stepEvidence = getRunStepEvidence(config, decodedRunId, stepIndex);
      if (!stepEvidence) {
        sendJson(response, 404, {
          ok: false,
          error: "not_found",
          message: `Run ${decodedRunId} was not found`,
        });
        return;
      }

      if (!stepEvidence.evidence) {
        sendJson(response, 404, {
          ok: false,
          error: "not_found",
          message: `Step ${stepIndex} was not found for run ${decodedRunId}`,
        });
        return;
      }

      sendJson(response, 200, stepEvidence);
      return;
    }

    const runFinalReportMatch = method === "GET"
      ? url.pathname.match(/^\/api\/panel\/runs\/([^/]+)\/final-report$/)
      : null;
    if (runFinalReportMatch) {
      const runId = runFinalReportMatch[1];
      if (!runId) {
        sendJson(response, 404, {
          ok: false,
          error: "not_found",
          message: "Run identifier is missing",
        });
        return;
      }

      const decodedRunId = decodeURIComponent(runId);
      const finalReport = getRunFinalReport(config, decodedRunId);
      if (!finalReport) {
        sendJson(response, 404, {
          ok: false,
          error: "not_found",
          message: `Run ${decodedRunId} was not found`,
        });
        return;
      }

      sendJson(response, 200, finalReport);
      return;
    }

    const runStepDetailMatch = method === "GET"
      ? url.pathname.match(/^\/api\/panel\/runs\/([^/]+)\/steps\/(\d+)$/)
      : null;
    if (runStepDetailMatch) {
      const runId = runStepDetailMatch[1];
      const stepIndexRaw = runStepDetailMatch[2];
      if (!runId || !stepIndexRaw) {
        sendJson(response, 404, {
          ok: false,
          error: "not_found",
          message: "Run identifier or step index is missing",
        });
        return;
      }

      const decodedRunId = decodeURIComponent(runId);
      const stepIndex = Number(stepIndexRaw);
      const stepDetail = getRunStepDetail(config, decodedRunId, stepIndex);
      if (!stepDetail) {
        sendJson(response, 404, {
          ok: false,
          error: "not_found",
          message: `Run ${decodedRunId} was not found`,
        });
        return;
      }

      if (!stepDetail.step) {
        sendJson(response, 404, {
          ok: false,
          error: "not_found",
          message: `Step ${stepIndex} was not found for run ${decodedRunId}`,
        });
        return;
      }

      sendJson(response, 200, stepDetail);
      return;
    }

    const runStepsMatch = method === "GET" ? url.pathname.match(/^\/api\/panel\/runs\/([^/]+)\/steps$/) : null;
    if (runStepsMatch) {
      const runId = runStepsMatch[1];
      if (!runId) {
        sendJson(response, 404, {
          ok: false,
          error: "not_found",
          message: `Run identifier is missing`,
        });
        return;
      }

      const decodedRunId = decodeURIComponent(runId);
      const runSteps = getRunSteps(config, decodedRunId);
      if (!runSteps) {
        sendJson(response, 404, {
          ok: false,
          error: "not_found",
          message: `Run ${decodedRunId} was not found`,
        });
        return;
      }

      sendJson(response, 200, runSteps);
      return;
    }

    const runMatch = method === "GET" ? url.pathname.match(/^\/api\/panel\/runs\/([^/]+)$/) : null;
    if (runMatch) {
      const runId = runMatch[1];
      if (!runId) {
        sendJson(response, 404, {
          ok: false,
          error: "not_found",
          message: `Run identifier is missing`,
        });
        return;
      }

      const decodedRunId = decodeURIComponent(runId);
      const runStatus = getRunStatus(config, decodedRunId);
      if (!runStatus) {
        sendJson(response, 404, {
          ok: false,
          error: "not_found",
          message: `Run ${decodedRunId} was not found`,
        });
        return;
      }

      sendJson(response, 200, runStatus);
      return;
    }

    sendJson(response, 404, {
      ok: false,
      error: "not_found",
      message: `No route for ${method} ${url.pathname}`,
    });
  });

  server.listen(port, host, () => {
    console.log(
      JSON.stringify(
        {
          service: "control-plane-panel",
          host,
          port,
          providerPath: `http://${host}:${port}/api/panel/provider`,
          healthPath: `http://${host}:${port}/api/panel/health`,
        },
        null,
        2,
      ),
    );
  });
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
