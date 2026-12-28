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


// Gemini v16 静态反审之后：新增旧请求迟到、取消残留及人工状态文本；V8实际9/9。
// 极简人工恢复提示候选；只消费已证明的回读，不执行实际移除、作废或再发布。
// 旧请求终结由下方 classifyAttempt 的可信传输分类判定；人工观察旧日历值或自报布尔值不能代替。
export function recoveryAdvice(r,source,target,response,extra={}){
 const common={willWrite:false,retry:false,writeSource:false,deleteAllowed:false,newPlanAllowed:false};
 const result=reconcile(r,source,target,response);
 const proven=validReceipt(r)&&r.phase==="ATTEMPTED"&&complete(target)&&targetIdentity(target,r)&&target.matchingCount===1&&target.lifecycle==="active"&&Array.isArray(target.fields)&&target.fields.length===3&&target.fields.every(present)&&present(target.etag);
 const current=proven?target.fields.slice(0,2):null;
 const msg=(label,action,details={})=>({...common,state:result.state,label,current,action,...details});
 if(result.state==="HOLD_CANCELLED_NO_RESURRECTION"){
  if(proven&&complete(source)&&identity(source,r)&&terminal(source))return msg("事项已取消／关闭，勿复活","核对仍存在的原绑定日历事件；确认无需保留后再单独处理。");
  return msg(complete(source)&&identity(source,r)&&terminal(source)?"事项已取消／关闭，勿复活":"日历事件已取消、删除或不可见","核对来源和日历身份，不自动清理或重新创建。");
 }
 if(result.state==="PUBLISHED_SNAPSHOT_SOURCE_CHANGED"||result.state==="OBSERVED_MATCH"||result.state==="OBSERVED_MATCH_RESPONSE_UNKNOWN"){
  return msg(result.state==="PUBLISHED_SNAPSHOT_SOURCE_CHANGED"?"日历观察已匹配，源已变更":"日历当前值已匹配","不自动重试、不覆盖来源；尚未证明设备提醒。");
 }
 // 只可建议人工建立新计划，不能自行使旧请求失效，也不返回可执行发送候选。
 if(result.state==="PENDING_RECONCILE_NO_BLIND_RETRY"&&proven&&target.etag===r.expectedEtag&&target.opId!==r.opId&&complete(source)&&source.lifecycle==="active"&&sameSource(source,r)&&["NOT_SENT","DEFINITIVE_REJECTED"].includes(classifyAttempt(r,extra.attemptEvidence,target).attemptOutcome)&&extra.operatorConfirmed===true&&extra.oldOpRetiredDurable===true&&present(extra.freshOpId)&&extra.freshOpId!==r.opId&&extra.freshOpId!==target.opId&&extra.freshOpIdUnused===true){
  return msg("旧请求已终结且远端保持旧版","旧操作已可靠作废；从最新来源和日历版本重新走审批、预检和新操作。不复用旧操作ID。");
 }
 return msg("待人工核对","不自动重试；先核对来源与日历现状。");
}
export function runRecovery(){
 const proof={coverageComplete:true,permissionComplete:true,parseClean:true},fields=["2027-01-05T10:00:00Z","2027-01-05T11:00:00Z","popup:2"];
 const r={phase:"ATTEMPTED",opId:"op1",sourceId:"N",occurrence:"g1",sourceVersion:"s1",calendarId:"C",eventId:"E",marker:"N@g1",expectedEtag:"e0",desired:fields};
 const s={...proof,sourceId:"N",occurrence:"g1",version:"s1",lifecycle:"active",proposed:fields},t={...proof,calendarId:"C",eventId:"E",marker:"N@g1",matchingCount:1,lifecycle:"active",etag:"e0",opId:"prior",fields:["2027-01-05T08:00:00Z","2027-01-05T09:00:00Z","popup:2"]};
 const a={...t,etag:"e1",opId:"op1",fields},unknown={status:"unknown"},e={attemptEvidence:{trustedTransport:true,fingerprint:wireFingerprint(r),durableNoDispatch:true,wireCount:0,noPendingDispatch:true},operatorConfirmed:true,oldOpRetiredDurable:true,freshOpId:"op2",freshOpIdUnused:true};
 const test=[
 ["旧版本仍在+人工确认不能证明旧请求不会迟到",()=>recoveryAdvice(r,s,t,unknown,{...e,attemptEvidence:undefined,attemptTerminal:true}).label==="待人工核对"],
 ["旧请求可靠终结但未持久作废，不建议新计划",()=>recoveryAdvice(r,s,t,unknown,{...e,oldOpRetiredDurable:false}).label==="待人工核对"],
 ["新ID重用旧ID或当前目标使用过的ID均拒绝",()=>[r.opId,t.opId].every(id=>recoveryAdvice(r,s,t,unknown,{...e,freshOpId:id}).label==="待人工核对")],
 ["新ID是否使用未知，拒绝",()=>recoveryAdvice(r,s,t,unknown,{...e,freshOpIdUnused:false}).label==="待人工核对"],
 ["旧请求可信终结、作废、同意和新ID同满足也只建议走完整新流程",()=>{const v=recoveryAdvice(r,s,t,unknown,e);return v.label==="旧请求已终结且远端保持旧版"&&!v.newPlanAllowed&&!v.willWrite&&!v.retry}],
 ["源取消后目标仍活跃只建议核对残留且不自动删除",()=>{const v=recoveryAdvice(r,{...s,lifecycle:"cancelled"},a,unknown,e);return v.action.includes("原绑定")&&!v.deleteAllowed&&!v.willWrite&&!v.retry}],
 ["目标身份/覆盖不确证时，不显示当前时段或建议特定删除",()=>{const v=recoveryAdvice(r,{...s,lifecycle:"cancelled"},{...a,eventId:"other"},unknown,e);return v.current===null&&!v.action.includes("原绑定")&&!v.deleteAllowed}],
 ["丢响应观察匹配但来源变更，仅显示当前日历时段",()=>{const v=recoveryAdvice(r,{...s,version:"s2"},a,unknown,e);return v.label==="日历观察已匹配，源已变更"&&eq(v.current,fields.slice(0,2))&&!v.writeSource&&!v.retry}],
 ["日历事件缺失不能把活动源误叫已取消",()=>{const v=recoveryAdvice(r,s,{...t,lifecycle:"missing"},unknown,e);return v.label==="日历事件已取消、删除或不可见"&&v.current===null&&!v.deleteAllowed}],
 ];
 return test.map(([name,f])=>({name,pass:!!f()}));
}
const recoveryResults=runRecovery();
console.log(JSON.stringify(recoveryResults,null,2));
if(recoveryResults.length!==9||recoveryResults.some(x=>!x.pass))throw Error('synthetic recovery advice mismatch');


