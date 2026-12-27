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


## 后续：10:23 加急双轴对角拖动实测（2026-12-27）

原已获批独立私有免费 Notion 虚构17记录样板，云电脑恢复后实际独立 Dot Agent 原生 UI 操作。真实二维形态不是传统四宫格，但已有独立的两可写 Select（有效紧迫性、重要性）组成双分组；原项目板隐藏未评估/null，任务板保留。按用户10:12最新要求验证界面分类效用而非先验淘汰。

- 项目 P4 从不重要/不紧急真实一次鼠标对角拖至重要/紧急。同ID，回读全部17条仅这两个原始 Select 改变；反向拖回复原。
- 任务 F 从未评估/紧急真实一次鼠标对角拖至不重要/不紧急。全17条只改变F两个 Select，原ID、硬截止、精确计划、父项、状态、独立客观风险/公式、人工锁等不变。卡片继续显示客观紧急、硬截止及“人工覆盖：不得静默改回”，但锁定复选框没有自动设定。反向拖回，最终17条业务字段规范化 diff=[]。
- 实际两次落点偏差：拖卡中心并非鼠标落点、目的行动态扩展，可能落错格导致只变一轴。一旦确实落入目标格，**同ID 项目和任务双轴一次拖动回写 PASS**；手势精确性、iPhone触控与人体体验仍待验证，不能凭工具操控宣称完全等价。未新增属性、视图或第二套分类。

与 [Obsidian 原生复验](GTD-03-Obsidian-native-01.md) 相比，两者已实证单次双轴投放（Notion 鼠标项目/任务，Obsidian 键盘任务；操作方式不同，非对称计时）。Notion 具已有原生项目/任务小时级计划与双端甘特、云端跨设备单库优势；Obsidian 当前原项目条缺失、插件桌面限定且免费跨端同步需要额外维护。Notion 原生甘特硬截止/依赖冲突不阻断，人工覆盖长期保护、移动端真实交互、Google Calendar/Tasks双向冲突、提醒全部仍未通过。当前建议 Notion 作为唯一**优先开发候选**而非已批准生产迁移，Obsidian 作为保留反证/退出路线，用户体验及同步硬门槛仍须达到。无费用、账号授权或真实数据变动。


## 后续：原生依赖与低成本风险可视化（2026-12-27 10:30轮）

独立 Dot Agent 在原获批17条虚构样板的真实 UI 验证，未访问真实任务。原设置关闭，先把原生 Shift using 默认硬截止切换到计划并选择 Do not automatically shift 后才启用，生成临时双关系。高级设置可绑定已有前置／后续关系，B→C 实际显示黄色依赖箭头，说明可复用原关系。真实拖 B 整条 +1日到1/6 13–15（北京时间），越过独立硬截止1/6 12且与C 13–15重叠；再拖 +1日至1/7（后继在前）。界面均接受、不级联、不拒绝、黄色箭头不变、无显著风险告警。17条业务字段只改B计划两端，硬截止与C不改。反拖恢复；为避免关闭依赖误删原关系，先回绑本轮临时Blocking，关闭预览仅删除临时Blocking/Blocked by两字段，再关闭。业务与 schema 属性定义均 diff=[]。此证据否定原生依赖本身能构成严格发布保护；官方文档配置示意不代表真实告警。

另核对原样板客观紧迫公式只比较硬截止与固定合成时点，不读取计划/前置关系，不能冒充冲突警报。实际只新建一个临时截止风险 Formula：缺计划/截止为未判定，日期精度不明确（保守处理午夜）为精度待核，其他精确时间尝试 `dateEnd(计划)>硬截止`。在 Timeline 条的原生可见属性中显示，B真实拖动+1日立即从“未越硬截止”变为“⚠ 越硬截止”，反拖自动恢复。**可视化警告 PASS，不自动拦截不合规修改。** 精确午夜可能被保守标未知，日期精度与依赖公式未全面验证。移除本轮新增公式，17条全回读和schema属性定义diff=[]；无新数据库、费用、真实任务或账户联动。

最轻候选：原生计划条和显著客观风险 Formula，实现拟议计划人机交互；只有独立权限范围、硬截止、依赖与版本/回执检查通过，才允许适配器发布真实时间承诺到 Google Calendar。原生显示/公式不是写锁，无CAS时停止自动跨端发布，不因风险提示成功声称完整安全。


