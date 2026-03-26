# Alibaba 批量发品（非上架）价格下限排障与执行 Runbook V1

## 1. 目标
- 在阿里国际站卖家后台通过 Excel 批量上传创建商品记录。
- 价格必须满足下限：`>= 300.88 USD`。
- 仅执行“上传/导入”，不执行上架发布动作。

## 2. 适用范围
- 场景：商品被删除后需要重新导入；或批量导入报价格/字段错误需要修复。
- 平台：Alibaba International Seller Center（批量上传页）。
- 项目路径：`D:\3.21agent`

## 3. 已固化能力（代码）
- 模板价格支持环境变量 `ALIBABA_BULK_PRICE_USD`，并内置下限保护（小于 300.88 会自动回退到 300.88）。
- 关键文件：
  - `apps/control-plane/src/runs/alibaba_prepare_bulk_upload_attachment.ts`
  - `apps/control-plane/src/runs/alibaba_excel_bulk_upload_file_check.ts`

## 4. 标准执行步骤

### Step A：设置执行参数
在 PowerShell 中设置：

```powershell
$env:ALIBABA_USE_OFFICIAL_TEMPLATE='1'
$env:ALIBABA_SUBMIT_UPLOAD='1'
$env:ALIBABA_BULK_PRICE_USD='999.22'
```

说明：
- `ALIBABA_USE_OFFICIAL_TEMPLATE=1`：使用阿里官方下载模板并按字段回填。
- `ALIBABA_SUBMIT_UPLOAD=1`：执行“确认上传”。
- `ALIBABA_BULK_PRICE_USD`：本次目标价格。

### Step B：执行上传链路

```powershell
npm.cmd exec --workspace @browser-brain/control-plane tsx scripts/run_alibaba_excel_bulk_upload_file_check.ts
```

### Step C：读取结果判定
查看输出 JSON（会打印在终端，同时落盘到 `reports`）：
- 新文件名（`fileName`）
- `uploadActionPayload.status == 200`
- `matchedRecordRow.postCount >= 1`
- `matchedRecordRow.failureCount == 0`

本次成功样例（历史记录）：
- 文件：`alibaba-official-template-filled-logistics-1774536965348.xlsx`
- 结果：`status=success, postCount=1, failureCount=0`

### Step D：业务侧二次验收（商品管理页）
- 打开商品管理列表页，按上传标题后缀检索（如 `1774536965348`）。
- 验证该行价格显示 `US $999.22`（或你设定的价格）。

## 5. 失败分支处理

### 分支 1：上传详情提示“价格不能为空”
- 根因：模板中的价格字段组未完整回填。
- 检查字段：
  - `price`
  - `ladderPrice.price.0`
  - `ladderPrice.quantity.0`
  - `marketMinOrderQuantity`
  - `priceUnit`

### 分支 2：提示物流相关错误
- 检查字段：
  - `shippingTemplateId`
  - `logisticsProperty`
- 处理方式：从真实后台读取可用模板 ID/可选值，再回填模板。

### 分支 3：提示图片/详情错误
- 检查字段：
  - `scImages.0`（图片银行 URL）
  - 详情字段（结构化详情或类目要求字段）

## 6. 产物与追溯
- 执行报告：
  - `reports/alibaba-excel-bulk-upload-file-check-*.json`
  - `reports/alibaba-excel-bulk-upload-file-check-*.md`
  - `reports/alibaba-excel-bulk-upload-file-check-latest.json`
- 上传模板文件：
  - `tmp/alibaba-official-template-filled-logistics-*.xlsx`

## 7. 最小回归清单
- 价格下限保护有效（设置 `<300.88` 仍回落到 `300.88`）。
- 上传 API 返回 200 且检测记录新增对应文件。
- 新增记录 `postCount >= 1` 且 `failureCount == 0`。
- 商品管理列表可见新商品且价格正确。
