export function renderReadonlyPanelPage() {
  return `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>浏览器大脑控制面板 / Browser Brain Panel</title>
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
        --ink-soft: #f7f1e4;
        --shadow: 0 10px 32px rgba(28, 26, 23, 0.06);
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
        max-width: 1320px;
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

      .hero-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 14px;
      }

      .anchor-nav {
        position: sticky;
        top: 0;
        z-index: 5;
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-bottom: 18px;
        padding: 12px;
        background: rgba(255, 253, 248, 0.92);
        border: 1px solid var(--line);
        border-radius: 14px;
        backdrop-filter: blur(6px);
      }

      .anchor-nav a {
        padding: 8px 12px;
        border-radius: 999px;
        background: var(--ink-soft);
        color: var(--text);
        text-decoration: none;
        font-size: 13px;
        font-weight: 600;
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
        box-shadow: var(--shadow);
      }

      .card.full { grid-column: 1 / -1; }
      .card.tall { min-height: 360px; }

      .section-stack {
        display: flex;
        flex-direction: column;
        gap: 18px;
      }

      .section-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 16px;
      }

      .compact-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 12px;
      }

      .overview-grid {
        display: grid;
        grid-template-columns: 1.15fr 0.85fr;
        gap: 16px;
      }

      .boundary-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        margin-top: 14px;
      }

      .split-workspace {
        display: grid;
        grid-template-columns: 360px minmax(0, 1fr);
        gap: 16px;
      }

      .workspace-sidebar,
      .workspace-main {
        display: grid;
        gap: 16px;
        align-content: start;
      }

      .summary-card,
      .workspace-panel,
      .report-card,
      .capability-card {
        border: 1px solid var(--line);
        border-radius: 14px;
        background: #fbfaf7;
        padding: 14px;
      }

      .card-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 14px;
      }

      .card-header p {
        margin-bottom: 0;
      }

      .muted-copy {
        color: var(--muted);
      }

      .pill-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 10px;
        border: 1px solid var(--line);
        border-radius: 999px;
        background: #fff;
        font-size: 12px;
        color: var(--muted);
      }

      .kpi-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 12px;
        margin-bottom: 14px;
      }

      .kpi-card {
        padding: 14px;
        border: 1px solid var(--line);
        border-radius: 14px;
        background: #fbfaf7;
      }

      .kpi-card small {
        display: block;
        margin-bottom: 6px;
        color: var(--muted);
      }

      .kpi-card strong {
        display: block;
        font-size: 18px;
      }

      .notice-card {
        padding: 14px;
        border: 1px solid var(--line);
        border-radius: 14px;
        background: #fff;
      }

      .notice-card strong {
        display: block;
        margin-bottom: 8px;
      }

      .notice-card.warn {
        background: #fff7ec;
        border-color: #e3bf84;
      }

      .report-cards,
      .capability-groups {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 14px;
      }

      .capability-groups {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .report-topline {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
      }

      .capability-state {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin: 8px 0;
      }

      .capability-list,
      .recommendation-list {
        display: grid;
        gap: 10px;
      }

      .report-card.priority {
        background: linear-gradient(180deg, #fff9ee 0%, #fbfaf7 100%);
        border-color: #d9b986;
      }

      #delivery-overview { order: 1; }
      #capability-section { order: 2; }
      #run-workspace { order: 3; }
      #reports-section { order: 4; }
      #task-workbench { order: 5; }
      #technical-evidence { order: 6; }

      .report-label,
      .status-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 8px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 700;
        border: 1px solid var(--line);
        background: #fff;
        color: var(--text);
      }

      .status-chip.success {
        color: var(--accent);
        background: var(--accent-soft);
        border-color: #bad8d1;
      }

      .status-chip.guarded {
        color: #9a5b10;
        background: #fff2df;
        border-color: #e3bf84;
      }

      .status-chip.blocked {
        color: var(--danger);
        background: var(--danger-soft);
        border-color: #efb3b3;
      }

      .status-chip.readonly {
        color: #275f89;
        background: #e9f4ff;
        border-color: #b6d5ef;
      }

      .report-actions,
      .demo-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 10px;
      }

      .demo-actions button {
        flex: 1 1 160px;
      }

      .hero-callout {
        padding: 14px 16px;
        border: 1px solid #bad8d1;
        border-radius: 14px;
        background: #f5fcf9;
      }

      .hero-callout strong {
        display: block;
        margin-bottom: 8px;
      }

      .boundary-list,
      .overview-support-list {
        margin: 0;
        padding-left: 18px;
        color: var(--muted);
      }

      .boundary-list li,
      .overview-support-list li {
        margin-bottom: 6px;
      }

      .semantic-callout {
        margin-bottom: 12px;
        padding: 12px 14px;
        border: 1px solid #bad8d1;
        border-radius: 12px;
        background: #f1fbf8;
      }

      .semantic-callout strong {
        display: block;
        margin-bottom: 6px;
      }

      .semantic-callout p {
        margin: 0;
      }

      .support-note {
        margin-top: 10px;
        padding: 10px 12px;
        border-radius: 12px;
        border: 1px dashed var(--line);
        background: #fff;
        color: var(--muted);
        font-size: 12px;
      }

      .support-note.internal {
        background: #faf7f0;
      }

      .details-block {
        margin-top: 12px;
        border-top: 1px dashed var(--line);
        padding-top: 12px;
      }

      .details-block summary {
        cursor: pointer;
        font-weight: 600;
        color: var(--text);
      }

      .workbench-summary {
        margin-bottom: 14px;
      }

      .workspace-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }

      .run-highlight {
        display: grid;
        gap: 10px;
      }

      .run-highlight .semantic-callout {
        margin-bottom: 0;
      }

      .result-hero {
        display: grid;
        gap: 10px;
      }

      .result-hero strong {
        font-size: 16px;
      }

      .result-keyline {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .result-keyline .pill,
      .result-keyline .status-chip {
        background: #fff;
      }

      .result-supporting {
        display: grid;
        gap: 8px;
      }

      .result-supporting .muted-copy {
        margin: 0;
      }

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
        .section-grid,
        .compact-grid,
        .overview-grid,
        .split-workspace,
        .report-cards,
        .capability-groups,
        .boundary-grid,
        .kpi-grid { grid-template-columns: 1fr; }
        dl { grid-template-columns: 1fr; }
        .anchor-nav {
          position: static;
        }
      }
    </style>
  </head>
  <body>
    <main>
      <section class="hero">
        <h1>只读控制面板 / Read-only Panel</h1>
        <p>当前页面不是独立运营前台，而是 Browser Brain 中枢、capability 平台与 readonly invocation 交付基线的统一验收控制台。</p>
        <div class="hero-meta">
          <span class="badge">Readonly Invocation Delivery Baseline V1</span>
          <span class="pill">当前模式: readonly only</span>
          <span class="pill">正式层级: L8</span>
        </div>
      </section>

      <nav class="anchor-nav">
        <a href="#delivery-overview">交付总览</a>
        <a href="#capability-section">当前已支持能力</a>
        <a href="#run-workspace">快速查看结果</a>
        <a href="#reports-section">交付报告</a>
        <a href="#task-workbench">任务工作台</a>
        <a href="#technical-evidence">详细记录</a>
      </nav>

      <section class="section-stack">
        <article class="card full" id="delivery-overview">
          <div class="card-header">
            <div>
              <h2>Delivery Overview / 交付总览</h2>
              <p>负责人进入页面后，应先看到这版的交付边界、已支持 capability、推荐验收 run 和风险边界，而不是先被任务工作台占住首屏。</p>
            </div>
            <div class="pill-row">
              <span class="pill">版本: <strong id="delivery-overview-version">Readonly Invocation Delivery Baseline V1</strong></span>
              <span class="pill">模式: <strong id="delivery-overview-mode">readonly only</strong></span>
            </div>
          </div>
          <div class="kpi-grid">
            <div class="kpi-card">
              <small>已支持 invocation capability</small>
              <strong id="delivery-overview-capability-count">3</strong>
            </div>
            <div class="kpi-card">
              <small>当前交付形态</small>
              <strong id="delivery-overview-shape">中枢 + capability + readonly invocation</strong>
            </div>
            <div class="kpi-card">
              <small>首选验收入口</small>
              <strong id="delivery-overview-entry">Panel + Final Report</strong>
            </div>
            <div class="kpi-card">
              <small>健康状态 / Provider</small>
              <div class="pill-row" style="margin-top:8px;">
                <span id="health-badge" class="badge">加载中 / Loading</span>
                <span id="provider-badge" class="badge">加载中 / Loading</span>
              </div>
            </div>
          </div>
          <div class="boundary-grid">
            <div class="hero-callout">
              <strong id="delivery-overview-status">当前已形成可交付 readonly invocation V1 基线。</strong>
              <div id="delivery-overview-demo-summary" class="muted-copy">当前可演示 3 条真实 readonly invocation 验收链，适合负责人快速浏览与内测说明。</div>
            </div>
            <div class="notice-card warn">
              <strong>当前交付边界</strong>
              <ul id="delivery-overview-supported-scope" class="overview-support-list">
                <li>支持 3 个真实 readonly invocation capability</li>
                <li>支持 panel 与 final report 双验收入口</li>
                <li>支持 empty 业务语义成功判定</li>
              </ul>
            </div>
          </div>
          <div class="overview-grid">
            <div class="summary-card">
              <h3>当前支持能力</h3>
              <div id="delivery-overview-supported-list" class="capability-list">
                <div class="empty-state">尚未加载可交付 capability 清单。</div>
              </div>
            </div>
            <div class="summary-card">
              <h3>当前不包含范围</h3>
              <pre id="delivery-overview-excluded-scope">尚未加载交付边界。</pre>
            </div>
          </div>
          <div class="summary-card" style="margin-top:16px;">
            <h3>推荐验收入口</h3>
            <div id="delivery-overview-recommended-runs" class="recommendation-list">
              <div class="empty-state">尚未加载推荐 demo runs。</div>
            </div>
          </div>
          <details class="details-block">
            <summary>查看健康检查与 Provider 原始 JSON</summary>
            <div class="section-grid" style="margin-top:12px;">
              <pre id="health-json">等待中 / waiting...</pre>
              <pre id="provider-json">等待中 / waiting...</pre>
            </div>
          </details>
        </article>

        <article class="card full" id="task-workbench">
          <div class="card-header">
            <div>
              <h2>Task Workbench / 任务工作台（工程使用）</h2>
              <p>Task Draft、Plan Preview 和 Approve & Run 保留不动，但默认收起，避免占住首屏。</p>
            </div>
            <div class="workspace-actions">
              <button id="task-workbench-toggle" type="button" class="secondary">展开任务工作台</button>
            </div>
          </div>
          <div id="task-workbench-hint" class="message workbench-summary">当前以交付验收优先。只有需要临时起草任务、预览计划或手动启动 run 时，再展开任务工作台。</div>
          <div id="task-workbench-body" class="hidden">
            <div class="section-grid">
              <article class="workspace-panel">
                <h3>任务草案 / Task Draft</h3>
                <form id="draft-form">
                  <textarea id="task-prompt-input" name="taskPrompt" placeholder="用自然语言描述一个浏览器任务草案，例如：打开目标页面，观察页面内容，读取库存表格，读取表单，搜索 Ready to ship，最后输出摘要报告。"></textarea>
                  <button id="draft-submit" type="submit">起草任务 / Draft Task</button>
                </form>
                <div id="draft-message" class="message">Draft Task 会把自然语言提示词转换成通过校验的 taskPayloadDraft，但不会自动预览或自动执行。</div>
                <pre id="draft-result">尚未加载任务草案 / No task draft loaded yet.</pre>
              </article>

              <article class="workspace-panel">
                <h3>计划预览 / Plan Preview</h3>
                <form id="plan-form">
                  <div class="stack" style="width:100%;">
                    <div>
                      <label class="field-label" for="plan-task-file-input">任务文件 / taskFile</label>
                      <input id="plan-task-file-input" name="taskFile" placeholder="apps/control-plane/demo/real-site-readonly-task.json" />
                    </div>
                    <div>
                      <label class="field-label" for="plan-task-payload-input">任务载荷 JSON / taskPayload JSON</label>
                      <textarea id="plan-task-payload-input" name="taskPayload" placeholder='{"taskId":"demo-task","title":"Demo task","goal":"...","startUrl":"https://example.com","allowedDomains":["example.com"],"expectedOutcome":"..."}'></textarea>
                    </div>
                  </div>
                  <button id="plan-submit" type="submit">预览计划 / Preview Plan</button>
                </form>
                <div id="plan-message" class="message">请在 taskFile 和 taskPayload JSON 二选一后，再预览真实 planner 的输出。</div>
                <div id="approve-row" class="button-row hidden">
                  <button id="approve-run-button" type="button" class="secondary">确认并运行 / Approve & Run</button>
                </div>
                <pre id="plan-result">尚未加载计划预览 / No plan preview loaded yet.</pre>
              </article>
            </div>
            <article class="workspace-panel" style="margin-top:16px;">
              <h3>运行结果 / Run Result</h3>
              <div id="run-task-message" class="message">必须先完成 Preview，才能启动 run。</div>
              <pre id="run-task-result">尚未加载运行结果 / No run start result loaded yet.</pre>
            </article>
          </div>
        </article>

        <article class="card full" id="reports-section">
          <div class="card-header">
            <div>
              <h2>Delivery Reports / 交付报告</h2>
              <p>先看交付概览卡，再决定是否打开全文。最新报告内容入口保留，但默认不再占主屏。</p>
            </div>
          </div>
          <div id="backoffice-reports-message" class="message">正在加载最新平台报告...</div>
          <div class="report-cards">
            <article class="report-card">
              <div class="report-topline">
                <span class="report-label">Backoffice</span>
              </div>
              <h3>Alibaba Backoffice Latest</h3>
              <div id="backoffice-alibaba-latest-meta" class="muted-copy">-</div>
              <div id="backoffice-alibaba-latest-summary" class="semantic-callout">尚未加载摘要。</div>
              <details class="details-block">
                <summary>查看全文</summary>
                <pre id="backoffice-alibaba-latest-content">尚未加载 Alibaba backoffice latest report.</pre>
              </details>
            </article>
            <article class="report-card">
              <div class="report-topline">
                <span class="report-label">Platform</span>
              </div>
              <h3>Platform Capability Latest</h3>
              <div id="backoffice-platform-latest-meta" class="muted-copy">-</div>
              <div id="backoffice-platform-latest-summary" class="semantic-callout">尚未加载摘要。</div>
              <details class="details-block">
                <summary>查看全文</summary>
                <pre id="backoffice-platform-latest-content">尚未加载 backoffice platform latest report.</pre>
              </details>
            </article>
            <article class="report-card priority">
              <div class="report-topline">
                <span class="report-label">Delivery Baseline</span>
                <span class="status-chip readonly">V1</span>
              </div>
              <h3>Readonly Invocation Delivery Baseline</h3>
              <div id="backoffice-readonly-delivery-latest-meta" class="muted-copy">-</div>
              <div id="backoffice-readonly-delivery-latest-summary" class="semantic-callout">尚未加载摘要。</div>
              <details class="details-block">
                <summary>查看全文</summary>
                <pre id="backoffice-readonly-delivery-latest-content">尚未加载 readonly invocation delivery baseline report.</pre>
              </details>
            </article>
          </div>
        </article>

        <article class="card full" id="capability-section">
          <div class="card-header">
            <div>
              <h2>Supported Capabilities / 当前已支持能力</h2>
              <p>先按是否支持 invocation 分组，再按需展开技术细节。能力对象数据来源仍然是现有 capability summary 主链。</p>
            </div>
          </div>
          <div id="backoffice-capability-summary" class="message">正在加载平台能力对象分组视图...</div>
          <div class="capability-groups">
            <div class="summary-card">
              <h3>可直接演示的能力</h3>
              <div id="backoffice-capability-supported-list" class="capability-list">
                <div class="empty-state">尚未加载已支持 invocation 的 capability。</div>
              </div>
            </div>
            <div class="summary-card">
              <h3>已注册但暂不支持直接演示</h3>
              <div id="backoffice-capability-guarded-list" class="capability-list">
                <div class="empty-state">尚未加载 guarded capability。</div>
              </div>
            </div>
          </div>
          <details class="details-block">
            <summary>查看原始能力对象摘要</summary>
            <pre id="backoffice-capability-overview">尚未加载平台能力对象列表。</pre>
          </details>
        </article>

        <article class="card full" id="run-workspace">
          <div class="card-header">
            <div>
              <h2>Quick Acceptance / 快速查看结果</h2>
              <p>左侧先选推荐 demo run 或手动查询，右侧按 Summary / Step Detail / Evidence / Final Report 的顺序完成验收。</p>
            </div>
          </div>
          <div class="split-workspace">
            <div class="workspace-sidebar">
              <article class="workspace-panel">
                <h3>推荐演示入口</h3>
                <div id="workspace-recommended-runs" class="recommendation-list">
                  <div class="empty-state">尚未加载推荐 demo runs。</div>
                </div>
              </article>

              <article class="workspace-panel">
                <h3>手动查询运行记录</h3>
                <form id="run-form">
                  <input id="run-id-input" name="runId" placeholder="real-site-selenium-form-1774083867548" />
                  <button id="run-submit" type="submit">加载 Run / Load Run</button>
                </form>
                <div id="run-message" class="message">输入已有的 runId 以加载真实运行摘要。</div>
              </article>

              <article class="workspace-panel">
                <h3>最近运行记录</h3>
                <div id="runs-message" class="message">正在加载最近的 runs...</div>
                <div id="runs-list" class="runs"></div>
              </article>

              <article class="workspace-panel">
                <h3>处理过程时间线</h3>
                <div id="steps-message" class="message">请选择最近的 run 或手动加载 runId 以查看步骤列表。</div>
                <div id="steps-list" class="steps">
                  <div class="empty-state">尚未加载步骤数据。</div>
                </div>
              </article>
            </div>

            <div class="workspace-main">
              <article class="workspace-panel">
                <h3>结果总览</h3>
                <div id="run-highlight" class="run-highlight">
                  <div class="empty-state">尚未加载运行摘要亮点。</div>
                </div>
                <dl style="margin-top:14px;">
                  <dt>runId</dt><dd id="run-runId">-</dd>
                  <dt>状态 / status</dt><dd id="run-status">-</dd>
                  <dt>任务文件 / taskFile</dt><dd id="run-taskFile">-</dd>
                  <dt>开始时间 / startedAt</dt><dd id="run-startedAt">-</dd>
                  <dt>结束时间 / finishedAt</dt><dd id="run-finishedAt">-</dd>
                  <dt>提供方 / provider</dt><dd id="run-provider">-</dd>
                  <dt>模型 / model</dt><dd id="run-model">-</dd>
                  <dt>摘要 / summary</dt><dd id="run-summary">-</dd>
                </dl>
              </article>

              <article class="workspace-panel">
                <h3>关键步骤说明</h3>
                <div id="step-detail-message" class="message">请选择一个步骤以查看最小详情。</div>
                <div id="step-detail" class="step-detail">
                  <div class="empty-state">尚未选择步骤。</div>
                </div>
              </article>

              <article class="workspace-panel">
                <h3>最终报告摘要</h3>
                <div id="final-report-message" class="message">加载一个 run 后即可查看最终报告。</div>
                <pre id="final-report">尚未加载最终报告 / No final report loaded yet.</pre>
              </article>

              <details class="workspace-panel">
                <summary>查看技术证据</summary>
                <div style="margin-top:12px;">
                  <h4>证据路径 / evidencePaths</h4>
                  <pre id="run-evidence">-</pre>
                  <h4 style="margin-top:12px;">步骤证据 / step evidence</h4>
                  <div id="step-evidence-message" class="message">请选择一个步骤以查看最小证据。</div>
                  <pre id="step-evidence">尚未选择步骤证据 / No step evidence selected.</pre>
                </div>
              </details>
            </div>
          </div>
        </article>

        <article class="card full" id="technical-evidence">
          <div class="card-header">
            <div>
              <h2>Details & Technical Trace / 详细记录与技术追溯</h2>
              <p>技术细节保留，但默认后置。主视图先看交付结论，再按需展开 P1、变化摘要、运营大脑和写样板证据。</p>
            </div>
          </div>
          <div class="section-grid">
            <details class="workspace-panel" open>
              <summary>P1 Upgrade Status</summary>
              <div id="backoffice-p1-message" class="message" style="margin-top:12px;">正在加载 P1 升级状态...</div>
              <pre id="backoffice-p1-summary">尚未加载 P1 upgrade status.</pre>
            </details>

            <details class="workspace-panel" open>
              <summary>Recent Backoffice Runs</summary>
              <div id="backoffice-history-message" class="message" style="margin-top:12px;">正在加载最近巡检历史...</div>
              <pre id="backoffice-history">尚未加载最近巡检历史。</pre>
            </details>

            <details class="workspace-panel">
              <summary>Changes Since Previous</summary>
              <div id="backoffice-changes-message" class="message" style="margin-top:12px;">正在加载变化摘要...</div>
              <pre id="backoffice-changes">尚未加载变化摘要。</pre>
            </details>

            <details class="workspace-panel">
              <summary>Operations Brain</summary>
              <div id="backoffice-brain-message" class="message" style="margin-top:12px;">正在加载运营大脑研判...</div>
              <pre id="backoffice-brain">尚未加载运营大脑。</pre>
            </details>
          </div>

          <details class="workspace-panel" style="margin-top:16px;">
            <summary>Low-risk Write Sample / 低风险写操作样板</summary>
            <div style="margin-top:12px;">
              <div id="backoffice-write-message" class="message">先执行 dry-run 预演，人工确认后才允许单商品单动作真实执行。</div>
              <pre id="backoffice-write-capability-result">尚未加载平台能力对象视图。</pre>
              <pre id="backoffice-write-contract" style="margin-top:12px;">尚未加载候选动作契约。</pre>
              <div class="button-row" style="margin-top:12px;">
                <button id="backoffice-write-capability" type="button" class="secondary">刷新平台能力对象</button>
                <button id="backoffice-write-topology" type="button" class="secondary">运行动作拓扑勘测</button>
                <button id="backoffice-write-detail-probe" type="button" class="secondary">运行详情页探测</button>
                <button id="backoffice-write-conclusion-state" type="button" class="secondary">固化结论态 / 刷新重开规则</button>
                <button id="backoffice-write-dry-run" type="button" class="secondary">运行 Dry-run 预演</button>
              </div>
              <pre id="backoffice-write-topology-result" style="margin-top:12px;">尚未加载动作拓扑结果。</pre>
              <pre id="backoffice-write-detail-probe-result" style="margin-top:12px;">尚未加载详情/编辑页探测结果。</pre>
              <pre id="backoffice-write-conclusion-result" style="margin-top:12px;">尚未加载结论态等待结果。</pre>
              <dl style="margin-top:12px;">
                <dt>Dry-run Manifest</dt><dd><input id="backoffice-write-dry-run-manifest" placeholder="执行 dry-run 后自动填充 manifest 路径" /></dd>
                <dt>确认口令</dt><dd><input id="backoffice-write-confirm-code" placeholder="输入 Dry-run 输出的 confirmationCode" /></dd>
                <dt>人工确认</dt><dd><input id="backoffice-write-confirm-text" placeholder='输入 CONFIRM 才允许真实执行' /></dd>
              </dl>
              <div class="button-row" style="margin-top:12px;">
                <button id="backoffice-write-execute" type="button">确认后执行单商品动作</button>
              </div>
              <pre id="backoffice-write-dry-run-result" style="margin-top:12px;">尚未加载 dry-run 结果。</pre>
              <pre id="backoffice-write-execution-result" style="margin-top:12px;">尚未加载真实执行结果。</pre>
            </div>
          </details>

          <details class="workspace-panel" style="margin-top:16px;">
            <summary>Backoffice Actions / 后台动作入口</summary>
            <div style="margin-top:12px;">
              <div id="backoffice-actions-message" class="message">点击按钮可直接触发已有真实链路，并在完成后自动刷新结果。</div>
              <div class="button-row">
                <button id="backoffice-action-audit" type="button">运行 Alibaba Audit</button>
                <button id="backoffice-action-inventory" type="button">运行 Inventory V1</button>
                <button id="backoffice-action-p1-upgrade" type="button">运行 P1 Upgrade</button>
                <button id="backoffice-action-platform" type="button">运行 Platform V1</button>
              </div>
              <pre id="backoffice-action-result">尚未执行后台运营平台动作。</pre>
            </div>
          </details>

          <details class="workspace-panel" style="margin-top:16px;">
            <summary>真实状态说明</summary>
            <pre id="backoffice-state-guide" style="margin-top:12px;">尚未加载状态说明。</pre>
          </details>
        </article>
      </section>
    </main>

    <script>
      const healthBadge = document.getElementById("health-badge");
      const providerBadge = document.getElementById("provider-badge");
      const healthJson = document.getElementById("health-json");
      const providerJson = document.getElementById("provider-json");
      const deliveryOverviewVersion = document.getElementById("delivery-overview-version");
      const deliveryOverviewMode = document.getElementById("delivery-overview-mode");
      const deliveryOverviewCapabilityCount = document.getElementById("delivery-overview-capability-count");
      const deliveryOverviewStatus = document.getElementById("delivery-overview-status");
      const deliveryOverviewDemoSummary = document.getElementById("delivery-overview-demo-summary");
      const deliveryOverviewSupportedScope = document.getElementById("delivery-overview-supported-scope");
      const deliveryOverviewSupportedList = document.getElementById("delivery-overview-supported-list");
      const deliveryOverviewExcludedScope = document.getElementById("delivery-overview-excluded-scope");
      const deliveryOverviewRecommendedRuns = document.getElementById("delivery-overview-recommended-runs");
      const taskWorkbenchToggle = document.getElementById("task-workbench-toggle");
      const taskWorkbenchHint = document.getElementById("task-workbench-hint");
      const taskWorkbenchBody = document.getElementById("task-workbench-body");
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
      const backofficeReportsMessage = document.getElementById("backoffice-reports-message");
      const backofficeAlibabaLatestMeta = document.getElementById("backoffice-alibaba-latest-meta");
      const backofficePlatformLatestMeta = document.getElementById("backoffice-platform-latest-meta");
      const backofficeReadonlyDeliveryLatestMeta = document.getElementById("backoffice-readonly-delivery-latest-meta");
      const backofficeAlibabaLatestSummary = document.getElementById("backoffice-alibaba-latest-summary");
      const backofficePlatformLatestSummary = document.getElementById("backoffice-platform-latest-summary");
      const backofficeReadonlyDeliveryLatestSummary = document.getElementById("backoffice-readonly-delivery-latest-summary");
      const backofficeAlibabaLatestContent = document.getElementById("backoffice-alibaba-latest-content");
      const backofficePlatformLatestContent = document.getElementById("backoffice-platform-latest-content");
      const backofficeReadonlyDeliveryLatestContent = document.getElementById("backoffice-readonly-delivery-latest-content");
      const backofficeP1Message = document.getElementById("backoffice-p1-message");
      const backofficeP1Summary = document.getElementById("backoffice-p1-summary");
      const backofficeHistoryMessage = document.getElementById("backoffice-history-message");
      const backofficeHistory = document.getElementById("backoffice-history");
      const backofficeChangesMessage = document.getElementById("backoffice-changes-message");
      const backofficeChanges = document.getElementById("backoffice-changes");
      const backofficeBrainMessage = document.getElementById("backoffice-brain-message");
      const backofficeBrain = document.getElementById("backoffice-brain");
      const backofficeCapabilitySummary = document.getElementById("backoffice-capability-summary");
      const backofficeCapabilitySupportedList = document.getElementById("backoffice-capability-supported-list");
      const backofficeCapabilityGuardedList = document.getElementById("backoffice-capability-guarded-list");
      const backofficeCapabilityOverview = document.getElementById("backoffice-capability-overview");
      const backofficeWriteMessage = document.getElementById("backoffice-write-message");
      const backofficeWriteCapabilityButton = document.getElementById("backoffice-write-capability");
      const backofficeWriteCapabilityResult = document.getElementById("backoffice-write-capability-result");
      const backofficeWriteContract = document.getElementById("backoffice-write-contract");
      const backofficeWriteTopologyButton = document.getElementById("backoffice-write-topology");
      const backofficeWriteTopologyResult = document.getElementById("backoffice-write-topology-result");
      const backofficeWriteDetailProbeButton = document.getElementById("backoffice-write-detail-probe");
      const backofficeWriteDetailProbeResult = document.getElementById("backoffice-write-detail-probe-result");
      const backofficeWriteConclusionStateButton = document.getElementById("backoffice-write-conclusion-state");
      const backofficeWriteConclusionResult = document.getElementById("backoffice-write-conclusion-result");
      const backofficeWriteDryRunButton = document.getElementById("backoffice-write-dry-run");
      const backofficeWriteDryRunManifestInput = document.getElementById("backoffice-write-dry-run-manifest");
      const backofficeWriteConfirmCodeInput = document.getElementById("backoffice-write-confirm-code");
      const backofficeWriteConfirmTextInput = document.getElementById("backoffice-write-confirm-text");
      const backofficeWriteExecuteButton = document.getElementById("backoffice-write-execute");
      const backofficeWriteDryRunResult = document.getElementById("backoffice-write-dry-run-result");
      const backofficeWriteExecutionResult = document.getElementById("backoffice-write-execution-result");
      const backofficeActionsMessage = document.getElementById("backoffice-actions-message");
      const backofficeActionResult = document.getElementById("backoffice-action-result");
      const backofficeStateGuide = document.getElementById("backoffice-state-guide");
      const backofficeActionAudit = document.getElementById("backoffice-action-audit");
      const backofficeActionInventory = document.getElementById("backoffice-action-inventory");
      const backofficeActionP1Upgrade = document.getElementById("backoffice-action-p1-upgrade");
      const backofficeActionPlatform = document.getElementById("backoffice-action-platform");
      const runsMessage = document.getElementById("runs-message");
      const runsList = document.getElementById("runs-list");
      const runForm = document.getElementById("run-form");
      const runInput = document.getElementById("run-id-input");
      const runMessage = document.getElementById("run-message");
      const runHighlight = document.getElementById("run-highlight");
      const runEvidence = document.getElementById("run-evidence");
      const workspaceRecommendedRuns = document.getElementById("workspace-recommended-runs");
      const stepsMessage = document.getElementById("steps-message");
      const stepsList = document.getElementById("steps-list");
      const stepDetailMessage = document.getElementById("step-detail-message");
      const stepDetail = document.getElementById("step-detail");
      const stepEvidenceMessage = document.getElementById("step-evidence-message");
      const stepEvidence = document.getElementById("step-evidence");
      const finalReportMessage = document.getElementById("final-report-message");
      const finalReport = document.getElementById("final-report");
      const hasBackofficeSection =
        Boolean(backofficeReportsMessage) &&
        Boolean(backofficeAlibabaLatestMeta) &&
        Boolean(backofficePlatformLatestMeta) &&
        Boolean(backofficeAlibabaLatestContent) &&
        Boolean(backofficePlatformLatestContent) &&
        Boolean(backofficeP1Message) &&
        Boolean(backofficeP1Summary) &&
        Boolean(backofficeHistoryMessage) &&
        Boolean(backofficeHistory) &&
        Boolean(backofficeChangesMessage) &&
        Boolean(backofficeChanges) &&
        Boolean(backofficeBrainMessage) &&
        Boolean(backofficeBrain) &&
        Boolean(backofficeActionsMessage) &&
        Boolean(backofficeActionResult) &&
        Boolean(backofficeStateGuide) &&
        Boolean(backofficeActionAudit) &&
        Boolean(backofficeActionInventory) &&
        Boolean(backofficeActionP1Upgrade) &&
        Boolean(backofficeActionPlatform);
      const hasBackofficeWriteSection =
        hasBackofficeSection &&
        Boolean(backofficeWriteMessage) &&
        Boolean(backofficeWriteCapabilityButton) &&
        Boolean(backofficeWriteCapabilityResult) &&
        Boolean(backofficeWriteContract) &&
        Boolean(backofficeWriteTopologyButton) &&
        Boolean(backofficeWriteTopologyResult) &&
        Boolean(backofficeWriteDetailProbeButton) &&
        Boolean(backofficeWriteDetailProbeResult) &&
        Boolean(backofficeWriteConclusionStateButton) &&
        Boolean(backofficeWriteConclusionResult) &&
        Boolean(backofficeWriteDryRunButton) &&
        Boolean(backofficeWriteDryRunManifestInput) &&
        Boolean(backofficeWriteConfirmCodeInput) &&
        Boolean(backofficeWriteConfirmTextInput) &&
        Boolean(backofficeWriteExecuteButton) &&
        Boolean(backofficeWriteDryRunResult) &&
        Boolean(backofficeWriteExecutionResult);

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
      let latestBackofficeSummaryData = null;
      let latestRecentRunsData = [];
      let latestLoadedRunData = null;
      const deliveryBaselineConfig = [
        {
          capabilityId: "alibaba.data_insights.dashboard_readonly_monitor",
          title: "Alibaba 数据参谋只读监控",
          purpose: "查看数据参谋看板是否处于稳定的只读监控状态",
          demoCommand: "npm.cmd run brain:capability-invocation:demo",
          runPattern: /^brain-capability-invocation-demo-/,
        },
        {
          capabilityId: "alibaba.trade_management.list_state_monitor",
          title: "Alibaba 交易管理列表状态监控",
          purpose: "检查交易管理列表是否可达、当前是否有数据",
          demoCommand: "npm.cmd run brain:capability-invocation:trade-demo",
          runPattern: /^brain-capability-invocation-trade-demo-/,
        },
        {
          capabilityId: "alibaba.inquiry_communication.list_state_monitor",
          title: "Alibaba 商机沟通列表状态监控",
          purpose: "检查商机沟通列表是否可达、当前是否有数据",
          demoCommand: "npm.cmd run brain:capability-invocation:inquiry-demo",
          runPattern: /^brain-capability-invocation-inquiry-demo-/,
        },
      ];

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

      function escapeHtml(value) {
        return String(value ?? "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;");
      }

      function toggleTaskWorkbench(forceExpand) {
        if (!taskWorkbenchBody || !taskWorkbenchToggle) {
          return;
        }
        const shouldExpand = typeof forceExpand === "boolean"
          ? forceExpand
          : taskWorkbenchBody.classList.contains("hidden");
        taskWorkbenchBody.classList[shouldExpand ? "remove" : "add"]("hidden");
        taskWorkbenchToggle.textContent = shouldExpand ? "收起任务工作台" : "展开任务工作台";
        if (taskWorkbenchHint) {
          taskWorkbenchHint.textContent = shouldExpand
            ? "任务工作台已展开。你可以继续起草任务、预览计划或手动启动 run。"
            : "当前以交付验收优先。只有需要临时起草任务、预览计划或手动启动 run 时，再展开任务工作台。";
        }
      }

      function extractReportSummary(content) {
        if (!content || typeof content !== "string") {
          return "尚未加载摘要。";
        }

        const lines = content
          .split(/\\r?\\n/)
          .map((line) => line.trim())
          .filter((line) => line.length > 0 && !line.startsWith("#"));

        for (const line of lines) {
          if (line.startsWith("- ")) {
            return line.slice(2);
          }
        }

        return lines[0] || "尚未加载摘要。";
      }

      function parseReadonlyDeliveryReport(content) {
        const parsed = {
          versionName: "Readonly Invocation Delivery Baseline V1",
          deliveryScope: [],
          excludedScope: [],
          supportedCapabilities: [],
        };

        if (!content || typeof content !== "string") {
          return parsed;
        }

        const lines = content.split(/\\r?\\n/);
        let current = null;
        let activeSection = "";
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (line.startsWith("- versionName:")) {
            parsed.versionName = line.split(":").slice(1).join(":").trim() || parsed.versionName;
            continue;
          }
          if (line === "## Delivery Scope Freeze") {
            activeSection = "deliveryScope";
            continue;
          }
          if (line === "## Out Of Scope") {
            activeSection = "excludedScope";
            continue;
          }
          if (line.startsWith("### ")) {
            if (current) {
              parsed.supportedCapabilities.push(current);
            }
            current = {
              capabilityId: line.slice(4).trim(),
              capabilityType: "",
              taskType: "",
              demoCommand: "",
              latestRunId: "",
              verifierDecision: "",
              resultSummary: "",
              verificationSummary: "",
            };
            activeSection = "";
            continue;
          }
          if (!line.startsWith("- ")) {
            continue;
          }
          if (!current && activeSection) {
            parsed[activeSection].push(line.slice(2).trim());
            continue;
          }
          if (!current) {
            continue;
          }
          const delimiterIndex = line.indexOf(":");
          if (delimiterIndex === -1) {
            continue;
          }
          const key = line.slice(2, delimiterIndex).trim();
          const value = line.slice(delimiterIndex + 1).trim();
          current[key] = value;
        }

        if (current) {
          parsed.supportedCapabilities.push(current);
        }

        return parsed;
      }

      function parseStructuredSummary(summaryText) {
        const normalized = String(summaryText || "").replace(/\s+\|\s+/g, "; ");
        return parseSummaryFields(normalized);
      }

      function normalizeInvocationStatus(status) {
        if (status === "completed" || status === "success") {
          return "success";
        }
        if (status === "blocked" || status === "not_implemented") {
          return "blocked";
        }
        return status || "unknown";
      }

      function getStatusChipClass(status) {
        if (status === "success" || status === "completed") {
          return "status-chip success";
        }
        if (status === "readonly_only") {
          return "status-chip readonly";
        }
        if (status === "blocked" || status === "not_found" || status === "failed") {
          return "status-chip blocked";
        }
        return "status-chip guarded";
      }

      function deriveCapabilityBusinessMeaning(item) {
        const stateEvidence = item && typeof item === "object" ? (item.stateEvidence || {}) : {};
        if (stateEvidence.surfaceState === "empty" && stateEvidence.reachabilityState === "reachable_but_empty") {
          return "页面可达但当前无数据，不是技术失败";
        }
        if (item.currentState === "verified_readonly") {
          return "只读监控已完成，当前状态稳定";
        }
        if (Array.isArray(item.evidenceSummary) && item.evidenceSummary.length > 0) {
          return item.evidenceSummary[0];
        }
        return item.nextStageReason || "尚未形成明确业务结论。";
      }

      function getDeliveryDefinition(capabilityId) {
        return deliveryBaselineConfig.find((item) => item.capabilityId === capabilityId) || null;
      }

      function buildRecommendedRuns(runs, parsedDelivery) {
        return deliveryBaselineConfig.map((definition) => {
          const matchedRun = runs.find((item) => definition.runPattern.test(item.runId || ""));
          const supportedCapability = parsedDelivery.supportedCapabilities.find((entry) => entry.capabilityId === definition.capabilityId) || null;
          const resultFields = parseStructuredSummary(supportedCapability && supportedCapability.resultSummary);
          return {
            title: definition.title,
            purpose: definition.purpose,
            capabilityId: definition.capabilityId,
            demoCommand: definition.demoCommand,
            runId: (supportedCapability && (supportedCapability.latestRunId || supportedCapability.panelQueryRunId || supportedCapability.finalReportQueryRunId)) || (matchedRun ? matchedRun.runId : ""),
            summary: matchedRun ? (matchedRun.summary || "") : "尚未找到对应 demo run。",
            status: normalizeInvocationStatus(matchedRun ? (matchedRun.status || "-") : (supportedCapability ? "success" : "not_found")),
            summary: resultFields.businessMeaning || (matchedRun ? (matchedRun.summary || "") : "No matching demo run yet."),
            verifierDecision: (supportedCapability && supportedCapability.verifierDecision) || "finalize",
            businessMeaning: resultFields.businessMeaning || "",
            surfaceState: resultFields.surfaceState || "",
            reachabilityState: resultFields.reachabilityState || "",
            recordCount: Object.prototype.hasOwnProperty.call(resultFields, "recordCount") ? resultFields.recordCount : "",
          };
        });
      }

      function renderRecommendedRunList(target, items) {
        if (!target) {
          return;
        }
        target.innerHTML = "";
        if (!items.length) {
          const empty = document.createElement("div");
          empty.className = "empty-state";
          empty.textContent = "尚未加载推荐 demo runs。";
          target.appendChild(empty);
          return;
        }

        for (const item of items) {
          const container = document.createElement("div");
          container.className = "capability-card";
          container.innerHTML =
            "<strong>" + escapeHtml(item.title) + "</strong>" +
            "<div class='muted-copy' style='margin-top:6px;'>" + escapeHtml(item.purpose || item.capabilityId) + "</div>" +
            "<div class='muted-copy'>runId: " + escapeHtml(item.runId || "尚未生成") + "</div>";
          if (item.runId) {
            const actions = document.createElement("div");
            actions.className = "demo-actions";
            const button = document.createElement("button");
            button.type = "button";
            button.className = "secondary";
            button.textContent = "查看这次结果";
            button.addEventListener("click", async () => {
              runInput.value = item.runId;
              await loadRun(item.runId);
            });
            actions.appendChild(button);
            container.appendChild(actions);
          }
          const statusLine = document.createElement("div");
          statusLine.className = "capability-state";
          statusLine.innerHTML =
            "<span class='" + escapeHtml(getStatusChipClass(item.status)) + "'>当前结果: " + escapeHtml(item.status) + "</span>" +
            "<span class='pill'>判定: " + escapeHtml(item.verifierDecision || "-") + "</span>";
          container.appendChild(statusLine);
          if (item.surfaceState) {
            const signalLine = document.createElement("div");
            signalLine.className = "muted-copy";
            signalLine.textContent = "surfaceState: " + item.surfaceState;
            container.appendChild(signalLine);
          }
          if (item.reachabilityState) {
            const reachabilityLine = document.createElement("div");
            reachabilityLine.className = "muted-copy";
            reachabilityLine.textContent = "reachabilityState: " + item.reachabilityState;
            container.appendChild(reachabilityLine);
          }
          if (item.recordCount !== "") {
            const recordLine = document.createElement("div");
            recordLine.className = "muted-copy";
            recordLine.textContent = "recordCount: " + item.recordCount;
            container.appendChild(recordLine);
          }
          const semanticBlock = document.createElement("div");
          semanticBlock.className = "semantic-callout";
          semanticBlock.style.marginTop = "10px";
          semanticBlock.style.marginBottom = "0";
          semanticBlock.innerHTML =
            "<strong>这次结果</strong>" +
            "<div>" + escapeHtml(item.businessMeaning || item.summary || "-") + "</div>";
          container.appendChild(semanticBlock);
          target.appendChild(container);
        }
      }

      function renderDeliveryOverview() {
        const latestReports = latestBackofficeSummaryData && Array.isArray(latestBackofficeSummaryData.latestReports)
          ? latestBackofficeSummaryData.latestReports
          : [];
        const readonlyDelivery = latestReports.find((item) => item.key === "readonly_invocation_delivery_latest");
        const parsedDelivery = parseReadonlyDeliveryReport(readonlyDelivery && readonlyDelivery.content);
        const recommendedRuns = buildRecommendedRuns(Array.isArray(latestRecentRunsData) ? latestRecentRunsData : [], parsedDelivery);

        if (deliveryOverviewVersion) {
          deliveryOverviewVersion.textContent = parsedDelivery.versionName || "Readonly Invocation Delivery Baseline V1";
        }
        if (deliveryOverviewMode) {
          deliveryOverviewMode.textContent = "readonly only";
        }
        if (deliveryOverviewCapabilityCount) {
          deliveryOverviewCapabilityCount.textContent = String(deliveryBaselineConfig.length);
        }
        if (deliveryOverviewStatus) {
          deliveryOverviewStatus.textContent = parsedDelivery.deliveryScope[0] || "当前已形成可交付 readonly invocation V1 基线。";
        }
        if (deliveryOverviewDemoSummary) {
          deliveryOverviewDemoSummary.textContent = "当前可演示 3 条真实 readonly invocation 验收链，负责人可直接从推荐 demo runs 进入验收。";
        }
        if (deliveryOverviewSupportedScope) {
          deliveryOverviewSupportedScope.innerHTML = "";
          [
            "支持 3 个真实 readonly invocation capability",
            "支持 panel 与 final report 双验收入口",
            "支持 empty 业务语义成功判定",
          ].forEach((line) => {
            const entry = document.createElement("li");
            entry.textContent = line;
            deliveryOverviewSupportedScope.appendChild(entry);
          });
        }
        if (deliveryOverviewExcludedScope) {
          deliveryOverviewExcludedScope.textContent = [
            "- 第 4 个 invocation capability",
            "- product_management 写执行",
            "- 多 capability 自动编排",
            "- 复杂 retry / replan / await_human_approval 策略系统",
          ].join("\\n");
        }
        if (deliveryOverviewSupportedList) {
          deliveryOverviewSupportedList.innerHTML = "";
          for (const item of deliveryBaselineConfig) {
            const parsedCapability = parsedDelivery.supportedCapabilities.find((entry) => entry.capabilityId === item.capabilityId);
            const summaryFields = parseStructuredSummary(parsedCapability && parsedCapability.resultSummary);
            const card = document.createElement("div");
            card.className = "capability-card";
            card.innerHTML =
              "<strong>" + escapeHtml(item.title) + "</strong>" +
              "<div class='capability-state'>" +
                "<span class='status-chip readonly'>readonly only</span>" +
                "<span class='pill'>可直接演示</span>" +
              "</div>" +
              "<div class='muted-copy' style='margin-top:6px;'>" + escapeHtml(item.purpose || item.capabilityId) + "</div>";
            const scopeCallout = document.createElement("div");
            scopeCallout.className = "semantic-callout";
            scopeCallout.style.marginTop = "10px";
            scopeCallout.style.marginBottom = "0";
            scopeCallout.innerHTML =
              "<strong>最近结论</strong>" +
              "<div>" + escapeHtml(summaryFields.businessMeaning || (parsedCapability && parsedCapability.resultSummary) || "当前已纳入 readonly invocation 可交付范围。") + "</div>";
            card.appendChild(scopeCallout);
            deliveryOverviewSupportedList.appendChild(card);
          }
        }

        renderRecommendedRunList(deliveryOverviewRecommendedRuns, recommendedRuns);
        renderRecommendedRunList(workspaceRecommendedRuns, recommendedRuns);
      }

      function parseSummaryFields(summaryText) {
        const fields = {};
        if (!summaryText || typeof summaryText !== "string") {
          return fields;
        }

        for (const fragment of summaryText.split(";")) {
          const trimmed = fragment.trim();
          const delimiterIndex = trimmed.indexOf("=");
          if (!trimmed || delimiterIndex === -1) {
            continue;
          }
          const key = trimmed.slice(0, delimiterIndex).trim();
          const value = trimmed.slice(delimiterIndex + 1).trim();
          if (key) {
            fields[key] = value;
          }
        }
        return fields;
      }

      function renderCapabilityGroups(capabilityOverview) {
        if (!backofficeCapabilitySupportedList || !backofficeCapabilityGuardedList || !backofficeCapabilitySummary) {
          return;
        }

        const capabilities = capabilityOverview && Array.isArray(capabilityOverview.capabilities)
          ? capabilityOverview.capabilities
          : [];
        const supportedIds = new Set(deliveryBaselineConfig.map((item) => item.capabilityId));
        const supported = capabilities.filter((item) => supportedIds.has(item.capabilityId));
        const guarded = capabilities.filter((item) => !supportedIds.has(item.capabilityId));

        backofficeCapabilitySummary.textContent = capabilities.length
          ? "当前 capability 已按 invocation 支持情况分组，主视图展示业务语义与执行边界，原始 summary 保留在折叠细节中。"
          : "尚未加载平台能力对象分组视图。";

        const renderGroup = (target, items, emptyText, invocationSupported) => {
          target.innerHTML = "";
          if (!items.length) {
            const empty = document.createElement("div");
            empty.className = "empty-state";
            empty.textContent = emptyText;
            target.appendChild(empty);
            return;
          }
          for (const item of items) {
            const card = document.createElement("div");
            card.className = "capability-card";
            const stateEvidence = item.stateEvidence || {};
            const businessMeaning = deriveCapabilityBusinessMeaning(item);
            const definition = getDeliveryDefinition(item.capabilityId || "");
            const topState = document.createElement("div");
            topState.className = "capability-state";
            topState.innerHTML =
              "<span class='" + (invocationSupported ? "status-chip success" : "status-chip guarded") + "'>" + (invocationSupported ? "invocation supported" : "guarded / not supported") + "</span>" +
              "<span class='" + escapeHtml(getStatusChipClass(item.executionEligibility || item.currentState || "-")) + "'>" + escapeHtml(item.executionEligibility || item.currentState || "-") + "</span>";
            card.innerHTML = [
              "<strong>" + escapeHtml((definition && definition.title) || item.capabilityId || "-") + "</strong>",
              "<div class='muted-copy' style='margin-top:6px;'>" + escapeHtml((definition && definition.purpose) || item.capabilityType || "-") + "</div>",
              "<div class='muted-copy'>当前状态: " + escapeHtml(item.currentState || "-") + " / " + escapeHtml(item.monitoringState || "-") + "</div>",
              "<div class='muted-copy'>执行边界: " + escapeHtml(item.executionEligibility || "-") + "</div>",
              item.blockerType ? "<div class='muted-copy'>限制原因: " + escapeHtml(item.blockerType) + "</div>" : "",
              "<div class='semantic-callout' style='margin-top:10px; margin-bottom:0;'>" +
                "<strong>最新结论</strong>" +
                "<div>" + escapeHtml(businessMeaning) + "</div>" +
              "</div>",
              "<div class='support-note'>surfaceState=" + escapeHtml(stateEvidence.surfaceState || "-") +
                " | reachabilityState=" + escapeHtml(stateEvidence.reachabilityState || "-") +
                " | recordCount=" + escapeHtml(stateEvidence.recordCount == null ? "-" : stateEvidence.recordCount) +
              "</div>",
            ].join("");
            card.insertBefore(topState, card.firstChild);
            const detailBlock = document.createElement("details");
            detailBlock.className = "details-block";
            detailBlock.innerHTML =
              "<summary>查看详细字段</summary>" +
              "<div class='support-note'>adapterSource=" + escapeHtml((item.adapterContract && item.adapterContract.adapterSource) || item.adapterSource || "-") +
                " | blockerType=" + escapeHtml(item.blockerType || "-") +
                " | nextPath=" + escapeHtml(((item.nextEvaluationPath || {}).pathId) || "-") +
              "</div>";
            card.appendChild(detailBlock);
            target.appendChild(card);
          }
        };

        renderGroup(backofficeCapabilitySupportedList, supported, "当前没有已支持 invocation 的 capability。", true);
        renderGroup(backofficeCapabilityGuardedList, guarded, "当前没有 guarded / 非 invocation capability。", false);
      }

      function renderRunHighlightCard(runData, step) {
        if (!runHighlight) {
          return;
        }

        runHighlight.innerHTML = "";

        if (!runData) {
          runHighlight.innerHTML = '<div class="empty-state">尚未加载运行摘要亮点。</div>';
          return;
        }

        const fields = step ? parseSummaryFields(step.outputSummary || "") : {};
        const titleParts = step && step.title ? step.title.split(" / ") : [];
        const capabilityId = titleParts[0] || "";
        const operation = titleParts[1] || "";
        const verifierDecision = step && step.verifierSummary ? step.verifierSummary.split(":")[0] : "";
        const businessMeaning = fields.businessMeaning || "";

        const summaryCard = document.createElement("div");
        summaryCard.className = "semantic-callout";
        const statusClass = getStatusChipClass(runData.status || "");
        summaryCard.innerHTML = [
          "<strong>本次 run 主结论</strong>",
          "<div>runId=" + escapeHtml(runData.runId || "-") + "</div>",
          "<div>status=" + escapeHtml(runData.status || "-") + "</div>",
          capabilityId ? "<div>capabilityId=" + escapeHtml(capabilityId) + "</div>" : "",
          operation ? "<div>operation=" + escapeHtml(operation) + "</div>" : "",
          fields.surfaceState ? "<div>surfaceState=" + escapeHtml(fields.surfaceState) + "</div>" : "",
          fields.reachabilityState ? "<div>reachabilityState=" + escapeHtml(fields.reachabilityState) + "</div>" : "",
          Object.prototype.hasOwnProperty.call(fields, "recordCount") ? "<div>recordCount=" + escapeHtml(fields.recordCount) + "</div>" : "",
          businessMeaning ? "<div>businessMeaning=" + escapeHtml(businessMeaning) + "</div>" : "<div>summary=" + escapeHtml(runData.resultSummary || runData.summary || "-") + "</div>",
          verifierDecision ? "<div>verifierDecision=" + escapeHtml(verifierDecision) + "</div>" : "",
        ].join("");
        const heroBlock = document.createElement("div");
        heroBlock.className = "result-hero";
        heroBlock.innerHTML =
          "<strong>当前结果结论</strong>" +
          (businessMeaning ? "<div class='semantic-callout' style='margin-bottom:0;'><strong>结论</strong><div>" + escapeHtml(businessMeaning) + "</div></div>" : "") +
          "<div class='result-keyline'>" +
            "<span class='" + escapeHtml(statusClass) + "'>结果=" + escapeHtml(runData.status || "-") + "</span>" +
            (verifierDecision ? "<span class='status-chip readonly'>判定=" + escapeHtml(verifierDecision) + "</span>" : "") +
          "</div>";
        runHighlight.appendChild(heroBlock);
        const supportingBlock = document.createElement("div");
        supportingBlock.className = "result-supporting";
        supportingBlock.innerHTML = [
          capabilityId ? "<p class='muted-copy'>capabilityId=" + escapeHtml(capabilityId) + "</p>" : "",
          operation ? "<p class='muted-copy'>operation=" + escapeHtml(operation) + "</p>" : "",
          fields.surfaceState ? "<p class='muted-copy'>surfaceState=" + escapeHtml(fields.surfaceState) + "</p>" : "",
          fields.reachabilityState ? "<p class='muted-copy'>reachabilityState=" + escapeHtml(fields.reachabilityState) + "</p>" : "",
          Object.prototype.hasOwnProperty.call(fields, "recordCount") ? "<p class='muted-copy'>recordCount=" + escapeHtml(fields.recordCount) + "</p>" : "",
        ].join("");
        if (supportingBlock.innerHTML) {
          runHighlight.appendChild(supportingBlock);
        }
        runHighlight.appendChild(summaryCard);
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
            if (hasBackofficeSection) {
              await loadBackofficeSummary();
            }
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
          latestRecentRunsData = runs;
          setMessage(runsMessage, runs.length ? "Recent runs loaded from real reports." : "No recent runs found.");
          renderRuns(runs);
          renderDeliveryOverview();
        } catch (error) {
          setMessage(runsMessage, (error.payload && error.payload.message) || String(error), true);
          latestRecentRunsData = [];
          renderRuns([]);
          renderDeliveryOverview();
        }
      }

      function renderBackofficeSummary(data) {
        if (!hasBackofficeSection) {
          return;
        }
        latestBackofficeSummaryData = data;
        const latestReports = Array.isArray(data.latestReports) ? data.latestReports : [];
        const alibabaLatest = latestReports.find((item) => item.key === "alibaba_latest");
        const platformLatest = latestReports.find((item) => item.key === "platform_latest");
        const readonlyInvocationDeliveryLatest = latestReports.find((item) => item.key === "readonly_invocation_delivery_latest");

        backofficeAlibabaLatestMeta.textContent = alibabaLatest
          ? "更新时间: " + (alibabaLatest.updatedAt || "-") + " | 路径: " + (alibabaLatest.path || "-")
          : "未找到 Alibaba latest 报告";
        backofficePlatformLatestMeta.textContent = platformLatest
          ? "更新时间: " + (platformLatest.updatedAt || "-") + " | 路径: " + (platformLatest.path || "-")
          : "未找到平台 latest 报告";
        backofficeReadonlyDeliveryLatestMeta.textContent = readonlyInvocationDeliveryLatest
          ? "更新时间: " + (readonlyInvocationDeliveryLatest.updatedAt || "-") + " | 路径: " + (readonlyInvocationDeliveryLatest.path || "-")
          : "未找到 readonly invocation 交付基线报告";
        if (backofficeAlibabaLatestSummary) {
          backofficeAlibabaLatestSummary.textContent = extractReportSummary(alibabaLatest && alibabaLatest.content);
        }
        if (backofficePlatformLatestSummary) {
          backofficePlatformLatestSummary.textContent = extractReportSummary(platformLatest && platformLatest.content);
        }
        if (backofficeReadonlyDeliveryLatestSummary) {
          backofficeReadonlyDeliveryLatestSummary.textContent = extractReportSummary(readonlyInvocationDeliveryLatest && readonlyInvocationDeliveryLatest.content);
        }
        backofficeAlibabaLatestContent.textContent = alibabaLatest?.content || "尚未加载 Alibaba backoffice latest report.";
        backofficePlatformLatestContent.textContent = platformLatest?.content || "尚未加载 backoffice platform latest report.";
        backofficeReadonlyDeliveryLatestContent.textContent =
          readonlyInvocationDeliveryLatest?.content || "尚未加载 readonly invocation delivery baseline report.";
        renderDeliveryOverview();

        const p1 = data.p1UpgradeStatus;
        if (!p1) {
          backofficeP1Summary.textContent = "尚未找到 P1 upgrade manifest。";
        } else {
          const moduleLines = (Array.isArray(p1.modules) ? p1.modules : []).map((item) => {
            return [
              item.moduleName + ":",
              "  检查结果: " + (item.outcomeKind || "-"),
              "  记录数: " + (typeof item.recordCount === "number" ? item.recordCount : "-"),
              "  页面状态: " + (item.verificationStatus || "-"),
              "  数据状态: " + (item.dataState || "-"),
              "  页面标题: " + (item.pageTitle || "-"),
              "  页面地址: " + (item.finalUrl || "-"),
              "  摘要: " + (item.summary || "-"),
            ].join("\\n");
          });
          backofficeP1Summary.textContent = [
            "检查时间: " + (p1.generatedAt || "-"),
            "是否触发老板版 latest 报告更新: " + (p1.bossReportUpdated ? "是" : "否"),
            "manifest: " + (p1.manifestPath || "-"),
            "摘要: " + (p1.summary || "-"),
            "",
            ...moduleLines,
          ].join("\\n");
        }

        const recentRuns = Array.isArray(data.recentRuns) ? data.recentRuns : [];
        backofficeHistory.textContent = recentRuns.length
          ? recentRuns.map((item, index) => {
              const artifactText = Array.isArray(item.artifactPaths) && item.artifactPaths.length > 0
                ? item.artifactPaths.join(" | ")
                : "-";
              const latestUpdateText = [
                item.bossReportUpdated ? "老板版 latest 已更新" : "老板版 latest 未更新",
                item.platformReportUpdated ? "平台 latest 已更新" : "平台 latest 未更新",
              ].join(" / ");
              return [
                (index + 1) + ". " + item.action,
                "  运行时间: " + (item.generatedAt || "-"),
                "  运行结果: " + (item.status || "-"),
                "  摘要: " + (item.summary || "-"),
                "  latest 报告: " + latestUpdateText,
                "  manifest: " + (item.manifestPath || "-"),
                "  产物: " + artifactText,
              ].join("\\n");
            }).join("\\n\\n")
          : "尚未找到 Backoffice 相关历史产物。";

        const changes = data.changesSincePrevious;
        if (!changes) {
          backofficeChanges.textContent = "尚未找到可比较的上一次变化记录。";
        } else {
          const moduleChangeLines = [changes.tradeManagement, changes.messageCenter]
            .filter(Boolean)
            .map((item) => {
              return [
                item.moduleName + ":",
                "  变化类型: " + item.changeType,
                "  上次状态: " + (item.previousOutcome || "无"),
                "  本次状态: " + (item.currentOutcome || "-"),
                "  上次记录数: " + (item.previousRecordCount == null ? "无" : item.previousRecordCount),
                "  本次记录数: " + item.currentRecordCount,
              ].join("\\n");
            });
          backofficeChanges.textContent = [
            "比较基线: 最近两次 P1 upgrade 结果",
            "本次时间: " + (changes.generatedAt || "-"),
            "整体变化: " + (changes.overallChange || "-"),
            "摘要: " + (changes.summary || "-"),
            "老板版 latest 报告: " + (changes.bossReportUpdated ? "已更新" : "未更新"),
            "平台 latest 报告: " + (changes.platformReportUpdated ? "已更新" : "未更新"),
            "当前 manifest: " + (changes.currentManifestPath || "-"),
            "上次 manifest: " + (changes.previousManifestPath || "无"),
            "",
            ...moduleChangeLines,
          ].join("\\n");
        }

        const brain = data.operationsBrain;
        if (!brain) {
          backofficeBrain.textContent = "尚未找到可用的运营大脑研判产物。";
        } else {
          const global = brain.globalAssessment || {};
          const priorityLines = (Array.isArray(brain.modulePriorityRanking) ? brain.modulePriorityRanking : []).map((item, index) => {
            return [
              (index + 1) + ". " + item.moduleName,
              "  当前状态: " + (item.currentStatus || "-"),
              "  优先级等级: " + (item.priorityLevel || "-"),
              "  排序理由: " + (item.rankingReason || "-"),
              "  推荐下一步动作: " + (item.recommendedNextAction || "-"),
              "  依据: " + ((Array.isArray(item.evidencePaths) && item.evidencePaths.length > 0) ? item.evidencePaths.join(" | ") : "-"),
            ].join("\\n");
          });
          const actionLines = (Array.isArray(brain.nextBestActions) ? brain.nextBestActions : []).map((item, index) => {
            return [
              (index + 1) + ". " + item.title,
              "  动作类型: " + (item.actionType || "-"),
              "  优先级: " + (item.priority || "-"),
              "  依赖前提: " + (item.dependency || "-"),
              "  风险等级: " + (item.riskLevel || "-"),
              "  预期收益: " + (item.expectedBenefit || "-"),
              "  建议入口: " + (item.commandOrPanelEntry || "-"),
              "  依据: " + ((Array.isArray(item.evidencePaths) && item.evidencePaths.length > 0) ? item.evidencePaths.join(" | ") : "-"),
            ].join("\\n");
          });
          const readinessLines = (Array.isArray(brain.upgradeReadiness) ? brain.upgradeReadiness : []).map((item) => {
            return [
              item.moduleName + ":",
              "  当前阶段: " + (item.stage || "-"),
              "  为什么: " + (item.reason || "-"),
              "  依据: " + ((Array.isArray(item.evidencePaths) && item.evidencePaths.length > 0) ? item.evidencePaths.join(" | ") : "-"),
            ].join("\\n");
          });
          const candidateLines = (Array.isArray(brain.futureAutomationCandidates) ? brain.futureAutomationCandidates : []).map((item, index) => {
            return [
              (index + 1) + ". " + item.taskName + " / " + item.moduleName,
              "  适合作为候选的原因: " + (item.whyCandidate || "-"),
              "  当前还缺什么前提: " + (item.missingPrerequisites || "-"),
              "  风险点: " + (item.riskPoints || "-"),
              "  依据: " + ((Array.isArray(item.evidencePaths) && item.evidencePaths.length > 0) ? item.evidencePaths.join(" | ") : "-"),
            ].join("\\n");
          });

          backofficeBrain.textContent = [
            "Global Backoffice Assessment / 后台全局研判",
            "  当前已真实验证模块数: " + (global.verifiedModuleCount ?? "-"),
            "  当前空态模块数: " + (global.emptyModuleCount ?? "-"),
            "  当前待升级模块数: " + (global.pendingUpgradeModuleCount ?? "-"),
            "  当前受阻模块数: " + (global.blockedModuleCount ?? "-"),
            "  当前后台整体成熟度判断: " + (global.overallMaturity || "-"),
            "  当前阶段项目层级判断: " + (global.projectLevel || "-"),
            "  依据: " + ((Array.isArray(global.evidencePaths) && global.evidencePaths.length > 0) ? global.evidencePaths.join(" | ") : "-"),
            "",
            "Module Priority Ranking / 模块优先级排序",
            ...priorityLines,
            "",
            "Next Best Actions / 下一步最优动作建议",
            ...actionLines,
            "",
            "Upgrade Readiness / 升级就绪度判断",
            ...readinessLines,
            "",
            "Future Automation Candidates / 未来自动化候选能力",
            ...candidateLines,
          ].join("\\n");
        }

        const capabilityOverview = data.capabilityOverview;
        if (!capabilityOverview) {
          backofficeCapabilityOverview.textContent = "尚未找到平台能力对象列表。";
          renderCapabilityGroups(null);
        } else {
          const capabilityLines = (Array.isArray(capabilityOverview.capabilities) ? capabilityOverview.capabilities : []).map((item, index) => {
            const stateEvidence = item.stateEvidence || {};
            const guardrails = item.guardrails || {};
            const nextEvaluationPath = item.nextEvaluationPath || {};
            const adapterContract = item.adapterContract || {};
            return [
              (index + 1) + ". " + (item.capabilityId || "-"),
              "  capabilityType: " + (item.capabilityType || "-"),
              "  adapterSource: " + (item.adapterSource || adapterContract.adapterSource || "-"),
              "  moduleName: " + (item.moduleName || "-"),
              "  currentState: " + (item.currentState || "-"),
              "  monitoringState: " + (item.monitoringState || "-"),
              "  comparisonOutcome: " + (item.comparisonOutcome || "-"),
              "  executionEligibility: " + (item.executionEligibility || "-"),
              "  blockerType: " + (item.blockerType || "-"),
              "  baselineVersion: " + (item.baselineVersion || "-"),
              "  nextStageAllowed: " + (item.nextStageAllowed ? "yes" : "no"),
              "  nextStageReason: " + (item.nextStageReason || "-"),
              "  nextEvaluationPath.pathId: " + (nextEvaluationPath.pathId || "-"),
              "  nextEvaluationPath.recommendedSurface: " + (nextEvaluationPath.recommendedSurface || item.pageSurface || "-"),
              "  surfaceState: " + (stateEvidence.surfaceState || item.surfaceState || "-"),
              "  reachabilityState: " + (stateEvidence.reachabilityState || item.reachabilityState || "-"),
              "  verificationStatus: " + (stateEvidence.verificationStatus || item.verificationStatus || "-"),
              "  dataState: " + (stateEvidence.dataState || item.dataState || "-"),
              "  recordCount: " + ((stateEvidence.recordCount ?? item.recordCount ?? "-")),
              "  guardrails: " + [
                "readonlyOnly=" + (((guardrails.readonlyOnly) ? "true" : "false")),
                "dryRunAllowed=" + (((guardrails.dryRunAllowed) ? "true" : "false")),
                "executionReadyEvaluationAllowed=" + (((guardrails.executionReadyEvaluationAllowed) ? "true" : "false")),
                "realExecutionForbidden=" + (((guardrails.realExecutionForbidden) ? "true" : "false")),
              ].join(" | "),
              "  adapter.blockerCandidate: " + (adapterContract.blockerCandidate || "-"),
              "  adapter.nextEvaluationPathCandidate: " + (((adapterContract.nextEvaluationPathCandidate || {}).pathId) || "-"),
              "  adapter.surfaceSignals: " + (Array.isArray(adapterContract.surfaceSignals) && adapterContract.surfaceSignals.length > 0 ? adapterContract.surfaceSignals.join(" | ") : "-"),
              "  adapter.reachabilitySignals: " + (Array.isArray(adapterContract.reachabilitySignals) && adapterContract.reachabilitySignals.length > 0 ? adapterContract.reachabilitySignals.join(" | ") : "-"),
              "  adapter.recordSignals: " + (Array.isArray(adapterContract.recordSignals) && adapterContract.recordSignals.length > 0 ? adapterContract.recordSignals.join(" | ") : "-"),
              "  evidenceSources: " + (Array.isArray(item.evidenceSources) && item.evidenceSources.length > 0 ? item.evidenceSources.join(" | ") : "-"),
              "  evidenceSummary: " + (Array.isArray(item.evidenceSummary) && item.evidenceSummary.length > 0 ? item.evidenceSummary.join(" | ") : "-"),
            ].join("\\n");
          });
          backofficeCapabilityOverview.textContent = [
            "Capability Overview / 平台能力对象总览",
            "检查时间: " + (capabilityOverview.generatedAt || "-"),
            "能力对象数: " + (capabilityOverview.capabilityCount ?? "-"),
            "能力类型: " + ((Array.isArray(capabilityOverview.capabilityTypes) && capabilityOverview.capabilityTypes.length > 0) ? capabilityOverview.capabilityTypes.join(" | ") : "-"),
            "平台组装路径: " + ((Array.isArray(capabilityOverview.platformAssemblyPath) && capabilityOverview.platformAssemblyPath.length > 0) ? capabilityOverview.platformAssemblyPath.join(" -> ") : "-"),
            "复用机制: " + ((Array.isArray(capabilityOverview.reusedMechanisms) && capabilityOverview.reusedMechanisms.length > 0) ? capabilityOverview.reusedMechanisms.join(" | ") : "-"),
            "快速接入证据: " + ((Array.isArray(capabilityOverview.onboardingEvidence) && capabilityOverview.onboardingEvidence.length > 0) ? capabilityOverview.onboardingEvidence.join(" | ") : "-"),
            "platformPublic: " + ((Array.isArray(capabilityOverview.platformPublic) && capabilityOverview.platformPublic.length > 0) ? capabilityOverview.platformPublic.join(" | ") : "-"),
            "alibabaAdapter: " + ((Array.isArray(capabilityOverview.alibabaAdapter) && capabilityOverview.alibabaAdapter.length > 0) ? capabilityOverview.alibabaAdapter.join(" | ") : "-"),
            "manifest: " + (capabilityOverview.manifestPath || "-"),
            "report(json): " + (capabilityOverview.reportJsonPath || "-"),
            "report(md): " + (capabilityOverview.reportMarkdownPath || "-"),
            "",
            ...capabilityLines,
          ].join("\\n");
          renderCapabilityGroups(capabilityOverview);
        }

        if (hasBackofficeWriteSection) {
          const writeSample = data.writeSample || {};
          const latestCapability = writeSample.latestCapability;
          if (!latestCapability) {
            backofficeWriteCapabilityResult.textContent = "尚未找到平台能力对象。请先刷新平台能力对象。";
          } else {
            const stateEvidence = latestCapability.stateEvidence || {};
            const guardrails = latestCapability.guardrails || {};
            const nextEvaluationPath = latestCapability.nextEvaluationPath || {};
            const adapterContract = latestCapability.adapterContract || {};
            backofficeWriteCapabilityResult.textContent = [
              "Operation Capability Object / 平台能力对象",
              "检查时间: " + (latestCapability.generatedAt || "-"),
              "capabilityId: " + (latestCapability.capabilityId || "-"),
              "capabilityType: " + (latestCapability.capabilityType || "-"),
              "adapterSource: " + (latestCapability.adapterSource || adapterContract.adapterSource || "-"),
              "moduleName: " + (latestCapability.moduleName || "-"),
              "pageSurface: " + (latestCapability.pageSurface || "-"),
              "currentState: " + (latestCapability.currentState || "-"),
              "monitoringState: " + (latestCapability.monitoringState || "-"),
              "comparisonOutcome: " + (latestCapability.comparisonOutcome || "-"),
              "blockerType: " + (latestCapability.blockerType || "-"),
              "baselineVersion: " + (latestCapability.baselineVersion || "-"),
              "reopenThresholdMet: " + (latestCapability.reopenThresholdMet ? "是" : "否"),
              "nextEvaluationPath.pathId: " + (nextEvaluationPath.pathId || "-"),
              "nextEvaluationPath.recommendedSurface: " + (nextEvaluationPath.recommendedSurface || latestCapability.pageSurface || "-"),
              "nextEvaluationPath.preconditionToVerify: " + (nextEvaluationPath.preconditionToVerify || "-"),
              "executionEligibility: " + (latestCapability.executionEligibility || "-"),
              "nextStageAllowed: " + (latestCapability.nextStageAllowed ? "yes" : "no"),
              "nextStageReason: " + (latestCapability.nextStageReason || "-"),
              "surfaceState: " + (stateEvidence.surfaceState || latestCapability.surfaceState || "-"),
              "reachabilityState: " + (stateEvidence.reachabilityState || latestCapability.reachabilityState || "-"),
              "verificationStatus: " + (stateEvidence.verificationStatus || latestCapability.verificationStatus || "-"),
              "dataState: " + (stateEvidence.dataState || latestCapability.dataState || "-"),
              "recordCount: " + ((stateEvidence.recordCount ?? latestCapability.recordCount ?? "-")),
              "guardrails: " + [
                "readonlyOnly=" + (((guardrails.readonlyOnly) ? "true" : "false")),
                "dryRunAllowed=" + (((guardrails.dryRunAllowed) ? "true" : "false")),
                "executionReadyEvaluationAllowed=" + (((guardrails.executionReadyEvaluationAllowed) ? "true" : "false")),
                "realExecutionForbidden=" + (((guardrails.realExecutionForbidden) ? "true" : "false")),
              ].join(" | "),
              "adapter.blockerCandidate: " + (adapterContract.blockerCandidate || "-"),
              "adapter.nextEvaluationPathCandidate: " + (((adapterContract.nextEvaluationPathCandidate || {}).pathId) || "-"),
              "adapter.surfaceSignals: " + (Array.isArray(adapterContract.surfaceSignals) && adapterContract.surfaceSignals.length > 0 ? adapterContract.surfaceSignals.join(" | ") : "-"),
              "adapter.reachabilitySignals: " + (Array.isArray(adapterContract.reachabilitySignals) && adapterContract.reachabilitySignals.length > 0 ? adapterContract.reachabilitySignals.join(" | ") : "-"),
              "adapter.recordSignals: " + (Array.isArray(adapterContract.recordSignals) && adapterContract.recordSignals.length > 0 ? adapterContract.recordSignals.join(" | ") : "-"),
              "evidenceSources: " + (Array.isArray(latestCapability.evidenceSources) && latestCapability.evidenceSources.length > 0 ? latestCapability.evidenceSources.join(" | ") : "-"),
              "evidenceSummary: " + (Array.isArray(latestCapability.evidenceSummary) && latestCapability.evidenceSummary.length > 0 ? latestCapability.evidenceSummary.join(" | ") : "-"),
              "platformPublic: " + (Array.isArray(latestCapability.platformPublic) && latestCapability.platformPublic.length > 0 ? latestCapability.platformPublic.join(" | ") : "-"),
              "alibabaAdapter: " + (Array.isArray(latestCapability.alibabaAdapter) && latestCapability.alibabaAdapter.length > 0 ? latestCapability.alibabaAdapter.join(" | ") : "-"),
              "manifest: " + (latestCapability.manifestPath || "-"),
              "report(json): " + (latestCapability.reportJsonPath || "-"),
              "report(md): " + (latestCapability.reportMarkdownPath || "-"),
            ].join("\\n");
          }

          const contract = writeSample.contract || {};
          const preconditions = Array.isArray(contract.preconditions) ? contract.preconditions : [];
          const forbiddenConditions = Array.isArray(contract.forbiddenConditions) ? contract.forbiddenConditions : [];
          const expectedPageSignals = Array.isArray(contract.expectedPageSignals) ? contract.expectedPageSignals : [];
          const requiredReadonlyEvidence = Array.isArray(contract.requiredReadonlyEvidence) ? contract.requiredReadonlyEvidence : [];
          const postActionReadonlyVerification = Array.isArray(contract.postActionReadonlyVerification) ? contract.postActionReadonlyVerification : [];

          backofficeWriteContract.textContent = [
            "Action Candidate Contract / 候选动作契约",
            "动作名称: " + (contract.actionName || "-"),
            "所属模块: " + (contract.moduleName || "-"),
            "风险等级: " + (contract.riskLevel || "-"),
            "前置条件: " + (preconditions.length ? preconditions.join(" | ") : "-"),
            "禁止条件: " + (forbiddenConditions.length ? forbiddenConditions.join(" | ") : "-"),
            "预期页面信号: " + (expectedPageSignals.length ? expectedPageSignals.join(" | ") : "-"),
            "执行前只读证据: " + (requiredReadonlyEvidence.length ? requiredReadonlyEvidence.join(" | ") : "-"),
            "执行后只读复核: " + (postActionReadonlyVerification.length ? postActionReadonlyVerification.join(" | ") : "-"),
            "回滚/人工兜底: " + (contract.rollbackOrManualFallback || "-"),
            "只读声明: " + (contract.readonlyNotice || "-"),
          ].join("\\n");

          const latestTopology = writeSample.latestTopology;
          if (!latestTopology) {
            backofficeWriteTopologyResult.textContent = "尚未找到动作拓扑结果。请先点击“运行动作拓扑勘测”。";
          } else {
            backofficeWriteTopologyResult.textContent = [
              "Action Surface Map / 动作表面拓扑",
              "检查时间: " + (latestTopology.generatedAt || "-"),
              "状态: " + (latestTopology.status || "-"),
              "single-item toggle 是否存在: " + (latestTopology.singleItemActionExists ? "是" : "否"),
              "发现表面: " + (latestTopology.discoveredSurface || "-"),
              "当前 blocker: " + (latestTopology.blockerType || "-"),
              "存在性结论: " + (latestTopology.conclusion || "-"),
              "下一条主路径表面: " + (latestTopology.nextSuccessSurface || "-"),
              "下一条主路径 locator 工作: " + (latestTopology.nextSuccessLocatorWork || "-"),
              "manifest: " + (latestTopology.manifestPath || "-"),
              "report(json): " + (latestTopology.reportJsonPath || "-"),
              "report(md): " + (latestTopology.reportMarkdownPath || "-"),
            ].join("\\n");
          }

          const latestDetailProbe = writeSample.latestDetailProbe;
          if (!latestDetailProbe) {
            backofficeWriteDetailProbeResult.textContent = "尚未找到详情/编辑页探测结果。请先点击“运行详情页探测”。";
          } else {
            backofficeWriteDetailProbeResult.textContent = [
              "Detail/Edit Probe / 详情/编辑页探测",
              "检查时间: " + (latestDetailProbe.generatedAt || "-"),
              "状态: " + (latestDetailProbe.status || "-"),
              "same-item navigation: " + (latestDetailProbe.sameItemNavigation ? "是" : "否"),
              "详情页动作是否存在: " + (latestDetailProbe.detailActionExists ? "是" : "否"),
              "动作类型: " + (latestDetailProbe.detailActionKind || "-"),
              "导航模式: " + (latestDetailProbe.navigationMode || "-"),
              "当前 blocker: " + (latestDetailProbe.blockerType || "-"),
              "locator 策略: " + (latestDetailProbe.locatorStrategy || "-"),
              "深探结论: " + (latestDetailProbe.deepScanConclusion || "-"),
              "隐藏状态信号: " + (Array.isArray(latestDetailProbe.hiddenStateSignals) && latestDetailProbe.hiddenStateSignals.length > 0 ? latestDetailProbe.hiddenStateSignals.join(" | ") : "-"),
              "可疑状态信号: " + (Array.isArray(latestDetailProbe.suspectedStatusSignals) && latestDetailProbe.suspectedStatusSignals.length > 0 ? latestDetailProbe.suspectedStatusSignals.join(" | ") : "-"),
              "仅保存类动作: " + (Array.isArray(latestDetailProbe.saveOnlyActions) && latestDetailProbe.saveOnlyActions.length > 0 ? latestDetailProbe.saveOnlyActions.join(" | ") : "-"),
              "折叠区候选数: " + (typeof latestDetailProbe.collapsedSectionCandidateCount === "number" ? latestDetailProbe.collapsedSectionCandidateCount : "-"),
              "Tab 候选数: " + (typeof latestDetailProbe.tabCandidateCount === "number" ? latestDetailProbe.tabCandidateCount : "-"),
              "隐藏菜单候选数: " + (typeof latestDetailProbe.hiddenMenuCandidateCount === "number" ? latestDetailProbe.hiddenMenuCandidateCount : "-"),
              "下一条主路径表面: " + (latestDetailProbe.nextSuccessSurface || "-"),
              "下一条主路径 locator 工作: " + (latestDetailProbe.nextSuccessLocatorWork || "-"),
              "摘要: " + (latestDetailProbe.summary || "-"),
              "manifest: " + (latestDetailProbe.manifestPath || "-"),
              "report(json): " + (latestDetailProbe.reportJsonPath || "-"),
              "report(md): " + (latestDetailProbe.reportMarkdownPath || "-"),
            ].join("\\n");
          }

          const latestConclusionState = writeSample.latestConclusionState;
          if (!latestConclusionState) {
            backofficeWriteConclusionResult.textContent = "尚未进入结论态等待。请先使用已有 topology/detail-probe 结果固化结论态。";
          } else {
            backofficeWriteConclusionResult.textContent = [
              "Conclusion State / 结论态等待",
              "检查时间: " + (latestConclusionState.generatedAt || "-"),
              "状态: " + (latestConclusionState.status || "-"),
              "当前监控状态: " + (latestConclusionState.monitoringState || "-"),
              "本次比对结论: " + (latestConclusionState.comparisonOutcome || "-"),
              "本次比对摘要: " + (latestConclusionState.comparisonSummary || "-"),
              "当前结论态: " + (latestConclusionState.currentState || "-"),
              "当前 blocker: " + (latestConclusionState.blockerType || "-"),
              "为何不进入 execution-ready: 当前页面已完成列表页拓扑 + same-item detail probe + 详情页深探，但仍未发现可信低风险状态切换表面。",
              "禁止事项: " + (Array.isArray(latestConclusionState.forbiddenActions) && latestConclusionState.forbiddenActions.length > 0 ? latestConclusionState.forbiddenActions.join(" | ") : "-"),
              "重开条件: " + (Array.isArray(latestConclusionState.reopenConditions) && latestConclusionState.reopenConditions.length > 0 ? latestConclusionState.reopenConditions.join(" | ") : "-"),
              "最近基线时间: " + (latestConclusionState.baselineGeneratedAt || "-"),
              "最近 diff 级别: " + (latestConclusionState.latestDiffLevel || "-"),
              "最近 diff 摘要: " + (latestConclusionState.latestDiffSummary || "-"),
              "是否达到重开阈值: " + (latestConclusionState.reopenThresholdMet ? "是" : "否"),
              "最近可疑变化: " + (Array.isArray(latestConclusionState.latestSuspiciousChanges) && latestConclusionState.latestSuspiciousChanges.length > 0 ? latestConclusionState.latestSuspiciousChanges.join(" | ") : "无"),
              "diff 原因: " + (Array.isArray(latestConclusionState.reasons) && latestConclusionState.reasons.length > 0 ? latestConclusionState.reasons.join(" | ") : "-"),
              "唯一重评估路径表面: " + (latestConclusionState.reevaluationSurface || "-"),
              "唯一重评估路径 locator 工作: " + (latestConclusionState.reevaluationLocatorWork || "-"),
              "manifest: " + (latestConclusionState.manifestPath || "-"),
              "report(json): " + (latestConclusionState.reportJsonPath || "-"),
              "report(md): " + (latestConclusionState.reportMarkdownPath || "-"),
            ].join("\\n");
          }

          const latestDryRun = writeSample.latestDryRun;
          if (!latestDryRun) {
            backofficeWriteDryRunResult.textContent = "尚未找到 dry-run 结果。请先点击“运行 Dry-run 预演”。";
          } else {
            backofficeWriteDryRunResult.textContent = [
              "Dry-run Preview",
              "检查时间: " + (latestDryRun.generatedAt || "-"),
              "状态: " + (latestDryRun.status || "-"),
              "预检通过: " + (latestDryRun.precheckSatisfied ? "是" : "否"),
              "execution_ready: " + (latestDryRun.executionReady ? "是" : "否"),
              "可见记录数: " + (typeof latestDryRun.recordCount === "number" ? latestDryRun.recordCount : "-"),
              "候选目标数量: " + (typeof latestDryRun.candidateTargetCount === "number" ? latestDryRun.candidateTargetCount : "-"),
              "目标对象: " + (latestDryRun.targetObject || "-"),
              "目标选择原因: " + (latestDryRun.selectedTargetReason || "-"),
              "阻塞类型: " + (latestDryRun.blockingType || "-"),
              "缺失条件: " + (Array.isArray(latestDryRun.missingConditions) && latestDryRun.missingConditions.length > 0 ? latestDryRun.missingConditions.join(" | ") : "-"),
              "可见动作标签: " + (Array.isArray(latestDryRun.visibleActionLabels) && latestDryRun.visibleActionLabels.length > 0 ? latestDryRun.visibleActionLabels.join(" | ") : "-"),
              "命中行选择器: " + (Array.isArray(latestDryRun.matchedRowSelectors) && latestDryRun.matchedRowSelectors.length > 0 ? latestDryRun.matchedRowSelectors.join(" | ") : "-"),
              "执行前状态信号: " + (latestDryRun.preActionStateSignal || "-"),
              "预期执行后状态信号: " + (Array.isArray(latestDryRun.expectedPostActionSignals) && latestDryRun.expectedPostActionSignals.length > 0 ? latestDryRun.expectedPostActionSignals.join(" | ") : "-"),
              "确认口令: " + (latestDryRun.confirmationCode || "-"),
              "摘要: " + (latestDryRun.summary || "-"),
              "blocker: " + (latestDryRun.blockerPath || "-"),
              "manifest: " + (latestDryRun.manifestPath || "-"),
              "report(json): " + (latestDryRun.reportJsonPath || "-"),
              "report(md): " + (latestDryRun.reportMarkdownPath || "-"),
            ].join("\\n");
            backofficeWriteDryRunManifestInput.value = latestDryRun.manifestPath || "";
          }

          const latestExecution = writeSample.latestExecution;
          if (!latestExecution) {
            backofficeWriteExecutionResult.textContent = "尚未找到真实执行结果。";
          } else {
            backofficeWriteExecutionResult.textContent = [
              "Single Real Execution Result",
              "执行时间: " + (latestExecution.generatedAt || "-"),
              "状态: " + (latestExecution.status || "-"),
              "确认是否通过: " + (latestExecution.confirmationAccepted ? "是" : "否"),
              "目标对象: " + (latestExecution.targetObject || "-"),
              "执行前状态: " + (latestExecution.preActionStatus || "-"),
              "预期状态信号: " + (Array.isArray(latestExecution.expectedSignals) && latestExecution.expectedSignals.length > 0 ? latestExecution.expectedSignals.join(" | ") : "-"),
              "执行后状态: " + (latestExecution.postActionStatus || "-"),
              "执行后复核命中: " + (latestExecution.postActionMatchedExpectedSignal ? "是" : "否"),
              "是否需要人工介入: " + (latestExecution.requiresManualIntervention ? "是" : "否"),
              "摘要: " + (latestExecution.summary || "-"),
              "manifest: " + (latestExecution.manifestPath || "-"),
              "report(json): " + (latestExecution.reportJsonPath || "-"),
              "report(md): " + (latestExecution.reportMarkdownPath || "-"),
            ].join("\\n");
          }
        }

        const stateGuideLines = (Array.isArray(data.stateGuide) ? data.stateGuide : []).map((item) => {
          return item.state + ": " + item.meaning;
        });
        backofficeStateGuide.textContent = stateGuideLines.length
          ? stateGuideLines.join("\\n")
          : "尚未加载状态说明。";
      }

      async function loadBackofficeSummary() {
        if (!hasBackofficeSection) {
          return;
        }
        setMessage(backofficeReportsMessage, "Loading latest backoffice reports...");
        setMessage(backofficeP1Message, "Loading latest P1 upgrade status...");
        setMessage(backofficeHistoryMessage, "Loading recent backoffice runs...");
        setMessage(backofficeChangesMessage, "Loading changes since previous...");
        setMessage(backofficeBrainMessage, "Loading operations brain...");
        if (hasBackofficeWriteSection) {
          setMessage(backofficeWriteMessage, "Loading low-risk write sample status...");
        }
        try {
          const data = await loadJson("/api/panel/backoffice/summary");
          renderBackofficeSummary(data);
          setMessage(backofficeReportsMessage, "Loaded latest Alibaba backoffice reports.");
          setMessage(backofficeP1Message, data.p1UpgradeStatus ? "Loaded latest P1 upgrade status." : "No P1 upgrade manifest found yet.");
          setMessage(backofficeHistoryMessage, Array.isArray(data.recentRuns) && data.recentRuns.length > 0 ? "Loaded recent backoffice runs." : "No recent backoffice runs found yet.");
          setMessage(backofficeChangesMessage, data.changesSincePrevious ? "Loaded changes since previous." : "No previous comparable change summary found yet.");
          setMessage(backofficeBrainMessage, data.operationsBrain ? "Loaded operations brain assessment." : "No operations brain assessment found yet.");
          if (hasBackofficeWriteSection) {
            setMessage(backofficeWriteMessage, "Loaded low-risk write sample contract and latest results.");
          }
        } catch (error) {
          backofficeAlibabaLatestMeta.textContent = "-";
          backofficePlatformLatestMeta.textContent = "-";
          backofficeReadonlyDeliveryLatestMeta.textContent = "-";
          backofficeAlibabaLatestContent.textContent = "尚未加载 Alibaba backoffice latest report.";
          backofficePlatformLatestContent.textContent = "尚未加载 backoffice platform latest report.";
          backofficeReadonlyDeliveryLatestContent.textContent = "尚未加载 readonly invocation delivery baseline report.";
          backofficeP1Summary.textContent = "尚未加载 P1 upgrade status.";
          backofficeHistory.textContent = "尚未加载最近巡检历史。";
          backofficeChanges.textContent = "尚未加载变化摘要。";
          backofficeBrain.textContent = "尚未加载运营大脑。";
          backofficeStateGuide.textContent = "尚未加载状态说明。";
          if (hasBackofficeWriteSection) {
            backofficeWriteCapabilityResult.textContent = "尚未加载平台能力对象视图。";
            backofficeWriteContract.textContent = "尚未加载候选动作契约。";
            backofficeWriteTopologyResult.textContent = "尚未加载动作拓扑结果。";
            backofficeWriteDetailProbeResult.textContent = "尚未加载详情/编辑页探测结果。";
            backofficeWriteConclusionResult.textContent = "尚未加载结论态等待结果。";
            backofficeWriteDryRunResult.textContent = "尚未加载 dry-run 结果。";
            backofficeWriteExecutionResult.textContent = "尚未加载真实执行结果。";
          }
          setMessage(backofficeReportsMessage, (error.payload && error.payload.message) || String(error), true);
          setMessage(backofficeP1Message, (error.payload && error.payload.message) || String(error), true);
          setMessage(backofficeHistoryMessage, (error.payload && error.payload.message) || String(error), true);
          setMessage(backofficeChangesMessage, (error.payload && error.payload.message) || String(error), true);
          setMessage(backofficeBrainMessage, (error.payload && error.payload.message) || String(error), true);
          if (hasBackofficeWriteSection) {
            setMessage(backofficeWriteMessage, (error.payload && error.payload.message) || String(error), true);
          }
        }
      }

      async function runBackofficeAction(actionName) {
        if (!hasBackofficeSection) {
          return;
        }
        setMessage(backofficeActionsMessage, "Running " + actionName + "...");
        try {
          const data = await postJson("/api/panel/backoffice/actions/" + actionName, {});
          setJson(backofficeActionResult, data);
          setMessage(backofficeActionsMessage, "Completed " + actionName + " and refreshed latest backoffice status.");
          if (data.summary) {
            renderBackofficeSummary(data.summary);
          } else {
            await loadBackofficeSummary();
          }
          await loadRecentRuns();
        } catch (error) {
          setJson(backofficeActionResult, error.payload || { message: String(error) });
          setMessage(backofficeActionsMessage, (error.payload && error.payload.message) || String(error), true);
          await loadBackofficeSummary();
        }
      }

      async function runBackofficeWriteDryRun() {
        if (!hasBackofficeWriteSection) {
          return;
        }
        setMessage(backofficeWriteMessage, "Running low-risk write dry-run...");
        try {
          const data = await postJson("/api/panel/backoffice/write-sample/dry-run", {});
          setJson(backofficeWriteDryRunResult, data);
          if (data?.manifestPath) {
            backofficeWriteDryRunManifestInput.value = data.manifestPath;
          }
          if (data?.confirmationCode) {
            backofficeWriteConfirmCodeInput.value = data.confirmationCode;
          }
          if (data?.summary) {
            renderBackofficeSummary(data.summary);
          } else {
            await loadBackofficeSummary();
          }
          await loadRecentRuns();
          setMessage(backofficeWriteMessage, "Dry-run completed. Review contract/evidence and confirm manually before execution.");
        } catch (error) {
          setJson(backofficeWriteDryRunResult, error.payload || { message: String(error) });
          setMessage(backofficeWriteMessage, (error.payload && error.payload.message) || String(error), true);
          await loadBackofficeSummary();
        }
      }

      async function runBackofficeWriteTopology() {
        if (!hasBackofficeWriteSection) {
          return;
        }
        setMessage(backofficeWriteMessage, "Running action surface topology probe...");
        try {
          const data = await postJson("/api/panel/backoffice/write-sample/topology", {});
          setJson(backofficeWriteTopologyResult, data);
          if (data?.summary) {
            renderBackofficeSummary(data.summary);
          } else {
            await loadBackofficeSummary();
          }
          await loadRecentRuns();
          setMessage(backofficeWriteMessage, "Action topology probe completed. Review the surface map before the next write-sample attempt.");
        } catch (error) {
          setJson(backofficeWriteTopologyResult, error.payload || { message: String(error) });
          setMessage(backofficeWriteMessage, (error.payload && error.payload.message) || String(error), true);
          await loadBackofficeSummary();
        }
      }

      async function runBackofficeWriteCapability() {
        if (!hasBackofficeWriteSection) {
          return;
        }
        setMessage(backofficeWriteMessage, "Refreshing platform capability object...");
        try {
          const data = await postJson("/api/panel/backoffice/write-sample/capability", {});
          setJson(backofficeWriteCapabilityResult, data);
          if (data?.summary) {
            renderBackofficeSummary(data.summary);
          } else {
            await loadBackofficeSummary();
          }
          await loadRecentRuns();
          setMessage(backofficeWriteMessage, "Platform capability object refreshed. The panel now shows the generic capability state, guardrails, and reopen path.");
        } catch (error) {
          setJson(backofficeWriteCapabilityResult, error.payload || { message: String(error) });
          setMessage(backofficeWriteMessage, (error.payload && error.payload.message) || String(error), true);
          await loadBackofficeSummary();
        }
      }

      async function runBackofficeWriteDetailProbe() {
        if (!hasBackofficeWriteSection) {
          return;
        }
        setMessage(backofficeWriteMessage, "Running detail/edit probe...");
        try {
          const data = await postJson("/api/panel/backoffice/write-sample/detail-probe", {});
          setJson(backofficeWriteDetailProbeResult, data);
          if (data?.summary) {
            renderBackofficeSummary(data.summary);
          } else {
            await loadBackofficeSummary();
          }
          await loadRecentRuns();
          setMessage(backofficeWriteMessage, "Detail/edit probe completed. Review same-item navigation and detail-surface evidence before any next dry-run.");
        } catch (error) {
          setJson(backofficeWriteDetailProbeResult, error.payload || { message: String(error) });
          setMessage(backofficeWriteMessage, (error.payload && error.payload.message) || String(error), true);
          await loadBackofficeSummary();
        }
      }

      async function runBackofficeWriteConclusionState() {
        if (!hasBackofficeWriteSection) {
          return;
        }
        setMessage(backofficeWriteMessage, "Refreshing conclusion-state baseline and reopen rules...");
        try {
          const data = await postJson("/api/panel/backoffice/write-sample/conclusion-state", {});
          setJson(backofficeWriteConclusionResult, data);
          if (data?.summary) {
            renderBackofficeSummary(data.summary);
          } else {
            await loadBackofficeSummary();
          }
          await loadRecentRuns();
          setMessage(backofficeWriteMessage, "Conclusion-state refreshed. The panel now tracks the current wait state and future reopen conditions.");
        } catch (error) {
          setJson(backofficeWriteConclusionResult, error.payload || { message: String(error) });
          setMessage(backofficeWriteMessage, (error.payload && error.payload.message) || String(error), true);
          await loadBackofficeSummary();
        }
      }

      async function runBackofficeWriteExecute() {
        if (!hasBackofficeWriteSection) {
          return;
        }
        const dryRunManifestPath = backofficeWriteDryRunManifestInput.value.trim();
        const confirmationCode = backofficeWriteConfirmCodeInput.value.trim();
        const confirmationText = backofficeWriteConfirmTextInput.value.trim();
        if (!dryRunManifestPath) {
          setMessage(backofficeWriteMessage, "请先执行 dry-run 并使用其 manifest 路径。", true);
          return;
        }
        if (confirmationText !== "CONFIRM") {
          setMessage(backofficeWriteMessage, "未通过人工确认门：请输入 CONFIRM 后才允许真实执行。", true);
          return;
        }

        setMessage(backofficeWriteMessage, "Executing single low-risk action with post-action readonly verification...");
        try {
          const data = await postJson("/api/panel/backoffice/write-sample/execute", {
            dryRunManifestPath,
            confirmationCode,
            confirmed: true,
          });
          setJson(backofficeWriteExecutionResult, data);
          if (data?.summary) {
            renderBackofficeSummary(data.summary);
          } else {
            await loadBackofficeSummary();
          }
          await loadRecentRuns();
          setMessage(backofficeWriteMessage, "Execution path finished. Check execution status and post-action readback.");
        } catch (error) {
          setJson(backofficeWriteExecutionResult, error.payload || { message: String(error) });
          setMessage(backofficeWriteMessage, (error.payload && error.payload.message) || String(error), true);
          await loadBackofficeSummary();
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

        const outputFields = parseSummaryFields(step.outputSummary || "");
        const inputFields = parseSummaryFields(step.inputSummary || "");
        const verifierDecision = step.verifierSummary ? step.verifierSummary.split(":")[0] : "";
        const semanticBits = [
          outputFields.surfaceState ? "surfaceState=" + outputFields.surfaceState : "",
          outputFields.reachabilityState ? "reachabilityState=" + outputFields.reachabilityState : "",
          Object.prototype.hasOwnProperty.call(outputFields, "recordCount") ? "recordCount=" + outputFields.recordCount : "",
          outputFields.businessMeaning ? "businessMeaning=" + outputFields.businessMeaning : "",
          verifierDecision ? "verifierDecision=" + verifierDecision : "",
        ].filter(Boolean);

        stepDetail.innerHTML =
          "<strong>" + step.stepIndex + ". " + step.title + "</strong>" +
          "<div style='margin-top:10px;'>" +
          (semanticBits.length
            ? "<div class='semantic-callout'><strong>Invocation 主语义</strong><div>" + semanticBits.map((item) => escapeHtml(item)).join("<br />") + "</div></div>"
            : "") +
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
          renderRunHighlightCard(latestLoadedRunData, data.step || null);
          setMessage(stepDetailMessage, data.step ? "Loaded real step detail." : "No step selected.");
          await loadStepEvidence(runId, stepIndex);
        } catch (error) {
          renderStepDetail(null);
          renderStepEvidence(null);
          renderRunHighlightCard(latestLoadedRunData, null);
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
          renderRunHighlightCard(latestLoadedRunData, null);
          setMessage(stepDetailMessage, "Select a step to view minimal detail.");
          setMessage(stepEvidenceMessage, "Select a step to view minimal evidence.");
        } catch (error) {
          renderSteps([]);
          renderStepDetail(null);
          renderStepEvidence(null);
          renderRunHighlightCard(latestLoadedRunData, null);
          setMessage(stepEvidenceMessage, (error.payload && error.payload.message) || String(error), true);
          setMessage(stepDetailMessage, (error.payload && error.payload.message) || String(error), true);
          setMessage(stepsMessage, (error.payload && error.payload.message) || String(error), true);
        }
      }

      async function loadRun(runId) {
        setMessage(runMessage, "Loading real run data...");
        try {
          const data = await loadJson("/api/panel/runs/" + encodeURIComponent(runId));
          latestLoadedRunData = data;
          for (const [key, node] of Object.entries(runFields)) {
            node.textContent = data[key] ?? "-";
          }
          setMessage(runMessage, "Loaded real run summary.");
          setJson(runEvidence, data.evidencePaths || {});
          renderRunHighlightCard(data, null);
          await loadFinalReport(runId);
          await loadRunSteps(runId);
        } catch (error) {
          latestLoadedRunData = null;
          for (const node of Object.values(runFields)) {
            node.textContent = "-";
          }
          setJson(runEvidence, error.payload || {});
          renderFinalReport(null);
          renderSteps([]);
          renderStepDetail(null);
          renderStepEvidence(null);
          renderRunHighlightCard(null, null);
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

      if (taskWorkbenchToggle) {
        taskWorkbenchToggle.addEventListener("click", () => {
          toggleTaskWorkbench();
        });
      }

      toggleTaskWorkbench(false);

      if (hasBackofficeSection) {
        backofficeActionAudit.addEventListener("click", async () => {
          await runBackofficeAction("alibaba:real:audit");
        });

        backofficeActionInventory.addEventListener("click", async () => {
          await runBackofficeAction("alibaba:inventory:v1");
        });

        backofficeActionP1Upgrade.addEventListener("click", async () => {
          await runBackofficeAction("alibaba:p1:upgrade");
        });

        backofficeActionPlatform.addEventListener("click", async () => {
          await runBackofficeAction("backoffice:platform:v1");
        });
      }

      if (hasBackofficeWriteSection) {
        backofficeWriteCapabilityButton.addEventListener("click", async () => {
          await runBackofficeWriteCapability();
        });

        backofficeWriteTopologyButton.addEventListener("click", async () => {
          await runBackofficeWriteTopology();
        });

        backofficeWriteDetailProbeButton.addEventListener("click", async () => {
          await runBackofficeWriteDetailProbe();
        });

        backofficeWriteConclusionStateButton.addEventListener("click", async () => {
          await runBackofficeWriteConclusionState();
        });

        backofficeWriteDryRunButton.addEventListener("click", async () => {
          await runBackofficeWriteDryRun();
        });

        backofficeWriteExecuteButton.addEventListener("click", async () => {
          await runBackofficeWriteExecute();
        });
      }

      loadHealth();
      loadProvider();
      loadRecentRuns();
      if (hasBackofficeSection) {
        loadBackofficeSummary();
      }
    </script>
  </body>
</html>`;
}
