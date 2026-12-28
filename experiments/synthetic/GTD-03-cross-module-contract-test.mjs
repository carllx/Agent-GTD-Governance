// 跨模块契约研究：保留历史源，不执行任何远端写入。
// Node: node GTD-03-cross-module-contract-test.mjs
import {readFileSync} from "node:fs";
const fields=["importance","status","start","end","cutoff"],timeFields=["start","end","cutoff"];
const groups=[["importance"],["status"],["start","end"],["cutoff"]];
const hold=reason=>({state:"HOLD",reason,willWrite:false});
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function parseTime(raw){
 if(typeof raw!=="string")return null;
 const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2})$/.exec(raw);
 if(!m)return null;
 const [y,mo,d,h,mi,s]=m.slice(1,7).map(x=>Number(x??0)),zone=m[8],leap=y%4===0&&(y%100!==0||y%400===0);
 const days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
 if(y<1||mo<1||mo>12||d<1||d>days[mo-1]||h>23||mi>59||s>59||zone==="-00:00")return null;
 if(zone!=="Z"&&(Number(zone.slice(1,3))>23||Number(zone.slice(4,6))>59))return null;
 const n=Date.parse(m[6]===undefined?raw.slice(0,16)+":00"+zone:raw);
 return Number.isFinite(n)?{epochMs:n,iso:new Date(n).toISOString(),precision:m[6]===undefined?"minute":m[7]?"fraction-"+m[7].length:"second"}:null;
}
// 保守兼容冻结原型：数值偏移限制 ±14:00。RFC3339语法本身更宽（§5.6），不是同一概念。
// 必须在规范化成Z之前检查原输入，避免丢弃偏移信息后误放行。
export function profileTime(raw){
 const t=parseTime(raw);if(!t)return null;
 const zone=raw.match(/(Z|[+-]\d{2}:\d{2})$/)[0];
 return zone==="Z"||Number(zone.slice(1,3))*60+Number(zone.slice(4))<=14*60?t:null;
}
// proof 只能由独立可信读取适配层传入，纯模拟布尔值不证明真实覆盖。
function readSnapshot(raw,proof){
 if(!raw||proof?.coverageComplete!==true||proof.permissionComplete!==true||proof.parseClean!==true||!Array.isArray(proof.explicitEmpty))return null;
 if(!fields.every(k=>Object.hasOwn(raw,k)&&raw[k]!==undefined))return null;
 if(new Set(proof.explicitEmpty).size!==proof.explicitEmpty.length||proof.explicitEmpty.some(k=>!timeFields.includes(k)||raw[k]!==null))return null;
 const snapshot={...raw,verifiedEmpty:proof.explicitEmpty.slice()},precision={};
 for(const k of timeFields){
  if(raw[k]===null){if(!proof.explicitEmpty.includes(k))return null;precision[k]=null;}
  else {const z=profileTime(raw[k]);if(!z)return null;snapshot[k]=z.iso;precision[k]=z.precision;}
 }
 return {snapshot,precision};
}
export function bridge(validate,bRaw,cRaw,request,proof,authority={}){
 const b=readSnapshot(bRaw,proof?.base),c=readSnapshot(cRaw,proof?.current);
 if(!b||!c)return hold("READ_EVIDENCE_INCOMPLETE");
 const changes={},precision={...c.precision},requestPrecision={};
 if(!request||!request.changes||typeof request.changes!=="object"||Array.isArray(request.changes))return hold("REQUEST_INVALID");
 for(const [k,a] of Object.entries(request.changes)){
  if(timeFields.includes(k)&&a?.op==="set"){
   const z=profileTime(a.value);if(!z)return hold("TIME_UNVERIFIED");
   changes[k]={...a,value:z.iso};requestPrecision[k]=z.precision;
  }else{changes[k]=a;if(timeFields.includes(k)&&a?.op==="clear")requestPrecision[k]=null;}
 }
 const r=validate(b.snapshot,c.snapshot,{...request,changes},authority);
 if(r.state!=="CANDIDATE")return {...r,willWrite:false};
 const next={...r.current};
 for(const g of groups){
  const v=x=>g.map(k=>x[k]);
  if(eq(v(r.base),v(r.proposal))||eq(v(r.current),v(r.proposal)))continue;
  if(!eq(v(r.base),v(r.current)))return hold("THREE_WAY_CONFLICT:"+g.join(","));
  for(const k of g){next[k]=r.proposal[k];if(timeFields.includes(k)){if(!Object.hasOwn(requestPrecision,k))return hold("TIME_PRECISION_MISSING");precision[k]=requestPrecision[k];}}
 }
 next.verifiedEmpty=timeFields.filter(k=>next[k]===null);
 if((next.start===null)!==(next.end===null)||next.start!==null&&(parseTime(next.start).epochMs>=parseTime(next.end).epochMs||(next.cutoff!==null&&parseTime(next.end).epochMs>parseTime(next.cutoff).epochMs)))return hold("MERGED_INVARIANT");
 if(fields.every(k=>next[k]===r.current[k]))return {state:"NO_CHANGE",willWrite:false};
 // 仍需正式适配器CAS/授权/回读。禁止把这里的候选视为完成发布。
 return {state:"MERGED_CANDIDATE",next,precision,willWrite:false};
}
export function run(entrySource,reviewSource){
 // 仅执行本仓已审查的历史测试片段；不执行完整脚本、无外部代码下载。
 const entry=entrySource.slice(0,entrySource.indexOf("export function run(")).replaceAll("export function","function");
 const {instant:oldEntry,validate}=new Function(entry+";return {instant,validate}")();
 const excerpt=reviewSource.slice(reviewSource.indexOf("function parse("),reviewSource.indexOf("const revised="));
 const oldReview=new Function(excerpt+";return parse")();
 const cases=["2027-01-05T10:00Z","2027-01-05T10:00:00-00:00","2027-02-30T10:00:00Z","2027-01-05T10:00:00+24:00","2027-01-05T10:00:00+08:00","2027-01-05T02:00:00Z","2027-01-05","2027-01-05T10:00:00"];
 const legacy=cases.map(raw=>({raw,entry:oldEntry(raw),review:Number.isFinite(oldReview(raw))?oldReview(raw):null,shared:parseTime(raw)}));
 const A="2027-01-05T10:00:00Z",B="2027-01-05T11:00:00Z",C="2027-01-05T12:00:00Z",D="2027-01-05T13:00:00Z",E="2027-01-05T14:00:00Z";
 const base={id:"B",generation:"g1",importance:"high",status:"active",start:A,end:B,cutoff:D,verifiedEmpty:[]};
 const req=(start,end)=>({id:"B",generation:"g1",changed_fields:["start","end"],changes:{start:{op:"set",value:start},end:{op:"set",value:end}}});
 const full={coverageComplete:true,permissionComplete:true,parseClean:true,explicitEmpty:[]},proof={base:full,current:full};
 const tests=[
 ["时间解析真实旧分歧、统一分钟与未知offset",()=>legacy[0].entry===null&&legacy[0].review!==null&&legacy[0].shared.precision==="minute"&&legacy[1].entry===null&&legacy[1].review!==null&&legacy[1].shared===null],
 ["非法日期/offset、日期级或未知时区均非瞬时",()=>[2,3,6,7].every(i=>legacy[i].entry===null&&legacy[i].review===null&&legacy[i].shared===null)],
 ["明确等价offset同瞬间",()=>legacy[4].shared.epochMs===legacy[5].shared.epochMs&&legacy[4].entry===legacy[4].review],
 ["入口仍是CANDIDATE但当前同组变化必须HOLD",()=>{const current={...base,start:C,end:D},p=req(B,C);return validate(base,current,p).state==="CANDIDATE"&&bridge(validate,base,current,p,proof).reason==="THREE_WAY_CONFLICT:start,end";}],
 ["当前硬截止收紧后禁止base合法但合并越界",()=>{const current={...base,cutoff:B},p=req(B,C);return validate(base,current,p).state==="CANDIDATE"&&bridge(validate,base,current,p,proof).reason==="MERGED_INVARIANT";}],
 ["无冲突字段保留当前值，分钟精度不凭空升级",()=>{const r=bridge(validate,base,{...base,importance:"low"},req("2027-01-05T11:00Z","2027-01-05T12:00Z"),proof);return r.state==="MERGED_CANDIDATE"&&r.next.importance==="low"&&r.precision.start==="minute"&&r.precision.end==="minute"&&r.willWrite===false;}],
 ["伪造verifiedEmpty无法穿透未完整适配读取",()=>{const x={...base,cutoff:null,verifiedEmpty:["cutoff"]};const p=req(B,C);return validate(x,x,p).state==="CANDIDATE"&&bridge(validate,x,x,p,{base:{...full,coverageComplete:false,explicitEmpty:["cutoff"]},current:full}).reason==="READ_EVIDENCE_INCOMPLETE";}],
 ["共同已改同一时间不重复空写",()=>bridge(validate,base,{...base,start:B,end:C},req(B,C),proof).state==="NO_CHANGE"]
 ];
 return {legacy,results:tests.map(([name,test])=>({name,pass:!!test()}))};
}
const a=readFileSync(new URL("./GTD-03-explicit-change-validation-test.mjs",import.meta.url),"utf8");
const b=readFileSync(new URL("./GTD-03-analysis-review-reentry-test.mjs",import.meta.url),"utf8");
const result=run(a,b);
console.log(JSON.stringify(result,null,2));
if(result.results.length!==8||result.results.some(x=>!x.pass))throw Error("synthetic contract mismatch");


