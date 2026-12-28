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

## 02：10:23 加急同标复验（2026-12-27）

实际独立 Dot Agent 仅在原已获批虚构库、原两插件中测试 F。当前 P5 重要性与上轮恢复后的值不一致（来源不明，不归因于同步/某人）；保持 P5 当前值，不用历史基线覆盖。F 本轮基线确认 important/urgent 均 true，一次键盘拾取、移动至对角 Delete、一次投放（实际界面 Moved/Dropped）。同 ID 原 Markdown 回读：两字段同时 true→false，status todo、原生日级 start/due 1/5、精确计划09:00–10:30 +08:00、独立硬截止11:00 +08:00 保持；按本轮基线恢复 F 两轴 true/true 并回读。**真二维任务跨轴一次投放 PASS（键盘）；不是一次鼠标手势或iPhone触控的证明。** P5未改、无额外插件或账号操作。

反方研究： [官方跨设备同步](https://obsidian.md/help/sync-notes) 明示 Windows iCloud 文件重复/损坏风险及 iOS 平台同步限制；[官方Sync](https://obsidian.md/help/sync/plans) 为订阅，排除；[Remotely Save](https://github.com/remotely-save/remotely-save#smart-conflict-pro-feature) 免费冲突策略有限，后台不能保证自动同步；[LiveSync](https://github.com/vrtmrz/obsidian-livesync#backend-comparison-and-decision-guide) 需自建或配置后端/P2P，不能把文件合并当跨设备与Calendar字段级CAS；上述是公开文档的维护风险，非本机实际测试。替代插件成熟度及日级/截止保护仍未证明。即使作为Obsidian支持方，独立专家也建议 Notion 优先开发候选（不迁移），除非其四列/双分组用户体验与共同日历安全验收失败。


## 03：2026-12-28 09:30 目标驱动复核：免费Obsidian退路的实际源码反例

原Notion五列/双分组体验未获用户认可，真二维仍缺；不能只因原样板有等待用户反馈就停止退路核验。仅公开原始仓库及插件官方目录只读，不安装新插件、不接触实际工作区。

| 路径 | 新证据 | 判定 |
| --- | --- | --- |
| 已实测的 [Eisenhower Matrix for Bases](https://community.obsidian.md/plugins/eisenhower-bases-view) | 目录当前自报支持标准 `processFrontMatter` 写回、缺分类进入单待分析区；明确 `isDesktopOnly:true`，触摸列为未来功能；无须再做桌面旧试验。 | 桌面真2×2已局部实证，iPhone仍被明确限制。 |
| [4D Eisenhower Matrix](https://github.com/krcaljaroslav/4D-eisenhower-matrix) | 作者说明有OPEN分类（未打标签）以及长按移动菜单；实验触摸拖动默认关闭；Android已声明支持而iOS未经作者测试。当前公开6星/4fork/101提交，不能当成熟采用证据。它读写Markdown行级Tasks语法，不是原项目/任务note frontmatter的同一对象契约。 | 手机操作思路可借鉴，但不能替代已有项目级矩阵，也不能拿它的标签与另一插件复制造第二任务源。无需安装。 |
| [Timeline for Bases](https://github.com/TfTHacker/timeline-for-bases) | 89星/2fork/167提交，v0.1.11；[manifest](https://github.com/TfTHacker/timeline-for-bases/blob/main/manifest.json) 实际 blob 7d911f76fc754e2ab291f2a0434532a39cae4662，非desktop-only；文档称同一个note支持配置开始/结束属性、平移及双端调整，[Changelog 0.1.4](https://github.com/TfTHacker/timeline-for-bases/blob/main/CHANGELOG.md)明示移动端支持。 | 同note模型有吸引力，项目层级/真正依赖约束/触摸拖动仍未证。新读实际源代码发现精度阻塞（下文），不建议测试其精确日期写回。 |

**关键代码反例（E1 静态可核查，而非安装或实际写入）：** [timeline-date.ts](https://github.com/TfTHacker/timeline-for-bases/blob/main/src/timeline-date.ts) blob `efb0d343ea33a235cf1a1eacfccd1737b8c5e279`：ISO日期字符串解析只保留年月日，标准化为本地午夜；输出只保留日历日期。[timeline-drag.ts](https://github.com/TfTHacker/timeline-for-bases/blob/main/src/timeline-drag.ts) blob `8d8441a819d1cf31f74ac4c388b0ae4527e784ad`：平移及缩放皆基于整日差。[timeline-view.ts](https://github.com/TfTHacker/timeline-for-bases/blob/main/src/timeline-view.ts) blob `10886d898f98bdd15076650b7a23dbc61f699999`：释放计划条将格式化后的日期值直接写回两属性，撤销前值也来自日级格式；属性单元格将 date 与 datetime 均转成 date 输入。故若绑定精确计划09:00–10:30+08，拖到次日后该实现写入日级字符串，无法保留原分钟和偏移，撤销也不能凭日级值恢复精确旧值。不是插件实机失败，但源码反例足以排除其原样精确排期用途（即便其移动端入口可打开）。可用于纯日级计划，**绝不把其日期字段当精确预约，不能额外维护两份计划来掩盖**；本项目尚无更合适的免费同源、兼容iPhone又保精度和依赖的组合。

对Notion/Obsidian的真实取舍更新：原Obsidian退路新候选能补充起止拖动而非项目级依赖、精度、真实同步；Notion原生精确拖动已有局部证明，但2×2/交互逻辑和排程强锁仍不合格。此为针对两个具体缺口的原始源码否决，不是重新选择平台、购买、新建库或再请用户试半成品。下一合法行动：在现有候选的独立逻辑中建立“同一可写分类、待分析与客观风险正交、拖动或触控只写对应字段”的固定交互验收，不增加同步副本；同时反审可维护的最薄交互方式。任何真实新插件安装须按已批准范围另行确认，不因文档宣称就安装。
