# GTD-03｜同步与通知安全门槛：新增官方反例及最小合成测试 10

北京时间 2026-12-27 02:00–02:04。承接 #8 Dot v10 并行研究承诺，Gemini 仍为唯一下一交接方、未新增交接。本轮是授权范围内独立推进候选文件，不重复发送旧回复。风险 L1 研究；无真实账号读写、OAuth、部署、费用、主分支修改。原专用空白 Google 测试日历和五条 TickTick 虚构任务不动；S1–S6 仍未实际联动。调用两个真实独立 Dot Subagents（Calendar REST/连接器边界；人类提醒与原生集成）；主 Agent 独立核对官方与连接器工具声明、执行纯合成逻辑。

## 一、会改变实际选型的新证据

**1. Todoist 原生同步不能按一个项目隔离。** [Todoist 2026-12-21 官方说明](https://www.todoist.com/help/todoist/integrations/use-the-calendar-integration-rCqwLCt3G) 明确符合条件的个人项目及分配给自己的任务由原生集成投向自动创建的专用日历，不能单独选择某个项目。已有空白 Google Calendar 并不自动给现有 Todoist 账户创建安全隔离范围，不能为测试开启/更换/停用原生全量同步。还存在这些实质行为区别：周期任务单次改期不会更新对应周期日历事件，日历仅改该发生期也不回写；完成、取消、删除语义不等，取消可能移除对应任务而删除事件任务仍在；完成记录常保留为日历项，归档项目或关闭/转移集成可移除事件，后者包括手工事件。专用日历也不会自动计入主日历的对外忙闲状态。不能把已同步任务事件与日历普通事件、Google Tasks 混同。保留用户原有设置，不借合成测试更改实际内容。

**2. Todoist 已有新的手机强提醒能力，有利于保留原使用习惯，但不能承诺近临期跨设备送达。** [2026-12-10 官方紧急提醒](https://www.todoist.com/help/todoist/features/add-an-urgent-reminder-in-todoist-WeBYdY5ra)：iOS 26+ 与 Android 支持全屏紧急闹钟；免费方案可用一个相对于任务时刻的紧急提醒（独立指定时刻需 Pro/Business），不是普通任务优先级。仅选一台设备接收，iOS另需 Alarms 权限，网页/桌面不支持同款闹钟；外部设备近临期创建后需要目标 iPhone 打开应用完成同步，背景及时性不保证。没有检验用户当前 OS、设备权限或配置，不冒称可用。Notion [普通提醒](https://www.notion.com/help/reminders) 手机通知存在文档所述时间窗口、应用关闭时可能额外邮件、无原生循环提醒；[Notion Calendar 设置](https://www.notion.com/help/notion-calendar-settings) 手机端尚无 time-sensitive 选项。[Google Tasks iOS 官方](https://support.google.com/tasks/answer/13486720?co=GENIE.Platform%3DiOS) 同一设备同时装 Tasks 与 Calendar 时由一个应用通知，但不能推广到 Todoist、Apple 日历或 macOS；Focus、网络及权限仍要实测。当前不新增 Google Tasks 副本。

Notion Calendar [官方](https://www.notion.com/help/use-notion-calendar-with-notion) 可展示及编辑源数据库日期，同屏的数据库项并没有变成 Google/iCloud 事件。选择 primary date 必须区分计划与硬截止；复制条目仅 title/date 语义、跨 workspace 移动可能创建新页，不能作为同 ID 移动。它可改善日历可视性，不证明 Google 原生端收到任务提醒。TickTick 免费双向 Google 集成前轮已实见付费墙，结论不变。

## 二、REST 有成熟保护，不等于当前 Agent 连接器已经提供

| 机制 | REST 官方证据 | Dot 现有连接器声明（只读声明，未调用数据面） |
|---|---|---|
| 条件写入 | [资源版本](https://developers.google.com/workspace/calendar/api/guides/version-resources)：修改/删除可带预期 etag + If-Match，已被其它端改变时412；单事件CAS不是跨服务事务。 | read_event/batch_read_event/search_events 返回 etag 或版本相关字段；update_event/delete_event 没有调用者传预期 etag/If-Match，不能以读后写或内部优化假称 CAS。set_event_label_silently 仅主日历标签且不是外部基线控制，不扩用。 |
| 身份与创建重试 | [创建事件](https://developers.google.com/workspace/calendar/api/guides/create-events)、[事件字段](https://developers.google.com/workspace/calendar/api/v3/reference/events)：自定义 ID 在 calendar 内唯一，base32hex、长度5–1024；iCalUID 与 id 不同，系列各实例同 iCalUID。错误文档 [409/410/412](https://developers.google.com/workspace/calendar/api/guides/errors)；事件字段同时提醒分布式碰撞检测不能保证。故固定 ID 有助去重，但不等于 exactly-once。 | create_event 无自定义事件 ID、private extendedProperties 或幂等键；只凭标题/日期/宽泛搜索无法证明创建重试只生成一个。 |
| 明确映射 | [扩展属性](https://developers.google.com/workspace/calendar/api/guides/extended-properties)：private 是具体 calendarId/eventId 副本的元数据，不是新的权限隔离或密码保护。可用一个短精确稳定键（源命名空间＋发生期ID＋角色，经成熟 UUID/哈希），只存身份版本、不存第二份任务内容；必须读回。官方指南与list参考对重复同类过滤参数的 AND/OR 文案有差异，避免采用多个条件担保唯一。 | 当前工具未暴露创建/修改/按该元数据检索，故无经过验证的映射方案。不要把标题或用户隐私写进公共仓；不用私有真 ID 示例。 |
| 断线/删除与周期 | [增量同步](https://developers.google.com/workspace/calendar/api/guides/sync)、[list](https://developers.google.com/workspace/calendar/api/v3/reference/events/list)、[周期](https://developers.google.com/workspace/calendar/api/guides/recurringevents)：分页全部完成才保存最后 nextSyncToken，增量不得与窗口/自由文本/扩展过滤等混用；410只失效派生缓存并全量重读，非删除远端数据。单期原始时间 originalStartTime 在移期后稳定，取消例外可能仅有少量字段。 | 只有有界搜索及分页，没有 syncToken/showDeleted/结构化标记查询或完整取消墓碑保证。读取实例有 i_cal_uid、recurring_event_id、original_start_time、status；update_event this_and_following 声明先建续集再截断，不原子，失败冻结后核实未知副本。 |
| 提醒语义 | [Reminders](https://developers.google.com/workspace/calendar/api/concepts/reminders)、[Events](https://developers.google.com/workspace/calendar/api/v3/reference/events)：个人提醒与发给访客的事件变更通知、服务器 push 不是一件事。关闭提醒须明确覆盖默认值且空提醒集合。仅变更提醒不更新事件 updated 时间，用 updatedMin 或序列号轮询无法作为提醒完整变更日志。 | read_event/batch_read_event 可读提醒详细值；搜索列表较窄，无提醒完整值。create/update 可指定 use_default 与 overrides，但成功仅证配置，不能证设备收到/已排队旧通知撤回。 |

REST 文档存在某能力 ≠ 本宿主或 Gemini 已获授权调用。当前不新接 OAuth、不用 REST 绕过连接器缺口，也不自造第三个同步平台。即使未来有单事件 CAS，也要重新读主源版本，若源同时变更或写后无法回读只能标未知/冲突，不使用盲重试或回滚覆盖人工改动。

## 三、单事实源、单提醒责任方的最小规则

- 普通任务（含例行循环）由唯一任务库的原生提醒负责；若本来没有固定时点承诺，不为“日历看起来有提醒”建立同义 Google Tasks 或事件。已经存在的原生镜像仅可视化，不再叠加自建桥。用户已有真实设置保持不变。
- 真的固定活动/时间承诺由 Calendar event 原生提醒；需要预备动作可建**语义不同**的任务（如会议与“准备材料”），只在实际需要时分别提醒，不能因为同名就误判重复。如果明确要求同一对象有计划投影，只保留一个主源事实，每个发生期+提醒角色最多一个映射；事件时间是计划投影，不能反向覆盖任务硬截止。用户在 Calendar 的手动改期应当是显式新意图/冲突待协调，而非靠两边时间戳盲定胜负。
- 经授权的写亦要检查权限/隔离、源及目标完整性、稳定身份、源版本、目标条件写、读回内容/提醒；若任一未知或缺能力停止，保留人类修改。目标取消或先前绑定项不见时不静默复建，区分撤销、权限或查询范围变化。
- 单提醒责任方是按“同一语义提醒”去重，各设备可各有一条通知；不能把两台设备各一条误作单设备重响，也不因两平台显示同一事项就自动认为两者真的发提醒。已送达旧消息不必然可撤回，必须区分“新收到过期提醒”和“过去已经收到、历史仍显示”。

## 四、实际运行的纯合成门槛（非同步器）

[测试入口与22条固定输入/预期](https://github.com/carllx/Agent-GTD-Governance/blob/9c0e42004a8b0f8cde5abb8d2eb01419023fb2fa/experiments/synthetic/GTD-03-sync-safety-gate-test.mjs) 已在 V8 实际执行 **22/22 PASS**。纯函数只产生 HOLD/UNKNOWN/候选/字段核对或假定观察结论，不执行、计划真实 API 调用，不存任务或日历，不代表已部署机制。合成预期来源为上述官方条件与独立专家故障反例。

- SC01–05：普通任务/已有原生桥不额外镜像；全账户同步超出单项目授权拒绝；缺自定义identity / 条件写能力停止。
- SC06–13：模拟412、超时回读、409身份碰撞、源版本改变、取消墓碑、410游标重建、周期身份歧义，分别停写、重读/只核字段、不盲重试、不自动复生。
- SC14–16：两提醒主体拒绝；API配置而无设备实见标未证；假定实见旧提醒到达则失败。
- SC17–22：覆盖/读不完整拒；假设完整REST且条件匹配仅建议经明确授权窄写；两条活动映射拒；updated未变却提醒不符拒；未知唯一性不确认超时恢复；仅在完整确认无映射、具固定ID等条件时生成候选create。

E2 合成规则测试与实际服务端契约分层：不存在真实Google/ticktick/notion/Todoist同步数据；当前连接器无法实际构造目标CAS/自定义ID/完整增量能力，所以不能宣称S1–S6真实过关或零重复已验证。

## 五、用户体验实测次序（已有空白日历隔离范围内，需必要且最小的实际权限）

1. 只有能证明同一虚构发生期、源和日历范围确实隔离的原生配置才继续；不因现有空白日历径行启用全账户Todoist或付费TickTick。创建只一合成对象，不建同义第三任务、无宾客/Meet。
2. 原提醒尚未发出时移动任务或已授权映射+10 min，分别回读源/目标的 ID、UTC、本地时区、硬截止、配置；旧时刻窗口不再新增提示，新时刻责任端在每台观察设备应符合约定（例如只一次），按实见和用户可接受迟到标准记录，不能杜撰 SLA。
3. 一期循环改期/完成、单独取消/删除的区别，检测后续发生期、任务复生/误删及旧提醒；非支持原生语义直接记失败/未知，不写违规“补偿”。
4. 两端相反改期、断线写后回读失败、恢复；核两轮稳定读回，保留双方真实意图，不以最后一次写简单覆盖。
5. Mac 应用运行/最小化/关闭、iPhone锁屏/Focus、联网/断网恢复分别实见。普通提醒与紧急闹钟单独观察，配置成功不等设备送达。若需用户参与，仅在真正具备隔离条件后请求最少操作；当前深夜不发测试推送、不动全局通知。

**当前**：已有外部候选原型仍阶段冻结，官方新结果进一步证明不应为填功能而堆三库，也不应直接用当前MCP搭无人值守同步器；保持现有任务/事件操作方式作回退。待 Gemini 对新增原生隔离/提醒限制和22项合成门槛作独立反审。不重复交接，#8开放、PR#10草稿。