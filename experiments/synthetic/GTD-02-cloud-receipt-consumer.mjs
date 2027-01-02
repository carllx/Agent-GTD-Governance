// GTD-02 cloud receipt consumer — isolated synthetic controller + test cases only.
// Fixed base main 1c0892daa887eab50a5b69ba6fe0d87f0ce9518c; source pilot 55a10ef19b0a93ad4c7b3d2ffbb49a8454c1e008.
// Prior in-memory V8 candidate 53/53 (FNV32 fbaaa77d); targeted boundary revisions from issue #6 comment 8299323903.
// No API calls, files, credentials, real task/page IDs, browser, PC, timer, durable store or deployment.
// A real adapter must independently attest trusted exact-project read, exact target/workspace/container, all-property normalization and complete readback,
// prior grant/epoch, actual slot and single executor. One write under a synthetic no-other-writer premise is not CAS or production concurrency safety.
// In-memory tests cannot establish transport authenticity, durability/fencing, real connector success, or a valid real approval. Never import as a live executor.
// Run: node experiments/synthetic/GTD-02-cloud-receipt-consumer.mjs
export function selfTest() {

const B={list:"SYN-L",task:"SYN-T",marker:"GTD-CLOUD-TEST-SYN",selfLink:"https://www.googleapis.com/tasks/v1/lists/SYN-L/tasks/SYN-T",confirmedREST:true};
const t=(m)=>new Date(Date.UTC(2030,0,1,0,m,0)).toISOString();
const C={epoch:"SYN-E1",project:"SYN-PROJECT",uid:"SYN-UID",binding:JSON.stringify(B),pageId:"SYN-NOTION-P",workspace:"SYN-W",container:"SYN-NOTION-CONTAINER",marker:B.marker,reader:"DOT-ONE",scope:"new-synthetic-pair-status-only",baseline:{status:"active",title:"fixture",marker:B.marker,plan:"none",priority:"unchanged",date:null,parentRelations:["SYN-PARENT-A","SYN-PARENT-B"]},baselineVersion:"V0",desired:"done",approvedUntil:t(100),maxReceiptAgeMs:10*60*1000,sourceVersion:"55a10ef19b0a93ad4c7b3d2ffbb49a8454c1e008"};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const canonical=s=>s&&typeof s==="string"&&Number.isFinite(Date.parse(s))&&new Date(Date.parse(s)).toISOString()===s;
const fresh=(ts,now,max)=>canonical(ts)&&canonical(now)&&Date.parse(ts)<=Date.parse(now)&&Date.parse(now)-Date.parse(ts)<=max;
// Synthetic normalized property contract only; a real adapter must prove schema coverage and return every property, including explicit nulls.
// Notion's historical REST changelog documents minute-rounding of last_edited_time: https://developers.notion.com/guides/resources/historical-changelog
// Do not assume MCP fields match REST; version is only an additional drift signal, never a substitute for the full snapshot.
const fieldKeys=["date","marker","parentRelations","plan","priority","status","title"];
const plain=o=>!!o&&typeof o==="object"&&!Array.isArray(o);
const nonempty=x=>typeof x==="string"&&x.length>0;
function normFields(f){
 if(!plain(f)||!eq(Object.keys(f).sort(),fieldKeys)||!["active","done"].includes(f.status)||!["marker","plan","priority","title"].every(k=>nonempty(f[k])))return null;
 if(!Array.isArray(f.parentRelations)||!f.parentRelations.every(nonempty)||new Set(f.parentRelations).size!==f.parentRelations.length)return null;
 let date=f.date;
 if(date!==null){
   if(!plain(date)||!eq(Object.keys(date).sort(),["end","start","timeZone"])||!nonempty(date.start)||!(date.end===null||nonempty(date.end))||!(date.timeZone===null||nonempty(date.timeZone)))return null;
   date={start:date.start,end:date.end,timeZone:date.timeZone};
 }
 return {status:f.status,title:f.title,marker:f.marker,plan:f.plan,priority:f.priority,date,parentRelations:[...f.parentRelations].sort()};
}
const fieldsEq=(a,b)=>{const x=normFields(a),y=normFields(b);return !!x&&!!y&&eq(x,y);};
const exactTarget=(target,c)=>target&&target.readComplete===true&&target.workspace===c.workspace&&target.container===c.container&&target.pageId===c.pageId&&target.fields?.marker===c.marker&&target.normalization==="SYN-ALL-PROPS-1"&&!!normFields(target.fields)&&typeof target.version==="string"&&target.version.length>0;
const desiredFields=c=>({...c.baseline,status:c.desired});
const rec=(n,at,kind,gets,proposals,etagChanged)=>({n,at,kind,gets,proposals,...(etagChanged===undefined?{}:{etagChanged})});
const R={trustedProjectRead:true,project:C.project,sourceVersion:C.sourceVersion,readAt:t(48),triggerUI:{project:C.project,count:0,readAt:t(49)},data:{state:"COMPLETE_OBSERVED",observationResult:"COMPLETE_OBSERVED",uid:C.uid,started:Date.parse(t(1)),expires:Date.parse(t(181)),binding:C.binding,n:4,last:"completed",etag:"ET2",triggerAbsent:true,receipts:[rec(1,t(2),"BASELINE",1,0,false),rec(2,t(17),"SKIPPED_BUSINESS",0,0),rec(3,t(32),"STATUS_PROPOSAL",1,1,true),rec(4,t(47),"NO_CHANGE",1,0,false)]}};
const ctx={now:t(50),slotActual:true,slot:"SYN-SLOT1",reader:C.reader,scopeConfirmed:true,approvalCurrent:true,approvedEpoch:C.epoch,approvedScope:C.scope,soleWriterAttested:true,fixtureUnsealed:true,production:false};
const target={pageId:C.pageId,workspace:C.workspace,container:C.container,readComplete:true,normalization:"SYN-ALL-PROPS-1",version:C.baselineVersion,fields:{...C.baseline},readAt:t(50)};
const hold=state=>({state,willWrite:false,retry:false});
function source(c,r,x,allowHistorical=false){
 if(!x||!canonical(x.now)||x.slotActual!==true||typeof x.slot!=="string"||!x.slot||x.reader!==c.reader||x.scopeConfirmed!==true||x.approvalCurrent!==true||x.approvedEpoch!==c.epoch||x.approvedScope!==c.scope||x.soleWriterAttested!==true||x.fixtureUnsealed!==true||x.production!==false||Date.parse(x.now)>=Date.parse(c.approvedUntil))return hold("HOLD_SCOPE");
 if(!r||r.trustedProjectRead!==true||r.project!==c.project||r.sourceVersion!==c.sourceVersion||!fresh(r.readAt,x.now,c.maxReceiptAgeMs))return hold("HOLD_TRANSPORT");
 if(!r.triggerUI||r.triggerUI.project!==c.project||r.triggerUI.count!==0||!fresh(r.triggerUI.readAt,x.now,c.maxReceiptAgeMs)||Date.parse(r.triggerUI.readAt)<=Date.parse(r.readAt))return hold("HOLD_TRIGGER_UI");
 const d=r.data,a=d?.receipts;
 if(!d||d.state!=="COMPLETE_OBSERVED"||d.observationResult!==d.state||d.uid!==c.uid||d.binding!==c.binding||d.n!==4||d.last!=="completed"||typeof d.etag!=="string"||!d.etag||d.triggerAbsent!==true||!Array.isArray(a)||a.length!==4)return hold("HOLD_RECEIPT");
 if(!Number.isSafeInteger(d.started)||!Number.isSafeInteger(d.expires)||d.expires-d.started!==180*60*1000)return hold("HOLD_TIMELINE");
 // Freshness applies to the latest unchanged terminal n4, not to the older n3 proposal used for stable operation identity.
 // Actual approved timing must fit the host's measured cadence; no stale first write.
 if(a.some((z,i)=>!z||z.n!==i+1||!canonical(z.at)||Date.parse(z.at)<d.started||Date.parse(z.at)>=d.expires||Date.parse(z.at)>Date.parse(r.readAt)||i>0&&Date.parse(z.at)<=Date.parse(a[i-1].at))||!allowHistorical&&!fresh(a[3].at,x.now,c.maxReceiptAgeMs))return hold("HOLD_TIMELINE");
 if(Date.parse(r.triggerUI.readAt)<=Date.parse(a[3].at))return hold("HOLD_TRIGGER_UI");
 if(Object.prototype.hasOwnProperty.call(a[1],"etagChanged")||!eq(a.map(z=>[z.kind,z.gets,z.proposals,z.etagChanged]),[["BASELINE",1,0,false],["SKIPPED_BUSINESS",0,0,undefined],["STATUS_PROPOSAL",1,1,true],["NO_CHANGE",1,0,false]]))return hold("HOLD_PROPOSAL");
 return {state:"SOURCE_OK",opId:JSON.stringify([c.epoch,c.project,c.uid,c.binding,a[2].n,a[2].at,c.pageId,c.desired]),fingerprint:JSON.stringify([d.etag,a])};
}
function plan(c,r,x,p,l){
 let s=source(c,r,x,["VERIFIED","ATTEMPTED","UNKNOWN","OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION"].includes(l?.state));if(s.state!=="SOURCE_OK")return s;
 if(!exactTarget(p,c)||!fresh(p.readAt,x.now,c.maxReceiptAgeMs))return hold("HOLD_TARGET");
 if(!l||l.epoch!==c.epoch||l.opId!==s.opId||l.fingerprint!==s.fingerprint||l.owner!==x.reader)return hold("HOLD_LEDGER");
 const desired=fieldsEq(p.fields,desiredFields(c));
 if(l.state==="VERIFIED")return hold(desired&&p.version===l.afterVersion?"REPLAY_ZERO":"HOLD_REPLAY_DRIFT");
 if(["ATTEMPTED","UNKNOWN","OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION"].includes(l.state))return hold(desired?"OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION":"HOLD_UNKNOWN_WRITE");
 if(l.state!=="NOT_ATTEMPTED"||l.neverDispatched!==true)return hold("HOLD_LEDGER");
 if(desired)return hold("EXTERNAL_ALREADY_DONE");
 if(p.version!==c.baselineVersion||!fieldsEq(p.fields,c.baseline))return hold("HOLD_TARGET_DRIFT");
 return {state:"PREPARE_SINGLE_ATTEMPT",willWrite:false,retry:false,opId:s.opId,fingerprint:s.fingerprint};
}
function run(c,r,x,p,l,io){try{return unsafeRun(c,r,x,p,l,io);}catch(_){return hold("HOLD_ADAPTER_UNKNOWN");}}
function unsafeRun(c,r,x,p,l,io){
 const z=plan(c,r,x,p,l);
 if(z.state==="OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION"&&["ATTEMPTED","UNKNOWN"].includes(l.state)){
   // Durable separate terminal; cannot be used to infer causation or to dispatch again.
   const observed={...l,state:"OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION",neverDispatched:false};
   if(io.persist(observed)!==true||!eq(io.readLedger(),observed))return hold("HOLD_FINAL_RECEIPT");
 }
 if(z.state!=="PREPARE_SINGLE_ATTEMPT")return z;
 const attempt={...l,state:"ATTEMPTED",neverDispatched:false,slot:x.slot};
 // Mock durable pre-reservation. A future invocation with ATTEMPTED can never enter dispatch.
 if(io.persist(attempt)!==true)return hold("HOLD_PERSIST_UNKNOWN");
 const back=io.readLedger();if(!eq(back,attempt))return hold("HOLD_PERSIST_READBACK");
 const pre=io.readTarget();
 if(!exactTarget(pre,c)||!fresh(pre.readAt,x.now,c.maxReceiptAgeMs)||pre.version!==p.version||!fieldsEq(pre.fields,p.fields))return hold("HOLD_TARGET_DRIFT");
 const sourceNow=io.readSource();
 const s2=source(c,sourceNow,x);
 if(s2.state!=="SOURCE_OK"||s2.opId!==z.opId||s2.fingerprint!==z.fingerprint)return hold("HOLD_SOURCE_DRIFT");
 let ack;
 try{ack=io.update({command:"update_properties",page_id:c.pageId,workspace:c.workspace,properties:{status:c.desired},allow_async:false});}
 catch(_){ack="UNKNOWN";}
 const out=io.readTarget();
 if(!exactTarget(out,c)||!fresh(out.readAt,x.now,c.maxReceiptAgeMs)||!fieldsEq(out.fields,desiredFields(c))){
   io.persist({...attempt,state:"UNKNOWN"});return hold("HOLD_READBACK");
 }
 if(ack!==true){
   const observed={...attempt,state:"OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION"};
   if(io.persist(observed)!==true||!eq(io.readLedger(),observed))return hold("HOLD_FINAL_RECEIPT");
   return hold("OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION");
 }
 const final={...attempt,state:"VERIFIED",afterVersion:out.version};
 if(io.persist(final)!==true||!eq(io.readLedger(),final))return hold("HOLD_FINAL_RECEIPT");
 return {state:"VERIFIED_WRITE",willWrite:false,retry:false};
}
const cp=x=>JSON.parse(JSON.stringify(x));
const s=source(C,R,ctx);
const ledger={epoch:C.epoch,opId:s.opId,fingerprint:s.fingerprint,owner:ctx.reader,state:"NOT_ATTEMPTED",neverDispatched:true};
function env(opts={}){
 let l=cp(opts.initialLedger??ledger),p=cp(opts.initialTarget??target),writes=0,calls=[];
 return {get ledger(){return l},get count(){return writes},get calls(){return calls},persist(v){calls.push("persist:"+v.state);if(opts.throwPersist)throw Error("unknown persist");if(opts.noPersist)return false;if(opts.noFinal&&v.state==="VERIFIED")return false;l=cp(v);return true},readLedger(){return opts.badReadback?{...l,state:"NOT_ATTEMPTED"}:cp(l)},readSource(){return opts.sourceDrift?{...R,data:{...R.data,last:"needsAction"}}:cp(R)},readTarget(){calls.push("read");if(opts.driftSameVersion&&writes===0)return {...p,fields:{...p.fields,parentRelations:["SYN-OTHER"]}};if(opts.afterDriftSameVersion&&writes>0)return {...p,fields:{...p.fields,date:{start:"2030-01-02",end:null,timeZone:null}}};if(opts.driftBefore&&writes===0)return {...p,version:"V3"};if(opts.throwReadAfter&&writes>0)throw Error("readback timeout");if(opts.badPageAfter&&writes>0)return {...p,pageId:"OTHER"};return cp(p)},update(arg){writes++;calls.push("update");if(arg.page_id!==C.pageId||!eq(arg.properties,{status:"done"})||arg.command!=="update_properties")throw Error("BAD_SCOPE");if(!opts.noEffect){p={...p,version:opts.sameMinute?p.version:"V1",fields:desiredFields(C)};}if(opts.unknown)throw Error("timeout");return true}};
}
const test=[];
const add=(name,expected,fn,count=0)=>{let result,error;try{result=fn();}catch(e){error=String(e)};const pass=!error&&result?.state===expected&&(result.count??0)===count;test.push({name,expected,actual:result?.state,error,writeAttempts:result?.count??0,pass});};
const go=(r=R,x=ctx,p=target,l=ledger,opts={})=>{let e=env({...opts,initialLedger:l??ledger,initialTarget:p??target}),z=run(C,r,x,p,l,e);return {...z,count:e.count,ledger:e.ledger,calls:e.calls,io:e}};
const modify=(o,k,v)=>({...o,[k]:v});
const dr=(k,v)=>({...R,data:modify(R.data,k,v)});
const ar=(i,k,v)=>dr("receipts",R.data.receipts.map((q,j)=>j===i?modify(q,k,v):q));
add("new proposal single exact write","VERIFIED_WRITE",()=>go(),1);
add("same receipt replay no rewrite","REPLAY_ZERO",()=>{const a=go();return plan(C,R,ctx,a.io.readTarget(),a.ledger)});
add("same receipt replay but target drift","HOLD_REPLAY_DRIFT",()=>{const a=go();return plan(C,R,ctx,{...a.io.readTarget(),version:"V2"},a.ledger)});
add("revoked approval","HOLD_SCOPE",()=>go(R,{...ctx,approvalCurrent:false}));
add("wrong epoch","HOLD_SCOPE",()=>go(R,{...ctx,approvedEpoch:"old"}));
add("expired approval","HOLD_SCOPE",()=>go(R,{...ctx,now:t(100)}));
add("sealed fixture","HOLD_SCOPE",()=>go(R,{...ctx,fixtureUnsealed:false}));
add("STOPPED fixture","HOLD_RECEIPT",()=>go(dr("state","STOPPED")));
add("production","HOLD_SCOPE",()=>go(R,{...ctx,production:true}));
add("unattested single writer","HOLD_SCOPE",()=>go(R,{...ctx,soleWriterAttested:false}));
add("other executor","HOLD_SCOPE",()=>go(R,{...ctx,reader:"other"}));
add("untrusted/public receipt","HOLD_TRANSPORT",()=>go({...R,trustedProjectRead:false}));
add("wrong project","HOLD_TRANSPORT",()=>go({...R,project:"OTHER"}));
add("wrong code version","HOLD_TRANSPORT",()=>go({...R,sourceVersion:"old"}));
add("stale observation","HOLD_TIMELINE",()=>go({...R,readAt:t(60),triggerUI:{...R.triggerUI,readAt:t(61)}},{...ctx,now:t(61)}));
add("future actual timestamp","HOLD_TIMELINE",()=>go(ar(3,"at",t(50))));
add("malformed ISO","HOLD_TIMELINE",()=>go(ar(3,"at","2030-01-01 00:47:00")));
add("repeated or out-of-order slot","HOLD_TIMELINE",()=>go(ar(2,"n",2)));
add("wrong uid","HOLD_RECEIPT",()=>go(dr("uid","not-owner")));
add("wrong exact binding","HOLD_RECEIPT",()=>go(dr("binding","wrong")));
add("n4 source reopened","HOLD_RECEIPT",()=>go(dr("last","needsAction")));
add("n4 same status but etag changed","HOLD_PROPOSAL",()=>go(ar(3,"etagChanged",true)));
add("duplicate proposal","HOLD_PROPOSAL",()=>go(ar(3,"proposals",1)));
add("unverified cleanup","HOLD_RECEIPT",()=>go(dr("triggerAbsent",false)));
add("source receipt drift","HOLD_SOURCE_DRIFT",()=>go(R,ctx,target,ledger,{sourceDrift:true}));
add("unknown target lookup","HOLD_TARGET",()=>go(R,ctx,null));
add("wrong target workspace","HOLD_TARGET",()=>go(R,ctx,{...target,workspace:"OTHER"}));
add("different target page ID","HOLD_TARGET",()=>go(R,ctx,{...target,pageId:"OTHER"}));
add("target missing property marker","HOLD_TARGET",()=>go(R,ctx,{...target,fields:{...target.fields,marker:"wrong"}}));
add("target changed baseline unrelated fields","HOLD_TARGET_DRIFT",()=>go(R,ctx,{...target,fields:{...target.fields,plan:"elsewhere"}}));
add("target version changed before update","HOLD_TARGET_DRIFT",()=>go(R,ctx,target,ledger,{driftBefore:true}));
add("target previously already done","EXTERNAL_ALREADY_DONE",()=>go(R,ctx,{...target,version:"V1",fields:desiredFields(C)}));
add("unknown ledger","HOLD_LEDGER",()=>go(R,ctx,target,null));
add("prior attempt same proposal but original target","HOLD_UNKNOWN_WRITE",()=>go(R,ctx,target,{...ledger,state:"ATTEMPTED",neverDispatched:false}));
add("prior attempt same proposal target desired","OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION",()=>go(R,ctx,{...target,fields:desiredFields(C)},{...ledger,state:"UNKNOWN",neverDispatched:false}));
add("persist preattempt failed","HOLD_PERSIST_UNKNOWN",()=>go(R,ctx,target,ledger,{noPersist:true}));
add("persist readback mismatch","HOLD_PERSIST_READBACK",()=>go(R,ctx,target,ledger,{badReadback:true}));
add("connector timeout actual effect","OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION",()=>go(R,ctx,target,ledger,{unknown:true}),1);
add("connector timeout no effect","HOLD_READBACK",()=>go(R,ctx,target,ledger,{unknown:true,noEffect:true}),1);
add("ack but incorrect page readback","HOLD_READBACK",()=>go(R,ctx,target,ledger,{badPageAfter:true}),1);
add("ack but final durable receipt failed","HOLD_FINAL_RECEIPT",()=>go(R,ctx,target,ledger,{noFinal:true}),1);
add("restart after unknown no retry","HOLD_UNKNOWN_WRITE",()=>{const a=go(R,ctx,target,ledger,{unknown:true,noEffect:true});return plan(C,R,ctx,a.io.readTarget(),a.ledger)});
add("ledger bound to changed receipt","HOLD_LEDGER",()=>go(R,ctx,target,{...ledger,fingerprint:"other"}));
add("historical proposal, next actual slot, fresh read of terminal receipt only","REPLAY_ZERO",()=>{const a=go();return plan(C,{...R,readAt:t(78),triggerUI:{...R.triggerUI,readAt:t(79)}},{...ctx,now:t(80),slot:"SYN-SLOT2"},{...a.io.readTarget(),readAt:t(80)},a.ledger)});
add("old terminal callback cannot authorize first write even when newly read","HOLD_TIMELINE",()=>go({...R,readAt:t(78),triggerUI:{...R.triggerUI,readAt:t(79)}},{...ctx,now:t(80),slot:"SYN-SLOT2"},{...target,readAt:t(80)}));
add("malformed skipped etagChanged null","HOLD_PROPOSAL",()=>go(ar(1,"etagChanged",null)));
add("malformed terminal etag object","HOLD_RECEIPT",()=>go(dr("etag",{})));
add("missing independent trigger UI check","HOLD_TRIGGER_UI",()=>go({...R,triggerUI:null}));
add("trigger property says absent but UI sees 1","HOLD_TRIGGER_UI",()=>go({...R,triggerUI:{...R.triggerUI,count:1}}));
add("trigger UI from wrong project","HOLD_TRIGGER_UI",()=>go({...R,triggerUI:{...R.triggerUI,project:"WRONG"}}));
add("preattempt persistence exception","HOLD_ADAPTER_UNKNOWN",()=>go(R,ctx,target,ledger,{throwPersist:true}));
add("post-update readback exception","HOLD_ADAPTER_UNKNOWN",()=>go(R,ctx,target,ledger,{throwReadAfter:true}),1);
add("restart after postwrite exception never resends","OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION",()=>{let a=go(R,ctx,target,ledger,{throwReadAfter:true});return plan(C,R,ctx,{...target,fields:desiredFields(C),version:"V1"},a.ledger)});
add("trigger UI captured before terminal receipt","HOLD_TRIGGER_UI",()=>go({...R,triggerUI:{...R.triggerUI,readAt:t(46)}}));
add("trigger UI equal to trusted receipt read time","HOLD_TRIGGER_UI",()=>go({...R,triggerUI:{...R.triggerUI,readAt:R.readAt}}));
add("trigger UI later than terminal but before trusted receipt reread","HOLD_TRIGGER_UI",()=>go({...R,readAt:t(50)},{...ctx,now:t(51)}));
add("same minute source/target update valid despite unchanged version","VERIFIED_WRITE",()=>go(R,ctx,target,ledger,{sameMinute:true}),1);
add("same page moved to another container fails closed","HOLD_TARGET",()=>go(R,ctx,{...target,container:"OTHER"}));
add("same version concurrent parent relation drift before write","HOLD_TARGET_DRIFT",()=>go(R,ctx,target,ledger,{driftSameVersion:true}));
add("same version date drift on write readback","HOLD_READBACK",()=>go(R,ctx,target,ledger,{sameMinute:true,afterDriftSameVersion:true}),1);
add("incomplete normalized snapshot fails closed","HOLD_TARGET",()=>{const {date,...fields}=target.fields;return go(R,ctx,{...target,fields})});
add("extra unnormalized property fails closed","HOLD_TARGET",()=>go(R,ctx,{...target,fields:{...target.fields,unexpected:"unknown"}}));
add("semantic normalized parent order and property order equivalent","VERIFIED_WRITE",()=>go(R,ctx,{...target,fields:Object.fromEntries(Object.entries({...target.fields,parentRelations:[...target.fields.parentRelations].reverse()}).reverse())}),1);
add("unknown observed durable never promoted or resent","OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION",()=>{const a=go(R,ctx,target,ledger,{unknown:true});if(a.ledger.state!=="OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION")throw Error("missing terminal");const b=go(R,ctx,a.io.readTarget(),a.ledger);if(b.ledger.state!=="OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION")throw Error("promoted unknown");return b});
add("historical unknown observation next slot never promoted","OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION",()=>{const a=go(R,ctx,target,ledger,{unknown:true});return plan(C,{...R,readAt:t(78),triggerUI:{...R.triggerUI,readAt:t(79)}},{...ctx,now:t(80),slot:"SYN-SLOT2"},{...a.io.readTarget(),readAt:t(80)},a.ledger)});
add("unknown restart with ATTEMPTED persists separate terminal","OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION",()=>{const a=go(R,ctx,{...target,fields:desiredFields(C)},{...ledger,state:"ATTEMPTED",neverDispatched:false});if(a.ledger.state!=="OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION")throw Error("missing terminal");return a});
const good=go();const finalResult={passed:test.filter(z=>z.pass).length,total:test.length,failures:test.filter(z=>!z.pass),tests:test.map(z=>({name:z.name,state:z.actual,writeAttempts:z.writeAttempts,pass:z.pass})),normalCallOrder:good.calls,normalLedgerState:good.ledger.state};
return finalResult;
}
const result = selfTest();
console.log(JSON.stringify(result,null,2));
if(result.failures.length) throw new Error("Synthetic controller regression failed");
