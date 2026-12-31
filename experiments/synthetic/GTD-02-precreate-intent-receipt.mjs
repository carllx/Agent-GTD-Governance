// GTD-02 G1：Calendar创建前意图收据，纯合成，不调用API，不实现持久化/CAS。
const str=x=>typeof x==='string'&&x.length>0&&x===x.trim()&&!/[\u0000-\u001f\u007f]/.test(x)&&!x.startsWith('@')&&!x.startsWith('~');
const deny=(state,extra={})=>({state,willWrite:false,retry:false,...extra});
const utc=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const valid=i=>i&&['managed','calendar-only'].includes(i.route)&&i.explicit===true&&['opId','origin','itemId','account','calendarId','revision'].every(k=>str(i[k]))&&i.occurrence==='single'&&Array.isArray(i.plan)&&i.plan.length===3&&str(i.plan[0])&&utc(i.plan[1])&&utc(i.plan[2])&&i.plan[1]<i.plan[2];
// projection only after validation: every security-relevant field explicit, titles never used as identity.
const fp=i=>JSON.stringify([i.opId,i.origin,i.itemId,i.account,i.calendarId,i.revision,i.route,i.occurrence,i.plan]);
const slot=i=>JSON.stringify([i.origin,i.itemId]); // globally unique authenticated origin + item; account/route/revision changes cannot bypass reservation
const src=(a,c,e)=>JSON.stringify([a,c,e]);
const bindFp=(i,r,v,g)=>JSON.stringify([fp(i),r.grantId,src(i.account,i.calendarId,r.eventId),v.version,g.targetWorkspace,g.targetContainer]);
const stage=['SUBMITTED','UNKNOWN_HOLD','ACKED','VERIFIED'];
function receipt(r){
 if(!r||!valid(r.intent)||!stage.includes(r.stage)||!str(r.grantId))return false;
 const id=Object.hasOwn(r,'eventId'),ver=Object.hasOwn(r,'version');
 return ['SUBMITTED','UNKNOWN_HOLD'].includes(r.stage)?!id&&!ver:r.stage==='ACKED'?id&&str(r.eventId)&&!ver:id&&str(r.eventId)&&ver&&str(r.version);
}
function book(rows){
 return Array.isArray(rows)&&rows.every(receipt)&&new Set(rows.map(r=>r.intent.opId)).size===rows.length&&new Set(rows.map(r=>slot(r.intent))).size===rows.length&&new Set(rows.filter(r=>r.eventId).map(r=>src(r.intent.account,r.intent.calendarId,r.eventId))).size===rows.filter(r=>r.eventId).length;
}
function permit(i,g,now,needed){
 return g?.verifiedCurrent===true&&str(g.id)&&g.state==='GRANTED'&&g.fingerprint===fp(i)&&utc(now)&&utc(g.grantedAt)&&utc(g.expiresAt)&&g.grantedAt<=now&&now<g.expiresAt&&g.scope===needed;
}
function prepare(i,rows,g,guard,now){
 if(!valid(i))return deny('CLARIFY_OR_UNSUPPORTED');
 if(!book(rows))return deny('INVALID_LEDGER_HOLD');
 if(rows.some(r=>r.intent.opId===i.opId||slot(r.intent)===slot(i)))return deny('HISTORY_HOLD_NO_REPLAY');
 if(!permit(i,g,now,'calendar-create')||guard?.singleWriter!==true||guard?.durableAppendAvailable!==true||guard?.priorAttemptNeverSent!==true)return deny('PREFLIGHT_HOLD');
 return deny('PERSIST_BEFORE_SEND_CANDIDATE',{receipt:{intent:JSON.parse(JSON.stringify(i)),grantId:g.id,stage:'SUBMITTED'}});
}
// A returned SUBMITTED candidate does not authorize transmission; trusted host must durably append, atomically reserve and recheck permit immediately before dispatch.
// Duplicate response delivery/late responses only exact ledger snapshot; unknown never blind retry.
function ack(r,w,rows){
 if(!receipt(r)||r.stage!=='SUBMITTED'||!book(rows)||rows.filter(x=>x.stage===r.stage&&x.grantId===r.grantId&&fp(x.intent)===fp(r.intent)).length!==1)return deny('HISTORY_ONLY');
 const i=r.intent, ok=w?.trusted===true&&w.wireCount===1&&w.outcome==='SUCCESS'&&w.opId===i.opId&&w.fingerprint===fp(i)&&w.account===i.account&&w.calendarId===i.calendarId&&w.occurrence==='single'&&str(w.eventId)&&!rows.some(x=>x.eventId&&src(x.intent.account,x.intent.calendarId,x.eventId)===src(i.account,i.calendarId,w.eventId));
 return ok?deny('ACK_ID_RECHECK',{receipt:{...r,stage:'ACKED',eventId:w.eventId}}):deny('UNKNOWN_HOLD_NO_REPLAY',{receipt:{...r,stage:'UNKNOWN_HOLD'}});
}
function observed(r,v,rows,g,now){
 if(!receipt(r)||!['ACKED','VERIFIED'].includes(r.stage)||!book(rows)||rows.filter(x=>x.stage===r.stage&&x.grantId===r.grantId&&x.eventId===r.eventId&&x.version===r.version&&fp(x.intent)===fp(r.intent)).length!==1)return deny('UNKNOWN_HOLD_NO_REPLAY');
 const i=r.intent, samePlan=Array.isArray(v?.plan)&&v.plan.length===3&&i.plan.every((x,k)=>v.plan[k]===x);
 if(v?.verified!==true||v.account!==i.account||v.calendarId!==i.calendarId||v.eventId!==r.eventId||v.occurrence!=='single'||v.lifecycle!=='active'||!str(v.version)||!samePlan||r.stage==='VERIFIED'&&r.version!==v.version)return deny('SOURCE_CHANGED_OR_UNKNOWN_HOLD');
 const history={...r,stage:'VERIFIED',version:v.version};
 if(i.route==='calendar-only')return deny('CALENDAR_ONLY_VERIFIED',{receipt:history});
 // A distinct CURRENT human-approved binding scope prevents stale/revoked calendar-create permission from authorizing Notion writes.
 if(!permit(i,g,now,'notion-bind')||g.calendarCreateGrantState!=='GRANTED'||g.calendarCreateGrantId!==r.grantId||g.bindingKey!==src(i.account,i.calendarId,r.eventId)||g.sourceVersion!==v.version||!str(g.targetWorkspace)||!str(g.targetContainer)||g.bindingFingerprint!==bindFp(i,r,v,g))return deny('MANAGED_SOURCE_OBSERVED_BIND_HOLD',{receipt:history});
 return deny('MANAGED_SOURCE_BIND_CANDIDATE',{receipt:history,source:['google-calendar-event',i.calendarId,r.eventId],sourceScope:i.account,sourceVersion:v.version,targetScope:g.targetWorkspace,targetContainer:g.targetContainer});
}
function run(){
 const now='2031-01-01T08:00:00.000Z', i={opId:'op-A',origin:'fixture-message-1',itemId:'item-1',account:'fixture-account-A',calendarId:'fixture-calendar-A',revision:'v1',occurrence:'single',route:'managed',explicit:true,plan:['同名','2031-01-03T00:00:00.000Z','2031-01-03T00:15:00.000Z']};
 const grant=j=>({verifiedCurrent:true,id:'grant-cal',state:'GRANTED',scope:'calendar-create',fingerprint:fp(j),grantedAt:'2031-01-01T07:00:00.000Z',expiresAt:'2031-01-01T09:00:00.000Z'});
 const g=grant(i), guard={singleWriter:true,durableAppendAvailable:true,priorAttemptNeverSent:true};
 const p=prepare(i,[],g,guard,now),r=p.receipt,w={trusted:true,wireCount:1,outcome:'SUCCESS',opId:i.opId,fingerprint:fp(i),account:i.account,calendarId:i.calendarId,eventId:'E1',occurrence:'single'};
 const a=ack(r,w,[r]).receipt,v={verified:true,account:i.account,calendarId:i.calendarId,eventId:'E1',occurrence:'single',lifecycle:'active',version:'ver1',plan:i.plan};
 const bg={...g,id:'grant-bind',scope:'notion-bind',calendarCreateGrantState:'GRANTED',calendarCreateGrantId:g.id,bindingKey:src(i.account,i.calendarId,w.eventId),sourceVersion:'ver1',targetWorkspace:'fixture-workspace',targetContainer:'fixture-notion'};
 bg.bindingFingerprint=bindFp(i,a,v,bg);
 const result=observed(a,v,[a],bg,now);
 const cases=[
 ['managed explicit creates receipt candidate',()=>p.state==='PERSIST_BEFORE_SEND_CANDIDATE'],
 ['calendar-only no mirror',()=>{const j={...i,route:'calendar-only'},q=prepare(j,[],grant(j),guard,now).receipt,b=ack(q,{...w,fingerprint:fp(j)},[q]).receipt;return observed(b,v,[b],{...bg,fingerprint:fp(j)},now).state==='CALENDAR_ONLY_VERIFIED'}],
 ['unknown and unstated intent',()=>[prepare({...i,route:'unknown'},[],g,guard,now),prepare({...i,explicit:false},[],g,guard,now)].every(x=>x.state==='CLARIFY_OR_UNSUPPORTED')],
 ['missing authority',()=>prepare(i,[],null,guard,now).state==='PREFLIGHT_HOLD'],
 ['wrong scope and fingerprint',()=>[prepare(i,[],{...g,scope:'notion-bind'},guard,now),prepare({...i,calendarId:'fixture-other'},[],g,guard,now)].every(x=>x.state==='PREFLIGHT_HOLD')],
 ['expiry inclusive, future grant, revoke',()=>[prepare(i,[],g,guard,g.expiresAt),prepare(i,[],{...g,grantedAt:g.expiresAt},guard,now),prepare(i,[],{...g,state:'REVOKED'},guard,now)].every(x=>x.state==='PREFLIGHT_HOLD')],
 ['invalid UTC date',()=>prepare(i,[],{...g,expiresAt:'2031-02-30T09:00:00.000Z'},guard,now).state==='PREFLIGHT_HOLD'],
 ['private persistence and writer unknown',()=>[prepare(i,[],g,{...guard,durableAppendAvailable:false},now),prepare(i,[],g,{...guard,singleWriter:false},now)].every(x=>x.state==='PREFLIGHT_HOLD')],
 ['same op replay, changed op same item replay',()=>[prepare(i,[r],g,guard,now),prepare({...i,opId:'op-B'},[r],grant({...i,opId:'op-B'}),guard,now)].every(x=>x.state==='HISTORY_HOLD_NO_REPLAY')],
 ['same origin item new account/op/grant cannot replay',()=>{const j={...i,opId:'op-B',account:'other-account',calendarId:'other-calendar'};return prepare(j,[r],grant(j),guard,now).state==='HISTORY_HOLD_NO_REPLAY'}],
 ['same title different request item independent',()=>{const j={...i,opId:'op-B',itemId:'item-2'};return prepare(j,[r],grant(j),guard,now).state==='PERSIST_BEFORE_SEND_CANDIDATE'}],
 ['unknown effect stays held',()=>{const u=ack(r,{outcome:'TIMEOUT'},[r]);return u.state==='UNKNOWN_HOLD_NO_REPLAY'&&prepare(i,[u.receipt],g,guard,now).state==='HISTORY_HOLD_NO_REPLAY'&&observed(u.receipt,v,[u.receipt],bg,now).state==='UNKNOWN_HOLD_NO_REPLAY'}],
 ['wrong calendar/account/wire/op/no result ID',()=>[{...w,calendarId:'other'},{...w,account:'other'},{...w,wireCount:2},{...w,opId:'other'},{...w,eventId:null}].every(x=>ack(r,x,[r]).state==='UNKNOWN_HOLD_NO_REPLAY')],
 ['already acked cannot re-ack',()=>ack(a,w,[a]).state==='HISTORY_ONLY'],
 ['receipt tamper or missing',()=>ack({...r,grantId:'other'},w,[r]).state==='HISTORY_ONLY'&&ack(r,w,[]).state==='HISTORY_ONLY'],
 ['readback exact composite and binding grant',()=>result.state==='MANAGED_SOURCE_BIND_CANDIDATE'&&result.source.join('/').endsWith('/fixture-calendar-A/E1')],
 ['calendar create approval not Notion grant',()=>observed(a,v,[a],g,now).state==='MANAGED_SOURCE_OBSERVED_BIND_HOLD'],
 ['revoked/expired binding',()=>[observed(a,v,[a],{...bg,state:'REVOKED'},now),observed(a,v,[a],bg,bg.expiresAt),observed(a,v,[a],{...bg,calendarCreateGrantState:'REVOKED'},now)].every(x=>x.state==='MANAGED_SOURCE_OBSERVED_BIND_HOLD')],
 ['same-title wrong ID or scope',()=>[{...v,eventId:'other'},{...v,calendarId:'other'},{...v,account:'other'},{...v,lifecycle:'cancelled'},{...v,plan:['同名',i.plan[1],'2031-01-03T00:20:00.000Z']}].every(x=>observed(a,x,[a],bg,now).state==='SOURCE_CHANGED_OR_UNKNOWN_HOLD')],
 ['wrong binding key/sourceVersion/grant lineage',()=>[{...bg,bindingKey:'other'},{...bg,sourceVersion:'other'},{...bg,calendarCreateGrantId:'other'}].every(x=>observed(a,v,[a],x,now).state==='MANAGED_SOURCE_OBSERVED_BIND_HOLD')],
 ['target workspace/container tamper or absent binding fingerprint',()=>[{...bg,targetWorkspace:'other'},{...bg,targetContainer:'other'},{...bg,bindingFingerprint:undefined}].every(x=>observed(a,v,[a],x,now).state==='MANAGED_SOURCE_OBSERVED_BIND_HOLD')],
 ['same calendar/event across accounts distinct, same exact composite collision',()=>{const j={...i,opId:'op-B',itemId:'item-2'},b={intent:j,stage:'ACKED',eventId:'E1',grantId:'gB'};return ack(r,w,[r,b]).state==='UNKNOWN_HOLD_NO_REPLAY'&&book([a,{...b,intent:{...j,account:'other-account'}}])}],
 ['unsupported occurrence',()=>prepare({...i,occurrence:'recurring'},[],g,guard,now).state==='CLARIFY_OR_UNSUPPORTED'],
 ['readback prior verified source changed',()=>{const h=result.receipt;return observed(h,{...v,version:'changed'},[h],bg,now).state==='SOURCE_CHANGED_OR_UNKNOWN_HOLD'}],
 ['corrupt ledger and duplicate id',()=>prepare(i,[null],g,guard,now).state==='INVALID_LEDGER_HOLD'&&prepare(i,[r,r],g,guard,now).state==='INVALID_LEDGER_HOLD'],
 ['outputs never write or retry',()=>[p,ack(r,w,[r]),result,prepare(i,[r],g,guard,now),ack(r,{outcome:'TIMEOUT'},[r])].every(x=>!x.willWrite&&!x.retry)]
 ]; const results=cases.map(([name,f])=>({name,pass:f()}));return {passed:results.filter(x=>x.pass).length,total:results.length,results};
}
const result=run();
console.log(JSON.stringify(result));
if(result.passed!==result.total)throw new Error('Synthetic G1 checks failed');
