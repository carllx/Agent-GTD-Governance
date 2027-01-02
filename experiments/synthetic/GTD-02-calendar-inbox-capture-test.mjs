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
function aliasKey(e){const k=eventKey(e);if(!k||!text(e.iCalUID))return null;const b=JSON.parse(k);return JSON.stringify([b[1],e.iCalUID,b[5]]);}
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
 if(e.iCalUID!==null&&!text(e.iCalUID))return out('ICAL_UID_UNKNOWN_HOLD');
 if(e.lifecycle==='cancelled'||e.lifecycle==='deleted')return out('TERMINAL_REVIEW_NO_RECREATE');
 if(e.lifecycle!=='active'||e.type!=='default'||!range(e))return out('TYPE_OR_TIME_HOLD');
 const t=ref(e);if(t===false)return out('TASK_ID_UNVERIFIED_HOLD');
 // Existing Tasks identity optional; no semantic match by title.
 if(t&&t[1]!==p.tasksAccount)return out('TASK_SCOPE_HOLD');
 if(e.createdInAuthorizedDiscoveryWindow!==true)return out('OUTSIDE_OR_UNKNOWN_CAPTURE_WINDOW_HOLD');
 if(!['default','public','private','confidential'].includes(e.visibility))return out('PRIVACY_UNKNOWN_HOLD');
 if(e.due!==null)return out('DUE_NOT_INFERRED_HOLD');
 // A private title/description must never be copied implicitly; even public event title omitted without explicit allowlist.
 const safeTitle=p.allowTitleProjection===true&&['default','public'].includes(e.visibility)&&e.sensitive===false&&text(e.title)?e.title:'日历事项（待分析）';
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
  if(r.icalAlias!==null){let ab;try{ab=JSON.parse(r.icalAlias);}catch{return false;}if(!Array.isArray(ab)||ab.length!==3||ab[0]!==bits[1]||!text(ab[1])||ab[2]!==bits[5])return false;}
  const u=r.unified?.intent;if((r.stage==='SUBMITTED'&&r.unified?.stage!=='SUBMITTED')||(r.stage==='UNKNOWN_HOLD'&&r.unified?.stage!=='UNKNOWN_HOLD')||(['ACKED','STAGED','CALENDAR_ONLY','MANAGED'].includes(r.stage)&&(r.unified?.stage!=='ACKED'||r.unified?.id!==r.target))||!u||u.calendarIdentity!==r.key||u.opId!==r.op||u.sourceScope!==p.account||u.targetScope!==r.notionScope||u.targetContainer!==r.notionContainer||!id(u.generation)||u.occurrence!==bits[5]||!same(u.source,['google-calendar-event',bits[2],bits[3]])||!same(u.fullProjection,r.projection)||u.fingerprint!==JSON.stringify([r.key,u.generation,r.projection]))return false;
  if(['STAGED','CALENDAR_ONLY','MANAGED'].includes(r.stage)&&!id(r.targetVersion))return false;
  if(['SUBMITTED','UNKNOWN_HOLD','ACKED'].includes(r.stage)&&r.targetVersion!==undefined)return false;
  if(['ACKED','STAGED','CALENDAR_ONLY','MANAGED'].includes(r.stage)){if(!id(r.target)||targets.has(r.target))return false;targets.add(r.target);}
  else if(r.target!==null)return false;
  keys.add(r.key);ops.add(r.op);
 }
 return true;
}
// 3-tuple 既有收据门只负责唯一创建候选。显式代次+occurrence 映射绑定完整私有投影；不直接写。
function adapter(e,k,projection,p,op){
 const g=p.generations?.[k];if(!g||g.key!==k||!id(g.generation)||g.occurrence!==JSON.parse(k)[5])return null;
 return {sourceScope:e.account,targetScope:p.notionScope,source:['google-calendar-event',e.calendarId,e.eventId],generation:g.generation,occurrence:g.occurrence,sourceVersion:e.version,targetContainer:p.notionContainer,fingerprint:JSON.stringify([k,g.generation,projection]),desired:[projection[0],null],kind:'managed-action',explicit:true,opId:op,stagingOnly:true,calendarIdentity:k,fullProjection:projection};
}
function sourceProjection(p){return Array.isArray(p)&&p.length===8?[...p.slice(0,4),p[7]]:null;}
function userFields(p){return Array.isArray(p)&&p.length===8&&[null,'重要','不重要'].includes(p[4])&&[null,'紧急','不紧急'].includes(p[5])&&(p[6]===null||id(p[6]));}
function currentSource(r,read){return read?.currentSource?.verified===true&&read.currentSource.key===r.key&&read.currentSource.version===r.version&&read.currentSource.active===true;}
function discover(events,ledger,p){
 if(!trusted(p)||!Array.isArray(events)||!validLedger(ledger,p))return out('PREFLIGHT_HOLD');
 const seen=new Set(),families=new Map(),taskIds=new Set(),proposals=[];
 const aliases=new Map();
 for(const e of events){const k=aliasKey(e);if(k){const other=aliases.get(k);if(other&&other!==eventKey(e))return out('ICAL_UID_OCCURRENCE_ALIAS_HOLD');aliases.set(k,eventKey(e));}}
 for(const r of ledger){if(r.icalAlias!==null){if(!text(r.icalAlias))return out('LEDGER_ICAL_UID_HOLD');const other=aliases.get(r.icalAlias);if(other&&other!==r.key)return out('ICAL_UID_OCCURRENCE_ALIAS_HOLD');aliases.set(r.icalAlias,r.key);}}
 const opaqueEvents=new Map();
 // Duplicate event rows and moved/duplicated occurrence aliases block before any proposals.
 for(const e of events){const k=eventKey(e);if(!k||seen.has(k))return out('BATCH_IDENTITY_HOLD');seen.add(k);const opaque=JSON.stringify([e.account,e.eventId]);if(opaqueEvents.has(opaque)&&opaqueEvents.get(opaque)!==k)return out('CROSS_CALENDAR_ALIAS_HOLD');opaqueEvents.set(opaque,k);const f=occurrenceFamily(e);if(f&&families.has(f)&&families.get(f)!==k)return out('OCCURRENCE_ALIAS_HOLD');if(f)families.set(f,k);}
 for(const r of ledger){const b=JSON.parse(r.key);const opaque=JSON.stringify([b[1],b[3]]);if(opaqueEvents.has(opaque)&&opaqueEvents.get(opaque)!==r.key)return out('CROSS_CALENDAR_ALIAS_HOLD');opaqueEvents.set(opaque,r.key);if(b[4]!==null){const f=JSON.stringify([b[1],b[2],b[4],b[5]]);if(families.has(f)&&families.get(f)!==r.key)return out('OCCURRENCE_ALIAS_HOLD');families.set(f,r.key);}}
 for(const e of events){
  const result=observation(e,p);const k=eventKey(e),old=ledger.find(r=>r.key===k);
  if(result.state!=='ELIGIBLE'){proposals.push({key:k,state:result.state});continue;}
  const tr=result.projection[7];if(tr){const tk=JSON.stringify(tr);if(taskIds.has(tk)||ledger.some(r=>r.key!==k&&same(r.projection[7],tr)))return out('TASK_BINDING_COLLISION_HOLD');taskIds.add(tk);}
  if(old){if(old.icalAlias!==aliasKey(e)){proposals.push({key:k,state:'ICAL_UID_DRIFT_HOLD'});continue;}if(['SUBMITTED','UNKNOWN_HOLD','ACKED'].includes(old.stage))proposals.push({key:k,state:'RECHECK_EXISTING_RECEIPT_NO_REPLAY'});
   else if(old.version!==e.version||!same(old.projection,result.projection))proposals.push({key:k,state:'SOURCE_CHANGED_REVIEW_SAME_LINK'});
   else proposals.push({key:k,state:'HISTORY_ONLY_RECHECK_LIVE',target:old.target});continue;}
  // Source already in Calendar. A new staging row needs uniquely verified absent binding, not title equality.
  const closure=p.absentKeys?.includes(k)&&p.bindingCount?.[k]===0;
  if(tr){const ix=p.taskIndex?.[JSON.stringify(tr)];if(!ix||ix.complete!==true||ix.verified!==true||!Number.isSafeInteger(ix.count)||ix.count<0||ix.count>1){proposals.push({key:k,state:'TASK_INDEX_HOLD'});continue;}if(ix.count===1){if(!id(ix.notionId)||ix.claimedBy!==p.writer||!id(p.writer)||ix.sourceKey!==JSON.stringify(tr)||ix.scope!==p.notionScope||ix.container!==p.notionContainer||!id(ix.version)){proposals.push({key:k,state:'TASK_LINK_CLAIM_HOLD'});continue;}proposals.push({key:k,state:'LINK_EXISTING_NOTION_CANDIDATE',target:ix.notionId,version:ix.version});continue;}}
  if(!closure){proposals.push({key:k,state:'BINDING_COUNT_HOLD'});continue;}
  const operation=p.operationIds?.[k];
  if(!id(operation)||ledger.some(r=>r.op===operation)||proposals.some(r=>r.receipt?.op===operation))return out('OPERATION_ID_HOLD');
  const overlap=events.some(o=>eventKey(o)!==k&&o.lifecycle==='active'&&range(o)&&o.allDay===e.allDay&&Date.parse(e.start)<Date.parse(o.end)&&Date.parse(o.start)<Date.parse(e.end));
  const request=adapter(e,k,result.projection,p,operation);if(!request||typeof p.prepareUnified!=='function'){proposals.push({key:k,state:'UNIFIED_GATE_OR_MAPPING_HOLD'});continue;}
  const g=p.prepareUnified(request);if(g?.state!=='PERSIST_BEFORE_SEND_CANDIDATE'||g.willWrite!==false||!same(g.receipt?.intent,request)||g.receipt?.stage!=='SUBMITTED'){proposals.push({key:k,state:'UNIFIED_GATE_HOLD'});continue;}
  proposals.push({key:k,state:'PERSIST_BEFORE_STAGE_CREATE_CANDIDATE',overlapAdvisory:overlap,receipt:{key:k,op:operation,version:e.version,stage:'SUBMITTED',target:null,icalAlias:aliasKey(e),projection:result.projection,notionScope:p.notionScope,notionContainer:p.notionContainer,unified:g.receipt}});
 }
 return out('DISCOVERY_CANDIDATES',{proposals});
}
function acknowledge(r,wire,respondUnified){
 if(r?.stage!=='SUBMITTED')return out('NO_REPLAY');
 if(wire?.trusted!==true||wire.wireCount!==1||wire.op!==r.op||wire.key!==r.key||wire.notionScope!==r.notionScope||wire.notionContainer!==r.notionContainer||!id(wire.target)||!['SUCCESS','TRUSTED_COMMITTED_ID'].includes(wire.outcome))return out('UNKNOWN_HOLD',{receipt:{...r,stage:'UNKNOWN_HOLD',unified:{...r.unified,stage:'UNKNOWN_HOLD'}}});
 if(typeof respondUnified!=='function')return out('UNIFIED_RESPONSE_HOLD');
 const a=respondUnified(r.unified,wire.unified);if(a?.state!=='ACK_ID_RECHECK'||a.receipt?.stage!=='ACKED'||a.receipt.id!==wire.target||!same(a.receipt.intent,r.unified.intent))return out('UNKNOWN_HOLD',{receipt:{...r,stage:'UNKNOWN_HOLD',unified:{...r.unified,stage:'UNKNOWN_HOLD'}}});
 return out('ACK_ID_ONLY_RECHECK',{receipt:{...r,target:wire.target,stage:'ACKED',unified:a.receipt}});
}
function verify(r,read,p,ledger){
 if(!trusted(p)||!validLedger(ledger,p)||!ledger.some(x=>same(x,r))||!['ACKED','STAGED','CALENDAR_ONLY','MANAGED'].includes(r.stage)||read?.verified!==true||read.scope!==r.notionScope||read.container!==r.notionContainer||read.id!==r.target||read.key!==r.key||read.bindingCount!==1||!id(read.version)||!userFields(read.projection)||!same(sourceProjection(read.projection),sourceProjection(r.projection))||!currentSource(r,read)||read.sourceVersion!==r.version||read.active!==true||read.editableCalendarReplica!==false||r.targetVersion!==undefined&&r.targetVersion!==read.version)return out('CURRENT_MATCH_UNVERIFIED_HOLD');
 return out('CURRENT_LINK_VERIFIED',{receipt:{...r,stage:r.stage==='ACKED'?'STAGED':r.stage,targetVersion:read.version,userProjection:read.projection.slice(4,7)}});
}
function observeUserFields(r,read,p,ledger){
 if(r?.stage!=='STAGED'||!trusted(p)||!validLedger(ledger,p)||!ledger.some(x=>same(x,r))||!id(r.targetVersion)||!id(read?.version)||read.version===r.targetVersion||read.classification!==null||!userFields(read.projection)||same(read.projection.slice(4,7),r.userProjection))return out('USER_EDIT_REVIEW_HOLD');
 const next={...r,targetVersion:read.version,userProjection:read.projection.slice(4,7)};const v=verify(next,read,p,ledger.map(x=>same(x,r)?next:x));
 return v.state==='CURRENT_LINK_VERIFIED'?out('USER_FIELDS_OBSERVED_PRESERVED',{receipt:v.receipt}):out('USER_EDIT_REVIEW_HOLD');
}
function classify(r,decision,read,p,ledger){
 const current=verify(r,read,p,ledger);
 if(r?.stage!=='STAGED'||current.state!=='CURRENT_LINK_VERIFIED'||!id(r.targetVersion)||r.targetVersion!==read.version||decision?.confirmed!==true||decision.target!==r.target||decision.key!==r.key||decision.expectedVersion!==read.version||!['ordinary','managed'].includes(decision.value))return out('CLASSIFICATION_HOLD');
 // No delete/tombstone resurrection. Ordinary hides staging row, keeps durable association.
 return out('CLASSIFICATION_WRITE_CANDIDATE',{intent:{approved:true,key:r.key,target:r.target,expectedVersion:read.version,expectedSourceVersion:r.version,value:decision.value,userFields:read.projection.slice(4,7)},removeFromPendingOnly:false});
}
// 仅精确新读回证实分类完成；旧候选/版本/错误对象不可当成已退出。
function verifyClassification(r,intent,read,p,ledger){
 const before=ledger.find(x=>same(x,r));if(!trusted(p)||!validLedger(ledger,p)||!before||r.stage!=='STAGED'||!intent||intent.approved!==true||intent.key!==r.key||intent.target!==r.target||intent.expectedVersion!==r.targetVersion||intent.expectedSourceVersion!==r.version||!['ordinary','managed'].includes(intent.value)||!id(read?.version)||read.version===intent.expectedVersion||read.classification!==intent.value||!same(read.projection?.slice(4,7),intent.userFields))return out('CLASSIFICATION_READBACK_HOLD');
 // Exact new version only allowed by the explicit classification transition.
 const next={...r,targetVersion:read.version};const verified=verify(next,read,p,ledger.map(x=>same(x,r)?next:x));
 if(verified.state!=='CURRENT_LINK_VERIFIED')return out('CLASSIFICATION_READBACK_HOLD');
 return out('CLASSIFICATION_VERIFIED',{receipt:{...verified.receipt,userProjection:read.projection.slice(4,7),stage:intent.value==='ordinary'?'CALENDAR_ONLY':'MANAGED'},removeFromPendingOnly:intent.value==='ordinary'});
}
function tests(){
 const a={account:'fixture-account',calendarId:'c1',eventId:'e1',iCalUID:'fixture-ical-1',kind:'single',seriesId:null,occurrence:null,version:'v1',lifecycle:'active',type:'default',allDay:false,start:'2030-01-01T09:00:00+08:00',end:'2030-01-01T10:00:00+08:00',visibility:'default',createdInAuthorizedDiscoveryWindow:true,sensitive:false,title:'同名',taskRef:null,due:null};
 const b={...a,eventId:'e2',iCalUID:'fixture-ical-2'};const k=eventKey(a),kb=eventKey(b);
 const p={account:a.account,notionScope:'fixture-w',notionContainer:'fixture-db',calendars:['c1'],complete:true,pageChainVerified:true,scopeVerified:true,explicitAuthority:true,singleWriter:true,durableReceipt:true,currentApproval:true,allowTitleProjection:true,absentKeys:[k,kb],bindingCount:{[k]:0,[kb]:0},operationIds:{[k]:'op1',[kb]:'op2'},generations:{[k]:{key:k,generation:'g1',occurrence:null},[kb]:{key:kb,generation:'g1',occurrence:null}},prepareUnified:request=>({state:'PERSIST_BEFORE_SEND_CANDIDATE',willWrite:false,receipt:{intent:request,stage:'SUBMITTED'}})};
 const d=(es=[a],l=[],q=p)=>discover(es,l,q),first=d().proposals[0].receipt;
 const wire={trusted:true,wireCount:1,op:first.op,key:first.key,notionScope:p.notionScope,notionContainer:p.notionContainer,target:'page1',outcome:'SUCCESS',unified:{trusted:true,wireCount:1,opId:first.op,sourceScope:first.unified.intent.sourceScope,targetScope:first.unified.intent.targetScope,container:first.unified.intent.targetContainer,resultId:'page1',outcome:'SUCCESS',fingerprint:JSON.stringify([first.unified.intent.sourceScope,first.unified.intent.targetScope,first.unified.intent.source,first.unified.intent.generation,first.unified.intent.sourceVersion,first.unified.intent.targetContainer,first.unified.intent.fingerprint,first.unified.intent.desired])}};
 const respond=(r,w)=>w?.trusted===true&&w.wireCount===1?{state:'ACK_ID_RECHECK',receipt:{...r,stage:'ACKED',id:w.resultId}}:{state:'UNKNOWN_HOLD',receipt:{...r,stage:'UNKNOWN_HOLD'}};
 const ack=acknowledge(first,wire,respond).receipt,read={verified:true,scope:p.notionScope,container:p.notionContainer,id:'page1',key:k,bindingCount:1,version:'n1',projection:first.projection,sourceVersion:'v1',currentSource:{verified:true,key:k,version:'v1',active:true},active:true,editableCalendarReplica:false};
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
 ['unknown sensitivity must redact title',()=>d([{...a,sensitive:undefined}]).proposals[0].receipt.projection[0]==='日历事项（待分析）'],
 ['private confidential minimal safe title',()=>['private','confidential'].every(visibility=>d([{...a,visibility,title:'secret',description:'secret2'}]).proposals[0].receipt.projection[0]==='日历事项（待分析）')],
 ['no description guest data copied',()=>!JSON.stringify(d([{...a,description:'private-secret',attendees:['secret@example.invalid']}])).includes('private-secret')&&!JSON.stringify(d([{...a,attendees:['secret@example.invalid']}])).includes('secret@example.invalid')],
 ['all day exclusive end distinct',()=>range({...a,allDay:true,start:'2030-01-01',end:'2030-01-02'})[2]==='all-day-exclusive-end'],
 ['invalid time or reversed interval held',()=>d([{...a,end:a.start}]).proposals[0].state==='TYPE_OR_TIME_HOLD'],
 ['series master insufficient identity',()=>d([{...rec,kind:'series'}]).state==='BATCH_IDENTITY_HOLD'],
 ['same instance moved start stable id',()=>eventKey(rec)===eventKey({...rec,start:b.end,end:'2030-01-01T11:00:00+08:00'})],
 ['same original occurrence offset normalized',()=>eventKey(rec)===eventKey({...rec,occurrence:'2030-01-01T01:00:00Z'})],
 ['duplicate occurrence alias held',()=>['OCCURRENCE_ALIAS_HOLD','ICAL_UID_OCCURRENCE_ALIAS_HOLD'].includes(d([rec,rec2]).state)],
 ['same iCalUID alternate calendar and event id held',()=>d([a,{...a,calendarId:'c2',eventId:'copy'}],[],{...p,calendars:['c1','c2']}).state==='ICAL_UID_OCCURRENCE_ALIAS_HOLD'],
 ['same source identity changed iCalUID held',()=>d([{...a,iCalUID:'changed'}],[staged]).proposals[0].state==='ICAL_UID_DRIFT_HOLD'],
 ['same iCalUID prior ledger alternate event held',()=>d([{...a,calendarId:'c2',eventId:'copy'}],[first],{...p,calendars:['c1','c2']}).state==='ICAL_UID_OCCURRENCE_ALIAS_HOLD'],
 ['same iCalUID different recurrence instances not coalesced',()=>d([rec,{...rec,eventId:'other-instance',occurrence:'2030-01-02T09:00:00+08:00'}]).state==='DISCOVERY_CANDIDATES'],
 ['uid absent from unverified adapter input held',()=>d([{...a,iCalUID:undefined}]).proposals[0].state==='ICAL_UID_UNKNOWN_HOLD'],
 ['same physical id new calendar distinct key',()=>eventKey(a)!==eventKey({...a,calendarId:'c2'})],
 ['same opaque id across calendars holds possible alias',()=>['CROSS_CALENDAR_ALIAS_HOLD','ICAL_UID_OCCURRENCE_ALIAS_HOLD'].includes(d([a,{...a,calendarId:'c2'}],[],{...p,calendars:['c1','c2']}).state)],
 ['outside authorized creation window held',()=>d([{...a,createdInAuthorizedDiscoveryWindow:false}]).proposals[0].state==='OUTSIDE_OR_UNKNOWN_CAPTURE_WINDOW_HOLD'],
 ['task ref optional no auto create',()=>!d().createTasks&&ref(a)===null],
 ['task ref exact verified required',()=>d([{...a,taskRef:{...task,verified:false}}]).proposals[0].state==='TASK_ID_UNVERIFIED_HOLD'],
 ['tasks scope constrained and duplicate link held',()=>d([{...a,taskRef:task},{...b,taskRef:task}],[],{...p,tasksAccount:'ta'}).state==='TASK_BINDING_COLLISION_HOLD'],
 ['known Tasks association never duplicate create',()=>{const es=[{...a,taskRef:task}],tk=JSON.stringify(ref(es[0]));const x=d(es,[],{...p,tasksAccount:'ta',writer:'owner',taskIndex:{[tk]:{complete:true,verified:true,count:1,notionId:'existing-page',claimedBy:'owner',sourceKey:tk,scope:p.notionScope,container:p.notionContainer,version:'n-existing'}}});return x.proposals[0].state==='LINK_EXISTING_NOTION_CANDIDATE'&&x.proposals[0].target==='existing-page'&&!x.proposals[0].receipt}],
 ['known Tasks association claim absent holds',()=>{const es=[{...a,taskRef:task}],tk=JSON.stringify(ref(es[0]));return d(es,[],{...p,tasksAccount:'ta',writer:'owner',taskIndex:{[tk]:{complete:true,verified:true,count:1,notionId:'existing-page',claimedBy:'other',sourceKey:tk,scope:p.notionScope,container:p.notionContainer,version:'n-existing'}}}).proposals[0].state==='TASK_LINK_CLAIM_HOLD'}],
 ['no unified gate no staging receipt',()=>d([a],[],{...p,prepareUnified:undefined}).proposals[0].state==='UNIFIED_GATE_OR_MAPPING_HOLD'],
 ['occurrence generation mismatch rejected',()=>d([a],[],{...p,generations:{[k]:{key:k,generation:'g1',occurrence:'T:fake'}}}).proposals[0].state==='UNIFIED_GATE_OR_MAPPING_HOLD'],
 ['unified gate holds propagates zero staging receipt',()=>d([a],[],{...p,prepareUnified:()=>({state:'PREFLIGHT_HOLD',willWrite:false})}).proposals[0].state==='UNIFIED_GATE_HOLD'],
 ['known receipt repeated discovery no replay',()=>d([a],copy([first])).proposals[0].state==='RECHECK_EXISTING_RECEIPT_NO_REPLAY'],
 ['unknown write no ID not repaired by title',()=>{const u=acknowledge(first,{outcome:'TIMEOUT'}).receipt;return d([a],[u]).proposals[0].state==='RECHECK_EXISTING_RECEIPT_NO_REPLAY'&&verify(u,read,p,[u]).state==='CURRENT_MATCH_UNVERIFIED_HOLD'}],
 ['wrong returned identity held',()=>acknowledge(first,{...wire,key:kb},respond).state==='UNKNOWN_HOLD'],
 ['no unified ack cannot confirm',()=>acknowledge(first,wire).state==='UNIFIED_RESPONSE_HOLD'],
 ['trusted wire still requires exact read',()=>verify(ack,{...read,id:'other'},p,[ack]).state==='CURRENT_MATCH_UNVERIFIED_HOLD'],
 ['duplicate binding not accepted',()=>verify(ack,{...read,bindingCount:2},p,[ack]).state==='CURRENT_MATCH_UNVERIFIED_HOLD'],
 ['editable calendar replica refused',()=>verify(ack,{...read,editableCalendarReplica:true},p,[ack]).state==='CURRENT_MATCH_UNVERIFIED_HOLD'],
 ['exact verified staging receipt',()=>staged.stage==='STAGED'],
 ['stale target version not current match',()=>verify(staged,{...read,version:'n2'},p,[staged]).state==='CURRENT_MATCH_UNVERIFIED_HOLD'],
 ['repeat verified source requires target live recheck',()=>d([a],[staged]).proposals[0].state==='HISTORY_ONLY_RECHECK_LIVE'],
 ['calendar change same link no new row',()=>d([{...a,version:'v2'}],[staged]).proposals[0].state==='SOURCE_CHANGED_REVIEW_SAME_LINK'],
 ['user classifications legal and preserved after exact fresh source read',()=>{const changed={...read,version:'n2',classification:null,projection:[...read.projection.slice(0,4),'重要','紧急','project-1',read.projection[7]]};const v=observeUserFields(staged,changed,p,[staged]);return v.state==='USER_FIELDS_OBSERVED_PRESERVED'&&same(v.receipt.userProjection,['重要','紧急','project-1'])&&classify(v.receipt,{...choice,expectedVersion:'n2'},changed,p,[v.receipt]).intent.userFields[2]==='project-1'}],
 ['classification candidate stale source or classification readback stale source hold',()=>{const c=classify(staged,choice,read,p,[staged]);return classify(staged,choice,{...read,currentSource:{...read.currentSource,version:'v2'}},p,[staged]).state==='CLASSIFICATION_HOLD'&&verifyClassification(staged,c.intent,{...read,version:'n2',classification:'ordinary',currentSource:{...read.currentSource,version:'v2'}},p,[staged]).state==='CLASSIFICATION_READBACK_HOLD'}],
 ['classification candidate missing actual change cannot verify',()=>{const c=classify(staged,choice,read,p,[staged]);return verifyClassification(staged,c.intent,{...read,classification:'ordinary'},p,[staged]).state==='CLASSIFICATION_READBACK_HOLD'}],
 ['classification readback preserves user projection',()=>{const changed={...read,version:'n2',classification:null,projection:[...read.projection.slice(0,4),'重要','紧急','project-2',read.projection[7]]};const o=observeUserFields(staged,changed,p,[staged]);const c=classify(o.receipt,{...choice,expectedVersion:'n2',value:'managed'},changed,p,[o.receipt]);const v=verifyClassification(o.receipt,c.intent,{...changed,version:'n3',classification:'managed'},p,[o.receipt]);return same(v.receipt.userProjection,['重要','紧急','project-2'])}],
 ['ordinary candidate not terminal',()=>{const v=classify(staged,choice,read,p,[staged]);return v.state==='CLASSIFICATION_WRITE_CANDIDATE'&&!v.receipt&&!v.removeFromPendingOnly&&!v.createTasks&&!v.writeCalendar}],
 ['ordinary verified then replay no new row',()=>{const c=classify(staged,choice,read,p,[staged]);const v=verifyClassification(staged,c.intent,{...read,version:'n2',classification:'ordinary'},p,[staged]);return v.receipt.stage==='CALENDAR_ONLY'&&v.removeFromPendingOnly&&d([a],[v.receipt]).proposals[0].state==='HISTORY_ONLY_RECHECK_LIVE'}],
 ['managed user choice same existing link',()=>{const c=classify(staged,{...choice,value:'managed'},read,p,[staged]);return verifyClassification(staged,c.intent,{...read,version:'n2',classification:'managed'},p,[staged]).receipt.stage==='MANAGED'}],
 ['old or missing approval cannot classify',()=>classify(staged,{...choice,expectedVersion:'old'},read,p,[staged]).state==='CLASSIFICATION_HOLD'&&classify(staged,{...choice,confirmed:false},read,p,[staged]).state==='CLASSIFICATION_HOLD'],
 ['missing binding coverage even zero omitted held',()=>d([a],[],{...p,absentKeys:[]}).proposals[0].state==='BINDING_COUNT_HOLD'],
 ['unified receipt mapping corrupted holds',()=>d([a],[{...first,unified:{...first.unified,intent:{...first.unified.intent,generation:'bad'}}}]).state==='PREFLIGHT_HOLD'],
 ['malformed persisted receipts fail closed',()=>d([a],[{...first,projection:[]}]).state==='PREFLIGHT_HOLD'&&d([a],[{...staged,targetVersion:undefined}]).state==='PREFLIGHT_HOLD'],
 ['duplicate operation ids blocks batch',()=>d([a,b],[],{...p,operationIds:{[k]:'same',[kb]:'same'}}).state==='OPERATION_ID_HOLD'],
 ['no inferred deletion on absent source in complete read',()=>d([], [staged]).proposals.length===0],
 ['no external side effect',()=>[d(),acknowledge(first,wire,respond),verify(ack,read,p,[ack]),classify(staged,choice,read,p,[staged])].every(x=>!x.willWrite&&!x.writeCalendar&&!x.createTasks&&!x.retry)]
 ];
 const results=checks.map(([name,f])=>({name,pass:!!f()}));console.log(JSON.stringify({passed:results.filter(x=>x.pass).length,total:results.length,results}));if(results.some(x=>!x.pass))throw Error('synthetic failure');
}
tests();
export {eventKey, discover, acknowledge, verify, classify, verifyClassification, observeUserFields};
