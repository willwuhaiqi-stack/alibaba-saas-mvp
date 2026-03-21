# 最小可工作的 Browser Brain v1

这是一个全 TypeScript 的浏览器任务大脑第一版，目标不是“大而全 agent”，而是先打通一条可控、可恢复、可观测的最小闭环：

- LangGraph 负责唯一总控、状态流转、重试、人工中断与 finalize
- StagehandAdapter 作为 Browser Worker Adapter，对上层隐藏 Playwright/Stagehand 细节
- LiteLLM Router 负责 planner / verifier / browser assist 的统一模型路由、retry、fallback
- LangfuseTracer 负责关键节点与模型调用埋点，并且始终落地本地事件日志

## 仓库分析与实施计划

当前目录 `D:\3.21agent` 是独立新工程，不复用旧项目源码，只保留其架构经验：

- 可复用思路
  - Windows 本地优先
  - Playwright + Stagehand 作为浏览器执行层
  - 配置化路径、mock fallback、结构化输出
- 需要重构的部分
  - 不再把执行逻辑散落在脚本里
  - 用 LangGraph 显式状态图接管任务流转
  - 用 skill registry 隔离 planner 和底层浏览器动作
- 当前风险点
  - Stagehand 真正的增强能力默认关闭，当前默认用结构化 DOM 感知跑通
  - Langfuse HTTP ingest 做了 best-effort 接入，未强依赖外部服务
  - LiteLLM 未启动时自动降级到 deterministic mock planner/verifier
- 分阶段落地
  - Phase 1: 独立 monorepo 骨架与共享类型
  - Phase 2: Browser Worker / Model Gateway / Observability 接口
  - Phase 3: 只读技能链路与 demo 页面跑通
  - Phase 4: LangGraph orchestrator、retry、interrupt、report
  - Phase 5: 测试、脚本、README

## 目录树

```text
apps/
  control-plane/
    demo/
    src/
      api/
      config/
      reports/
      runs/
    tests/

packages/
  brain/
    src/
      graph/
        nodes/
      planner/
      policies/
      skills/
        browser/
      verifier/
  browser-worker/
    src/
      adapter/
      extraction/
      schemas/
      screenshots/
      session/
  model-gateway/
    src/
      litellm/
      prompts/
      providers/
  observability/
    src/
      langfuse/
  shared/
    src/
      config/
      errors/
      schemas/
      types/
      utils/

infra/
  litellm/
  langfuse/
```

## 已实现内容

### 第 3 步：核心共享类型与 schema

新增：

- `packages/shared/src/types/*.ts`
- `packages/shared/src/schemas/*.ts`
- `packages/shared/src/errors/app-error.ts`
- `packages/shared/src/config/brain.ts`

设计原因：

- 所有节点、skill、worker、gateway、trace 都共享同一套强类型状态与输出契约
- `BrainState`、`StepPlan`、`ActionResult`、`VerificationResult` 保证流程可回放

### 第 4 步：LangGraph state 与核心节点骨架

新增：

- `packages/brain/src/graph/state.ts`
- `packages/brain/src/graph/builder.ts`
- `packages/brain/src/graph/nodes/*.ts`

设计原因：

- `intake -> plan -> select_next_step -> execute_skill -> verify_step -> retry_or_replan -> interrupt_for_human -> finalize`
- 每个节点输入输出都结构化
- checkpoint 在每个节点后落地到 JSON

### 第 5 步：Browser Worker 抽象与 StagehandAdapter 骨架

新增：

- `packages/browser-worker/src/adapter/browser_worker.ts`
- `packages/browser-worker/src/adapter/stagehand_adapter.ts`
- `packages/browser-worker/src/extraction/perception.ts`

设计原因：

- 上层只依赖 `BrowserWorker`
- 默认 structured perception 优先
- Stagehand 能力可开关，失败时回落到 Playwright + DOM extraction

### 第 6 步：LiteLLM Gateway 骨架

新增：

- `packages/model-gateway/src/litellm/*.ts`
- `packages/model-gateway/src/prompts/*.ts`
- `packages/model-gateway/src/providers/mock_provider.ts`

设计原因：

- planner_model / verifier_model / browser_assist_model 三类模型显式分离
- LiteLLM 不可用时自动回退到 deterministic mock plan / verify

### 第 7 步：Langfuse tracing 骨架

新增：

- `packages/observability/src/langfuse/client.ts`
- `packages/observability/src/langfuse/tracing.ts`

设计原因：

- 每个 graph node 和 model 调用都可埋点
- 即使 Langfuse 服务没起，本地 `reports/langfuse-events.jsonl` 仍保留完整事件

### 第 8 步：首批 skills

新增：

- `packages/brain/src/skills/registry.ts`
- `packages/brain/src/skills/browser/*.ts`

已实现 skill：

- `open_page`
- `observe_page`
- `read_table`
- `read_form`
- `search_keyword`
- `click_action`
- `fill_form`
- `submit_and_wait`
- `verify_status`
- `summarize_findings`

### 第 9 步：orchestrator / graph 主流程

新增：

- `packages/brain/src/index.ts`
- `apps/control-plane/src/api/run_task.ts`
- `apps/control-plane/src/runs/json_checkpoint_store.ts`

设计原因：

- orchestrator 只组装依赖，不把业务塞进 browser 层
- `storage/checkpoints/*.json` 负责恢复
- `reports/*.json|md` 负责回放

### 第 10 步：demo task 与 README

新增：

- `apps/control-plane/demo/demo-task.json`
- `apps/control-plane/demo/demo-catalog.html`
- `apps/control-plane/tests/demo-run.test.ts`
- `README.md`

## 运行方式

1. 安装依赖

```bash
npm install
```

2. 可选：复制环境变量

```bash
copy .env.example .env
```

3. 运行 demo

```bash
npm run brain:demo
```

4. 运行测试

```bash
npm test
```

5. 运行类型检查

```bash
npx tsc --noEmit
```

## 当前 demo 结果

已实际跑通本地 demo：

- 报告 JSON: `reports/demo-browser-brain-*.json`
- 报告 Markdown: `reports/demo-browser-brain-*.md`
- checkpoint: `storage/checkpoints/*.json`
- 截图: `storage/artifacts/screenshots/*.png`

## 当前边界

- 默认先跑结构化读链路，视觉只保留兜底接口位
- 高风险写操作会走 `interrupt_for_human`
- 当前 demo 重点证明“脑子能工作”，不是证明复杂电商后台已全面可用
