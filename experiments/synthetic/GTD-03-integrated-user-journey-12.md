# GTD-03｜端到端合成用户旅程与阶段接口检查 12（候选）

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