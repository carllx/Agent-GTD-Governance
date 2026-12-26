# GTD-03｜原生层级对照与 Google 联动边界（候选验收增补）

2026-12-26 23:00 北京时间巡检。基线 [关系回读](https://github.com/carllx/Agent-GTD-Governance/blob/7287b701a10797c6727dba85c54568541ca101eb/experiments/synthetic/GTD-03-Notion-readback-01.md)，固定夹具不修改；[Gemini v4](https://github.com/carllx/Agent-GTD-Governance/issues/8#issuecomment-8095570337)。本轮主协调者实读证据和 PR head，实际重新调用两位独立 Subagent：原生交互审查、反方夹具/Google联动审查；两者均只读公开资料，未访问私有库。Gemini v4 自报定时触发及两种审查视角（非独立并发），实际新评论存在，宿主触发日志未独立证实。

## 新事实与裁决
- [Notion 子项与依赖官方文档](https://www.notion.com/help/tasks-and-dependencies)：显示模式（Display）与子项筛选（Filter）不同。看板平铺列表（Flattened list）支持父/子项独立显示，Parents only 限制针对筛选，不能直接推论任务卡不能显示。这是 E1 文档证据，非原生 UI 实测。接受 v4，修正此前风险表述；公式值双方均未实读，保留 UNKNOWN。
- [Notion Calendar 官方说明](https://www.notion.com/help/use-notion-calendar-with-notion)：同屏管理 Google 日历与 Notion 库，不能直接把 Google 事件导入 Notion 数据库，反向也不能让 Notion 数据库显示在 Google/iCloud Calendar。不是双向数据同步。
- [Google Tasks release notes](https://developers.google.com/workspace/tasks/release-notes) 2026-12-16 GA deadline 不适用于循环任务；[REST Task](https://developers.google.com/workspace/tasks/reference/rest/v1/tasks) 截止日期不等于小时级硬截止。第三方 [Google Tasks Sync](https://www.notion.com/en-gb/connections/36cd872b594c8141a9be0037ccac1396) 是 marketplace 作者自述而非官方原生同步；免费档四小时调度、全日日期及 Google 创建的循环任务限制影响本项目，不足以推荐；真实双向未测。没有证明成熟原生少工具方案前不安装、不自建同步、不复制真实任务。

## 同一隔离库最小 UI 对照（未执行）
1. 登录后先回读 17 行/12 父子边/2 依赖边、原视图筛选与全部将修改字段。若用户已经操作或状态变化，保留变更并重新确定基线，禁止覆盖。仅 Dot 作为样板测试写入方。
2. 检查原生 Sub-items 能否复用已建立的 Relation，不能复用时记录限制，不盲目重复造关系。依赖设置自动顺延关闭（Do not automatically shift）。在同库测试控制视图使用 Flattened list，无状态/层级筛选时观察 P1→P1S→B→B1 及已完成 A，记录是否为独立卡。再在任务四象限使用既定过滤（非项目且非已完成），观察 P1S/B/B1 是否仍为独立卡；A 不显示是预期负例，不能判为层级失败。
3. W1：实际横/纵拖动指定 B/B1、项目 P1，记录唯一目标 ID 与前后字段；只允许该目标的重要性/有效紧迫性变更，未知值仅为该测试有意分类。关系、硬截止、计划、其他行保持不变。若只支持横向、筛选后子项消失、属性联动错误则 PARTIAL/FAIL。
4. W2：P5 2h 截止基线不锁，实际拖为不紧急，检查公式实际值及覆盖提示；再显式锁定、同值锁、模拟截止改变和明确解锁（各自隔离操作）。保留客观紧迫/逾期显示和硬截止，不把人工覆盖清掉。字段/公式未见实际输出则 UNKNOWN。
5. W3：UI 内测试父甘特条移动前影响预览、已完成 A 不变；独立 B 移至 Jan6 16:00，检查 Jan6 12:00 硬截止及 C Jan6 13:00 前置冲突；不能预览则禁止父级移动或标缺口，不自动移动后续日期。UI 不能表达精度则不能称完整甘特。
6. W4：B 状态拖动并在四视图回读同一 ID。任何失败保留证据，不把普通 Relation 当原生层级通过。仅恢复本次可核实的实验改动，不删除记录/关系，不覆盖用户操作。W5 循环生成、W6 跨宿主写入与并发、W7 点击/耗时/成本仍需单独核验。
7. 证据：精确前后状态、截图/实际读回、动作时间、结果及阻碍；发布脱敏虚构 ID，不发布私人链接、截图账号、真实 ID。当前只有 E1 规则依据与先前数据层 E2 片段，未新增 UI E2。

## 唯一下一动作
Dot 等实际浏览器登录可用后执行上述对照，再提交真实结果。Gemini 暂无新任务；#8 保持开放，PR #10 保持候选；本轮确认后停止空转评论。#11 预研已确认暂存，不回复无归属的交接。#9 人工审批未完成，不合并。