## 后续：原生免费按钮条件写入本地承诺（2026-12-27 12:00轮）

独立 Dot Agent 实际在原已获批17条、21属性虚构库测试。只新建临时日期“试验承诺”和一个原生数据库Button。实际原生 Edit property→日期属性→Custom formula 可用，编辑器要求 date/undefined，当前页与关联页属性须通过原生自动补全令牌，而非普通字符串；没有使用外部集成或付费自动化。

- 安全拟议 B 1/5 13–15+08，原硬截止、后继 C 1/6 13–15不变。实际一次按钮执行仅 B 临时承诺日期准确写入 start/end/is_datetime=1；同一任务源，不新增记录。
- 真实拖 B 至1/6 13–15+08，越过独立截止且与 C 重叠；再次点击同按钮，实际回读全部17条，仅拟议计划发生变更，临时承诺仍为1/5 13–15。**本地条件分离 PASS，非强CAS或提交到日历。** 危险按钮仍显示 “Button automation ran successfully”，无明确HOLD反馈，误导风险是实见，后续必须将此前实测风险Formula/状态提示与发布门关联；不可把toast当承诺成功。
- 逆拖 B恢复，实际删除仅此轮两临时属性（按钮确认移除其全部视图），最终17条业务字段和21项原schema property state diff=[]。未连接Google、未触碰真实任务或获新授权。

公式逻辑（实际在 UI 中令牌化后保存；下面是可审查逻辑文本，不可直接复制普通字符串冒充Notion令牌）：
```text
lets(d, This page.计划, h, This page.硬截止, r, This page.后续任务, old, This page.试验承诺, b, This page.夹具ID, z, This page.前置任务, if(b != "B" or empty(d) or empty(h) or r.length()!=1 or not(empty(z)), old, lets(c,r.first(),q,c.计划,ci,c.夹具ID,if(empty(q) or ci != "C",old,if(dateStart(d)<dateEnd(d) and dateStart(h)==dateEnd(h) and dateStart(q)<dateEnd(q) and formatDate(dateStart(d),"HH:mm")!="00:00" and formatDate(dateEnd(d),"HH:mm")!="00:00" and formatDate(h,"HH:mm")!="00:00" and formatDate(dateStart(q),"HH:mm")!="00:00" and formatDate(dateEnd(q),"HH:mm")!="00:00" and dateEnd(d)<=h and dateEnd(d)<=dateStart(q),d,old)))))
```

本原型刻意限定 B→C 同一虚构关系和保守非午夜明确时间，仅两次真实安全/危险条件，不能声称空值、纯日期、独立硬截止/依赖各个反例、多后继、递归依赖、真实全天午夜精度或并发场景均通过。原生按钮可能竞争编辑，不能把日期分离当跨服务事务或原子CAS。其价值是验证最少额外操作（一次确认）的本地模型，配合风险可视化与可信受控发布之后再接Google；真实远程联动仍未实现。


## 后续：独立硬截止、依赖及日期精度反例（2026-12-27 12:30轮）

实际独立 Dot Agent 先阅读正式 main `6f74e841` 规则，再在原已批准同一个17条／21属性免费隔离样板内临时建立日期“试验承诺”、Formula“试验风险”及原生Button。通过原授权夹具连接器准备测试日期/恢复，**按钮每次都经实际原生UI点击**，独立回读全部17条；不把测试输入准备称为UI拖动。未修改真实任务、Google、权限或创建第二个任务库。

| 案例（北京时间） | 独立条件 | 实际风险 / 结果 |
| --- | --- | --- |
| 正控制：B 1/5 13–15 | 1/6 12:00硬截止，C 1/6 13–15 | PASS，按钮显示 Edited 1 page；同一B临时承诺 1/5 13–15，is_datetime=1 |
| 单独越硬截止：B 1/6 10:30–12:30 | 截止12:00，后继C13:00开始；不冲突 | HOLD｜越硬截止；点击前后17条 diff=[] |
| 单独依赖冲突：B 1/5 13:30–15:30，C暂改1/5 15–17 | B截止1/6 12:00；未逾期，B和C重叠 | HOLD｜依赖冲突；点击前后17条 diff=[] |
| 日期级别：B计划为date-only 1/5到同日，C已恢复 | B is_datetime=0，C为精确计划（is_datetime=1） | HOLD｜时段精度未知；点击前后17条 diff=[] |

