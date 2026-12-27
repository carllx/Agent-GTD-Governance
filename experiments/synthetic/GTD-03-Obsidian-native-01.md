# GTD-03：Obsidian 原生插件隔离实机验收 01

2026-12-27，证据为 E1（真实界面观察及虚构 Markdown 回读），不是生产集成 E2。仅在经批准的独立空测试库，Obsidian 运行版 1.14.4；官方社区目录实际安装启用 dotpm 2.6.0、Eisenhower Matrix for Bases 0.2.2。无正式笔记、费用、OAuth、额外插件或本地 API 启用。

## 最小两记录验证

通过 dotpm 原生界面创建真实项目 P5（`pm-project: true`）和任务 F（`pm-task: true`，原生 projectId 指向 P5），为同两记录增加布尔分类与独立计划/硬截止。不是父任务或项目镜像。合成 F 计划 2027-01-05 09:00–10:30 +08:00，硬截止 11:00 +08:00；dotpm 原生 start/due 同日。设置实际确认 autoSchedule=false、localApiEnabled=false，矩阵 completionProperty 为空，避免默认 done 第二状态。

| 验收项 | 实际观察、回读 | 结论 |
|---|---|---|
| 真二维（True two-dimensional matrix） | 同一 Base 真实 P5/F 两卡，2×2；点击 P5 进入原生项目 Overview | 布局 PASS；P5 实际移动/回写 UNKNOWN |
| F 真实二维回写 | 键盘 Space 拾取→Right→Space 投放，界面确认 Moved to Schedule；同 ID F urgent true→false，important、精确计划和硬截止不变 | PASS（键盘交互），鼠标拖动 UNKNOWN |
| 独立项目甘特条 | P5 原生项目设置无自身 start/end；单项目 Timeline 与 All projects 均仅有任务 F 条，P5 项目无条 | FAIL；项目移动及双端调整无法实施 |
| 任务甘特关联日期修改 | 通过 F 甘特条原生编辑对话框将 due 1/5→1/6，图条即时变为1/5–1/6；同一 ID 保持，hard_deadline 1/5 11:00 +08:00、plan_end 1/5 10:30 均未改变，没有阻止或警告 | 硬截止（Hard deadline）与计划一致性 FAIL；原生 due 为日级，额外精确计划字段漂移；非鼠标拖拽证据 |
| 状态看板（Kanban） | F 卡片原生对话框 todo→in-progress，To Do 0/In Progress 1；原 Markdown 同 ID、状态对应更新 | PASS（状态编辑），看板拖动 UNKNOWN |
| 复原 | 原 Markdown 回读：P5/F axes true/true；F todo、start/due 1/5、精确计划 09:00–10:30/硬截止11:00 +08:00，原 ID 不变，审计更新时间保留 | 业务字段复原 PASS |

受宿主鼠标坐标控制失败（windowNotFoundAtPosition）限制，不能把未发生的鼠标拖放算作插件失败。任务双端 Resize、看板拖拽、跨项目依赖、并发、真实日历或系统提醒均 UNKNOWN；矩阵目录标明桌面专用。两插件及虚构库保留。

## 判定和下一步

现成免费 dotpm + 矩阵组合未满足最低项目级安全甘特门槛；不能把二维成功当整套成功。与 [Notion 实际 resize 证据](GTD-03-Notion-timeline-and-projection-07.md) 比较：Notion 原生项目/任务双端调整已通过、真实二维及硬截止保护失败；Obsidian 真二维任务已实际回写、项目甘特条及硬截止保护失败。两方尚无可靠同步/终端提醒验证。优先独立反审现成同源视图补齐，先查 [Bases Timeline](https://community.obsidian.md/plugins/bases-timeline)、[Power Bases](https://community.obsidian.md/plugins/powerbases)、[Task Gantt Board](https://community.obsidian.md/plugins/task-gantt)（官方目录的 E1 线索，未安装、未实测，日级轴及冲突处理缺口），现有授权不包含额外插件或新账户权限。只在证据说明必要时评估最小扩展，禁止双库、每日 HTML 或项目镜像。继续 Notion / Obsidian 互斥比较，不因单个组合失败停止项目。
