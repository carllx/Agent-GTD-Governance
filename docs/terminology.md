# GTD 专业术语与原始参考文献（候选 v0.1）

此表是术语和来源的索引，不是选型或执行指令；Todoist、TickTick 等厂商链接仅用于核实原义与历史测试证据，并不构成当前选型。现行方向与授权以 [AGENTS.md](../AGENTS.md) 为准。项目正文为简体中文。方法术语首次使用中文＋英文，机器字段保持原样。下列中文是本项目**暂定工作译名**，有正式中译本或行业标准时优先核对；不将工作译名冒充作者原译。保留专业原义，避免将管理理论、工具字段、AI 代理规则混为一谈。

| 中文工作译名 | 英文原词 | 含义及边界 | 原始依据 |
|---|---|---|---|
| 搞定／无压工作方法（GTD） | Getting Things Done | David Allen 的个人工作流管理体系，不等于任务软件或四象限本身 | David Allen, *Getting Things Done: The Art of Stress-Free Productivity*；[官方五步骤](https://gettingthingsdone.com/what-is-gtd/) |
| 收集 | Capture | 将引发注意的事项放入可信收集箱；不是直接全部建任务 | [GTD 官方](https://gettingthingsdone.com/what-is-gtd/) |
| 澄清 | Clarify | 决定是什么、是否可行动、下一步是什么 | [GTD 官方](https://gettingthingsdone.com/what-is-gtd/) |
| 组织 | Organize | 把澄清后的结果放入适当清单及位置 | [GTD 官方](https://gettingthingsdone.com/what-is-gtd/) |
| 反思／回顾 | Reflect | 定期检查清单、项目及承诺，使系统可信 | [GTD 官方](https://gettingthingsdone.com/what-is-gtd/) |
| 执行／投入行动 | Engage | 在情境、可用时间、精力及优先级约束下选择恰当行动 | [GTD 原作者机构资料](https://gettingthingsdone.com/2023/01/choosing-what-to-do/) |
| 下一行动 | Next Action | 使结果向前推进的具体可执行行动，不是模糊项目名 | David Allen 原著及 [GTD 官方](https://gettingthingsdone.com/what-is-gtd/) |
| 项目 | Project | GTD 中需要不止一个行动步骤的结果；不等于软件列表或文件夹 | David Allen 原著 |
| 等待事项 | Waiting For | 依赖他人或等待外部结果而需跟进的事项；不等于完成 | David Allen 原著；[周回顾清单](https://gettingthingsdone.com/wp-content/uploads/2016/04/GTD-WeeklyReview.pdf) |
| 将来／也许 | Someday/Maybe | 尚未承诺执行、保留供未来复核的可能性 | 同上 |
| 周回顾 | Weekly Review | 定期收集遗漏、检查日历、清单、等待及项目下一行动，非机械逾期清理 | [GTD Weekly Review 官方清单](https://gettingthingsdone.com/wp-content/uploads/2016/04/GTD-WeeklyReview.pdf) |
| 情境 | Context | 开始行动所需环境、工具等条件；不等于项目分类 | [选择行动的官方说明](https://gettingthingsdone.com/2023/01/choosing-what-to-do/) |
| 重要性／紧迫性 | Importance / Urgency | 重要性涉及目标和价值；紧迫性涉及时间压力，二者不能混同 | FranklinCovey [Time Matrix](https://www.franklincovey.com/blog/manage-your-time-and-energy-effectively/)；Stephen R. Covey 等，*First Things First* |
| 四象限／时间管理矩阵 | Eisenhower Matrix / Time Matrix | 两维判断工具；后者为 FranklinCovey 使用的名称。项目级拖移及自动计算阈值是本项目待验证的应用设计，不是原理论的必然结论 | 同上；[TickTick 实际矩阵规则](https://help.ticktick.com/articles/7055782040439881728) |
| 时间块规划 | Time Blocking | 将实际工作与承诺映射至特定可用时间块，并按变化重排；不等于硬性截止 | Cal Newport [Time-Block Planner 原始介绍](https://www.timeblockplanner.com/) |
| 实施意图 | Implementation Intentions | “如果出现某情境，就执行某行动”的具体计划；不能替代所有优先级和排期 | Gollwitzer 与 Sheeran（2006），[元分析 DOI](https://doi.org/10.1016/S0065-2601(06)38002-1) |
| 工作分解结构 | Work Breakdown Structure (WBS) | 按成果和可管理的组成部分分解项目；不要求个人每个任务都有复杂层级 | [NASA Technical Planning](https://www.nasa.gov/reference/6-1-technical-planning/) |
| 甘特图 | Gantt Chart | 时间条表达活动计划及关系；项目汇总条不等于执行资源，拖动规则需明确 | [NASA 技术规划](https://www.nasa.gov/reference/6-1-technical-planning/)；[PMI 排程文献](https://www.pmi.org/learning/library/scheduling-resource-leveling-project-progression-8006) |
| 前置依赖 | Dependency / Predecessor | 活动间先后或约束关系；不得自动假设所有子任务顺序执行 | 同上 |
| 关键路径法 | Critical Path Method (CPM) | 通过活动网络及历时确定限制完成时间的路径；共享资源可导致不同实际排程 | 同上 |
| 总时差 | Total Float | 在特定网络和边界假设下活动允许延迟的时间；不是实际可用空闲时间 | 同上 |
| 资源平衡 | Resource Leveling | 在可用资源约束下调整排程，不等于无限分配工作 | [PMI 排程文献](https://www.pmi.org/learning/library/scheduling-resource-leveling-project-progression-8006) |
| 硬截止／计划执行日期 | Hard Deadline / Planned Date | 前者是不可擅自移动的真实约束，后者是可建议调整的计划；厂商 API 语义各异 | [Todoist API](https://developer.todoist.com/api/v1/)；本项目候选应用定义 |
| 人工覆盖 | Human Override | 用户对 Agent 建议或规划的明确调整；应记录并在后续评审尊重 | 本项目实践设计，非 GTD 原著术语 |
| 事实单一来源 | Single Source of Truth (SSOT) | 对每类对象明确唯一可信业务记录，视图不复制源任务 | 本项目架构工作定义 |
| 看板视图 | Kanban Board / Board View | 用分组卡片可视化状态、流动与工作负荷；产品的“Board”功能不自动等同完整 Kanban 方法 | [Kanban Guide](https://kanbanguides.org/)；具体产品官方文档 |
| 议题路由／范围锁定／证据门禁 | Issue Router / Scope Lock / Evidence Gate | 本仓协议工作名，非 GTD 术语 | 第二轮候选协议 |
| 幂等／比较并交换／租约 | Idempotency / Compare-and-Swap (CAS) / Lease | 分别涉及重复请求、原子版本条件及有限所有权时间。先读后写不能冒称 CAS | 接口官方文档和第二轮候选协议 |

## 协作与会议机制（候选方法来源，不是必须举行的会议清单）

| 中文工作译名 | 英文原词 | 含义与本项目适用边界 | 原始依据 |
|---|---|---|---|
| 会议科学 | Science of Workplace Meetings | 会前准备、会中高价值交流、会后责任与行动；不是每轮强行会议 | Mroz等（2018）[会议科学综述](https://doi.org/10.1177/0963721418776307) |
| 双钻模型 | Double Diamond | 探索与定义、发展与交付之间发散和收敛；不是必须顺序执行的瀑布 | [Design Council 官方](https://www.designcouncil.org.uk/resources/the-double-diamond/) |
| 名义群体法／发言阻塞 | Nominal Group Technique / Production Blocking | 独立产出、交换、澄清与排序；讨论等待可能干扰创意，投票不等于事实验证 | [Delbecq与Van de Ven（1971）](https://doi.org/10.1177/002188637100700404)；[Diehl与Stroebe（1987）](https://doi.org/10.1037/0022-3514.53.3.497) |
| 隐藏信息分布 | Hidden Profile | 群体易重复共有信息，遗漏独特信息；本项目要求交换证据差异而非一律反对 | [Stasser与Titus（1985）](https://doi.org/10.1037/0022-3514.48.6.1467) |
| 事前失败推演／前瞻性回顾 | Premortem / Prospective Hindsight | 将假设失败的原因转成可验证风险；推测不是已发生的事实 | [Klein（2007）](https://hbr.org/2007/09/performing-a-project-premortem)；[Mitchell等（1989）](https://doi.org/10.1002/bdm.3960020103) |
| 正式检视 | Formal Inspection | 独立准备、查错、修复及复验；不把代码阅读当运行通过 | [Fagan（1976）](https://doi.org/10.1147/sj.153.0182) |
| 需求追溯矩阵 | Requirements Traceability Matrix (RTM) | 需求→设计/实现→验收证据；不是重复业务数据库 | [NASA 系统工程手册附录](https://www.nasa.gov/reference/system-engineering-handbook-appendix/) |
| 产品目标／完成定义 | Product Goal / Definition of Done | 围绕目标选择工作，共用验收而非活动次数 | [Scrum Guide](https://scrumguides.org/scrum-guide.html) |
| 开放拉取／在制品／工作项年龄 | Pull / WIP / Work Item Age | 容量允许时拉取工作，控制并行负担，及时查长期停滞；不设置无证据硬阈值 | [Kanban Guide](https://kanbanguides.org/) |
| 行动后复盘 | After-Action Review (AAR) / Debrief | 比较预期和实际，找到可修原因并复验；46样本、2136参与者，平均约25%有效性提升属于人类研究，不外推AI | [Tannenbaum与Cerasoli（2013）](https://doi.org/10.1177/0018720812448394) |
| 真实异议／魔鬼代言人 | Authentic Dissent / Devil's Advocacy | 真实独立异议与指定扮演反方不同；先独立结论、不强行反对，模拟不冒充独立审查 | [Nemeth、Brown与Rogers（2001）](https://doi.org/10.1002/ejsp.58) |
| 议题式信息系统／设计理据 | Issue-Based Information System (IBIS) / Design Rationale | 复杂分歧追踪问题、备选、正反论据、决策；轻量同Issue记录，工业现场应用不证明绩效提升 | [Conklin与Begeman（1988）](https://doi.org/10.1145/58566.59297)；[工业试验（1991）](https://doi.org/10.1080/07370024.1991.9667172) |
| 过程调节 | Process Regulation | 主持人设置/调整目标、理解问题、寻求反馈与管理讨论；实际软件设计团队的观察关联不是因果 | [Sonnentag（2001）](https://doi.org/10.1037/1089-2699.5.1.3) |
| 异步开放拉取／蜂群／轻量范围声明 | Asynchronous Open Pull / Swarm / Claim Hint | 本项目工作模式，两个独立团队不同频率并行，有证据再反审；蜂群指有界真实子代理协作，声明非锁/授权/宿主认证，非上述文献直接验证的AI协议 | 本项目候选协议，借鉴但不冒称等同成熟算法 |

## 研究证据边界
- [Aeon 等 2021 时间管理元分析](https://doi.org/10.1371/journal.pone.0245066) 提供时间管理与表现、幸福感等关系的综合研究；不证明特定 GTD 算法或 AI 自动调整具有同等因果效果。
- [Todoist 实际 AI 任务整理案例](https://www.todoist.com/inspiration/turn-scattered-feedback-into-tasks)、[任务分派及成果核验案例](https://www.todoist.com/inspiration/delegate-work-to-translators) 为厂商披露实施者做法，不是独立成效评估。借鉴方法而不将其推广为所有用户有效的规律。
- 后续补充经核实的原著书目、正式中译本页码、来源版本及具体规则。不因名词热度替代实际试验；Agent 规则、指标阈值、UI 拖移语义保持候选直到独立验证。
