# 历史记录：第二轮跨生态协作协议（已被现行入口替代）

> **仅历史证据，不是当前指令。** 下文反映项目启动阶段；其中的宿主能力、人工交接、`next_owner` 示例、冻结及停止描述均不能驱动现行研究。其中 `FIXTURE-RW-01` 的 48 小时、120 分钟等阈值仅为固定合成测试输入，非当前业务通则。当前规则、已批准决策、最新方向及暂停边界请先阅读 [AGENTS.md](../../AGENTS.md)，再核对应议题与实际证据。保留历史版本与夹具供复现，不将其与当前规则混同。

状态：提案，尚未采纳或强制执行。此处是共享研究框架，不是个人计划。以下为第二轮原始版本中文译稿；后续实验结果独立记录，避免将启动状态改写成现状。

## 共识与实质异议
- GitHub 管理方法与可追溯裁决；电子邮件及定时通知只作唤醒提示；任务、日历服务保有各自真实事实。
- 议题历史有价值但可编辑。PR、版本化产物及证据链接提供可审计性，不等于不可篡改。私有仓分支保护受套餐影响，作者不可批准自身 PR。两个生态可能使用同一 GitHub 账号，因此来源字段是来源声明，不构成加密身份认证。
- 原生宿主能力不对称。Dot 可以访问 GitHub 资源并订阅 PR 事件，不支持任意普通 Issue 评论订阅；Gemini 第一轮报告无原生 GitHub 访问，Google 文档规定无人值守检查与自定义应用写入限制。启动阶段人工触发交接是诚实的传输方式，尚未宣称自动跨宿主循环。此为历史报告，不覆盖后续测试。
- 静态 L0–L3 风险下限与独立的动态议题路由（Issue Router）防止自我降级。四字段范围锁定（Scope Lock）提前声明；扩界须单独获批。
- E0/E1/E2 只有在测试输入、预定判断标准（Test Oracle）、准确源码版本、执行命令和原始输出存在时才有意义。本地冒烟测试（Smoke Test）不等于独立或生产验证。L0 文档编辑需要相应事实与范围检查而非不相关 E2；机制语义须 E2，L2/L3 另须明确人工授权及后续真实集成测试。
- 议题顶部状态卡是投影。先读后补丁不能保证与任意外部客户的原子比较并交换（Compare-and-Swap，CAS）。初期由一名协调者同步依次接受状态转换；后续可用确定性归约器与记录账本持久化已接受状态、对账议题投影。工作流并发限制不能锁住浏览器/API 写入者。测试之前不得启动自主循环。

## 候选任务卡
```yaml
case_id: FIXTURE-RW-01
revision: 1
status: OPEN_REVIEW
round: 0
risk_floor: L1
proposal_owner: openai
next_owner: gemini
execution_sync: mechanism_only
goal: 审查容量冲突规则及其交接协议
allowed_paths:
  - docs/drafts/round-02.md
  - experiments/synthetic/FIXTURE-RW-01.json
out_of_scope:
  - 账号访问
  - 真实日历或任务改动
  - API 账单、自主外部派发
invariants:
  - 无私人数据
  - 不编造硬截止日
  - 未验证共识不能晋级规则
  - 机制裁决不等于外部执行
```

候选交接信封字段：case_id、base_version、handoff_id、actor_ecosystem、transport、parent_ref、input_digest、action、evidence_refs、next_single_action。唯一已接受的交接键防止重复状态转换。忽略己方确认回执（ACK）。收到候选不等于已接受状态；拒绝旧版本、错误负责人、乱序、越界。评论提交后、接受前发生中断时只恢复未接受的转换，禁止重复评论或已提交状态步骤。能力不可用或受阻时如实标记，禁止虚构成功。

DRAFT（草案）→ OPEN_REVIEW（开放评审）→ REVISING（修订）→ VERIFYING（验证）→ DECIDED（已裁决）；任意非终态可进入 BLOCKED（受阻）或 HUMAN_ARBITRATION（人工仲裁）。被冻结的议题仅凭人工决定或新验证证据恢复。连续三轮完整往返无新接受 E1/E2 时停止。一致意见若没有反例，须独立证伪；证据不足则冻结。议题中保留被拒绝或备选提案。

## FIXTURE-RW-01（合成夹具）
参见 JSON 夹具。需求 240 + 300 分钟，可用 360 分钟，缺口 180 分钟；不可拆分的 300 分钟任务无法放入 120/240 分钟窗口。候选选项：裁剪范围、申请延期（不能假定批准）、仅拆分可拆分任务，或重新安排真实可用连续窗口。不自动改日历。总容量充足不等于各自截止日前排期可行。

V1 同一固定版本与交接；V2 独立反驳自动延期或拆分；V3 修订并在新上下文复核；V4 重放重复、过期、错误负责人、乱序、中断、无证据冻结；V5 DECIDED 仅表示机制裁决（mechanism_only），不证明真实写入。

Dot 原启动阶段运行了小型临时单进程合成冒烟测试（五项容量及九项状态检测均通过）。当时未保存可重放测试框架，也未检验真实并发、CI、GitHub 交接、Gemini 工具、鉴权或真实任务/日历写入。不构成 E2 验收。原版本下一步为实现可重现测试，包含截止点容量、依赖、时区、不可拆分任务、缺失输入、重复或乱序事件等负面用例。

## 官方来源
- https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches
- https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/approving-a-pull-request-with-required-reviews
- https://docs.github.com/en/communities/moderating-comments-and-conversations/tracking-changes-in-a-comment
- https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency
- https://support.google.com/gemini/answer/17094507
- https://support.google.com/gemini/answer/17209137
- https://support.google.com/gemini/answer/17094710

原版本未决问题：是否批准范围、风险及 E2 区分？对方宿主能否独立处理同一准确版本？如何不暴露个人数据地测试单写者接受与中断恢复？
