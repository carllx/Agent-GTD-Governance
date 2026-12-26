# GTD-03｜Notion 五项目试验：数据层与视图初步核验

记录：2026-12-26，北京时间22:30后。关联 #8；固定夹具提交 `21bab1cfbbfdaca8c3897336801edc8634a2b931` 不变。只使用虚构数据。本文件不含私有工作区地址、记录真实 ID 或凭据。状态：候选证据，非平台选型结论。

## 实际执行
- Dot 用已授权 Notion 连接创建单一隔离库，17 条记录（含手工预置上一期），原始默认表格与四个已保存视图（项目/任务双分组看板、计划时间线、状态看板）；读取5个项目视图返回5条。
- Gemini [v2](https://github.com/carllx/Agent-GTD-Governance/issues/8#issuecomment-8095326712) 自报已连通，随后 [v3](https://github.com/carllx/Agent-GTD-Governance/issues/8#issuecomment-8095359357) 报告实际完整只读17条及五个视图。两条是同父兼容补充，不是两个独立轮次；外宿主工具调用日志不由 Dot 独立证明。未发布私有地址。
- 独立审查：本轮实际调用 2 个 Subagent，分别审查固定夹具与原生交互反例，均不访问私有 Notion。Dot 唯一写入方。
- 新增同库双向 Relation（父项/子项、前置/后续）、循环规则。按原夹具映射12条父子边、2条依赖边，保留原文本ID作为基线；批量读回17条且比较原字段，无差异。任务四象限固定分组顺序并保留未评估；时间线显示关系字段，左侧表格仍关闭（MCP DSL未暴露该设置）。
- 实际浏览器打开需登录，UI 未执行；用户已获私有页面与登录交接。Dot Connector 读取公式返回结果引用而不是求值，直接读取返回不支持。因此公式求值未确认。

## 5项审查裁决
1. P5未锁定是W2的初始对照，保留；实际拖动再锁，记录前后字段。不得把预填覆盖当成操作成功。
2. 12条任务的未评估重要性符合夹具，不默认低或批量猜测。测试者分类 B/P1S，保留未知栏。分组顺序已修。
3. 关系映射实际完成，但普通 Relation 不等于原生 Sub-items/Dependencies 开关、折叠或甘特箭头。官方 [子项与依赖](https://www.notion.com/help/tasks-and-dependencies) 说明Board/Calendar/Gallery仅Parents only子项筛选，层级开启可能导致任务看板子项不可见；Table/List/Timeline可显示全部或仅子项。必须以实际UI比较；自动顺延先关闭，不把日期连线当告警通过。
4. 固定时钟是实验条件；逾期、待处理另做边缘用例；真实 now() 刷新另测。48h非科学最优值。
5. 关系与截止字段已加入时间线可见属性，showTable尚需UI开启；循环两期不同标题保留以验证稳定系列与发生期ID。手工预置不是自动生成。官方 [Timeline](https://www.notion.com/help/timelines)、[Board](https://www.notion.com/help/boards)、[免费计划](https://www.notion.com/pricing)。

## 实测状态
| 项目 | 状态 | 证据/下一动作 |
| --- | --- | --- |
| W1 | PARTIAL | 两个双分组视图已创建；实际项目和子项拖拽及双维更新待验 |
| W2 | UNKNOWN | 保留 P5 2h、初始有效紧急与未锁；公式实际值、拖动、锁定、告警、解锁待验 |
| W3 | PARTIAL | 双向关系已读回；原生层级/依赖、父项影响预览、硬截止告警、自动顺延关闭、B/C冲突待验 |
| W4 | PARTIAL | 同库多视图，实际状态拖动与字段差异待验 |
| W5 | PARTIAL | 两期、同名不同ID、循环规则读回；自动生成待验 |
| W6 | PARTIAL | 两端同隔离库只读（Gemini自报），Dot实际关系写入读回；不证明双宿主授权写入或并发安全 |
| W7 | UNKNOWN | 未测点击耗时、长期维护及其它平台 |

## 脱敏实际回读关系摘要（仅虚构ID）
```json
{
  "rows": 17,
  "parent_edges": 12,
  "dependency_edges": 2,
  "unchanged_fields": true,
  "changes": [],
  "links": [
    {
      "id": "P1V",
      "parent": [
        "P1"
      ],
      "children": [],
      "prerequisite": [],
      "successors": []
    },
    {
      "id": "D2",
      "parent": [
        "P3"
      ],
      "children": [],
      "prerequisite": [
        "D"
      ],
      "successors": []
    },
    {
      "id": "P3",
      "parent": [],
      "children": [
        "D2",
        "D"
      ],
      "prerequisite": [],
      "successors": []
    },
    {
      "id": "F",
      "parent": [
        "P5"
      ],
      "children": [],
      "prerequisite": [],
      "successors": []
    },
    {
      "id": "P1S",
      "parent": [
        "P1"
      ],
      "children": [
        "B",
        "A"
      ],
      "prerequisite": [],
      "successors": []
    },
    {
      "id": "P5",
      "parent": [],
      "children": [
        "F",
        "P5V"
      ],
      "prerequisite": [],
      "successors": []
    },
    {
      "id": "E",
      "parent": [
        "P4"
      ],
      "children": [],
      "prerequisite": [],
      "successors": [],
      "recurrence": "weekly_tuesday"
    },
    {
      "id": "E@2026-12-29",
      "parent": [
        "P4"
      ],
      "children": [],
      "prerequisite": [],
      "successors": [],
      "recurrence": "weekly_tuesday"
    },
    {
      "id": "D",
      "parent": [
        "P3"
      ],
      "children": [],
      "prerequisite": [],
      "successors": [
        "D2"
      ]
    },
    {
      "id": "P5V",
      "parent": [
        "P5"
      ],
      "children": [],
      "prerequisite": [],
      "successors": []
    },
    {
      "id": "B",
      "parent": [
        "P1S"
      ],
      "children": [
        "B1"
      ],
      "prerequisite": [],
      "successors": [
        "C"
      ]
    },
    {
      "id": "P1",
      "parent": [],
      "children": [
        "P1S",
        "P1V"
      ],
      "prerequisite": [],
      "successors": []
    },
    {
      "id": "A",
      "parent": [
        "P1S"
      ],
      "children": [],
      "prerequisite": [],
      "successors": []
    },
    {
      "id": "P2",
      "parent": [],
      "children": [
        "C"
      ],
      "prerequisite": [],
      "successors": []
    },
    {
      "id": "B1",
      "parent": [
        "B"
      ],
      "children": [],
      "prerequisite": [],
      "successors": []
    },
    {
      "id": "P4",
      "parent": [],
      "children": [
        "E",
        "E@2026-12-29"
      ],
      "prerequisite": [],
      "successors": []
    },
    {
      "id": "C",
      "parent": [
        "P2"
      ],
      "children": [],
      "prerequisite": [
        "B"
      ],
      "successors": []
    }
  ]
}
```

## 分工
- Dot：唯一样板修订与UI验收，完成上面的关系和分组修订；登录阻塞后才能实测拖拽。不预先修改P5和项目/任务重要性；UI变化先读回，勿与人类操作并发。
- Gemini：复核本公开文件、固定夹具及反例；独立检查 Google Tasks/Calendar 联动官方能力和成熟少工具路线。不要获取、发布私有ID或重复建库/改同一库。Issue #11 仅预研，避免抢占P0。
- 人工：仅在需登录或另行批准时介入。既有真实任务与日历不改、无费用、主分支不合并。
