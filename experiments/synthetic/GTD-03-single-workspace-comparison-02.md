# GTD-03｜单工作台候选：二维四象限硬门槛反方实查

2026-12-26 23:20后（北京时间）。用户亲自查看 Notion 样板，确认其双分组看板不符合真实 X/Y 四区拖拽。本次为实际用户观察（E1），并非全部交互 E2；Notion 免费原生路径该项不达标。不再用多平台拼接规避目标。固定 [夹具与前轮证据](https://github.com/carllx/Agent-GTD-Governance/pull/10) 不变。

Dot 实际分别调用两位独立 Subagent，任务互补：原生 TickTick 审查与其他单平台反方。两位均只读官方资料/采用信号，未登录、注册、写库或安装；主协调者复核关键官方帮助页面并将实查结果记录为 E1。Gemini 已收到 [用户纠偏与 v5 交接](https://github.com/carllx/Agent-GTD-Governance/issues/8#issuecomment-8096440517)，待独立反方对照。无实际账户或同步试验。

## 候选比较（相互替代，不叠加）
| 单一主工作台 | 真实二维四象限 | 甘特/层级 | 多视图/Agent | 选择判断 |
| --- | --- | --- | --- | --- |
| TickTick | 官方确认四区直接拖动，时间+优先级模式自动改任务日期、优先级；独立人工覆盖/硬截止保护未知 | 任务时间线可移、拉伸；完整项目对象与依赖箭头/阻断未证 | 看板、列表、时间线；官方远程 MCP 有 Gemini / ChatGPT 指南；实际 Dot/Gemini 当前访问权限未验 | 优先做三个淘汰测试，绝不预先迁移 |
| ClickUp | 白板模板有真实二维布局，可嵌真实任务，但跨区是否写回两个属性未知；四列 Board 不算 | 原生层级甘特与依赖、拖条、进度已文档核实 | 同任务列表/看板，官方远程 OAuth MCP；两宿主实际连接未知 | 首测白板拖动是否双属性回写，失败即淘汰该路径 |
| Notion 免费原生 | 用户已见为双分组看板，非二维四区 | 普通父子/依赖 Relation 已实读，原生层级、拖动预览尚未验 | 同库多视图及连接器有数据层证据 | 真实二维硬项未达标。自定义视图增加成本，不作为默认路线 |
| Super Productivity | 列式面板，没有真二维确认 | 有近期新增依赖甘特插件；完整层级未证 | 活跃开源；桌面本地 MCP，双云端无法直接访问的风险 | 不入首选，不为此自建桥接 |

### TickTick 核查
- [四象限规则](https://help.ticktick.com/articles/7055782040439881728) 默认按 priority 四档；时间+优先级模式会随日期变化并跨区拖动改日期和优先级。如果任务日期同时是硬截止，这正是严重反例。标签+优先级的替代只能作为待试假设；不得等同独立动态紧迫性。
- [矩阵多视图](https://help.ticktick.com/articles/7519291357756653568)、[时间线](https://help.ticktick.com/articles/7055780375439605760)、[项目管理时间线](https://help.ticktick.com/articles/7055782331050622976)、[层级FAQ](https://help.ticktick.com/articles/7055792921664028672)、[看板](https://help.ticktick.com/articles/7055782353376903168)。Folder/List/Section/Task/Subtask 并非承诺项目实体自身有四象限与甘特条；不得以父任务模型偷换需求。
- [官方 MCP](https://help.ticktick.com/articles/7438129581631995904)：Gemini Cloud MCP 与 ChatGPT/Codex 官方途径存在，端点 https://mcp.ticktick.com；工具能读写任务和列表，list_projects 对应列表。高级功能并非全部支持，未证独立 deadline、关系/依赖与矩阵规则工具。两宿主实际安装与认证未知，Dot 本轮工具目录没有 TickTick connector。
- [价格](https://ticktick.com/upgrade?language=en_us) 免费基础矩阵/看板及列表/任务上限；高级计划报价 US$49.99/年（按官方页面记录，实际地区/套餐另验），时间线与 MCP 具体档位待UI，禁止付费。[Google Play](https://play.google.com/store/apps/details?gl=US&hl=en&id=com.ticktick.task) 大量真实评价是采用信号，不是复杂 GTD 工作流证成。

### ClickUp 反方
- [二维白板模板](https://clickup.com/templates/eisenhower-matrix-kkmvq-14251) 与 [真实任务进白板](https://help.clickup.com/hc/en-us/articles/17217215332887-Add-tasks-and-Docs-to-a-Whiteboard)；官方的[四列替代](https://clickup.com/learn/topic/productivity/time-management/eisenhower-matrix/)不可算二维。须证明移动真实任务跨区确实更新两个字段，不是只移动画布坐标。
- [甘特](https://help.clickup.com/hc/en-us/articles/6310249474967-Create-and-share-a-Gantt-view)、[同任务列表/看板](https://help.clickup.com/hc/en-us/articles/6310314670359-List-view-vs-Board-view)、[官方MCP](https://developer.clickup.com/docs/connect-an-ai-assistant-to-clickups-mcp-server) 与 [ChatGPT](https://developer.clickup.com/docs/connect-an-ai-assistant-to-clickups-mcp-server-1)。
- [功能限额](https://help.clickup.com/hc/en-us/articles/32274881672599-Views-feature-availability-and-limits) 免费 Gantt 60 uses；[白板限额](https://help.clickup.com/hc/en-us/articles/29295148751639-Whiteboards-feature-availability-and-limits) 免费三张且不能创建 private Whiteboard（不等于对互联网公开）；[自定义字段](https://help.clickup.com/hc/en-us/articles/10993484102167-Custom-Fields-uses) 免费60次设值，不宜长期依赖。具名采用案例 [G-Loot](https://clickup.com/customers/g-loot)、[大学IT](https://clickup.com/customers/university-of-colorado) 是厂商公布，不是本项目实测。
- Super Productivity [面板](https://github.com/super-productivity/super-productivity/blob/master/docs/wiki/4.05-Board-View.md)、[更新](https://github.com/super-productivity/super-productivity/releases)、[本地MCP](https://github.com/super-productivity/super-productivity/blob/master/docs/wiki/3.01-API.md)。开源活跃不构成双宿主可用证明。

## 最小淘汰顺序（候选；未执行）
1. W1 单平台必须展示真实 XY 四区，项目 P1、子项目 P1S、任务 B、子任务 B1 可区分，目标卡跨区后同 ID 字段变化。若只能拖任务或坐标不写回，核心缺口，不以复制父任务替代。
2. W2 P5 硬截止2小时；跨区降急不改真正截止，客观紧迫仍可见，明确人工覆盖，Agent 下一次不擅自覆盖。TickTick 官方默认时间+优先级已有风险，不直接用于真实数据。
3. W3 B→C 跨项目依赖，P1 甘特移动前可预览影响；完成 A 和硬截止不变，冲突可见，自行拖移和拉伸可用。缺原生依赖则如实标不满足；不以时间线名称当完整甘特。
4. W4 同 ID 视图回读；W5 循环历史；W6 双宿主实际读写须分别获批；W7 工具数、费用、迁移/维护。三项淘汰点过后再投入完整 17 条测试。ClickUp 免费额度仅足够小样，若首项失败则无需继续。
5. 仅有官方文档不能证明实际操作或判断购买意愿。不注册/授权/迁移/付费，等待必要授权再创建独立虚构样板。真实任务仍在现有系统。

## 分工
Dot 完成文档实查、两个独立角色反方和本文件；Gemini 对上述硬伤做独立挑战并找已有解决方法，不叠加平台。先依据其结果决定是否有资格进行最低成本实际样板对照。若全不达标，明确用户核心取舍，不无限讨论、不强推自研。