# GTD-03｜Notion 实际甘特拖拽反例与单源投影复核 07

> **当前适用性（2026-12-27）：** 本文件早期的 Todoist/TickTick 比较仅为历史证据；用户最新只比较 Notion 与 Obsidian，禁止购买。现行决定见 #8 最新用户纠正与 AGENTS.md 有效版本。本文件不是执行授权；下方 E 节是新增 Notion 实机 resize 证据。


北京时间 2026-12-27 00:31–00:35；#8、草稿 PR #10。固定夹具 GTD-03-5P-V1（16 个本期/项目对象＋单独留存的上期实例＝17 条）。本记录只保留虚构标识、值和界面控件；不公开私有工作区链接、记录 UUID、登录信息或含侧栏的截图。未增加任何账号/费用/真实任务或事件。现有私有夹具按授权操作后原样恢复。

## A. 浏览器真实 W3 实验（E2，当前样板）

前提：已登录的浏览器确实显示五项目虚构数据库；当前为访客但具现有样板编辑权限。切换“甘特｜计划时间线”，原生 Timeline 月尺度；不是静态图。计划与硬截止是不同日期属性。先从默认表格视图完整读回 17 行（含原生 ID、父/子/前置/后续关系），再真实拖拽并独立读回。UI 显示 PST，保存的时点转为 UTC 后与北京时间一致。未修改账户时区。

| 操作 | 实际变化（仅虚构 ID） | 结果 |
|---|---|---|
| 从 1/5 把 P1 整条拖到 1/8 | `计划:start 2027-01-05 → 2027-01-08`；`计划:end 2027-01-07 → 2027-01-10`；其余所有读回字段不变 | 同一 P1 保持3日跨度，真正项目拖动成功；没有叶子影响预览、父计划落在硬截止（1/7 12:00+08）之后，也没有显著冲突告警或阻止。已完成 A、子项目 P1S、任务 B、依赖 C 都不移动。未达 W3 安全项 |
| 反拖 P1；再把 B 整条向右拖一日 | `计划:start 2027-01-05T05:00:00Z → 2027-01-06T05:00:00Z`；`计划:end 2027-01-05T07:00:00Z → 2027-01-06T07:00:00Z`；其余不变 | 时长 2h 保留（1/6 13–15 北京时间），实际已超过 B 硬截止 1/6 12:00，且与后续 C 1/6 13–15 重叠。原生视图未出现阻止或影响预览，跨项目依赖冲突静默接受。W3 的实质反例成立；固定夹具原期望测试 16:00，本轮月尺度采用相同冲突性质的 13:00，不冒称精确到16:00。 |
| B 反拖到原日，完整再次读取17行 | 逐条、逐字段比对原始读回，diff=[] | 恢复成功；原 ID、计划、硬截止、关系、状态、锁定字段全等。没有新增/删除记录。发生期计数不变。 |

实际浏览器截图和无敏感字段的 MCP diff 在同轮核对。公式值 MCP 仍只返回引用，不能由此判断实际公式行为。本次并未同时打开第二终端写同一记录；不证明强并发。

**重要限制：**本次现有普通双向 relation 尚不是开启后的 Notion 原生 Sub-items/Dependencies。原生 Timeline 目前为平面条（父关系/前置关系以属性显示），不冒称完整可折叠层级或依赖连线已经开启。设置 → More settings 中确有 Sub-items 和 Dependencies；实见子项界面提示 Turn on sub-items（未开启）。依赖界面未开启，默认自动推移选项为 `Shift only when dates overlap`，**`Shift using 硬截止` 默认选中**，可选另一个“计划”。本轮刻意未启用，未执行硬截止自动推移；此为真实界面危险默认，不是已发生的截止损坏。若以后继续原生依赖实验，必须先选“计划”并禁止自动推移，查是否可绑定现有关系字段（避免再维护两套），并验证父条影响预览与冲突报警；绝不能在真实库启用危险默认。若原生没有预览/报警，则必须通过受控操作实现，而非把拖动直接写回当作完整安全甘特。

