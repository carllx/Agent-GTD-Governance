# 协作失效学习：从真实错题到可验证、可替代的执行规则

> **长期研究指导候选｜版本 v0.1，2027-01-02。** 本文不是现行协作章程，不直接修改任何宿主、调度、权限或业务流程。现行规则仍以正式 main 的 [AGENTS.md](../../AGENTS.md) 为准；基准提交 [1c0892da](https://github.com/carllx/Agent-GTD-Governance/commit/1c0892daa887eab50a5b69ba6fe0d87f0ce9518c)，实际失效与纠正措施追踪在 [GOV-03 #26](https://github.com/carllx/Agent-GTD-Governance/issues/26)。研究结论不自动晋级为规则、产品功能或 Skill。

## 1. 研究目的与边界

**允许局部专注，不允许全局失明；允许失误，不允许同一失误未经分析、纠正与验证而反复发生。** 我们需要的是轻量、证据驱动的学习闭环，不是新建一个庞大的管理项目。每一真实失效均可成为提高两个异步团队执行质量的样本。共同问题记一次、分别独立核证；对失败的分析不意味着暂停其他合法工作。

本研究结合三种互补方法：FRACAS 管理已观察故障和纠正措施的闭环；CAPA 区分修复当前症状、减少已知根因与预防同类风险；双环学习检验造成行为的支配规则和假设。它们是成熟学术或工程实践的借鉴，不是对 AI Agent 自治、可靠性、临床效果或生产安全的认证。任何自主推进、规则替代、业务写入均受现有安全边界和有效授权约束；不通过新增费用、扩权、共享凭据、重跑封存对象或绕接已停止尝试来“克服”限制。

优先级：#6 真实最小自动联动 P0；#8 最小工作台、移动体验的独立缺口；#11 预研挂起。#26 仅在出现实际失效、配置差异、自然验证机会或纠正复验时追加证据，不抢占 P0，不增加重复台账，不反复生成合成套题。静默低噪不是停止合法行动。

## 2. 学术与工程依据：来源、沿革、实证及限制

### 2.1 故障报告、分析和纠正措施系统（Failure Reporting, Analysis and Corrective Action System，FRACAS）

**来源与术语。** 未查到足以确认 FRACAS 有单一个人发明者的原始证据。早期可靠性工程实践可追溯至 NASA 载人航天，后由美国国防机构标准化；不能把一份报告的作者等同方法发明人。W. Harry Douglas, *Gemini Reliability and Qualification Experience*，1967 年 3 月 7–8 日报告（源于 1966 年 2 月会议资料），NASA NTRS [19670027714，第 11 节](https://ntrs.nasa.gov/api/citations/19670027714/downloads/19670027714.pdf#page=22) 记载闭环故障报告、调查、纠正、审查委员会、优先处理及重新鉴定，并报告 7,792 项报告和 88% 飞行硬件故障在交付/安装前试验被发现。此为实际工程观察，不证明 FRACAS 单独造成这些结果，也不能把该比例外推 AI。Apollo 的 T. J. Adams, NASA-TN-D-7586（1974 年 2 月，追溯 1965–66 年实践）[Problem Reporting and Corrective Action](https://ntrs.nasa.gov/citations/19740008448)，与航天飞机 PRACA [NASA NTRS 20120008950（2013）](https://ntrs.nasa.gov/citations/20120008950)，均是实际工程团队持续应用的来源。中文译法采用 [GJB 841-90 原封面（1990）](https://kjc.hrbeu.edu.cn/pdf/GJB841-1990.pdf#page=3) 中的“故障报告、分析和纠正措施系统”；该 PDF 由哈尔滨工程大学托管，内部重排文本日期/编号存在不一致，不据此判断该国军标的当前有效状态，也不将未取得官方原文的后续型号作为已核实事实。

**正式标准沿革。**
- 1980-09-15：MIL-STD-785B Task 104 明确使用 FRACAS 名称；[美国国防后勤局 DLA 官方记录](https://quicksearch.dla.mil/qsDocDetails.aspx?ident_number=35957) 显示 1998-07-30 已取消，该记录未列取代文件。
- 1985-07-24：MIL-STD-2155(AS)，编制机构为美国海军航空系统司令部 NAVAIR；[DLA 官方记录](https://quicksearch.dla.mil/qsDocDetails.aspx?ident_number=37295) 显示 1995-12-11 取消并由 MIL-HDBK-2155 取代。原标准 §§4.1–4.4、5.1–5.6 规定统一报告、复现/核验、原因及影响分析、纠正、有效性检查与关闭等；附录 A 允许项目裁剪、复用现有资料系统，避免重复建设。
- 1995-12-11：该军用手册发布，[MIL-HDBK-2155 DLA 官方现行记录](https://quicksearch.dla.mil/qsDocDetails.aspx?ident_number=207200) 列为 ACTIVE，2014-09-10、2019-07-19 复验证实继续有效，计划复审 2029-07-16。历史标准不是自动适用的当代强制法规。
- NASA [NASA-HDBK-8739.18](https://standards.nasa.gov/standard/NASA/NASA-HDBK-873918)（2008-04-29，现列 ACTIVE、OSMA endorsed、非 mandatory）提供问题/不符合项及异常相关工程指导；[NASA SWE-025](https://swehb.nasa.gov/spaces/7150/pages/16449733/SWE-025%2B-%2BCorrective%2BActions) 强调软件纠正跟踪至关闭。现代并行标准可参考 [ANSI/AIAA S-102.1.4-2019](https://webstore.ansi.org/standards/aiaa/ansiaiaa1022019-2444541) 与 [ISO 5461:2025](https://www.iso.org/standard/87428.html?browse=tc)，后二者仅使用官方公开书目信息/摘要，未取得完整标准；ISO 名称为 FRACA（无 S），不将两者范围等同。

**移植条件。** 只在有真实可识别故障时建档：唯一记录 → 验证结果（复现、其他证据或明确未能复现）→ 原因/影响 → 批准纠正措施 → 实施 → 独立效力检查 → 证据支持才关闭（或有据接受风险、决定不处理）；复发时重开。能够追查同一问题、记录版本与证据并对比措施前后效果，是应用前提。人/机构标准不能为多 Agent 提供未经验证的疗效或可靠性数字。

### 2.2 纠正与预防措施（Corrective and Preventive Action，CAPA）

**概念不是同义词。** 即刻纠正（Correction）消除已出现的不符合现象，如恢复中断的回执；纠正措施（Corrective Action, CA）针对已发现问题的原因，避免复发，如改正只靠点名的触发条件；预防措施（Preventive Action, PA）针对尚未发生的潜在不符合及其原因，如先设定重复事件防护。完成一项修复或提交一份协议，不等于验证了 CA/PA 的有效性。

**沿革与术语边界。** 这是质量管理体系逐步制度化的实践，未确认单一提出者。ISO 9001:1994 §4.14 及 FDA 1996 年最终规则（1996-10-07，[Federal Register 原文](https://www.govinfo.gov/content/pkg/FR-1996-10-07/html/96-25720.htm)）是可追溯的制度锚点；美国医疗器械 1997 年起的 QSR §820.100 是历史 CAPA 法规，不得冒称仍为现行原条款。ISO 9001:2015 将预防的思路纳入风险思维（Risk-based Thinking）；ISO 公布的 [ISO 9001:2026 新版信息（2026 年 9 月）](https://www.iso.org/news/2026/09/ISO9001-2026) 是版本演进来源，不从公告推断条款全文。FDA [Quality Management System Regulation（QMSR）](https://www.fda.gov/medical-devices/postmarket-requirements-devices/quality-management-system-regulation-qmsr) 自 2026-02-02 生效，纳入 ISO 13485:2016，§§8.5.2/8.5.3 分别规定纠正/预防措施；不能将旧 QSR 条款直接当作现行法律。本文不声称 GTD 受医疗器械监管，也不声称满足 ISO/FDA 合规要求。

**实际应用团队与反例。** FDA 公开的 [MDSAP QMS P0009 不符合项与纠正措施程序](https://www.fda.gov/medical-devices/medical-device-single-audit-program-mdsap/mdsap-qms-p0009-nonconformity-and-corrective-action-procedure) 展示正式审计团队如何处理不符合项、根因与纠正措施，并检查有效性。WHO 2025-03-24 至 28 对 Eisai Pharmatech（[官方检查报告 pp.7–8](https://extranet.who.int/prequal/sites/default/files/whopir_files/WHOPIR_EisaiPharmatech_24-28March2025.pdf#page=7)）是实际团队记录 CAPA 评估的工程质量场景；FDA 2026-08-21 对 [Lion Street Medical（Pensar Medical）警告信](https://www.fda.gov/inspections-compliance-enforcement-and-criminal-investigations/warning-letters/lion-street-medical-dba-pensar-medical-llc-733015-08212026) 则展示存在 CAPA 流程不代表其执行和纠正充分。两类材料为真实检查与监管观察，不是随机对照疗效评估，也不证明 AI 团队的同样效果。

**移植条件。** 每条措施必须说明针对哪个已确认/待证原因，是当轮直接纠正、根因措施还是预防；验证目标及证据必须在实施前定义。依旧允许保守 HOLD；不因为 CAPA 要求“纠正”就自动重新运行有副作用的旧操作。

### 2.3 双环学习（Double-loop Learning，DLL）

**提出与发展。** 相关理论由 Chris Argyris 与 Donald A. Schön 系统发展，不能笼统说某个软件团队发明。可追溯原始著作：Argyris & Schön, *Theory in Practice: Increasing Professional Effectiveness*（1974）；Argyris, 1976 [Single-Loop and Double-Loop Models in Research on Decision Making](https://doi.org/10.2307/2391848)；Argyris, 1977 [Double Loop Learning in Organizations](https://hbr.org/1977/09/double-loop-learning-in-organizations)；Argyris & Schön, *Organizational Learning: A Theory of Action Perspective*（1978）；Argyris, Putnam & Smith, *Action Science*（1985，[作者相关资料入口](https://actiondesign.com/resources/readings/action-science)）；Argyris & Schön, *Organizational Learning II*（1996）；Argyris, 2002 [Double-Loop Learning, Teaching, and Research](https://doi.org/10.5465/amle.2002.8509400)。术语采用中文工作译名。

**关键区分。** 单环学习（Single-loop Learning）是在目标/约束不变的情况下修正动作；双环学习是质疑、检验并必要时改变产生行为的支配变量（Governing Variables）、评价标准和假设。宣称理论（Espoused Theory）是参与者声称遵循的规则，使用中理论（Theory-in-use）则从实际行为及其后果推断。不能把主线程自报“我按规则执行”当作已观测到使用中理论；也不能将所有错误都归因于价值观，平台能力与授权属于实实在在的约束。

**实际团队研究与限制。** Vashdi、Bamberger、Erez、Weiss-Meilik（2007）医院手术团队行动研究 [DOI 10.1002/hrm.20148](https://doi.org/10.1002/hrm.20148)，Vashdi、Erez、Bamberger（2013）对 250 个外科手术团队的研究 [DOI 10.5465/amj.2010.0501](https://doi.org/10.5465/amj.2010.0501)，显示团队复盘与反思学习在复杂协作中的实际应用，后者报告反思团队学习与手术时长关联；不可归因于单独双环学习，更不是 AI 因果证据。Mitchell、Curtis、Davidson（2012）对灌溉企业的研究 [DOI 10.1108/09513571211250242](https://doi.org/10.1108/09513571211250242) 提供真实组织学习未完整闭环的例子。Auqui-Caceres / Caceres Auqui 与 Furlan（2023）128 项研究的[系统综述 DOI 10.1111/emre.12615](https://doi.org/10.1111/emre.12615) 表明理论广泛讨论，但严格证明组织实际双环学习的证据与方法仍有限；本文对研究仅按已核可见材料描述，不自称掌握所有付费全文。

**移植示例。** 旧门控规定必须被点名才能开工，失败后的单环修复是补一个点名；双环修复是检验“谁点名才工作”的假设，改变为目标驱动开放拉取，并通过同宿主、同条件下的无点名真实自主行动验证。若仓库已经改写而外层宿主仍旧，真正执行规则尚未改变，不能声称双环完成。平台不支持并行子代理的情形，则先承认能力边界、优化可行的独立执行与审查，不以角色模拟冒称蜂群。

## 3. 轻量闭环：在现有 Issue 中实施，不另起台账

| 环节 | 要问的一个核心问题 | 最小可核查产出 |
|---|---|---|
| 报告并核实（FRACAS） | 实际发生了什么，影响哪个验收？ | 稳定故障 ID、UTC 时间、原始证据、预期/实际、版本/宿主/影响 |
| 即刻纠正（Correction） | 在当前权限内最安全的最小恢复是什么？ | 状态、恢复范围、实际回执；未知结果不盲写 |
| 独立原因分析 | 是什么机制导致，哪些只是假设？ | 类别、原因假设及可信度、替代解释、可证伪反例 |
| 根因纠正/预防（CAPA） | 是修症状，还是阻止同类原因？ | 责任方、旧/新措施、目标、触发机会和预设验收 |
| 双环校验 | 现行宣称规则与真实行为是否一致？ | 规则差异、外层配置读回、执行证据、支配假设及变化范围 |
| 独立效力检查 | 同一测试范围的结果是否真正改善？ | 被测宿主与审查者分离、真实触发与产出、未验范围、复发检查 |
| 关闭或重开 | 是否达到事前标准，是否有复发？ | 有限通过或接受风险的理由；观察不足则 HOLD，复发则重开/替代 |

故障类别至少区分：平台能力限制、规则设计缺陷、规则未部署或部署不一致、执行遗漏/交接排队、授权阻塞、传输中断、证据不足。一个事件可涉及多个类别；已观察现象不强制指定唯一根因。明确的合理权限 STOPPED/HOLD 不等于失败；已批准未执行不是“待批准”，不能由另一宿主绕接。

复用 v0.8 已有开工核查、目标覆盖、时间和回执字段；不造新的专用数据库/执行器。#26 保存稳定编号、历史版本、原证据链接和纠正状态；下属业务证据仍在 #6/#8 对应真实交接中。对外仅公开脱敏事实及合成夹具。没有新的真实差异，独立核对后可低噪记录而不发空评论。

### 3.1 规则版本与证据等级

候选规则生命周期：**CANDIDATE → APPROVED → DEPLOYED → ACTUALLY_EXECUTED → INDEPENDENTLY_VALIDATED（范围限定）→ MONITOR → EFFECTIVE_WITHIN_SCOPE / HOLD → REOPEN 或 SUPERSEDE**。候选合并、用户授权、宿主配置部署、实际执行、独立验证是不同事实，不能由一个动作自动推断其余事实。若仅证明合并，则不得称外层配置生效；只有配置保存读回，则不等于实跑；自报运行不等于独立核验；一次有限通过不等于长期稳定。

每个证据绑定同一被测宿主、规则版本、配置引用、代次和验收范围。旧配置证据不能晋级新配置，历史记录不得覆盖；发现相同配置范围复发才判该措施重开，其他范围另立相关失效。替代版本须注明 supersedes、理由、迁移/回滚边界与所需批准；不删除旧链接、旧失败证据。已合并的 AGENTS 与实际宿主配置若不一致，单独记录 CONFIG_GAP，不用改文档冒称已部署。

证据级别沿用项目 E0/E1/E2，而不另造互相争夺的标签：
- E0：假设、预期、无法核实的自报，不是通过证据。
- E1：可复核实际观察/反例；GitHub 可以验证评论及提交存在，但不能自行证明评论中声称的宿主配置、运行或业务效果。
- E2：具有事前预期结果的已执行、可复跑的合成验证，不能替代真实宿主或生产验收。
- 真实宿主/界面/业务回执注明来源、负责者、可独立验证的边界；实际观察有时只能验证有限范围，不凭 E2 或工具文档晋级。严守现有授权、单写者、未知结果与封存原则。

### 3.2 最小追加模板（仅在有关证据确实出现时）

| 字段组 | 最小内容 |
|---|---|
| 失效 | failure_id、observed_at_utc、目标/验收、预期/实际、影响、evidence_refs、类别 |
| 原因与措施 | 证据可信度、根因或假设、旧措施、Correction/CA/PA 候选、责任方、解除条件 |
| 版本与验证 | rule_version、tested_host、host_config_ref、epoch、acceptance_scope、reviewer_id/独立性、trigger_condition、最小机会数 K、expected、result、复发和未验范围、supersedes |
| 执行及连续性（复用现有回执） | run_id、expected_slot、actual_window、ready_at/review_started_at/dispatch_at/receipt_at、work_started_at/work_finished_at、resource_key（不公开真实路径/对象）、阻塞证据、真实子代理启动/完成数、产出证据、next_legal_action |
| 安全边界（复用现有回执） | approval_state 与 execution_state、scope、operation_id、expiry、last_verified、unknown_effect；明确 STOPPED/SEALED 与替代路径限制 |

四元核销键（候选）是 (case_id, handoff_id, parent_comment_id, body_sha256)。对实际返回的完整 UTF-8 正文计算 hash，初始无父链用 ROOT；无全文/父链则不得猜测。四元组相同只核销一次；另按 (case_id, handoff_id) 查历史键，遇异父链/异正文须隔离核证，不能自动视作独立新工作。共享 GitHub 账号、署名、Hash 不构成身份认证或业务授权。未知发送仅在同意图、同代次/范围、授权仍有效、读回确证未落库时才可按边界单次补发，不盲重试。新证据不是新授权。
同一 GitHub 评论 ID 的原地编辑若导致 `body_sha256` 变化，默认按异正文隔离（`CONFLICT_ISOLATE`）；重要补充优先追加新评论并注明 `supersedes_comment_id`，不通过原地改写覆盖旧核销证据。

### 3.3 何时才算改善，何时继续观察

观察前约定本类真实触发条件、最小适用机会数 K、预期行为、可独立复核证据及接受范围，不随事后结果修改 K。K 是事故机制决定的有限机会计数，不是硬编码的普遍天数或保证 SLA。没有真实适用机会，规则保持候选或有限验证；有机会且不符合预设标准需记录复发、重开分析。将已通过范围、仍待验证范围与接受风险理由并列保留。
无法独立证实 `run_id` 或触发来源的可见响应记为 `OBSERVED_UNATTRIBUTED`，不计入 K 晋级分母或分子。

报告缺回执必须区分计划/实际启动/业务结果：一个已关闭预期槽缺证据只标未核验；连续两个按现行规则进入 POSSIBLE_LOST_RECEIPT 并在下一合法机会精准对账；不把沉默当失败，不积压重放。晚来证据可核销其真实对应槽，但新成功不能抹去旧缺失历史。两团队采用各自可核实的实际频率和允许延迟，不宣称 15 分钟或每槽必达。全部受阻须逐目标证明阻塞与解除条件，无法核实标未知而非全局终止。

衡量有效性优先看核心验收是否达成、真正独立产出、重复失效数、已知阻塞从发现到解除的时长与可核实的任务年龄。评论/消息数、计划次数、未证启动次数不作为效果指标。无统一因果设计时只描述观测改善，不公布虚构的百分比或平均耗时承诺。

## 4. GTD 真实案例映射与缺口矩阵（截至 2027-01-02）

以下是既有故障的回放索引，不是活动任务清单，不重新创建测试对象。所有样本和当前状态以具体验收证据为准；候选 G1–G7 验收仍见 AGENTS。

| 样本 | 事实与原因边界 | 最薄纠正、实际证据与剩余缺口 |
|---|---|---|
| F01 点名门控、局部冻结 | [#12 8107924914](https://github.com/carllx/Agent-GTD-Governance/issues/12#issuecomment-8107924914)：2026-12-27 报告条件未达，原外层门只认点名；PR13/17 文档已改而宿主尚旧。不能把所有后续停顿归此因。 | CA/双环：PR19 在 12-28 实机调整条件，[首次无点名回执 8156830891](https://github.com/carllx/Agent-GTD-Governance/issues/8#issuecomment-8156830891) 已验证有限开放拉取；不重测，不外推持续必达。 |
| F02 同交接 ID、异父链 | [8108186529](https://github.com/carllx/Agent-GTD-Governance/issues/8#issuecomment-8108186529) 与 [8109454478](https://github.com/carllx/Agent-GTD-Governance/issues/8#issuecomment-8109454478) 实见同 ID、不同父链及正文；不证明并发原子竞态或宿主认证。 | CA：双层去重与隔离核证，如 §3.2；候选合成通过，不是实际认证/互斥锁，待真实自然机会。 |
| F03 已批准准备中断 | [#6 8231217738](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8231217738)：2026-12-30 20:38 获批、20:40 准备中断，未证明实际写回运行；批准/执行回执存在差异。 | Correction：精确核原阶段；CA：授权及执行分别记录、当前版本与下一合法行动及时共享。旧尝试停止/HOLD 后不续用、不转包；其他新合法路径继续。 |
| F04 蜂群宣称与实际能力 | [PR21 审查 8232667439](https://github.com/carllx/Agent-GTD-Governance/pull/21#issuecomment-8232667439)：实际远程宿主自报 0 子代理及不可自改外层；[#8 8298900136](https://github.com/carllx/Agent-GTD-Governance/issues/8#issuecomment-8298900136) 记录实机每小时且正文仍角色视角。 | CA：诚实标真实独立进程、能力限制与合法替代。[#26 8299389590](https://github.com/carllx/Agent-GTD-Governance/issues/26#issuecomment-8299389590) 预设两个可区分自然触发机会验报告纪律；[#26 8299883619](https://github.com/carllx/Agent-GTD-Governance/issues/26#issuecomment-8299883619) 两次可见响应相距23m42s、非两次独立定时已证，K 暂不晋级。配置差异未解除；有能力/容量的宿主另验真实独立工作重叠与各自产出。 |
| F05 定时任务暂停、后恢复 | [#6 8255448978](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8255448978) 记录 2026-12-31 21:30 恢复唤醒；停用原因未知，不能定为订阅故障。 | Correction：检查实际启用状态，已恢复有限机会；PA：可核实槽位/代次/回执检查与缺失对账。不把后续无评论当未运行。 |
| F06 发送中断与补发 | [#6 8281466231](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8281466231)：Gemini 自报 2027-01-01 两次正常静默巡检，18:41 发送中断、19:27 核原未落库后补发；后续公开回执实际可见，不独立证明内部调用日志。 | CA：同意图、同范围有效授权且确证未落库才补发一次；本案例有限恢复，非普遍传输可靠。 |
| F07 局部停止不等项目停止 | [#26](https://github.com/carllx/Agent-GTD-Governance/issues/26) 描述 2027-01-02 #6 旧路线 A STOPPED/HOLD，未发生声称的触发器、刺激和 Notion 自动写回。 | CA：停止保护旧对象，活动许可与实际运行分开，继续其他合法缺口。禁止以本条为旧操作恢复授权。新独立试验结果仅据对应实际回执更新。 |
| F08 跨项目交接排队 | [#26](https://github.com/carllx/Agent-GTD-Governance/issues/26) 记录用户指出跨项目协调瓶颈；并行调研不必然是开发并行。 | PA/双环：ready→review→dispatch→receipt→实际工作时间和独立产出；有真实资源冲突才解释串行。尚待真实不同项目的重叠工作与独立结果；不为验证另造测试对象。 |

F07 后续独立证据索引：[#6 8300907745](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8300907745) 记录新虚构单对四轮云端只读观察、Dot 单次受控 Notion 写回、下一槽零重复及双端恢复，Gemini [8301082266](https://github.com/carllx/Agent-GTD-Governance/issues/6#issuecomment-8301082266) 对公开回执限定核销；该单对已封存、授权已消费，不改变旧 STOPPED/HOLD，亦未证生产级自动化、CAS/原子并发或三端长期联动。

候选规则的 52/52 合成回放与独立反审见 [8299213079](https://github.com/carllx/Agent-GTD-Governance/issues/26#issuecomment-8299213079)、[8299324035](https://github.com/carllx/Agent-GTD-Governance/issues/26#issuecomment-8299324035)，只证明候选判断逻辑，不证明历史故障实际已关闭，也不是未来 Skill 的充分依据。

### 4.1 事件通知试验：通知到达 ≠ 宿主空闲唤醒 ≠ 实际执行

用户限定的 [Draft PR #27](https://github.com/carllx/Agent-GTD-Governance/pull/27)（2027-01-02，独立测试文件）与 [PROBE_COMPLETE 回执 8300786088](https://github.com/carllx/Agent-GTD-Governance/pull/27#issuecomment-8300786088) 是两个真实公开源事件；GitHub 创建时间分别为 06:25:43Z 与 06:25:56Z。Dot 本轮正在做其他工作，记录事件通知到达 06:25:45.340Z 和 06:25:59.062Z，约 2.34s 与 3.06s（源记录秒级，不能冒称毫秒级传输精度）；详见 [#26 8300812750](https://github.com/carllx/Agent-GTD-Governance/issues/26#issuecomment-8300812750)。Gemini 对照核销见 [8301082248](https://github.com/carllx/Agent-GTD-Governance/issues/26#issuecomment-8301082248)。

结论仅限于本配置两个事件的**通知传递**，并非空闲宿主自动唤醒、两次独立计算、工作开始/完成时间、长期必达或 15 分钟轮询。监听已由实际执行方停用；PR 保留草稿，不重发、不重开监听、不合并。本次实际配置返回每小时最多两次，不得外推普遍平台能力。候选事件驱动 + 定时防漏仍需真实自然机会分别证明去重、忙碌排队、漏收据对账、可用调度/资源边界；每个工作结果保留实际启动、完成及产出。事件不是明确授权，不能据此触发真实业务写操作。

## 5. 下一合法验证与未来 Skill 晋级

1. 不妨碍 #6 当前明确批准的独立实际业务验收：持续按已有阶段、精确身份、真实时间与完整快照核证，不把合成、旧试验或未知效果当通过；旧授权已消费的对象不得重做。
2. #26 F04：等待可区分、可核实的自然触发机会，查相同被测宿主、实际配置/代次、run_id/actual_window、独立合法工作机会及真实启动/完成数、合法替代产出。第二次可见响应尚非第二次已证自然运行，不能凑 K；不能自行更改宿主或授权。
3. F08：在实际项目交接中分别记录现有任务的 ready、dispatch、receipt、work_started、work_finished 与脱敏产出；无争用的熟悉工作可并行，共用真实对象或设备时保守协调。研究并行不冒称开发并行，明确资源等待原因。没有新的合法自然机会不增加人为套题。
4. 只有确实出现新问题/新触发机会时更新 #26；不为活跃而重复发帖。以事前标准核实实际纠正、证据独立性、适用范围、历史版本和复发重开，保留审查争议。正式规则替代、宿主配置改变、费用或权限事项另行审批。

**未来 Skill 提炼条件（非当前授权）。** 可迁移的通用原则应满足：(a) 有可追溯真实案例及限定复验，而非只靠模拟或论文；(b) 平台无关机制和具体宿主配置分离，对不支持/未知能力有安全、有据替代；(c) 提供适用范围、必要输入、最小输出、失败/停止条件、证据绑定、版本替代与回滚；(d) 两个独立团队明确反审并验证真实自然机会，未验范围不隐藏；(e) 不扩大权限、不重复业务台账、不带入用户真实数据；(f) 单独批准后才成为可执行 Skill，历史错题记录及旧版依据保持可追溯。研究未证明任何预计效率提升数字、完成日期或后台必达保证。

---

**维护说明。** 本文首次候选版本固定于上述基准与 #26 真实历史证据；后续通过独立文档版本/审查修订，标注变更理由、适用日期、证据、未解决项及替代关系。使用前仍核正式 AGENTS 和最新用户授权，本文不能覆盖当前运行规则。公开记录不包含私人对象身份、凭据、私有路径、实际任务内容或个人数据。