// 传输证据候选：只分类经可信执行器提供的证据，不自行发请求、锁定事件或生成新计划。
// 官方 versions/If-Match、errors、Apps Script advanced Calendar；结构化原始请求证据未实机获取。
function wireFingerprint(r){return JSON.stringify([r.opId,r.sourceId,r.occurrence,r.sourceVersion,r.calendarId,r.eventId,r.marker,r.expectedEtag,r.desired]);}
export function classifyAttempt(r,proof,target){
 const fence=validReceipt(r)&&complete(target)&&targetIdentity(target,r)&&target.matchingCount===1&&target.lifecycle==="active"&&present(target.etag)&&target.etag!==r.expectedEtag?"OLD_ETAG_RETIRED_OBSERVED":"NONE";
 // wireSettled 仅为本次传输已明确结束；terminal 保留旧研究消费者兼容别名，不代表业务终结或写权限。
 const result=(attemptOutcome,wireSettled,wireOutcome=attemptOutcome,liveStatus="UNVERIFIED")=>({attemptOutcome,wireSettled,terminal:wireSettled,wireOutcome,liveStatus,remoteFence:fence,willWrite:false,retry:false,newPlanAllowed:false});
 if(!validReceipt(r)||r.phase!=="ATTEMPTED"||proof?.trustedTransport!==true||proof.fingerprint!==wireFingerprint(r))return result("UNKNOWN",false);
 if(proof.durableNoDispatch===true&&proof.wireCount===0&&proof.noPendingDispatch===true)return result("NOT_SENT",true);
 if(proof.method!=="PATCH"||proof.wireCount!==1||proof.noImplicitRetry!==true||proof.boundResponse!==true||proof.noPendingDispatch!==true||!present(proof.wireId)||proof.responseWireId!==proof.wireId||proof.ifMatch!==r.expectedEtag)return result("UNKNOWN",false);
 if(proof.httpStatus===412&&proof.errorReason==="conditionNotMet")return result("DEFINITIVE_REJECTED",true);
 // 同一可信2xx响应的历史事实独立于最新目标可用态；只允许旧的严格活动匹配提升业务观察。
 if(Number.isInteger(proof.httpStatus)&&proof.httpStatus>=200&&proof.httpStatus<300&&proof.responseEventId===r.eventId&&present(proof.responseEtag)){
  const ack=(liveStatus,attemptOutcome="UNKNOWN")=>result(attemptOutcome,true,"ACK_2XX_BOUND",liveStatus);
  if(!complete(target))return ack("TARGET_UNVERIFIED_POST_ACK");
  if(!targetIdentity(target,r)||target.matchingCount!==1)return ack("TARGET_IDENTITY_UNVERIFIED_POST_ACK");
  if(["cancelled","deleted","completed","missing"].includes(target.lifecycle))return ack("TARGET_NOT_ACTIVE_POST_ACK");
  if(target.lifecycle!=="active"||!present(target.etag))return ack("TARGET_UNVERIFIED_POST_ACK");
  if(proof.responseEtag!==target.etag||target.etag===r.expectedEtag||target.opId!==r.opId||!eq(target.fields,r.desired))return ack("SUPERSEDED_OR_DRIFTED_POST_ACK");
  return ack("ACTIVE_MATCH","ACK_APPLIED_OBSERVED");
 }
 return result("UNKNOWN",false);
}
export function runAttemptEvidence(){
 const fields=["2027-01-05T10:00:00Z","2027-01-05T11:00:00Z","popup:2"],r={phase:"ATTEMPTED",opId:"op1",sourceId:"N",occurrence:"g1",sourceVersion:"s1",calendarId:"C",eventId:"E",marker:"N@g1",expectedEtag:"e0",desired:fields};
 const t={coverageComplete:true,permissionComplete:true,parseClean:true,calendarId:"C",eventId:"E",marker:"N@g1",matchingCount:1,lifecycle:"active",etag:"e0",opId:"prior",fields:["A","B","popup:2"]};
 const after={...t,etag:"e1",opId:r.opId,fields};
 const proof={trustedTransport:true,fingerprint:wireFingerprint(r),method:"PATCH",wireCount:1,noImplicitRetry:true,noPendingDispatch:true,boundResponse:true,wireId:"wire1",responseWireId:"wire1",ifMatch:"e0",httpStatus:412,errorReason:"conditionNotMet"};
 const tests=[
 ["wireSettled与旧terminal严格并存，活动匹配及非活动均不授权写",()=>[proof,{...proof,httpStatus:200,responseEventId:"E",responseEtag:"e1"},{...proof,httpStatus:undefined}].every(p=>[after,{...after,lifecycle:"cancelled"},undefined].every(t=>{const v=classifyAttempt(r,p,t);return v.wireSettled===v.terminal&&!v.willWrite&&!v.retry&&!v.newPlanAllowed;}))],
 ["同一唯一原PATCH明确前置拒绝",()=>classifyAttempt(r,proof,t).attemptOutcome==="DEFINITIVE_REJECTED"],
 ["隐式重试未知/多次传输的412不证明原请求",()=>[ {...proof,noImplicitRetry:false},{...proof,wireCount:2}].every(x=>!classifyAttempt(r,x,t).wireSettled)],
 ["其他方法/其他请求/回执指纹不合的412拒绝",()=>[{...proof,method:"GET"},{...proof,responseWireId:"other"},{...proof,fingerprint:"wrong"}].every(x=>!classifyAttempt(r,x,t).wireSettled)],
 ["泛化其他4xx或仅文字匹配不算终结",()=>[{...proof,httpStatus:404},{...proof,errorReason:"precondition string only"}].every(x=>!classifyAttempt(r,x,t).wireSettled)],
 ["超时、等待或脚本终止即使etag旧值也UNKNOWN",()=>!classifyAttempt(r,{...proof,httpStatus:undefined,elapsedMinutes:30,scriptStatus:"TERMINATED"},t).wireSettled],
 ["新etag只是当前旧条件退休观察，历史未知",()=>{const v=classifyAttempt(r,{...proof,httpStatus:undefined},after);return v.remoteFence==="OLD_ETAG_RETIRED_OBSERVED"&&v.attemptOutcome==="UNKNOWN"&&!v.wireSettled}],
 ["关联成功并同ID、操作标记、字段、新etag匹配只算观察",()=>classifyAttempt(r,{...proof,httpStatus:200,responseEventId:"E",responseEtag:"e1"},after).attemptOutcome==="ACK_APPLIED_OBSERVED"],
 ["取消、删除、失联或未知生命周期的残留字段不能证明发布成功",()=>["cancelled","deleted","missing","unknown","completed",undefined].every(lifecycle=>{const v=classifyAttempt(r,{...proof,httpStatus:200,responseEventId:"E",responseEtag:"e1"},{...after,lifecycle});return v.attemptOutcome==="UNKNOWN"&&v.wireSettled&&v.wireOutcome==="ACK_2XX_BOUND"&&v.liveStatus===(["cancelled","deleted","missing","completed"].includes(lifecycle)?"TARGET_NOT_ACTIVE_POST_ACK":"TARGET_UNVERIFIED_POST_ACK")&&!v.willWrite&&!v.retry&&!v.newPlanAllowed;})],
 ["2xx已绑定但当前读回缺失/权限不全，不丢传输事实或假称业务成功",()=>[undefined,{...after,permissionComplete:false}].every(t=>{const v=classifyAttempt(r,{...proof,httpStatus:200,responseEventId:"E",responseEtag:"e1"},t);return v.wireSettled&&v.wireOutcome==="ACK_2XX_BOUND"&&v.liveStatus==="TARGET_UNVERIFIED_POST_ACK"&&v.attemptOutcome==="UNKNOWN"&&!v.retry&&!v.newPlanAllowed;})],
 ["2xx原事件正确但当前身份或重复数错误，保留传输事实不报业务可用",()=>[{...after,marker:"foreign"},{...after,matchingCount:2}].every(t=>{const v=classifyAttempt(r,{...proof,httpStatus:200,responseEventId:"E",responseEtag:"e1"},t);return v.wireSettled&&v.wireOutcome==="ACK_2XX_BOUND"&&v.liveStatus==="TARGET_IDENTITY_UNVERIFIED_POST_ACK"&&v.attemptOutcome==="UNKNOWN"&&!v.willWrite;})],
 ["2xx后目标etag/字段/操作标记变动，历史已收到而当前偏移",()=>[{...after,etag:"e2"},{...after,fields:["C","D","popup:2"]},{...after,opId:"later"},{...after,etag:"e0"}].every(t=>{const v=classifyAttempt(r,{...proof,httpStatus:200,responseEventId:"E",responseEtag:"e1"},t);return v.wireSettled&&v.wireOutcome==="ACK_2XX_BOUND"&&v.liveStatus==="SUPERSEDED_OR_DRIFTED_POST_ACK"&&v.attemptOutcome==="UNKNOWN"&&!v.retry&&!v.newPlanAllowed;})],
 ["2xx回执未绑定或缺返回事件身份/etag，不可确证传输终结",()=>[{...proof,httpStatus:200,responseEventId:"other",responseEtag:"e1"},{...proof,httpStatus:200,responseEventId:"E"},{...proof,httpStatus:200,responseEventId:"E",responseEtag:"e1",boundResponse:false}].every(p=>{const v=classifyAttempt(r,p,after);return !v.wireSettled&&v.wireOutcome==="UNKNOWN"&&v.liveStatus==="UNVERIFIED";})],
 ["已绑定2xx即使人工确认旧版本、声称作废，也不许恢复流程建议新计划",()=>{const source={coverageComplete:true,permissionComplete:true,parseClean:true,sourceId:r.sourceId,occurrence:r.occurrence,version:r.sourceVersion,lifecycle:"active",proposed:fields};const v=recoveryAdvice(r,source,t,{status:"unknown"},{attemptEvidence:{...proof,httpStatus:200,responseEventId:"E",responseEtag:"e1"},operatorConfirmed:true,oldOpRetiredDurable:true,freshOpId:"op2",freshOpIdUnused:true});return v.label==="待人工核对"&&!v.retry&&!v.newPlanAllowed&&!v.willWrite;}],
 ["可靠未发送且无待发送项才可证没发",()=>classifyAttempt(r,{...proof,wireCount:0,durableNoDispatch:true,noPendingDispatch:true},t).attemptOutcome==="NOT_SENT"&&!classifyAttempt(r,{...proof,wireCount:0,durableNoDispatch:true,noPendingDispatch:false},t).wireSettled],
 ];
 return tests.map(([name,f])=>({name,pass:!!f()}));
}
const attemptTests=runAttemptEvidence();
console.log(JSON.stringify(attemptTests,null,2));
if(attemptTests.length!==15||attemptTests.some(x=>!x.pass))throw Error("synthetic attempt evidence mismatch");
