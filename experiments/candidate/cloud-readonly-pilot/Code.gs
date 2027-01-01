const C=Object.freeze({list:'',task:'',marker:'',selfLink:'',confirmedREST:false}); // NEVER infer UI IDs. External authorized REST identity proof before filling ANY binding; fresh project.
const KEY='PILOT1', HANDLER='pilotTick', MAX=4, TTL=3*60*60*1000;
function p(){return PropertiesService.getScriptProperties();}
function load(){const raw=p().getProperty(KEY);return raw?JSON.parse(raw):null;}
function save(s){p().setProperty(KEY,JSON.stringify(s));}
function valid(){return C.confirmedREST===true&&[C.list,C.task,C.marker].every(x=>typeof x==='string'&&x.length>0)&&C.list!=='@default'&&C.marker.startsWith('GTD-CLOUD-TEST-')&&['https://tasks.googleapis.com','https://www.googleapis.com'].some(host=>C.selfLink===host+'/tasks/v1/lists/'+encodeURIComponent(C.list)+'/tasks/'+encodeURIComponent(C.task));}
function withLock(fn){const l=LockService.getScriptLock();if(!l.tryLock(1000))return;try{return fn();}finally{l.releaseLock();}}
function startPilot(){return withLock(()=>{
 if(!valid()||load()||ScriptApp.getProjectTriggers().length)throw Error('PILOT_PRECHECK_HOLD');
 const s={state:'INSTALLING',uid:null,started:Date.now(),expires:Date.now()+TTL,binding:JSON.stringify(C),n:0,last:null,etag:null,receipts:[]};
 save(s);
 try{const t=ScriptApp.newTrigger(HANDLER).timeBased().everyMinutes(15).create();s.uid=t.getUniqueId();s.state='READY';save(s);}
 catch(_){throw Error('INSTALL_OUTCOME_UNKNOWN_HOLD');}
});}
function ownTrigger(s,t){return t.getUniqueId()===s.uid&&t.getHandlerFunction()===HANDLER;}
function cleanupHold(s,code){if(!s.observationResult)s.observationResult=code;s.state='HOLD_CLEANUP';s.triggerAbsent=false;save(s);throw Error('VERIFY_TRIGGER_STOP_REQUIRED');}
function halt(s,code){if(s.triggerAbsent===true)return;
 if(!s.observationResult)s.observationResult=code;s.state=s.observationResult;save(s);
 if(!s.uid){cleanupHold(s,code);return;}
 try{const ts=ScriptApp.getProjectTriggers();
  if(ts.length===1&&ownTrigger(s,ts[0]))ScriptApp.deleteTrigger(ts[0]);
  else if(ts.length!==0)throw Error('UNEXPECTED_TRIGGER_SET');
  if(ScriptApp.getProjectTriggers().length!==0)throw Error('CLEANUP_UNVERIFIED');
 }catch(_){cleanupHold(s,code);return;}
 s.triggerAbsent=true;save(s);
}
function stopPilot(){return withLock(()=>{const s=load();if(s)halt(s,'STOPPED');});}
function pilotTick(e){return withLock(()=>{
 const s=load();if(!s||!e||String(e.triggerUid)!==s.uid)return;
 if(!valid()||s.binding!==JSON.stringify(C)){halt(s,'HOLD_BINDING_CHANGED');return;}
 if(s.state!=='READY'){halt(s,s.state==='READING'?'HOLD_PREVIOUS_STATE':s.state);return;}
 let ts;try{ts=ScriptApp.getProjectTriggers();}catch(_){halt(s,'HOLD_TRIGGER_READ');return;}
 if(ts.length!==1||!ownTrigger(s,ts[0])){cleanupHold(s,'HOLD_TRIGGER_SET');return;}
 if(Date.now()>=s.expires||s.n>=MAX){halt(s,'EXPIRED');return;}
 s.n++;let at=new Date().toISOString();
 if(s.n===2){s.receipts.push({n:s.n,at,kind:'SKIPPED_BUSINESS',gets:0,proposals:0});save(s);return;}
 s.state='READING';save(s);let t;
 try{t=Tasks.Tasks.get(C.list,C.task,{fields:'kind,id,selfLink,notes,status,etag,deleted,hidden'});}
 catch(_){halt(s,'HOLD_GET_UNKNOWN');return;}
 const reasonCodes=[];
 if(!t)reasonCodes.push('RESPONSE_ABSENT');
 else{
  if(t.kind!=='tasks#task')reasonCodes.push('KIND_MISMATCH');
  if(t.selfLink!==C.selfLink)reasonCodes.push('SELFLINK_MISMATCH');
  if(t.id!==C.task)reasonCodes.push('ID_MISMATCH');
  if(t.notes!==C.marker)reasonCodes.push('MARKER_MISMATCH');
  if(t.deleted)reasonCodes.push('DELETED_TRUTHY');
  if(t.hidden&&!(t.hidden===true&&t.status==='completed'))reasonCodes.push('HIDDEN_TRUTHY');
  if(!['needsAction','completed'].includes(t.status))reasonCodes.push('STATUS_INVALID');
  if(typeof t.etag!=='string'||!t.etag)reasonCodes.push('ETAG_INVALID');
 }
 if(reasonCodes.length){s.receipts.push({n:s.n,at,kind:'IDENTITY_OR_STATE_REJECTED',gets:1,proposals:0,reasonCodes});halt(s,'HOLD_IDENTITY_OR_STATE');return;}
 if(s.n===1&&t.status!=='needsAction'){halt(s,'HOLD_BASELINE_STATUS');return;}
 const changed=s.last!==null&&s.last!==t.status;
 if(changed&&s.etag===t.etag){halt(s,'HOLD_VERSION_INCONSISTENT');return;}
 s.receipts.push({n:s.n,at,kind:s.last===null?'BASELINE':changed?(s.n===3&&t.status==='completed'?'STATUS_PROPOSAL':'UNEXPECTED_DELTA'):'NO_CHANGE',gets:1,proposals:changed&&s.n===3&&t.status==='completed'?1:0,etagChanged:s.etag!==null&&s.etag!==t.etag});
 s.last=t.status;s.etag=t.etag;s.state='READY';
 if(s.n===MAX)halt(s,s.receipts[2].kind==='STATUS_PROPOSAL'&&s.receipts[3].kind==='NO_CHANGE'?'COMPLETE_OBSERVED':'COMPLETE_INSUFFICIENT');else save(s);
});}
function reportPilot(){const s=load();return s?{state:s.state,observationResult:s.observationResult??null,receipts:s.receipts,triggerAbsent:s.triggerAbsent===true}:null;}
