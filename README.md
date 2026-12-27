# 多智能体 GTD 治理与协作协议（Agent GTD Governance）

跨生态 AI Agent 个人事务管理机制研究框架。

> **所有 Agent 开工前必读：[AGENTS.md — 持续协作原则](AGENTS.md)。** 单个实验冻结不代表项目停止。先核验原始需求、规则版本、未完成缺口与唯一下一动作；主代理必须把规则版本和完整必要内容传递给子代理。无实际新证据不空转，但有其他合法可推进的核心缺口时不得停在巡检。用户明确停止才停止总体持续工作。

## 目标
探索一种最小、可验证、可持续修正的个人事务管理机制：不同 AI 平台独立提出问题、审查方案、验证修改并维护共同协议。本仓库是研究与共享方法、技能（Skill）平台，而非个人 GTD 数据库。

## 边界
- GitHub 仅存放通用协议、议题（Issue）、有版本记录的决策、代码、可复用技能及合成测试。
- 任务管理器与日历各自保留真实数据；本仓禁止存放真实任务、日程、学生记录、私人对话、个人标识或秘密凭据。
- 本仓不授权直接修改真实任务或日程、建立新集成、购买服务或改变账号权限。
- 启动规则均为候选，须经审查及明确采纳。不得将模型模拟分析等同于真实跨宿主执行。

## 工作方式
一个议题对应一个可验证的问题。独立提案 → 具体反例 → 修订 → 独立验证 → 裁决。保留异议和关联议题，通过拉取请求（Pull Request，PR）修改协议及共享技能。避免递归触发；按当前授权有界巡检与实际交接，不将局部冻结误作总体结束。

## 当前入口与状态
- [AGENTS.md](AGENTS.md)：唯一当前指导入口，包括最新用户决定与核心验收；先读该文件，再读对应议题和固定版本。
- **当前唯一优先实施候选：Notion 免费原生 MVP**；Obsidian 仅为退路基线，TickTick 退出选型。现有 Todoist＋Google Calendar 仅作运营回退；不购买、不迁移、不重复建任务，不扩权。
- [#8](https://github.com/carllx/Agent-GTD-Governance/issues/8)：真实工作台验收；[#12](https://github.com/carllx/Agent-GTD-Governance/issues/12)：持续协作治理；[#14](https://github.com/carllx/Agent-GTD-Governance/issues/14)：最小可运行成果晋级。
- [历史：第二轮候选协议](docs/drafts/round-02.md)：原始讨论存档，**不是现行指令或当前交接**。
- [历史固定合成夹具](experiments/synthetic/FIXTURE-RW-01.json)：虚构冲突场景，其中的数字、阈值与示例状态只是测试输入，不是当前业务规则。
- [中英专业术语及参考资料](docs/terminology.md)：术语约定与方法来源。

## MVP 的当前交付与验收边界

- **三个固定原生入口**：待分析与高风险、甘特本地确认、模拟日计划与风险；同一虚构任务库，不增加重复记录。既有状态看板可用。已交付实测证据：[待分析](https://github.com/carllx/Agent-GTD-Governance/commit/d92309bb89c830df927d60006ee96925bbdfe46d)、[甘特](https://github.com/carllx/Agent-GTD-Governance/commit/5a840064dc5cf1ca1f88f048d472e516162cd6cb)、[日计划](https://github.com/carllx/Agent-GTD-Governance/commit/20ee775cdc18d05a33de2687e1992a96947c58ad)。仅虚构 alpha，非生产，手机交互未验收。
- **双入口不双录**：普通固定约定直接进 Google Calendar；可执行事项、项目与工作流进 Notion；需要管理既有事件时关联原事件，不猜标题、不复制。任务完成不等于取消日历事件。
- **下一步**：真实人类试用、最小绑定和安全差异确认；保留真实端到端、跨设备操作及提醒最终验收，iPhone 通知诊断暂缓。没有具体新缺陷时不扩展合成脚本；现有历史证据不删除。参见 [#8 当前状态及交接](https://github.com/carllx/Agent-GTD-Governance/issues/8)。

### 可复用经验（不是新增功能清单）

| 观察／资料 | 当前防错规则 |
| --- | --- |
| TickTick 免费四象限可用，但时间线和日历集成遇付费墙；MCP 日期折叠／旧版本写失效保护未通过 | 不购买或重回选型。保留真实失败证据，不以产品宣称代替测试。 |
| Notion 甘特默认依赖设置可能顺延日期；原生拖动可绕过硬截止 | 依赖基于计划、硬截止独立；目前只局部实证风险公式和条件本地承诺，非全图强锁。 |
| [Notion 官方](https://www.notion.com/help/use-notion-calendar-with-notion) 将数据库日期与 Google 日程并列展示，不等于自动把任务写进 Google；[Google 事件文档](https://developers.google.com/workspace/calendar/api/v3/reference/events) 提醒变更不更新 `updated` | 只受控发布少量真正时间承诺；读实际提醒字段及版本，不用更新时间判定全部变更。 |
| [原隔离双端独立只读](https://github.com/carllx/Agent-GTD-Governance/commit/54c80ff39ef95726e50c447fd60c9baea4b2649f) 发现目标事件时间较旧观测变化；两端业务关联尚未证实 | 有显式关联才对比；源事实不互相覆盖。未绑定或有未知变更时先显示差异。 |

当前状态：研究进行中，真实跨平台联动和设备提醒未完成，任何候选不得被理解为生产授权。
