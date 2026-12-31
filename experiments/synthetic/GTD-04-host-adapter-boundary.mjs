// G4 宿主持久化与崩溃恢复验收模型；纯合成、无业务访问。
// PASS 包含故意复现的三个“不安全或未解除”反例，绝非真实 CAS、存储或传输证明。
// 运行：node experiments/synthetic/GTD-04-host-adapter-boundary.mjs
// 基线固定 b0a8549a / db1f1771b7c2a05b5b5a60aa8cb33b4d88510d6d。不重复执行原61项测试。
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sourceBytes=readFileSync(new URL('./GTD-04-notion-query-budget.mjs',import.meta.url));
const hash=createHash('sha1').update('blob '+sourceBytes.length+'\0').update(sourceBytes).digest('hex');
if(hash!=='db1f1771b7c2a05b5b5a60aa8cb33b4d88510d6d')throw Error('Fixed gate baseline changed; do not evaluate.');
const source=sourceBytes.toString('utf8');
const api=new Function(source.split('export function selfTest(){')[0].replaceAll('export function ','function ')+'\nreturn {queryBudget,inspect};')();
function runHostAdapterTests({queryBudget,inspect}){
const clone=x=>JSON.parse(JSON.stringify(x));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const scopeOf=c=>JSON.stringify(["rows","or",["事项","title","string_is",c.title],["夹具ID","text","string_is",c.ordinaryKey],["夹具ID","text","string_is",c.managedKey],c.limit]);
const B="2030-01-01T03:00:00Z",N="2030-01-01T03:30:00Z";
function ctx(o,slot="S1",now=B){const c={workspace:"W",container:"C",epoch:"E",operationId:o,slotId:slot,reader:"R",assignedReader:"R",title:"T"+o,ordinaryKey:"O"+o,managedKey:"M"+o,limit:10,phase:"PRECHECK",scopeConfirmed:true,approvalCurrent:true,actualSlot:true,now,slotStart:now,slotEnd:new Date(Date.parse(now)+600000).toISOString()};c.queryScope=scopeOf(c);return c;}
const A=ctx("A"),C=ctx("B","S2",N);
const key=c=>JSON.stringify([c.operationId,c.phase]);
const plan=c=>({slotId:c.slotId,operationId:c.operationId,state:"UNUSED",reader:c.reader,queryScope:c.queryScope});
function initial(){return{rev:0,workspace:"W",activeRead:null,cooldown:null,reads:{[key(A)]:plan(A),[key(C)]:plan(C)},receipts:{A:{state:"NOT_ATTEMPTED",neverDispatched:true,approval:"GRANTED",expiry:"2030-01-01T04:00:00Z"},B:{state:"NOT_ATTEMPTED",neverDispatched:true,approval:"GRANTED",expiry:"2030-01-01T04:00:00Z"}},write:null};}
// Serialized memory models CAS; no actual persistence or external dispatch.
function host(serialized=JSON.stringify(initial())){
 let record=serialized;
 const get=()=>JSON.parse(record);
 const cas=(r,mut)=>{const s=get();if(s.rev!==r)return {state:"CAS_REJECTED"};const x=mut(s);if(!x.commit)return x;s.rev++;record=JSON.stringify(s);return {...x,rev:s.rev};};
 const approved=(s,c)=>s.receipts[c.operationId]?.approval==="GRANTED"&&Date.parse(c.now)<Date.parse(s.receipts[c.operationId].expiry);
 const ledger=(s,c)=>({workspace:c.workspace,container:c.container,epoch:c.epoch,operationId:c.operationId,cooldown:s.cooldown,phaseClaims:{[c.phase]:s.reads[key(c)]}});
 const reserveRead=(c,rev)=>cas(rev,s=>{
   if(c.workspace!==s.workspace||!approved(s,c)||s.activeRead!==null)return {state:"HOLD_GLOBAL_OR_APPROVAL"};
   const g=queryBudget(c,ledger(s,c)); if(!g.callQuery)return g;
   const token=JSON.stringify([s.workspace,key(c),s.rev+1]);s.reads[key(c)].state="USED";s.activeRead={token,context:clone(c),state:"SUBMITTED_UNKNOWN"};return {state:"READ_RESERVED",commit:true,token};
 });
 // Injected result fixture; real host must bind proof to exact captured context.
 const finishRead=(token,outcome,rev)=>cas(rev,s=>{
  if(s.activeRead?.token!==token)return {state:"HOLD_READ_TOKEN"};
  if(outcome==="UNKNOWN"){s.cooldown={workspace:s.workspace,status:"UNKNOWN"};return {commit:true,state:"HOLD_READ_UNKNOWN"};}
  const c=s.activeRead.context,r=s.receipts[c.operationId],e={workspace:c.workspace,container:c.container,epoch:c.epoch,operationId:c.operationId,phase:c.phase,slotId:c.slotId,reader:c.reader,observedAt:c.now,queryScope:c.queryScope,phaseClaimVerified:true,exactFilter:true,coverageKnown:true,queryCount:1,has_more:false,rows:[]};
  if(outcome?.error)e.error=outcome.error;
  if(outcome!=="ZERO"&&!e.error)return {state:"HOLD_BAD_RESULT"};
  const g=inspect(c,e,{workspace:c.workspace,container:c.container,epoch:c.epoch,key:c.managedKey,operationId:c.operationId,queryScope:c.queryScope,...r});
  if(g.requiresPersistedCooldown)s.cooldown=g.cooldown;
  s.activeRead=null;
  if(g.oneCreateCandidate)r.precheck={context:clone(c),rev:s.rev+1};
  return {commit:true,state:g.state};
 });
 const reserveWrite=(c,rev)=>cas(rev,s=>{
  const r=s.receipts[c.operationId];
  if(c.workspace!==s.workspace||!approved(s,c)||s.activeRead||s.write||r?.state!=="NOT_ATTEMPTED"||r.neverDispatched!==true)return {state:"HOLD_WRITE"};
  if(r.precheck?.rev!==s.rev||!eq(r.precheck.context,c))return {state:"HOLD_STALE_PRECHECK"};
  if(s.cooldown!==null)return {state:"HOLD_COOLDOWN_WRITE"};
  const token=JSON.stringify(["write",c.operationId,s.rev+1]);s.write={token,context:clone(c),state:"SUBMITTED_UNKNOWN"};r.state="SUBMITTED_UNKNOWN";r.neverDispatched=false;
  return {commit:true,state:"WRITE_RESERVED",token};
 });
 const finishWrite=(token,returnedId,rev)=>cas(rev,s=>{
  if(s.write?.token!==token||s.write.state!=="SUBMITTED_UNKNOWN")return {state:"HOLD_WRITE_TOKEN"};
  if(typeof returnedId!=="string"||!returnedId.trim())return {state:"HOLD_UNKNOWN_NO_RETRY"};
  s.write.state="ATTEMPTED_KNOWN_ID";s.write.pageId=returnedId;s.receipts[s.write.context.operationId].state="ATTEMPTED";s.receipts[s.write.context.operationId].pageId=returnedId;
  return {commit:true,state:"ATTEMPTED_KNOWN_ID"};
 });
 const revoke=(op,rev)=>cas(rev,s=>{s.receipts[op].approval="REVOKED";return {commit:true,state:"REVOKED"};});
 return {get,dump:()=>record,ledger,reserveRead,finishRead,reserveWrite,finishWrite,revoke};
}
const tests=[]; const test=(name,f)=>{let pass=false;try{pass=!!f()}catch(e){return tests.push({name,pass,error:String(e)})}tests.push({name,pass});};
function zero(h){const q=h.reserveRead(A,h.get().rev);return h.finishRead(q.token,"ZERO",h.get().rev);}
test("old pure gate permits two candidate reads on same snapshot; CAS chooses one",()=>{const h=host(),s=h.get(),l=h.ledger(s,A);if(![queryBudget(A,l),queryBudget(A,l)].every(x=>x.callQuery))return false;const x=h.reserveRead(A,s.rev),y=h.reserveRead(A,s.rev);return x.state==="READ_RESERVED"&&y.state==="CAS_REJECTED";});
test("crash after query reserve before transport retains unknown and blocks different op later",()=>{let h=host();const x=h.reserveRead(A,0);h=host(h.dump());return h.get().activeRead.token===x.token&&h.reserveRead(C,h.get().rev).state==="HOLD_GLOBAL_OR_APPROVAL";});
test("unknown query result blocks different op after restart; no elapsed-slot replay",()=>{let h=host();const x=h.reserveRead(A,0);h.finishRead(x.token,"UNKNOWN",h.get().rev);h=host(h.dump());return h.get().cooldown.status==="UNKNOWN"&&h.reserveRead(C,h.get().rev).state==="HOLD_GLOBAL_OR_APPROVAL";});
test("known 808s entitlement cooldown is durably scoped workspace and blocks other op before deadline",()=>{let h=host();const x=h.reserveRead(A,0);const z=h.finishRead(x.token,{error:{code:"usage_limit_reached",classification:"entitlement",retry_after_seconds:808}},h.get().rev);h=host(h.dump());const c={...C,now:"2030-01-01T03:10:00Z",slotStart:"2030-01-01T03:10:00Z",slotEnd:"2030-01-01T03:20:00Z"};return z.state==="HOLD_QUERY_ENTITLEMENT"&&h.get().cooldown.notBefore==="2030-01-01T03:13:28.000Z"&&h.reserveRead(c,h.get().rev).state==="HOLD_QUERY_COOLDOWN";});
test("current different op after observed cooldown expires eligible, consumed original phase remains blocked",()=>{let h=host();const x=h.reserveRead(A,0);h.finishRead(x.token,{error:{code:"usage_limit_reached",classification:"entitlement",retry_after_seconds:808}},h.get().rev);h=host(h.dump());return h.reserveRead({...A,now:N,slotStart:N,slotEnd:"2030-01-01T03:40:00Z"},h.get().rev).state==="HOLD_PHASE_QUERY_USED_OR_UNKNOWN"&&h.reserveRead(C,h.get().rev).state==="READ_RESERVED";});
test("late/foreign query response cannot clear active read or cooldown",()=>{const h=host();const x=h.reserveRead(A,0);const v=h.get().rev;return h.finishRead(x.token+"other","ZERO",v).state==="HOLD_READ_TOKEN"&&h.get().activeRead.token===x.token&&h.get().rev===v;});
test("successful zero precheck then same-revision concurrent write reservation chooses one",()=>{const h=host();const z=zero(h),r=h.get().rev;const x=h.reserveWrite(A,r),y=h.reserveWrite(A,r);return z.state==="OBSERVED_ZERO_FRESH_SCOPE_ONLY"&&x.state==="WRITE_RESERVED"&&y.state==="CAS_REJECTED"&&h.get().receipts.A.state==="SUBMITTED_UNKNOWN";});
test("write crash after reservation before/after transport cannot replay even later fresh slot",()=>{let h=host();zero(h);const x=h.reserveWrite(A,h.get().rev);h=host(h.dump());return h.get().write.token===x.token&&h.reserveWrite(A,h.get().rev).state==="HOLD_WRITE"&&h.reserveWrite(C,h.get().rev).state==="HOLD_WRITE";});
test("lost response returned ID absent remains unknown; no retry",()=>{const h=host();zero(h);const x=h.reserveWrite(A,h.get().rev);return h.finishWrite(x.token,null,h.get().rev).state==="HOLD_UNKNOWN_NO_RETRY"&&h.get().write.state==="SUBMITTED_UNKNOWN";});
test("positive ID is ATTEMPTED only, does not declare VERIFIED, next host blocks retry",()=>{let h=host();zero(h);const x=h.reserveWrite(A,h.get().rev);const y=h.finishWrite(x.token,"synthetic-page",h.get().rev);h=host(h.dump());return y.state==="ATTEMPTED_KNOWN_ID"&&h.get().receipts.A.state==="ATTEMPTED"&&h.reserveWrite(A,h.get().rev).state==="HOLD_WRITE";});
test("revocation after zero invalidates cached candidate, before write reservation",()=>{const h=host();zero(h);const old=h.get().rev;h.revoke("A",old);return h.reserveWrite(A,old).state==="CAS_REJECTED"&&h.reserveWrite(A,h.get().rev).state==="HOLD_WRITE";});
test("same op but changed context after zero cannot use candidate",()=>{const h=host();zero(h);return h.reserveWrite({...A,title:"different"},h.get().rev).state==="HOLD_STALE_PRECHECK";});
test("any competing durable revision after zero invalidates stale exact precheck",()=>{const h=host();zero(h);const x=h.reserveRead(C,h.get().rev);h.finishRead(x.token,"ZERO",h.get().rev);return h.reserveWrite(A,h.get().rev).state==="HOLD_STALE_PRECHECK";});
test("counterexample: isolated host snapshots with no truly shared CAS both reserve; production UNSAFE",()=>{const a=host(),b=host(a.dump());return a.reserveRead(A,0).state==="READ_RESERVED"&&b.reserveRead(A,0).state==="READ_RESERVED";});
// Explicit limitations: the model has no real dispatch fence or recovery completion.
test("counterexample: revocation after reservation leaves in-flight token; transport fence remains REQUIRED",()=>{const h=host();zero(h);const x=h.reserveWrite(A,h.get().rev);h.revoke("A",h.get().rev);return h.get().write.token===x.token&&h.get().receipts.A.approval==="REVOKED"&&h.get().write.state==="SUBMITTED_UNKNOWN";});
test("counterexample: elapsed cooldown permits a new read but write remains held; explicit recovery clearance required",()=>{const h=host(),x=h.reserveRead(A,0);h.finishRead(x.token,{error:{code:"usage_limit_reached",classification:"entitlement",retry_after_seconds:808}},h.get().rev);const y=h.reserveRead(C,h.get().rev);const z=h.finishRead(y.token,"ZERO",h.get().rev);return y.state==="READ_RESERVED"&&z.state==="OBSERVED_ZERO_FRESH_SCOPE_ONLY"&&h.reserveWrite(C,h.get().rev).state==="HOLD_COOLDOWN_WRITE";});
return tests;
}
const results=runHostAdapterTests(api);
console.log(JSON.stringify({passed:results.filter(r=>r.pass).length,total:results.length,results},null,2));
if(results.some(r=>!r.pass))throw Error('Host-adapter boundary model failed');
