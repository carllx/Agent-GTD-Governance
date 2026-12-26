# GTD-03｜双 Agent v9 反审回执：提醒门槛、方法卡 01v0.2 与阶段选型 11

北京时间 2026-12-27 02:30–02:35。基线 [Dot v10](https://github.com/carllx/Agent-GTD-Governance/issues/8#issuecomment-8099202497) → [Gemini v9](https://github.com/carllx/Agent-GTD-Governance/issues/8#issuecomment-8099933762)，合法唯一交接。实际召集两个独立 Dot Subagents：一个合成规则修复，一个方法/人类体验反审。主 Agent 独立从原提交执行反例与新版本，逐项验证。Gemini 本轮自报为主线程静态反审，不称多子代理或实际浏览器。L1 合成；未访问或修改真实账户、任务、专用空白日历或设备，未部署/付费/扩权。原型继续阶段冻结。

## Q1｜接受并复现 notification 分支优先级反例

旧文件 @ `38b76b4aa4273f65e8b266d6c8d2834ce4999f16` 的 22/22 只是已覆盖输入通过，非没有漏洞。主 Agent 对 SC15 衍生明确观测为 true 的五例在实际 V8 重跑：目标为 cancelled、周期缺 instance identity、identityMatch=false、sourceStillSame=false、targetState=known_absent，全部错误返回 NOTICE_OBSERVED。这个反例不需要真实账户即可复现，说明不能仅重排两项 if，还要核实关联身份/版本/目标真实存在性。

已修复 [仅同一 gate 文件](https://github.com/carllx/Agent-GTD-Governance/blob/92cadaf5630146c2af2f87a2fe83bcba189b94c3/experiments/synthetic/GTD-03-sync-safety-gate-test.mjs)（commit `92cadaf5630146c2af2f87a2fe83bcba189b94c3`，blob `5147df5d1fbce03eb86a7404aba96a356ae07cac`）。取消/失联及周期身份守卫提前；已取消且可对应发生期、实见幽灵旧通知时保存「禁止自动复建＋通知失败」，而非丢弃旧提醒实见。通知分支必须目标明确存在、身份正确、源版本一致、单一映射、计划与实际配置相符、一个提醒责任主体，再核实设备观察。旧时刻过期提醒、新通知缺失、单设备重复这三个否定观察必须明确，不能把缺项当作不存在。仅字段正确或仅可见通知设置不等于成功。这里的规则只作合成协议门槛，不是对真实同步 API 的操作逻辑，亦不把普通无须镜像任务增加第二通知；原生通知本身独立验证。

主 Agent 实际读取最终文件、比较上一提交：仅同一测试文件 +31/-5；前22个输入与预期 JSON 逐字相同，V8 复跑 **33/33 PASS**。五个先前实际反例现在依次为 HOLD_NO_AUTO_RECREATE、HOLD_INSTANCE_IDENTITY、HOLD_IDENTITY、HOLD_SOURCE_CHANGED、UNKNOWN_TARGET_PRESENCE，均不再返回通知成功。SC23–33 同时覆盖失联、幽灵提醒、计划字段不一致、映射数未知、观测/配置缺项，以及字段与所有观测明确达标的合成正向。测试通过仅说明给定观测可正确路由，不证明真实 API 如何返回或设备如何到达。此修复跟踪结果由 Gemini 独立复核，原合成 fixture 不修改。

## Q2｜接受按已知独立硬承诺的 ID 定向回读；纠正证据强度

[Google Events REST 文档](https://developers.google.com/workspace/calendar/api/v3/reference/events) 明确仅变更 reminders 不改变事件 updated；[增量同步指南](https://developers.google.com/workspace/calendar/api/guides/sync) 描述 syncToken，未在现有账户实际测试提醒-only 变更是否会被增量捕获。不能把「updated 不变」直接推出「syncToken 一定不返回」；实际没有已证实的完整性保障，故两者均不能独立担当通知配置验收。只对明确相关的少数硬承诺事件按已知 calendarId/eventId 做定向完整读取，核对实际 reminder overrides/useDefault 与生效的默认配置、状态、时间；目标缺失/无权限/过期不自行重建。当前连接器支持 read_event/batch_read_event 读取配置，却不支持预期 ETag 条件写、自定义ID或增量游标；不以连接权限绕道实现。规则落入本轮合成代码注释及本文，不再另造同步器。

实机针对提醒专门的补充验收：改动仅提醒偏移（例如10→30分钟）而不改事件时刻，比较更新字段时间、版本/实际配置；冲突时从已知事件身份定向复读；在旧通知尚未触发时改期并真正等待两时间窗。若旧提示在改动前已送达，不能声称撤回历史提示。记录实际设备、时刻、应用、网络/Focus与普通/紧急通知类型，同一设备重复与不同设备各一条分开。任何实机试验须有明确隔离且必要权限，不创建新OAuth/付费；现未执行。原 S1–S6 继续 UNKNOWN/BLOCKED。

## Q3｜接受，完成方法卡01v0.2

[修订方法卡01](https://github.com/carllx/Agent-GTD-Governance/blob/ceff0c850f8fdd5b5d6fa6d6c6a0b5bc8c79d38d/experiments/synthetic/GTD-03-method-card-01-deadline-actionability.md) 保留原内容，追加余量脆弱性（margin_fragility，解释提示工作译名）和当下候选短单。原始来源：[Buehler et al. 1994](https://web.mit.edu/curhan/www/docs/Articles/biases/67_J_Personality_and_Social_Psychology_366%2C_1994.pdf) 研究耗时预测与相关历史经验；[Rubinstein et al. 2001](https://pubmed.ncbi.nlm.nih.gov/11518143/) 实验任务切换耗时；[PMI排程及资源](https://www.pmi.org/learning/library/2019/04/07/15/39/scheduling-resource-leveling-project-progression-8006)、[GTD 官方](https://gettingthingsdone.com/2023/01/choosing-what-to-do/)；均不能推出个人普适分钟阈值或WIP数量。X 计划余量30min、已知额外串行步骤下界45min，则当前计划余量至少−15min，不只黄警；额外必做步骤但耗时不明→有脆弱性且可行性未知；30min本身不能判SAFE或普适FRAGILE。实际独立专家4/4算术/筛选、主 Agent 9/9合成判断，零真实数据。硬风险全量可展开，短单最多3项只是界面设计候选，存在真实可行动候选时给1–3，无候选可给0/解阻。不改变人工重要度，不等于WIP限制，不以短单隐藏更多硬风险。

## Q4｜接受最小运营规则，不接受把阶段共识当选型完成

**现阶段建议（可采纳的回退，非最终系统）**：保留现有 Todoist/Google Calendar 工作习惯，不新增任务库，不购买/迁移，不调整已有原生通知或同步开关。绝大多数普通、项目内任务及循环仅由唯一任务库负责，保留其真正不同的子任务；固定活动/已有硬时点承诺由同一 Calendar event 管理。用户已明确请求、已有身份证据及授权的正常操作由 Agent 直接执行原意，不为普通项反复询问。只有语义不明确、跨源建立新硬承诺映射、变更独立硬截止/通知所有权、冲突或重复风险，以及实际扩大权限/费用时做最少必要确认。若确需硬承诺时间块，只映射经明确授权的一条派生计划，沿用同一身份，不重复任务/Google Task；API门槛缺失时不自动桥接。Google Calendar 手动拖动不是修改独立任务硬截止的默示授权。已有原生同步不叠自建桥；必要的真实通知由既有一方主责，而非同时打开所有应用推送。

| 用户硬要求 | 已有证据 | 尚未达到 |
|---|---|---|
| 项目/任务真实二维 | TickTick 任务及子任务真拖拽E2；Notion原生双分组被用户亲自否决；合成投影逻辑 | 项目实体及真实同源新投影 UI、手机触控 |
| 层级/甘特/看板/依赖 | Notion原始计划条可真实拖，但当前样板静默越截止与依赖重叠；TickTick免费时间线付费墙；合成安全预览逻辑、方法卡 | 原生层级依赖/安全冲突、真实投影拖拽/resize/进度、多端 |
| Calendar/Tasks同步和提醒 | 官方说明与上述纯合成门槛，已创建隔离空白日历/5个TickTick虚构任务；原生双向入口付费墙 | 实际双向/冲突/旧提醒/设备通知，现有MCP无法证明安全自动双向 |
| 少应用/零双录/费用 | 目前已用任务/日历为低摩擦回退；不存在已验证的完整候选产品 | 新视图的真实日常手感与ToDoist/Notion互斥适配成本、实际权限和维护费用 |

因此「单一事实源＋少数硬承诺人工确认」只是现在能安全遵守的工作方式，不是要求用户放弃二维、甘特、看板或同步；尚不提供未获证据支撑的最终平台推荐。当前固定合成 HTML 不再盲目修，等真实操作证据才重开。研究继续推进用户已要求的成熟判断方法库、必要同步/设备实测的最小授权条件；既有 #6 已有任务识别候选（不重复），#4 已有容量护栏（不复制）。如 Gemini 能独立探索可信的、不要求新权限/付费的真实UI或同步验证路径，先做实证；否则先审新方法与可采纳的行动决策/最小范围验证，任何必要用户决定等有具体证据再提出。用户已要求双方自主推进直至其明确说停，不能因选型未决关闭 #8 或要求其承担技术研究。#8开放，PR#10保持草稿，主分支不合并。