// 四象限待分析窗口候选；合成回归，不写任务，也不计算未经批准的风险阈值。
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const key=x=>JSON.stringify([x.id,x.occurrence_id??null]);
const terminal=x=>["completed","cancelled","canceled"].includes(x.status);
const kind=x=>["project","subproject"].includes(x.kind)?"projects":["task","subtask"].includes(x.kind)?"tasks":"unknown";
const classified=x=>["high","low"].includes(x.importance)&&["urgent","not_urgent"].includes(x.effective_urgency);
const semantic=x=>typeof x.evidenceVersion==="string"&&x.evidenceVersion.trim().length>0;
export function windowFor(items,{scope="all",coverageComplete=false,actions={}}={}){
  if(!["all","projects","tasks"].includes(scope))throw Error("bad scope");
  const seen=new Set(),analysis=[],highRisk=[],unknownRisk=[],classifiedKeys=[];
  for(const x of items){
    if(typeof x.id!=="string"||!x.id.trim()||(x.recurrence&&(typeof x.occurrence_id!=="string"||!x.occurrence_id.trim())))throw Error("unknown identity");
    const k=key(x);if(seen.has(k))throw Error("duplicate identity");seen.add(k);
    if(terminal(x))continue; // 旧人工加入或历史完成记录不能复活；新发生期另有身份。
    const scoped=scope==="all"||scope===kind(x),current=classified(x);
    if(scoped&&current)classifiedKeys.push(k); // 查询索引，不是默认展示数量。
    const cmd=actions[k];
    const join=cmd?.mode==="join";
    const exit=cmd?.mode==="exit"&&semantic(x)&&cmd.evidenceVersion===x.evidenceVersion;
    const actionable=x.status==="active"&&!x.explicitlyDeferred; // 合成候选；不按日期差猜远期。
    const pending=!exit&&(join||(actionable&&(!current||x.reviewRequired===true)));
    const reasons=[...(!current?["classification_missing"]:[]),...(x.reviewRequired===true?["review_required"]:[]),...(join?["manual_join"]:[])];
    // 风险输入来自独立客观检查；人工紧迫性、主题、普通mtime及待分析筛选均不改风险事实。
    const row={key:k,id:x.id,occurrence_id:x.occurrence_id??null,kind:kind(x),importance:["high","low"].includes(x.importance)?x.importance:null,urgency:["urgent","not_urgent"].includes(x.effective_urgency)?x.effective_urgency:null,needsAnalysis:pending,reasons};
    if(x.risk==="high"){highRisk.push(row);if(kind(x)==="unknown"||!["active","waiting","paused","someday"].includes(x.status))unknownRisk.push(k);continue;} // 全局独立风险入口，不因 scope 或退出而隐没；同一行不重复到分析列表。
    if(x.risk!=="clear"||kind(x)==="unknown"||!["active","waiting","paused","someday"].includes(x.status))unknownRisk.push(k);
    if(scoped&&pending)analysis.push(row);
  }
  return {analysis,highRisk,unknownRisk,classifiedKeys,riskCount:coverageComplete===true&&unknownRisk.length===0?highRisk.length:null,knownHighCount:highRisk.length};
}
export function run(fixture){
 const original=JSON.stringify(fixture),tests=[];
 const t=(name,fn)=>{try{fn();tests.push({name,pass:true})}catch(e){tests.push({name,pass:false,error:String(e)})}};
 const rec=id=>fixture.items.find(x=>x.id===id);
 const mk=(id,more={})=>({id,kind:"task",status:"active",risk:"clear",evidenceVersion:"v1",...more});
 const ready=(id,more={})=>mk(id,{importance:"low",effective_urgency:"not_urgent",...more});
 const ids=x=>x.map(r=>r.id);
 const action=(x,mode)=>({[key(x)]:{mode,evidenceVersion:x.evidenceVersion}});
 t("主题high/urgent不是分类，缺双轴时保留null",()=>{const r=windowFor([mk("X",{tags:["high","urgent"]})]);assert.deepEqual([r.analysis[0].importance,r.analysis[0].urgency],[null,null]);});
 t("缺任一分类均入窗口，明确低低不入",()=>{const r=windowFor([mk("I",{importance:"low"}),mk("U",{effective_urgency:"not_urgent"}),ready("L")]);assert.deepEqual(ids(r.analysis),["I","U"]);assert.deepEqual(r.classifiedKeys,[key(ready("L"))]);});
 t("已分类保留标签和原任务，未变分类仅mtime/主题不复审",()=>{const x=ready("C",{tags:["topic"],mtime:42}),before=JSON.stringify(x);assert.equal(windowFor([x]).analysis.length,0);assert.equal(JSON.stringify(x),before);});
 t("手工加入已分类及等待对象",()=>{const x=ready("W",{status:"waiting"});assert.deepEqual(ids(windowFor([x],{actions:action(x,"join")}).analysis),["W"]);});
 t("等待/远期默认不挤占分析",()=>{const rows=[mk("W",{status:"waiting"}),mk("D",{explicitlyDeferred:true})];assert.equal(windowFor(rows).analysis.length,0);});
 t("退出同一证据版本，不会因mtime/主题变化重入",()=>{const x=mk("X"),cmd=action(x,"exit");assert.equal(windowFor([{...x,mtime:99,tags:["topic2"]}],{actions:cmd}).analysis.length,0);});
 t("退出后新依赖/分类风险证据版本重新出现",()=>{const x=ready("X",{reviewRequired:true}),cmd=action(x,"exit");assert.equal(windowFor([x],{actions:cmd}).analysis.length,0);assert.deepEqual(ids(windowFor([{...x,evidenceVersion:"v2"}],{actions:cmd}).analysis),["X"]);});
 t("未知证据版本不能伪装退出已覆盖",()=>{const x=mk("X",{evidenceVersion:null});assert.deepEqual(ids(windowFor([x],{actions:action(x,"exit")}).analysis),["X"]);});
 t("人工降急+等待+退出仍独立显高风险；项目筛选不遮任务风险",()=>{const x=ready("R",{risk:"high",status:"waiting",override_lock:true}),r=windowFor([x],{scope:"projects",actions:action(x,"exit"),coverageComplete:true});assert.deepEqual(ids(r.highRisk),["R"]);assert.equal(r.riskCount,1);assert.equal(r.highRisk[0].urgency,"not_urgent");});
 t("远期高风险不丢失，分析列表不重叠",()=>{const x=mk("R",{risk:"high",explicitlyDeferred:true});const r=windowFor([x],{actions:action(x,"join")});assert.deepEqual(ids(r.highRisk),["R"]);assert.equal(r.analysis.length,0);});
 t("风险覆盖未知或未读全，不能声称零风险",()=>{assert.equal(windowFor([mk("X",{risk:undefined})],{coverageComplete:true}).riskCount,null);assert.equal(windowFor([]).riskCount,null);assert.equal(windowFor([],{coverageComplete:true}).riskCount,0);assert.equal(windowFor([mk("H",{risk:"high",status:"unknown"})],{coverageComplete:true}).riskCount,null);});
 t("完成/取消旧人工加入不复活",()=>{const x=mk("X",{status:"completed"}),y=mk("Y",{status:"cancelled"});assert.equal(windowFor([x,y],{actions:{...action(x,"join"),...action(y,"join")}}).analysis.length,0);});
 t("固定夹具发生期：上期已完成不抹去本期，旧人工标记不继承",()=>{const current={...rec("E"),risk:"clear"},old={...current,occurrence_id:current.history[0].occurrence_id,status:"completed"};assert.deepEqual(windowFor([old,current],{actions:action(old,"join")}).analysis.map(x=>x.key),[key(current)]);});
 t("固定夹具同名P1V/P5V保持两个身份",()=>{const r=windowFor([rec("P1V"),rec("P5V")]);assert.deepEqual(ids(r.analysis),["P1V","P5V"]);assert.notEqual(r.analysis[0].key,r.analysis[1].key);});
 t("固定项目/子项目和任务/子任务分层过滤",()=>{const rows=[rec("P1"),rec("P1S"),rec("B"),rec("B1")];assert.deepEqual(ids(windowFor(rows,{scope:"projects"}).analysis),["P1","P1S"]);assert.deepEqual(ids(windowFor(rows,{scope:"tasks"}).analysis),["B","B1"]);});
 t("重复身份或循环任务缺发生期拒绝，不消重猜测",()=>{const x=mk("X");assert.throws(()=>windowFor([x,x]),/duplicate/);assert.throws(()=>windowFor([{...x,recurrence:"weekly"}]),/identity/);});
 t("500已分类不堆窗口，最后高风险仍显示",()=>{const rows=Array.from({length:500},(_,i)=>ready("N"+i,{risk:i===499?"high":"clear"}));const r=windowFor(rows,{coverageComplete:true});assert.equal(r.analysis.length,0);assert.deepEqual(ids(r.highRisk),["N499"]);assert.equal(r.riskCount,1);assert.equal(r.classifiedKeys.length,500);});
 t("固定夹具未被修改",()=>assert.equal(JSON.stringify(fixture),original));
 return tests;
}
if(process.argv[2]){
 const cases=run(JSON.parse(readFileSync(process.argv[2],"utf8")));
 console.log(JSON.stringify({passed:cases.filter(t=>t.pass).length,total:cases.length,cases},null,2));
 if(cases.some(t=>!t.pass))process.exitCode=1;
}
