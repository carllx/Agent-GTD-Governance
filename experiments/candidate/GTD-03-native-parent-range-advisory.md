# 原生父子排期范围提示候选（未部署）

固定基线：[PR10 6df42566，Formula v2.1](https://github.com/carllx/Agent-GTD-Governance/blob/6df425660acd5b27a3b8fbc9382940ff23faf0c6/experiments/synthetic/GTD-03-Notion-timeline-and-projection-07.md#L333-L340)，[Dot 反例](https://github.com/carllx/Agent-GTD-Governance/issues/8#issuecomment-8292578718)，[Gemini 反审](https://github.com/carllx/Agent-GTD-Governance/issues/8#issuecomment-8292723472)。

只替换旧 risks 汇总前的最后一段；恢复本次插入片段即可逐字还原旧式。双方独立源码反审后修订：新增段采用官方示例 `!empty(...)`，父侧与子侧分开提示（中间节点同时越界时保留两个方向），不动旧式。实际使用仍需新隔离授权及 Notion 原生编译和 UI 核验。仅双端均有计划且非完成的直接父子边触发新增提示；全部未排期或任一端无计划不增加范围提示，旧“未排期”和依赖告警继续有效；非精确、单点、不具正时段保持待复核；多父保守核对，不选第一个。精确午夜合法，不从显示时间推断精度。不是硬截止、锁、自动级联、全图覆盖或发布凭证；试验精度标签并非真实元数据，不要求用户日常维护。父已完成而子仍活动为独立生命周期问题，不用日期风险混淆。公式本身不能证明源关系完整或真实时间精度；默认“未见冲突（未确认）”不等于安全。

官方语法：[公式语法](https://www.notion.com/help/formula-syntax)、[常见公式错误](https://www.notion.com/help/common-formula-errors)。

## 完整候选式

```text
lets(p, prop("计划"), d, prop("真正截止"), pp, prop("计划精度（测试）"), dp, prop("截止精度（测试）"), a, if(empty(p), if(prop("后续").some(and(current.prop("状态") != "已完成", not empty(current.prop("计划")))), "⛔ 未排期·阻塞后续", "未排期"), if(empty(d), "", if(or(empty(pp), empty(dp)), "期限待核对", lets(x, dateEnd(p), y, dateStart(d), xhi, if(pp == "日级", dateAdd(x, 1, "days"), x), yhi, if(dp == "日级", dateAdd(y, 1, "days"), y), if(or(x > yhi, and(x == yhi, dp == "日级")), "⛔ 超期", if(xhi <= y, if(xhi == y, "零余量", ""), "期限待核对")))))), b, if(prop("前置").some(and(current.prop("状态") != "已完成", empty(current.prop("计划")))), "⛔ 前置未排期", ""), c, if(empty(p), "", prop("前置").filter(current.prop("状态") != "已完成" and not empty(current.prop("计划"))).map(lets(q, current.prop("计划"), qp, current.prop("计划精度（测试）"), x, dateEnd(q), y, dateStart(p), xhi, if(qp == "日级", dateAdd(x, 1, "days"), x), yhi, if(pp == "日级", dateAdd(y, 1, "days"), y), if(or(empty(qp), empty(pp)), "前置待核对", if(or(x > yhi, and(x == yhi, pp == "日级")), "⛔ 前置冲突", if(xhi <= y, if(xhi == y, "前置零余量", ""), "前置同日待核对"))))).filter(current != "").unique().join(" · ")), h, if(empty(p), "", prop("后续").filter(current.prop("状态") != "已完成").map(lets(q, current.prop("计划"), qp, current.prop("计划精度（测试）"), if(empty(q), "后续未排期", lets(x, dateEnd(p), y, dateStart(q), xhi, if(pp == "日级", dateAdd(x, 1, "days"), x), yhi, if(qp == "日级", dateAdd(y, 1, "days"), y), if(or(empty(qp), empty(pp)), "后续待核对", if(or(x > yhi, and(x == yhi, qp == "日级")), "⛔ 挤占后续", if(xhi <= y, if(xhi == y, "后续零余量", ""), "后续同日待核对"))))))).filter(current != "").unique().join(" · ")), parents, prop("所属项目"),
plannedParents, parents.filter(current.prop("状态") != "已完成" and !empty(current.prop("计划"))),
j, if(or(empty(p), plannedParents.length() == 0), "",
  if(parents.length() > 1, "⚠ 所属项目不唯一·待核对",
    plannedParents.map(lets(q, current.prop("计划"), qp, current.prop("计划精度（测试）"),
      if(or(pp != "精确", qp != "精确", dateStart(p) >= dateEnd(p), dateStart(q) >= dateEnd(q)), "父计划粒度/时段待核对",
        if(or(dateStart(p) < dateStart(q), dateEnd(p) > dateEnd(q)), "⚠ 超出父项目计划·待复核", ""))))
      .filter(current != "").unique().join(" · "))),
k, if(empty(p), "", prop("子项").filter(current.prop("状态") != "已完成" and !empty(current.prop("计划")))
  .map(lets(q, current.prop("计划"), qp, current.prop("计划精度（测试）"),
    if(current.prop("所属项目").length() != 1, "⚠ 子项所属项目待核对",
      if(or(pp != "精确", qp != "精确", dateStart(p) >= dateEnd(p), dateStart(q) >= dateEnd(q)), "子计划粒度/时段待核对",
        if(or(dateStart(q) < dateStart(p), dateEnd(q) > dateEnd(p)), "⚠ 子项超出本计划·待复核", "")))))
    .filter(current != "").unique().join(" · ")),
risks, [a,b,c,h,j,k].filter(current != "").join(" · "), if(prop("状态") == "已完成", "已完成", if(empty(risks), "未见冲突（未确认）", risks)))
```

## 可复跑语义对照（仅 V8 内存，不是 Notion 编译或真实数据）

将以下内容存成一个 .js 文件，使用 Node 执行。首版根协调者实际运行 15/15；本次方向提示修订根协调者实际运行 17/17；独立红队另行运行 14/14（遍历多父并检查原始 ISO 的更严格外部预检，与原生多父中性告警不混称）。

```js
const results=(()=>{
const outsideParent="⚠ 超出父项目计划·待复核", outsideChild="⚠ 子项超出本计划·待复核", uncertainParent="父计划粒度/时段待核对", uncertainChild="子计划粒度/时段待核对", multiChild="⚠ 所属项目不唯一·待核对",multiParent="⚠ 子项所属项目待核对";
const ts=(h)=>"2031-01-02T"+h+":00+08:00";
const row=(id,start,end,parents=[],status="active",precision="精确")=>({id,start,end,parents,status,precision});
const p=(start=ts("09:00"),end=ts("12:00"))=>row("P",start,end);
const c=(start=ts("10:00"),end=ts("11:00"),parents=["P"],status="active",precision="精确")=>row("C",start,end,parents,status,precision);
const hasplan=r=>r.start!==null;
const end=r=>Date.parse(r.end??r.start), start=r=>Date.parse(r.start);
function compare(parent,child,side){if(parent.precision!=="精确"||child.precision!=="精确"||!Number.isFinite(start(parent))||!Number.isFinite(start(child))||!Number.isFinite(end(parent))||!Number.isFinite(end(child))||start(parent)>=end(parent)||start(child)>=end(child))return side==="j"?uncertainParent:uncertainChild;return start(child)<start(parent)||end(child)>end(parent)?(side==="j"?outsideParent:outsideChild):"";}
function run(rows){const by=new Map(rows.map(r=>[r.id,r]));return Object.fromEntries(rows.map(r=>{if(r.status==="completed"||!hasplan(r))return [r.id,[]];const parents=r.parents.map(id=>by.get(id)).filter(q=>q&&q.status!=="completed"&&hasplan(q));const j=parents.length?(r.parents.length>1?[multiChild]:parents.map(q=>compare(q,r,"j"))):[];const k=rows.filter(q=>q.parents.includes(r.id)&&q.status!=="completed"&&hasplan(q)).map(q=>q.parents.length!==1?multiParent:compare(r,q,"k"));return [r.id,[...new Set(j.filter(Boolean)),...new Set(k.filter(Boolean))]]}));}
const match=(r,expected)=>JSON.stringify(r)===JSON.stringify(expected);
const T=[
["contained",[p(),c()],{P:[],C:[]}],
["parent moved",[p(ts("13:00"),ts("16:00")),c()],{P:[outsideChild],C:[outsideParent]}],
["child moved",[p(),c(ts("13:00"),ts("14:00"))],{P:[outsideChild],C:[outsideParent]}],
["multiple parent",[p(),row("Q",ts("13:00"),ts("16:00")),c(ts("10:00"),ts("11:00"),["P","Q"])],{P:[multiParent],Q:[multiParent],C:[multiChild]}],
["no child plan",[p(),c(null,null)],{P:[],C:[]}],
["no parent plan",[p(null,null),c()],{P:[],C:[]}],
["both unplanned",[p(null,null),c(null,null)],{P:[],C:[]}],
["completed child",[p(ts("13:00"),ts("16:00")),c(ts("10:00"),ts("11:00"),["P"],"completed")],{P:[],C:[]}],
["completed parent",[row("P",ts("13:00"),ts("16:00"),[],"completed"),c()],{P:[],C:[]}],
["exact equal bounds",[p(),c(ts("09:00"),ts("12:00"))],{P:[],C:[]}],
["exact midnight valid",[p("2031-01-02T23:55:00+08:00","2031-01-03T00:20:00+08:00"),c("2031-01-02T16:00:00Z","2031-01-02T16:15:00Z")],{P:[],C:[]}],
["day-level paired",[p(),c("2031-01-02","2031-01-02",["P"],"active","日级")],{P:[uncertainChild],C:[uncertainParent]}],
["singleton paired",[p(),c(ts("10:00"),null)],{P:[uncertainChild],C:[uncertainParent]}],
["standalone date",[row("Z","2031-01-02","2031-01-02",[],"active","日级")],{Z:[]}],
["three levels both directions",[p(),row("Q",ts("13:00"),ts("16:00"),["P"]),row("C",ts("17:00"),ts("18:00"),["Q"])],{P:[outsideChild],Q:[outsideParent,outsideChild],C:[outsideParent]}],
["two children single parent warning",[p(),c(ts("13:00"),ts("14:00")),row("D",ts("15:00"),ts("16:00"),["P"])],{P:[outsideChild],C:[outsideParent],D:[outsideParent]}],
["empty status still inspected",[p(ts("13:00"),ts("16:00")),c(ts("10:00"),ts("11:00"),["P"],"")],{P:[outsideChild],C:[outsideParent]}]
];return T.map(([name,rows,expected])=>({name,pass:match(run(rows),expected)}));
})();
console.log(JSON.stringify(results,null,2));
if(results.some(x=>!x.pass))throw Error("semantic regression");
```

原生平台未知：公式实际 map/filter 关系权限、日期输入精度、折叠父行风险显示、旧告警同时存在及用户手机体验。无实际数据写入，候选不能作为生产批准。
