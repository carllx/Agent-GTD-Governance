// 独立数据入口门候选：只验证时间值/快照/显式动作，不替代三方合并、不执行任何写入。
const F=["importance","status","start","end","cutoff"];
const temporal=["start","end","cutoff"];
const own=(o,k)=>Object.hasOwn(o,k);
const same=(a,b)=>a===b;
const hold=(reason)=>({state:"HOLD",reason});
const days=(y,m)=>[31,y%4===0&&(y%100!==0||y%400===0)?29:28,31,30,31,30,31,31,30,31,30,31][m-1];
export function instant(x){
 if(typeof x!=="string")return null;
 const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/.exec(x);
 if(!m)return null;
 const [y,mo,d,h,mi,s]=m.slice(1,7).map(Number);
 if(y<1||mo<1||mo>12||d<1||d>days(y,mo)||h>23||mi>59||s>59||m[7]==="-00:00")return null;
 if(m[7]!=="Z"&&(Number(m[7].slice(1,3))>23||Number(m[7].slice(4,6))>59))return null;
 const n=Date.parse(x);return Number.isFinite(n)?n:null;
}
function snapshot(x){
 if(!x||!F.every(k=>own(x,k)&&x[k]!==undefined)||typeof x.id!=="string"||!x.id.trim()||typeof x.generation!=="string"||!x.generation.trim())return null;
 if(!["high","low","unclassified"].includes(x.importance)||!["active","waiting","completed","cancelled"].includes(x.status))return null;
 if(!Array.isArray(x.verifiedEmpty)||new Set(x.verifiedEmpty).size!==x.verifiedEmpty.length||x.verifiedEmpty.some(k=>!temporal.includes(k)||x[k]!==null))return null;
 const out={...x};
 for(const k of temporal){
  if(x[k]===null){if(!x.verifiedEmpty.includes(k))return null;}
  else {const n=instant(x[k]);if(n===null)return null;out[k]=new Date(n).toISOString();}
 }
 if((out.start===null)!==(out.end===null))return null;
 if(out.start!==null&&instant(out.start)>=instant(out.end))return null;
 return out;
}
export function validate(baseRaw,currentRaw,request,authority={}){
 const b=snapshot(baseRaw),c=snapshot(currentRaw);
 if(!b||!c)return hold("INCOMPLETE_OR_INVALID_SNAPSHOT");
 if(!request||request.id!==b.id||request.generation!==b.generation||c.id!==b.id||c.generation!==b.generation)return hold("ID_OR_GENERATION");
 if(["completed","cancelled"].includes(c.status))return hold("TERMINAL");
 // 当前快照外部突然清空截止，即使读到了null也不能推断已授权。
 if(b.cutoff!==null&&c.cutoff===null)return hold("EXTERNAL_CUTOFF_CLEAR_UNVERIFIED");
 const ks=request.changed_fields,p=request.changes;
 if(!Array.isArray(ks)||new Set(ks).size!==ks.length||!p||typeof p!=="object"||Array.isArray(p)||ks.some(k=>!F.includes(k))||Object.keys(p).length!==ks.length||ks.some(k=>!own(p,k)))return hold("CHANGED_FIELDS_MISMATCH");
 if(ks.includes("start")!==ks.includes("end"))return hold("PLAN_ATOMIC_GROUP");
 const next={...b,verifiedEmpty:[...b.verifiedEmpty]};
 for(const k of ks){
  const a=p[k];if(!a||typeof a!=="object"||!["set","clear"].includes(a.op))return hold("ACTION_INVALID");
  if(k==="cutoff"&&authority.cutoffChange!==true)return hold("CUTOFF_PERMISSION_REQUIRED");
  if(a.op==="clear"){
   if(!temporal.includes(k)||own(a,"value")||((k==="start"||k==="end")&&authority.planClear!==true))return hold("CLEAR_INVALID_OR_UNAUTHORIZED");
   next[k]=null;if(!next.verifiedEmpty.includes(k))next.verifiedEmpty.push(k);
  }else{
   if(!own(a,"value")||a.value===null||a.value===undefined)return hold("SET_NULL_OR_MISSING");
   if(k==="importance"||k==="status")next[k]=a.value;
   else {const n=instant(a.value);if(n===null)return hold("TIMESTAMP_UNVERIFIED");next[k]=new Date(n).toISOString();}
   next.verifiedEmpty=next.verifiedEmpty.filter(x=>x!==k);
  }
 }
 const normalized=snapshot(next);if(!normalized)return hold("INVALID_OR_HALF_EMPTY_PROPOSAL");
 // 不主动改截止，仅检验拟案；实际冲突还需以现态为输入交旧合并门/后续适配器。
 if(normalized.start!==null&&normalized.cutoff!==null&&instant(normalized.end)>instant(normalized.cutoff))return hold("PROPOSED_HARD_CUTOFF_VIOLATION");
 if(ks.every(k=>same(normalized[k],b[k])))return {state:"NO_CHANGE"};
 return {state:"CANDIDATE",base:b,current:c,proposal:normalized,changed_fields:ks.slice(),willWrite:false};
}
export function run(){
 const A="2027-01-05T10:00:00Z",B="2027-01-05T11:00:00Z",C="2027-01-05T12:00:00Z",D="2027-01-05T13:00:00Z";
 const b={id:"B",generation:"g1",importance:"high",status:"active",start:A,end:B,cutoff:D,verifiedEmpty:[]};
 const set=value=>({op:"set",value}),clear={op:"clear"}, req=(changes,fields=Object.keys(changes))=>({id:b.id,generation:b.generation,changed_fields:fields,changes});
 const t=[],check=(n,fn)=>{try{if(!fn())throw Error("assert");t.push({name:n,pass:true})}catch(e){t.push({name:n,pass:false,error:String(e)})}};
 const h=(r,reason)=>r.state==="HOLD"&&r.reason===reason;
 check("遗漏快照字段拒绝",()=>h(validate({...b,cutoff:undefined},b,req({})), "INCOMPLETE_OR_INVALID_SNAPSHOT"));
 check("未核验来源cutoff null拒绝",()=>h(validate({...b,cutoff:null},b,req({})), "INCOMPLETE_OR_INVALID_SNAPSHOT"));
 check("当前硬截止被外部清空即使读到null也HOLD",()=>h(validate(b,{...b,cutoff:null,verifiedEmpty:["cutoff"]},req({})), "EXTERNAL_CUTOFF_CLEAR_UNVERIFIED"));
 check("普通set null不是clear",()=>h(validate(b,b,req({cutoff:set(null)}),{cutoffChange:true}),"SET_NULL_OR_MISSING"));
 check("cutoff NaN不可解析",()=>h(validate(b,b,req({cutoff:set(NaN)}),{cutoffChange:true}),"TIMESTAMP_UNVERIFIED"));
 check("空字符串不是缺失",()=>h(validate(b,b,req({start:set(""),end:set(C)})),"TIMESTAMP_UNVERIFIED"));
 check("半空边界不可解析",()=>h(validate(b,b,req({start:set(null),end:set(C)})),"SET_NULL_OR_MISSING"));
 check("单边changed_fields拒绝",()=>h(validate(b,b,req({start:set(B)})),"PLAN_ATOMIC_GROUP"));
 check("changed_fields遗漏或不匹配拒绝",()=>h(validate(b,b,req({start:set(B),end:set(C)},["start"])),"CHANGED_FIELDS_MISMATCH"));
 check("截止清空未获独立权限拒绝",()=>h(validate(b,b,req({cutoff:clear})),"CUTOFF_PERMISSION_REQUIRED"));
 check("独立授权且显式clear仅候选",()=>{const r=validate(b,b,req({cutoff:clear}),{cutoffChange:true});return r.state==="CANDIDATE"&&r.proposal.cutoff===null&&r.willWrite===false&&b.cutoff===D});
 check("已核验无计划可合法加入计划",()=>{const x={...b,start:null,end:null,verifiedEmpty:["start","end"]};const r=validate(x,x,req({start:set(B),end:set(C)}));return r.state==="CANDIDATE"&&r.proposal.verifiedEmpty.length===0});
 check("半清空拒绝",()=>h(validate(b,b,req({start:clear,end:set(C)}),{planClear:true}),"INVALID_OR_HALF_EMPTY_PROPOSAL"));
 check("明确双清空有权限仅候选不改截止",()=>{const r=validate(b,b,req({start:clear,end:clear}),{planClear:true});return r.state==="CANDIDATE"&&r.proposal.start===null&&r.proposal.end===null&&r.proposal.cutoff===new Date(D).toISOString()&&!r.willWrite});
 check("合法整体改期保持硬截止",()=>{const r=validate(b,b,req({start:set(B),end:set(C)}));return r.state==="CANDIDATE"&&r.proposal.cutoff===new Date(D).toISOString()&&b.cutoff===D});
 check("越硬截止拒绝",()=>h(validate(b,b,req({start:set(D),end:set("2027-01-05T14:00:00Z")})),"PROPOSED_HARD_CUTOFF_VIOLATION"));
 check("无时区/日期级/非法日期/未知offset均拒绝",()=>["2027-01-05T10:00:00","2027-01-05","2027-02-30T10:00:00Z","2027-01-05T10:00:00-00:00"].every(x=>h(validate(b,b,req({start:set(x),end:set(C)})),"TIMESTAMP_UNVERIFIED")));
 check("明确offset同瞬间不误报修改",()=>validate(b,b,req({start:set("2027-01-05T18:00:00+08:00"),end:set("2027-01-05T19:00:00+08:00")})).state==="NO_CHANGE");
 check("同值动作无变化",()=>validate(b,b,req({importance:set("high")})).state==="NO_CHANGE");
 check("快照未核验半空计划拒绝",()=>h(validate({...b,start:null,verifiedEmpty:["start"]},b,req({})),"INCOMPLETE_OR_INVALID_SNAPSHOT"));
 return t;
}
const results=run();
console.log(JSON.stringify({passed:results.filter(x=>x.pass).length,total:results.length,results},null,2));
if(results.some(x=>!x.pass))throw Error("synthetic mismatch");
