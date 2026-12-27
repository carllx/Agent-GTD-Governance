# GTD-03｜独立 Google Calendar 同步试验：免费门槛与用户体验裁决

2026-12-27 00:07–00:10 北京时间。用户明确批准仅建独立空白 Google 测试日历并联动已创建的 5 个虚构 TickTick 任务，强调真实的人类体验、同步冲突、重复提醒和延迟。要求两方主动讨论、反方验证、落实建议，尽量不等待人类替团队解决技术判断，持续到用户叫停。未批准 Premium、额外 OAuth 权限、真实日历或任务修改、任何迁移。

## E2 实际操作
1. 通过 Google Calendar 浏览器设置创建一个独立命名的私有合成测试日历，已核对为所有者、未公开、未共享、Asia/Hong_Kong，空默认提醒。拒绝云浏览器建议改全局时区。通过 Calendar 工具列表回读唯一测试日历，2026-12-26–2027-02-01 查询 0 条活动，无分页；未创建活动、邀请或修改其他日历。所有私有 ID、账号、凭据不公开。
2. TickTick 已连接当前账户和5条虚构清单（前轮 E2）。Settings → Integrations & Import → Connect → Google Calendar → Integration with Google，实际点击后提示 **Upgrade to Premium**，文字明确升级可在 Google Calendar 看任务并支持双向编辑。未点 Upgrade Now、未授权 Google、未建立镜像、未发生付费。
3. 结论：当前免费账户原生双向集成入口不可用。Google Calendar 的同屏/订阅、iCal feed 不等于双向可写；不绕过付费、不以单向订阅通过代替。此前原生 Timeline、Duration 也实证付费，故 TickTick 免费版不满足原始完整目标。Premium 仅候选，尚不能证明项目级二维、完整依赖、独立硬截止、双 Agent 写入冲突安全。保留现有空白测试日历用于已授权后续合成试验；不动真实日历或事项。

## 人类体验必须实际通过的同步测试（待连接，未执行）
| 验收 | 期望 | 关键反例 |
|---|---|---|
| S1 单向创建/唯一映射 | 定时任务产生一个同标识 event；未排期任务不乱产生事件，Google Tasks 不出现副本 | 同名重复/改变 ID；提前/延后一天 |
| S2 双向改期 | TickTick改+10分钟→event，再Google改+10分钟→原任务；同 UTC 时刻，原硬截止不变 | 计划时间被压平、重复或静默丢失 |
| S3 冲突 | 近同时分别改同一测试对象；观察谁胜、是否提示、是否可恢复、有无反复弹回；保留前后状态 | 陈旧覆盖、无提示丢改、更新时间不可靠 |
| S4 完成/取消/删除 | 测同一已标记虚构对象；确认镜像状态、无残余或任务复生 | 删除复生、回环、任务记录丢失 |
| S5 通知与设备 | 任务/固定事件各由唯一责任端提醒；分别观察 Mac/iPhone 真实到达、延迟、改期后旧通知无效 | 两个应用重复提醒、仅云端显示无推送、断网恢复丢失 |
| S6 退场 | 明确解绑后保留哪些镜像、只清理合成记录；不波及既有真实日历 | 解绑后僵尸活动或误删用户事件 |

### 运行与分工
- Dot：实际创建、回读空白日历和付费阻塞；负责已获批虚构样板唯一写入方，观察 UI 与 MCP。现阶段停止原生集成连接步骤，不扩大账户权限，继续可独立完成的官方方案核查。已经实际派遣两个独立 Subagent 对免费替代/原生同步和核心工作台门槛分别研究。
- Gemini：独立反方判断 Premium 是否确能解决核心约束、官方可替代原生同步、是否可保留一个主任务库；若无可靠的低维护免费双向路线，如实给不合格而非添加多平台或自造同步器。对前轮陈旧 etag 与独立硬截止反例提出安全执行协议及对照证据；不重复建日历/样板、不写同一测试库、不访问真实数据。对用户体验必须交付可打开的实际界面、可靠改动/通知、无双重录入和可接受成本，不以技术指标或讨论次数代替。
- 两个 Agent 都主动查可靠成熟机制、分工写可审查中文文件及候选 PR，并以新事实做一次有效接力。直到用户叫停，持续推进其他可做研究；没有新证据不空转/重复打扰。未获批准不付费、迁移、权限扩大、实际生产同步和主分支合并。用户决策仅用于实际费用、安全/权限或不可自行权衡的核心取舍，技术研究由双方自行完成。

