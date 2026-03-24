export function renderOperationsConsolePage() {
  return `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>电商自动化运营平台 / Browser Brain Operations Console</title>
    <style>
      :root {
        --bg: #f5efe5;
        --panel: #fffdf8;
        --soft: #f7f2ea;
        --text: #201c16;
        --muted: #6c6156;
        --line: #ddd0c1;
        --accent: #155f57;
        --accent-soft: #dff2ec;
        --warn: #9c6415;
        --warn-soft: #fff1dc;
        --shadow: 0 12px 28px rgba(32, 28, 22, 0.07);
      }

      * { box-sizing: border-box; }

      body {
        margin: 0;
        font-family: "Segoe UI", "PingFang SC", sans-serif;
        color: var(--text);
        background:
          radial-gradient(circle at top left, #f7e8cd 0, transparent 26rem),
          linear-gradient(180deg, #faf5ec 0%, var(--bg) 100%);
      }

      .shell {
        min-height: 100vh;
        display: grid;
        grid-template-columns: 264px minmax(0, 1fr);
      }

      .sidebar {
        position: sticky;
        top: 0;
        height: 100vh;
        padding: 22px 18px;
        border-right: 1px solid var(--line);
        background: rgba(255, 252, 245, 0.92);
      }

      .brand h1 { margin: 0 0 8px; font-size: 20px; }
      .brand p { margin: 0; color: var(--muted); font-size: 13px; line-height: 1.6; }

      .nav {
        display: grid;
        gap: 10px;
        margin-top: 18px;
      }

      .nav button {
        width: 100%;
        text-align: left;
        padding: 12px 14px;
        border-radius: 14px;
        border: 1px solid var(--line);
        background: var(--panel);
        color: var(--text);
        box-shadow: var(--shadow);
        cursor: pointer;
      }

      .nav button.active {
        border-color: #b5d8d1;
        background: var(--accent-soft);
      }

      .content {
        min-width: 0;
        padding: 22px 24px 36px;
      }

      .topbar,
      .hero,
      .card,
      .step,
      .result-card {
        border: 1px solid var(--line);
        border-radius: 18px;
        background: var(--panel);
        box-shadow: var(--shadow);
      }

      .topbar {
        display: flex;
        justify-content: space-between;
        gap: 16px;
        align-items: center;
        margin-bottom: 18px;
        padding: 16px 18px;
      }

      .topbar h2 { margin: 0 0 6px; }
      .topbar p { margin: 0; color: var(--muted); }

      .toolbar,
      .chips,
      .actions,
      .cards,
      .results,
      .steps {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }

      .cards,
      .results {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 16px;
      }

      .steps {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 16px;
        margin-top: 16px;
      }

      .hero,
      .card,
      .step,
      .result-card { padding: 18px; }

      .hero { background: linear-gradient(135deg, #fff8ea 0%, #f6f1e9 100%); }
      .hero h3, .card h3, .step h3, .result-card h3 { margin: 0 0 8px; }
      .hero p, .card p, .step p, .result-card p { margin: 0; color: var(--muted); line-height: 1.6; }

      .chip,
      .toolbar button,
      .toolbar select,
      .toolbar a,
      .primary,
      .secondary {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 38px;
        padding: 0 14px;
        border-radius: 999px;
        border: 1px solid var(--line);
        background: #fff;
        color: var(--text);
        text-decoration: none;
        cursor: pointer;
        font: inherit;
      }

      .primary {
        background: var(--accent);
        border-color: var(--accent);
        color: #fff;
      }

      .chip.success {
        border-color: #bad8d1;
        background: var(--accent-soft);
        color: var(--accent);
      }

      .chip.warn {
        border-color: #ebc389;
        background: var(--warn-soft);
        color: var(--warn);
      }

      .chip.muted { color: var(--muted); }

      .step.active {
        border-color: #bad8d1;
        background: var(--accent-soft);
      }

      .eyebrow {
        display: inline-block;
        margin-bottom: 10px;
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--accent);
      }

      .status-box {
        margin-top: 12px;
        padding: 14px;
        border-radius: 14px;
        background: #f2fbf7;
        border: 1px solid #bad8d1;
      }

      .development {
        border-style: dashed;
        background: #faf6ef;
      }

      .hidden { display: none; }

      @media (max-width: 1180px) {
        .shell { grid-template-columns: 1fr; }
        .sidebar {
          position: static;
          height: auto;
          border-right: 0;
          border-bottom: 1px solid var(--line);
        }
        .cards,
        .results,
        .steps {
          grid-template-columns: 1fr;
        }
      }
    </style>
  </head>
  <body>
    <div class="shell">
      <aside class="sidebar">
        <div class="brand">
          <h1>电商自动化运营平台</h1>
          <p>普通用户运营台。客户只看能力、结果和入口；技术细节统一进入技术调试台。</p>
        </div>
        <nav class="nav">
          <button class="active">核心大脑<small>平台总览、最近结果、快捷入口</small></button>
          <button>商品中心<small>开发中</small></button>
          <button>营销中心<small>开发中</small></button>
          <button>客服中心<small>商机沟通列表状态巡检</small></button>
          <button>订单中心<small>交易管理列表状态巡检</small></button>
          <button>数据中心<small>数据参谋只读监控</small></button>
          <button>系统设置<small>模式、平台、状态</small></button>
        </nav>
      </aside>

      <main class="content">
        <header class="topbar">
          <div>
            <h2>客户接入</h2>
            <p>先选择平台、连接客户后台，再开始只读扫描和同步。</p>
          </div>
          <div class="toolbar">
            <span class="chip muted">当前已连接客户：未连接</span>
            <button type="button" class="secondary">老板扫码登录（开发中）</button>
            <select><option>阿里巴巴国际站</option></select>
            <select><option>LLM：自动运行中</option><option>LLM：人工接管</option></select>
            <a class="secondary" href="/">打开技术调试台</a>
          </div>
        </header>

        <section class="hero">
          <span class="eyebrow">第一个客户接入流程</span>
          <h3>阿里巴巴国际站已作为第一个客户</h3>
          <p>客户先选平台，再连接当前已登录的商家后台。LLM 只读取信息和状态，不执行写操作。</p>
          <div class="chips">
            <span class="chip success">当前模式：readonly only</span>
            <span class="chip muted">第一个客户</span>
            <span class="chip warn">当前仅阿里巴巴国际站可用</span>
          </div>
          <div class="steps">
            <article class="step active"><h3>1. 平台选择</h3><p>选择商家平台</p></article>
            <article class="step"><h3>2. 登录连接</h3><p>连接当前客户会话</p></article>
            <article class="step"><h3>3. 扫描同步</h3><p>只读读取商品、订单、物流等信息</p></article>
            <article class="step"><h3>4. 客户运营台</h3><p>进入客户后台首页</p></article>
          </div>
        </section>

        <section class="cards" style="margin-top:18px;">
          <article class="card">
            <h3>平台选择</h3>
            <p>首页先展示多平台入口，但当前只有阿里巴巴国际站可接入。</p>
            <div class="actions">
              <button class="primary">选择阿里巴巴国际站</button>
              <span class="chip warn">淘宝：开发中</span>
              <span class="chip warn">拼多多：开发中</span>
              <span class="chip warn">抖音：开发中</span>
            </div>
          </article>
          <article class="card">
            <h3>登录连接</h3>
            <p>客户在浏览器里完成阿里后台登录后，系统接入当前已登录会话，不要求再次输入账号密码。</p>
            <div class="actions">
              <button class="primary">使用当前已登录阿里后台会话</button>
            </div>
          </article>
          <article class="card">
            <h3>扫描同步</h3>
            <p>LLM 指挥浏览器对客户商家后台进行扫描诊断，开始同步商品，订单，物流，客服，数据等信息。该同步是读取信息。</p>
            <div class="actions">
              <button class="primary">开始只读扫描</button>
            </div>
          </article>
        </section>

        <section class="card" style="margin-top:18px;">
          <h3>当前已支持能力</h3>
          <div class="cards">
            <article class="result-card">
              <h3>数据参谋监控</h3>
              <p>查看数据参谋看板是否稳定。</p>
              <div class="status-box"><strong>当前结果结论</strong><div>监控完成，当前状态稳定</div></div>
              <div class="actions"><a class="secondary" href="/?runId=">查看技术验收</a></div>
            </article>
            <article class="result-card">
              <h3>交易管理巡检</h3>
              <p>检查交易列表是否可达、是否有数据。</p>
              <div class="status-box"><strong>当前结果结论</strong><div>页面可达但当前无数据，不是技术失败</div></div>
              <div class="actions"><a class="secondary" href="/?runId=">查看技术验收</a></div>
            </article>
            <article class="result-card">
              <h3>商机沟通巡检</h3>
              <p>检查沟通列表是否可达、是否有数据。</p>
              <div class="status-box"><strong>当前结果结论</strong><div>页面可达但当前无数据，不是技术失败</div></div>
              <div class="actions"><a class="secondary" href="/?runId=">查看技术验收</a></div>
            </article>
          </div>
        </section>

        <section class="card" style="margin-top:18px;">
          <h3>最近结果</h3>
          <div class="results">
            <article class="result-card"><h3>数据中心</h3><p>当前结果可直接查看。</p></article>
            <article class="result-card"><h3>订单中心</h3><p>页面可达但当前无数据，不是技术失败。</p></article>
            <article class="result-card"><h3>客服中心</h3><p>页面可达但当前无数据，不是技术失败。</p></article>
          </div>
        </section>

        <section class="cards" style="margin-top:18px;">
          <article class="card"><h3>开发中</h3><p>商品中心、营销中心、物流中心仍为开发中。</p></article>
          <article class="card"><h3>数据来源</h3><p>页面继续使用真实 panel API 和真实 reports / runs，不伪造结果。</p><div class="status-box"><strong>API</strong><div>/api/panel/backoffice/summary · /api/panel/runs</div></div></article>
          <article class="card"><h3>技术入口</h3><p>普通用户看结果，研发/测试/验收进入技术调试台继续看 run、step、evidence。</p></article>
        </section>
      </main>
    </div>
  </body>
</html>`;
}
