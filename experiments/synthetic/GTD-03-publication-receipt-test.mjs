// 研究候选：独立 Subagent 初版 V8 10/10；协调者加入 3 个反例，初版 10/13，修订版 V8 13/13。
// 合成单次发布回执门（不调用Notion/Google、不写任何外部状态）。
// 只允许既有绑定事件的一次条件更新；无自动重试、无源回写、无新事件/删除。
// receipt 由独占串行协调者在HTTP前可靠持久化；不能证明持久化则不生成发送候选。
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const present=x=>typeof x==="string"&&x.trim()!=="";
const out=(state,extra={})=>({state,willWrite:false,retry:false,writeSource:false,...extra});
const complete=x=>x?.coverageComplete===true&&x.permissionComplete===true&&x.parseClean===true;
const terminal=x=>["cancelled","completed","deleted"].includes(x?.lifecycle);
const identity=(x,r)=>x?.sourceId===r.sourceId&&x?.occurrence===r.occurrence;
const targetIdentity=(x,r)=>x?.calendarId===r.calendarId&&x.eventId===r.eventId&&x.marker===r.marker;
const sameSource=(x,r)=>identity(x,r)&&x.version===r.sourceVersion&&eq(x.proposed,r.desired);
// desired 经前置跨模块合并门产生，规范化时间和提醒字段的精确投影；不在回执门再解析。
function validReceipt(r){
 return r&&["PLANNED","ATTEMPTED"].includes(r.phase)&&["opId","sourceId","occurrence","sourceVersion","calendarId","eventId","marker","expectedEtag"].every(k=>present(r[k]))&&Array.isArray(r.desired)&&r.desired.length===3&&r.desired.every(present);
}
export function prepare(receipt,source,target,gate={}){
 const r=receipt;
 if(!validReceipt(r)||r.phase!=="PLANNED")return out("HOLD_NO_RESEND");
 if(gate.isolated!==true||gate.explicitAuthority!==true||gate.singleWriter!==true||gate.calendarCAS!==true||gate.durableAttemptBeforeSend!==true||gate.priorAttempt!==false)return out("HOLD_NO_VERIFIED_SEND");
 if(!complete(source)||!complete(target))return out("HOLD_INCOMPLETE");
 if(terminal(source)||target.lifecycle!=="active")return out("HOLD_CANCELLED_OR_MISSING");
 if(source.lifecycle!=="active"||!present(source.version))return out("HOLD_SOURCE_UNKNOWN");
 if(target.opId===r.opId)return out("HOLD_NO_RESEND");
 if(!sameSource(source,r)||!targetIdentity(target,r)||target.matchingCount!==1||target.etag!==r.expectedEtag)return out("HOLD_STALE_OR_IDENTITY");
 // source readback 不是source CAS：仅供人类确认的受控单次计划，必须先可靠记录ATTEMPTED。
 return out("ONE_CALENDAR_PATCH_CANDIDATE",{attempt:{...r,phase:"ATTEMPTED"},sourceCAS:false,ifMatch:r.expectedEtag});
}
export function reconcile(r,source,target,response){
 if(!validReceipt(r)||r.phase!=="ATTEMPTED")return out("HOLD_UNKNOWN_ATTEMPT");
 if(!complete(source)||!complete(target))return out("PENDING_RECONCILE_INCOMPLETE");
 if(!identity(source,r))return out("PENDING_RECONCILE_SOURCE_IDENTITY");
 if(terminal(source)||target.lifecycle==="cancelled"||target.lifecycle==="deleted"||target.lifecycle==="missing")return out("HOLD_CANCELLED_NO_RESURRECTION");
 if(source.lifecycle!=="active"||!present(source.version))return out("PENDING_RECONCILE_SOURCE_UNKNOWN");
 if(response?.status!==undefined&&!["success","rejected","unknown"].includes(response.status))return out("PENDING_RECONCILE_RESPONSE_UNKNOWN");
 if(!targetIdentity(target,r)||target.matchingCount!==1)return out("PENDING_RECONCILE_TARGET_IDENTITY");
 if(target.lifecycle!=="active"||!present(target.etag))return out("PENDING_RECONCILE_TARGET_UNKNOWN");
 const applied=target.opId===r.opId&&eq(target.fields,r.desired)&&target.etag!==r.expectedEtag;
 if(response?.status==="success"&&(!present(response.etag)||response.etag!==target.etag))return out("PENDING_RECONCILE_LATER_CHANGE");
 if(!applied)return out("PENDING_RECONCILE_NO_BLIND_RETRY");
 if(response?.status==="rejected")return out("PENDING_RECONCILE_RECEIPT_CONTRADICTION");
 const observed={opId:r.opId,sourceVersion:r.sourceVersion,calendarId:r.calendarId,eventId:r.eventId,etag:target.etag,fields:target.fields.slice()};
 if(!sameSource(source,r))return out("PUBLISHED_SNAPSHOT_SOURCE_CHANGED",{observed,sourceCAS:false,uiCommitAllowed:false});
 return out(response?.status==="success"?"OBSERVED_MATCH":"OBSERVED_MATCH_RESPONSE_UNKNOWN",{observed,sourceCAS:false,uiCommitAllowed:false});
}
export function run(){
 const desired=["2027-01-05T10:00:00Z","2027-01-05T11:00:00Z","popup:2"];
 const p={phase:"PLANNED",opId:"op-1",sourceId:"N1",occurrence:"g1",sourceVersion:"s1",calendarId:"C",eventId:"E",marker:"N1@g1",expectedEtag:"e0",desired};
 const proof={coverageComplete:true,permissionComplete:true,parseClean:true};
 const s={...proof,sourceId:"N1",occurrence:"g1",version:"s1",lifecycle:"active",proposed:desired};
 const before={...proof,calendarId:"C",eventId:"E",marker:"N1@g1",matchingCount:1,lifecycle:"active",etag:"e0",opId:"previous",fields:["A","B","popup:2"]};
 const after={...before,etag:"e1",opId:"op-1",fields:desired};
 const g={isolated:true,explicitAuthority:true,singleWriter:true,calendarCAS:true,durableAttemptBeforeSend:true,priorAttempt:false};
 const initial=prepare(p,s,before,g),r=initial.attempt;
 const success={status:"success",etag:"e1"},unknown={status:"unknown"};
 const cases=[
 ["新发布须先持久阶段，源CAS仍false",()=>initial.state==="ONE_CALENDAR_PATCH_CANDIDATE"&&r.phase==="ATTEMPTED"&&initial.sourceCAS===false&&!initial.willWrite],
 ["成功后源变保留历史承诺但不写回旧计划",()=>{const v=reconcile(r,{...s,version:"s2",proposed:["C","D","popup:2"]},after,success);return v.state==="PUBLISHED_SNAPSHOT_SOURCE_CHANGED"&&v.observed.sourceVersion==="s1"&&!v.writeSource&&!v.uiCommitAllowed}],
 ["响应丢失当前已应用仅回执匹配",()=>{const v=reconcile(r,s,after,unknown);return v.state==="OBSERVED_MATCH_RESPONSE_UNKNOWN"&&!v.retry&&!v.sourceCAS&&!v.uiCommitAllowed}],
 ["响应丢失且第三方后改，旧marker也不能放行",()=>reconcile(r,s,{...after,etag:"e2",fields:["C","D","popup:2"]},unknown).state==="PENDING_RECONCILE_NO_BLIND_RETRY"],
 ["成功回执etag不同，即便字段相同也不能确认",()=>reconcile(r,s,{...after,etag:"e2"},success).state==="PENDING_RECONCILE_LATER_CHANGE"],
 ["完整读回不足即便字段匹配不确认",()=>reconcile(r,s,{...after,coverageComplete:false},success).state==="PENDING_RECONCILE_INCOMPLETE"],
 ["旧源版本或目标etag拒绝执行",()=>prepare(p,{...s,version:"s2"},before,g).state==="HOLD_STALE_OR_IDENTITY"&&prepare(p,s,{...before,etag:"e2"},g).state==="HOLD_STALE_OR_IDENTITY"],
 ["取消先于重试不复活，旧操作不重发",()=>reconcile(r,{...s,lifecycle:"cancelled"},after,unknown).state==="HOLD_CANCELLED_NO_RESURRECTION"&&reconcile(r,s,{...after,lifecycle:"cancelled"},unknown).state==="HOLD_CANCELLED_NO_RESURRECTION"&&prepare(r,s,before,g).state==="HOLD_NO_RESEND"],
 ["未知且仍为旧值绝不重发",()=>reconcile(r,s,before,unknown).state==="PENDING_RECONCILE_NO_BLIND_RETRY"],
 ["缺阶段可靠持久化或独占条件拒绝",()=>prepare(p,s,before,{...g,durableAttemptBeforeSend:false}).state==="HOLD_NO_VERIFIED_SEND"&&prepare(p,s,before,{...g,singleWriter:false}).state==="HOLD_NO_VERIFIED_SEND"],

 ["缺失或未知源生命周期/版本必须拒绝",()=>prepare(p,{...s,lifecycle:"unknown"},before,g).state==="HOLD_SOURCE_UNKNOWN"&&reconcile(r,{...s,lifecycle:undefined},after,success).state==="PENDING_RECONCILE_SOURCE_UNKNOWN"&&reconcile(r,{...s,version:undefined},after,success).state==="PENDING_RECONCILE_SOURCE_UNKNOWN"],
 ["已出现相同操作ID即使账本误报也不重新发送",()=>prepare(p,s,{...before,opId:p.opId},g).state==="HOLD_NO_RESEND"],
 ["异常响应分类不得伪装未知成功",()=>reconcile(r,s,after,{status:"unexpected"}).state==="PENDING_RECONCILE_RESPONSE_UNKNOWN"], ];
 return cases.map(([name,f])=>({name,pass:!!f()}));
}
const result=run();
console.log(JSON.stringify(result,null,2));
if(result.length!==13||result.some(x=>!x.pass))throw Error("synthetic gate mismatch");