所有HOLD保留正控制的原精确承诺（1/5 05:00–07:00Z），但按钮仍然显示“Button automation ran successfully”。风险属性确实可见，长任务详情需要滚动，未证实一眼可辨或移动体验。**保守边界反例**：精确时间在PST显示午夜时也可能被误判HOLD，Formula不能直接读取原始is_datetime精度；不能将午夜判断当准确通用解析，未来显式可信精度/证据由适配器提供，本地必须可复审，未知不得穿透。尚未验证空字段实机、多后继、前置/递归依赖、跨设备并发、外部发布或通知。

实际设置的风险Formula（刻意限定唯一虚构B→C，不可复制为生产通用规则）：
```text
lets(d,prop("计划"),h,prop("硬截止"),r,prop("后续任务"),z,prop("前置任务"),if(prop("夹具ID")!="B","HOLD｜非试验对象",if(or(empty(d),empty(h),r.length()!=1,not(empty(z))),"HOLD｜缺失日期或依赖",lets(c,r.first(),q,c.prop("计划"),ci,c.prop("夹具ID"),if(or(empty(q),ci!="C"),"HOLD｜后继未知",if(or(dateStart(d)>=dateEnd(d),dateStart(h)!=dateEnd(h),dateStart(q)>=dateEnd(q),formatDate(dateStart(d),"HH:mm")=="00:00",formatDate(dateEnd(d),"HH:mm")=="00:00",formatDate(h,"HH:mm")=="00:00",formatDate(dateStart(q),"HH:mm")=="00:00",formatDate(dateEnd(q),"HH:mm")=="00:00"),"HOLD｜时段精度未知",if(dateEnd(d)>h,"HOLD｜越硬截止",if(dateEnd(d)>dateStart(q),"HOLD｜依赖冲突","PASS"))))))))
```
按钮公式（This page及属性通过编辑器原生类型化令牌，Valid Type date）：
```text
if(This page.试验风险 == "PASS", This page.计划, This page.试验承诺)
```
这一设计让显示风险和按钮使用同一判定值，避免双份公式漂移；显示与写入仍非CAS。三个独立反例的安全承诺拒绝为实机观察，不是完整通用产品安全通过。

最终恢复原 B/C 计划各为1/5、1/6 05:00–07:00Z、is_datetime=1；UI删除试验按钮（全部视图），隔离连接器删除临时风险与承诺属性。最终全部17条业务字段、原21属性及定义精确 diff=[]，无外部副作用。


## 后续：原生三态反馈就地显示（2026-12-27 13:00轮）

依据 Gemini v16 静态反审，在原授权17条/21属性的隔离库实际验证更低操作成本的原生方案。只设临时日期、统一Formula、原生Button；三态使用同一个判定公式，按钮仅在“待确认变更”时复制本地计划，未连接外部日历。标题/卡片首行固定显示，不依赖易误导的原生成功toast。

- B承诺空、精确计划明确且安全：甘特条标题后第一属性“待确认变更”，实际点击其下一属性按钮，随后直接变成“本地承诺与计划一致”。独立读回全部17条仅B临时承诺准确复制1/5 13–15+08。措辞仅说明本地值一致，不证明历史点击、真正发布或提醒已经送达。
- 只将B安全拟议计划+15分钟，保持承诺，直接返回“待确认变更”。
- B与旧承诺恢复等值、单独提前C至1/5 14–15:30（依赖冲突）：B条即时显示红色“⛔ HOLD｜依赖冲突”，没有被等值状态遮蔽。切到任务四象限，B卡标题下首行同样为HOLD、下一行按钮，不需打开详情。
- 按钮仍在所有行显示，未能动态禁用；HOLD本轮没有再点击（12:30三类单独拒绝已有实证）。试验屏幕1363×936，卡可能滚动或裁切，未证明所有卡都同时可见、手机触控或真实人类体验。真实清空两个日期字段对照未通过安全审批、没有写入，不绕过；Formula提前empty分支对两字段均空只属逻辑推断，未实测。
- 保守午夜误HOLD、固定B→C关系仍是原型限制。真实源未证明CAS、跨端发布未实现。

