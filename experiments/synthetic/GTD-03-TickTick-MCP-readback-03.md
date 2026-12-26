# GTD-03｜TickTick MCP 最小真实试验与提醒联动对照

2026-12-26 23:56–23:57（北京时间）；固定五项目夹具不变。用户已安装 TickTick MCP 并要求继续尝试及与 Gemini 对抗比较。只建一个明确标识的隔离虚构清单和 5 条任务，未迁移、未设置实际提醒、未连接日历、未付费。用户账户实际套餐未知。此文件仅公开虚构标识及字段结果，不含私有工作区 ID、账号或真实数据。

## E2 实测（Dot 当前宿主）
- list_projects 分页读回 0 个清单；create_project 创建隔离清单；batch_add_tasks 创建 B、C、F、P1V 四条，再创建 B1 指向 B。5/5 成功，get_project_with_undone_tasks 读回 5 个唯一 ID，B.childIds 与 B1.parentId 一致。P1V、B1 无日期；四档 priority 0/1/3/5 可写读。priority 映射仅为测试变量，不等于夹具未评估的真实重要性。
- 由 list 切换 kanban、timeline，两次 update_project 成功返回对应模式，最后同一清单和同 5 个 ID 回读；仅数据模式 E2，不证明实际 UI 可拖动或套餐允许。
- **反例 A：起止时间合并。** batch_add_tasks 明确传入 ISO8601 +08:00、Asia/Shanghai、isAllDay=false。B 请求 01-05 13:00→15:00，读回 15:00→15:00；C 01-06 13:00→15:00，读回 15:00→15:00；F 01-05 09:00→10:30，读回 10:30→10:30。update_task 同时传 B 的 startDate=13:00、dueDate=15:00，仍读回 15:00→15:00。仅 patch startDate=13:00，读回 13:00→13:00（end 也移动）。当前 MCP 路径不能保证写入独立时间段；根因未定位，不外推产品原生 UI 必然失败。
- **反例 B：旧版本写入未拒绝。** B 原 etag=V1。仅改 startDate 导致新 etag=V2；刻意带旧 V1 patch priority=3，update_task 返回成功，回读 priority=3、etag=V3。故当前单任务工具路径未证 CAS，反例已复现一次，不能让两 Agent 并发写入。测试后以最新版本把 B 恢复 priority=5、观察基线 15:00，读回确认；其余任务 ID 与初次日期/优先级未变。
- 未为 hard_deadline 与 B→C 伪造原生字段，只在虚构说明中列明对照，不能判定依赖或防误改通过。工具规格未暴露独立 deadline、dependency、项目 priority、矩阵规则/人工覆盖字段。

| 验收 | 当前证据与结论 |
|---|---|
| W1 | PARTIAL：真实四区官方支持，实际 UI 未拖；项目实体无优先级接口；父子任务数据通过 |
| W2 | UNKNOWN/风险：独立硬截止及人工覆盖无对应 MCP 字段，不能启用真实自动改期 |
| W3 | FAIL（当前 MCP 起止时间保真）；原生 UI、项目条和依赖另验 |
| W4 | PARTIAL：同 ID 的 list/kanban/timeline 模式通过；拖拽 UI 未验 |
| W5 | UNKNOWN：循环历史未测 |
| W6 | PARTIAL：Dot 连通且真实读/写；旧版本防冲突 FAIL；Gemini 自己的实际连接未证 |
| W7 | UNKNOWN：费用、点击成本未实测；无费用发生 |

## E1 联动研究（两位实际独立 Subagent，均不访问私库）
- [TickTick Google Calendar](https://help.ticktick.com/articles/7055781593733922816)：订阅可在 TickTick 管 Google 普通事件；集成可将选定清单中的定时任务与指定 Google 日历作双向普通事件映射。不是 Google Tasks；过去事件、工作地点等有例外，解绑不自动清理。避免全量同步。
- [Google Tasks API](https://developers.google.com/workspace/tasks/reference/rest/v1/tasks)：独立任务 API，不等于 Calendar 事件；未找到 TickTick 或 Notion 的官方原生 Tasks 双向支持。具体计划时刻不能通过 Task API 读写；deadline 与计划不同。
- [Apple Calendar 同步 Google](https://support.google.com/calendar/answer/99358) 支持 macOS/iPhone 普通 Google 事件；[TickTick 提醒](https://help.ticktick.com/articles/7055782395743567872) 支持自身提醒，但 Google/Apple 实际提醒投递和重复必须用真实设备确认，不能用显示事件替代提醒验收。
- [Notion Calendar](https://www.notion.com/product/calendar) 是同屏管理，并非数据库双向同步；[Notion 提醒](https://www.notion.com/help/reminders) 支持日期属性与通知，不支持原生循环提醒。[TickTick↔Notion](https://help.ticktick.com/articles/7263009660070789120) 已有部分字段双向，但初始条数、复杂属性、层级、完整同步有边界，不推荐把两者作为两个主任务库。
- [Apple Reminders 导入](https://help.ticktick.com/articles/7055782422935240704) 可能删除原始提醒以防重复，禁止在真实提醒事项上测试。
- [矩阵规则](https://help.ticktick.com/articles/7519291357756653568)、[时间线](https://help.ticktick.com/articles/7055780375439605760)：矩阵可按不同规则给同任务分类，默认 priority-only 模式优先测试，时间+优先级可能改变日期。轻量甘特不等于依赖。
- [价格](https://ticktick.com/upgrade?language=en_us) 官方美国价仅参考，真实套餐限制未知，不升级。

## 下一步：严格的单源方案
1. Gemini 对本证据独立反驳：当前 MCP 的 startDate/dueDate 合并及 stale etag 是否可用另一官方方法规避；确认其独立实际连接，不读取真实任务，不写入 Dot 样板，回传工具名、输入输出脱敏差值。若需要对同一隔离样板读回，只读且以显著虚构标题定位，不共享私有 ID。
2. Dot 负责 UI 证据，用隔离清单确认 Priority-only 四区拖拽、日期及子任务不变，并确认原生 timeline 是否可设置时间段；若无法登录标阻塞。先排除数据保真和并发两项缺口，不在真实待办上测试。
3. 联动阶段：仅经用户批准建立独立 Google 测试日历并连接虚构清单，验收任务→事件→Mac/iPhone；来回改时段、完成/重开、删除、时区、重复/冲突，明确提醒来自 TickTick 或 Google/Apple，避免双重提醒。设备接收须有实际反馈。Google Tasks 只在有明确不可替代需求且有证据时保留，不用同步器扩张。
4. 加入指导文件的候选防呆规则：日期写入回读校验；旧版本未拒绝则只允许单写方期间的读前检查和读后核验，绝不宣称已实现事务锁；硬截止独立字段不能用说明文本假装通过。无可行安全替代之前不迁移，不合并 PR。
