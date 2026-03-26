export function renderOperationsProductCenterStyles(): string {
  return `
      .ops-ant-product-center { display: grid; gap: 18px; }
      .ops-ant-product-shell { display: grid; gap: 18px; }
      .ops-ant-card {
        background: rgba(255,255,255,0.78) !important;
        backdrop-filter: blur(20px);
        border: 1px solid rgba(210,219,233,0.72) !important;
        box-shadow: 0 18px 40px rgba(15,23,42,0.08) !important;
      }
      .ops-ant-tip {
        border-radius: 20px;
        border: 1px solid rgba(22,119,255,0.18);
        background: rgba(255,255,255,0.72);
        backdrop-filter: blur(18px);
        box-shadow: 0 14px 28px rgba(15,23,42,0.06);
      }
      .ops-ant-stats-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 12px;
      }
      .ops-ant-stat-card {
        border-radius: 18px;
        padding: 8px 0;
        background: linear-gradient(180deg, rgba(255,255,255,0.94), rgba(246,250,255,0.9));
        border: 1px solid rgba(145,202,255,0.24);
      }
      .ops-ant-toolbar {
        display: grid;
        gap: 14px;
      }
      .ops-ant-filter-row {
        display: grid;
        grid-template-columns: minmax(260px, 1.4fr) repeat(3, minmax(160px, 0.8fr));
        gap: 12px;
      }
      .ops-ant-batch-row {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        align-items: center;
        justify-content: space-between;
      }
      .ops-ant-columns {
        display: flex;
        flex-wrap: wrap;
        gap: 10px 18px;
      }
      .ops-ant-main-table .ant-table-wrapper,
      .ops-ant-main-table .ant-spin-nested-loading,
      .ops-ant-main-table .ant-spin-container {
        width: 100%;
      }
      .ops-ant-main-table .ant-table-container {
        border-start-start-radius: 18px !important;
        border-start-end-radius: 18px !important;
      }
      .ops-ant-main-table .ant-table {
        background: rgba(255,255,255,0.52);
      }
      .ops-ant-main-table .ant-table-thead > tr > th {
        background: rgba(247,250,255,0.94) !important;
        font-weight: 700;
      }
      .ops-ant-main-table .ant-table-row {
        cursor: pointer;
      }
      .ops-ant-product-cell {
        display: grid;
        grid-template-columns: 72px 1fr;
        gap: 12px;
        align-items: start;
        min-width: 340px;
      }
      .ops-ant-thumb {
        width: 72px;
        height: 72px;
        border-radius: 14px;
        overflow: hidden;
        border: 1px solid rgba(145,202,255,0.18);
        background: linear-gradient(180deg, rgba(255,255,255,0.88), rgba(242,246,252,0.96));
        display: flex;
        align-items: center;
        justify-content: center;
        color: #94a0b8;
        font-size: 12px;
        font-weight: 700;
      }
      .ops-ant-thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      .ops-ant-product-title {
        font-weight: 700;
        color: var(--text);
        margin-bottom: 6px;
        line-height: 1.5;
      }
      .ops-ant-product-submeta {
        color: var(--muted);
        font-size: 12px;
        line-height: 1.7;
      }
      .ops-ant-boundary {
        color: var(--muted);
        line-height: 1.7;
      }
      .ops-ant-drawer-summary {
        border-left: 4px solid #1677ff;
        padding: 12px 14px;
        border-radius: 14px;
        background: rgba(230,244,255,0.92);
        color: var(--text);
        line-height: 1.7;
        margin-bottom: 16px;
      }
      .ops-ant-drawer-grid {
        display: grid;
        gap: 12px;
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .ops-ant-drawer-field {
        padding: 12px 14px;
        border-radius: 14px;
        background: rgba(250,252,255,0.88);
        border: 1px solid rgba(145,202,255,0.16);
      }
      .ops-ant-drawer-field small {
        display: block;
        color: var(--muted);
        margin-bottom: 6px;
      }
      @media (max-width: 1400px) {
        .ops-ant-stats-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
      }
      @media (max-width: 1100px) {
        .ops-ant-filter-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .ops-ant-stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @media (max-width: 760px) {
        .ops-ant-filter-row,
        .ops-ant-stats-grid,
        .ops-ant-drawer-grid { grid-template-columns: 1fr; }
        .ops-ant-product-cell { grid-template-columns: 56px 1fr; min-width: 260px; }
        .ops-ant-thumb { width: 56px; height: 56px; }
      }
  `;
}

