export function renderReadonlyPanelPage() {
  return `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Browser Brain Panel</title>
    <style>
      :root {
        color-scheme: light;
        --bg: #f4f1ea;
        --card: #fffdf8;
        --text: #1c1a17;
        --muted: #6c6256;
        --line: #d9d0c2;
        --accent: #146356;
        --accent-soft: #dff2ec;
        --danger: #9a2f2f;
        --danger-soft: #fde8e8;
      }

      * { box-sizing: border-box; }

      body {
        margin: 0;
        font-family: "Segoe UI", "PingFang SC", sans-serif;
        background:
          radial-gradient(circle at top right, #efe4ce 0, transparent 24rem),
          linear-gradient(180deg, #f8f3ea 0%, var(--bg) 100%);
        color: var(--text);
      }

      main {
        max-width: 1100px;
        margin: 0 auto;
        padding: 24px;
      }

      h1, h2, h3, p { margin-top: 0; }

      .hero {
        margin-bottom: 20px;
        padding: 24px;
        background: linear-gradient(135deg, #fff8e8 0%, #f3efe7 100%);
        border: 1px solid var(--line);
        border-radius: 16px;
      }

      .hero p {
        color: var(--muted);
        margin-bottom: 0;
      }

      .grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 16px;
      }

      .card {
        background: var(--card);
        border: 1px solid var(--line);
        border-radius: 16px;
        padding: 18px;
        box-shadow: 0 6px 24px rgba(28, 26, 23, 0.04);
      }

      .card.full { grid-column: 1 / -1; }
      .card.tall { min-height: 360px; }

      .badge {
        display: inline-block;
        padding: 4px 10px;
        border-radius: 999px;
        background: var(--accent-soft);
        color: var(--accent);
        font-size: 12px;
        font-weight: 600;
      }

      .badge.error {
        background: var(--danger-soft);
        color: var(--danger);
      }

      dl {
        display: grid;
        grid-template-columns: 140px 1fr;
        gap: 8px 12px;
        margin: 0;
      }

      dt { color: var(--muted); }
      dd { margin: 0; word-break: break-word; }

      form {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        margin-bottom: 14px;
      }

      input,
      textarea {
        width: 100%;
        padding: 12px 14px;
        border: 1px solid var(--line);
        border-radius: 12px;
        background: #fff;
        color: var(--text);
        font: inherit;
      }

      textarea {
        min-height: 140px;
        resize: vertical;
      }

      .stack {
        display: grid;
        gap: 12px;
        margin-bottom: 14px;
      }

      .field-label {
        display: block;
        margin-bottom: 6px;
        font-size: 13px;
        color: var(--muted);
      }

      button {
        border: 0;
        border-radius: 12px;
        padding: 12px 18px;
        background: var(--accent);
        color: #fff;
        font-weight: 600;
        cursor: pointer;
      }

      button.secondary {
        background: #c57a15;
      }

      button:disabled {
        opacity: 0.6;
        cursor: default;
      }

      .button-row {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        margin-bottom: 14px;
      }

      pre {
        margin: 0;
        padding: 14px;
        border-radius: 12px;
        border: 1px solid var(--line);
        background: #fbfaf7;
        overflow: auto;
        white-space: pre-wrap;
        word-break: break-word;
        font-size: 13px;
      }

      .message {
        margin-bottom: 12px;
        padding: 10px 12px;
        border-radius: 12px;
        border: 1px solid var(--line);
        background: #faf6ef;
        color: var(--muted);
      }

      .message.error {
        border-color: #efb3b3;
        background: var(--danger-soft);
        color: var(--danger);
      }

      .runs, .steps {
        display: grid;
        gap: 10px;
      }

      .run-item, .step-item {
        width: 100%;
        text-align: left;
        background: #fbfaf7;
        color: var(--text);
        border: 1px solid var(--line);
        padding: 12px 14px;
      }

      .run-item strong, .step-item strong {
        display: block;
        margin-bottom: 4px;
      }

      .run-item small, .step-item small {
        display: block;
        color: var(--muted);
      }

      .step-item small {
        margin-bottom: 4px;
      }

      .empty-state {
        padding: 14px;
        border: 1px dashed var(--line);
        border-radius: 12px;
        color: var(--muted);
        background: #fbfaf7;
      }

      .step-detail {
        border: 1px solid var(--line);
        border-radius: 12px;
        background: #fbfaf7;
        padding: 14px;
      }

      .hidden {
        display: none;
      }

      @media (max-width: 900px) {
        .grid { grid-template-columns: 1fr; }
        dl { grid-template-columns: 1fr; }
      }
    </style>
  </head>
  <body>
    <main>
      <section class="hero">
        <h1>Read-only Panel</h1>
        <p>This panel currently supports health, provider, recent runs, run detail, step detail, step evidence, plan preview, and preview-approved run start for taskFile or taskPayload.</p>
      </section>

      <section class="grid">
        <article class="card">
          <h2>Health</h2>
          <div id="health-badge" class="badge">Loading</div>
          <pre id="health-json">waiting...</pre>
        </article>

        <article class="card">
          <h2>Provider</h2>
          <div id="provider-badge" class="badge">Loading</div>
          <pre id="provider-json">waiting...</pre>
        </article>

        <article class="card full">
          <h2>Task Draft</h2>
          <form id="draft-form">
            <textarea id="task-prompt-input" name="taskPrompt" placeholder="用自然语言描述一个浏览器任务草案，例如：打开目标页面，观察页面内容，读取库存表格，读取表单，搜索 Ready to ship，最后输出摘要报告。"></textarea>
            <button id="draft-submit" type="submit">Draft Task</button>
          </form>
          <div id="draft-message" class="message">Draft Task converts a natural-language prompt into a validated taskPayloadDraft. It does not preview or run automatically.</div>
          <pre id="draft-result">No task draft loaded yet.</pre>
        </article>

        <article class="card full">
          <h2>Plan Preview</h2>
          <form id="plan-form">
            <div class="stack" style="width:100%;">
              <div>
                <label class="field-label" for="plan-task-file-input">taskFile</label>
                <input id="plan-task-file-input" name="taskFile" placeholder="apps/control-plane/demo/real-site-readonly-task.json" />
              </div>
              <div>
                <label class="field-label" for="plan-task-payload-input">taskPayload JSON</label>
                <textarea id="plan-task-payload-input" name="taskPayload" placeholder='{"taskId":"demo-task","title":"Demo task","goal":"...","startUrl":"https://example.com","allowedDomains":["example.com"],"expectedOutcome":"..."}'></textarea>
              </div>
            </div>
            <button id="plan-submit" type="submit">Preview Plan</button>
          </form>
          <div id="plan-message" class="message">Provide exactly one of taskFile or taskPayload JSON, then preview the real planner result.</div>
          <div id="approve-row" class="button-row hidden">
            <button id="approve-run-button" type="button" class="secondary">Approve & Run</button>
          </div>
          <pre id="plan-result">No plan preview loaded yet.</pre>
        </article>

        <article class="card full">
          <h2>Run Result</h2>
          <div id="run-task-message" class="message">Preview must succeed before a run can start.</div>
          <pre id="run-task-result">No run start result loaded yet.</pre>
        </article>

        <article class="card tall">
          <h2>Recent Runs</h2>
          <div id="runs-message" class="message">Loading recent runs...</div>
          <div id="runs-list" class="runs"></div>
        </article>

        <article class="card full">
          <h2>Run Query</h2>
          <form id="run-form">
            <input id="run-id-input" name="runId" placeholder="real-site-selenium-form-1774083867548" />
            <button id="run-submit" type="submit">Load Run</button>
          </form>
          <div id="run-message" class="message">Enter an existing runId to load the real run summary.</div>
          <dl>
            <dt>runId</dt><dd id="run-runId">-</dd>
            <dt>status</dt><dd id="run-status">-</dd>
            <dt>taskFile</dt><dd id="run-taskFile">-</dd>
            <dt>startedAt</dt><dd id="run-startedAt">-</dd>
            <dt>finishedAt</dt><dd id="run-finishedAt">-</dd>
            <dt>provider</dt><dd id="run-provider">-</dd>
            <dt>model</dt><dd id="run-model">-</dd>
            <dt>summary</dt><dd id="run-summary">-</dd>
          </dl>

          <h3 style="margin-top:16px;">evidencePaths</h3>
          <pre id="run-evidence">-</pre>

          <h3 style="margin-top:16px;">steps</h3>
          <div id="steps-message" class="message">Select a recent run or load a runId to view steps.</div>
          <div id="steps-list" class="steps">
            <div class="empty-state">No step data loaded yet.</div>
          </div>

          <h3 style="margin-top:16px;">step detail</h3>
          <div id="step-detail-message" class="message">Select a step to view minimal detail.</div>
          <div id="step-detail" class="step-detail">
            <div class="empty-state">No step selected.</div>
          </div>

          <h3 style="margin-top:16px;">step evidence</h3>
          <div id="step-evidence-message" class="message">Select a step to view minimal evidence.</div>
          <pre id="step-evidence">No step evidence selected.</pre>

          <h3 style="margin-top:16px;">final report</h3>
          <div id="final-report-message" class="message">Load a run to view the final report.</div>
          <pre id="final-report">No final report loaded yet.</pre>
        </article>
      </section>
    </main>

    <script>
      const healthBadge = document.getElementById("health-badge");
      const providerBadge = document.getElementById("provider-badge");
      const healthJson = document.getElementById("health-json");
      const providerJson = document.getElementById("provider-json");
      const planForm = document.getElementById("plan-form");
      const planTaskFileInput = document.getElementById("plan-task-file-input");
      const planTaskPayloadInput = document.getElementById("plan-task-payload-input");
      const draftForm = document.getElementById("draft-form");
      const taskPromptInput = document.getElementById("task-prompt-input");
      const draftMessage = document.getElementById("draft-message");
      const draftResult = document.getElementById("draft-result");
      const planMessage = document.getElementById("plan-message");
      const planResult = document.getElementById("plan-result");
      const approveRow = document.getElementById("approve-row");
      const approveRunButton = document.getElementById("approve-run-button");
      const runTaskMessage = document.getElementById("run-task-message");
      const runTaskResult = document.getElementById("run-task-result");
      const runsMessage = document.getElementById("runs-message");
      const runsList = document.getElementById("runs-list");
      const runForm = document.getElementById("run-form");
      const runInput = document.getElementById("run-id-input");
      const runMessage = document.getElementById("run-message");
      const runEvidence = document.getElementById("run-evidence");
      const stepsMessage = document.getElementById("steps-message");
      const stepsList = document.getElementById("steps-list");
      const stepDetailMessage = document.getElementById("step-detail-message");
      const stepDetail = document.getElementById("step-detail");
      const stepEvidenceMessage = document.getElementById("step-evidence-message");
      const stepEvidence = document.getElementById("step-evidence");
      const finalReportMessage = document.getElementById("final-report-message");
      const finalReport = document.getElementById("final-report");

      const runFields = {
        runId: document.getElementById("run-runId"),
        status: document.getElementById("run-status"),
        taskFile: document.getElementById("run-taskFile"),
        startedAt: document.getElementById("run-startedAt"),
        finishedAt: document.getElementById("run-finishedAt"),
        provider: document.getElementById("run-provider"),
        model: document.getElementById("run-model"),
        resultSummary: document.getElementById("run-summary"),
      };

      let approvedPreviewKind = null;
      let approvedTaskFile = null;
      let approvedTaskPayload = null;
      let approvedPreviewToken = null;
      let lastPreviewTaskFile = null;
      let lastPreviewPayload = null;
      let previewSucceeded = false;

      function setJson(target, value) {
        target.textContent = JSON.stringify(value, null, 2);
      }

      function setBadge(target, text, isError = false) {
        target.textContent = text;
        target.className = isError ? "badge error" : "badge";
      }

      function setMessage(target, text, isError = false) {
        target.textContent = text;
        target.className = isError ? "message error" : "message";
      }

      function resetPreviewApprovalState(message) {
        previewSucceeded = false;
        approvedPreviewKind = null;
        approvedTaskFile = null;
        approvedTaskPayload = null;
        approvedPreviewToken = null;
        lastPreviewTaskFile = null;
        lastPreviewPayload = null;
        approveRow.classList.add("hidden");
        if (message) {
          setMessage(runTaskMessage, message);
        }
      }

      function invalidatePreviewState(reason) {
        if (previewSucceeded || approvedPreviewToken || approvedTaskFile || lastPreviewTaskFile || lastPreviewPayload) {
          resetPreviewApprovalState(reason);
        }
      }

      async function loadJson(url) {
        const response = await fetch(url);
        const body = await response.json();
        if (!response.ok) {
          const error = new Error(body.message || "request_failed");
          error.payload = body;
          throw error;
        }
        return body;
      }

      async function postJson(url, payload) {
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
        const body = await response.json();
        if (!response.ok) {
          const error = new Error(body.message || "request_failed");
          error.payload = body;
          throw error;
        }
        return body;
      }

      async function draftTask() {
        const taskPrompt = taskPromptInput.value.trim();
        if (!taskPrompt) {
          throw new Error("taskPrompt must not be empty.");
        }

        setMessage(draftMessage, "Drafting structured taskPayload...");
        try {
          const data = await postJson("/api/panel/task-draft", { taskPrompt });
          planTaskFileInput.value = "";
          planTaskPayloadInput.value = JSON.stringify(data.taskPayloadDraft, null, 2);
          setJson(draftResult, data);
          resetPreviewApprovalState("Draft loaded into taskPayload. Preview Plan to continue.");
          setMessage(draftMessage, "Loaded taskPayloadDraft into the taskPayload JSON field. Preview Plan to continue.");
          setMessage(planMessage, "Task draft loaded. Review the generated taskPayload, then Preview Plan.");
        } catch (error) {
          setJson(draftResult, error.payload || { message: String(error) });
          setMessage(draftMessage, (error.payload && error.payload.message) || String(error), true);
        }
      }

      function collectPlanInput() {
        const taskFile = planTaskFileInput.value.trim();
        const taskPayloadText = planTaskPayloadInput.value.trim();

        if ((taskFile && taskPayloadText) || (!taskFile && !taskPayloadText)) {
          throw new Error("Provide exactly one of taskFile or taskPayload.");
        }

        if (taskFile) {
          return {
            kind: "taskFile",
            taskFile,
            payload: { taskFile },
          };
        }

        try {
          return {
            kind: "taskPayload",
            taskFile: "",
            taskPayload: JSON.parse(taskPayloadText),
            taskPayloadText,
            payload: { taskPayload: JSON.parse(taskPayloadText) },
          };
        } catch (error) {
          throw new Error("taskPayload must be valid JSON.");
        }
      }

      async function loadHealth() {
        try {
          const data = await loadJson("/api/panel/health");
          setBadge(healthBadge, data.status === "alive" ? "alive" : data.status);
          setJson(healthJson, data);
        } catch (error) {
          setBadge(healthBadge, "error", true);
          setJson(healthJson, error.payload || { message: String(error) });
        }
      }

      async function loadProvider() {
        try {
          const data = await loadJson("/api/panel/provider");
          setBadge(providerBadge, data.mode || "unknown");
          setJson(providerJson, data);
        } catch (error) {
          setBadge(providerBadge, "error", true);
          setJson(providerJson, error.payload || { message: String(error) });
        }
      }

      async function previewPlan(input) {
        setMessage(planMessage, "Loading real planner preview...");
        resetPreviewApprovalState("Waiting for preview before run.");
        try {
          const data = await postJson("/api/panel/plan", input.payload);
          if (!data.previewToken) {
            throw new Error("previewToken was not returned by /api/panel/plan");
          }

          setJson(planResult, data);
          previewSucceeded = true;
          approvedPreviewKind = input.kind;
          approvedTaskFile = input.kind === "taskFile" ? input.taskFile : null;
          approvedTaskPayload = input.kind === "taskPayload" ? input.taskPayload : null;
          approvedPreviewToken = data.previewToken;
          lastPreviewTaskFile = input.kind === "taskFile" ? input.taskFile : null;
          lastPreviewPayload = input.kind === "taskPayload" ? input.taskPayloadText : null;
          approveRow.classList.remove("hidden");
          setMessage(planMessage, input.kind === "taskFile" ? "Loaded real plan preview." : "Loaded real taskPayload plan preview.");
          setMessage(runTaskMessage, "Preview succeeded. Approve & Run is now available.");
        } catch (error) {
          setJson(planResult, error.payload || { message: String(error) });
          setMessage(planMessage, (error.payload && error.payload.message) || String(error), true);
        }
      }

      async function startRun(runInput, previewToken) {
        setMessage(runTaskMessage, "Starting real run...");
        try {
          const data = await postJson("/api/panel/run", Object.assign({}, runInput, { previewToken }));
          setJson(runTaskResult, data);
          setMessage(runTaskMessage, "Started and completed a real run.");
          if (data.runId) {
            runInput.value = data.runId;
            await loadRun(data.runId);
            await loadRecentRuns();
          }
        } catch (error) {
          setJson(runTaskResult, error.payload || { message: String(error) });
          setMessage(runTaskMessage, (error.payload && error.payload.message) || String(error), true);
        }
      }

      function renderRuns(runs) {
        runsList.innerHTML = "";
        if (!runs.length) {
          const empty = document.createElement("div");
          empty.className = "empty-state";
          empty.textContent = "No runs found in the current reports directory.";
          runsList.appendChild(empty);
          return;
        }

        for (const run of runs) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "run-item";
          button.innerHTML =
            "<strong>" + run.runId + "</strong>" +
            "<small>Status: " + (run.status || "-") + "</small>" +
            "<small>Provider: " + (run.provider || "-") + " / " + (run.model || "-") + "</small>" +
            "<small>Finished: " + (run.finishedAt || run.startedAt || "-") + "</small>" +
            "<small>Summary: " + (run.summary || "-") + "</small>";
          button.addEventListener("click", async () => {
            runInput.value = run.runId;
            await loadRun(run.runId);
          });
          runsList.appendChild(button);
        }
      }

      async function loadRecentRuns() {
        try {
          const data = await loadJson("/api/panel/runs");
          const runs = Array.isArray(data.runs) ? data.runs : [];
          setMessage(runsMessage, runs.length ? "Recent runs loaded from real reports." : "No recent runs found.");
          renderRuns(runs);
        } catch (error) {
          setMessage(runsMessage, (error.payload && error.payload.message) || String(error), true);
          renderRuns([]);
        }
      }

      function renderSteps(steps) {
        stepsList.innerHTML = "";
        if (!steps.length) {
          const empty = document.createElement("div");
          empty.className = "empty-state";
          empty.textContent = "No steps found for this run.";
          stepsList.appendChild(empty);
          return;
        }

        for (const step of steps) {
          const item = document.createElement("button");
          item.type = "button";
          item.className = "step-item";
          item.innerHTML =
            "<strong>" + step.stepIndex + ". " + step.title + "</strong>" +
            "<small>Status: " + (step.status || "-") + "</small>" +
            "<small>Kind: " + (step.kind || "-") + " / Tool: " + (step.tool || "-") + "</small>" +
            "<small>Summary: " + (step.summary || "-") + "</small>";
          item.addEventListener("click", async () => {
            await loadStepDetail(step.runId, step.stepIndex);
          });
          stepsList.appendChild(item);
        }
      }

      function renderStepDetail(step) {
        stepDetail.innerHTML = "";
        if (!step) {
          stepDetail.innerHTML = '<div class="empty-state">No step selected.</div>';
          return;
        }

        stepDetail.innerHTML =
          "<strong>" + step.stepIndex + ". " + step.title + "</strong>" +
          "<div style='margin-top:10px;'>" +
          "<div><strong>Status:</strong> " + (step.status || "-") + "</div>" +
          "<div><strong>Kind:</strong> " + (step.kind || "-") + "</div>" +
          "<div><strong>Tool:</strong> " + (step.tool || "-") + "</div>" +
          "<div><strong>Summary:</strong> " + (step.summary || "-") + "</div>" +
          "<div><strong>Input:</strong> " + (step.inputSummary || "-") + "</div>" +
          "<div><strong>Output:</strong> " + (step.outputSummary || "-") + "</div>" +
          "<div><strong>Verifier:</strong> " + (step.verifierSummary || "-") + "</div>" +
          "</div>";
      }

      function renderStepEvidence(evidence) {
        if (!evidence) {
          setJson(stepEvidence, { message: "No step evidence selected." });
          return;
        }

        const hasEvidence =
          (Array.isArray(evidence.artifacts) && evidence.artifacts.length > 0) ||
          (Array.isArray(evidence.notes) && evidence.notes.length > 0) ||
          Boolean(evidence.verifierSummary);

        if (!hasEvidence) {
          setJson(stepEvidence, { message: "No evidence found for this step." });
          return;
        }

        setJson(stepEvidence, evidence);
      }

      function renderFinalReport(data) {
        if (!data) {
          finalReport.textContent = "No final report loaded yet.";
          return;
        }

        if (data.status !== "completed") {
          finalReport.textContent = "Run is not completed yet. Final report will be available after completion.";
          return;
        }

        const blocks = [];
        if (data.finalSummary) {
          blocks.push("Final Summary\\n" + data.finalSummary);
        }
        if (data.reportMarkdown) {
          blocks.push("Report Markdown\\n" + data.reportMarkdown);
        }

        if (!blocks.length) {
          finalReport.textContent = "No final report found for this run.";
          return;
        }

        finalReport.textContent = blocks.join("\\n\\n");
      }

      async function loadFinalReport(runId) {
        setMessage(finalReportMessage, "Loading final report...");
        try {
          const data = await loadJson("/api/panel/runs/" + encodeURIComponent(runId) + "/final-report");
          renderFinalReport(data);

          if (data.status !== "completed") {
            setMessage(finalReportMessage, "Run is not completed yet. Final report will be available after completion.");
            return;
          }

          if (!data.finalSummary && !data.reportMarkdown) {
            setMessage(finalReportMessage, "No final report found for this run.");
            return;
          }

          setMessage(finalReportMessage, "Loaded final report from real artifacts.");
        } catch (error) {
          renderFinalReport(null);
          setMessage(finalReportMessage, (error.payload && error.payload.message) || String(error), true);
        }
      }

      async function loadStepEvidence(runId, stepIndex) {
        setMessage(stepEvidenceMessage, "Loading step evidence...");
        try {
          const data = await loadJson("/api/panel/runs/" + encodeURIComponent(runId) + "/steps/" + encodeURIComponent(stepIndex) + "/evidence");
          renderStepEvidence(data.evidence || null);
          setMessage(stepEvidenceMessage, data.evidence ? "Loaded minimal step evidence." : "No evidence found for this step.");
        } catch (error) {
          renderStepEvidence(null);
          setMessage(stepEvidenceMessage, (error.payload && error.payload.message) || String(error), true);
        }
      }

      async function loadStepDetail(runId, stepIndex) {
        setMessage(stepDetailMessage, "Loading step detail...");
        try {
          const data = await loadJson("/api/panel/runs/" + encodeURIComponent(runId) + "/steps/" + encodeURIComponent(stepIndex));
          renderStepDetail(data.step || null);
          setMessage(stepDetailMessage, data.step ? "Loaded real step detail." : "No step selected.");
          await loadStepEvidence(runId, stepIndex);
        } catch (error) {
          renderStepDetail(null);
          renderStepEvidence(null);
          setMessage(stepEvidenceMessage, (error.payload && error.payload.message) || String(error), true);
          setMessage(stepDetailMessage, (error.payload && error.payload.message) || String(error), true);
        }
      }

      async function loadRunSteps(runId) {
        setMessage(stepsMessage, "Loading run steps...");
        try {
          const data = await loadJson("/api/panel/runs/" + encodeURIComponent(runId) + "/steps");
          const steps = Array.isArray(data.steps) ? data.steps : [];
          setMessage(stepsMessage, steps.length ? "Loaded real step list." : "No steps found for this run.");
          renderSteps(steps);
          renderStepDetail(null);
          renderStepEvidence(null);
          setMessage(stepDetailMessage, "Select a step to view minimal detail.");
          setMessage(stepEvidenceMessage, "Select a step to view minimal evidence.");
        } catch (error) {
          renderSteps([]);
          renderStepDetail(null);
          renderStepEvidence(null);
          setMessage(stepEvidenceMessage, (error.payload && error.payload.message) || String(error), true);
          setMessage(stepDetailMessage, (error.payload && error.payload.message) || String(error), true);
          setMessage(stepsMessage, (error.payload && error.payload.message) || String(error), true);
        }
      }

      async function loadRun(runId) {
        setMessage(runMessage, "Loading real run data...");
        try {
          const data = await loadJson("/api/panel/runs/" + encodeURIComponent(runId));
          for (const [key, node] of Object.entries(runFields)) {
            node.textContent = data[key] ?? "-";
          }
          setMessage(runMessage, "Loaded real run summary.");
          setJson(runEvidence, data.evidencePaths || {});
          await loadFinalReport(runId);
          await loadRunSteps(runId);
        } catch (error) {
          for (const node of Object.values(runFields)) {
            node.textContent = "-";
          }
          setJson(runEvidence, error.payload || {});
          renderFinalReport(null);
          renderSteps([]);
          renderStepDetail(null);
          renderStepEvidence(null);
          setMessage(finalReportMessage, (error.payload && error.payload.message) || String(error), true);
          setMessage(stepsMessage, (error.payload && error.payload.message) || String(error), true);
          setMessage(stepDetailMessage, (error.payload && error.payload.message) || String(error), true);
          setMessage(stepEvidenceMessage, (error.payload && error.payload.message) || String(error), true);
          setMessage(runMessage, (error.payload && error.payload.message) || String(error), true);
        }
      }

      planTaskFileInput.addEventListener("input", () => {
        const currentTaskFile = planTaskFileInput.value.trim();
        if (!currentTaskFile || currentTaskFile !== lastPreviewTaskFile) {
          invalidatePreviewState(currentTaskFile ? "taskFile changed. Preview again before running." : "Enter taskFile or taskPayload before preview.");
        }
      });

      planTaskPayloadInput.addEventListener("input", () => {
        const currentPayload = planTaskPayloadInput.value.trim();
        if (!currentPayload || currentPayload !== lastPreviewPayload) {
          invalidatePreviewState(currentPayload ? "taskPayload changed. Preview again before continuing." : "Enter taskFile or taskPayload before preview.");
        }
      });

      planForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        try {
          const input = collectPlanInput();
          await previewPlan(input);
        } catch (error) {
          setJson(planResult, { message: String(error.message || error) });
          resetPreviewApprovalState("Preview must succeed before run.");
          setMessage(planMessage, String(error.message || error), true);
        }
      });

      draftForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        try {
          await draftTask();
        } catch (error) {
          setJson(draftResult, { message: String(error.message || error) });
          setMessage(draftMessage, String(error.message || error), true);
        }
      });

      approveRunButton.addEventListener("click", async () => {
        const currentTaskFile = planTaskFileInput.value.trim();
        const currentTaskPayload = planTaskPayloadInput.value.trim();
        if (!previewSucceeded || !approvedPreviewKind || !approvedPreviewToken) {
          resetPreviewApprovalState("Preview must succeed before run.");
          setMessage(planMessage, "Preview must succeed before run.", true);
          return;
        }

        if (approvedPreviewKind === "taskFile") {
          if (currentTaskPayload || !approvedTaskFile || currentTaskFile !== approvedTaskFile) {
            resetPreviewApprovalState("taskFile changed. Preview again before running.");
            setMessage(planMessage, "taskFile changed. Preview again before running.", true);
            return;
          }

          await startRun({ taskFile: approvedTaskFile }, approvedPreviewToken);
          return;
        }

        if (!approvedTaskPayload || !currentTaskPayload || currentTaskPayload !== lastPreviewPayload || currentTaskFile) {
          resetPreviewApprovalState("taskPayload changed. Preview again before running.");
          setMessage(planMessage, "taskPayload changed. Preview again before running.", true);
          return;
        }

        await startRun({ taskPayload: approvedTaskPayload }, approvedPreviewToken);
      });

      runForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const runId = runInput.value.trim();
        if (!runId) {
          setMessage(runMessage, "Please enter runId.", true);
          return;
        }
        await loadRun(runId);
      });

      loadHealth();
      loadProvider();
      loadRecentRuns();
    </script>
  </body>
</html>`;
}