真实统一Formula（仅此虚构B，其余行不显示状态）：
```text
lets(d,prop("计划"),h,prop("硬截止"),r,prop("后续任务"),z,prop("前置任务"),old,prop("试验承诺"),if(prop("夹具ID")!="B","",if(or(empty(d),empty(h),r.length()!=1,not(empty(z))),"⛔ HOLD｜缺失日期或依赖",lets(c,r.first(),q,c.prop("计划"),ci,c.prop("夹具ID"),if(or(empty(q),ci!="C"),"⛔ HOLD｜后继未知",if(or(dateStart(d)>=dateEnd(d),dateStart(h)!=dateEnd(h),dateStart(q)>=dateEnd(q),formatDate(dateStart(d),"HH:mm")=="00:00",formatDate(dateEnd(d),"HH:mm")=="00:00",formatDate(h,"HH:mm")=="00:00",formatDate(dateStart(q),"HH:mm")=="00:00",formatDate(dateEnd(q),"HH:mm")=="00:00"),"⛔ HOLD｜时段精度未知",if(dateEnd(d)>h,"⛔ HOLD｜越硬截止",if(dateEnd(d)>dateStart(q),"⛔ HOLD｜依赖冲突",if(empty(old),"待确认变更",if(or(dateStart(old)!=dateStart(d),dateEnd(old)!=dateEnd(d)),"待确认变更","本地承诺与计划一致"))))))))))
```
按钮（类型化属性令牌，date）：
```text
if(This page.试验反馈 == "待确认变更", This page.计划, This page.试验承诺)
```

完整恢复：恢复B/C原计划、删除三项临时属性并复原显示顺序。甘特原/最终 SHOW：事项、夹具ID、层级、父项、前置任务、状态、硬截止；测试时仅在事项后插入[试验反馈、试验确认拟议计划]。任务板原/最终 SHOW：夹具ID、层级、父项、客观紧迫性、硬截止、覆盖提示、人工锁定、事项；测试仅在首位插入两项临时属性。最终17条业务字段、21项属性及定义、五个原生视图（Default view / 四象限任务 / 四象限项目 / 状态看板 / 甘特）完整结构各 diff=[]。未访问真实库、Google、真实数据或扩大权限。

**结论**：零付费原生固定入口已证可就地展示“待确认／本地一致／HOLD”；用户仅一次额外确认，不用生成HTML。真正生产发布回执、手机体验仍是独立验收，不把本地可视化当同步通过。


## 后续：零后继／多后继的原生列表遍历（2026-12-27 13:30轮）

独立 Dot Agent 真实读取正式规则及 Gemini v17，隔离原17记录库，仅创建临时单向自关系“试验后继”和Formula“试验多后继”，连接器只准备临时关系，真实甘特界面读Formula2.0；不修改任何原计划、截止、已有关系或按钮，不访问真实数据。

| 用例 | 实际原生Formula结果 |
|---|---|
| F原来无后继，临时关系空 | PASS｜0后继｜ |
| B临时关联[C,F]。B Jan5 05–07Z；C Jan6 05–07Z（安全），F Jan5 01–02:30Z（冲突） | HOLD｜依赖冲突｜安全,冲突 |
| F临时关联[B,C]。F Jan5 01–02:30Z，B Jan5 05–07Z，C Jan6 05–07Z | PASS｜2后继｜安全,安全 |

真实Formula 2.0，无固定 B/C 夹具ID逻辑，使用 `r.map(...)`：
```text
lets(d,prop("计划"),h,prop("硬截止"),r,prop("试验后继"),z,prop("前置任务"),if(or(empty(d),empty(h)),"HOLD｜缺日期",if(or(dateStart(d)>=dateEnd(d),dateStart(h)!=dateEnd(h),formatDate(dateStart(d),"HH:mm")=="00:00",formatDate(dateEnd(d),"HH:mm")=="00:00",formatDate(h,"HH:mm")=="00:00"),"HOLD｜精度未知",if(dateEnd(d)>h,"HOLD｜越硬截止",if(not(empty(z)),"HOLD｜前置待另验",lets(e,r.map(lets(q,current.prop("计划"),if(empty(q),"未知",if(or(dateStart(q)>=dateEnd(q),formatDate(dateStart(q),"HH:mm")=="00:00",formatDate(dateEnd(q),"HH:mm")=="00:00"),"未知",if(dateEnd(d)>dateStart(q),"冲突","安全"))))),if(e.includes("未知"),"HOLD｜后继未知",if(e.includes("冲突"),"HOLD｜依赖冲突｜"+e.join(","),"PASS｜"+format(r.length())+"后继｜"+e.join(",")))))))))
```
**范围不升级：** 只证明局部0/2列表遍历及任一已知冲突可见。未知分支为保守逻辑（本轮未专门触发），前置关系仍一律HOLD待另验；临时关系并非生产权威关系完整性、不证明双向原子、图无循环或发布按钮。原21项schema（及定义）与17记录以及5原生视图完整结构diff=[]；甘特原／最终SHOW同为事项、夹具ID、层级、父项、前置任务、状态、硬截止；已移除本轮两临时属性。未新建真实对象。

