export const READONLY_PANEL_STYLES = `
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
`;