// 完成到开始（Finish-to-Start, FS）零滞后研究门：验证目标的有向祖先与后继范围；非真实CAS、非排程器。
// 仅抽取冻结原型已知纯函数，不运行浏览器交互或外部代码。
function frozenGraph(html){
 const part=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);if(i<0||j<0)throw Error("冻结函数边界缺失");return html.slice(i,j)};
 const m=html.match(/<script id="fixture"[^>]*>([\s\S]*?)<\/script>/);
 if(!m)throw Error("冻结夹具缺失");
 const fixture=JSON.parse(m[1]); // 下方采用明确已知常量边界，避免执行UI
 const helpers=part("const by=","const objective=")+part("function canonicalTree(","function proposalSignature(")+part("function findings(","function descend(");
 return new Function("fixture","items",helpers+";return {findings,baselineSignature,parseInstant}")(fixture,fixture.items);
}
export function graphBridge(validate,baseRows,approvedRows,currentRows,request,proof,authority,helpers){
 const {findings,baselineSignature,parseInstant}=helpers;
 if(proof?.completeRows!==true||proof.completeIncoming!==true||proof.completeOutgoing!==true||proof.permissionsComplete!==true||proof.relationType!=="FS_ZERO_LAG"||typeof proof.sourceVersion!=="string"||!proof.sourceVersion||proof.sourceVersion!==proof.approvedVersion)return hold("DEPENDENCY_COVERAGE_OR_VERSION");
 try{
  if(baselineSignature(approvedRows)!==baselineSignature(currentRows))return hold("SOURCE_GRAPH_CHANGED");
  baselineSignature(baseRows);
  const base=baseRows.find(x=>x.id===request.id),current=currentRows.find(x=>x.id===request.id);
  if(!base||!current||current.status!=="active")return hold("TARGET_NOT_ACTIVE");
  if(currentRows.some(x=>Object.hasOwn(x,"dependencies")&&(!Array.isArray(x.dependencies)||x.dependencies.some(d=>typeof d!=="string"||!d)||new Set(x.dependencies).size!==x.dependencies.length)))return hold("INVALID_RELATIONS");
  // 当前bridge候选在同一个已签名当前图内重新生成，不消费此前流出的候选。
  const snap=x=>({id:x.id,generation:x.generation,importance:x.importance,status:x.status,start:x.plan_start,end:x.plan_end,cutoff:x.hard_deadline});
  const candidate=bridge(validate,snap(base),snap(current),request,proof.snapshot,authority);
  if(candidate.state!=="MERGED_CANDIDATE")return candidate;
  if(candidate.next.status!=="active")return hold("TARGET_NOT_ACTIVE");
  const rows=currentRows.map(x=>x.id===current.id?{...x,plan_start:candidate.next.start,plan_end:candidate.next.end,hard_deadline:candidate.next.cutoff}:x);
  const n=rows.find(x=>x.id===current.id);
  const allEdges=rows.flatMap(x=>(x.dependencies||[]).map(d=>[d,x.id]));
  // 只检查目标因果链（祖先和后继分别遍历，不在汇合节点折返至无关支路）。
  // 其他已知支路留为范围外边，不能宣称整个项目可发布。
  const incoming=new Map(),outgoing=new Map();
  for(const [a,b] of allEdges){if(!incoming.has(b))incoming.set(b,[]);if(!outgoing.has(a))outgoing.set(a,[]);incoming.get(b).push(a);outgoing.get(a).push(b);}
  const walk=adj=>{const seen=new Set([n.id]),q=[n.id];for(let i=0;i<q.length;i++)for(const id of adj.get(q[i])||[])if(!seen.has(id)){seen.add(id);q.push(id);}return q;};
  const queue=[...new Set([...walk(incoming),...walk(outgoing)])],relevant=new Set(queue);
  const deferredEdges=allEdges.filter(([a,b])=>relevant.has(a)!==relevant.has(b));
  const edges=allEdges.filter(([a,b])=>relevant.has(a)&&relevant.has(b));
  const exact=x=>profileTime(x)!==null&&Number.isFinite(parseInstant(x));
  const byId=new Map(rows.map(x=>[x.id,x]));
  // 已声称闭合图却没有边端记录属于覆盖矛盾，不按已知并行草案处理。
  if(deferredEdges.some(([a,b])=>!byId.has(a)||!byId.has(b)))return hold("RELATED_TIME_OR_LIFECYCLE_UNKNOWN");
  for(const id of relevant){const x=byId.get(id);if(!x||x.status!=="active"||!exact(x.plan_start)||!exact(x.plan_end)||parseTime(x.plan_start).epochMs>=parseTime(x.plan_end).epochMs)return hold("RELATED_TIME_OR_LIFECYCLE_UNKNOWN");}
  if(edges.some(([a,b])=>a===b))return hold("SELF_DEPENDENCY");
  // Kahn 拓扑检查；循环不能靠时间顺延或静默跳边消失。
  const indegree=new Map(queue.map(id=>[id,0])),out=new Map(queue.map(id=>[id,[]]));
  for(const [a,b] of edges){indegree.set(b,indegree.get(b)+1);out.get(a).push(b);}
  const ready=queue.filter(id=>indegree.get(id)===0);
  for(let i=0;i<ready.length;i++)for(const id of out.get(ready[i])){indegree.set(id,indegree.get(id)-1);if(indegree.get(id)===0)ready.push(id);}
  if(ready.length!==queue.length)return hold("DEPENDENCY_CYCLE");
  if(n.hard_deadline!==null&&!exact(n.hard_deadline))return hold("CUTOFF_PROFILE_UNKNOWN");
  if(n.hard_deadline!==null&&parseTime(n.plan_end).epochMs>parseTime(n.hard_deadline).epochMs)return hold("CUTOFF_CONFLICT");
  const scopedRows=rows.filter(x=>relevant.has(x.id)).map(x=>({...x,dependencies:(x.dependencies||[]).filter(d=>relevant.has(d))}));
  if(findings(scopedRows).some(f=>f.key.startsWith("dep:")))return hold("DEPENDENCY_CONFLICT_OR_UNKNOWN");
  return {state:"DEPENDENCY_CANDIDATE",dependencyScope:"TARGET_ANCESTORS_DESCENDANTS",deferredEdges,willWrite:false,sourceCAS:false,canAutoPublish:false};
 }catch{return hold("INVALID_GRAPH");}
}
export function runGraph(entrySource,html){
 const entry=entrySource.slice(0,entrySource.indexOf("export function run(")).replaceAll("export function","function");
 const {validate}=new Function(entry+";return {validate}")();
 const helpers=frozenGraph(html);
 // 5P原冻结夹具的独立合成拷贝；显式模拟目标的代际和重要性，不改变原夹具。
 const rows=JSON.parse(html.match(/<script id="fixture"[^>]*>([\s\S]*?)<\/script>/)[1]).items.map(x=>x.id==="B"?{...x,generation:"g1",importance:"high"}:x);
 const modify=(xs,id,delta)=>xs.map(x=>x.id===id?{...x,...delta}:x);
 const snap=x=>({id:x.id,generation:x.generation,importance:x.importance,status:x.status,start:x.plan_start,end:x.plan_end,cutoff:x.hard_deadline});
 const one=snap(rows.find(x=>x.id==="B")),full={coverageComplete:true,permissionComplete:true,parseClean:true,explicitEmpty:[]},snapshot={base:full,current:full};
 const proof={completeRows:true,completeIncoming:true,completeOutgoing:true,permissionsComplete:true,relationType:"FS_ZERO_LAG",sourceVersion:"s2",approvedVersion:"s2",snapshot};
 const q={id:"B",generation:"g1",changed_fields:["start","end"],changes:{start:{op:"set",value:"2027-01-06T10:00+08:00"},end:{op:"set",value:"2027-01-06T11:30+08:00"}}};
 const bad=modify(rows,"C",{plan_start:"2027-01-06T11:00:00+08:00"});
 const call=(current=rows,approved=current,p=proof,req=q)=>graphBridge(validate,rows,approved,current,req,p,{},helpers);
 const tests=[
 ["原入口单边计划被原子组拒绝",()=>bridge(validate,one,one,{...q,changed_fields:["start"],changes:{start:q.changes.start}},snapshot).reason==="PLAN_ATOMIC_GROUP"],
 ["将来替换入口若返回残缺精度，拒绝",()=>bridge((base,current)=>({state:"CANDIDATE",base,current,proposal:{...current,start:"2027-01-06T02:00:00.000Z"}}),one,one,{...q,changed_fields:["start"],changes:{start:q.changes.start}},snapshot).reason==="TIME_PRECISION_MISSING"],
 ["双端分钟精度保留",()=>{const v=bridge(validate,one,one,q,snapshot);return v.precision.start==="minute"&&v.precision.end==="minute";}],
 ["宽语法+15在兼容入口原偏移拒绝，±14:00合法",()=>parseTime("2027-01-05T13:00:00+15:00")!==null&&profileTime("2027-01-05T13:00:00+15:00")===null&&profileTime("2027-01-05T13:00:00+14:00")!==null&&bridge(validate,one,one,{...q,changes:{start:{op:"set",value:"2027-01-06T17:00:00+15:00"},end:q.changes.end}},snapshot).reason==="TIME_UNVERIFIED"],
 ["单任务候选未阻止当前后继冲突，图门阻止",()=>bridge(validate,one,one,q,snapshot).state==="MERGED_CANDIDATE"&&call(bad).reason==="DEPENDENCY_CONFLICT_OR_UNKNOWN"],
 ["正控制仍只生成无写候选",()=>call().state==="DEPENDENCY_CANDIDATE"&&!call().willWrite],
 ["审批后当前图变化拒绝",()=>call(bad,rows).reason==="SOURCE_GRAPH_CHANGED"],
 ["关系覆盖不完整拒绝",()=>call(rows,rows,{...proof,completeOutgoing:false}).reason==="DEPENDENCY_COVERAGE_OR_VERSION"],
 ["第二后继冲突",()=>call([...rows,{id:"X",status:"active",plan_start:"2027-01-06T10:30:00+08:00",plan_end:"2027-01-06T13:00:00+08:00",dependencies:["B"]}]).reason==="DEPENDENCY_CONFLICT_OR_UNKNOWN"],
 ["缺前置关系记录",()=>call(modify(rows,"B",{dependencies:["absent"]})).reason==="RELATED_TIME_OR_LIFECYCLE_UNKNOWN"],
 ["后继日期级未知",()=>call(modify(rows,"C",{plan_start:"2027-01-06"})).reason==="RELATED_TIME_OR_LIFECYCLE_UNKNOWN"],
 ["二跳冲突不可宣称整个依赖链候选可用",()=>call([...rows,{id:"X",status:"active",plan_start:"2027-01-06T14:00:00+08:00",plan_end:"2027-01-06T16:00:00+08:00",dependencies:["C"]}]).reason==="DEPENDENCY_CONFLICT_OR_UNKNOWN"],
 ["二跳合法且不相关D→D2原有未知不阻塞",()=>call([...rows,{id:"X",status:"active",plan_start:"2027-01-06T15:00:00+08:00",plan_end:"2027-01-06T16:00:00+08:00",dependencies:["C"]}]).state==="DEPENDENCY_CANDIDATE"],
 ["二跳缺另一前置关系不得遗漏",()=>call([...rows,{id:"X",status:"active",plan_start:"2027-01-06T15:00:00+08:00",plan_end:"2027-01-06T16:00:00+08:00",dependencies:["C","MISSING"]}]).reason==="RELATED_TIME_OR_LIFECYCLE_UNKNOWN"],
 ["目标后继两节点环仍属有向范围",()=>call([...modify(rows,"C",{dependencies:["B","X"]}),{id:"X",status:"active",plan_start:"2027-01-06T15:00:00+08:00",plan_end:"2027-01-06T16:00:00+08:00",dependencies:["C"]}]).reason==="DEPENDENCY_CYCLE"],
 ["二跳非活动节点不能假称已完成事实",()=>call([...rows,{id:"X",status:"cancelled",plan_start:"2027-01-06T15:00:00+08:00",plan_end:"2027-01-06T16:00:00+08:00",dependencies:["C"]}]).reason==="RELATED_TIME_OR_LIFECYCLE_UNKNOWN"],
 ["无关分量出现循环仍可生成无写候选",()=>call([...modify(rows,"D",{dependencies:["D2"]})]).state==="DEPENDENCY_CANDIDATE"],
 ["汇合并行支路U未排期不误阻B，交叉边明确未验",()=>{const r=call([...modify(rows,"C",{dependencies:["B","U"]}),{id:"U",status:"active",plan_start:null,plan_end:null}]);return r.state==="DEPENDENCY_CANDIDATE"&&eq(r.deferredEdges,[["U","C"]])&&r.dependencyScope==="TARGET_ANCESTORS_DESCENDANTS"&&!r.canAutoPublish; }],
 ["直接汇合目标B的未知前置U必须阻断",()=>call([...modify(rows,"B",{dependencies:["U"]}),{id:"U",status:"active",plan_start:null,plan_end:null}]).reason==="RELATED_TIME_OR_LIFECYCLE_UNKNOWN"],
 ["共享祖先的并行后继未排期不误阻B",()=>{const a={id:"V",status:"active",plan_start:"2027-01-05T09:00:00+08:00",plan_end:"2027-01-05T10:00:00+08:00"};const r=call([...modify(rows,"B",{dependencies:["V"]}),a,{id:"U",status:"active",plan_start:null,plan_end:null,dependencies:["V"]}]);return r.state==="DEPENDENCY_CANDIDATE"&&eq(r.deferredEdges,[["V","U"]]);}],
 ["汇合前置缺失记录仍是覆盖矛盾，非已知并行草案",()=>call(modify(rows,"C",{dependencies:["B","U"]})).reason==="RELATED_TIME_OR_LIFECYCLE_UNKNOWN"],
 ];
 return tests.map(([name,f])=>({name,pass:!!f()}));
}