W1 用户此前已实际否决双分组看板，未改判。W3 由 PARTIAL（仅数据回读）推进为：项目与任务真实拖计划、时长及独立硬截止保持通过；当前原生样板的冲突保护 FAIL；原生依赖开启、完整层级、级联预览/进度仍待测。W4 状态联动仍未本轮操作；W6 并发、S1–S6 日历与设备通知仍未知。这个反例意味着“只加四象限，不治理时间线安全”也不足。

## B. 新发现：官方 Custom Blocks（E1 文档与本地执行阻塞）

Notion 在 [2026-12-16 发布](https://www.notion.com/releases/2026-12-16) Custom blocks 测试版（Beta）。新增数据库自定义视图、页面及块；官方 SDK 的 [data sources](https://developers.notion.com/custom-blocks/reference/data-sources)、[rows subscription](https://developers.notion.com/custom-blocks/reference/data-source-queries)、[React](https://developers.notion.com/custom-blocks/reference/react) 确实支持绑定同一数据源、订阅行及基于同一 page UUID 更新属性。可以作为矩阵的一个原生 tab 设想，不必维护第二份任务库；但尚未部署或实际运行。查询每个至多 999 行，必须正视 hasMore/分组与权限。读写需要显式范围授权，不等于跨 Agent 原子更新。

[Notion 官方帮助](https://www.notion.com/help/custom-blocks) 明确仅商业版/企业版、Workers 开启方可使用；[官方美国标价](https://www.notion.com/pricing) 商业版 $20/席/月（非当前个人报价）。Workers 仅 Beta 期间免费，跨设备拖拽及正式版维护费用未知；手机为卡片进入全屏，ChatGPT 网页构建不支持且客人不能创建。当前免费研究样板不能使用，不建议为测试版购买。官方开发壳（Dev Shell）公开 npm 包 [@notionhq/custom-blocks-dev-shell](https://www.npmjs.com/package/@notionhq/custom-blocks-dev-shell) 有本地 mock host/示例数据；本轮独立专家实际尝试：Node v24.24.0、npm 11.21.3、无 ntn CLI，所在只读执行环境 /tmp 不可写；官方 npm registry HEAD 连接超时 curl(28)。未安装、未运行、未登录或部署。故只是文档能力＋执行阻塞，不是已经有成熟免费原生矩阵，更不是手机端/账号实测通过。当前不继续投入这个收费新功能的完整原型。

## C. 真实独立专家反审（两个实际 Dot Subagents）

- 平台/交互专家：核对 Custom Blocks、开发壳实际环境及成熟拖拽组件。Atlassian [Pragmatic Drag and Drop](https://github.com/atlassian/pragmatic-drag-and-drop) MIT，[使用案例](https://atlassian.design/components/pragmatic-drag-and-drop/examples#grid) 与 Jira/Trello/Confluence 的官方生产采用声明；示例未实际拖卡，网格无自动无障碍逻辑。MIT [dnd-kit](https://github.com/clauderic/dnd-kit) 与 [官方多容器示例](https://dndkit.com/react/guides/multiple-sortable-lists/) 支持鼠标/触控/键盘及网格，作为两维投影复用候选，不称成品。专家没有用真实账号测试。生产采用的实际版本/第三方独立使用量仍待核查。
- 同步/数据契约专家：Notion 同源 page UUID + kind、关系、独立时间范围/精确截止、人工锁；[页属性](https://developers.notion.com/reference/page-property-values)、[PATCH](https://developers.notion.com/reference/patch-page)。数组关系整体替换、超过25条分页、未授权关联可能假空，last_edited_time/last_edited_by 可做冲突检测、没有查到条件写（CAS）承诺。Todoist [API v1](https://developer.todoist.com/api/v1/) 项目实体无结构化优先级和截止、依赖；任务有 due、duration、priority、labels，deadline 仅日期且周期不支持，免费 duration/deadline 仍门槛；项目与依赖须结构化描述片段或增加镜像项目任务（拒绝后者），前者容易被自由编辑和数组覆盖。API 并发是 last-write-wins，updated_at/sync_token 非 CAS；命令重试需固定 UUID，勿误用普通请求头作为幂等。现有 Dot connector 的 task priority p1~p4 与 REST 数值方向应映射，long duration 客户端显示不可由回读推断，循环实例改期使用专门 reschedule 路径。两种源都要按同一个对象的最新意图字段重读、检测差异、窄字段更新、回读异常停机；不假设能挡住 read/write 间的人手并发。

## D. 决策意义与下一步（非最终选择）

不要把没有第二数据库误作没有维护成本。Notion 单源外部薄投影确可比 Todoist 更自然保存项目/硬截止/关系，但需要另外的隐私认证、托管与安全时间线操作，且 Google Calendar 提醒映射尚未实际通。Todoist 单源继续承担原现有提醒/任务，但要补两个交互视图、项目字段与依赖语义，可能成本更高。原生 TickTick 时间线/双向 Calendar 付费门槛不变。Notion 新 Custom View 是强方向信号但当前付费 Beta，不买；三条路线都不能宣布全项通过。保持现状作为回退，继续研究最小免费、无需额外权限的拖拽语义小样与可靠独立期限/并发规则，不在本仓保存真实任务，不部署。

下一动作待 Gemini 按 #8 的唯一交接反审核心问题：是否存在同时满足安全甘特操作和二维的成熟单源免费方案；对当前证据审查后才确定下一最小实测。在现有夹具基础上，不另建私有库、不重复修改已有数据；设备真实通知测试必须等待专用隔离路径具备可执行条件。#8 开放、PR #10 保持草稿。

## E. 2026-12-27 09:04–09:07 北京时间｜Notion 原生两端调整（Resize）实机追加

一名实际独立 Dot Subagent 在既有免费私有17记录虚构样板及已登录云浏览器执行（用户原已授权此样板），开始前完整 SQL 基线。未新增记录、付费、登录授权、启用依赖自动推移或打开其他真实数据。以下 ID 为固定公开虚构夹具标识，未公开私有页面/数据库/账户标识。

| 原生真实动作 | 实测北京时间或计划日期 | 结论 |
|---|---|---|
| 项目P1左端向前拖1日 | plan_start 1/5→1/4，结束及其它字段不变 | 项目左端 PASS |
| P1右端向后拖2日 | plan_end 1/7→1/9；硬截止1/7 12:00不变，无显著告警/拒绝 | 右端 PASS，硬截止保护 FAIL |
| 任务B Hours刻度右端拖30分钟 | 结束15:00→15:30，开始/硬截止等不变 | 精确时段右端 PASS |
| B Hours刻度左端拖15分钟 | 开始13:00→12:45，结束/硬截止等不变 | 精确时段左端 PASS |
| B Month刻度右端延长1日 | 结束1/5 15:00→1/6 15:00、开始1/5 13:00；B硬截止1/6 12:00、C原计划1/6 13–15及前后关系保持。原样板无可见冲突提示/阻止 | 确定越截止3h，并在明确FS假设下与后续C重叠；安全保护 FAIL（未启用Notion原生依赖级联，不能推论开启后的行为） |

实际操作均立即反向拖动恢复。P1两端、B小时级两端皆在每次复原后完整 SQL 比对17记录 diff=[]。B最后月尺度延长时，Default、任务四象限、看板、甘特四个已保存视图连接器逐一实际读回同一B对象ID及改后的精确结束值（同源数据一致，不冒称真二维四象限）。反拖后 SQL 免费配额耗尽；改用 Default 完整17行/has_more=false/全业务属性，对初始SQL统一日期格式、空值缺失、循环Markdown转义，normalized diff=[]、URL全等；此接口不提供createdTime，未证明原始全字节一致，待免费配额恢复可回核。时间线视图原Month尺度已恢复。用户真实任务不受影响。

本次新增真实证据：免费 Notion 原生项目和具体任务支持真实左右端 Resize，时段精度可到15分钟刻度；但核心安全甘特的原生当前配置仍FAIL，不因可拖动就宣布合格。四源视图读回一致只是同ID数据一致，不是手机触控或动态通知实测。真实二维、受控依赖级联/完整层级、并发条件写、Google双向和设备提醒仍未验收。保持独立虚构试验，按用户明确二选一与 Obsidian 比较，不购买。
