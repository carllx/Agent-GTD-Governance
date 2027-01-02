// GTD-02 Calendar 捕获入口：纯合成候选；无网络、无写入、无真实数据。
// 复用 3dccc1ef 的复合身份、持久提交之前收据与精确读回原则。
// Notion 待分析行仅为原事件关联，不是第二份可编辑日历，不生成 Tasks。
// 真实宿主需另证权限、全集完整性、边界、持久化/CAS、单写者及用户授权。
const text=x=>typeof x==='string'&&x.length>0&&x===x.trim()&&!/[\u0000-\u001f\u007f]/.test(x);
const id=x=>text(x)&&!/^[@~]/.test(x);
const whole=x=>x&&typeof x==='object'&&!Array.isArray(x);
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(Date.parse(x)).toISOString().slice(0,10)===x;
const instant=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d\d:\d\d:\d\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d)$/.test(x)&&date(x.slice(0,10))&&Number.isFinite(Date.parse(x));
const copy=x=>JSON.parse(JSON.stringify(x));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const out=(state,extra={})=>({state,willWrite:false,createTasks:false,writeCalendar:false,retry:false,...extra});
function eventKey(e){
 if(!e||!id(e.account)||!id(e.calendarId)||!id(e.eventId)||!['single','instance'].includes(e.kind))return null;
 if(e.kind==='single'){if(e.occurrence!==null||e.seriesId!==null)return null;}
 else if(!id(e.seriesId)||!(date(e.occurrence)||instant(e.occurrence)))return null;
 // Original occurrence 身份，与用户改期后的 start 分离；时区表达归一但全天日期不变。
 const occ=e.kind==='instance'?(date(e.occurrence)?'D:'+e.occurrence:'T:'+new Date(e.occurrence).toISOString()):null;
 return JSON.stringify(['google-calendar-event',e.account,e.calendarId,e.eventId,e.seriesId,occ]);
}
function occurrenceFamily(e){
 const k=eventKey(e);if(!k||e.kind!=='instance')return null;
 const bits=JSON.parse(k);return JSON.stringify([bits[1],bits[2],bits[4],bits[5]]);
}
function range(e){
 if(e.allDay===true&&date(e.start)&&date(e.end)&&e.start<e.end)return [e.start,e.end,'all-day-exclusive-end'];
 if(e.allDay===false&&instant(e.start)&&instant(e.end)&&Date.parse(e.start)<Date.parse(e.end))return [new Date(e.start).toISOString(),new Date(e.end).toISOString(),'timed'];
 return null;
}
const ref=e=>e.taskRef===null?null:(whole(e.taskRef)&&e.taskRef.verified===true&&id(e.taskRef.account)&&id(e.taskRef.listId)&&id(e.taskRef.taskId)?['google-tasks-rest',e.taskRef.account,e.taskRef.listId,e.taskRef.taskId]:false);
function observation(e,p){
 const k=eventKey(e);if(!k||!id(e.version)||!p.calendars.includes(e.calendarId)||e.account!==p.account)return out('IDENTITY_OR_SCOPE_HOLD');
 if(e.lifecycle==='cancelled'||e.lifecycle==='deleted')return out('TERMINAL_REVIEW_NO_RECREATE');
 if(e.lifecycle!=='active'||e.type!=='default'||!range(e))return out('TYPE_OR_TIME_HOLD');
 const t=ref(e);if(t===false)return out('TASK_ID_UNVERIFIED_HOLD');
 // Existing Tasks identity optional; no semantic match by title.
 if(t&&t[1]!==p.tasksAccount)return out('TASK_SCOPE_HOLD');
 if(e.createdInAuthorizedDiscoveryWindow!==true)return out('OUTSIDE_OR_UNKNOWN_CAPTURE_WINDOW_HOLD');
 if(!['default','public','private','confidential'].includes(e.visibility))return out('PRIVACY_UNKNOWN_HOLD');
 if(e.due!==null)return out('DUE_NOT_INFERRED_HOLD');
 // A private title/description must never be copied implicitly; even public event title omitted without explicit allowlist.
 const safeTitle=p.allowTitleProjection===true&&['default','public'].includes(e.visibility)&&e.sensitive!==true&&text(e.title)?e.title:'日历事项（待分析）';
 return out('ELIGIBLE',{key:k,projection:[safeTitle,...range(e),null,null,null,t],family:occurrenceFamily(e)});
}
function trusted(p){
 return p&&id(p.account)&&id(p.notionScope)&&id(p.notionContainer)&&Array.isArray(p.calendars)&&p.calendars.length>0&&p.calendars.every(id)&&p.complete===true&&p.pageChainVerified===true&&p.scopeVerified===true&&p.explicitAuthority===true&&p.singleWriter===true&&p.durableReceipt===true&&p.currentApproval===true;
}
function validLedger(l,p){
 if(!Array.isArray(l))return false;const keys=new Set(),ops=new Set(),targets=new Set();
 for(const r of l){
  if(!whole(r)||!text(r.key)||!id(r.op)||!id(r.version)||!Array.isArray(r.projection)||r.projection.length!==8||!text(r.projection[0])||!r.projection.slice(4,7).every(x=>x===null)||!(r.projection[7]===null||Array.isArray(r.projection[7])&&r.projection[7].length===4&&r.projection[7][0]==='google-tasks-rest'&&r.projection[7].slice(1).every(id))||!['SUBMITTED','UNKNOWN_HOLD','ACKED','STAGED','CALENDAR_ONLY','MANAGED'].includes(r.stage)||r.notionScope!==p.notionScope||r.notionContainer!==p.notionContainer||keys.has(r.key)||ops.has(r.op))return false;
  let bits;try{bits=JSON.parse(r.key);}catch{return false;}if(!Array.isArray(bits)||bits.length!==6||bits[0]!=='google-calendar-event'||bits[1]!==p.account||!p.calendars.includes(bits[2])||!id(bits[3]))return false;
  if(['STAGED','CALENDAR_ONLY','MANAGED'].includes(r.stage)&&!id(r.targetVersion))return false;
  if(['SUBMITTED','UNKNOWN_HOLD','ACKED'].includes(r.stage)&&r.targetVersion!==undefined)return false;
  if(['ACKED','STAGED','CALENDAR_ONLY','MANAGED'].includes(r.stage)){if(!id(r.target)||targets.has(r.target))return false;targets.add(r.target);}
  else if(r.target!==null)return false;
  keys.add(r.key);ops.add(r.op);
 }
 return true;
}
function discover(events,ledger,p){
 if(!trusted(p)||!Array.isArray(events)||!validLedger(ledger,p))return out('PREFLIGHT_HOLD');
 const seen=new Set(),families=new Map(),taskIds=new Set(),proposals=[];
 const opaqueEvents=new Map();
 // Duplicate event rows and moved/duplicated occurrence aliases block before any proposals.
 for(const e of events){const k=eventKey(e);if(!k||seen.has(k))return out('BATCH_IDENTITY_HOLD');seen.add(k);const opaque=JSON.stringify([e.account,e.eventId]);if(opaqueEvents.has(opaque)&&opaqueEvents.get(opaque)!==k)return out('CROSS_CALENDAR_ALIAS_HOLD');opaqueEvents.set(opaque,k);const f=occurrenceFamily(e);if(f&&families.has(f)&&families.get(f)!==k)return out('OCCURRENCE_ALIAS_HOLD');if(f)families.set(f,k);}
 for(const r of ledger){const b=JSON.parse(r.key);const opaque=JSON.stringify([b[1],b[3]]);if(opaqueEvents.has(opaque)&&opaqueEvents.get(opaque)!==r.key)return out('CROSS_CALENDAR_ALIAS_HOLD');opaqueEvents.set(opaque,r.key);if(b[4]!==null){const f=JSON.stringify([b[1],b[2],b[4],b[5]]);if(families.has(f)&&families.get(f)!==r.key)return out('OCCURRENCE_ALIAS_HOLD');families.set(f,r.key);}}
 for(const e of events){
  const result=observation(e,p);const k=eventKey(e),old=ledger.find(r=>r.key===k);
  if(result.state!=='ELIGIBLE'){proposals.push({key:k,state:result.state});continue;}
  const tr=result.projection[7];if(tr){const tk=JSON.stringify(tr);if(taskIds.has(tk)||ledger.some(r=>r.key!==k&&same(r.projection[7],tr)))return out('TASK_BINDING_COLLISION_HOLD');taskIds.add(tk);}
  if(old){if(['SUBMITTED','UNKNOWN_HOLD','ACKED'].includes(old.stage))proposals.push({key:k,state:'RECHECK_EXISTING_RECEIPT_NO_REPLAY'});
   else if(old.version!==e.version||!same(old.projection,result.projection))proposals.push({key:k,state:'SOURCE_CHANGED_REVIEW_SAME_LINK'});
   else proposals.push({key:k,state:'HISTORY_ONLY_RECHECK_LIVE',target:old.target});continue;}
  // Source already in Calendar. A new staging row needs uniquely verified absent binding, not title equality.
  const closure=p.absentKeys?.includes(k)&&p.bindingCount?.[k]===0;
  if(!closure){proposals.push({key:k,state:'BINDING_COUNT_HOLD'});continue;}
  const operation=p.operationIds?.[k];
  if(!id(operation)||ledger.some(r=>r.op===operation)||proposals.some(r=>r.receipt?.op===operation))return out('OPERATION_ID_HOLD');
  const overlap=events.some(o=>eventKey(o)!==k&&o.lifecycle==='active'&&range(o)&&o.allDay===e.allDay&&Date.parse(e.start)<Date.parse(o.end)&&Date.parse(o.start)<Date.parse(e.end));
  proposals.push({key:k,state:'PERSIST_BEFORE_STAGE_CREATE_CANDIDATE',overlapAdvisory:overlap,receipt:{key:k,op:operation,version:e.version,stage:'SUBMITTED',target:null,projection:result.projection,notionScope:p.notionScope,notionContainer:p.notionContainer}});
 }
 return out('DISCOVERY_CANDIDATES',{proposals});
}
function acknowledge(r,wire){
 if(r?.stage!=='SUBMITTED')return out('NO_REPLAY');
 if(wire?.trusted!==true||wire.wireCount!==1||wire.op!==r.op||wire.key!==r.key||wire.notionScope!==r.notionScope||wire.notionContainer!==r.notionContainer||!id(wire.target)||!['SUCCESS','TRUSTED_COMMITTED_ID'].includes(wire.outcome))return out('UNKNOWN_HOLD',{receipt:{...r,stage:'UNKNOWN_HOLD'}});
 return out('ACK_ID_ONLY_RECHECK',{receipt:{...r,target:wire.target,stage:'ACKED'}});
}
function verify(r,read,p,ledger){
 if(!trusted(p)||!validLedger(ledger,p)||!ledger.some(x=>same(x,r))||!['ACKED','STAGED','CALENDAR_ONLY','MANAGED'].includes(r.stage)||read?.verified!==true||read.scope!==r.notionScope||read.container!==r.notionContainer||read.id!==r.target||read.key!==r.key||read.bindingCount!==1||!id(read.version)||!same(read.projection,r.projection)||read.sourceVersion!==r.version||read.active!==true||read.editableCalendarReplica!==false||r.targetVersion!==undefined&&r.targetVersion!==read.version)return out('CURRENT_MATCH_UNVERIFIED_HOLD');
 return out('CURRENT_LINK_VERIFIED',{receipt:{...r,stage:r.stage==='ACKED'?'STAGED':r.stage,targetVersion:read.version}});
}
function classify(r,decision,read,p,ledger){
 const current=verify(r,read,p,ledger);
 if(r?.stage!=='STAGED'||current.state!=='CURRENT_LINK_VERIFIED'||!id(r.targetVersion)||r.targetVersion!==read.version||decision?.confirmed!==true||decision.target!==r.target||decision.key!==r.key||decision.expectedVersion!==read.version||!['ordinary','managed'].includes(decision.value))return out('CLASSIFICATION_HOLD');
 // No delete/tombstone resurrection. Ordinary hides staging row, keeps durable association.
 return out(decision.value==='ordinary'?'CALENDAR_ONLY_CLASSIFICATION_CANDIDATE':'MANAGED_LINK_CLASSIFICATION_CANDIDATE',{receipt:{...current.receipt,stage:decision.value==='ordinary'?'CALENDAR_ONLY':'MANAGED'},removeFromPendingOnly:decision.value==='ordinary'});
}
function tests(){
 const a={account:'fixture-account',calendarId:'c1',eventId:'e1',kind:'single',seriesId:null,occurrence:null,version:'v1',lifecycle:'active',type:'default',allDay:false,start:'2030-01-01T09:00:00+08:00',end:'2030-01-01T10:00:00+08:00',visibility:'default',createdInAuthorizedDiscoveryWindow:true,title:'同名',taskRef:null,due:null};
 const b={...a,eventId:'e2'};const k=eventKey(a),kb=eventKey(b);
 const p={account:a.account,notionScope:'fixture-w',notionContainer:'fixture-db',calendars:['c1'],complete:true,pageChainVerified:true,scopeVerified:true,explicitAuthority:true,singleWriter:true,durableReceipt:true,currentApproval:true,allowTitleProjection:true,absentKeys:[k,kb],bindingCount:{[k]:0,[kb]:0},operationIds:{[k]:'op1',[kb]:'op2'}};
 const d=(es=[a],l=[],q=p)=>discover(es,l,q),first=d().proposals[0].receipt;
 const wire={trusted:true,wireCount:1,op:first.op,key:first.key,notionScope:p.notionScope,notionContainer:p.notionContainer,target:'page1',outcome:'SUCCESS'};
 const ack=acknowledge(first,wire).receipt,read={verified:true,scope:p.notionScope,container:p.notionContainer,id:'page1',key:k,bindingCount:1,version:'n1',projection:first.projection,sourceVersion:'v1',active:true,editableCalendarReplica:false};
 const staged=verify(ack,read,p,[ack]).receipt,choice={confirmed:true,target:'page1',key:k,expectedVersion:'n1',value:'ordinary'};
 const rec={...a,kind:'instance',seriesId:'s1',occurrence:'2030-01-01T09:00:00+08:00'},rec2={...rec,eventId:'e9'};
 const task={verified:true,account:'ta',listId:'tl',taskId:'t1'};
 const checks=[
 ['unmarked event staged with blank importance urgency project',()=>first.projection.slice(4,7).every(x=>x===null)&&d().proposals[0].state==='PERSIST_BEFORE_STAGE_CREATE_CANDIDATE'],
 ['same title same period different source IDs',()=>d([a,b]).proposals.length===2&&d([a,b]).proposals.every(x=>x.receipt)],
 ['duplicate source record blocks whole observed batch',()=>d([a,a]).state==='BATCH_IDENTITY_HOLD'],
 ['incomplete pagination fails closed',()=>d([a],[],{...p,pageChainVerified:false}).state==='PREFLIGHT_HOLD'],
 ['scope approval and privacy guards',()=>[d([a],[],{...p,currentApproval:false}).state,d([a],[],{...p,explicitAuthority:false}).state].every(s=>s==='PREFLIGHT_HOLD')],
 ['source terminal no recreation',()=>d([{...a,lifecycle:'cancelled'}]).proposals[0].state==='TERMINAL_REVIEW_NO_RECREATE'],
 ['special event not interpreted as action',()=>d([{...a,type:'birthday'}]).proposals[0].state==='TYPE_OR_TIME_HOLD'],
 ['overlapping intervals not duplicate identity',()=>d([a,b]).proposals.every(x=>x.state==='PERSIST_BEFORE_STAGE_CREATE_CANDIDATE'&&x.overlapAdvisory===true)],
 ['end not hard deadline',()=>d([{...a,due:'2030-01-01'}]).proposals[0].state==='DUE_NOT_INFERRED_HOLD'],
 ['private confidential minimal safe title',()=>['private','confidential'].every(visibility=>d([{...a,visibility,title:'secret',description:'secret2'}]).proposals[0].receipt.projection[0]==='日历事项（待分析）')],
 ['no description guest data copied',()=>!JSON.stringify(d([{...a,description:'private-secret',attendees:['secret@example.invalid']}])).includes('private-secret')&&!JSON.stringify(d([{...a,attendees:['secret@example.invalid']}])).includes('secret@example.invalid')],
 ['all day exclusive end distinct',()=>range({...a,allDay:true,start:'2030-01-01',end:'2030-01-02'})[2]==='all-day-exclusive-end'],
 ['invalid time or reversed interval held',()=>d([{...a,end:a.start}]).proposals[0].state==='TYPE_OR_TIME_HOLD'],
 ['series master insufficient identity',()=>d([{...rec,kind:'series'}]).state==='BATCH_IDENTITY_HOLD'],
 ['same instance moved start stable id',()=>eventKey(rec)===eventKey({...rec,start:b.end,end:'2030-01-01T11:00:00+08:00'})],
 ['same original occurrence offset normalized',()=>eventKey(rec)===eventKey({...rec,occurrence:'2030-01-01T01:00:00Z'})],
 ['duplicate occurrence alias held',()=>d([rec,rec2]).state==='OCCURRENCE_ALIAS_HOLD'],
 ['same physical id new calendar distinct key',()=>eventKey(a)!==eventKey({...a,calendarId:'c2'})],
 ['same opaque id across calendars holds possible alias',()=>d([a,{...a,calendarId:'c2'}],[],{...p,calendars:['c1','c2']}).state==='CROSS_CALENDAR_ALIAS_HOLD'],
 ['outside authorized creation window held',()=>d([{...a,createdInAuthorizedDiscoveryWindow:false}]).proposals[0].state==='OUTSIDE_OR_UNKNOWN_CAPTURE_WINDOW_HOLD'],
 ['task ref optional no auto create',()=>!d().createTasks&&ref(a)===null],
 ['task ref exact verified required',()=>d([{...a,taskRef:{...task,verified:false}}]).proposals[0].state==='TASK_ID_UNVERIFIED_HOLD'],
 ['tasks scope constrained and duplicate link held',()=>d([{...a,taskRef:task},{...b,taskRef:task}],[],{...p,tasksAccount:'ta'}).state==='TASK_BINDING_COLLISION_HOLD'],
 ['known receipt repeated discovery no replay',()=>d([a],copy([first])).proposals[0].state==='RECHECK_EXISTING_RECEIPT_NO_REPLAY'],
 ['unknown write no ID not repaired by title',()=>{const u=acknowledge(first,{outcome:'TIMEOUT'}).receipt;return d([a],[u]).proposals[0].state==='RECHECK_EXISTING_RECEIPT_NO_REPLAY'&&verify(u,read,p,[u]).state==='CURRENT_MATCH_UNVERIFIED_HOLD'}],
 ['wrong returned identity held',()=>acknowledge(first,{...wire,key:kb}).state==='UNKNOWN_HOLD'],
 ['trusted wire still requires exact read',()=>verify(ack,{...read,id:'other'},p,[ack]).state==='CURRENT_MATCH_UNVERIFIED_HOLD'],
 ['duplicate binding not accepted',()=>verify(ack,{...read,bindingCount:2},p,[ack]).state==='CURRENT_MATCH_UNVERIFIED_HOLD'],
 ['editable calendar replica refused',()=>verify(ack,{...read,editableCalendarReplica:true},p,[ack]).state==='CURRENT_MATCH_UNVERIFIED_HOLD'],
 ['exact verified staging receipt',()=>staged.stage==='STAGED'],
 ['stale target version not current match',()=>verify(staged,{...read,version:'n2'},p,[staged]).state==='CURRENT_MATCH_UNVERIFIED_HOLD'],
 ['repeat verified source requires target live recheck',()=>d([a],[staged]).proposals[0].state==='HISTORY_ONLY_RECHECK_LIVE'],
 ['calendar change same link no new row',()=>d([{...a,version:'v2'}],[staged]).proposals[0].state==='SOURCE_CHANGED_REVIEW_SAME_LINK'],
 ['ordinary decision retains link no tasks or calendar changes',()=>{const v=classify(staged,choice,read,p,[staged]);return v.receipt.stage==='CALENDAR_ONLY'&&v.removeFromPendingOnly&&!v.createTasks&&!v.writeCalendar}],
 ['ordinary replay no new row',()=>d([a],[classify(staged,choice,read,p,[staged]).receipt]).proposals[0].state==='HISTORY_ONLY_RECHECK_LIVE'],
 ['managed user choice same existing link',()=>classify(staged,{...choice,value:'managed'},read,p,[staged]).receipt.stage==='MANAGED'],
 ['old or missing approval cannot classify',()=>classify(staged,{...choice,expectedVersion:'old'},read,p,[staged]).state==='CLASSIFICATION_HOLD'&&classify(staged,{...choice,confirmed:false},read,p,[staged]).state==='CLASSIFICATION_HOLD'],
 ['missing binding coverage even zero omitted held',()=>d([a],[],{...p,absentKeys:[]}).proposals[0].state==='BINDING_COUNT_HOLD'],
 ['malformed persisted receipts fail closed',()=>d([a],[{...first,projection:[]}]).state==='PREFLIGHT_HOLD'&&d([a],[{...staged,targetVersion:undefined}]).state==='PREFLIGHT_HOLD'],
 ['duplicate operation ids blocks batch',()=>d([a,b],[],{...p,operationIds:{[k]:'same',[kb]:'same'}}).state==='OPERATION_ID_HOLD'],
 ['no inferred deletion on absent source in complete read',()=>d([], [staged]).proposals.length===0],
 ['no external side effect',()=>[d(),acknowledge(first,wire),verify(ack,read,p,[ack]),classify(staged,choice,read,p,[staged])].every(x=>!x.willWrite&&!x.writeCalendar&&!x.createTasks&&!x.retry)]
 ];
 const results=checks.map(([name,f])=>({name,pass:!!f()}));console.log(JSON.stringify({passed:results.filter(x=>x.pass).length,total:results.length,results}));if(results.some(x=>!x.pass))throw Error('synthetic failure');
}
tests();