export function renderOperationsProductCenterSection(): string {
  return `
        <section class="section" id="product-center">
          <div class="section-header">
            <div>
              <h3>商品中心</h3>
              <p>先看统计，再筛选，再看商品表格；详情按需从右侧抽屉打开。</p>
            </div>
          </div>
          <div id="product-center-react-root" class="ops-ant-product-center">
            <div class="empty">正在加载商品中心工作区...</div>
          </div>
        </section>
`;
}

export function renderOperationsProductCenterScript(): string {
  return `
      let __productCenterRoot = null;

      function normalizeProductStatusBucket(status) {
        const text = String(status || "").trim();
        if (!text) return "unknown";
        if (/上架|on sale/i.test(text)) return "onSale";
        if (/下架|offline/i.test(text)) return "offline";
        if (/审核不通过|rejected/i.test(text)) return "rejected";
        if (/审核中|pending/i.test(text)) return "pending";
        if (/草稿|draft/i.test(text)) return "draft";
        return "unknown";
      }

      function formatProductStatusLabel(key) {
        const labels = {
          all: "全部",
          onSale: "上架",
          offline: "下架",
          rejected: "审核不通过",
          pending: "审核中",
          draft: "草稿",
          unknown: "其他"
        };
        return labels[key] || key;
      }

      function productStatusTag(status, Tag) {
        const bucket = normalizeProductStatusBucket(status);
        const color = bucket === "onSale" ? "success" : bucket === "offline" ? "default" : bucket === "pending" ? "warning" : "error";
        return React.createElement(Tag, { color }, status || "-");
      }

      function escapeProductCenterHtml(value) {
        return String(value ?? "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;");
      }

      function renderProductCenterFallback(productCenter, productCapability) {
        const mountNode = document.getElementById("product-center-react-root");
        if (!mountNode) return;
        const items = Array.isArray(productCenter?.items) ? productCenter.items : [];
        const recordCount = Number(productCenter?.recordCount ?? items.length ?? 0);
        const summary = escapeProductCenterHtml(productCenter?.businessMeaning || "商品列表已读取，当前展示只读结果。");
        const verification = escapeProductCenterHtml(productCenter?.verificationStatus || productCenter?.currentState || "readonly_inventory_verified");
        const eligibility = escapeProductCenterHtml(productCenter?.executionEligibility || "readonly_only");
        const guardState = escapeProductCenterHtml(productCapability?.currentState || "blocked_concluded");
        const rows = items
          .slice(0, 400)
          .map((item) => {
            const image = item?.imageUrl
              ? '<img src="' + escapeProductCenterHtml(item.imageUrl) + '" alt="' + escapeProductCenterHtml(item.title || "product") + '" />'
              : '<span>暂无图片</span>';
            return '' +
              '<tr>' +
                '<td>' +
                  '<div class="ops-ant-product-cell">' +
                    '<div class="ops-ant-thumb">' + image + '</div>' +
                    '<div>' +
                      '<div class="ops-ant-product-title">' + escapeProductCenterHtml(item?.title || "-") + '</div>' +
                      '<div class="ops-ant-product-submeta">ID: ' + escapeProductCenterHtml(item?.itemId || "-") + '</div>' +
                    '</div>' +
                  '</div>' +
                '</td>' +
                '<td>' + escapeProductCenterHtml(item?.price || "-") + '</td>' +
                '<td>' + escapeProductCenterHtml(item?.owner || "-") + '</td>' +
                '<td>' + escapeProductCenterHtml(item?.updatedAt || "-") + '</td>' +
                '<td>' + escapeProductCenterHtml(item?.status || "-") + '</td>' +
                '<td>' + escapeProductCenterHtml(item?.monthlyExposure || "-") + '</td>' +
              '</tr>';
          })
          .join("");

        mountNode.innerHTML =
          '<div class="ops-ant-product-shell">' +
            '<div id="product-center-readonly-tip" class="ops-ant-tip" style="padding:12px 14px;">只读模式：当前仅展示商品读取结果，不执行写操作。</div>' +
            '<div id="product-center-summary-card" class="ops-ant-card" style="padding:16px;">' +
              '<h4 id="product-center-summary" style="margin:0 0 10px;">' + summary + '</h4>' +
              '<p id="product-center-status" style="margin:0 0 6px;color:#5d6b82;">读取状态：' + verification + ' / ' + eligibility + '</p>' +
              '<p id="product-center-reading" style="margin:0;color:#5d6b82;">商品记录：' + String(recordCount) + '，护栏状态：' + guardState + '</p>' +
            '</div>' +
            '<div id="product-center-table-card" class="ops-ant-card" style="padding:16px;">' +
              '<div id="product-center-state-tabs" style="margin-bottom:8px;">状态分桶（简化展示）</div>' +
              '<div class="ops-ant-toolbar">' +
                '<div class="ops-ant-filter-row">' +
                  '<input id="product-center-search" placeholder="搜索商品（只读）" />' +
                  '<select id="product-center-owner-filter"><option>全部负责人</option></select>' +
                  '<select id="product-center-group-filter"><option>全部分组</option></select>' +
                  '<select id="product-center-page-size"><option>每页 20 条</option></select>' +
                '</div>' +
                '<div id="product-center-batch-bar" class="ops-ant-batch-row"><span>批量栏（只读占位）</span></div>' +
                '<div id="product-center-column-toggle">列显示开关（降级模式）</div>' +
              '</div>' +
              '<div id="product-center-items" class="ops-ant-main-table" style="margin-top:16px;overflow:auto;">' +
                '<table style="width:100%;border-collapse:collapse;">' +
                  '<thead><tr><th style="text-align:left;padding:8px;">商品信息</th><th style="text-align:left;padding:8px;">价格</th><th style="text-align:left;padding:8px;">负责人</th><th style="text-align:left;padding:8px;">更新时间</th><th style="text-align:left;padding:8px;">状态</th><th style="text-align:left;padding:8px;">月曝光量</th></tr></thead>' +
                  '<tbody>' + (rows || '<tr><td colspan="6" style="padding:12px;">暂无商品数据</td></tr>') + '</tbody>' +
                '</table>' +
              '</div>' +
              '<div id="product-center-pagination" style="margin-top:10px;color:#5d6b82;">分页组件（降级模式）</div>' +
            '</div>' +
            '<div id="product-center-drawer-mask" class="hidden"></div>' +
            '<div id="product-center-drawer" class="hidden"></div>' +
          '</div>';
      }

      window.renderProductCenterSummaryV2 = function renderProductCenterSummaryV2(productCenter, productCapability) {
        window.__productCenter = productCenter;
        window.__productCapability = productCapability;
        renderProductCenterFallback(productCenter, productCapability);
      };

      function createProductCenterRenderer(React, ReactDOMClient, antd) {
        const h = React.createElement;
        const {
          Alert,
          Button,
          Card,
          Checkbox,
          ConfigProvider,
          Drawer,
          Empty,
          Input,
          Select,
          Space,
          Statistic,
          Table,
          Tabs,
          Tag,
          Typography,
        } = antd;

        const columnOptions = [
          { key: "modelGroup", label: "型号/分组" },
          { key: "price", label: "价格" },
          { key: "owner", label: "负责人" },
          { key: "updatedAt", label: "更新时间" },
          { key: "status", label: "状态" },
          { key: "monthlyExposure", label: "月曝光量" },
          { key: "itemId", label: "商品ID" },
          { key: "productType", label: "商品类型" },
        ];

        const batchActions = [
          "分配给",
          "移动到",
          "上架",
          "下架",
          "删除",
          "批量修改",
          "编辑（未开放）",
        ];

        function ProductCenterApp(props) {
          const productCenter = props.productCenter || null;
          const productCapability = props.productCapability || null;
          const [keyword, setKeyword] = React.useState("");
          const [owner, setOwner] = React.useState("");
          const [group, setGroup] = React.useState("");
          const [statusKey, setStatusKey] = React.useState("all");
          const [pageSize, setPageSize] = React.useState(20);
          const [page, setPage] = React.useState(1);
          const [selectedRow, setSelectedRow] = React.useState(null);
          const [drawerOpen, setDrawerOpen] = React.useState(false);
          const [visibleColumns, setVisibleColumns] = React.useState(["modelGroup", "price", "owner", "updatedAt", "status", "monthlyExposure"]);

          const items = Array.isArray(productCenter?.items) ? productCenter.items : [];
          const owners = Array.isArray(productCenter?.filterOptions?.owners) ? productCenter.filterOptions.owners : [];
          const groups = Array.isArray(productCenter?.filterOptions?.groups) ? productCenter.filterOptions.groups : [];
          const statusBuckets = productCenter?.statusBuckets || {};

          const filteredItems = React.useMemo(() => {
            const lowerKeyword = keyword.trim().toLowerCase();
            return items.filter((item) => {
              const haystack = [
                item.title,
                item.itemId,
                item.owner,
                item.modelGroup,
                item.productType,
                item.summary,
              ]
                .join(" ")
                .toLowerCase();
              if (lowerKeyword && !haystack.includes(lowerKeyword)) return false;
              if (statusKey !== "all" && normalizeProductStatusBucket(item.status) !== statusKey) return false;
              if (owner && item.owner !== owner) return false;
              if (group && item.modelGroup !== group) return false;
              return true;
            });
          }, [items, keyword, owner, group, statusKey]);

          React.useEffect(() => {
            setPage(1);
          }, [keyword, owner, group, statusKey, pageSize]);

          const statItems = [
            { title: "商品总数", value: productCenter?.recordCount ?? 0 },
            { title: "上架", value: statusBuckets.onSale ?? 0 },
            { title: "下架", value: statusBuckets.offline ?? 0 },
            { title: "审核不通过", value: statusBuckets.rejected ?? 0 },
            { title: "审核中", value: statusBuckets.pending ?? 0 },
            { title: "草稿", value: statusBuckets.draft ?? 0 },
            { title: "已扫描页数", value: productCenter?.scannedPageCount ?? 0 },
            { title: "总页数", value: productCenter?.pageCount ?? 0 },
          ];

          const columns = [
            {
              title: "商品信息",
              key: "title",
              width: 420,
              render: (_, item) =>
                h(
                  "div",
                  { className: "ops-ant-product-cell" },
                  h(
                    "div",
                    { className: "ops-ant-thumb" },
                    item.imageUrl
                      ? h("img", { src: item.imageUrl, alt: item.title || "商品图片" })
                      : h("span", null, "暂无图片"),
                  ),
                  h(
                    "div",
                    null,
                    h("div", { className: "ops-ant-product-title" }, item.title || "-"),
                    h(
                      "div",
                      { className: "ops-ant-product-submeta" },
                      "ID: ",
                      item.itemId || "-",
                      h("br"),
                      item.summary || "真实商品列表读取结果",
                    ),
                  ),
                ),
            },
            ...columnOptions
              .filter((column) => visibleColumns.includes(column.key))
              .map((column) => ({
                title: column.label,
                dataIndex: column.key,
                key: column.key,
                width: column.key === "modelGroup" ? 240 : 160,
                render: (value) => {
                  if (column.key === "status") {
                    return productStatusTag(value, Tag);
                  }
                  return value || "-";
                },
              })),
          ];

          const tabItems = [
            "all",
            "onSale",
            "offline",
            "rejected",
            "pending",
            "draft",
          ].map((key) => ({
            key,
            label: formatProductStatusLabel(key) + " (" + String(key === "all" ? productCenter?.recordCount ?? 0 : statusBuckets[key] ?? 0) + ")",
          }));

          const drawerFields = selectedRow
            ? [
                ["商品名称", selectedRow.title || "-"],
                ["商品ID", selectedRow.itemId || "-"],
                ["型号/分组", selectedRow.modelGroup || "-"],
                ["商品类型", selectedRow.productType || "-"],
                ["价格", selectedRow.price || "-"],
                ["负责人", selectedRow.owner || "-"],
                ["更新时间", selectedRow.updatedAt || "-"],
                ["状态", selectedRow.status || "-"],
                ["月曝光量", selectedRow.monthlyExposure || "-"],
                ["只读结论", productCenter?.businessMeaning || "-"],
                ["执行边界", productCapability?.executionEligibility || "blocked_by_conclusion_state"],
                ["当前护栏状态", productCapability?.currentState || "blocked_concluded"],
              ]
            : [];

          return h(
            ConfigProvider,
            {
              theme: {
                token: {
                  colorPrimary: "#1677ff",
                  borderRadius: 16,
                  colorBgElevated: "rgba(255,255,255,0.88)",
                },
              },
            },
            h(
              "div",
              { className: "ops-ant-product-shell" },
              h(Alert, {
                id: "product-center-readonly-tip",
                className: "ops-ant-tip",
                type: "info",
                showIcon: true,
                message: "只读提示",
                description:
                  (productCenter?.listReadSummary || "当前只读取商品列表、筛选与详情信息，不执行上架、下架、删除、批量修改等写操作。") +
                  " 当前写执行仍未开放；护栏结论保持 " +
                  (productCapability?.currentState || "blocked_concluded") +
                  "。",
              }),
              h(
                Card,
                { className: "ops-ant-card", id: "product-center-summary-card" },
                h(Typography.Title, { level: 4, id: "product-center-summary", style: { marginTop: 0 } }, productCenter?.businessMeaning || "商品中心当前暂无可用只读结果。"),
                h(
                  Typography.Paragraph,
                  { id: "product-center-status", type: "secondary" },
                  "读取状态：",
                  productCenter?.verificationStatus || productCenter?.currentState || "readonly_inventory_verified",
                  " / ",
                  productCenter?.executionEligibility || "readonly_only",
                ),
                h(
                  "div",
                  { id: "product-center-stats", className: "ops-ant-stats-grid" },
                  ...statItems.map((stat) =>
                    h(
                      Card,
                      { key: stat.title, className: "ops-ant-stat-card", size: "small" },
                      h(Statistic, { title: stat.title, value: stat.value }),
                    ),
                  ),
                ),
                h(
                  Typography.Paragraph,
                  { id: "product-center-reading", style: { marginTop: 16, marginBottom: 6 } },
                  "商品列表读取：已完成 ",
                  String(productCenter?.scannedPageCount ?? 0),
                  "/",
                  String(productCenter?.pageCount ?? 0),
                  " 页扫描，共读取 ",
                  String(productCenter?.recordCount ?? 0),
                  " 条商品记录",
                ),
                h(
                  Typography.Paragraph,
                  { id: "product-center-fields", type: "secondary", style: { marginBottom: 0 } },
                  "可读字段：",
                  Array.isArray(productCenter?.readableFields) && productCenter.readableFields.length > 0
                    ? productCenter.readableFields.join("、")
                    : "title、itemId、imageUrl、modelGroup、productType、price、owner、updatedAt、status、monthlyExposure",
                ),
              ),
              h(
                Card,
                { className: "ops-ant-card", id: "product-center-table-card" },
                h(Tabs, {
                  id: "product-center-state-tabs",
                  activeKey: statusKey,
                  items: tabItems,
                  onChange: (key) => setStatusKey(key),
                }),
                h(
                  "div",
                  { className: "ops-ant-toolbar" },
                  h(
                    "div",
                    { className: "ops-ant-filter-row" },
                    h(Input.Search, {
                      id: "product-center-search",
                      placeholder: "输入商品名、ID、负责人或关键词",
                      allowClear: true,
                      value: keyword,
                      onChange: (event) => setKeyword(event.target.value),
                    }),
                    h(Select, {
                      id: "product-center-owner-filter",
                      value: owner || undefined,
                      placeholder: "全部负责人",
                      allowClear: true,
                      options: owners.map((item) => ({ value: item, label: item })),
                      onChange: (value) => setOwner(value || ""),
                    }),
                    h(Select, {
                      id: "product-center-group-filter",
                      value: group || undefined,
                      placeholder: "全部分组/型号",
                      allowClear: true,
                      options: groups.map((item) => ({ value: item, label: item })),
                      onChange: (value) => setGroup(value || ""),
                      showSearch: true,
                    }),
                    h(Select, {
                      id: "product-center-page-size",
                      value: pageSize,
                      options: [
                        { value: 10, label: "每页 10 条" },
                        { value: 20, label: "每页 20 条" },
                        { value: 50, label: "每页 50 条" },
                      ],
                      onChange: (value) => setPageSize(Number(value || 20)),
                    }),
                  ),
                  h(
                    "div",
                    { className: "ops-ant-batch-row", id: "product-center-batch-bar" },
                    h(
                      Space,
                      { wrap: true },
                      ...batchActions.map((label) =>
                        h(Button, { key: label, disabled: true, title: "只读占位，后续需人工确认" }, label),
                      ),
                    ),
                    h(Tag, { color: "gold" }, "只读占位，当前不执行写操作"),
                  ),
                  h(
                    Card,
                    { size: "small", id: "product-center-column-toggle" },
                    h(Typography.Text, { strong: true }, "自定义显示列"),
                    h(
                      "div",
                      { className: "ops-ant-columns", style: { marginTop: 12 } },
                      ...columnOptions.map((column) =>
                        h(Checkbox, {
                          key: column.key,
                          checked: visibleColumns.includes(column.key),
                          onChange: (event) => {
                            const checked = event.target.checked;
                            setVisibleColumns((current) =>
                              checked
                                ? Array.from(new Set([...current, column.key]))
                                : current.filter((item) => item !== column.key),
                            );
                          },
                        }, column.label),
                      ),
                    ),
                  ),
                ),
                h(
                  "div",
                  { id: "product-center-items", className: "ops-ant-main-table", style: { marginTop: 16 } },
                  h(Table, {
                    rowKey: (row) => row.itemId || row.title,
                    columns,
                    dataSource: filteredItems,
                    scroll: { x: 1320 },
                    pagination: {
                      id: "product-center-pagination",
                      current: page,
                      pageSize,
                      total: filteredItems.length,
                      showSizeChanger: false,
                      showTotal: (total, range) => "当前显示 " + range[0] + "-" + range[1] + " / " + total + " 条",
                      onChange: (nextPage) => setPage(nextPage),
                    },
                    locale: {
                      emptyText: h(Empty, { description: "当前筛选条件下没有匹配的商品记录。" }),
                    },
                    onRow: (row) => ({
                      onClick: () => {
                        setSelectedRow(row);
                        setDrawerOpen(true);
                      },
                    }),
                  }),
                ),
                h(Typography.Paragraph, { className: "ops-ant-boundary", style: { marginTop: 16, marginBottom: 0 } },
                  "当前边界：",
                  productCenter?.listReadSummary || "商品列表已完成只读读取。",
                  " 写执行仍未开放；护栏结论保持 ",
                  productCapability?.currentState || "blocked_concluded",
                  "，后续只允许沿受控复核路径继续评估：",
                  productCapability?.nextEvaluationPath?.recommendedSurface || "detail_page",
                ),
              ),
              h(
                Drawer,
                {
                  id: "product-center-drawer",
                  title: "商品详情",
                  open: drawerOpen,
                  width: 460,
                  onClose: () => setDrawerOpen(false),
                  destroyOnClose: false,
                },
                selectedRow
                  ? h(
                      React.Fragment,
                      null,
                      h("div", { className: "ops-ant-drawer-summary" },
                        selectedRow.status && /审核不通过/.test(selectedRow.status)
                          ? "该商品当前处于审核不通过状态，需要人工查看退回原因后处理；系统当前仅做只读分析。"
                          : "该商品已完成结构化只读读取，当前页面仅展示信息，不执行任何写操作。",
                      ),
                      h(
                        "div",
                        { className: "ops-ant-drawer-grid" },
                        ...drawerFields.map(([label, value]) =>
                          h("div", { key: label, className: "ops-ant-drawer-field" },
                            h("small", null, label),
                            h("strong", null, value || "-"),
                          ),
                        ),
                      ),
                    )
                  : h(Empty, { description: "请选择一条商品记录。" }),
              ),
            ),
          );
        }

        return function renderProductCenterSummaryV2(productCenter, productCapability) {
          window.__productCenter = productCenter;
          window.__productCapability = productCapability;
          const mountNode = document.getElementById("product-center-react-root");
          if (!mountNode) return;
          if (!__productCenterRoot) {
            __productCenterRoot = ReactDOMClient.createRoot(mountNode);
          }
          __productCenterRoot.render(h(ProductCenterApp, { productCenter, productCapability }));
        };
      }

      (async function mountProductCenterAntd() {
        const root = document.getElementById("product-center-react-root");
        if (!root) return;
        try {
          const [ReactModule, ReactDOMClientModule, AntdModule] = await Promise.all([
            import("https://esm.sh/react@18.3.1/es2022/react.mjs"),
            import("https://esm.sh/react-dom@18.3.1/es2022/client.mjs"),
            import("https://esm.sh/antd@5.27.1/es2022/antd.mjs"),
          ]);
          const React = ReactModule.default || ReactModule;
          const ReactDOMClient = ReactDOMClientModule;
          const antd = AntdModule;
          window.renderProductCenterSummaryV2 = createProductCenterRenderer(React, ReactDOMClient, antd);
          if (window.__pendingProductCenterPayload) {
            window.renderProductCenterSummaryV2(
              window.__pendingProductCenterPayload.productCenter,
              window.__pendingProductCenterPayload.productCapability,
            );
            window.__pendingProductCenterPayload = null;
          } else {
            window.renderProductCenterSummaryV2(window.__productCenter || null, window.__productCapability || null);
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          const payload = window.__pendingProductCenterPayload || { productCenter: window.__productCenter || null, productCapability: window.__productCapability || null };
          renderProductCenterFallback(payload.productCenter, payload.productCapability);
          root.insertAdjacentHTML("afterbegin", '<div class="empty" style="margin-bottom:10px;">Ant Design 资源加载失败，已自动切换基础只读表格。原因：' + escapeProductCenterHtml(message) + "</div>");
        }
      })();
`;
}
