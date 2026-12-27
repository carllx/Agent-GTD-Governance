# GTD-03｜选型决策备忘录（候选，供双方反方校对）

**当前不建议购买 TickTick Premium，不迁移现有真实任务；也不推荐 Notion 免费原生作为已满足要求的主方案。** 维持现有 Todoist/Google Calendar 工作不中断，但不把它认作核心交互已通过的最终选择。

| 路线 | 最重要的已证收益 | 致命缺口/代价 |
|---|---|---|
| Notion 免费原生 | 已建 17 条样板，层级/关系与多视图同源 | 用户已经亲眼否决双分组看板冒充真二维；原生 Calendar 同屏≠数据库事件双向；通知能力有限 |
| TickTick 免费 | 5条合成样板真二维拖任务/子任务及优先级回写通过 | 项目实体四象限未证；时间线、时段、原生 Google 双向均实测被付费门槛阻挡；旧 etag 仍成功写入 |
| TickTick Premium（不购买） | 可望解除三项套餐门槛 | 完整项目级、依赖、独立硬截止和双 Agent 安全均未知；付费不能先验解决结构缺口 |
| 现有事实源 + 轻薄视图（研究候选） | 保住已有真实数据及日历通知，视图无独立任务库、不重复录入 | 必须证明成熟组件/真实可交互界面、安全字段回写、项目及依赖语义、维护代价；若需新数据库或持续手工同步即淘汰 |

## 7日内最小无风险推进，不是七天后自动迁移
- 1–2日：双方独立查可复用且有实际采用的交互视图及数据契约；实证对照已有 Notion/TickTick 免费样板、现有 Todoist/Google 功能。只读官方资料和已有虚构记录；研究对照方案而非绑定工具。对 Premium 先证明独立硬截止/依赖、双 Agent 端到端安全是否有实际路径，不把厂商营销当通过。
- 3–4日：如有成熟轻薄路线，用固定五项目虚构夹具做最小可交互演示；相同 ID、真实 XY 项目/任务拖放、甘特排期与硬截止不混、依赖冲突可见。不得建立持久第二任务库；无证据即停止该候选，不停止其他主线研究。
- 5–6日：用当前已建空白测试日历及合成任务验证可用、另获必要权限的实际同步方案；同 ID 时间往返/冲突/取消/手机与 Mac 实际通知；免费 TickTick 原生联动阻塞先记实，不付费、不绕限制。Google Tasks 独立 deadline 不是跨系统通知桥接的保证，不做第三份镜像。
- 7日：双方合并实测矩阵、实际日常操作成本、通知和失败恢复记录，给用户可采纳的推荐和必要取舍。如果任一关键需求仍未满足，明确当前最佳可逆临时工作流及下一条有证据的研究路线；不能把核心缺口私自降级成偏好。回退条件：有静默覆盖、日期或硬截止漂移、双写冲突、重复通知、三份任务数据、不可接受维护/付费，则不迁移，不连接真实日历。

已获授权：两个合成样板和独立空白测试日历，均非真实任务；现有真实数据和设置不动。决策以实际人类界面和体验、少工具和少维护为先，不以模型共识替代实际证据。用户要求持续自主推进直到叫停；仅对必要的付款、账号授权或无法从证据解决的价值取舍请求决定。本备忘录是可校对候选，非最终选型批准。

## 反审补充：Google 官方 MCP 新证据（E1）
须收窄此前“Tasks API 无时刻”的表述：[REST v1 Task](https://developers.google.com/workspace/tasks/reference/rest/v1/tasks) 的 due 只保日期，12月16日新增独立 deadline 亦仅日级且不适用于循环；然而 [Google Tasks 官方 MCP update_task](https://developers.google.com/workspace/tasks/reference/mcp/tools_list/update_task) 已明确支持 scheduledDate、scheduledTime 和 timeZone，任务ID不能假定与REST互换；[发布记录](https://developers.google.com/workspace/tasks/release-notes) 证实 11 月 24 日 GA、12月15日增工具/字段。故 **Google Calendar/Tasks 真单源路线需重新入围**，但当前 Dot 工具目录无Google Tasks 专用MCP，双宿主账号、接入与认证未证。官方 [配置指南](https://developers.google.com/workspace/tasks/guides/configure-mcp-server) 需要 Cloud 项目和 OAuth 客户端，禁止擅自扩权限；[Google iOS 提醒](https://support.google.com/tasks/answer/9901136?co=GENIE.Platform%3DiOS) 日级截止 9AM，不是任意时刻或跨平台保证；独立时点硬截止、duration、项目/依赖及四象限仍是缺口。不可把 Google Tasks 当做 Notion/TickTick/Todoist 的第三提醒库，不额外造同步器。两方在权限允许前先核真正现成单源产品与两宿主支持，已有日历日常工作照旧。

另两个现成 Todoist 扩展：[Ganttify](https://www.todoist.com/integrations/project-management) 支持原生图表交互但 [依赖仅存 Ganttify](https://help.gantt-chart.com/article/dependencies-in-todoist/) 不能冒充单事实源；[Eisenhower Matrix for Todoist](https://eisenhowertodoist.com/todoist-eisenhower-matrix/) 以任务优先级/标签写回，实际项目级拖放未证明、试用后付费且 OAuth 有额外范围。不能拼装这两个工具宣称通过。唯一下一步是独立评估真正同源的现成轻薄视图；不先自研，不重做已否决原生看板。
