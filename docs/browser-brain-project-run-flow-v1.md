# Browser Brain 项目运行流程图 V1

## 1. 文档目的

这份文档只描述当前项目**已经真实成立**的运行主线，用来统一说明：

- 客户如何进入系统
- 系统如何连接阿里巴巴国际站后台
- LLM 如何驱动浏览器做只读扫描
- Brain 如何调用 capability
- 结果如何进入普通用户运营台与技术调试台

本文档不包含未完成能力的假设实现，不把开发中的模块写成已完成。

---

## 2. 当前真实边界

当前项目已经真实支持：

- 阿里巴巴国际站作为第一个真实客户平台
- 3 个真实 readonly invocation capability
  - `alibaba.data_insights.dashboard_readonly_monitor`
  - `alibaba.trade_management.list_state_monitor`
  - `alibaba.inquiry_communication.list_state_monitor`
- 普通用户运营台
- 技术调试台

当前项目明确不包含：

- product_management 写执行
- 高风险动作
- 第 4 个 invocation capability
- 多 capability 自动编排

---

## 3. 客户主路径流程图

```mermaid
flowchart TD
    A["客户进入系统"] --> B["平台选择页"]
    B --> C{"选择平台"}
    C -->|阿里巴巴国际站| D["打开商家后台登录页"]
    C -->|淘宝 / 拼多多 / 抖音 / 京东 / 亚马逊 / TikTok| Z["显示：开发中"]

    D --> E["客户自行登录阿里国际站后台"]
    E --> F["系统识别客户账号/店铺"]
    F --> G["右上角显示客户信息与连接状态"]

    G --> H["LLM 驱动浏览器开始只读扫描"]
    H --> I["读取后台模块状态"]
    I --> I1["数据中心：数据参谋监控"]
    I --> I2["订单中心：交易管理列表巡检"]
    I --> I3["客服中心：商机沟通列表巡检"]
    I --> I4["商品中心：开发中"]
    I --> I5["营销中心：开发中"]

    I1 --> J["生成真实结果"]
    I2 --> J
    I3 --> J

    J --> K["进入客户运营台首页"]
    K --> L["客户查看业务结论"]
```

---

## 4. 系统内部运行主链

```mermaid
flowchart LR
    A["Task Input"] --> B["Task Understanding"]
    B --> C["Planner"]
    C --> D["Choose Capability"]
    D --> E["Capability Invocation Step"]
    E --> F["Control-plane Capability Invoker"]
    F --> G["Alibaba Backoffice Capability Platform"]

    G --> G1["dashboard_readonly_monitor"]
    G --> G2["trade_management.list_state_monitor"]
    G --> G3["inquiry_communication.list_state_monitor"]

    G1 --> H["Structured Capability Result"]
    G2 --> H
    G3 --> H

    H --> I["Verifier Decision Bridge"]
    I --> J["Finalize / Retry / Replan / Await Approval"]

    J --> K["Run Report / Final Report / Panel Summary"]
    K --> L["普通用户运营台"]
    K --> M["技术调试台"]
```

---

## 5. 普通用户运营台与技术调试台的职责边界

### 普通用户运营台

面向客户，负责展示：

- 当前平台能做什么
- 当前支持哪些能力
- 最近结果是什么
- 哪些模块可用
- 哪些模块开发中

普通用户运营台不默认展示：

- run
- step
- evidence
- raw JSON
- internal support
- verifier 技术细节链

### 技术调试台

面向研发、测试、验收，负责展示：

- capability object
- run query
- steps
- step detail
- step evidence
- final report
- raw JSON
- internal support
- 系统运行状态

---

## 6. 当前已支持的 3 个真实 readonly capability

### 6.1 数据中心

- capability: `alibaba.data_insights.dashboard_readonly_monitor`
- 作用：查看阿里巴巴国际站数据参谋 dashboard 状态
- 当前语义：只读监控已完成，状态稳定

### 6.2 订单中心

- capability: `alibaba.trade_management.list_state_monitor`
- 作用：检查交易管理列表是否可达、当前是否有数据
- 当前语义：
  - `surfaceState = empty`
  - `reachabilityState = reachable_but_empty`
  - `currentState = list_state_verified`
  - `executionEligibility = readonly_only`
- 业务结论：页面可达，但当前无数据，不是技术失败

### 6.3 客服中心

- capability: `alibaba.inquiry_communication.list_state_monitor`
- 作用：检查商机沟通列表是否可达、当前是否有数据
- 当前语义：
  - `surfaceState = empty`
  - `reachabilityState = reachable_but_empty`
  - `currentState = list_state_verified`
  - `executionEligibility = readonly_only`
- 业务结论：页面可达，但当前无数据，不是技术失败

---

## 7. 当前前端产品结构

### 普通用户运营台

建议路径：

1. 平台选择页
2. 登录连接页
3. 扫描同步页
4. 客户运营台首页

当前首页应主要回答：

- 现在平台能做什么
- 当前支持哪些能力
- 最近结果是什么
- 哪些模块开发中

### 技术调试台

当前保留作为技术验收入口，主要用于：

- run 验收
- capability 验收
- final report 验收
- 技术追溯

---

## 8. 当前运行状态的产品表达

当前系统最重要的产品表达不是“跑了哪些技术步骤”，而是：

- 数据中心：状态稳定
- 订单中心：页面可达，但当前无数据
- 客服中心：页面可达，但当前无数据
- 商品中心：开发中
- 营销中心：开发中

也就是说，系统前台应优先展示业务结论，而不是技术细节。

---

## 9. 结论

当前项目已经从“技术脚本验证”进入到“第一个真实客户账号的只读运营台”阶段。

真实运行逻辑已经形成：

- 客户选择平台
- 登录阿里巴巴国际站后台
- LLM 驱动浏览器做只读扫描
- Brain 调用 capability
- verifier 判断结果
- 普通用户运营台展示业务结论
- 技术调试台保留完整追溯链

这就是当前 Browser Brain / Alibaba Backoffice Readonly Invocation Delivery Baseline V1 的真实运行主线。
