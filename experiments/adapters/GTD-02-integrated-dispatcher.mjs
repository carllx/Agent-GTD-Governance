// UNDEPLOYED integration boundary, assembled from independently fixed candidates:
// real-time controller af846a43fa1ee0ba2a954916ad0ec287dcc4c81c; exact ACK adapter b9a45c0230118d55a228e6009fcb8d6d60a9e6de;
// originally tested private ledger 3d12fce2a440d8dbb1859fc7c6f0c189a61c5de8 (new exact ACK bridge here is not that OS test).
// No real user records, credentials, automatic deployment or direct Google Tasks connector. Private host must attest actual tool results.
import {readRequests,calendarReceipt,notionReceipt,writeRequest,verifyPostread,tools} from "./GTD-02-connector-boundary.mjs";
const cp=x=>JSON.parse(JSON.stringify(x)),canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const eq=(a,b)=>JSON.stringify(canon(a))===JSON.stringify(canon(b));
const str=x=>typeof x==="string"&&x.length>0,iso=x=>str(x)&&Number.isFinite(Date.parse(x))&&new Date(Date.parse(x)).toISOString()===x;
const fail=s=>{throw new Error(s);};
const unknown=()=>({verified:false,state:"UNKNOWN",retry:false});
const fullFrozen=x=>!x||typeof x!=="object"||Object.isFrozen(x)&&Object.values(x).every(fullFrozen);
const fresh=(p,now)=>iso(now)&&iso(p?.now)&&iso(p?.expires)&&Date.parse(now)>=Date.parse(p.now)&&Date.parse(now)<Date.parse(p.expires)&&Number.isSafeInteger(p.maxAgeMs)&&p.maxAgeMs>0&&p.maxAgeMs<=120000;
function sameGrant(a,b){
 return a?.epoch===b?.epoch&&a.owner===b.owner&&eq(a.ids,b.ids)&&a.slot===b.slot&&b.approvalCurrent===true&&b.unsealed===true&&b.onlyWriterAttested===true&&b.production===false&&b.actualSlot===true&&b.maxAgeMs<=a.maxAgeMs&&Date.parse(b.expires)<=Date.parse(a.expires)&&Date.parse(b.now)>=Date.parse(a.now)&&eq(a.approved,b.approved)&&eq(a.publish,b.publish)&&eq(a.restoreApproved,b.restoreApproved)&&eq(a.restoreOriginal,b.restoreOriginal)&&eq(a.restoreExpected,b.restoreExpected);
}
// Partial transport; not a triad. Construction itself does no IO. It uses exact opaque response envelopes from a PRIVATE,
// separately authorized host. Notion parser and ACK decoder remain absent in this repository: missing -> HOLD, never infer.
// Host contract: clock() actual ISO UTC; currentPolicy(p) -> {policy,scope} from a fresh authoritative read during that call (not a cached grant); invoke(tool,args) -> {tool,args,invocationId,completedAt,result}.
// invoke must execute once, without automatic retries, correlate actual native tool response to supplied request, and never forge response evidence.
// calendarAttestation(readEnvelope) must independently prove bound calendar and UTC original zone; notionParse(readEnvelopes) must
// retain exact raw property representations/schema/identity/pagination/precision; notionAck(writeEnvelope,reservation) must prove native synchronous exact ACK.
export function createPartialTransport({c,binding,initialPolicy,host}){
 if(!host||typeof host.clock!=="function"||typeof host.currentPolicy!=="function"||typeof host.invoke!=="function")fail("HOLD_HOST_MISSING");
 let policy=cp(initialPolicy),scope,queue=Promise.resolve(),halted=false,lastClock=policy.now;
 const last=new Map(),expectedPost=new Map();
 function clock(){const n=host.clock();if(!iso(n)||!iso(lastClock)||Date.parse(n)<Date.parse(lastClock)){halted=true;fail("HOLD_CLOCK_ROLLBACK");}lastClock=n;return n;}
 // Serial authority refresh prevents concurrent responses from overwriting tighter expiry/freshness or revocation.
 // A fresh authoritative policy read can retain its input timestamp. Stamp only policy.now with the actual post-check UTC;
 // evidence readAt remains measured native receipt time, never shifted forward.
 function refresh(){
  const next=queue.then(async()=>{
   if(halted)fail("HOLD_AUTHORITY_LATCHED");
   const start=clock(),a=await host.currentPolicy(cp(policy)),now=clock();
   if(!a||!sameGrant(policy,a.policy)||!fresh(a.policy,now)||Date.parse(now)-Date.parse(start)>a.policy.maxAgeMs||!a.scope||a.scope.epoch!==c.epoch||!eq(a.scope.ids,c.ids)||!eq(a.scope.binding,binding)||a.scope.slot!==a.policy.slot||!iso(a.scope.expires)||Date.parse(now)>=Date.parse(a.scope.expires)||a.scope.readApproved!==true||(scope&&Date.parse(a.scope.expires)>Date.parse(scope.expires))||(scope&&scope.writeApproved!==true&&a.scope.writeApproved===true))fail("HOLD_REAL_SCOPE");
   policy={...cp(a.policy),now};scope=cp(a.scope);return {policy:cp(policy),scope:cp(scope),now};
  });
  queue=next.then(()=>undefined,()=>{halted=true;});return next;
 }
 async function invokeExact(req){
  const now=clock();if(halted||!fresh(policy,now)||!scope||Date.parse(now)>=Date.parse(scope.expires))fail("HOLD_REAL_SCOPE");
  const r=await host.invoke(req.tool,cp(req.args)),end=clock();
  if(!r||r.tool!==req.tool||!eq(r.args,req.args)||!str(r.invocationId)||!iso(r.completedAt)||!iso(now)||!iso(end)||Date.parse(r.completedAt)<Date.parse(now)||Date.parse(r.completedAt)>Date.parse(end))fail("HOLD_TOOL_CORRELATION");
  return {...r,startedAt:now};
 }
 async function readReceipt(k){
  if(k==="tasks")fail("HOLD_TASKS_UNIMPLEMENTED");
  if(k==="notion"&&typeof host.notionParse!=="function")fail("HOLD_NOTION_RAW_PARSER_UNIMPLEMENTED");
  if(k==="calendar"&&typeof host.calendarAttestation!=="function")fail("HOLD_CALENDAR_ZONE_ATTESTATION");
  const a=await refresh(),plan=readRequests(c,a.policy,a.scope,binding,a.now,k);
  if(!plan.ok)fail(plan.reason);
  const reads=[];
  for(const req of plan.requests){
   const live=await refresh(),replan=readRequests(c,live.policy,live.scope,binding,live.now,k);
   if(!replan.ok||!replan.requests.some(x=>eq(x,req)))fail("HOLD_READ_SCOPE");
   const r=await invokeExact(req);if(r.result?.isError===true)fail("HOLD_READ_RESULT");reads.push(r);
  }
  const end=await refresh();
  // Earliest actual read is freshness bound even when response extraction spans multiple tools.
  const t=reads[0].completedAt;
  const earliest=reads[0].startedAt;
  if(Date.parse(end.now)-Date.parse(earliest)>end.policy.maxAgeMs)fail("HOLD_READ_AGE");
  let r;
  if(k==="calendar")r=calendarReceipt(c,end.policy,end.scope,binding,end.now,t,reads[0].result,await host.calendarAttestation(reads[0]));
  else{
   const parsed=await host.notionParse(reads);
   if(!parsed||parsed.readAt!==t)fail("HOLD_NOTION_READ_TIME");
   r=notionReceipt(c,end.policy,end.scope,binding,end.now,parsed);
  }
  if(!r?.ok)fail(r?.reason??"HOLD_RECEIPT");
  const afterParse=await refresh();
  if(Date.parse(afterParse.now)-Date.parse(earliest)>afterParse.policy.maxAgeMs)fail("HOLD_PARSE_STALE");
  return {...r,earliestStart:earliest};
 }
 async function read(k){
  const r=await readReceipt(k);
  const expected=expectedPost.get(k);
  if(expected!==undefined){
   if(r.snapshot.version!==expected)fail("HOLD_CONTROLLER_POSTREAD_DRIFT");
   expectedPost.delete(k);
  }
  last.set(k,cp(r));return cp(r.snapshot);
 }
 async function patch(k,ids,update,reservation){
  if(k==="tasks"||!fullFrozen(reservation)||reservation?.target!==k||!eq(ids,c.ids[k])||!eq(update,reservation.patch))return unknown();
  if(k==="notion"&&typeof host.notionAck!=="function")return unknown();
  const before=last.get(k);
  if(!before||before.snapshot.version!==reservation.beforeVersion)return unknown();
  // Controller has just reread all exact snapshots; ledger has fsynced DISPATCH_STARTED with original frozen reservation.
  // Refresh scope immediately before the one native dispatch. No retry regardless of result.
  const live=await refresh(),plan=writeRequest(c,live.policy,live.scope,binding,live.now,k,update,before,reservation);
  if(!plan.ok)return unknown();
  let response;
  try{response=await invokeExact(plan.request);}catch{return unknown();}
  let nativeACK=false;
  if(response.result?.isError!==true){
   if(k==="calendar"&&plan.request.tool===tools.cw){
    const r=response.result?.structuredContent;
    nativeACK=!!r&&r.id===ids[0]&&str(r.start)&&str(r.end)&&Number.isFinite(Date.parse(r.start))&&Number.isFinite(Date.parse(r.end))&&new Date(r.start).toISOString()===update.window.start&&new Date(r.end).toISOString()===update.window.end;
   }else if(k==="notion"){
    const a=await host.notionAck(response,reservation);
    nativeACK=a?.synchronousSuccess===true&&a.exactPage===ids[0]&&a.invocationId===response.invocationId&&a.attemptId===reservation.attemptId;
   }
  }
  const ack={attributedToExactAttempt:nativeACK,synchronousSuccess:nativeACK,attemptId:reservation.attemptId,target:k,slot:reservation.slot,beforeVersion:reservation.beforeVersion,patch:cp(update),invocationId:response.invocationId};
  // Independent target postread only while scope remains current. Verify against the unchanged frozen reservation,
  // not against a newly fabricated ACK-based reservation. Controller will also independently reread all three endpoints.
  let post,checked;
  try{
   post=await readReceipt(k);
   const a=await refresh();
   checked=verifyPostread(k,binding,before,post,update,ack,a.now,a.policy,reservation);
  }catch{return unknown();}
  if(!checked?.ok||checked.state!=="VERIFIED_EFFECT")return unknown();
  expectedPost.set(k,post.snapshot.version);
  // The ledger persists this exact proof and only then returns bool true to runCycle; VERIFIED requires
  // controller postread target version equal this exact proof.postVersion. A boolean-only transport is rejected.
  return {verified:true,ack,postVersion:post.snapshot.version};
 }
 return {read,patch,currentPolicy:async p=>{if(!sameGrant(p,policy))fail("HOLD_POLICY_DIVERGENCE");const a=await refresh();if([...last.values()].some(r=>Date.parse(a.now)-Date.parse(r.earliestStart)>a.policy.maxAgeMs))fail("HOLD_BATCH_AGE");return cp(a.policy);}};
}
export function readiness(){return {state:"HOLD_TASKS_UNIMPLEMENTED",clock:"af846a43fa1ee0ba2a954916ad0ec287dcc4c81c",ack:"b9a45c0230118d55a228e6009fcb8d6d60a9e6de",ledgerBase:"3d12fce2a440d8dbb1859fc7c6f0c189a61c5de8",exactLedgerBridge:"CANDIDATE_UNTESTED_OS",tasks:"UNIMPLEMENTED",notionRawParser:"UNIMPLEMENTED",privateHostInvoke:"UNIMPLEMENTED",realIO:false,cas:false};}
// Full runtime refuses before any host/ledger call, even if the caller supplies fake Tasks callbacks.
export async function runIntegrated(){return readiness();}