后续实际小屏交互验收（尚未做，不能以桌面缩放代替）：iPhone原生界面同ID卡片第一屏能辨待确认/一致/HOLD和具体原因；无需点击详情即可找到对应确认方式（不要求精细拖拽，普通触控可操作即可）；滚动、裁截、误触、按钮常驻、按后状态变化、关闭/重入及提醒送达分别记人类和实机证据。不能为求通过隐去HOLD原因或装新插件/新增权限。

### Notion完整读取的实际API边界（同轮一手资料与合成契约）

- [查询大型数据源](https://developers.notion.com/guides/data-apis/query-large-data-sources) 中明确 `request_status.type = "incomplete"` 可能与 `has_more=false` 同时存在。须读取每页状态和游标，不能将字符串比较或最后一页当完整证据。若大库分页需要稳定创建时间分窗，属于后续实现；未知或截断先拒绝，本轮不实现大库导出。
- [页面属性值](https://developers.notion.com/reference/page-property-values#relation) 与 [读取属性条目](https://developers.notion.com/reference/retrieve-a-page-property) 说明关系超过25项需要额外分页，缺相关数据源访问时可能返回空；必须用同一授权闭合图的稳定属性ID，检查双向关系完整性、每页终止游标及经过证明的权限范围。HTML原型的图签名或MCP字段汇总不能代替这些真实证据。
- 每个逻辑读取批次保存同一查询行的源版本、ID/代际、状态、优先级、日期与后续属性查询结果，不拼接旧帧与新帧；若查询分多页或需要关系属性读取，API未证明跨页原子快照。可比较两个完整观测并拒绝变化，但同值、同分钟时间戳、甚至相同签名均不能排除ABA、跨读取时刻或读写间竞态。官方[更新页](https://developers.notion.com/reference/patch-page)没有在当前研究中找到可依赖的源端条件写合同；不将“单次读回”称原子，也不直接自动跨端发布。
- [合成契约 09ff499c](https://github.com/carllx/Agent-GTD-Governance/commit/09ff499c901c3d221b34b14ebbb79b2015bb1d1e) 追加9项实际V8回归，检查官方对象形态的截断、分页闭合、权限、关系双向覆盖、同批标量绑定、同分钟字段变化与相等仍非原子。输入是规范化合成回执，范围/权限证明由独立可信适配器提供；尚未在真实Notion端验证该适配器。既不能从`OBSERVED_EQUAL_NOT_ATOMIC`推导CAS，也不授权自动发布。


## 后续：动态待分析窗口原生实机（2026-12-27 14:00轮）

独立Dot Agent在同一已获批虚构17条／21属性样板实际只新建一个临时 Formula “试验分析窗口”，原任务双分组看板临时增加筛选：层级≠项目 AND 状态≠已完成 AND 试验分析窗口非空。界面真实接受Formula类型过滤；不另建任务库或视图副本、无真实数据。用户所说缺分类标签，以独立重要性、有效紧迫性字段为准，不能用主题标签推断。

```text
lets(i,prop("重要性"),u,prop("有效紧迫性"),risk,prop("客观紧迫性"),s,prop("状态"),if(s=="已完成","",if(or(risk=="紧急",risk=="已逾期"),"高风险",if(and(s=="进行中",or(empty(i),i=="未评估",empty(u),u=="未评估")),"待分析",""))))
```

- 原生看板基线10张卡：F/B/C高风险；P1V/D2/P1S/E/D/P5V/B1待分析；已完成A及E上一期不显示。客观紧迫公式使用原固定虚构时点与48小时阈值，**不作为正式阈值或真实风险算法**。
- P1V从“未评估／不紧急”临时改成“重要／不紧急”，真实看板9卡、P1V消失，独立全部17条回读同ID且分类字段保留。再只将P1V紧迫性设“未评估”而重要性保留，原同ID待分析卡重新出现，真实10卡。不是重新创建或清除两个字段。
- F原未评估／紧急／进行中，临时改为“不重要／不紧急／待处理”，真实卡仍显示高风险、原客观紧急提示、人工覆盖提示，独立硬截止不变。“待处理”为实际既有选项，不代表真正Waiting已验证。
- 上述分类值通过已授权隔离连接器设置，刷新浏览器实际显示，不宣称本轮UI拖放或即时传播时延；双分组一次拖动有既有独立实证。只两条测试记录产生临时业务差异。已完成A/E旧期没有被重新激活。
- 最终完全复原P1V/F原字段、原任务看板过滤器，移除唯一临时属性；17条、21属性定义、全部5个原生视图配置精确 diff=[]。无费用、权限变化、新任务、真实日历或真实数据变动。

**边界：** 明确“未评估”分类的退出/重新进入及人工覆盖时高风险仍可见实机通过；真空值仅公式分支、未实测；真正等待状态、主题标签、时间驱动风险变化、远期/暂停、显式稍后复审、海量任务、iPhone触控、权限/生产同步均未验。建议保持单一源派生Formula＋视图过滤，避免用户每次人工移动进/出多个任务库。完整业务规则应复用原合成窗口/复审批注的证据，而不是把此固定风险阈值硬编码为生产规则。参考 [既有用户旅程第5节](GTD-03-integrated-user-journey-12.md)。


## 后续：直接前置依赖的独立原生验证（2026-12-27 14:30轮）

独立 Dot Agent 读取正式规则与 #8 最新交接；仅在原获批17条隔离样板创建临时单向自关系“试验前置”与1个Formula“试验多前置”，临时甘特SHOW。现有计划、截止、原业务关系未更改。真实甘特UI显示以下独立条件：

| 情境 | 实际本地公式 |
|---|---|
| F零前置 | PASS｜0前置｜ |
| C临时前置[F,B]，二者 Jan5 02:30Z / 07:00Z结束，C Jan6 05:00Z开始 | PASS｜2前置｜安全,安全 |
| B临时前置[F,C]，F安全，第二项C结束晚于B Jan5 05:00Z开始 | HOLD｜前置冲突｜安全,冲突 |
| B临时前置[F,A]；A已完成且只有日级计划Jan4、无明确实际完成时刻 | HOLD｜前置未知 |

最后一项为已完成状态与时间粒度组合反例，不声称已分别验证“只有已完成状态”和“只有日级时段”。不因标记完成就虚构实际结束、直接略过依赖。正式模型若有可靠完成事实和结束时间，仍须单独核实业务规则。

```text
lets(d,prop("计划"),h,prop("硬截止"),r,prop("试验前置"),if(or(empty(d),empty(h)),"HOLD｜缺日期",if(or(dateStart(d)>=dateEnd(d),dateStart(h)!=dateEnd(h),formatDate(dateStart(d),"HH:mm")=="00:00",formatDate(dateEnd(d),"HH:mm")=="00:00",formatDate(h,"HH:mm")=="00:00"),"HOLD｜精度未知",if(dateEnd(d)>h,"HOLD｜越硬截止",lets(e,r.map(lets(q,current.prop("计划"),s,current.prop("状态"),if(or(empty(q),s!="进行中"),"未知",if(or(dateStart(q)>=dateEnd(q),formatDate(dateStart(q),"HH:mm")=="00:00",formatDate(dateEnd(q),"HH:mm")=="00:00"),"未知",if(dateEnd(q)>dateStart(d),"冲突","安全"))))),if(e.includes("未知"),"HOLD｜前置未知",if(e.includes("冲突"),"HOLD｜前置冲突｜"+e.join(","),"PASS｜"+format(r.length())+"前置｜"+e.join(","))))))))
```
测试结束，两个临时属性清除、SHOW恢复；最终17条记录／21项属性定义／5原生视图完整配置 diff=[]。现在已分别实证原生0/2前置、0/2后继遍历及局部FS零滞后冲突；不代表已经把两方向整合进生产安全按钮，也不证明权威关系完整、全图循环、并发原子、日历联动和移动端。**有独立入出边实机证据后，不重复增加局部枚举以充数。** 下一最小行动将既有验证收敛为统一工作台候选、检查真实操作负担和端到端安全缺口。
