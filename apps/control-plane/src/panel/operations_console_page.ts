import {
  renderOperationsProductCenterScript,
  renderOperationsProductCenterSection,
  renderOperationsProductCenterStyles,
} from "./operations_product_center";

export function renderOperationsConsolePage() {
  return `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>电商自动化运营平台 / 普通用户运营台</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/antd@5.27.1/dist/reset.css" />
    <style>
      :root {
        color-scheme: light;
        --bg: #f5f7fb;
        --panel: #ffffff;
        --panel-muted: #eef2f8;
        --line: #d7dfec;
        --text: #172033;
        --muted: #5c677d;
        --brand: #1f6feb;
        --brand-soft: #e8f0ff;
        --success: #127a4a;
        --success-soft: #e6f7ef;
        --warn: #9a6700;
        --warn-soft: #fff5db;
        --dev: #7a3cff;
        --dev-soft: #f1eaff;
        --shadow: 0 18px 40px rgba(23, 32, 51, 0.08);
      }

      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
        background: linear-gradient(180deg, #f8fbff 0%, var(--bg) 100%);
        color: var(--text);
      }
      a { color: inherit; text-decoration: none; }
      .layout { min-height: 100vh; display: grid; grid-template-columns: 260px 1fr; }
      .sidebar {
        background: #0f1728;
        color: #f4f7fb;
        padding: 28px 18px;
        display: flex;
        flex-direction: column;
        gap: 24px;
        position: sticky;
        top: 0;
        height: 100vh;
      }
      .brand h1 { margin: 0; font-size: 22px; }
      .brand p { margin: 8px 0 0; color: #b2bfd7; font-size: 13px; line-height: 1.7; }
      .nav-group { display: grid; gap: 8px; }
      .nav-label { font-size: 12px; color: #8b98b3; text-transform: uppercase; letter-spacing: 0.08em; }
      .nav-item {
        display: flex; align-items: center; justify-content: space-between;
        padding: 12px 14px; border-radius: 14px; color: #eef4ff; background: rgba(255,255,255,0.04);
      }
      .nav-item.active { background: rgba(31,111,235,0.18); border: 1px solid rgba(95,155,255,0.28); }
      .badge {
        display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px;
        border-radius: 999px; font-size: 12px; font-weight: 700;
      }
      .badge.success { background: var(--success-soft); color: var(--success); }
      .badge.warn { background: var(--warn-soft); color: var(--warn); }
      .badge.dev { background: rgba(255,255,255,0.12); color: #d8e2f5; }
      .content { padding: 24px 28px 48px; }
      .topbar, .topbar-left, .topbar-right { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
      .topbar { justify-content: space-between; margin-bottom: 24px; }
      .surface-chip, .action-link, .ghost-button {
        border-radius: 999px; padding: 10px 14px; background: var(--panel);
        border: 1px solid var(--line); box-shadow: 0 4px 12px rgba(15, 23, 40, 0.04); font-size: 13px;
      }
      .hero, .card {
        background: var(--panel); border: 1px solid rgba(210, 219, 233, 0.9);
        border-radius: 24px; box-shadow: var(--shadow);
      }
      .hero { padding: 28px; margin-bottom: 20px; display: grid; grid-template-columns: 1.6fr 1fr; gap: 20px; }
      .hero h2 { margin: 0; font-size: 32px; line-height: 1.2; }
      .hero p { margin: 12px 0 0; color: var(--muted); line-height: 1.75; }
      .hero-actions { display: flex; gap: 12px; margin-top: 20px; flex-wrap: wrap; }
      .primary-button, .secondary-link {
        border-radius: 14px; padding: 12px 18px; font-weight: 700;
      }
      .primary-button { border: none; cursor: pointer; background: var(--brand); color: #fff; }
      .secondary-link { background: var(--brand-soft); color: var(--brand); }
      .hero-side { display: grid; gap: 12px; }
      .hero-stat { background: var(--panel-muted); border-radius: 18px; padding: 16px; }
      .hero-stat small { display: block; color: var(--muted); margin-bottom: 8px; }
      .hero-stat strong { font-size: 26px; }
      .section { margin-top: 20px; }
      .section-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
      .section-header h3 { margin: 0; font-size: 22px; }
      .section-header p { margin: 6px 0 0; color: var(--muted); }
      .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
      .summary-line { font-size: 15px; color: var(--muted); line-height: 1.8; }
      .store-report { display: grid; gap: 16px; padding: 22px; }
      .report-hero {
        padding: 18px; border-radius: 18px; background: linear-gradient(135deg, #eef5ff 0%, #f8fbff 100%);
        border: 1px solid #dce7fb;
      }
      .report-hero strong { display: block; font-size: 22px; margin-bottom: 8px; }
      .report-grid { display: grid; grid-template-columns: 1.2fr 1fr; gap: 16px; }
      .module-list { display: grid; gap: 12px; }
      .module-card, .result-card, .dev-card {
        border: 1px solid var(--line); border-radius: 18px; padding: 16px; background: #fff;
      }
      .module-top, .result-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
      .module-card h4, .result-card h4, .dev-card h4 { margin: 0; font-size: 17px; }
      .meta { color: var(--muted); font-size: 13px; line-height: 1.7; }
      .result-meaning {
        margin-top: 12px; padding: 14px; border-radius: 14px;
        background: var(--success-soft); color: var(--success); font-weight: 700;
      }
      .report-entry { margin-top: 12px; color: var(--muted); font-size: 13px; }
      .service-grid { display: grid; grid-template-columns: 1.15fr 1fr; gap: 16px; }
      .service-panel { border: 1px solid var(--line); border-radius: 18px; padding: 16px; background: #fff; }
      .service-panel h4 { margin: 0 0 10px; font-size: 18px; }
      .service-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 14px; }
      .service-kpi { background: var(--panel-muted); border-radius: 14px; padding: 12px; }
      .service-kpi small { display: block; color: var(--muted); margin-bottom: 6px; }
      .service-kpi strong { font-size: 20px; }
      .service-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
      .tag-pill { padding: 6px 10px; border-radius: 999px; background: var(--brand-soft); color: var(--brand); font-size: 12px; font-weight: 700; }
      .service-list { display: grid; gap: 12px; }
      .service-item { border: 1px solid var(--line); border-radius: 14px; padding: 14px; background: #fbfdff; }
      .service-item-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
      .service-item h5 { margin: 0; font-size: 16px; }
      .service-item-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 10px; color: var(--muted); font-size: 13px; }
      .service-actions { display: grid; gap: 10px; }
      .service-actions ul { margin: 8px 0 0; padding-left: 18px; color: var(--muted); }
      .service-item { cursor: pointer; transition: border-color 120ms ease, box-shadow 120ms ease, transform 120ms ease; }
      .service-item:hover { border-color: #bfd3fb; box-shadow: 0 12px 28px rgba(31, 111, 235, 0.08); transform: translateY(-1px); }
      .service-item.active { border-color: var(--brand); box-shadow: 0 16px 32px rgba(31, 111, 235, 0.12); background: #f8fbff; }
      .service-item-quickmeta { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
      .service-detail-card {
        border: 1px solid var(--line);
        border-radius: 18px;
        padding: 16px;
        background: linear-gradient(180deg, #f9fbff 0%, #ffffff 100%);
      }
      .service-detail-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
      .service-detail-head h5 { margin: 0; font-size: 18px; }
      .service-detail-summary {
        margin-top: 12px; padding: 12px 14px; border-radius: 14px;
        background: #eef5ff; color: #184ea6; line-height: 1.7; font-weight: 700;
      }
      .service-detail-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 12px; }
      .service-detail-field {
        border: 1px solid #e5ebf5; border-radius: 12px; padding: 10px 12px; background: #fff;
      }
      .service-detail-field small { display: block; color: var(--muted); margin-bottom: 4px; }
      .service-detail-field strong { display: block; font-size: 14px; line-height: 1.6; }
      .service-detail-message {
        margin-top: 12px; padding: 12px 14px; border-radius: 14px; background: var(--panel-muted); color: var(--text); line-height: 1.75;
      }
      .service-draft-box {
        margin-top: 12px; padding: 12px 14px; border-radius: 14px; background: #fff8e8; border: 1px solid #f3deb0;
      }
      .service-draft-box strong { display: block; font-size: 14px; margin-bottom: 8px; }
      .service-draft-box ul { margin: 0; padding-left: 18px; color: var(--muted); line-height: 1.75; }
      .service-draft-reply {
        margin-top: 12px; padding: 14px; border-radius: 14px; background: #0f1728; color: #eef4ff; white-space: pre-wrap; line-height: 1.8;
      }
      .service-history-list { display: grid; gap: 10px; margin-top: 12px; }
      .service-history-item {
        border: 1px solid #e5ebf5; border-radius: 14px; padding: 12px; background: #fff;
      }
      .service-history-item strong { display: block; font-size: 14px; margin-bottom: 6px; }
      .service-history-item .meta { margin-bottom: 8px; }
      .service-detail-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
      .service-detail-link {
        display: inline-flex; align-items: center; gap: 6px; padding: 10px 14px;
        border-radius: 12px; background: var(--brand); color: #fff; font-weight: 700;
      }
      .service-detail-secondary {
        display: inline-flex; align-items: center; padding: 10px 14px; border-radius: 12px;
        background: var(--panel-muted); color: var(--text); font-weight: 700;
      }
      .muted-box, .empty {
        padding: 14px; border-radius: 14px; background: var(--panel-muted); color: var(--muted); line-height: 1.7;
      }
      details { margin-top: 14px; }
      details summary { cursor: pointer; color: var(--brand); font-weight: 700; }
      pre {
        white-space: pre-wrap; word-break: break-word; overflow-wrap: anywhere; background: #0f1728; color: #eaf0ff;
        border-radius: 16px; padding: 16px; font-size: 12px; line-height: 1.7; margin-top: 12px; max-height: 320px; overflow: auto;
      }
${renderOperationsProductCenterStyles()}
      @media (max-width: 1160px) {
        .layout { grid-template-columns: 1fr; }
        .sidebar { position: static; height: auto; }
        .hero, .grid-3, .report-grid, .service-grid, .service-kpis, .service-item-grid { grid-template-columns: 1fr; }
      }
    </style>
  </head>
  <body>
    <div class="layout">
      <aside class="sidebar">
        <div class="brand">
          <h1>电商自动化运营平台</h1>
          <p>面向客户的普通用户运营台。当前第一个真实客户为阿里巴巴国际站卖家后台账号。</p>
        </div>
        <div class="nav-group">
          <div class="nav-label">业务导航</div>
          <a class="nav-item active" href="#brain-home"><span>核心大脑</span><span class="badge success">可用</span></a>
          <a class="nav-item" href="#product-center"><span>商品中心</span><span class="badge warn">只读</span></a>
          <a class="nav-item" href="#customer-service"><span>客服中心</span><span class="badge success">可用</span></a>
          <a class="nav-item" href="#order-center"><span>订单中心</span><span class="badge success">可用</span></a>
          <a class="nav-item" href="#data-center"><span>数据中心</span><span class="badge success">可用</span></a>
          <a class="nav-item" href="#marketing-center"><span>营销中心</span><span class="badge dev">开发中</span></a>
          <a class="nav-item" href="#system-settings"><span>系统设置</span><span class="badge warn">只读</span></a>
        </div>
      </aside>

      <main class="content">
        <header class="topbar">
          <div class="topbar-left">
            <div class="surface-chip">平台 <strong>阿里巴巴国际站</strong></div>
            <div class="surface-chip">当前客户 <strong id="customer-name">已连接店铺</strong></div>
            <div class="surface-chip">LLM 状态 <strong id="llm-mode">自动运行中</strong></div>
          </div>
          <div class="topbar-right">
            <span class="ghost-button">老板扫码登录（开发中）</span>
            <span class="ghost-button">多平台切换（当前仅阿里可用）</span>
            <a class="action-link" href="/">打开技术调试台</a>
          </div>
        </header>

        <section class="hero" id="brain-home">
          <div>
            <span class="badge success">Readonly Invocation Delivery Baseline V1</span>
            <h2>先看店铺结论，再看技术细节。</h2>
            <p>当前系统已完成阿里巴巴国际站后台只读接入，可对数据中心、订单中心、客服中心进行真实读取与分析；商品中心已完成全量只读列表读取，但写执行仍未开放。</p>
            <div class="hero-actions">
              <a class="primary-button" href="#store-report">查看店铺报告</a>
              <a class="secondary-link" href="#product-center">进入商品中心</a>
            </div>
          </div>
          <div class="hero-side">
            <div class="hero-stat"><small>当前交付状态</small><strong id="delivery-status">已完成 4 个只读模块接入</strong></div>
            <div class="hero-stat"><small>当前支持能力数</small><strong id="supported-capability-count">4</strong></div>
            <div class="hero-stat"><small>当前边界</small><strong>只读分析，不执行写操作</strong></div>
          </div>
        </section>

        <section class="section" id="store-report">
          <div class="section-header">
            <div>
              <h3>店铺报告</h3>
              <p>直接展示当前店铺的模块状态、商品中心读取结果和当前能力边界。</p>
            </div>
          </div>
          <div class="card store-report">
            <div class="report-hero">
              <strong id="store-report-title">店铺后台已连接，正在加载当前只读分析结果。</strong>
              <div id="store-report-summary" class="summary-line">系统会基于真实 capability 与最近运行结果生成店铺报告，不伪造状态。</div>
            </div>
            <div class="report-grid">
              <div>
                <h4>当前模块结论</h4>
                <div id="store-report-modules" class="module-list">
                  <div class="empty">正在加载模块结果。</div>
                </div>
              </div>
              <div>
                <h4>当前边界与提醒</h4>
                <div class="muted-box">
                  <div>当前平台模式：只读读取与诊断</div>
                  <div>当前不包含：商品写执行 / 营销写执行 / 多 capability 自动编排</div>
                  <div id="store-report-updated-at">最近报告时间：加载中</div>
                </div>
                <details>
                  <summary>查看原始 summary JSON</summary>
                  <pre id="store-report-raw">等待加载...</pre>
                </details>
              </div>
            </div>
          </div>
        </section>

        <section class="section" id="supported-capabilities">
          <div class="section-header">
            <div>
              <h3>当前已支持能力</h3>
              <p>面向客户展示当前可用能力和最新业务结论。</p>
            </div>
          </div>
          <div id="capability-cards" class="grid-3">
            <div class="empty">正在加载已支持能力。</div>
          </div>
        </section>

        <section class="section" id="recent-results">
          <div class="section-header">
            <div>
              <h3>最近结果</h3>
              <p>快速查看最近一次真实读取的业务结论；技术排查入口继续后置。</p>
            </div>
          </div>
          <div id="recent-result-cards" class="grid-3">
            <div class="empty">正在加载最近结果。</div>
          </div>
        </section>

${renderOperationsProductCenterSection()}

        <section class="section" id="customer-service">
          <div class="section-header">
            <div>
              <h3>客服中心 / 询盘中心</h3>
              <p>这里直接展示真实询盘读取结果、老板摘要和建议动作，不需要再切技术调试台。</p>
            </div>
          </div>
          <div class="service-grid">
            <article class="service-panel">
              <h4 id="inquiry-center-title">正在加载询盘中心...</h4>
              <div id="inquiry-center-summary" class="result-meaning">等待读取最新询盘结论。</div>
              <div id="inquiry-center-kpis" class="service-kpis">
                <div class="service-kpi"><small>可见询盘</small><strong id="inquiry-center-count">-</strong></div>
                <div class="service-kpi"><small>只读状态</small><strong id="inquiry-center-state">-</strong></div>
                <div class="service-kpi"><small>执行边界</small><strong id="inquiry-center-eligibility">-</strong></div>
                <div class="service-kpi"><small>AI 摘要</small><strong id="inquiry-center-ollama-state">-</strong></div>
              </div>
              <div id="inquiry-center-tags" class="service-tags"></div>
              <div id="inquiry-center-list" class="service-list">
                <div class="empty">等待载入询盘列表。</div>
              </div>
            </article>
            <article class="service-panel service-actions">
              <div class="service-detail-card">
                <div class="service-detail-head">
                  <div>
                    <h4>询盘详情</h4>
                    <div id="inquiry-center-detail-title" class="meta">点击左侧询盘，查看完整信息。</div>
                  </div>
                  <span id="inquiry-center-detail-status" class="badge warn">待选择</span>
                </div>
                <div id="inquiry-center-detail-summary" class="service-detail-summary">当前还没有选中询盘。</div>
                <div id="inquiry-center-detail-grid" class="service-detail-grid"></div>
                <div id="inquiry-center-detail-message" class="service-detail-message">详情消息将显示在这里。</div>
                <div id="inquiry-center-draft-risk" class="service-draft-box">
                  <strong>风险点</strong>
                  <div>等待本地草稿分析。</div>
                </div>
                <div id="inquiry-center-draft-reply" class="service-draft-reply">等待建议回复草稿。</div>
                <div id="inquiry-center-draft-checklist" class="service-draft-box">
                  <strong>人工确认清单</strong>
                  <div>发送前必须人工确认，不自动发送。</div>
                </div>
                <div id="inquiry-center-history" class="service-draft-box">
                  <strong>历史沟通记录</strong>
                  <div>等待读取历史沟通详情。</div>
                </div>
                <div class="service-detail-actions">
                  <a id="inquiry-center-detail-open" class="service-detail-link" href="#" target="_blank" rel="noreferrer">打开原始详情</a>
                  <span id="inquiry-center-detail-note" class="service-detail-secondary">只读查看，不执行写操作</span>
                </div>
              </div>
              <div>
                <h4>老板摘要</h4>
                <div id="inquiry-center-ollama-summary" class="muted-box">等待本地模型摘要。</div>
              </div>
              <div>
                <h4>优先跟进</h4>
                <div id="inquiry-center-priority" class="muted-box">等待优先级结果。</div>
              </div>
              <div>
                <h4>建议动作</h4>
                <div id="inquiry-center-actions" class="muted-box">等待行动建议。</div>
              </div>
              <details>
                <summary>查看询盘证据路径</summary>
                <pre id="inquiry-center-sources">等待载入...</pre>
              </details>
            </article>
          </div>
        </section>

        <section class="section" id="developing-modules">
          <div class="section-header">
            <div>
              <h3>开发中模块</h3>
              <p>这些模块保留入口，但当前不会伪装成已可用。</p>
            </div>
          </div>
          <div class="grid-3">
            <article class="dev-card" id="marketing-center">
              <h4>营销中心</h4>
              <div class="meta">当前尚未接入真实 readonly 模块，保留占位，不伪装成功。</div>
              <div class="report-entry">状态：开发中</div>
            </article>
            <article class="dev-card" id="system-settings">
              <h4>系统设置</h4>
              <div class="meta">当前仅展示平台模式、连接状态和 LLM 工作状态。</div>
              <div class="report-entry">状态：只读可见</div>
            </article>
          </div>
        </section>
      </main>
    </div>

    <script>
      const businessLabelMap = {
        "alibaba.data_insights.dashboard_readonly_monitor": {
          name: "数据中心",
          description: "查看店铺数据看板状态与只读监控结果。",
        },
        "alibaba.trade_management.list_state_monitor": {
          name: "订单中心",
          description: "查看交易列表是否可达、当前是否存在订单数据。",
        },
        "alibaba.inquiry_communication.list_state_monitor": {
          name: "客服中心",
          description: "查看商机沟通列表是否可达、当前是否存在沟通数据。",
        },
        "alibaba.product_management.single_product_status_toggle": {
          name: "商品中心",
          description: "当前只完成能力探测与护栏结论，未开放写执行。",
        },
      };

      function escapeHtml(value) {
        return String(value ?? "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;");
      }

      function businessMeaning(capability) {
        const evidence = capability?.stateEvidence || {};
        const summary = Array.isArray(capability?.evidenceSummary) ? capability.evidenceSummary.join(" | ") : "";
        if (summary.includes("businessMeaning=")) {
          return summary;
        }
        if (capability?.capabilityId === "alibaba.data_insights.dashboard_readonly_monitor") {
          return "只读监控已完成，当前状态稳定。";
        }
        if (evidence.surfaceState === "empty" && evidence.reachabilityState === "reachable_but_empty") {
          return "页面可达但当前无数据，不是技术失败。";
        }
        if (capability?.currentState === "blocked_concluded") {
          return "当前能力已进入护栏结论态，暂不开放执行。";
        }
        return "当前结果已加载，可继续查看详细模块结论。";
      }

      function supportBadge(capability) {
        if (capability.capabilityId === "alibaba.product_management.single_product_status_toggle") {
          return '<span class="badge warn">guarded</span>';
        }
        return '<span class="badge success">supported</span>';
      }

      function renderStoreReport(capabilities, productCenter, generatedAt) {
        const title = document.getElementById("store-report-title");
        const summary = document.getElementById("store-report-summary");
        const modules = document.getElementById("store-report-modules");
        const updatedAt = document.getElementById("store-report-updated-at");

        const customerCapabilities = capabilities.filter((item) => item.capabilityId !== "alibaba.product_management.single_product_status_toggle");
        const stableCount = customerCapabilities.filter((item) => item.currentState === "verified_readonly" || item.currentState === "list_state_verified").length + (productCenter ? 1 : 0);
        const productCount = Number(productCenter?.recordCount || 0);
        title.textContent = "店铺后台已连接，已完成当前只读分析。";
        summary.textContent = "当前已完成 " + stableCount + " 个可用模块读取，商品中心已识别 " + productCount + " 条商品记录；系统会把“空态”和“技术失败”区分开，不会把无数据误判成故障。";
        updatedAt.textContent = "最近报告时间：" + (generatedAt || "暂未识别");

        const capabilityCards = customerCapabilities.map((capability) => {
          const label = businessLabelMap[capability.capabilityId] || { name: capability.moduleName || capability.capabilityId, description: "当前模块结果" };
          const evidence = capability.stateEvidence || {};
          return '<article class="module-card">' +
            '<div class="module-top"><div><h4>' + escapeHtml(label.name) + '</h4><div class="meta">' + escapeHtml(label.description) + '</div></div>' + supportBadge(capability) + '</div>' +
            '<div class="result-meaning">' + escapeHtml(businessMeaning(capability)) + '</div>' +
            '<div class="report-entry">当前状态：' + escapeHtml(capability.currentState || "unknown") + '</div>' +
            '<div class="report-entry">页面状态：' + escapeHtml(evidence.reachabilityState || "unknown") + '</div>' +
            '<div class="report-entry">数据状态：' + escapeHtml(evidence.surfaceState || evidence.dataState || "unknown") + '</div>' +
          '</article>';
        }).join("");
        const productCard = productCenter
          ? '<article class="module-card">' +
              '<div class="module-top"><div><h4>商品中心</h4><div class="meta">商品列表全量只读读取与结构化浏览</div></div><span class="badge warn">只读</span></div>' +
              '<div class="result-meaning">' + escapeHtml(productCenter.businessMeaning || "商品列表已完成只读读取。") + '</div>' +
              '<div class="report-entry">当前状态：' + escapeHtml(productCenter.currentState || "readonly_inventory_verified") + '</div>' +
              '<div class="report-entry">读取状态：' + escapeHtml(productCenter.verificationStatus || "verified_reachable_with_data") + '</div>' +
              '<div class="report-entry">商品记录：' + escapeHtml(productCenter.recordCount ?? "n/a") + '</div>' +
            '</article>'
          : "";
        modules.innerHTML = capabilityCards + productCard;
      }

      function renderCapabilities(capabilities) {
        const container = document.getElementById("capability-cards");
        container.innerHTML = capabilities.map((capability) => {
          const label = businessLabelMap[capability.capabilityId] || { name: capability.moduleName || capability.capabilityId, description: capability.summary || "当前能力结果" };
          const evidence = capability.stateEvidence || {};
          return '<article class="module-card">' +
            '<div class="module-top"><div><h4>' + escapeHtml(label.name) + '</h4><div class="meta">' + escapeHtml(label.description) + '</div></div>' + supportBadge(capability) + '</div>' +
            '<div class="result-meaning">' + escapeHtml(businessMeaning(capability)) + '</div>' +
            '<div class="report-entry">能力编号：' + escapeHtml(capability.capabilityId) + '</div>' +
            '<div class="report-entry">当前状态：' + escapeHtml(capability.currentState || "unknown") + '</div>' +
            '<div class="report-entry">执行边界：' + escapeHtml(capability.executionEligibility || "unknown") + '</div>' +
            '<details><summary>查看详细字段</summary><div class="meta">surfaceState=' + escapeHtml(evidence.surfaceState || "n/a") + ' | reachabilityState=' + escapeHtml(evidence.reachabilityState || "n/a") + ' | recordCount=' + escapeHtml(evidence.recordCount ?? "n/a") + '</div></details>' +
          '</article>';
        }).join("");
      }

      function renderRecentResults(capabilities) {
        const container = document.getElementById("recent-result-cards");
        container.innerHTML = capabilities.filter((item) => item.capabilityId !== "alibaba.product_management.single_product_status_toggle").map((capability) => {
          const label = businessLabelMap[capability.capabilityId] || { name: capability.moduleName || capability.capabilityId };
          return '<article class="result-card">' +
            '<div class="result-top"><div><h4>' + escapeHtml(label.name) + '</h4><div class="meta">基于最近一次真实读取结果生成</div></div><span class="badge success">结果已读取</span></div>' +
            '<div class="result-meaning">当前结果：' + escapeHtml(businessMeaning(capability)) + '</div>' +
            '<div class="report-entry">判定：' + escapeHtml(capability.monitoringState || capability.currentState || "unknown") + '</div>' +
            '<a class="action-link" href="/">查看技术调试台</a>' +
          '</article>';
        }).join("");
      }

      function renderProductCenter(capabilities) {
        return capabilities.find((item) => item.capabilityId === "alibaba.product_management.single_product_status_toggle") || null;
      }

      function renderInquiryDetail(inquiryCenter, index) {
        const detailTitle = document.getElementById("inquiry-center-detail-title");
        const detailStatus = document.getElementById("inquiry-center-detail-status");
        const detailSummary = document.getElementById("inquiry-center-detail-summary");
        const detailGrid = document.getElementById("inquiry-center-detail-grid");
        const detailMessage = document.getElementById("inquiry-center-detail-message");
        const draftRisk = document.getElementById("inquiry-center-draft-risk");
        const draftReply = document.getElementById("inquiry-center-draft-reply");
        const draftChecklist = document.getElementById("inquiry-center-draft-checklist");
        const historyBox = document.getElementById("inquiry-center-history");
        const detailOpen = document.getElementById("inquiry-center-detail-open");
        const detailNote = document.getElementById("inquiry-center-detail-note");
        const list = document.getElementById("inquiry-center-list");
        const items = Array.isArray(inquiryCenter?.items) ? inquiryCenter.items : [];
        const normalizedIndex = Number.isInteger(index) && index >= 0 && index < items.length ? index : 0;
        const item = items[normalizedIndex] || null;

        Array.from(list.querySelectorAll(".service-item")).forEach((node, nodeIndex) => {
          node.classList.toggle("active", nodeIndex === normalizedIndex);
        });

        if (!item) {
          detailTitle.textContent = "点击左侧询盘，查看完整信息。";
          detailStatus.textContent = "待选择";
          detailSummary.textContent = "当前还没有选中询盘。";
          detailGrid.innerHTML = "";
          detailMessage.textContent = "详情消息将显示在这里。";
          draftRisk.innerHTML = "<strong>风险点</strong><div>等待本地草稿分析。</div>";
          draftReply.textContent = "等待建议回复草稿。";
          draftChecklist.innerHTML = "<strong>人工确认清单</strong><div>发送前必须人工确认，不自动发送。</div>";
          historyBox.innerHTML = "<strong>历史沟通记录</strong><div>等待读取历史沟通详情。</div>";
          detailOpen.setAttribute("href", "#");
          detailOpen.style.pointerEvents = "none";
          detailOpen.style.opacity = "0.5";
          detailNote.textContent = "只读查看，不执行写操作";
          return;
        }

        const detail = item.detail || null;
        const replyDraft = item.replyDraft || null;
        detailTitle.textContent = (item.inquiryNumber ? "询价单号 " + item.inquiryNumber + " / " : "") + (item.title || "Untitled inquiry");
        detailStatus.textContent = item.status || "待处理";
        detailSummary.textContent = (detail && detail.summary) || item.summary || "该询盘已完成只读读取。";
        detailGrid.innerHTML = [
          { label: "买家", value: item.buyer || detail?.buyerName || "-" },
          { label: "国家/地区", value: item.buyerCountry || detail?.buyerRegion || "-" },
          { label: "负责人", value: item.owner || detail?.customerOwner || "-" },
          { label: "分类", value: item.category || "-" },
          { label: "更新时间", value: item.updatedAt || item.time || "-" },
          { label: "创建时间", value: item.createdAt || "-" },
          { label: "分配状态", value: item.assignment || "-" },
          { label: "邮箱", value: detail?.buyerEmail || "-" },
          { label: "公司", value: detail?.buyerCompany || "-" },
          { label: "注册时间", value: detail?.buyerRegisteredAt || "-" },
          { label: "询盘产品", value: detail?.inquiryProductTitle || item.title || "-" },
          { label: "需求数量", value: detail?.inquiryQuantity || "-" },
        ].map((field) =>
          '<div class="service-detail-field"><small>' + escapeHtml(field.label) + '</small><strong>' + escapeHtml(field.value) + '</strong></div>'
        ).join("");
        detailMessage.textContent = detail?.messagePreview || detail?.bodyPreview || item.summary || "当前没有额外详情消息。";
        draftRisk.innerHTML = replyDraft && Array.isArray(replyDraft.riskPoints) && replyDraft.riskPoints.length > 0
          ? "<strong>风险点</strong><ul>" + replyDraft.riskPoints.map((entry) => "<li>" + escapeHtml(entry) + "</li>").join("") + "</ul>"
          : "<strong>风险点</strong><div>当前未识别出额外风险点，但发送前仍需人工确认价格、运费和交期。</div>";
        draftReply.textContent = replyDraft?.suggestedReply || "当前还没有生成建议回复草稿。";
        draftChecklist.innerHTML = replyDraft && Array.isArray(replyDraft.confirmationChecklist) && replyDraft.confirmationChecklist.length > 0
          ? "<strong>人工确认清单</strong><ul>" + replyDraft.confirmationChecklist.map((entry) => "<li>" + escapeHtml(entry) + "</li>").join("") + "</ul>"
          : "<strong>人工确认清单</strong><div>发送前截图、发送后回执、目标询盘号确认，当前都必须人工兜底。</div>";
        historyBox.innerHTML = detail && Array.isArray(detail.historyMessages) && detail.historyMessages.length > 0
          ? "<strong>历史沟通记录</strong>" +
            '<div class="meta">' + escapeHtml(detail.historySummary || detail.historyNotice || "已读取历史沟通。") + "</div>" +
            '<div class="service-history-list">' +
            detail.historyMessages.map((entry) =>
              '<div class="service-history-item">' +
                '<strong>' + escapeHtml((entry.direction === "buyer" ? "买家" : entry.direction === "seller" ? "卖家" : "系统") + (entry.sender ? " / " + entry.sender : "")) + '</strong>' +
                '<div class="meta">' + escapeHtml([entry.sentAt || "-", entry.readState || null].filter(Boolean).join(" / ")) + '</div>' +
                '<div>' + escapeHtml(entry.content) + '</div>' +
              '</div>'
            ).join("") +
            "</div>"
          : "<strong>历史沟通记录</strong><div>当前未读取到历史沟通详情。</div>";

        const detailUrl = item.detailUrl || item.href || detail?.inquiryProductUrl || "#";
        detailOpen.setAttribute("href", detailUrl);
        detailOpen.style.pointerEvents = detailUrl && detailUrl !== "#" ? "auto" : "none";
        detailOpen.style.opacity = detailUrl && detailUrl !== "#" ? "1" : "0.5";
        detailNote.textContent = replyDraft?.requiresHumanConfirmation !== false
          ? "当前只生成建议回复草稿，必须人工确认后才能进入发送链"
          : item.hasReplied ? "该询盘已存在回复记录，当前仍保持只读查看" : "当前仅查看详情，不执行回复或写操作";
      }

      function bindInquiryDetailEvents(inquiryCenter) {
        const list = document.getElementById("inquiry-center-list");
        Array.from(list.querySelectorAll("[data-inquiry-index]")).forEach((node) => {
          node.addEventListener("click", () => {
            const index = Number(node.getAttribute("data-inquiry-index"));
            renderInquiryDetail(inquiryCenter, Number.isFinite(index) ? index : 0);
          });
        });
      }

      function renderInquiryCenter(inquiryCenter) {
        const title = document.getElementById("inquiry-center-title");
        const summary = document.getElementById("inquiry-center-summary");
        const count = document.getElementById("inquiry-center-count");
        const state = document.getElementById("inquiry-center-state");
        const eligibility = document.getElementById("inquiry-center-eligibility");
        const ollamaState = document.getElementById("inquiry-center-ollama-state");
        const tags = document.getElementById("inquiry-center-tags");
        const list = document.getElementById("inquiry-center-list");
        const ollamaSummary = document.getElementById("inquiry-center-ollama-summary");
        const priority = document.getElementById("inquiry-center-priority");
        const actions = document.getElementById("inquiry-center-actions");
        const sources = document.getElementById("inquiry-center-sources");

        if (!inquiryCenter || !inquiryCenter.available) {
          title.textContent = "客服中心当前暂无可展示询盘";
          summary.textContent = "询盘页尚未产出最新只读读取结果。";
          count.textContent = "0";
          state.textContent = "-";
          eligibility.textContent = "readonly_only";
          ollamaState.textContent = "未运行";
          tags.innerHTML = "";
          list.innerHTML = '<div class="empty">当前还没有询盘列表结果。</div>';
          ollamaSummary.textContent = "本地模型摘要暂未生成。";
          priority.textContent = "暂无优先级信息。";
          actions.textContent = "暂无建议动作。";
          sources.textContent = "暂无证据路径。";
          renderInquiryDetail(null, 0);
          return;
        }

        title.textContent = "客服中心已读取真实询盘";
        summary.textContent = inquiryCenter.businessMeaning || "询盘列表已完成只读读取。";
        count.textContent = String(inquiryCenter.recordCount ?? 0);
        state.textContent = inquiryCenter.currentState || "-";
        eligibility.textContent = inquiryCenter.executionEligibility || "readonly_only";
        ollamaState.textContent = inquiryCenter.draftReplyCount > 0
          ? "草稿 " + String(inquiryCenter.draftReplyCount) + " 条"
          : inquiryCenter.ollamaSummary ? "已生成" : "未生成";
        tags.innerHTML = [
          inquiryCenter.listReadSummary ? '<span class="tag-pill">' + escapeHtml(inquiryCenter.listReadSummary) + '</span>' : "",
          inquiryCenter.draftReplyCount > 0 ? '<span class="tag-pill">待人工确认 ' + String(inquiryCenter.draftReplyCount) + ' 条</span>' : "",
          (inquiryCenter.priorityBuckets?.urgent?.length ?? 0) > 0 ? '<span class="tag-pill">紧急跟进 ' + String(inquiryCenter.priorityBuckets.urgent.length) + '</span>' : "",
          (inquiryCenter.priorityBuckets?.followUp?.length ?? 0) > 0 ? '<span class="tag-pill">待跟进 ' + String(inquiryCenter.priorityBuckets.followUp.length) + '</span>' : "",
        ].filter(Boolean).join("");
        list.innerHTML = Array.isArray(inquiryCenter.items) && inquiryCenter.items.length > 0
          ? inquiryCenter.items.slice(0, 20).map((item, index) =>
              '<article class="service-item" data-inquiry-index="' + String(index) + '">' +
                '<div class="service-item-top">' +
                  '<div><h5>' + escapeHtml(item.title || "Untitled inquiry") + '</h5><div class="meta">' + escapeHtml(item.summary || "No inquiry summary available.") + '</div></div>' +
                  '<span class="badge success">' + escapeHtml(item.replyDraft ? "待确认草稿" : (item.status || "待处理")) + '</span>' +
                '</div>' +
                '<div class="service-item-quickmeta">' +
                  (item.inquiryNumber ? '<span class="tag-pill">询价单号 ' + escapeHtml(item.inquiryNumber) + '</span>' : '') +
                  (item.buyerCountry ? '<span class="tag-pill">' + escapeHtml(item.buyerCountry) + '</span>' : '') +
                  (item.category ? '<span class="tag-pill">' + escapeHtml(item.category) + '</span>' : '') +
                  (item.updatedAt ? '<span class="tag-pill">更新 ' + escapeHtml(item.updatedAt) + '</span>' : '') +
                '</div>' +
                '<div class="service-item-grid">' +
                  '<div>买家：' + escapeHtml(item.buyer || "-") + '</div>' +
                  '<div>负责人：' + escapeHtml(item.owner || "-") + '</div>' +
                  '<div>分类：' + escapeHtml(item.category || item.stageOrAmount || "-") + '</div>' +
                  '<div>时间：' + escapeHtml(item.updatedAt || item.time || "-") + '</div>' +
                '</div>' +
              '</article>'
            ).join("")
          : '<div class="empty">当前可达，但没有可展示的询盘记录。</div>';
        ollamaSummary.textContent = inquiryCenter.ollamaSummary || inquiryCenter.businessMeaning || "本地模型摘要暂未生成。";
        priority.innerHTML = [
          (inquiryCenter.priorityBuckets?.urgent?.length ?? 0) > 0 ? '紧急：' + escapeHtml(inquiryCenter.priorityBuckets.urgent.join(" | ")) : "",
          (inquiryCenter.priorityBuckets?.followUp?.length ?? 0) > 0 ? '待跟进：' + escapeHtml(inquiryCenter.priorityBuckets.followUp.join(" | ")) : "",
          (inquiryCenter.priorityBuckets?.lowSignal?.length ?? 0) > 0 ? '低信号：' + escapeHtml(inquiryCenter.priorityBuckets.lowSignal.join(" | ")) : "",
        ].filter(Boolean).join("<br/>") || "当前没有额外优先级分桶。";
        actions.innerHTML = Array.isArray(inquiryCenter.suggestedActions) && inquiryCenter.suggestedActions.length > 0
          ? "<ul>" + inquiryCenter.suggestedActions.map((item) => "<li>" + escapeHtml(item) + "</li>").join("") + "</ul>"
          : "当前没有额外建议动作。";
        sources.textContent = Array.isArray(inquiryCenter.sourcePaths) ? inquiryCenter.sourcePaths.join("\\n") : "暂无证据路径。";
        bindInquiryDetailEvents(inquiryCenter);
        renderInquiryDetail(inquiryCenter, 0);
      }

      function renderProductCenterSafely(productCenter, productCapability) {
        if (typeof window.renderProductCenterSummaryV2 === "function") {
          window.renderProductCenterSummaryV2(productCenter, productCapability);
          return;
        }
        window.__pendingProductCenterPayload = { productCenter, productCapability };
      }

      async function loadSummary() {
        const raw = document.getElementById("store-report-raw");
        try {
          const response = await fetch("/api/panel/backoffice/summary", { cache: "no-store" });
          if (!response.ok) {
            throw new Error("summary http " + response.status);
          }
          const data = await response.json();
          raw.textContent = JSON.stringify(data, null, 2);

          const capabilityOverview = data.capabilityOverview || {};
          const capabilities = Array.isArray(capabilityOverview.capabilities) ? capabilityOverview.capabilities : [];
          const productCenter = data.productCenter || null;
          const inquiryCenter = data.inquiryCenter || null;
          const deliveryStatus = document.getElementById("delivery-status");
          const supportedCount = document.getElementById("supported-capability-count");
          const customerName = document.getElementById("customer-name");

          const customerModuleCount = capabilities.filter((item) => item.capabilityId !== "alibaba.product_management.single_product_status_toggle").length + (productCenter ? 1 : 0);
          supportedCount.textContent = String(customerModuleCount);
          deliveryStatus.textContent = productCenter
            ? "已完成 4 个只读模块接入，商品中心已接入真实全量商品列表读取（" + String(productCenter.recordCount || 0) + " 条）。"
            : "已完成 3 个只读模块接入，当前第一个客户为阿里国际站卖家后台账号。";
          customerName.textContent = "阿里巴巴国际站卖家后台";

          renderStoreReport(capabilities, productCenter, capabilityOverview.generatedAt || data.generatedAt || "");
          renderCapabilities(capabilities);
          renderRecentResults(capabilities);
          renderInquiryCenter(inquiryCenter);
          const productCapability = renderProductCenter(capabilities);
          renderProductCenterSafely(productCenter, productCapability);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          document.getElementById("store-report-title").textContent = "店铺报告加载失败";
          document.getElementById("store-report-summary").textContent = "当前无法读取店铺 summary，请切到技术调试台排查。";
          document.getElementById("store-report-modules").innerHTML = '<div class="empty">加载失败：' + escapeHtml(message) + '</div>';
          document.getElementById("capability-cards").innerHTML = '<div class="empty">加载失败：' + escapeHtml(message) + '</div>';
          document.getElementById("recent-result-cards").innerHTML = '<div class="empty">加载失败：' + escapeHtml(message) + '</div>';
          document.getElementById("store-report-raw").textContent = message;
          renderInquiryCenter(null);
          renderProductCenterSafely(null, null);
        }
      }

${renderOperationsProductCenterScript()}
      loadSummary();
    </script>
  </body>
</html>`;
}
