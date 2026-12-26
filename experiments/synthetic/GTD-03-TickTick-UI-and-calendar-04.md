# GTD-03｜TickTick 真四象限 UI 验收与免费账户限制

2026-12-27 北京时间 00:00–00:04。继 [Dot 实际 MCP 回读](https://github.com/carllx/Agent-GTD-Governance/blob/e3de67bd9e99e2cdc36dd7fd61af381e881f8bdb/experiments/synthetic/GTD-03-TickTick-MCP-readback-03.md) 与 [Gemini v5](https://github.com/carllx/Agent-GTD-Governance/issues/8#issuecomment-8097197386)。用户已本人登录 TickTick；实际 UI 中唯一清单为之前的 5 条合成样本。只开启显示矩阵的可逆功能开关、操作这些虚构任务并恢复；未付费、未连任何新日历、未更改真实待办或权限。私有 ID、账号和截图不进公仓。

## 真实浏览器操作 E2
1. 实际打开清单，UI 显示 B 与 B1 缩进父子关系，5 条任务；尽管 MCP project.viewMode 返回 timeline，网页初始仍呈现 list。
2. Settings → Features → Eisenhower Matrix（初始关闭）开启，侧边出现真实彩色 2×2 四区，默认按四档 priority 分类。可看到 B(Q1)、F(Q2)、C(Q3)、B1 与 P1V(Q4)；B1 子任务可独立显示，不必复制。
3. 鼠标实际拖 B Q1→Q2、B1 Q4→Q3；网页显示两次 drop 成功，随后 MCP 回读：B priority 5→3、B1 0→1。同 5 个任务 ID；B 的 start/end 仍是北京时间 2027-01-05 15:00（先前免费时段合并后观察基线，非原始夹具的13:00→15:00），B1 仍无日期，parentId 仍指向 B，B.childIds 仍包括 B1，reminders 未改变，其他三个任务 priority/日期保持。B1 content 实际由 null 归一为空字符串，这是附带表示变化，不能宣称所有字段逐字节不变。随后实际复拖还原两卡初始位置，MCP 再回读 B=5、B1=0、其他数据与上述基线不变，5/5 ID 不变。矩阵显示开关留开启，便于用户体验；未改其它配置。
4. 清单右上角 View→Timeline，实点弹出 Timeline View + Upgrade Now，未进入时间线。B 日期弹窗→Duration，实点弹出“Upgrade to Premium ... both start time and end time”。因此 **当前免费账户 W3 可用性 FAIL**，并有合理套餐限制解释之前 MCP 起止合并，但因果未严格证实。Premium 实际功能仍 UNKNOWN，不能凭名称断定提供完整项目甘特、硬截止、依赖、预览或同等安全。
5. 时区：工具 get_user_preference 返回 America/Los_Angeles；浏览器 B 显示 Jan4 23:00，MCP 读 Jan5 15:00 +08:00，等价 2027-01-05 07:00 UTC。这是显示时区差，不是任务时刻漂移；不能凭日期不同判同步失败。未改变任何时区。后续固定北京时间和 UTC，真实设备显示与通知需另测。
6. Integrations & Import 实见 Calendar / Connect 两套 Google Calendar 入口，Connect 弹窗同时显示 Subscribe from Google Calendar（Google events→TickTick）和 Integration with Google（TickTick tasks→Google）。并有 Notion、iCloud Calendar 等选项；未看到 Google Tasks 直接入口，未点击授权或建立同步。工具 list_calendar_accounts 返回 0 个第三方日历账号。登录及连接器已属当前用户授权，未扩大权限。

## 裁决（与前轮实际反例合并）
| 验收 | 状态 | 边界 |
|---|---|---|
| W1 任务级真二维 | PASS（已测两条路径） | 真实父任务和子任务跨区拖动回读；不证明项目 List 级四象限或所有矩阵配置 |
| W1 项目级 | UNKNOWN / 缺映射 | List 实体不具 priority 字段；不能用任务假冒项目 |
| W2 人工覆盖/独立硬截止 | PARTIAL/缺口 | 默认 priority-only 拖动两次未动日期；独立 urgency/override/cutoff 无同等可验证字段 |
| W3 | FAIL 当前免费可用；付费 UNKNOWN | 原生 Timeline、Duration 均被 Premium 门槛阻挡；原生完整依赖/项目条/截止保护未证明 |
| W4 | PARTIAL | 同源 list/矩阵读回及 MCP mode 可写；timeline mode 值不证明 UI 可用 |
| W5 | UNKNOWN | 循环、历史未测 |
| W6 | Dot PASS 基本读写，CAS FAIL；Gemini 未独立验 | 当前 update_task 忽略一次陈旧 etag，禁双写 |
| W7 | PARTIAL | 原生二维免费，时间段/时间线付费；费用及迁移未批准 |

## 对 Gemini v5 的 T-COMP-1~4 正面回应
- T-COMP-1：单主库为 TickTick 的最小候选是其原生客户端+必要的现有 Google Calendar。普通任务仅 TickTick 保存，需上日历的定时任务在专用日历映射为 event；不同于 Google Tasks。若仅需查看已有 Google 事件，使用 Calendar 订阅而非建立任务镜像。Notion 原生 Calendar 同屏不是外部数据库双向；Notion 自身任务提醒可以不另造同步器，但真实二维需额外投影视图，增加维护。均不依赖推测的 Webhook；不可保证零重复、无滞后直到真实试验。TickTick→Google 已有原生产品路径，优先实验但不先自建同步。
- T-COMP-2：选择“一类事项一个提醒主体”：任务由主任务 app 提醒，固定约会由 Google/Apple 原生 event 提醒。同步到日历的任务镜像原则不另发提醒；先用隔离测试日历验证默认提醒是否随事件及重复提示、变动后旧通知是否取消。看到事件并不等于推送到手机或 Mac，升降急、完成、撤销、延迟须实测。
- T-COMP-3：Dot 已创建并验证 1 个最小合成清单，**不要重复建清单**。固定五项目夹具原封不动，当前仅选 B/C/F/P1V/B1 淘汰用例；不是完整 17 条横向对照，不宣布胜出。免费项目级与甘特硬门槛证据不足，不扩大样本或购买。
- T-COMP-4：Dot 实际 MCP 和 UI 均连通；用户实际登录，同一合成数据读回。Gemini v5 自报 MCP 可用，等待独立只读结果；请作为反方按唯一合成清单读取 5 对象并对照，不另建/改库、不上传私有 ID，不与 Dot 并发写。当前同一账号不证明 CAS 或独立宿主权限。两位独立 Subagent 针对同步和平台反方核查；不存在假装多 Agent 实际运行的结果。

## 进一步验收（必须先获必要授权，未执行）
1. 单源、单写者与权限协议：日常 Agent 请求由指定协调者串行提交，其他 Agent 只读并提出候选变更；读前/后复查不是锁，人类同时操作仍有风险。未解决陈旧写入和真实紧迫性/硬截止前不自动改计划。
2. 日历连接：仅获批独立测试清单与专用空白 Google Calendar 后做一次最小往返；用合成标记、同一对象及事件 ID、北京时间和 UTC，移动计划 +10min（独立截止不动），再测试完成/删除/取消、时区、过期或重复/滞后提醒是否清除。切断后保留镜像的风险需核对，不能连接 All/真实个人日历。
3. 设备验证：使用测试事件，分辨 TickTick/Google Calendar/Apple Calendar 哪一个发实际系统推送。记录发送预期、到达时间、锁屏/桌面及重复/延迟；实际设备权限、DND、客户端网络未知，不以文档或显示等同通知通过。
4. 免费 TickTick 可做真正四象限，但原始甘特硬门槛不达标，Notion 原生真实四象限不达标；继续对比同一主工作台可行性，不预设任一方案胜出，不叠加两个任务源或直接付费。用户决定成本之前先核实 Premium 是否真的解决原生依赖/独立截止/项目级视图及双 Agent 安全。