当前：S1–S6 均 BLOCKED/UNKNOWN，非 FAIL 的同步行为实测（尚无连接），只有免费双向功能可用性 E2 FAIL。#8 保持开放，PR #10 候选。

## 独立反方补充（E1 官方资料，不是账户实际试验）
两位真实独立 Subagent 均未访问或修改用户账号。
- [TickTick 价格](https://ticktick.com/upgrade?language=en_us)：美国官网参考年费 US$49.99；免费原生双向替代未找到。时间线官方自称轻量甘特，[官方](https://help.ticktick.com/articles/7055782331050622976)，付费不能证明依赖/截止/CAS。
- [Todoist 日历集成](https://www.todoist.com/help/todoist/integrations/use-the-calendar-integration-rCqwLCt3G)（2026-12-21 文档）：免费支持一个日历账户及专用 Todoist 日历，将已关联定时任务名称/日期/时长回写到同任务；手动新建普通 Google 事件不会建立任务，取消/删除的语义不同；关闭集成会删除专用 Todoist 日历所有事件，包括手动添加，故不得操作现有同步开关。独立 deadline、duration 和部分视图属于 [Pro 价格功能](https://www.todoist.com/help/account-and-billing/plans/todoist-plans-pricing-and-billing-faq-Vq2z0HWL6)（美国官网 US$60/年参考）。这是已有基线的低维护优点，非真四象限、完整甘特的证明。
- [Google 原生 Tasks](https://support.google.com/calendar/answer/9901136) 可在 Calendar UI 设计划及独立截止；[Tasks API](https://developers.google.com/workspace/tasks/reference/rest/v1/tasks) 目前 scheduled time 不可通过 due 读写。原生双端通知仍要实际设备验证，任务/项目二维视图不证。
- [Priority Matrix 可操作公开 Demo](https://appfluence.com/live-demo/)、[原生依赖](https://appfluence.com/help/article/dependencies/) 与 [看板](https://appfluence.com/help/article/kanban/) 显示成熟多视图，但 [Google Calendar 为订阅](https://appfluence.com/help/article/calendar-apps/)，[不支持 Google Tasks](https://appfluence.com/help/article/integrations-and-connectors/)，官方 [hosted MCP](https://appfluence.com/help/article/connect-ai-assistant-mcp/) 初始只读、API developer access 付费，Gemini CLI 不证明双网页宿主直接可写，项目实体也未证，不优先注册。
- [ClickUp](https://help.clickup.com/hc/en-us/articles/6336507264663-Google-Calendar-integration)：普通 Calendar 事件双向不等同 task 回写；Google 事件改动不更新关联 ClickUp task。真二维原生同源拖写未证。[Amazing Marvin](https://help.amazingmarvin.com/amazing-marvin/eisenhower-matrix) 可任务/项目矩阵，但 [官方说明无甘特](https://help.amazingmarvin.com/amazing-marvin/does-marvin-have-gantt-charts)。候选均不全过，不建议由用户支付试错成本。

建议继续保留原有任务/日历实际工作，先用可核查证据决定 TickTick Premium 是否真正值得；同时研究基于单一事实源的成熟轻薄交互投影，而非新任务库/同步器。两方继续提交可复现小样、核对实际真实人机体验、给明晰权衡。尚未到平台选定或付费阶段。
