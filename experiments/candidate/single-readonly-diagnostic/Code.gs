const C=Object.freeze({listTitle:'',marker:''}); // Fill ONLY independently verified new test list + marker.
const KEY='DIAG1';
function props(){return PropertiesService.getScriptProperties();}
function read(){const r=props().getProperty(KEY);return r?JSON.parse(r):null;}
function save(s){props().setProperty(KEY,JSON.stringify(s));}
function locked(f){const l=LockService.getScriptLock();if(!l.tryLock(1000))return {state:'HOLD_LOCK'};try{return f();}catch(_){return {state:'HOLD_UNKNOWN'};}finally{l.releaseLock();}}
function cfg(){return typeof C.listTitle==='string'&&C.listTitle.startsWith('GTD-DIAG-')&&typeof C.marker==='string'&&C.marker.startsWith('GTD-DIAG-');}
function linkValid(list,id,link){return ['https://tasks.googleapis.com','https://www.googleapis.com'].some(h=>link===h+'/tasks/v1/lists/'+encodeURIComponent(list)+'/tasks/'+encodeURIComponent(id));}
function safeId(x){return typeof x==='string'&&x.length>0&&x!=='@default';}
function reasons(t,b){
 const r=[];
 if(!t)return ['RESPONSE_ABSENT'];
 if(t.kind!=='tasks#task')r.push('KIND_MISMATCH');
 if(t.selfLink!==b.link)r.push('SELFLINK_MISMATCH');
 if(t.id!==b.id)r.push('ID_MISMATCH');
 if(t.notes!==C.marker)r.push('MARKER_MISMATCH');
 if(t.deleted)r.push('DELETED_TRUTHY');
 if(t.hidden)r.push('HIDDEN_TRUTHY');
 if(!['needsAction','completed'].includes(t.status))r.push('STATUS_INVALID');
 if(typeof t.etag!=='string'||!t.etag)r.push('ETAG_INVALID');
 return r;
}
function locateOnce(){return locked(()=>{
 if(!cfg()||read())return {state:'HOLD_PRECHECK'};
 let s={state:'LOCATING',config:JSON.stringify(C),receipts:[]};save(s);
 try{
  const ls=Tasks.Tasklists.list({maxResults:100,fields:'items(id,title),nextPageToken'});
  if(!ls||ls.nextPageToken!=null||!Array.isArray(ls.items))throw Error();
  const matches=ls.items.filter(x=>x&&x.title===C.listTitle);
  if(matches.length!==1||!safeId(matches[0].id))throw Error();
  const list=matches[0].id;
  const rows=Tasks.Tasks.list(list,{maxResults:2,showCompleted:true,showHidden:true,showDeleted:true,fields:'items(id,selfLink,notes),nextPageToken'});
  if(!rows||rows.nextPageToken!=null||!Array.isArray(rows.items)||rows.items.length!==1)throw Error();
  const t=rows.items[0];if(!t||!safeId(t.id)||t.notes!==C.marker||!linkValid(list,t.id,t.selfLink))throw Error();
  s.binding={list,id:t.id,link:t.selfLink};s.state='BOUND';save(s);
 }catch(_){s.state='HOLD_LOCATE';save(s);}
 return {state:s.state};
});}
function observe(expected,phase,next){return locked(()=>{
 let s=read();if(!s||!cfg()||s.config!==JSON.stringify(C)||s.state!==phase)return {state:'HOLD_PRECHECK'};
 const b=s.binding;if(!b||!safeId(b.list)||!safeId(b.id)||!linkValid(b.list,b.id,b.link))return {state:'HOLD_BINDING'};
 const at=new Date().toISOString();s.state='READING_'+phase;save(s);
 let t;try{t=Tasks.Tasks.get(b.list,b.id,{fields:'kind,id,selfLink,notes,status,etag,deleted,hidden'});}
 catch(_){s.state='HOLD_GET_UNKNOWN';s.receipts.push({phase,at,gets:null,reasonCodes:[]});save(s);return reportOf(s);}
 const r=reasons(t,b),safeIdentity=t&&t.kind==='tasks#task'&&t.id===b.id&&t.selfLink===b.link&&t.notes===C.marker&&!t.deleted;
 const statusClass=safeIdentity&&['needsAction','completed'].includes(t.status)?t.status:'UNKNOWN';
 const etagChanged=phase==='UI_VERIFIED'&&safeIdentity&&typeof t.etag==='string'&&t.etag.length>0?t.etag!==s.baselineEtag:null;
 s.receipts.push({phase,at,gets:1,reasonCodes:r,statusClass,etagChanged});
 s.state=r.length?'HOLD_IDENTITY_OR_STATE':statusClass!==expected?'HOLD_UNEXPECTED_STATUS':phase==='UI_VERIFIED'&&etagChanged!==true?'HOLD_VERSION_INCONSISTENT':next;
 if(s.state==='READY_UI_COMPLETION')s.baselineEtag=t.etag;
 save(s);return reportOf(s);
});}
function baselineOnce(){return observe('needsAction','BOUND','READY_UI_COMPLETION');}
// Call only after independent EXACT native UI completion and fresh same-item readback.
function markUiVerified(){return locked(()=>{const s=read();if(!s||s.state!=='READY_UI_COMPLETION'||s.config!==JSON.stringify(C))return {state:'HOLD_PRECHECK'};s.state='UI_VERIFIED';s.uiVerifiedAt=new Date().toISOString();save(s);return {state:s.state};});}
function afterCompletionOnce(){return observe('completed','UI_VERIFIED','COMPLETE_OBSERVED');}
function reportOf(s){return s?{state:s.state,receipts:s.receipts}:null;}
function reportDiag(){return locked(()=>reportOf(read()));}
