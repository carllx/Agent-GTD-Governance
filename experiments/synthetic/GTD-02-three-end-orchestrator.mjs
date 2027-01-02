// GTD-02 three-end orchestration candidate — SYNTHETIC ONLY, no production adapter or deployment.
// Baseline main 1c0892daa887eab50a5b69ba6fe0d87f0ce9518c; prior controller 771c4972105d0e1cfeb90ec51a87570531fcd9d2.
// #6 comment 8300907745 sealed real two-end bounded evidence; do not replay or access those objects.
// New synthetic gap: one explicitly bound Notion/Tasks/Calendar triad consumed by one coordinator.
// Parallel exact reads; one grouped write per target per actual cycle; serial pre-reservation, readback, verified state.
// Shared action title/status separate from fixed appointment window; local plan, deadlines, hierarchy and reminders not mirrored.
// One explicit, bounded fixture approval and exact calendar publish intent; no natural language guessing, automatic creates, deletes, cancellation, or reminder replication.
// Existing fixtures are synthetic and distinct; the actual adapter must attest identities, complete normalized properties, exact current authorization,
// actual UTC freshness, isolated single writer, durable/fenced ledger, native provider semantics, and truthful readbacks. No CAS or real connector claim.
// Simulated persistence is only a contract; a process restart here means calling again against surviving mock state, not actual durability.
// Restoration has its own exact-current/full-original target plan, never invokes ordinary reconciliation; no user account or device is accessed.
// Revocation halts business reads and writes; local ledger may record proven predispatch abort, never reissue uncertain effects.
// Creation/capture, cancellation/reminder handling and comprehensive dependency feasibility remain out of scope.
// Run: node experiments/synthetic/GTD-02-three-end-orchestrator.mjs
export async function selfTest(integration=false){

const K=["notion","tasks","calendar"];
const C={epoch:"SYN-EPOCH-THREE",owner:"DOT-ONE",ids:{notion:["SYN-N","SYN-DB"],tasks:["SYN-T","SYN-LIST"],calendar:["SYN-E","SYN-CAL"]},linked:true};
const A={start:"2031-01-02T10:00:00.000Z",end:"2031-01-02T10:30:00.000Z",tz:"UTC"};
const B={start:"2031-01-02T10:30:00.000Z",end:"2031-01-02T11:00:00.000Z",tz:"UTC"};
const D={start:"2031-01-02T11:00:00.000Z",end:"2031-01-02T11:30:00.000Z",tz:"UTC"};
const copy=x=>JSON.parse(JSON.stringify(x));
const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const eq=(a,b)=>JSON.stringify(canon(a))===JSON.stringify(canon(b));
const keyset=(x,ks)=>!!x&&typeof x==="object"&&!Array.isArray(x)&&eq(Object.keys(x).sort(),[...ks].sort());
const iso=x=>typeof x==="string"&&Number.isFinite(Date.parse(x))&&new Date(Date.parse(x)).toISOString()===x;
const text=x=>typeof x==="string"&&x.length>0;
const window=x=>keyset(x,["start","end","tz"])&&iso(x.start)&&iso(x.end)&&Date.parse(x.start)<Date.parse(x.end)&&text(x.tz);
const statuses=["active","done"];
const V={
 notion:{title:"Synthetic action",status:"active",commitment:A,plan:null,hardDeadline:null,importance:null,urgency:null,parent:null,dependencies:[]},
 tasks:{title:"Synthetic action",status:"active",due:null,hidden:false,deleted:false},
 calendar:{summary:"Distinct Synthetic Appointment",window:A,reminders:[10],status:"confirmed",eventType:"event"},
};
const fields={
 status:{left:["notion","status"],right:["tasks","status"]},
 title:{left:["notion","title"],right:["tasks","title"]},
 commitment:{left:["notion","commitment"],right:["calendar","window"]},
};
const now="2031-01-01T09:30:00.000Z";
const P={epoch:C.epoch,owner:C.owner,ids:copy(C.ids),approvalCurrent:true,unsealed:true,production:false,onlyWriterAttested:true,expires:"2031-01-01T10:00:00.000Z",now,maxAgeMs:120000,slot:"ACTUAL-SYN-1",actualSlot:true,approved:{notion:["status","title","commitment"],tasks:["status","title"],calendar:["window"]},publish:null,restoreApproved:true,restoreOriginal:copy(V)};
const reject=state=>({state,writes:[],newConflicts:[],decisions:[]});
const MAX_APPROVED_AGE_MS=120000; // hard synthetic contract ceiling; live policy may only tighten the original approved bounds.
function validPolicy(c,p){
 return !!p&&!!c&&c.linked===true&&keyset(c.ids,K)&&K.every(k=>Array.isArray(c.ids[k])&&c.ids[k].length===2&&c.ids[k].every(text))&&eq(p.ids,c.ids)&&p.epoch===c.epoch&&p.owner===c.owner&&p.approvalCurrent===true&&p.unsealed===true&&p.production===false&&p.onlyWriterAttested===true&&p.actualSlot===true&&text(p.slot)&&Number.isSafeInteger(p.maxAgeMs)&&p.maxAgeMs>0&&p.maxAgeMs<=MAX_APPROVED_AGE_MS&&iso(p.now)&&iso(p.expires)&&Date.parse(p.now)<Date.parse(p.expires);
}
function validValues(k,v){
 if(!keyset(v,Object.keys(V[k])))return false;
 if(k==="notion")return text(v.title)&&statuses.includes(v.status)&&window(v.commitment)&&(v.plan===null||window(v.plan))&&(v.hardDeadline===null||iso(v.hardDeadline))&&Array.isArray(v.dependencies);
 if(k==="tasks")return text(v.title)&&statuses.includes(v.status)&&typeof v.hidden==="boolean"&&v.deleted===false&&!(v.hidden&&v.status!=="done");
 return text(v.summary)&&window(v.window)&&Array.isArray(v.reminders)&&v.eventType==="event"&&["confirmed","cancelled"].includes(v.status);
}
function exact(c,p,k,r){
 return r&&r.trusted===true&&r.complete===true&&r.kind===k&&r.epoch===c.epoch&&r.id===c.ids[k][0]&&r.container===c.ids[k][1]&&text(r.version)&&iso(r.readAt)&&Date.parse(r.readAt)<=Date.parse(p.now)&&Date.parse(p.now)-Date.parse(r.readAt)<=p.maxAgeMs&&validValues(k,r.values);
}
function core(r){return {kind:r.kind,id:r.id,container:r.container,epoch:r.epoch,version:r.version,values:r.values};}
function cores(bundle){return Object.fromEntries(K.map(k=>[k,core(bundle[k])]));}
function freshEqual(a,b){return eq(cores(a),cores(b));}
function fieldValue(bundle,endpoint){return bundle[endpoint[0]].values[endpoint[1]];}
function getFieldBase(ledger,field){return ledger.baseline[field].value;}
function setBase(ledger,field,value){const old=ledger.baseline[field];if(eq(old.value,value))return;ledger.baseline[field]={value:copy(value),rev:old.rev+1};}
function opid(c,ledger,target,patch,items,bundle,mode){
 return JSON.stringify(canon([c.epoch,c.ids,mode,target,items.map(i=>[i.field,ledger.baseline[i.field].rev]),patch,cores(bundle)]));
}
// One grouped dispatch/reservation per bound target and actual slot, independent of snapshot/version or mode.
function slotTargetKey(c,target,slot){return JSON.stringify(canon([c.epoch,c.ids,target,slot]));}
function validReceiptCore(c,k,r){
 return keyset(r,["kind","id","container","epoch","version","values"])&&r.kind===k&&r.epoch===c.epoch&&r.id===c.ids[k][0]&&r.container===c.ids[k][1]&&text(r.version)&&validValues(k,r.values);
}
function validReceiptPayload(c,z){
 const k=z.target;
 if(!["normal","restore"].includes(z.mode)||!validReceiptCore(c,k,z.before)||!Array.isArray(z.fields)||!z.fields.length||new Set(z.fields).size!==z.fields.length)return false;
 const keys=[];
 for(const f of z.fields){if(!Object.hasOwn(fields,f))return false;const d=fields[f],ep=[d.left,d.right].find(e=>e[0]===k);if(!ep)return false;keys.push(ep[1]);}
 if(!keyset(z.patch,keys))return false;
 const expected={...z.before.values,...z.patch};
 if(k==="tasks"&&Object.hasOwn(z.patch,"status"))expected.hidden=z.patch.status==="done";
 if(!validValues(k,expected))return false;
 if(z.state==="VERIFIED")return validReceiptCore(c,k,z.after)&&exactOutput(z.before,z.after,z.patch);
 return !Object.hasOwn(z,"after");
}
function validLedger(c,l){
 return !!l&&l.epoch===c.epoch&&l.owner===c.owner&&eq(l.ids,c.ids)&&Array.isArray(l.receipts)&&Array.isArray(l.conflictIds)&&keyset(l.baseline,Object.keys(fields))&&Object.values(l.baseline).every(b=>b&&Number.isInteger(b.rev)&&b.rev>=0&&Object.hasOwn(b,"value"))&&l.receipts.every(z=>z&&z.epoch===c.epoch&&z.owner===c.owner&&eq(z.ids,c.ids)&&K.includes(z.target)&&text(z.id)&&text(z.attemptId)&&text(z.slot)&&z.attemptId===JSON.stringify([z.id,z.slot])&&z.slotTargetKey===slotTargetKey(c,z.target,z.slot)&&(!Object.hasOwn(z,"failurePhase")||z.failurePhase==="POSTREAD_UNKNOWN"&&["UNKNOWN","OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION"].includes(z.state))&&validReceiptPayload(c,z)&&["ATTEMPTED","UNKNOWN","OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION","VERIFIED","ABORTED_BEFORE_DISPATCH"].includes(z.state)&&(z.state==="ABORTED_BEFORE_DISPATCH"?z.neverDispatched===true:z.neverDispatched===false))&&new Set(l.receipts.map(z=>z.attemptId)).size===l.receipts.length&&new Set(l.receipts.map(z=>z.slotTargetKey)).size===l.receipts.length;
}
function sameScope(c,a,b){return validPolicy(c,b)&&b.slot===a.slot&&b.maxAgeMs<=a.maxAgeMs&&Date.parse(b.expires)<=Date.parse(a.expires)&&Date.parse(b.now)>=Date.parse(a.now)&&eq(b.approved,a.approved)&&eq(b.publish,a.publish)&&eq(b.restoreApproved,a.restoreApproved)&&eq(b.restoreOriginal,a.restoreOriginal)&&eq(b.restoreExpected,a.restoreExpected);}
async function livePolicy(io,c,p){try{const live=await io.currentPolicy(p);return sameScope(c,p,live)?live:null;}catch{return null;}}
function conflictId(c,ledger,field,l,r){return JSON.stringify(canon([c.epoch,field,ledger.baseline[field],l,r]));}
function approved(p,target,key){return p.approved?.[target]?.includes(key)===true;}
const riskSnapshot=n=>({commitment:n.values.commitment,hardDeadline:n.values.hardDeadline,dependencies:n.values.dependencies,plan:n.values.plan,parent:n.values.parent});
function calendarPublishGate(p,bundle,desired){
 const q=p.publish,c=bundle.calendar,n=bundle.notion;
 return q?.approved===true&&q.eventId===c.id&&q.targetVersion===c.version&&eq(q.targetSnapshot,c.values)&&eq(q.requestedWindow,desired)&&eq(q.sourceRiskSnapshot,riskSnapshot(n))&&q.constraintsChecked===true&&q.intent==="publish_fixed_commitment"&&(!n.values.hardDeadline||Date.parse(desired.end)<=Date.parse(n.values.hardDeadline));
}
function plan(c,p,bundle,ledger){
 if(!validPolicy(c,p))return reject("HOLD_SCOPE");
 if(!K.every(k=>exact(c,p,k,bundle?.[k])))return reject("HOLD_INCOMPLETE_OR_IDENTITY");
 if(!validLedger(c,ledger))return reject("HOLD_LEDGER");
 if(ledger.receipts.some(r=>!["VERIFIED","ABORTED_BEFORE_DISPATCH"].includes(r.state)))return reject("HOLD_UNKNOWN_BINDING");
 const decisions=[],groups={},newConflicts=[];
 for(const [field,d] of Object.entries(fields)){
   const base=getFieldBase(ledger,field),l=fieldValue(bundle,d.left),r=fieldValue(bundle,d.right);
   if(field==="commitment"&&bundle.calendar.values.status!=="confirmed"){decisions.push({field,state:"HOLD_CALENDAR_CANCELLED"});continue;}
   if(eq(l,r)){decisions.push({field,state:"AGREE",value:l});continue;}
   if(!eq(l,base)&&!eq(r,base)){
      const id=conflictId(c,ledger,field,l,r);
      if(!ledger.conflictIds.includes(id))newConflicts.push({id,field,base,notion:l,external:r});
      decisions.push({field,state:"CONFLICT",id});continue;
   }
   const fromL=!eq(l,base),destination=fromL?d.right:d.left;
   const [target,key]=destination,source=fromL?d.left:d.right,desired=fromL?l:r;
   if(!approved(p,target,key)){decisions.push({field,state:"HOLD_PERMISSION"});continue;}
   // A task completion never mutates or cancels the calendar. Only the explicit linked window is mirrored.
   if(target==="calendar"&&!calendarPublishGate(p,bundle,desired)){decisions.push({field,state:"HOLD_CALENDAR_PUBLISH"});continue;}
   // Calendar is the real fixed commitment, not Notion flexible plan or deadline.
   if(field==="commitment"&&target==="notion"&&bundle.notion.values.hardDeadline&&Date.parse(desired.end)>Date.parse(bundle.notion.values.hardDeadline)){decisions.push({field,state:"HOLD_DEADLINE_RISK"});continue;}
   groups[target]??={target,patch:{},items:[]};
   groups[target].patch[key]=copy(desired);
   groups[target].items.push({field,source,destination,desired:copy(desired)});
   decisions.push({field,state:"PLANNED",target,key});
 }
 return {state:"PLAN",writes:K.filter(k=>groups[k]).map(k=>groups[k]),decisions,newConflicts};
}
// Mock durable pre-reservation + exact readback. No real persistence/CAS or network operation.
async function capture(io,c,p){
 if(!validPolicy(c,p))return null;
 // All started reads must settle before HOLD/release. A synchronous throw from one adapter must not skip joining other started reads.
 const settled=await Promise.allSettled(K.map(k=>Promise.resolve().then(()=>io.read(k))));
 if(settled.some(z=>z.status!=="fulfilled"))return null;
 return Object.fromEntries(K.map((k,i)=>[k,settled[i].value]));
 // Caller must validate all true readAt values against fresh post-read live context; pre-read now is not an observation timestamp.
}
function exactOutput(before,after,patch){
 const expected={...before.values,...copy(patch)};
 // Provider-derived hidden flag may change with completion; it is not a second business write.
 if(before.kind==="tasks"&&Object.hasOwn(patch,"status"))expected.hidden=after.values.hidden;
 return eq(after.values,expected);
}
function persist(io,x){
 try{const ack=io.save(x);return ack===true&&eq(io.load(),x);}catch{return false;}
}
async function runCycle(c,p,io,mode="normal"){
 if(!validPolicy(c,p))return {state:"HOLD_SCOPE",sent:0,newConflicts:[]};
 if(mode==="restore"&&!restoreScope(p))return {state:"HOLD_RESTORE_SCOPE",sent:0,newConflicts:[]};
 const initial=await livePolicy(io,c,p);
 if(!initial)return {state:"HOLD_SCOPE_CHANGED",sent:0,newConflicts:[]};
 // Carry monotonically refreshed policy; each new observation may only tighten expiry and freshness.
 let context=initial;
 const refresh=async()=>{const n=await livePolicy(io,c,context);if(n)context=n;return n;};
 const validate=b=>!!b&&K.every(k=>exact(c,context,k,b[k]));
 let ledger=io.load();
 if(!validLedger(c,ledger))return {state:"HOLD_LEDGER",sent:0,newConflicts:[]};
 const beforeRead=await refresh();
 if(!beforeRead)return {state:"HOLD_SCOPE_CHANGED",sent:0,newConflicts:[]};
 let bundle=await capture(io,c,beforeRead);
 if(!await refresh())return {state:"HOLD_SCOPE_CHANGED",sent:0,newConflicts:[]};
 if(!validate(bundle))return {state:"HOLD_READ",sent:0,newConflicts:[]};
 const unknown=ledger.receipts.find(z=>!["VERIFIED","ABORTED_BEFORE_DISPATCH"].includes(z.state));
 if(unknown){
   if(mode==="restore")return {state:"HOLD_UNKNOWN_BINDING",sent:0,newConflicts:[]};
   const z=bundle[unknown.target];
   if(unknown.state!=="OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION"&&z&&exactOutput(unknown.before,z,unknown.patch)){
      unknown.state="OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION";
      if(!persist(io,ledger))return {state:"HOLD_LEDGER_UNKNOWN",sent:0,newConflicts:[]};
   }
   // Never silently upgrade unknown ACK, replay unknown, issue a compensating write, or claim attribution.
   return {state:unknown.state==="OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION"?unknown.state:"HOLD_UNKNOWN_BINDING",sent:0,newConflicts:[]};
 }
 const planned=mode==="restore"?planRestore(c,context,bundle,ledger):plan(c,context,bundle,ledger);
 if(planned.state!=="PLAN")return {...planned,sent:0};
 if(planned.newConflicts.length){
   ledger.conflictIds.push(...planned.newConflicts.map(x=>x.id));
   if(!persist(io,ledger))return {state:"HOLD_LEDGER",sent:0,newConflicts:[]};
 }
 let sent=0;
 for(const g of planned.writes){
   const id=opid(c,ledger,g.target,g.patch,g.items,bundle,mode),attemptId=JSON.stringify([id,p.slot]),slotKey=slotTargetKey(c,g.target,p.slot);
   if(ledger.receipts.some(r=>r.slotTargetKey===slotKey||r.attemptId===attemptId||(r.id===id&&!(r.state==="ABORTED_BEFORE_DISPATCH"&&r.neverDispatched===true))))return {state:"HOLD_DUPLICATE_RECEIPT",sent,newConflicts:planned.newConflicts};
   if(!await refresh()||!validate(bundle))return {state:"HOLD_SCOPE_CHANGED",sent,newConflicts:planned.newConflicts};
   const r={id,attemptId,slotTargetKey:slotKey,mode,target:g.target,patch:g.patch,before:core(bundle[g.target]),fields:g.items.map(i=>i.field),epoch:c.epoch,owner:c.owner,ids:copy(c.ids),slot:p.slot,state:"ATTEMPTED",neverDispatched:false};
   ledger.receipts.push(r);
   if(!persist(io,ledger))return {state:"HOLD_RESERVATION",sent,newConflicts:planned.newConflicts};
   // A new invocation with ATTEMPTED never reaches dispatch; reread all exact snapshots before each serial target write.
   const live=await refresh();
   const gate=!!live;
   const check=gate?await capture(io,c,live):null;
   const lastGate=gate?await refresh():null;
   if(!gate||!lastGate||!validate(check)||!freshEqual(check,bundle)){
     // Known no dispatch, unlike crash/unknown ACK. If this receipt is not read back, ATTEMPTED remains a HOLD on future wakes.
     r.state="ABORTED_BEFORE_DISPATCH";r.neverDispatched=true;
     if(!persist(io,ledger))return {state:"HOLD_FINAL_RECEIPT",sent,newConflicts:planned.newConflicts};
     return {state:gate&&lastGate?"HOLD_PREWRITE_DRIFT":"HOLD_SCOPE_CHANGED",sent,newConflicts:planned.newConflicts};
   }
   const stillAllowed=!!lastGate&&validate(check)&&(g.target!=="calendar"||calendarPublishGate(lastGate,check,g.patch.window));
   if(!stillAllowed){r.state="ABORTED_BEFORE_DISPATCH";r.neverDispatched=true;if(!persist(io,ledger))return {state:"HOLD_FINAL_RECEIPT",sent,newConflicts:planned.newConflicts};return {state:"HOLD_SCOPE_CHANGED",sent,newConflicts:planned.newConflicts};}
   let ack=false;
   try{sent++;ack=await io.patch(g.target,c.ids[g.target],g.patch)===true;}catch{}
   const postContext=await refresh(); // No separate read grant modeled; revoked/expired scope preserves ATTEMPTED and stops ALL reads.
   if(!postContext)return {state:"HOLD_POSTWRITE_SCOPE_UNKNOWN",sent,newConflicts:planned.newConflicts};
   const after=await capture(io,c,postContext);
   if(!await refresh())return {state:"HOLD_POSTWRITE_SCOPE_UNKNOWN",sent,newConflicts:planned.newConflicts};
   if(!validate(after)){
      r.state="UNKNOWN";r.failurePhase="POSTREAD_UNKNOWN";
      if(!persist(io,ledger))return {state:"HOLD_LEDGER_UNKNOWN",sent,newConflicts:planned.newConflicts};
      return {state:"HOLD_POSTREAD_UNKNOWN",sent,newConflicts:planned.newConflicts};
   }
   if(!K.filter(k=>k!==g.target).every(k=>eq(core(after[k]),core(check[k])))||!exactOutput(check[g.target],after[g.target],g.patch)){
      r.state="UNKNOWN";
      if(!persist(io,ledger))return {state:"HOLD_LEDGER_UNKNOWN",sent,newConflicts:planned.newConflicts};
      return {state:"HOLD_POSTREAD_DRIFT",sent,newConflicts:planned.newConflicts};
   }
   if(!ack){r.state="OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION";if(!persist(io,ledger))return {state:"HOLD_LEDGER_UNKNOWN",sent,newConflicts:planned.newConflicts};return {state:r.state,sent,newConflicts:planned.newConflicts};}
   r.state="VERIFIED";r.after=core(after[g.target]);
   for(const it of g.items){
      if(!eq(fieldValue(after,it.destination),it.desired)||(mode==="normal"&&!eq(fieldValue(after,it.source),it.desired)))return {state:"HOLD_VERIFICATION",sent,newConflicts:planned.newConflicts};
      if(mode==="normal"||eq(fieldValue(after,it.source),it.desired))setBase(ledger,it.field,it.desired);
   }
   // Update reconciliation baseline and VERIFIED receipt as one durable state; later unknown cannot invalidate earlier verified effect.
   if(!persist(io,ledger))return {state:"HOLD_FINAL_RECEIPT",sent,newConflicts:planned.newConflicts};
   bundle=after;
 }
 if(!await refresh()||!validate(bundle))return {state:"HOLD_SCOPE_CHANGED",sent,newConflicts:planned.newConflicts};
 if(mode==="restore"&&!K.every(k=>eq(bundle[k].values,context.restoreOriginal[k])))return {state:"HOLD_RESTORE_FINAL",sent,newConflicts:planned.newConflicts};
 let moved=false;
 for(const d of planned.decisions.filter(z=>z.state==="AGREE")){const before=ledger.baseline[d.field].rev;setBase(ledger,d.field,d.value);moved||=before!==ledger.baseline[d.field].rev;}
 if(moved&&!persist(io,ledger))return {state:"HOLD_FINAL_RECEIPT",sent,newConflicts:planned.newConflicts};
 const unresolved=planned.decisions.filter(z=>z.state==="CONFLICT"||z.state.startsWith("HOLD"));
 return {state:unresolved.length?"PARTIAL_OR_CONFLICT":sent?"VERIFIED_CYCLE":"REPLAY_ZERO",sent,newConflicts:planned.newConflicts,decisions:planned.decisions};
}
function restoreScope(p){
 return p.restoreApproved===true&&eq(p.restoreOriginal,V)&&keyset(p.restoreExpected,K)&&K.every(k=>p.restoreExpected[k]&&validValues(k,p.restoreExpected[k].values));
}
function planRestore(c,p,bundle,ledger){
 if(!restoreScope(p)||!eq(cores(bundle),p.restoreExpected))return reject("HOLD_RESTORE_EXPECTED");
 // No ordinary conflict resolver: authorization is exact original and expected current state per target.
 // Local-only drift is never overwritten, nor silently accepted as a fully restored fixture.
 const groups={},decisions=[];
 for(const k of K){
   const patch={},items=[];
   const allowed=Object.entries(fields).flatMap(([field,d])=>[d.left,d.right].filter(ep=>ep[0]===k).map(ep=>({field,ep,source:ep===d.left?d.right:d.left})));
   for(const a of allowed){const [target,key]=a.ep,desired=p.restoreOriginal[k][key];
     if(eq(bundle[k].values[key],desired))continue;
     if(!approved(p,target,key))return reject("HOLD_RESTORE_PERMISSION");
     if(target==="calendar"&&!calendarPublishGate(p,bundle,desired))return reject("HOLD_RESTORE_PUBLISH");
     patch[key]=copy(desired);items.push({field:a.field,source:a.source,destination:a.ep,desired:copy(desired)});
   }
   const expected={...bundle[k].values,...copy(patch)};
   if(k==="tasks"&&Object.hasOwn(patch,"status"))expected.hidden=p.restoreOriginal.tasks.hidden;
   if(!eq(expected,p.restoreOriginal[k]))return reject("HOLD_RESTORE_LOCAL_DRIFT");
   if(items.length)groups[k]={target:k,patch,items};
 }
 for(const [field,d] of Object.entries(fields)){
   if(!eq(p.restoreOriginal[d.left[0]][d.left[1]],p.restoreOriginal[d.right[0]][d.right[1]]))return reject("HOLD_RESTORE_ORIGINAL_CONFLICT");
   decisions.push({field,state:"AGREE",value:copy(p.restoreOriginal[d.left[0]][d.left[1]])});
 }
 return {state:"PLAN",writes:K.filter(k=>groups[k]).map(k=>groups[k]),decisions,newConflicts:[]};
}
async function restoreCycle(c,p,io){return runCycle(c,p,io,"restore");}
function fixture(options={}){
 let objects=Object.fromEntries(K.map(k=>[k,{kind:k,id:C.ids[k][0],container:C.ids[k][1],epoch:C.epoch,trusted:true,complete:true,version:k+"-0",readAt:now,values:copy(V[k])}]));
 let ledger={epoch:C.epoch,owner:C.owner,ids:copy(C.ids),baseline:Object.fromEntries(Object.keys(fields).map(f=>[f,{value:copy(fieldValue(objects,fields[f].left)),rev:0}])),receipts:[],conflictIds:[]};
 let ops=[],reads=[],version=0,readCount=0,gateCalls=0;
 const drift=(k,patch)=>{objects[k].values={...objects[k].values,...copy(patch)};objects[k].version=k+"-"+(++version);};
 return {
   edit(k,patch){drift(k,patch);},
   bad(k,patch){Object.assign(objects[k],patch);},
   get snapshots(){return copy(objects);},get ops(){return copy(ops);},get reads(){return copy(reads);},get gateCalls(){return gateCalls;},
   async read(k){reads.push(["start",k]);readCount++;if(options.failReadAt===readCount)throw Error("synthetic postread unavailable");if(options.versionDriftAtRead===readCount)objects.notion.version="version-only-drift";if(options.driftAtRead===readCount)drift("notion",{importance:"changed during read"});await Promise.resolve();reads.push(["end",k]);return copy(objects[k]);},
   async currentPolicy(p){gateCalls++;return options.revokeAtGate===gateCalls?{...p,approvalCurrent:false}:options.expireAtGate===gateCalls?{...p,now:p.expires}:copy(p);},
   load(){return copy(ledger);},
   save(x){if(options.failReservation&&x.receipts.at(-1)?.state==="ATTEMPTED")return false;if(options.failPostreadReceipt&&x.receipts.at(-1)?.failurePhase==="POSTREAD_UNKNOWN")return false;if(options.failFinal&&x.receipts.at(-1)?.state==="VERIFIED")return false;ledger=copy(x);return true;},
   async patch(k,ids,patch){
     if(!eq(ids,C.ids[k]))throw Error("identity");
     ops.push({target:k,patch:copy(patch)});
     if(options.failTarget===k&&!options.failAfterEffect)throw Error("unknown before effect");
     drift(k,patch);
     if(k==="tasks"&&Object.hasOwn(patch,"status"))objects.tasks.values.hidden=patch.status==="done";
     if(options.postDriftTarget===k)drift(k,{title:"concurrent drift"});
     if(options.failTarget===k&&options.failAfterEffect)throw Error("unknown after effect");
     return true;
   },
 };
}

if(integration===true)return {runCycle,restoreCycle,validLedger,fixture,C:copy(C),P:copy(P),V:copy(V),fields:copy(fields),cores,core};
const T=[], add=(name,fn)=>T.push([name,fn]);
const ok=(condition,msg)=>{if(!condition)throw Error(msg);};
const count=(f,k)=>f.ops.filter(z=>z.target===k).length;
const publish=(f,w)=>({...P,publish:{approved:true,eventId:f.snapshots.calendar.id,targetVersion:f.snapshots.calendar.version,targetSnapshot:f.snapshots.calendar.values,sourceRiskSnapshot:riskSnapshot(f.snapshots.notion),requestedWindow:w,constraintsChecked:true,intent:"publish_fixed_commitment"}});
const next=(p=P,slot="ACTUAL-SYN-2")=>({...p,slot});
add("one bound triad: independent Tasks completion + Calendar reschedule merge into one Notion write, not duplicate",async()=>{
 const f=fixture();f.edit("tasks",{status:"done",hidden:true});f.edit("calendar",{window:B});f.edit("notion",{importance:"important"});
 const r=await runCycle(C,P,f);
 ok(r.state==="VERIFIED_CYCLE"&&r.sent===1,"one write");
 ok(eq(f.ops,[{target:"notion",patch:{status:"done",commitment:B}}]),"minimal merged patch");
 ok(f.snapshots.notion.values.importance==="important"&&f.snapshots.notion.values.plan===null,"retain Notion native fields");
 ok(eq(f.snapshots.calendar.values.reminders,V.calendar.reminders)&&f.snapshots.calendar.values.status==="confirmed","calendar not cancelled or second reminder");
 const e=f.reads.slice(0,6);ok(e.slice(0,3).every(x=>x[0]==="start")&&e.slice(3).every(x=>x[0]==="end"),"three concurrent read promises start before settle");
 const replay=await runCycle(C,next(),f);ok(replay.state==="REPLAY_ZERO"&&replay.sent===0&&f.ops.length===1,"next slot zero repeat");
});
add("same fixture full reverse from one Notion edit to Tasks & Calendar and authorized restoration",async()=>{
 const f=fixture();f.edit("tasks",{status:"done",hidden:true});f.edit("calendar",{window:B});const first=await runCycle(C,P,f);ok(first.sent===1,"forward");
 f.edit("notion",{status:"active",commitment:D});const back=await runCycle(C,{...publish(f,D),slot:"ACTUAL-SYN-2"},f);
 ok(back.state==="VERIFIED_CYCLE"&&back.sent===2&&count(f,"tasks")===1&&count(f,"calendar")===1,"reverse target writes each once");
 ok(f.snapshots.tasks.values.status==="active"&&eq(f.snapshots.calendar.values.window,D),"both reverse values");
 const replay=await runCycle(C,next(P,"ACTUAL-SYN-3"),f);ok(replay.state==="REPLAY_ZERO"&&f.ops.length===3,"reverse replay zero");
 // Controlled source-side restore of this synthetic fixture only; separate operation identity and explicit permission.
 ok(P.restoreApproved===true,"restore scope");
 f.edit("notion",{status:V.notion.status,commitment:V.notion.commitment});
 const restore=await restoreCycle(C,{...publish(f,A),restoreExpected:cores(f.snapshots),slot:"ACTUAL-SYN-RESTORE"},f);
 ok(restore.state==="VERIFIED_CYCLE"&&restore.sent===1&&count(f,"calendar")===2,"restoration has separate receipt");
 ok(K.every(k=>eq(f.snapshots[k].values,V[k])),"all original business fields restored; original IDs retained");
 ok(new Set(f.load().receipts.map(z=>z.id)).size===f.load().receipts.length,"unique receipt identities including restore");
});
add("simultaneous same-field conflict preserved once while independent field still syncs",async()=>{
 const f=fixture();f.edit("notion",{title:"Notion edit"});f.edit("tasks",{title:"Tasks edit"});f.edit("calendar",{window:B});
 const r=await runCycle(C,P,f);ok(r.state==="PARTIAL_OR_CONFLICT"&&r.sent===1&&r.newConflicts.length===1,"conflict plus independent commit");ok(eq(f.ops,[{target:"notion",patch:{commitment:B}}]),"only independent field");
 ok(f.snapshots.notion.values.title==="Notion edit"&&f.snapshots.tasks.values.title==="Tasks edit","both retained");
 const n=await runCycle(C,next(),f);ok(n.sent===0&&n.newConflicts.length===0&&n.state==="PARTIAL_OR_CONFLICT","same conflict no notification storm");
});
add("same resulting edit converges without writing and advances per-field baseline",async()=>{
 const f=fixture();f.edit("notion",{title:"Equal edit"});f.edit("tasks",{title:"Equal edit"});let r=await runCycle(C,P,f);
 ok(r.state==="REPLAY_ZERO"&&r.sent===0&&f.load().baseline.title.value==="Equal edit","equal no writes");
 f.edit("tasks",{title:"Later edit"});r=await runCycle(C,next(),f);
 ok(r.sent===1&&f.snapshots.notion.values.title==="Later edit","later current baseline");
});
add("Notion local edit cannot publish Calendar without exact intent; Tasks still updates",async()=>{
 const f=fixture();f.edit("notion",{status:"done",commitment:B,plan:D});
 const r=await runCycle(C,P,f);
 ok(r.state==="PARTIAL_OR_CONFLICT"&&r.sent===1&&eq(f.ops,[{target:"tasks",patch:{status:"done"}}]),"only status");
 ok(eq(f.snapshots.calendar.values.window,A)&&eq(f.snapshots.notion.values.plan,D),"local plan not appointment");
});
add("calendar publication stale preview or risk gate blocks all calendar writes",async()=>{
 const f=fixture();f.edit("notion",{commitment:B});let q=publish(f,B);q.publish.targetVersion="wrong";
 let r=await runCycle(C,q,f);ok(r.sent===0&&r.state==="PARTIAL_OR_CONFLICT","stale preview");
 q=publish(f,B);q.publish.constraintsChecked=false;r=await runCycle(C,q,f);ok(r.sent===0,"risk gate");
});
add("calendar cancellation never causes task completion or deletion; independent source status can update",async()=>{
 const f=fixture();f.edit("calendar",{status:"cancelled"});f.edit("tasks",{status:"done",hidden:true});
 const r=await runCycle(C,P,f);
 ok(r.state==="PARTIAL_OR_CONFLICT"&&r.sent===1&&eq(f.ops,[{target:"notion",patch:{status:"done"}}]),"independent status only");
 ok(f.snapshots.calendar.values.status==="cancelled"&&eq(f.snapshots.calendar.values.reminders,V.calendar.reminders),"cancellation retained");
});
add("calendar external movement outside deadline produces HOLD, not silent projection",async()=>{
 const f=fixture();f.edit("notion",{hardDeadline:"2031-01-02T10:45:00.000Z"});f.edit("calendar",{window:D});
 const r=await runCycle(C,P,f);
 ok(r.sent===0&&r.decisions.some(d=>d.state==="HOLD_DEADLINE_RISK"),"risk retained");
});
add("incomplete source, wrong binding, stale observation stop all writes",async()=>{
 for(const [k,bad] of [["tasks",{complete:false}],["calendar",{id:"OTHER"}],["notion",{readAt:"2031-01-01T09:00:00.000Z"}]]){
   const f=fixture();f.edit("tasks",{status:"done",hidden:true});f.bad(k,bad);const r=await runCycle(C,P,f);ok(r.state==="HOLD_READ"&&f.ops.length===0,"read scope");
 }
});
add("partial write: prior verified Notion survives Tasks unknown and neither retries nor advances unknown baseline",async()=>{
 const f=fixture({failTarget:"tasks",failAfterEffect:true});f.edit("tasks",{title:"External title"});f.edit("notion",{status:"done"});
 const a=await runCycle(C,P,f);ok(a.state==="OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION"&&a.sent===2,"partial result");
 ok(f.load().receipts.map(x=>x.state).join(",")==="VERIFIED,OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION","distinct receipts");
 ok(f.load().baseline.title.value==="External title"&&f.load().baseline.status.value==="active","only verified field baseline");
 const b=await runCycle(C,next(),f);ok(b.state==="OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION"&&b.sent===0&&f.ops.length===2,"unknown no reissue or promotion");
});
add("unknown before effect prevents later calendar write and prevents repeat",async()=>{
 const f=fixture({failTarget:"tasks"});f.edit("notion",{status:"done",commitment:B});
 const a=await runCycle(C,publish(f,B),f);ok(a.state==="HOLD_POSTREAD_DRIFT"&&a.sent===1&&count(f,"calendar")===0,"halt dependent batch");
 const b=await runCycle(C,next(publish(f,B)),f);ok(b.state==="HOLD_UNKNOWN_BINDING"&&b.sent===0&&f.ops.length===1,"no replay");
});
add("readback drift after actual ACK is not success",async()=>{
 const f=fixture({postDriftTarget:"notion"});f.edit("tasks",{status:"done",hidden:true});
 const a=await runCycle(C,P,f);ok(a.state==="HOLD_POSTREAD_DRIFT"&&a.sent===1&&f.load().baseline.status.value==="active","not verified");
 const b=await runCycle(C,next(),f);ok(b.sent===0,"unknown no duplicate");
});
add("durable reservation failure and final ledger failure both fail safely",async()=>{
 const f=fixture({failReservation:true});f.edit("tasks",{status:"done",hidden:true});const a=await runCycle(C,P,f);ok(a.state==="HOLD_RESERVATION"&&a.sent===0&&f.ops.length===0,"no write without durable precheck");
 const g=fixture({failFinal:true});g.edit("tasks",{status:"done",hidden:true});const b=await runCycle(C,P,g);ok(b.state==="HOLD_FINAL_RECEIPT"&&b.sent===1,"effect but unknown ledger");
 const c=await runCycle(C,next(),g);ok(c.state==="OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION"&&c.sent===0&&g.ops.length===1,"no attribution or retry");
});
add("fresh target drift between read and write cannot dispatch",async()=>{
 const f=fixture({driftAtRead:4});f.edit("tasks",{status:"done",hidden:true});
 const r=await runCycle(C,P,f);ok(r.state==="HOLD_PREWRITE_DRIFT"&&r.sent===0&&f.ops.length===0,"exact reread gate");
});
add("no valid epoch or permission no real candidate operations",async()=>{
 for(const p of [{...P,approvalCurrent:false},{...P,production:true},{...P,unsealed:false},{...P,owner:"OTHER"},{...P,expires:now}]){
 const f=fixture();f.edit("tasks",{status:"done",hidden:true});const r=await runCycle(C,p,f);ok(r.state==="HOLD_SCOPE"&&r.sent===0,"scope");}
 const f=fixture();f.edit("tasks",{status:"done",hidden:true});const r=await runCycle(C,{...P,approved:{...P.approved,notion:[]}},f);ok(r.sent===0&&r.state==="PARTIAL_OR_CONFLICT","field authorization");
});
add("known predispatch abort can recover only after fresh changed snapshot and durable no-dispatch receipt",async()=>{
 const f=fixture({driftAtRead:4});f.edit("tasks",{status:"done",hidden:true});
 const first=await runCycle(C,P,f);ok(first.sent===0&&f.load().receipts[0].state==="ABORTED_BEFORE_DISPATCH","known safe abort persisted");
 const second=await runCycle(C,next(),f);ok(second.state==="VERIFIED_CYCLE"&&second.sent===1&&f.ops.length===1&&f.snapshots.notion.values.importance==="changed during read","new plan on changed exact snapshot");
});
add("actual approval or time window can expire after target reread; dispatch still zero",async()=>{
 for(const options of [{revokeAtGate:6},{expireAtGate:6}]){
 const f=fixture(options);f.edit("tasks",{status:"done",hidden:true});
 const r=await runCycle(C,P,f);ok(r.state==="HOLD_SCOPE_CHANGED"&&r.sent===0&&f.load().receipts[0].state==="ABORTED_BEFORE_DISPATCH","fresh final permission");
 }
});
add("restoration without separate scope or after unknown is not a retry",async()=>{
 const f=fixture();f.edit("notion",{status:"done"});
 const a=await restoreCycle(C,{...P,restoreApproved:false},f);ok(a.state==="HOLD_RESTORE_SCOPE"&&a.sent===0,"no restore write");
 const g=fixture({failTarget:"tasks",failAfterEffect:true});g.edit("notion",{status:"done"});await runCycle(C,P,g);
 const b=await restoreCycle(C,{...next(),restoreExpected:cores(g.snapshots)},g);ok(b.state==="HOLD_UNKNOWN_BINDING"&&b.sent===0&&g.ops.length===1,"unknown cannot restore automatically");
});
add("calendar explicit publish bound to source risk snapshot and true event kind",async()=>{
 const f=fixture();f.edit("notion",{commitment:B});let q=publish(f,B);f.edit("notion",{dependencies:["SYN-CHANGED-DEP"]});
 let r=await runCycle(C,q,f);ok(r.sent===0&&r.decisions.some(x=>x.state==="HOLD_CALENDAR_PUBLISH"),"source risk preview stale");
 const g=fixture();g.edit("notion",{commitment:B});g.edit("calendar",{eventType:"tasks-grid-projection"});
 r=await runCycle(C,publish(g,B),g);ok(r.state==="HOLD_READ"&&r.sent===0,"task projection is not calendar event");
});
add("restore scope exact original and source baseline required",async()=>{
 const f=fixture();f.edit("notion",{status:"done"});const a=await restoreCycle(C,{...P,restoreExpected:cores(f.snapshots)},f);ok(a.state==="VERIFIED_CYCLE"&&a.sent===1&&f.snapshots.notion.values.status===V.notion.status,"restore can send only authorized original status");
 const b=await restoreCycle(C,{...P,restoreOriginal:{}},f);ok(b.state==="HOLD_RESTORE_SCOPE"&&b.sent===0,"restore contract exact");
});
add("red team: restore expected state is exact and external title cannot be imported",async()=>{
 const f=fixture();f.edit("notion",{commitment:B});await runCycle(C,publish(f,B),f);
 f.edit("notion",{commitment:A});const r={...publish(f,A),restoreExpected:cores(f.snapshots),slot:"RESTORE-EXACT"};
 f.edit("tasks",{title:"UNAUTHORIZED-EXTERNAL"});
 const before=f.ops.length,a=await restoreCycle(C,r,f);
 ok(a.state==="HOLD_RESTORE_EXPECTED"&&a.sent===0&&f.ops.length===before&&f.snapshots.notion.values.title===V.notion.title,"external edit after approved expected snapshot no import");
});
add("red team: explicit current+original restore independently targets every authorized endpoint, no normal routing",async()=>{
 const f=fixture();f.edit("notion",{status:"done",title:"Temporary label",commitment:B});f.edit("tasks",{status:"done",hidden:true,title:"Different temporary label"});f.edit("calendar",{window:B});
 // Separate exact restore preview of the original Calendar target. Risk snapshot already describes current source.
 // All target patches use original, never one target's temporary value as the source.
 const p={...publish(f,A),restoreExpected:cores(f.snapshots),slot:"RESTORE-ALL"};
 // Notion's commitment would change the risk snapshot; do not silently reuse an invalid Calendar preview.
 const r=await restoreCycle(C,p,f);
 ok(r.state==="HOLD_SCOPE_CHANGED"&&r.sent===2&&count(f,"calendar")===0&&f.snapshots.notion.values.title===V.notion.title&&f.snapshots.tasks.values.title===V.tasks.title,"partial verified restore, calendar risk preview invalid after source changed");
 const q={...publish(f,A),restoreExpected:cores(f.snapshots),slot:"RESTORE-ALL-SECOND"};
 const s=await restoreCycle(C,q,f);
 ok(s.state==="VERIFIED_CYCLE"&&s.sent===1&&K.every(k=>eq(f.snapshots[k].values,V[k])),"fresh explicit preview only after partial restore");
});
add("red team: revoked input and initial live revocation prevent every business read in restoration",async()=>{
 for(const [p,opts] of [[{...P,approvalCurrent:false},{}],[P,{revokeAtGate:1}],[P,{revokeAtGate:2}]]){
 const f=fixture(opts);const r=await restoreCycle(C,{...p,restoreExpected:cores(f.snapshots)},f);
 ok(r.state.startsWith("HOLD_SCOPE")&&r.sent===0&&f.reads.length===0&&f.ops.length===0,"no business IO after revoke");
 }
});
add("red team: revoke after dispatch leaves ATTEMPTED and forbids post-revocation reads",async()=>{
 const f=fixture({revokeAtGate:7});f.edit("tasks",{status:"done",hidden:true});
 const r=await runCycle(C,P,f);
 ok(r.state==="HOLD_POSTWRITE_SCOPE_UNKNOWN"&&r.sent===1&&f.reads.length===12&&f.load().receipts[0].state==="ATTEMPTED","postwrite hold without new read");
 const b=await runCycle(C,next(),f);ok(b.state==="OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION"&&b.sent===0&&f.ops.length===1,"fresh authorized observation only, no automatic attribution");
});
add("red team: ledger, permission and receipt identity bound to exact three pairs before business read",async()=>{
 const c={...C,ids:{...C.ids,tasks:["SYN-OTHER","SYN-OTHERLIST"]}};
 const f=fixture();let r=await runCycle(c,{...P,ids:copy(c.ids)},f);ok(r.state==="HOLD_LEDGER"&&f.reads.length===0&&f.ops.length===0,"same epoch altered target rejected by ledger");
 r=await runCycle(c,P,f);ok(r.state==="HOLD_SCOPE"&&f.reads.length===0,"permission triple mismatch");
 const g=fixture();g.edit("tasks",{status:"done",hidden:true});await runCycle(C,P,g);
 const l=g.load();l.receipts[0].ids=copy(c.ids);g.save(l);
 const readCount=g.reads.length;r=await runCycle(C,next(),g);ok(r.state==="HOLD_LEDGER"&&g.reads.length===readCount&&g.ops.length===1,"receipt exact triple mismatch before read");
});
add("red team: same op known predispatch abort can retry only in new slot with distinct attemptId",async()=>{
 const f=fixture({revokeAtGate:5});f.edit("tasks",{status:"done",hidden:true});
 const a=await runCycle(C,P,f);ok(a.sent===0&&f.load().receipts[0].state==="ABORTED_BEFORE_DISPATCH"&&f.load().receipts[0].neverDispatched===true,"durable never dispatch proof");
 const b=await runCycle(C,P,f);ok(b.sent===0&&b.state==="HOLD_DUPLICATE_RECEIPT"&&f.ops.length===0,"same actual slot no retry");
 const c=await runCycle(C,next(),f);const l=f.load();
 ok(c.state==="VERIFIED_CYCLE"&&c.sent===1&&l.receipts[0].id===l.receipts[1].id&&l.receipts[0].attemptId!==l.receipts[1].attemptId&&l.receipts[1].neverDispatched===false,"same operation fresh distinct actual slot");
});
add("red team: restoration drift during prewrite reread never dispatches",async()=>{
 const f=fixture({driftAtRead:4});f.edit("notion",{status:"done"});
 const r=await restoreCycle(C,{...P,restoreExpected:cores(f.snapshots)},f);
 ok(r.state==="HOLD_PREWRITE_DRIFT"&&r.sent===0&&f.ops.length===0&&f.load().receipts[0].neverDispatched===true,"restore exact live snapshots gate");
});
add("freshness/expiry guard rejects enlarged live or caller bounds before any business reads",async()=>{
 const f=fixture();f.edit("tasks",{status:"done",hidden:true});f.bad("tasks",{readAt:"2020-01-01T09:00:00.000Z"});
 const original=f.currentPolicy;f.currentPolicy=async p=>({...await original(p),maxAgeMs:Number.MAX_SAFE_INTEGER});
 const a=await runCycle(C,P,f);ok(a.state==="HOLD_SCOPE_CHANGED"&&a.sent===0&&f.reads.length===0,"expanded live freshness hold");
 const b=await runCycle(C,{...P,maxAgeMs:Number.MAX_SAFE_INTEGER},f);ok(b.state==="HOLD_SCOPE"&&b.sent===0&&f.reads.length===0,"expanded caller freshness hold");
 const g=fixture();g.currentPolicy=async p=>({...p,expires:"2032-01-01T10:00:00.000Z"});
 const c=await runCycle(C,P,g);ok(c.state==="HOLD_SCOPE_CHANGED"&&g.reads.length===0,"expanded expiry hold");
 const h=fixture();h.currentPolicy=async p=>({...p,maxAgeMs:60000,expires:"2031-01-01T09:45:00.000Z"});
 h.edit("tasks",{status:"done",hidden:true});const d=await runCycle(C,P,h);ok(d.state==="VERIFIED_CYCLE"&&d.sent===1,"tightened scope accepted");
});
add("malformed durable receipt returns HOLD_LEDGER before any further business IO",async()=>{
 for(const mutate of [z=>delete z.before,z=>delete z.patch,z=>{z.before.values={};},z=>{z.patch={unexpected:true};},z=>{z.fields=["commitment"];}]){
 const f=fixture({failTarget:"tasks"});f.edit("notion",{status:"done"});const a=await runCycle(C,P,f);ok(a.sent===1&&f.load().receipts[0].state==="UNKNOWN","unknown fixture");
 const l=f.load();mutate(l.receipts[0]);f.save(l);const n=f.reads.length;
 const b=await runCycle(C,next(),f);ok(b.state==="HOLD_LEDGER"&&b.sent===0&&f.reads.length===n&&f.ops.length===1,"invalid payload cannot enter observation or dispatch");
 }
});
add("same actual slot target reservation survives version-only opid drift; new actual slot legal",async()=>{
 const f=fixture({versionDriftAtRead:4});f.edit("tasks",{status:"done",hidden:true});
 const a=await runCycle(C,P,f);ok(a.state==="HOLD_PREWRITE_DRIFT"&&a.sent===0,"version drift proven abort");
 const b=await runCycle(C,P,f);ok(b.state==="HOLD_DUPLICATE_RECEIPT"&&b.sent===0&&f.load().receipts.length===1,"same target same actual slot no reentry despite changed opid");
 const c=await runCycle(C,next(),f);const l=f.load();
 ok(c.state==="VERIFIED_CYCLE"&&c.sent===1&&l.receipts[0].id!==l.receipts[1].id&&l.receipts[0].slotTargetKey!==l.receipts[1].slotTargetKey,"new actual slot and exact fresh snapshot legal");
});
add("postread unknown phase durable; no replay even if phase receipt persistence fails",async()=>{
 for(const failPostreadReceipt of [false,true]){
 const f=fixture({failReadAt:7,failPostreadReceipt});f.edit("tasks",{status:"done",hidden:true});
 const a=await runCycle(C,P,f);
 ok(a.state===(failPostreadReceipt?"HOLD_LEDGER_UNKNOWN":"HOLD_POSTREAD_UNKNOWN")&&a.sent===1,"postread phase failure");
 const z=f.load().receipts[0];
 ok(failPostreadReceipt?z.state==="ATTEMPTED":z.state==="UNKNOWN"&&z.failurePhase==="POSTREAD_UNKNOWN","durable phase or conservative previous reservation");
 const b=await runCycle(C,next(),f);ok(b.sent===0&&f.ops.length===1,"no repeat after phase failure");
 if(!failPostreadReceipt)ok(b.state==="OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION"&&f.load().receipts[0].failurePhase==="POSTREAD_UNKNOWN","later observation preserves failure phase and no attribution");
 }
});
// Actual clock simulation: never rewrite old readAt; independent mock clock advances as read/transport takes time.
function clocked(f,{readElapsed=1000,readOffset=0,afterReadGate=null,stepGate=0}={}){
 let t=Date.parse(P.now),gates=0;const beforeRead=f.read,policy=f.currentPolicy;
 f.read=async k=>{const r=await beforeRead(k);t+=readElapsed;return {...r,readAt:new Date(t+readOffset).toISOString()};};
 f.currentPolicy=async p=>{const current=await policy(p);gates++;t+=stepGate;const q={...current,now:new Date(t).toISOString()};return afterReadGate?afterReadGate(q,gates,t):q;};return f;
}
add("real readAt advancing after pre-read timestamp must pass normal and restore",async()=>{
 const f=clocked(fixture());f.edit("tasks",{status:"done",hidden:true});const r=await runCycle(C,P,f);ok(r.state==="VERIFIED_CYCLE"&&r.sent===1,"normal actual advanced readAt");
 const g=clocked(fixture());g.edit("notion",{status:"done"});const k=await restoreCycle(C,{...P,restoreExpected:cores(g.snapshots)},g);ok(k.state==="VERIFIED_CYCLE"&&k.sent===1,"restore actual advanced readAt");
});
add("last actual read timestamp after fresh gate or first read too old cannot dispatch",async()=>{
 const f=clocked(fixture(),{readOffset:10000});f.edit("tasks",{status:"done",hidden:true});const r=await runCycle(C,P,f);ok(r.state==="HOLD_READ"&&r.sent===0,"read after actual clock");
 const g=clocked(fixture(),{readElapsed:61000});g.edit("tasks",{status:"done",hidden:true});const k=await runCycle(C,P,g);ok(k.state==="HOLD_READ"&&k.sent===0,"first of three reads exceeds 120-second ceiling");
});
add("policy expires or is revoked while actual business reads are in flight",async()=>{
 const f=clocked(fixture(),{afterReadGate:(q,g)=>g===3?{...q,approvalCurrent:false}:q});f.edit("tasks",{status:"done",hidden:true});const a=await runCycle(C,P,f);ok(a.state==="HOLD_SCOPE_CHANGED"&&a.sent===0&&f.ops.length===0,"post-read revoke");
 const g=clocked(fixture(),{readElapsed:1000});g.edit("tasks",{status:"done",hidden:true});const b=await runCycle(C,{...P,expires:new Date(Date.parse(P.now)+2500).toISOString()},g);ok(b.state==="HOLD_SCOPE_CHANGED"&&b.sent===0,"expiry during read");
});
add("latest context never re-expands tightened max age or rolls clock back",async()=>{
 const f=clocked(fixture(),{afterReadGate:(q,g)=>g===3?{...q,maxAgeMs:60000}:g===4?{...q,maxAgeMs:120000}:q});f.edit("tasks",{status:"done",hidden:true});const a=await runCycle(C,P,f);ok(a.state==="HOLD_SCOPE_CHANGED"&&a.sent===0,"re-expand policy after observed tightening");
 const g=clocked(fixture(),{afterReadGate:(q,n,t)=>n===4?{...q,now:new Date(t-1000).toISOString()}:q});g.edit("tasks",{status:"done",hidden:true});const b=await runCycle(C,P,g);ok(b.state==="HOLD_SCOPE_CHANGED"&&b.sent===0,"rollback still after original p.now but before latest live now");
});
add("unknown observation uses latest true readAt but never replays or attributes",async()=>{
 const f=clocked(fixture({failTarget:"tasks",failAfterEffect:true}));f.edit("notion",{status:"done"});const a=await runCycle(C,P,f);ok(a.sent===1&&a.state==="OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION","first unknown safely held");
 const b=await runCycle(C,next(),f);ok(b.sent===0&&b.state==="OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION"&&f.ops.length===1,"next fresh slot observes only");
});
add("a failed endpoint read joins other in-flight reads before HOLD or release",async()=>{
 const f=fixture(),read=f.read.bind(f);let settled=false,release,startSlow,startFail;
 const waiting=new Promise(r=>{release=r;}),slowStarted=new Promise(r=>{startSlow=r;}),failedStarted=new Promise(r=>{startFail=r;});
 f.read=async k=>{if(k==="tasks"){startFail();throw Error("endpoint unavailable");}if(k==="calendar"){startSlow();await waiting;settled=true;}return read(k);};
 let returned=false;const cycle=runCycle(C,P,f).then(r=>{returned=true;return r;});
 await Promise.all([slowStarted,failedStarted]);await Promise.resolve();await Promise.resolve();
 ok(!returned&&!settled,"failure cannot release while other read remains in-flight");
 release();const r=await cycle;ok(settled&&r.state==="HOLD_READ"&&r.sent===0&&f.ops.length===0,"all read batch settled before HOLD");
});
const results=[];
for(const [name,fn] of T){try{await fn();results.push({name,pass:true});}catch(e){results.push({name,pass:false,error:String(e)});}}
return {passed:results.filter(x=>x.pass).length,total:results.length,results};

}
// Standalone runner only; importing the module does not execute self-tests.
export async function integrationApi(){return selfTest(true);}
if(typeof process!=="undefined"&&process.argv?.[1]&&import.meta.url===(await import("node:url")).pathToFileURL(process.argv[1]).href){
 const result=await selfTest();
 console.log(JSON.stringify(result,null,2));
 if(result.passed!==result.total)throw Error("Synthetic orchestration regression failed");
}