const graphTests=runGraph(a,readFileSync(new URL('./GTD-03-projection-v1.html',import.meta.url),'utf8'));
console.log(JSON.stringify(graphTests,null,2));
if(graphTests.length!==21||graphTests.some(x=>!x.pass))throw Error('synthetic graph bridge mismatch');


// Notion REST 读取契约（合成响应，不请求真实服务）。
// 读取完整性不等于一致性；related 数据源权限及闭合范围由可信边界另行证明。
// 参见官方 Query large data sources / Retrieve a page property item / Page property values。
const unknownRead=reason=>({state:"HOLD",reason,sourceCAS:false,canAutoPublish:false,willWrite:false});
function readList(pages,extractId){
 if(!Array.isArray(pages)||!pages.length)return null;
 const ids=[],seen=new Set(),cursors=new Set();let expected=null;
 for(let i=0;i<pages.length;i++){
  const p=pages[i],s=p?.request_status;
  // request_status 若存在需解析对象.type；has_more=false不是截断检测。
  if(!p||p.cursorUsed!==expected||!Array.isArray(p.results)||typeof p.has_more!=="boolean"||s!==undefined&&(!s||typeof s!=="object"||s.type!=="complete"))return null;
  for(const row of p.results){const id=extractId(row);if(typeof id!=="string"||!id||seen.has(id))return null;seen.add(id);ids.push(id);}
  if(p.has_more){if(typeof p.next_cursor!=="string"||!p.next_cursor||cursors.has(p.next_cursor)||i===pages.length-1)return null;cursors.add(p.next_cursor);expected=p.next_cursor;}
  else{if(p.next_cursor!==null||i!==pages.length-1)return null;expected=null;}
 }
 return ids.sort();
}
export function observedCoverage(read){
 if(!read||read.scopeAttested!==true||read.relatedPermissionAttested!==true||read.schemaAttested!==true||read.readOnly!==true||!Array.isArray(read.rows))return unknownRead("SCOPE_OR_PERMISSION_UNKNOWN");
 const ids=readList(read.queryPages,x=>x?.id);if(ids===null)return unknownRead("QUERY_COVERAGE_UNKNOWN");
 const rowIds=read.rows.map(x=>x?.id).sort();if(!eq(ids,rowIds))return unknownRead("ROW_COVERAGE_MISMATCH");
 const scalarKeys=["id","version","generation","status","importance","start","end","cutoff"];
 const scalar=x=>Object.fromEntries(scalarKeys.map(k=>[k,x?.[k]]));
 if(read.schema?.incoming===read.schema?.outgoing||read.rows.some(x=>typeof x.version!=="string"||!x.version||scalarKeys.some(k=>!Object.hasOwn(x,k)||x[k]===undefined)||!Array.isArray(x.relationReads)))return unknownRead("ROW_SHAPE_UNKNOWN");
 // queryPages 为可信适配器保留同一条API行的规范化证明形状；不能事后用新读取的字段覆盖。
 const queryRows=read.queryPages.flatMap(p=>p.results).map(scalar).sort((a,b)=>a.id.localeCompare(b.id));
 if(!eq(queryRows,read.rows.map(scalar).sort((a,b)=>a.id.localeCompare(b.id))))return unknownRead("QUERY_ROW_SCALAR_MISMATCH");
 const graph=[];
 for(const row of read.rows){
  const refs={};
  for(const kind of ["incoming","outgoing"]){
   const hits=row.relationReads.filter(x=>x.kind===kind);
   if(hits.length!==1||hits[0].propertyId!==read.schema?.[kind]||typeof read.schema?.[kind]!=="string"||!read.schema[kind])return unknownRead("RELATION_PROPERTY_UNKNOWN");
   const rel=readList(hits[0].pages,x=>x?.relation?.id);if(rel===null||rel.some(id=>!ids.includes(id)))return unknownRead("RELATION_COVERAGE_UNKNOWN");
   refs[kind]=rel;
  }
  graph.push({...scalar(row),...refs});
 }
 for(const g of graph){
  for(const id of g.outgoing)if(!graph.find(x=>x.id===id).incoming.includes(g.id))return unknownRead("RELATION_BIDIRECTIONAL_MISMATCH");
  for(const id of g.incoming)if(!graph.find(x=>x.id===id).outgoing.includes(g.id))return unknownRead("RELATION_BIDIRECTIONAL_MISMATCH");
 }
 graph.sort((a,b)=>a.id.localeCompare(b.id));
 return {state:"OBSERVED_COMPLETE",graph,sourceCAS:false,canAutoPublish:false,willWrite:false};
}
export function compareObservedReads(a,b){
 const x=observedCoverage(a),y=observedCoverage(b);
 if(x.state!=="OBSERVED_COMPLETE"||y.state!=="OBSERVED_COMPLETE")return unknownRead("READ_EVIDENCE_INCOMPLETE");
 if(!eq(x.graph,y.graph))return unknownRead("READ_CHANGED");
 // 两轮稳定观察仍不是事务快照、不能消除ABA或读回之后修改。
 return {state:"OBSERVED_EQUAL_NOT_ATOMIC",sourceCAS:false,canAutoPublish:false,willWrite:false};
}
export function runCoverage(){
 const end=results=>[{cursorUsed:null,has_more:false,next_cursor:null,results}];
 const rel=(kind,ids)=>({kind,propertyId:kind,pages:end(ids.map(id=>({relation:{id}})))});
 const row=(id,version,ins,outs)=>({id,version,generation:"g1",status:"active",importance:"high",start:"2027-01-05T09:00:00Z",end:"2027-01-05T10:00:00Z",cutoff:null,relationReads:[rel("incoming",ins),rel("outgoing",outs)]});
 const sampleRows=[row("A","m1",[],["B"]),row("B","m1",["A"],[])];
 const sample={scopeAttested:true,relatedPermissionAttested:true,schemaAttested:true,readOnly:true,schema:{incoming:"incoming",outgoing:"outgoing"},queryPages:end(sampleRows.map(({relationReads,...x})=>x)),rows:sampleRows};
 const change=(s,fn)=>{const y=JSON.parse(JSON.stringify(s));fn(y);return y;};
 const tests=[
 ["官方request_status对象incomplete且has_more=false依然截断",()=>observedCoverage(change(sample,y=>y.queryPages[0].request_status={type:"incomplete",incomplete_reason:"query_result_limit_reached"})).reason==="QUERY_COVERAGE_UNKNOWN"],
 ["任何分页未闭合拒绝",()=>observedCoverage(change(sample,y=>{y.queryPages[0].has_more=true;y.queryPages[0].next_cursor="cursor1";})).reason==="QUERY_COVERAGE_UNKNOWN"],
 ["查询完整也不能证明关系分页完整",()=>observedCoverage(change(sample,y=>{const p=y.rows[0].relationReads[1].pages[0];p.has_more=true;p.next_cursor="relation1";})).reason==="RELATION_COVERAGE_UNKNOWN"],
 ["权限未知不能将空关系判为真实无边",()=>observedCoverage({...sample,relatedPermissionAttested:false}).reason==="SCOPE_OR_PERMISSION_UNKNOWN"],
 ["一侧边变化、另一侧未返回时拒绝混合图",()=>observedCoverage(change(sample,y=>y.rows[1].relationReads[0].pages[0].results=[])).reason==="RELATION_BIDIRECTIONAL_MISMATCH"],
 ["出现同ID但无关数据源/闭合图外关系拒绝",()=>observedCoverage(change(sample,y=>y.rows[0].relationReads[1].pages[0].results.push({relation:{id:"missing"}}))).reason==="RELATION_COVERAGE_UNKNOWN"],
 ["同分钟版本不变的实际字段变化仍检测",()=>compareObservedReads(sample,change(sample,y=>{y.rows[0].end="2027-01-05T10:30:00Z";y.queryPages[0].results[0].end=y.rows[0].end})).reason==="READ_CHANGED"],
 ["查询批次与另一次读取的标量被拼接拒绝",()=>observedCoverage(change(sample,y=>y.rows[0].status="cancelled")).reason==="QUERY_ROW_SCALAR_MISMATCH"],
 ["两次相同完整图仍不等于原子或CAS",()=>{const v=compareObservedReads(sample,sample);return v.state==="OBSERVED_EQUAL_NOT_ATOMIC"&&!v.sourceCAS&&!v.canAutoPublish&&!v.willWrite;}],
 ];
 return tests.map(([name,f])=>({name,pass:!!f()}));
}
const coverageTests=runCoverage();
console.log(JSON.stringify(coverageTests,null,2));
if(coverageTests.length!==9||coverageTests.some(x=>!x.pass))throw Error("synthetic read coverage mismatch");
