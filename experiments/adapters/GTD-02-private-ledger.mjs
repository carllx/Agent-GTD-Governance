// UNDEPLOYED Node private ledger bridge, single host + one cooperative coordinator.
// Fixed controller 52c82dd9120cc70c71b53b6cf2c5e9e0f59fb2a5 integrationApi().runCycle/validLedger.
// Connector boundary f6fd592bdbfdfbc0c09860ca25fb410192f14369. No external server, production data or credentials.
// No auto initialisation/reclamation; operator must explicitly provision a NEW private directory and bind it to one epoch.
// Node >=18 on POSIX local filesystem; no network filesystem, distributed CAS, process-independent credential or service claim.
import fs from "node:fs";
import path from "node:path";
import {createHash, randomUUID} from "node:crypto";
const cp=x=>JSON.parse(JSON.stringify(x));
const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const json=x=>JSON.stringify(canon(x)),eq=(a,b)=>json(a)===json(b);
const hash=x=>createHash("sha256").update(json(x),"utf8").digest("hex");
const text=x=>typeof x==="string"&&x.length>0;
const fail=code=>{const e=new Error(code);e.code=code;throw e;};
const states=["ATTEMPTED","VERIFIED","UNKNOWN","OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION","ABORTED_BEFORE_DISPATCH"];
const phases=["RESERVED","DISPATCH_STARTED","ACK","UNKNOWN","ABORTED_BEFORE_DISPATCH"];
const separateUnknown=s=>!["VERIFIED","ABORTED_BEFORE_DISPATCH"].includes(s);
const deepFreeze=x=>{if(x&&typeof x==="object"){Object.values(x).forEach(deepFreeze);Object.freeze(x);}return x;};
function reservationMatches(r,z){return z?.durableReadback===true&&z.state==="ATTEMPTED"&&z.dispatchCount===0&&z.epoch===r.epoch&&z.owner===r.owner&&eq(z.ids,r.ids)&&z.target===r.target&&z.slot===r.slot&&z.attemptId===r.attemptId&&z.slotTargetKey===r.slotTargetKey&&z.beforeVersion===r.before.version&&eq(z.patch,r.patch)&&Number.isSafeInteger(z.ledgerRevision)&&text(z.ledgerSha256);}
function proofMatches(r,z){const a=z?.ack;return z?.verified===true&&a?.attributedToExactAttempt===true&&a.synchronousSuccess===true&&a.attemptId===r.attemptId&&a.target===r.target&&a.slot===r.slot&&a.beforeVersion===r.before.version&&eq(a.patch,r.patch)&&text(z.postVersion);}
function privateDir(dir){
 if(!fs.constants.O_NOFOLLOW||typeof process.getuid!=="function")fail("HOLD_UNSUPPORTED_HOST");
 const full=path.resolve(dir),st=fs.lstatSync(full);
 if(fs.realpathSync(full)!==full||!st.isDirectory()||st.isSymbolicLink()||st.uid!==process.getuid()||(st.mode&0o777)!==0o700)fail("HOLD_NOT_PRIVATE_DIRECTORY");
 return full;
}
function syncDir(dir){const fd=fs.openSync(dir,fs.constants.O_RDONLY|fs.constants.O_DIRECTORY|fs.constants.O_NOFOLLOW);try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}}
function exists(p){try{fs.lstatSync(p);return true;}catch(e){if(e.code==="ENOENT")return false;throw e;}}
function read(p){
 const fd=fs.openSync(p,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);
 try{const st=fs.fstatSync(fd);if(!st.isFile()||st.nlink!==1||st.uid!==process.getuid()||(st.mode&0o777)!==0o600)fail("HOLD_NOT_PRIVATE_FILE");return JSON.parse(fs.readFileSync(fd,"utf8"));}
 finally{fs.closeSync(fd);}
}
function create(p,value){
 const fd=fs.openSync(p,fs.constants.O_WRONLY|fs.constants.O_CREAT|fs.constants.O_EXCL|fs.constants.O_NOFOLLOW,0o600);
 try{fs.writeFileSync(fd,json(value)+"\n","utf8");fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
}
function envelope(binding,rev,ledger,audit){const body={format:1,binding,rev,ledger,audit};return {...body,sha256:hash(body)};}
function checked(raw,binding,validate){
 if(!raw||raw.format!==1||!eq(raw.binding,binding)||!Number.isSafeInteger(raw.rev)||raw.rev<0||!Array.isArray(raw.audit)||!validate(raw.ledger))fail("HOLD_INVALID_LEDGER");
 const {sha256,...body}=raw;if(sha256!==hash(body))fail("HOLD_LEDGER_INTEGRITY");
 const rr=raw.ledger.receipts;if(!Array.isArray(rr)||rr.length!==raw.audit.length||new Set(raw.audit.map(a=>a.attemptId)).size!==rr.length)fail("HOLD_RECEIPT_AUDIT");
 for(const r of rr){
  const a=raw.audit.find(a=>a.attemptId===r.attemptId);
  if(!a||!states.includes(r.state)||!phases.includes(a.phase)||a.id!==r.id||a.target!==r.target||a.slot!==r.slot||a.slotTargetKey!==r.slotTargetKey||!eq(a.patch,r.patch)||!eq(a.before,r.before))fail("HOLD_RECEIPT_AUDIT");
  if(["DISPATCH_STARTED","ACK","UNKNOWN"].includes(a.phase)&&!reservationMatches(r,a.reservation))fail("HOLD_RESERVATION_PROOF");
  if(a.phase==="ACK"&&!proofMatches(r,a.proof))fail("HOLD_EXACT_ACK_PROOF");
  if(r.state==="VERIFIED"&&(a.phase!=="ACK"||a.proof.postVersion!==r.after?.version))fail("HOLD_NO_ACK");
  if(r.state==="ABORTED_BEFORE_DISPATCH"&&(a.phase!=="ABORTED_BEFORE_DISPATCH"||r.neverDispatched!==true))fail("HOLD_ABORT_UNPROVEN");
  if(r.state!=="ABORTED_BEFORE_DISPATCH"&&a.phase==="ABORTED_BEFORE_DISPATCH")fail("HOLD_RECEIPT_PHASE");
  if(["UNKNOWN","OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION"].includes(r.state)&&a.phase==="RESERVED")fail("HOLD_UNKNOWN_WITHOUT_DISPATCH");
 }
 return raw;
}
const sameReceipt=(a,b)=>eq([a.id,a.attemptId,a.slotTargetKey,a.mode,a.target,a.patch,a.before,a.fields,a.epoch,a.owner,a.ids,a.slot],[b.id,b.attemptId,b.slotTargetKey,b.mode,b.target,b.patch,b.before,b.fields,b.epoch,b.owner,b.ids,b.slot]);
// Returns the controller-facing synchronous load()/save() and asynchronous currentPolicy/read/patch wrapping.
// Caller must keep directory on an explicitly verified private local FS, provide real controller validLedger,
// and ensure transport calls honor original/live grant, exact source/target identity, 120s and no retry.
// Transport must return exact verified ACK+postVersion; plain true cannot certify effect. Only the dispatcher contract supplies it.
// No real connector transport provided by this module; no migration or reopening of old ledger evidence.
export function claimLedger({directory,c,validLedger,initialize,transport}){
 if(!text(directory)||!c||!text(c.epoch)||!text(c.owner)||!c.ids||typeof validLedger!=="function")fail("HOLD_ARGUMENT");
 const dir=privateDir(directory),file=path.join(dir,"ledger.json"),tmp=path.join(dir,"ledger.pending"),lock=path.join(dir,"writer.lock");
 const validate=x=>validLedger(c,x),binding=cp({epoch:c.epoch,owner:c.owner,ids:c.ids});
 if(exists(lock)||exists(tmp))fail("HOLD_EXISTING_LOCK_OR_PENDING");
 const owner={binding,pid:process.pid,token:randomUUID(),claimedAt:new Date().toISOString()};
 try{create(lock,owner);syncDir(dir);}catch(e){fail(e.code==="EEXIST"?"HOLD_EXISTING_LOCK":"HOLD_CLAIM_UNCERTAIN");}
 let poison=false,closed=false,busy=false,current;
 const owns=()=>{if(poison||closed||!eq(read(lock),owner))fail("HOLD_LOCK_LOST");privateDir(dir);};
 function fromDisk(){owns();if(exists(tmp))fail("HOLD_PENDING");return checked(read(file),binding,validate);}
 function write(next,initial=false){
  try{
   owns();if(exists(tmp))fail("HOLD_PENDING");
   if(initial){if(exists(file))fail("HOLD_INITIAL_EXISTS");}
   else if(!eq(fromDisk(),current))fail("HOLD_LEDGER_CHANGED");
   create(tmp,next);
   if(initial){ // exclusive first publication: link cannot silently replace an existing ledger
     fs.linkSync(tmp,file);fs.unlinkSync(tmp);
   }else fs.renameSync(tmp,file);
   syncDir(dir);
   const actual=checked(read(file),binding,validate);if(!eq(actual,next))fail("HOLD_READBACK");
   current=actual;return true;
  }catch(e){poison=true;return false;}
 }
 try{
  if(exists(file)){if(initialize!==undefined)fail("HOLD_REINITIALIZE");current=fromDisk();}
  else{
   if(initialize?.explicitNewEpoch!==true||!validate(initialize.ledger)||initialize.ledger.receipts.length!==0||initialize.ledger.conflictIds.length!==0)fail("HOLD_INITIALIZATION_REQUIRED");
   if(!write(envelope(binding,0,cp(initialize.ledger),[]),true))fail("HOLD_INIT_UNCERTAIN");
  }
 }catch(e){ // no blind lock cleanup if initialization state uncertain
  poison=true;throw e;
 }
 function load(){const fresh=fromDisk();if(!eq(fresh,current)){poison=true;fail("HOLD_LEDGER_CHANGED");}return cp(current.ledger);}
 function save(proposed){
  if(busy||poison||closed)return false;
  try{
   load();if(!validate(proposed)||proposed.receipts.length<current.ledger.receipts.length||proposed.receipts.length>current.ledger.receipts.length+1)return false;
   const audit=cp(current.audit),prev=current.ledger.receipts,next=proposed.receipts;
   for(let i=0;i<prev.length;i++){
    const a=prev[i],b=next[i],d=audit[i];
    if(!sameReceipt(a,b)||!states.includes(b.state))return false;
    if(a.state===b.state){if(!eq(a,b))return false;continue;}
    if(!separateUnknown(a.state))return false; // final receipts are immutable
    if(b.state==="ABORTED_BEFORE_DISPATCH"){
     if(a.state!=="ATTEMPTED"||d.phase!=="RESERVED"||b.neverDispatched!==true)return false;d.phase="ABORTED_BEFORE_DISPATCH";
    }else if(b.state==="VERIFIED"){
     if(a.state!=="ATTEMPTED"||d.phase!=="ACK"||d.proof?.postVersion!==b.after?.version)return false;
    }else if(b.state==="UNKNOWN"||b.state==="OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION"){
     if(d.phase==="RESERVED"||!["ATTEMPTED","UNKNOWN"].includes(a.state))return false;
    }else return false;
   }
   if(next.length===prev.length+1){
    const r=next.at(-1);
    if(r.state!=="ATTEMPTED"||r.neverDispatched!==false||prev.some(x=>separateUnknown(x.state)))return false;
    audit.push({attemptId:r.attemptId,id:r.id,slotTargetKey:r.slotTargetKey,target:r.target,slot:r.slot,patch:cp(r.patch),before:cp(r.before),phase:"RESERVED"});
   }
   // Receipt+baseline+conflicts are one committed transaction. No separate writes to baseline.
   return write(envelope(binding,current.rev+1,cp(proposed),audit));
  }catch(e){poison=true;return false;}
 }
 function setPhase(attemptId,from,to,details={}){
  try{
   load();const audit=cp(current.audit),a=audit.find(x=>x.attemptId===attemptId);
   if(!a||a.phase!==from)return false;
   a.phase=to;Object.assign(a,cp(details));
   return write(envelope(binding,current.rev+1,cp(current.ledger),audit));
  }catch(e){poison=true;return false;}
 }
 async function patch(k,ids,update){
  if(busy||poison||closed||!transport||typeof transport.patch!=="function")return false;
  // Only the held process may dispatch newly persisted ATTEMPTED. On a later process claim, old RESERVED
  // must not be sent, even if crash occurred before dispatch. A per-instance fresh reservation below binds it.
  let r,reservation;
  try{
   const l=load(),unresolved=l.receipts.filter(x=>separateUnknown(x.state));
   if(unresolved.length!==1)return false;r=unresolved[0];
   if(r.state!=="ATTEMPTED"||r.target!==k||!eq(r.patch,update)||!eq(ids,c.ids[k])||!freshReservations.has(r.attemptId))return false;
   reservation=deepFreeze(cp({durableReadback:true,state:"ATTEMPTED",dispatchCount:0,epoch:r.epoch,owner:r.owner,ids:r.ids,target:r.target,slot:r.slot,attemptId:r.attemptId,slotTargetKey:r.slotTargetKey,beforeVersion:r.before.version,patch:r.patch,ledgerRevision:current.rev,ledgerSha256:current.sha256}));
   freshReservations.delete(r.attemptId);
   if(!setPhase(r.attemptId,"RESERVED","DISPATCH_STARTED",{reservation}))return false;
  }catch{return false;}
  busy=true;
  try{
   let proof;try{proof=await transport.patch(k,cp(ids),cp(update),reservation);}catch{}
   // Bare boolean ACK is deliberately insufficient in this integrated candidate. Exact dispatcher proof is durable.
   const ack=proofMatches(r,proof);
   const saved=setPhase(r.attemptId,"DISPATCH_STARTED",ack?"ACK":"UNKNOWN",ack?{proof:cp(proof)}:{});
   return ack&&saved;
  }finally{busy=false;}
 }
 const freshReservations=new Set();
 const saveTracked=next=>{
  const prior=current?.ledger.receipts.length;
  const result=save(next);
  if(result&&next.receipts.length===prior+1&&next.receipts.at(-1).state==="ATTEMPTED")freshReservations.add(next.receipts.at(-1).attemptId);
  return result;
 };
 async function readBusiness(k){if(poison||closed||!transport||typeof transport.read!=="function")fail("HOLD_TRANSPORT");load();return transport.read(k);}
 async function currentPolicy(p){if(poison||closed||!transport||typeof transport.currentPolicy!=="function")fail("HOLD_TRANSPORT");load();return transport.currentPolicy(p);}
 function release(){
  // Never reclaim stale locks by age/PID. A crash or uncertain local persistence leaves lock/pending for audited intervention.
  if(busy||poison||closed)return false;
  try{load();if(!eq(read(lock),owner))return false;fs.unlinkSync(lock);syncDir(dir);closed=true;return true;}
  catch{poison=true;return false;}
 }
 return {io:{load,save:saveTracked,patch,read:readBusiness,currentPolicy},release,
  diagnostics:()=>({revision:current?.rev,sha256:current?.sha256,receiptStates:current?.ledger.receipts.map(x=>x.state),dispatchPhases:current?.audit.map(x=>x.phase),poisoned:poison,closed})};
}
// Candidate source only: no auto-entrypoint, no account call, no private path embedded.
// Usage only after authorized new scope: const h=claimLedger({directory,c,validLedger,transport}); try {await runCycle(c,p,h.io);} finally {h.release();}
// Holding unknown receipts permits a future read-only observation through the trusted controller, not a new dispatch.
// A prior process crash leaves lock/pending; do not release it by PID/timeout or by replacing this file.
// No host-wide guarantee if a non-cooperating process writes files or a remote provider/editor concurrently writes business objects.
