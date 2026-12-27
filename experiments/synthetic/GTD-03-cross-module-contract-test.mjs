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
// proof 只能由独立可信读取适配层传入，纯模拟布尔值不证明真实覆盖。
function readSnapshot(raw,proof){
 if(!raw||proof?.coverageComplete!==true||proof.permissionComplete!==true||proof.parseClean!==true||!Array.isArray(proof.explicitEmpty))return null;
 if(!fields.every(k=>Object.hasOwn(raw,k)&&raw[k]!==undefined))return null;
 if(new Set(proof.explicitEmpty).size!==proof.explicitEmpty.length||proof.explicitEmpty.some(k=>!timeFields.includes(k)||raw[k]!==null))return null;
 const snapshot={...raw,verifiedEmpty:proof.explicitEmpty.slice()},precision={};
 for(const k of timeFields){
  if(raw[k]===null){if(!proof.explicitEmpty.includes(k))return null;precision[k]=null;}
  else {const z=parseTime(raw[k]);if(!z)return null;snapshot[k]=z.iso;precision[k]=z.precision;}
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
   const z=parseTime(a.value);if(!z)return hold("TIME_UNVERIFIED");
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
  for(const k of g){next[k]=r.proposal[k];if(timeFields.includes(k))precision[k]=requestPrecision[k];}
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
