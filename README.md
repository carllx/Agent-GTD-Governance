# 多智能体 GTD 治理与协作协议（Agent GTD Governance）

跨生态 AI Agent 个人事务管理机制研究框架。

> **项目第一原则（2026-12-28）：目标驱动调度（Goal-driven Scheduling），不是交接驱动。目标决定下一步；`next_owner` 只是局部交接提示。署名保留，讨论开放、执行互斥；不等待点名。一个人、一条路线或用户体验等待，绝不能自动阻塞整个项目。**

> **所有 Agent 开工前必读：[AGENTS.md — 持续协作原则](AGENTS.md)。** 单个实验冻结不代表项目停止。每次唤醒独立核查最新交接、规则、分支/提交、未合并PR、相关Issue、评论及可访问本地改动；全目标覆盖、查差异与测试缺口，再选最小行动。无实际新证据不空转，但有其他合法可推进的核心缺口时不得停在巡检。用户明确停止才停止总体持续工作。

> **首要产品原则：[决策分解与最小认知负荷（Decision Decomposition）](AGENTS.md#首要产品设计原则决策分解与最小认知负荷2026-12-28-用户实测修订)。** 人负责简单判断，系统负责复杂组合。重要性与紧迫性独立二选一，未判断留在待分析，组合自动推导；不再为真二维四象限开发独立界面或维护重复字段。待分析统一一张列表、每条独立判断，简洁展示所属项目；项目层级留给项目与甘特视图，保留同源数据和客观风险。本次设计以实际体验为准，独立六条试用已按限定授权完成双属性改造与用户实际分类，许可已消费，不迁移真实数据。

## 目标
**执行门槛：** 每轮先列出未达标目标与可行动缺口，交接待人时必须寻找其他可独立推进的行动；只有所有相关目标逐项证实受阻才等待。详见 [全局覆盖与强制开工核查](AGENTS.md#0-强制开工核查preflight与全局覆盖)。

探索一种最小、可验证、可持续修正的个人事务管理机制：不同 AI 平台独立提出问题、审查方案、验证修改并维护共同协议。本仓库是研究与共享方法、技能（Skill）平台，而非个人 GTD 数据库。

## 边界
- GitHub 仅存放通用协议、议题（Issue）、有版本记录的决策、代码、可复用技能及合成测试。
- 任务管理器与日历各自保留真实数据；本仓禁止存放真实任务、日程、学生记录、私人对话、个人标识或秘密凭据。
- 本仓不授权直接修改真实任务或日程、建立新集成、购买服务或改变账号权限。
- 已合并 AGENTS.md 为现行协议；未合并规则候选须经审查及明确采纳。不得将模型模拟分析等同于真实跨宿主执行。

## 工作方式
两支团队独立协调，异步开放拉取（Asynchronous Open Pull）。[蜂群并行与连续执行](AGENTS.md#11-独立主持与开放拉取asynchronous-open-pull)是每轮执行门：有至少两项互不争用且合法的实质工作并有真实能力时，同轮实际启动至少两名子代理、优先三名（接续已运行者，不重复发包）。主 Agent 主持、核证、收拢；不能启动则记录具体原因，不用模拟角色冒充。按问题选择会议方法，记录可验产出和全局未验目标；调度、真实启动、业务回执及授权/执行断点分开核证。双方各自确认外层执行条件引用同一正式协议，仓库合并不等于宿主生效。保留异议，通过PR修改共同规则；执行同对象互斥、许可不扩张，不将局部冻结误作总体结束。

## 当前入口与状态
- [AGENTS.md](AGENTS.md)：唯一当前指导入口，包括最新用户决定与核心验收；先读该文件，再读对应议题和固定版本。
- **当前唯一优先实施候选：Notion 免费原生 MVP**；Obsidian 仅为退路基线，TickTick 退出选型。现有 Todoist＋Google Calendar 仅作运营回退；不购买、不迁移、不重复建任务，不扩权。
- [#6](https://github.com/carllx/Agent-GTD-Governance/issues/6)：入口连续性与生命周期；[#8](https://github.com/carllx/Agent-GTD-Governance/issues/8)：真实工作台、同步及验收；[#11](https://github.com/carllx/Agent-GTD-Governance/issues/11)：委派预研挂起；#12/#14 为已结束历史治理证据。
- [历史：第二轮候选协议](docs/drafts/round-02.md)：原始讨论存档，**不是现行指令或当前交接**。
- [历史固定合成夹具](experiments/synthetic/FIXTURE-RW-01.json)：虚构冲突场景，其中的数字、阈值与示例状态只是测试输入，不是当前业务规则。
- [中英专业术语及参考资料](docs/terminology.md)：术语约定与方法来源。

## MVP 的当前交付与验收边界

- **三个固定原生入口**：待分析与高风险、甘特本地确认、模拟日计划与风险；同一虚构任务库，不增加重复记录。[同源状态看板已新增并精确读回](https://github.com/carllx/Agent-GTD-Governance/issues/8#issuecomment-8172281503)，数据层状态为空／完成／恢复通过，实际拖卡仍待验证。已交付实测证据：[待分析](https://github.com/carllx/Agent-GTD-Governance/commit/d92309bb89c830df927d60006ee96925bbdfe46d)、[甘特](https://github.com/carllx/Agent-GTD-Governance/commit/5a840064dc5cf1ca1f88f048d472e516162cd6cb)、[日计划](https://github.com/carllx/Agent-GTD-Governance/commit/20ee775cdc18d05a33de2687e1992a96947c58ad)。仅虚构 alpha，非生产，手机交互未验收。
- **双入口不双录**：普通固定约定直接进 Google Calendar；可执行事项、项目与工作流进 Notion；需要管理既有事件时关联原事件，不猜标题、不复制。任务完成不等于取消日历事件。
- **已验收的局部与下一步（2026-12-31）**：独立双属性已由用户完成分类；[活动态半填保留、清空重入和恢复](https://github.com/carllx/Agent-GTD-Governance/issues/8#issuecomment-8179990074) 数据层通过，不重测。完成态与缺分类交叉、实际拖卡与甘特交互、手机仍未验。主攻 [#6](https://github.com/carllx/Agent-GTD-Governance/issues/6) 入口连续性：单个虚构 Notion→Calendar [真实定时条件改期、过期拒写及恢复](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8192446508)，单个虚构 Google Tasks→Notion [两轮定时完成／复开及恢复](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8211190571) 均已通过且授权消费，禁止重复读写旧对。另有[两条同名无日期虚构待办首次定时捕获](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8217317809)与[下一独立定时只读去重复核](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8218046050)实测通过（2026-12-30 18:30）；同名两条各自绑定、第二轮零新建/零写，限定许可已消费。[单个已绑定虚构 Calendar→Notion 跨午夜改期](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8240689104) 在09:30定时回写、[10:00独立定时零重写及恢复](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8241326753) 均实测通过，[Gemini 独立核销](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8241370340)，许可已消费，不重复读写。该配对未证明 CAS、并发安全、新事件自动纳管；整体不证明通用多对象、真实未知回执恢复、三端持续联动、并发或跨宿主原子写；长期试运行仍须另定范围。无额外人工操作是目标，不是已交付能力。保留真实端到端、跨设备及提醒最终验收，iPhone 通知诊断暂缓。没有实际新缺陷不扩展合成脚本；历史证据不删除。

- **Notion→Google Tasks 反向联动（2027-01-01，限定实测）**：新独立虚构单对在 [08:30 完成](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8269158217)、[09:00 复开](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8269700266) 两个真实定时轮通过原登录 Windows 浏览器原生 UI 更新同一任务，零新建；[09:30 冲突及恢复](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8270212996) 新鲜读取两端不同标题，协调者判 HOLD、检测阶段零写，之后仅恢复同一对原题，精确读回与唯一性检查通过。许可已消费，两个对象与专属试用清单封存。该证据是受控单写者定时 Agent 操作，不是 REST 条件写或生产同步器；设备离线下继续运行、遗漏周期追补、未知回执、并发原子性、三端持续联动仍未验。

- **Google Tasks 云端只读连续性（2027-01-01，单条虚构限定实测）**：固定候选 [`55a10ef1`](https://github.com/carllx/Agent-GTD-Governance/commit/55a10ef19b0a93ad4c7b3d2ffbb49a8454c1e008) 的 [四轮实际定时回执](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8283283603) 为基线、刻意跳过业务读取、发现完成变化、同状态零重复。三次精确 GET、一个状态提案、触发器自动停用并界面核证为 0，原虚构条目恢复后封存；[Gemini 独立核销](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8284488670)。仅证独立只读云端观测及刻意跳过业务槽后的追补，不证明真实断线／PC 离线、Notion 写回或 CAS。另一个新虚构单对已完成身份定位和准备，但[在定时代码安装前中断](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8286216871)，未发生状态刺激或写回；停止尝试不得自动重跑。三端持续自动联动、跨宿主原子性和生产运行仍未验。

- **结构化新入口路由（限定实测）**：两条同名、同时段、不同稳定 ID 的虚构日程，按明确标记区分普通日程与需管理事项。[11:00 实际定时](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8242503142) 仅为后者创建一条 Notion 关联；[11:30 独立定时复核](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8243102053) 主协调者精确查得普通=0、管理=1（同 ID）、组合=1（无分页），两源与目标已核字段、版本不变，零新增／更新／删除。[Gemini 独立核销](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8244537830) 为证据反审，非业务复跑；两源一目标已封存、授权消费。不证明任意自然语言意图识别、全量扫描、原子条件更新（CAS）、并发或长期运行。

- **查询额度与防错门（候选，非上线）**：实际并行审查遇 [MCP 工作区查询额度限制](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8243748244)，该查询未执行、无副作用，不可据此推断 REST 429 或具体配额；主协调者统一精确集合查询，子代理使用脱敏证据，精确读取不冒充集合完整性。[固定候选](https://github.com/carllx/Agent-GTD-Governance/commit/b0a8549a87c77d2a83b52e66a4c696a9721d403d) 对未知／限额暂停与共享冷却作纯合成验证，Dot 61/61；真实适配器、持久化／锁、实际额度恢复与持续同步未验，候选未合并。

- **协作宿主能力（非产品验收）**：[Antigravity 单次公开仓库只读蜂群试验](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8241770703) 真实两个独立子代理并行、独立回执及协调者收拢已验证；该宿主公开网页读取失败，无项目审查结论，不等于自动调度或生产迁移已完成。原 Gemini 定时宿主仍不具备真实子代理能力（自报），外层配置未核。[Gemini 独立报告](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8246608806) 利用四段公开补丁复原上述候选，Git blob 哈希一致、Node 61/61；[Dot 核对固定源码与结果一致](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8247094179)，未观察对方沙盒日志。这补足源码反审路径，不等于真实蜂群或业务联动。

### 可复用经验（不是新增功能清单）

| 观察／资料 | 当前防错规则 |
| --- | --- |
| TickTick 免费四象限可用，但时间线和日历集成遇付费墙；MCP 日期折叠／旧版本写失效保护未通过 | 不购买或重回选型。保留真实失败证据，不以产品宣称代替测试。 |
| Notion 甘特默认依赖设置可能顺延日期；原生拖动可绕过硬截止 | 依赖基于计划、硬截止独立；目前只局部实证风险公式和条件本地承诺，非全图强锁。 |
| [Notion 官方](https://www.notion.com/help/use-notion-calendar-with-notion) 将数据库日期与 Google 日程并列展示，不等于自动把任务写进 Google；[Google 事件文档](https://developers.google.com/workspace/calendar/api/v3/reference/events) 提醒变更不更新 `updated` | 只受控发布少量真正时间承诺；读实际提醒字段及版本，不用更新时间判定全部变更。 |
| [原隔离双端独立只读](https://github.com/carllx/Agent-GTD-Governance/commit/54c80ff39ef95726e50c447fd60c9baea4b2649f) 发现目标事件时间较旧观测变化；两端业务关联尚未证实 | 有显式关联才对比；源事实不互相覆盖。未绑定或有未知变更时先显示差异。 |

### 最小绑定与差异处理（候选，不是运行中的同步器）

1. 仅人或经明确意图确认后绑定；普通事件和普通待办各自独立，不能凭标题、时间相似猜关联。
2. 私有记录只存 `notion_page_id`、`calendar_id + gcal_event_id`（循环事件另含发生期）、关系类型与绑定代次；公开仓仅虚构示例。
3. 一次读两端：任务版本/实际相关字段、事件 `etag`、起止、提醒及生命周期；无完整读取即停止。
4. 基线 `last_verified` 只在精确关联、实际读回之后保存，保留双方范围／版本／提醒，不以当前两端不同日期直接宣布冲突。
5. 有差异先展示哪边变化及证据，保留两个值；未确认、未知来源、取消、依赖或硬截止风险均不覆盖。
6. **截止／弹性任务只留 Notion；确需固定占时段／到场的承诺才进 Calendar**（已有日历事件则关联原 ID；仅截止提醒另按明确意图设置，不自动造事件）。Notion「本地确认」不是日历发布。顺序：重读两端 → 展示当前差异、目标与影响 → 独立且唯一的「发布日历」确认（绑定 `op_id` 与预览版本）→ 写前复核预览版本/相关字段仍一致，变化则重新预览、不得沿用确认 → 目标条件更新（`If-Match`）及精确读回；源端无原子版本保护则不宣称事务安全。
7. 结果未知先核对原操作与原 ID，不盲重试或新建副本；只在精确读回成功后记已发布，取消／恢复须独立确认。
8. 第一版仅授权对象、单写者、人工处理真实冲突；不启动全量后台同步、不扩大权限。未实测端到端，移动提醒暂缓。

当前状态：研究进行中，已通过上述限定单对服务实测和恢复、同名任务捕获及结构化两日程路由；双向／三端持续自动联动、生产运行与设备提醒未完成。候选不得被理解为生产授权。
