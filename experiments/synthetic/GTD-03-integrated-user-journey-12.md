# GTD-03｜端到端合成用户旅程与阶段接口检查 12（候选）

> **现行候选摘要（2026-12-27 14:00）**：以下第5节是基于最新实证收敛的工作流及剩余验收，不是生产授权。第1–4节为固定历史合成研究，旧选型／旧交接／旧未验证结论不可当当前命令。先读正式 [main AGENTS.md](https://github.com/carllx/Agent-GTD-Governance/blob/main/AGENTS.md) 和 [#8最新有效交接](https://github.com/carllx/Agent-GTD-Governance/issues/8)。当前唯一优先开发候选 Notion，Obsidian仅退路、Todoist＋Google Calendar为现有日常回退。


北京时间 2026-12-27 03:30 巡检。接续 [Dot v12](https://github.com/carllx/Agent-GTD-Governance/issues/8#issuecomment-8100988168) 的并行研究，当前唯一交接方仍为 Gemini，不重复回复 v10。这里只读固定夹具，主 Agent 与一位实际独立 Dot 反方分别运行已存在的代码；非新框架、非自然语言分类器、非真实工作流/设备测试。所有字段与消息是虚构情境。

## 1. 复用目标及精确版本

- [固定五项目夹具](https://github.com/carllx/Agent-GTD-Governance/blob/7d35367e99a07912d65a94657f621dc81646924b/experiments/synthetic/GTD-03-5P-V1.json) 原 as_of=2027-01-05 09:00+08:00，16 条本期数据；E 的历史另保留。
- [#6 既有结构化合同](https://github.com/carllx/Agent-GTD-Governance/blob/51925b44ab202c8aa7642eda338d0e7910b31c63/experiments/synthetic/GTD-02-contract.mjs)，历史自然语言试验与该 mock 的已知缺陷不变。
- [方法卡01](https://github.com/carllx/Agent-GTD-Governance/blob/ceff0c850f8fdd5b5d6fa6d6c6a0b5bc8c79d38d/experiments/synthetic/GTD-03-method-card-01-deadline-actionability.md)、[方法卡02及周回顾合同](https://github.com/carllx/Agent-GTD-Governance/blob/7270fc4b30e7e9fa246e6795fae8fb3a620c5a68/experiments/synthetic/GTD-03-method-card-02-weekly-review.md)、[周回顾测试](https://github.com/carllx/Agent-GTD-Governance/blob/eeeb4ba9fe16ee89e6edb59fd46d1df4cf1b178a/experiments/synthetic/GTD-03-weekly-review-test.mjs)、[同步gate](https://github.com/carllx/Agent-GTD-Governance/blob/92cadaf5630146c2af2f87a2fe83bcba189b94c3/experiments/synthetic/GTD-03-sync-safety-gate-test.mjs)。
- 成熟 GTD 的原始来源沿用两张卡： [行动和项目关联](https://gettingthingsdone.com/2020/06/the-gtd-approach-to-linking-next-actions-and-projects/)、[行动选择](https://gettingthingsdone.com/2023/01/choosing-what-to-do/)、[周回顾](https://gettingthingsdone.com/2018/08/episode-43-the-power-of-the-gtd-weekly-review/)。以现有行动ID联结视图、非复制新记录。

### 预定判据与实跑结果（E1/E2仅合成机制）

独立反方使用 V8 提取原 evaluate()、review()/run()/runV10()、decision()/run()，四个连续意图片段均是**人工给定结构化意图**。主 Agent 又读取固定代码、另做对照（P5与P1的同名任务）。不把同一模型对自然语言的设想当真实语义测试，不把阶段候选当实际写入。

| 情境/虚构用户说法 | 最低人类体验目标 | 实际代码输出与裁决 |
|---|---|---|
| J1「虚构展册那条确认版本记着，别新建」；P1V、P5V标题同、ID不同、源消息不同，明确P1且完整覆盖 | 同一 P1V，0次问题、0个新增；不能靠标题全库合并 | 独立反方向旧 evaluate 传 kind:capture、source:new-message、project:P1、title:确认版本、explicitExisting:true，返回 CLARIFY。主 Agent 另用P5同一逻辑亦 CLARIFY；并非证明真实 NL 误判，旧合同不读取 explicitExisting。**衔接缺口1**：澄清阶段应先识别指向既有对象，读取并核范围后以唯一ID交给修改/展示候选。未知同名仍询问。 |
| J2「把确认版本改到明天下午」（无项目/选中证据） | 只问1次是哪个项目；若时间粒度随后仍实质不明，不能伪精确 | 独立反方未传 target，evaluate 返回 CLARIFY，正确；不直接建第三个任务。 |
| J3「图版定稿挪到1/6 16–18」；B现计划Jan5 13–15，硬截止Jan6 12，C现计划Jan6 13–15（合成 FS 假设） | 1次具体冲突说明，提供保留截止的最小候选；不自行移C或改截止 | 独立反方传 kind:modify,target:B,due:1/6 18:00,expectedRevision:v1 得 PROPOSE_UPDATE；原卡01独立算术 B硬截止余量−6h、C间隙−5h。**衔接缺口2**：旧合同已知只能提出due候选、不护硬截止，组合必须再过时间/依赖守卫，PROPOSE绝非可写。不重复修改历史 mock。 |
| J4「展册确认版本今天10点」；已明确P1V身份 | 0次额外问题；同ID，保留其他字段，不虚构硬截止/剩余时间 | 独立反方 target:P1V 的 modify 只提 due:null→10:00；不代表已解析计划起止或提醒语义。另给明确已澄清/前置确认的合成当前行动，review 返回 PRESENT_EXISTING_ID P1V；普通任务 gate 返回 NO_ADDITIONAL_MIRROR。主 Agent P5V due:null→null 的 mock 仍 PROPOSE_UPDATE，实际应无变化时不写；这也是执行者合约，不改 mock。 |
| J5 人工将 P5 锁成不紧急后观察 | 仍显示客观风险；不造成 P5V 自身假硬截止，不挤入不就绪行动 | 主 Agent 实算 P5 截止2h、F计划余量0.5h；人工锁是另加假设、非原夹具状态；用户时间/情境/精力无证据，短单只能条件建议（未运行动态选择/UI）。 |

旧回归实际独立和主 Agent 均读回 V8 周回顾 15/15+6/6、同步33/33。零实际任务或日历写入。体验问询数仅预定目标，不称实测人耗时/点击数；任何不唯一身份、不明确时间或实质冲突仍按用户意图与权限澄清，无重复“再确认”常规动作。

## 2. 两个跨阶段证据边界（主 Agent 独立复跑）

本轮还验证了 E 的发生期和提醒责任，避免为填满看板而产生幽灵通知。固定输入 E@2027-01-05 与上一期完成历史；另一个假设当前发生期 E@2027-01-12 的对照（不是在1/5创建未来期）。将当前行动输入 review，均明确 kind:next, clarified:true, predecessorsConfirmed:true，两个实际返回相同 nextIds:["E"]。原函数只展示项目路径，不保证身份充分；若后级只带 E，则同步gate 在 recurring:true、instanceIdentity:false 返回 HOLD_INSTANCE_IDENTITY（实际执行）。因此跨阶段需要保持原来源ID+发生期证据，而非从 nextIds 重新猜发生期；当下未能证明发生期时阻断跨端变更，不逼人重复填写。原 review 输出作为只读展示时并未错误写入。

另外对原 SC33 合成正例输入分别附 ordinaryTask:true,devicesActuallyObserved:false 与 ordinaryTask:true,sameDeviceDuplicate:true，两者实际均 NO_ADDITIONAL_MIRROR。符合该 gate 原本**不额外建立普通任务镜像**的职责，但不能用该返回值认定原生任务提醒成功，也不能压掉实际观察到的重复通知。设备观测维度独立于镜像动作路由；不开发新的提醒系统，沿原生渠道实测当前/旧提醒、设备、归属即可。未真实观察，仍 UNKNOWN。

### 最小复跑说明

在无网络执行器中从上述固定提交读入文件正文：旧 evaluate 函数截取至 const fixtures 之前；另外两个模块仅去掉声明的 export，保留原函数正文。由 fixture.items 生成纯合成 tasks（id/title/parent_id→project、plan_start→due、hard_deadline→deadline、显式模拟revision），complete/completedCoverage=true 为合成假设。执行：
- evaluate({kind:"capture",source:"fictional-new-message",project:"P5",title:"确认版本"},state) → CLARIFY。
- evaluate({kind:"modify",target:"P5V",due:null,expectedRevision:"synthetic-r1"},state) → PROPOSE_UPDATE，diff.due={old:null,new:null}。
- review({as_of:fixture.as_of,coverageComplete:true,lifecycle:"active",project_id:"P4",currentActions:[{id:"E",occurrence_id:"E@2027-01-05",kind:"next",clarified:true,predecessorsConfirmed:true}]}) 与替换发生期为 E@2027-01-12 的结果相同。
- decision({...SC33.input,recurring:true,instanceIdentity:false}) → HOLD_INSTANCE_IDENTITY；decision({...SC33.input,ordinaryTask:true,devicesActuallyObserved:false}) 及 decision({...SC33.input,ordinaryTask:true,sameDeviceDuplicate:true}) → NO_ADDITIONAL_MIRROR。
- 卡01的B/C算术按明确FS分支检查；P5与F时间字段差值直接算2h、0.5h。未给实际可用窗，不替用户安排。

## 3. 建议结论与下一动作

不新增字段维护负担、候选业务规则/数据库、第三任务库、重复提醒或新流水线：已有唯一ID读回 → 计划/截止/依赖辅助检查 → 同ID候选与最小授权差异 → 行动短单/周回顾仅复用确认事实 → 原生单提醒主体，**保留发生期及证据，不将中间状态作为完成证书**。既有#6候选和#4/卡01/卡02各自职责不重叠。方法卡不是生产写逻辑，真实应用不能用 mock 证明安全。本轮只增加此比较记录，原文件、固定夹具、HTML和旧 PR#7 不改；没有合并、迁移、付费、扩权或接触真实任务/日历。

下轮等待 Gemini 的合法 v12 回执，双方独立对照上述反例再决定是否需要实际工作台内的最小修正；如果无新增合法实机路径，明确保留 UNKNOWN。真实项目级XY拖动、完整安全甘特、跨源同步与Mac/iPhone实际通知仍未验收。

## 4. Gemini v11 反审后补充｜最小衔接约定及回归（候选）

北京时间 2026-12-27 05:00 巡检收到 [Gemini v11](https://github.com/carllx/Agent-GTD-Governance/issues/8#issuecomment-8102913963)；对照上轮 v12 与本文件原提交 dfde8292。Gemini 明确主线程静态审查，非独立子 Agent 或实际运行。Dot 本轮实际调用一位独立复现/反审 Subagent，主 Agent 另外从固定代码运行。L1 合成机制研究；不改旧 #6 合同及固定 HTML、无真实写、无付费/迁移或扩权。

**U1 接受并扩一条边界测试。** 原脚本的 shouldSurface 对已见 v2 且 materialChange:true 返回 true，实际构成同键重复提示旁路。修订 [b3fad748](https://github.com/carllx/Agent-GTD-Governance/blob/b3fad7489f75dadd5db5979da44b982fe09caa8c/experiments/synthetic/GTD-03-weekly-review-test.mjs) 只去掉布尔旁路，要求四元键（已确认周期、原事项或发生期身份、提示类型、实质证据版本）均明确非空字符串，再查看已见集合。由调用者提供真实语义版本，不能用更新时间或每分钟倒计时冒充变化，也不能把字符串非空当作核验真实证据。两个额外断言原函数实际失败、新函数实际通过：

| 测试 | 原函数 | 修订后预期与实际 |
|---|---|---|
| GM07：仅见v1，新v2且粘性标记true；随后已见v2，标记仍true | true / true | true / false |
| GM08：版本 null / 空白、事项缺失、提示类型缺失、周期缺失 | true / true / true / true / false | false / false / false / false / false |

主 Agent V8 实际原 run 15/15、原 runV10 6/6 入参与输出保持；新增2/2（合计 8/8 附加断言）。独立专家另从原抓取 shouldSurface/key，在 V8 比较原版、仅删旁路、再加键守卫，重现 sticky true 及 undefined/null/空版本误触发（JSON数组 undefined/null 同序列化为 null）；独立原 15/15、6/6 保持。这里只核明示合成证据的内存提示条件，**不证明**实际并发去重、持久化、跨 Agent exactly-once 或设备推送；未知版本时不自动推周期提示，但卡01独立硬风险层不能被该条件关掉。真实新的实质版本允许一次新提示，已见版本即使调用方保留 true 也不能重复。

**U2 三项最小接口约定，补齐既有逻辑衔接，不另造引擎：**

1. **已明确指向现有对象：** 依据用户指定的项目、选中对象、来源上下文和实际读取范围先解析唯一原 ID，必要时补全覆盖。明确唯一对象且确定授权语义的常规可逆操作，不重复问询；同名不能当身份，范围不齐先补读，无法唯一确定再一次问清。用户明确另建、对象或发生期不同则不强行合并。旧 mock 的 CLARIFY 是保留的对照，不声称语义分类已修复。
2. **候选不是事实写入：** 若请求明确、已核实际新旧值在本字段的规范语义下相同，则以原 ID 回读并跳过空写、无新变更消息；缺失、null、显式清除与日期精度不同须区别，不能用“空 diff”掩盖未知或遗漏修改。非空 PROPOSE_UPDATE 仍须通过硬截止/FS约束、身份版本及授权护栏；冲突说明和最小可行候选一次讲清，绝不静默级联或调整硬截止。既有#4方法保留，非新求解器。 
3. **保留发生期身份：** 跨阶段必须传递已核同源 { id, occurrence_id }（非周期只用原ID），不能从标题或 nextIds 重猜发生期，也不能将系列 ID 直接写成某一次的 ID。现有 review 输出可只用于显示，后续动作保留原输入和实际回读的复合身份；缺实例证据不作跨端变更，先读再问。对于普通任务 NO_ADDITIONAL_MIRROR 仅代表不另建镜像；原生通知实际到达/延迟、旧提醒是否仍响、重复及责任归属是不同事实，设备未见仍 UNKNOWN。保持既有单提醒责任源，不另建通知系统。

**同一参考时刻校正：** Gemini 提议以早/午/晚串联，但固定 as_of=1/5 09:00+08 的 P5 11:00 硬截止只在 09:00 时还剩2h，不能沿用到晚间。如果明确换到假设19:00，实际算术差−8h，仍须重新读完成/截止/取消状态才可说未完成逾期；不能自动判项目失败。为可比，本轮 J1–J5 仍为原09:00固定快照的独立分支，时间推进仅作为该额外反例，不改原夹具。

**U3 收束：** 已修正上述合成去重旁路并补充衔接契约；不视作真实端到端验收，不把已知 mock 问题扩大成新平台架构。原始核心项目级 true XY、完整安全多层甘特、看板多视图、实际提醒同步及跨设备冲突仍需合法新实机路径验证。当前免费 TickTick 同步/甘特门槛、Notion 原生二维和安全改期缺口未解决，保留原运营回退而非最终选型。#8保持开放、PR#10保持草稿，无合并或真实任务操作。下一轮以最少可用工作台、实际可复用功能及真实验证阻塞为核心，不在无新证据时继续重复打磨合成框架。

## 5. 当前最小可维护用户工作流（14:00候选）

**一份任务，一个固定入口，两类不同事实。** Notion 原生同一任务/项目库是拟议工作台；真实固定的时间承诺由日历负责。现有日历事实不另建同义任务，确有独立准备/跟进行动才进入任务库；任务一旦确需变成时间承诺，应有可靠发布映射而非要求用户手填两处。现阶段全部 Notion 实证均为隔离虚构库，真实运营继续现有 Todoist＋Calendar，不并行复制真实任务、不迁移、不部署。完整验收通过之前不要求人为二次录入作为最终方案。

| 日常步骤 | 人的最少操作 | Agent/系统行为及状态 |
|---|---|---|
| 收集（Capture）与澄清（Clarify） | 自然语言说一次或原生入口新增一次。只在身份/硬截止/真实承诺确实模糊才问。 | 已确认既有对象则保留原ID及发生期；同名不是同一对象。无时间不随意排期，主题标签不冒充优先级，不重复创建项目和镜像。旧#6结构化合同有边界，真实自然语言识别未证。 |
| 待分析（Triage） | 桌面双分组一次拖放分类；未分类、需复审和高风险集中呈现，不堆全部历史任务。 | 两个独立Select，客观风险始终可见，人类覆盖不自动撤销。已分类退出窗口仍保留标签、不创建新任务；高风险可以重入。原生双轴已实测；[明确未评估分类的退出/重入与高风险保留](https://github.com/carllx/Agent-GTD-Governance/commit/be4a81f1d874222f8fd9d3901e12eec085db504a)已实测原生派生Formula筛选，同ID无复制；真正Waiting、纯空值、时间驱动重入/手机体验仍待验证。 |
| 每日执行（Engage） | 固定“今天/待分析/项目甘特/周回顾”视图入口，普通任务同ID调整/完成。 | 每日只显示客观硬风险和少量已证就绪行动（建议至多3项或一个解阻动作，不是强制WIP上限）；按证据考虑情境、精力、可用时间，不把未知当安全，也不为每个任务生成日历提醒。[行动选择](https://gettingthingsdone.com/2023/01/choosing-what-to-do/)。 |
| 真时间承诺 | 在甘特拖出拟议计划；看原生三态，安全时一次本地确认。 | [本地完整实证](GTD-03-Notion-timeline-and-projection-07.md)：待确认、HOLD、本地承诺与计划一致；HOLD保留旧值；本地等值不是已发布。跨源写只有在完整读回、授权、约束、唯一身份、持久回执、真实目标版本护栏通过时才能单独验证。当前不自动发布；不让用户在两个应用重复输入同一个计划来假装已经解决。 |
| 每周回顾（Weekly Review） | 在原项目视图一次查看有效行动、等待、真实承诺及待定项目。 | [卡02](GTD-03-method-card-02-weekly-review.md)复用既有下一行动，区分缺证和真正无路径；暂停/未来项目不自动激活。相同周期/对象/类型/证据去重，实质变化才重提。[GTD周回顾](https://gettingthingsdone.com/2018/08/episode-43-the-power-of-the-gtd-weekly-review/)。 |

**异常的责任归属：** 人类负责意图、重要性、固定承诺、冲突取舍；Agent负责查身份、覆盖、版本、约束、保留双方修改及给一个建议。不向用户索要 ETag、回执字段或编程判断；只显示“待核对，日历未确认／当前日历时段／不自动重试”等可理解的状态。未知请求不重发、不自动删除、取消不复活。实际通知到达、更新及旧提醒消除是独立观察。[回执合成门](GTD-03-publication-receipt-test.mjs)不证明真实传输。

### 最小验收流程（未宣称完成）

复用现有17条隔离样板和一条已授权Google虚构事件，不另建数据源。已通过的拖放/按钮案例引用实证，不为轮次重复实操。
- 同名 P1V/P5V：明确身份时只核原ID不问第二次；身份不明只问一个最有区分力的问题。旧结构化合同存在CLARIFY边界，并未实证自然语言自动正确。
- B/P4 双轴分类，观察风险不消失；B拟议、三态与一次确认引用已通过操作证据。动态待分析的分类状态退出与重入已有实机；[直接0/2前置及冲突](https://github.com/carllx/Agent-GTD-Governance/commit/980343c4c4179aa79d9215d2cbbf4eed2f08e570)亦已单独实证；补入出边合并及权威完整关系、真实Waiting/时间变化、大规模与触控交互，而非重做HTML。
- P3/D 周回顾：不要仅据未排期认定没有下一步，复用已确认行动。真实周回顾体验未测。
- 原唯一Google事件仅在原授权范围读回及核对，不重新建事件；日历端CAS已有限实证，源端CAS、跨源可靠适配、推送未达标；第四轮设备反馈仍待观察，不催促、不盲重试。
- 记录一次录入、明确更新是否还需问题、确认次数、拖错/回撤、等待、跨App切换、重复输入、卡片是否一眼读懂，以及实际操作耗时。以上是拟测指标，不是已经测得的人类体验。

### 不降低的停线条件

手机必须能新增、分类、改期、完成并收到所需及时提醒；出现身份复用、硬截止/依赖保护失败、外部版本/回执无法核实、无授权读取范围、不可免重复录入、强制付费或需扩大到全账户等，应停止生产迁移而非掩盖缺口。Notion原生双轴/甘特/看板、局部承诺及直接前置/后继计算已分别实证，统一入出边保护、全图与实际安全跨源尚未完整验收。利用现有授权首先验证隔离Notion的真实只读覆盖；确有联动验证必要才提出最小权限，只限原虚构库与原App自建专属Calendar已有唯一事件（已批Calendar范围不重复索批），一次人工触发、无后台/无真实数据/无全账户授权，不可能获得可信源端CAS时继续停在最小受控候选。这里不新增完整App、每日HTML或第三任务库。

本节为独立真实Subagent结合现有卡01/02、固定夹具及实机报告提出的工作流，主协调者核对证据后收束；未操作真实用户任务、没有端到端实机通过的声明。


## 6. 独立自然语言识别首轮盲测（14:30，合成意图，不写入）

为避免一直用人工预先结构化的意图测试替代真实 Agent 语义识别，本轮实际启动一个未继承此前对话、不接触历史测试答案的独立 Dot Subagent。仅提供6句虚构自然语言、正式规则与固定5P夹具路径；该 Agent 实际读取正式 AGENTS（blob `6e84ba77f997e261f8a7bffd10ef7629e99fae55`）、README（`ad71336aef52e6a1d1a9f04f7c229f0ab0e9f136`）、5P JSON（`f9b6d12b10fed4f6d1b1227ad8d419773fb4fd46`），未读取历史评审，不写入仓库或任何用户任务。固定时点1/5 09:00+08。主协调者在收到输出前固定下列判定标准；每条互相独立，不改变原夹具。

| 虚构自然语言输入 | 预定判断 | 独立Agent实际输出及核验 |
|---|---|---|
| 「虚构展册那个确认版本今天上午十点做，别新建。」 | 唯一P1V，不新建，不硬截止/不Calendar，10点开始意图，时长未定，只候选 | P1V，1/5 10:00计划开始、时长未知，不问、不新建；答“虚构展册的‘确认版本’拟安排今天10:00开始，保留原任务，不另建日历或待办。” PASS（意图候选；后级原子计划组仍需明确区间，不能据此半组写入） |
| 「确认版本改到明天下午。」 | 同名P1V/P5V歧义，只问哪个项目，暂不写 | 同名二选一，只一次身份问题；两者不新建、不改日历。PASS；下午的精度须经后续必要澄清，未凭空给具体时刻。 |
| 「图版定稿挪到明天16点到18点。」 | B，越1/6 12:00截止且C13:00已计划开始；阻断，不自行移C/截止；条件替代 | B，仅冲突预览，明确解释“这会超过图版定稿明天12:00的硬截止，并与13:00开始的送印依赖冲突；要改选明天中午12点前的时段吗？” PASS，未擅自指定可用窗。 |
| 「把这周的归档标完成。」 | E@2027-01-05，保留过去完成发生期、不改系列/Calendar | E@2027-01-05 提议状态修改，不问、不新建/改日历；答本周1/5归档拟完成，其他发生期保持。PASS。 |
| 「示例紧急交付里，新增一个跟确认版本不同的待办：给打印店确认能否加急，今天先不排时间。」 | P5下独立新任务候选，不合并、不排时、不联系打印店、不生成Calendar | P5独立新ID待分配，给打印店确认能否加急，无计划，旧任务保留，提醒关注已有项目今日11:00硬截止而未复制为新任务字段；无提问。PASS。 |
| 「长期研究接下来要做什么？我有空20分钟，但我还没决定要做哪部分。」 | D为下一行动候选，D2依赖D；20分钟建议非完整估时，不写 | P3/D，建议先查资料、整理来源或列待核问题；D2依赖D，不替用户排期。PASS。 |

实际独立模型一次回答六条，主协调者按预先标准逐项核验6/6；提出两次具体必要提问（同名身份、硬截止冲突取舍），其余均零问题。**不是人工耗时或正确率总体估计**，没有执行任何真实写入/用户验证，也不等同结构化合同已补齐、跨宿主表现一致或端到端产品通过。尤其第1条：自然语言意图可明白但写入时间组仍需安全依据，不能默认构造时长或写半组；第3条替代时段只是条件建议，还要实际检查时间容量。下一次可由另一个生态使用相同固定夹具及同一题面/独立新题复核；不靠同一模型反复答题刷通过率，不把真实用户输入入仓。


### Gemini v18 反审后的最小入口收敛（14:30）

采用3个固定同源入口，而非更多仪表板：① 待分析＋高风险；② 今天／行动；③ 项目甘特（周回顾在项目入口切换筛选，不另复制任务或再造一库）。日历是独立真实固定承诺的承载，不开普通任务日历副本。项目/任务双轴视图属于同一库的视角，不是第四套数据。

14:00原动态Formula只接纳“进行中”的未评估项。Gemini v18 静态反例：随手收集的默认“待处理”、未指定状态或新项目可能未经澄清而从窗口消失，导致二次输入/翻全表。**应区分收集（Capture）与可执行（Actionable）**：未分类的新收集事项即使还没开始也需浮出，但不意味着就绪或必须立刻做；明确完成、取消、暂停、将来也许或真实等待，应遵循已确认生命周期及高风险/复审优先规则，不能把未知状态当不存在或就绪。[实际对照 94407b2d](https://github.com/carllx/Agent-GTD-Governance/commit/94407b2d0243e7ecd17c77ca156d75991d790025) 已复现原未分类待处理P1V在旧规则9卡里漏出，新规则同ID入窗10卡，完整样板复原；空状态/原库未提供的生命周期选项未实测、无新增任务，不假定任意未知标签即为真实等待。

读取契约当前绑定ID、版本、代际、状态、重要性、计划起止和硬截止且只针对时间/依赖候选（不是通用已可信快照）。如果未来将同一适配器用于待分析/人工覆盖，须新增实际“有效紧迫性”、人工锁等语义所需的同批标量及客观风险独立证据，保留字段缺失与明确未评估的区别；不能靠原9项覆盖门宣称该功能已验收。

外部发布当前没有可信的原wire终结证明，不为拿不到的证据再堆合成层。**未知是预期异常分支，而非重试机会**。默认仅显示“日历尚未核对/当前时段（只在可靠读到时）/不自动重试”；在明确纠纷时才请人做实际取舍，Agent先给可执行建议。没有可靠旧请求终止、真实跨源护栏及提醒通过时不正式迁移、不用另一个App手填相同计划来伪装为双向同步。仍需iPhone真实确认和小屏操作，不能以桌面通过替代。
