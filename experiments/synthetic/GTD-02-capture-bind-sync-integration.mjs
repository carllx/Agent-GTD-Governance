// GTD-02 集中合成联调入口。仅测试真实候选模块接口，不含任何生产传输、部署、账号或持久化实现。
// node GTD-02-capture-bind-sync-integration.mjs CAPTURE_FILE SYNC_FILE OLD_LEDGER_FILE
// 外部三个文件必须来自对应固定 Git 提交；不能以任意模块替代后宣称固定版本验证。
export async function integrationTest(cap,sync,legacy){
 const cp=x=>JSON.parse(JSON.stringify(x));const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const ok=(v,m)=>{if(!v)throw Error(m);};const tests=[];
 const window={start:'2031-01-04T10:00:00.000Z',end:'2031-01-04T10:30:00.000Z',tz:'UTC'};
 const moved={start:'2031-01-04T11:00:00.000Z',end:'2031-01-04T11:30:00.000Z',tz:'UTC'};
 const when='2031-01-02T09:00:00.000Z';
 const event={account:'synthetic-account',calendarId:'SYN-CAL',eventId:'SYN-E',iCalUID:'SYN-ICAL',kind:'single',seriesId:null,occurrence:null,version:'v-calendar',lifecycle:'active',type:'default',allDay:false,start:window.start,end:window.end,visibility:'default',sensitive:false,createdInAuthorizedDiscoveryWindow:true,title:'Synthetic action',taskRef:null,due:null};
 const key=cap.eventKey(event);
 const policy={account:event.account,notionScope:'synthetic-workspace',notionContainer:'SYN-DB',calendars:[event.calendarId],complete:true,pageChainVerified:true,scopeVerified:true,explicitAuthority:true,singleWriter:true,durableReceipt:true,currentApproval:true,allowTitleProjection:true,absentKeys:[key],bindingCount:{[key]:0},operationIds:{[key]:'capture-op'},generations:{[key]:{key,generation:'generation-1',occurrence:null}}};
 // One object envelope in one mock store. Capture views and sync views are projections of this same object, never separate write authorities.
 const init=()=>({scope:{key,generation:'generation-1',owner:'DOT-ONE',epoch:'SYN-EPOCH-THREE'},rev:0,claim:null,capture:null,sync:null,notionId:null,tasksId:null});
 function memory(){let objects=init();return {load:()=>cp(objects),commit(expected,next){if(expected!==objects.rev)return false;objects=cp({...next,rev:expected+1});return true;}}}
 function claim(store,owner,slot){const x=store.load();if(x.scope.owner!==owner||x.claim!==null)return false;return store.commit(x.rev,{...x,claim:{owner,slot}});}
 function release(store,owner,slot){const x=store.load();if(x.claim?.owner!==owner||x.claim?.slot!==slot)return false;return store.commit(x.rev,{...x,claim:null});}
 function update(store,owner,slot,change){const x=store.load();if(x.claim?.owner!==owner||x.claim?.slot!==slot)return false;return store.commit(x.rev,change(x));}
 function getCap(store){const e=store.load();return e.capture?[e.capture]:[];}
 function prepare(store,req){
  const unified=getCap(store).map(r=>r.unified);
  return legacy.prepare(req,unified,{sourceScope:req.sourceScope,targetScope:req.targetScope,source:req.source,targetContainer:req.targetContainer,explicitAuthority:true,singleWriter:true,scopeComplete:true,identityNoAlias:true,durableAppendAvailable:true,priorAttemptNeverSent:true,sourceVersion:req.sourceVersion,bindingCount:0});
 }
 function start(store){return cap.discover([event],getCap(store),{...policy,prepareUnified:req=>prepare(store,req)}).proposals[0];}
 const readFor=(r,patch={})=>({verified:true,scope:r.notionScope,container:r.notionContainer,id:r.target,key:r.key,bindingCount:1,version:'n1',projection:cp(r.projection),sourceVersion:r.version,currentSource:{verified:true,key:r.key,version:r.version,active:true},active:true,editableCalendarReplica:false,classification:null,...patch});
 function stage(store){
  ok(claim(store,'DOT-ONE','capture'),'exclusive capture claim');
  const first=start(store);ok(first?.receipt&&first.state==='PERSIST_BEFORE_STAGE_CREATE_CANDIDATE','unmarked discovery');
  ok(update(store,'DOT-ONE','capture',e=>({...e,capture:first.receipt})),'persist original before mock wire');
  const r=first.receipt,i=r.unified.intent;
  const wire={trusted:true,wireCount:1,op:r.op,key:r.key,notionScope:r.notionScope,notionContainer:r.notionContainer,target:'SYN-N',outcome:'SUCCESS',unified:{trusted:true,wireCount:1,opId:i.opId,sourceScope:i.sourceScope,targetScope:i.targetScope,container:i.targetContainer,resultId:'SYN-N',outcome:'SUCCESS',fingerprint:JSON.stringify([i.sourceScope,i.targetScope,i.source,i.generation,i.sourceVersion,i.targetContainer,i.fingerprint,i.desired])}};
  const ack=cap.acknowledge(r,wire,legacy.response);ok(ack.state==='ACK_ID_ONLY_RECHECK','trusted ack');
  ok(update(store,'DOT-ONE','capture',e=>({...e,capture:ack.receipt})),'persist ack');
  const staged=cap.verify(ack.receipt,readFor(ack.receipt),policy,getCap(store));ok(staged.state==='CURRENT_LINK_VERIFIED'&&staged.receipt.stage==='STAGED','exact staging readback');
  ok(update(store,'DOT-ONE','capture',e=>({...e,capture:staged.receipt,notionId:'SYN-N'})),'persist staged');
  ok(release(store,'DOT-ONE','capture'),'release capture');
  return staged.receipt;
 }
 function classification(store,value='managed'){
  ok(claim(store,'DOT-ONE','classify'),'exclusive classification claim');
  const r=store.load().capture;const selected=[...r.projection.slice(0,4),'重要','紧急','SYN-PARENT',r.projection[7]];
  const edit=readFor(r,{version:'n2',projection:selected});
  const x=cap.observeUserFields(r,edit,policy,[r]);ok(x.state==='USER_FIELDS_OBSERVED_PRESERVED','native classifications');
  ok(update(store,'DOT-ONE','classify',e=>({...e,capture:x.receipt})),'persist user fields');
  const c=cap.classify(x.receipt,{confirmed:true,key,target:r.target,expectedVersion:'n2',value},edit,policy,getCap(store));ok(c.state==='CLASSIFICATION_WRITE_CANDIDATE'&&!c.receipt,'candidate not terminal');
  const after=readFor(x.receipt,{version:'n3',classification:value,projection:selected});
  const verified=cap.verifyClassification(x.receipt,c.intent,after,policy,getCap(store));ok(verified.state==='CLASSIFICATION_VERIFIED'&&same(verified.receipt.userProjection,['重要','紧急','SYN-PARENT']),'exact new classification readback');
  ok(update(store,'DOT-ONE','classify',e=>({...e,capture:verified.receipt})),'persist classified');
  ok(release(store,'DOT-ONE','classify'),'release classify');return verified.receipt;
 }
 // Existing task association only. This adapter never creates Tasks nor rewrites Calendar/Notion identity.
 function bind(store,proof){
  const x=store.load(),r=x.capture;
  if(!r||r.stage!=='MANAGED'||!proof||proof.approval!==true||proof.sourceKey!==x.scope.key||proof.generation!==x.scope.generation||proof.notionScope!==policy.notionScope||proof.notionId!==x.notionId||proof.notionVersion!==r.targetVersion||proof.calendarVersion!==r.version||proof.tasksNamespace!=='google-tasks-rest'||proof.taskIndexComplete!==true||proof.taskBindingCount!==1||proof.taskLinkedNotionId!==x.notionId||!proof.tasksId||!proof.tasksList||proof.owner!==x.scope.owner||x.claim!==null||x.sync!==null)return 'BIND_HOLD';
  if(!claim(store,proof.owner,'bind'))return 'BIND_HOLD';
  const C={epoch:x.scope.epoch,owner:x.scope.owner,ids:{notion:[x.notionId,policy.notionContainer],tasks:[proof.tasksId,proof.tasksList],calendar:[event.eventId,event.calendarId]},linked:true};
  const baseline={epoch:C.epoch,owner:C.owner,ids:cp(C.ids),baseline:{status:{value:'active',rev:0},title:{value:event.title,rev:0},commitment:{value:window,rev:0}},receipts:[],conflictIds:[]};
  // A verified fresh common baseline is explicit evidence in this synthetic binding proof only.
  if(proof.baselineVerified!==true||!same(proof.baseline,{status:'active',title:event.title,commitment:window})||!sync.validLedger(C,baseline)){release(store,proof.owner,'bind');return 'BIND_HOLD';}
  ok(update(store,proof.owner,'bind',e=>({...e,sync:{context:C,ledger:baseline},tasksId:proof.tasksId})),'persist bound triad');
  ok(release(store,proof.owner,'bind'),'release bind');return 'BOUND_TRIAD';
 }
 function proof(store,extra={}){const r=store.load().capture;return {approval:true,sourceKey:key,generation:'generation-1',notionScope:policy.notionScope,notionId:r.target,notionVersion:r.targetVersion,calendarVersion:r.version,tasksNamespace:'google-tasks-rest',taskIndexComplete:true,taskBindingCount:1,taskLinkedNotionId:r.target,tasksId:'SYN-T',tasksList:'SYN-LIST',owner:'DOT-ONE',baselineVerified:true,baseline:{status:'active',title:event.title,commitment:window},...extra};}
 function transport(store,options={}){
  const x=store.load(),C=x.sync.context;
  const values={
   notion:{title:event.title,status:'active',commitment:window,plan:{start:'2031-01-04T09:00:00.000Z',end:'2031-01-04T09:30:00.000Z',tz:'UTC'},hardDeadline:null,importance:'important',urgency:'urgent',parent:'SYN-PARENT',dependencies:[]},
   tasks:{title:event.title,status:'active',due:null,hidden:false,deleted:false},
   calendar:{summary:event.title,window,reminders:[10],status:'confirmed',eventType:'event'}
  };
  let objects=Object.fromEntries(Object.keys(values).map(k=>[k,{kind:k,id:C.ids[k][0],container:C.ids[k][1],epoch:C.epoch,trusted:true,complete:true,version:k+'-0',readAt:when,values:cp(values[k])}])),writes=[],reads=0,ver=0;
  const io={
    read:async k=>{reads++;if(options.postReadFail&&writes.length)throw Error('unknown read');return cp(objects[k]);},
    currentPolicy:async p=>({...p,onlyWriterAttested:store.load().claim?.owner===C.owner&&store.load().claim?.slot===p.slot}),
    load:()=>store.load().sync.ledger,
    save:l=>{const c=store.load().claim;return !!c&&update(store,c.owner,c.slot,e=>({...e,sync:{...e.sync,ledger:l}}));},
    patch:async(k,ids,delta)=>{const c=store.load().claim;ok(c?.owner===C.owner&&same(ids,C.ids[k]),'single owner original ID');writes.push({k,ids:cp(ids),delta:cp(delta)});Object.assign(objects[k].values,cp(delta));objects[k].version=k+'-'+(++ver);if(k==='tasks'&&Object.hasOwn(delta,'status'))objects[k].values.hidden=delta.status==='done';if(options.unknownAck)throw Error('unknown ack after effect');return true;}
  };
  const P={epoch:C.epoch,owner:C.owner,ids:C.ids,approvalCurrent:true,unsealed:true,production:false,onlyWriterAttested:true,expires:'2031-01-02T10:00:00.000Z',now:when,maxAgeMs:120000,slot:'slot1',actualSlot:true,approved:{notion:['status','title','commitment'],tasks:['status','title'],calendar:['window']},publish:null,restoreApproved:false,restoreOriginal:null};
  return {io,C,P,writes,get reads(){return reads;},get objects(){return cp(objects);},edit(k,patch){Object.assign(objects[k].values,patch);objects[k].version=k+'-'+(++ver);}};
 }
 async function cycle(store,t,slot,overrides={}){
  if(!store.load().sync||!claim(store,t.C.owner,slot))return {state:'CLAIM_OR_BIND_HOLD',sent:0};
  try{return await sync.runCycle(t.C,{...t.P,...overrides,slot},t.io);}
  finally{ok(release(store,t.C.owner,slot),'release sync claim');}
 }
 const full=()=>{const s=memory();stage(s);classification(s);ok(bind(s,proof(s))==='BOUND_TRIAD','bound triad');return s;};
 tests.push(['unmarked discovery→stage→dual axes→managed→bound triad→sync→second slot zero repeat',async()=>{
  const s=full(),t=transport(s);const before=s.load();
  t.edit('tasks',{status:'done',hidden:true});t.edit('calendar',{window:moved});
  const a=await cycle(s,t,'slot1');ok(a.state==='VERIFIED_CYCLE'&&a.sent===1,'actual grouped runCycle one write');ok(t.writes[0].k==='notion'&&t.writes[0].ids[0]===before.notionId,'same Notion id');
  ok(same(t.writes[0].delta,{status:'done',commitment:moved})||same(t.writes[0].delta,{commitment:moved,status:'done'}),'minimal grouped patch');
  const b=await cycle(s,t,'slot2');ok(b.state==='REPLAY_ZERO'&&b.sent===0&&t.writes.length===1,'replay zero');
  ok(start(s).state==='HISTORY_ONLY_RECHECK_LIVE','capture duplicate cannot create');
 }]);
 tests.push(['unknown create receipt blocks stage and sync, even next slot',async()=>{const s=memory();ok(claim(s,'DOT-ONE','capture'),'claim');const r=start(s).receipt;ok(update(s,'DOT-ONE','capture',e=>({...e,capture:r})),'persist before dispatch');const u=cap.acknowledge(r,{outcome:'TIMEOUT'},legacy.response);ok(u.state==='UNKNOWN_HOLD','unknown');ok(update(s,'DOT-ONE','capture',e=>({...e,capture:u.receipt})),'persist unknown');release(s,'DOT-ONE','capture');ok(start(s).state==='RECHECK_EXISTING_RECEIPT_NO_REPLAY'&&!s.load().sync,'no retry no bind');}]);
 tests.push(['known Tasks existing Notion identity uses link-only, no new create gate invocation',async()=>{const tr={verified:true,account:'task-account',listId:'SYN-LIST',taskId:'SYN-T'},e={...event,taskRef:tr},tk=JSON.stringify(['google-tasks-rest',tr.account,tr.listId,tr.taskId]);let calls=0;const a=cap.discover([e],[],{...policy,tasksAccount:tr.account,writer:'DOT-ONE',taskIndex:{[tk]:{complete:true,verified:true,count:1,notionId:'SYN-N-existing',version:'n-existing',claimedBy:'DOT-ONE',sourceKey:tk,scope:policy.notionScope,container:policy.notionContainer}},prepareUnified:()=>{calls++;throw Error('never create')}});ok(a.proposals[0].state==='LINK_EXISTING_NOTION_CANDIDATE'&&a.proposals[0].target==='SYN-N-existing'&&calls===0,'retain existing target');}]);
 tests.push(['ordinary appointment never binds or creates Tasks',async()=>{const s=memory();stage(s);classification(s,'ordinary');ok(s.load().capture.stage==='CALENDAR_ONLY'&&bind(s,proof(s))==='BIND_HOLD'&&!s.load().sync,'calendar only');}]);
 tests.push(['staging only not syncable before actual classification',async()=>{const s=memory();stage(s);ok(bind(s,proof(s))==='BIND_HOLD','staged cannot bind');}]);
 tests.push(['same target identity and explicit task namespace mandatory',async()=>{const s=memory();stage(s);classification(s);for(const patch of [{taskLinkedNotionId:'other'},{tasksNamespace:'google-tasks-ui'},{calendarVersion:'older'},{taskBindingCount:2},{generation:'new'}])ok(bind(s,proof(s,patch))==='BIND_HOLD','reject mismatched link');}]);
 tests.push(['exclusive claim prevents second writer and independent stage operation',async()=>{const s=full(),t=transport(s);ok(claim(s,'DOT-ONE','other'),'first claim');ok(!claim(s,'GEMINI','slot1'),'other actor held');const a=await cycle(s,t,'slot1');ok(a.sent===0&&t.writes.length===0&&t.reads===0,'zero I/O');ok(release(s,'DOT-ONE','other'),'release original');}]);
 tests.push(['bound reverse sync from Notion status and explicit fixed commitment writes original Tasks and Calendar once each',async()=>{const s=full(),t=transport(s);t.edit('notion',{status:'done',commitment:moved});const n=t.objects.notion.values,c=t.objects.calendar;const publish={approved:true,eventId:c.id,targetVersion:c.version,targetSnapshot:c.values,sourceRiskSnapshot:{commitment:n.commitment,hardDeadline:n.hardDeadline,dependencies:n.dependencies,plan:n.plan,parent:n.parent},requestedWindow:moved,constraintsChecked:true,intent:'publish_fixed_commitment'};const a=await cycle(s,t,'slot1',{publish});ok(a.state==='VERIFIED_CYCLE'&&a.sent===2&&t.writes.map(x=>x.k).join(',')==='tasks,calendar','original targets once');ok(t.writes[0].ids[0]==='SYN-T'&&t.writes[1].ids[0]==='SYN-E'&&same(t.objects.calendar.values.window,moved),'same ids and commitment');}]);
 tests.push(['two simultaneous title edits remain conflict, independent Calendar change still syncs',async()=>{const s=full(),t=transport(s);t.edit('notion',{title:'N-change'});t.edit('tasks',{title:'T-change'});t.edit('calendar',{window:moved});const a=await cycle(s,t,'slot1');ok(a.state==='PARTIAL_OR_CONFLICT'&&a.sent===1&&a.newConflicts.length===1,'conflict');ok(t.objects.notion.values.title==='N-change'&&t.objects.tasks.values.title==='T-change'&&same(t.objects.notion.values.commitment,moved),'retain both edits');}]);
 tests.push(['unknown sync ACK persisted in common envelope; next slot never repeats',async()=>{const s=full(),t=transport(s,{unknownAck:true});t.edit('tasks',{status:'done',hidden:true});const a=await cycle(s,t,'slot1');ok(a.sent===1&&s.load().sync.ledger.receipts.length===1,'attempt stored');const b=await cycle(s,t,'slot2');ok(b.sent===0&&t.writes.length===1,'no replay');}]);
 tests.push(['postread unknown phase stored in shared envelope, no second dispatch after read recovers',async()=>{const s=full(),opts={postReadFail:true},t=transport(s,opts);t.edit('tasks',{status:'done',hidden:true});const a=await cycle(s,t,'slot1');ok(a.state==='HOLD_POSTREAD_UNKNOWN'&&a.sent===1&&s.load().sync.ledger.receipts[0].failurePhase==='POSTREAD_UNKNOWN','unknown phase persisted');opts.postReadFail=false;const b=await cycle(s,t,'slot2');ok(b.sent===0&&t.writes.length===1,'no replay after restored observation');}]);
 tests.push(['same actual slot new target version and business change do not dispatch second write',async()=>{const s=full(),t=transport(s);t.edit('tasks',{status:'done',hidden:true});const a=await cycle(s,t,'slot1');ok(a.sent===1,'first write');t.edit('tasks',{status:'active',hidden:false});const b=await cycle(s,t,'slot1');ok(b.state==='HOLD_DUPLICATE_RECEIPT'&&b.sent===0&&t.writes.length===1,'same slot held despite new version');const c=await cycle(s,t,'slot2');ok(c.state==='VERIFIED_CYCLE'&&c.sent===1&&t.writes.length===2,'new slot fresh safe');}]);
 tests.push(['parent Friday / child Saturday plan remains stable; independent risk advisory retained (fixture contract only)',async()=>{
  const s=full(),t=transport(s),parent={id:'SYN-PARENT',end:'2031-01-03T18:00:00.000Z'},childBefore=t.objects.notion.values.plan,risk={source:'fixture-contract',present:Date.parse(childBefore.end)>Date.parse(parent.end)};
  t.edit('tasks',{status:'done',hidden:true});t.edit('calendar',{window:moved});const a=await cycle(s,t,'slot1');
  ok(a.sent===1&&s.load().notionId==='SYN-N'&&t.objects.notion.values.parent===parent.id&&same(t.objects.notion.values.plan,childBefore)&&risk.present&&Date.parse(t.objects.notion.values.plan.end)>Date.parse(parent.end),'same stable hierarchy/no auto earlier/notion actual risk UI unverified');
 }]);
 tests.push(['revoked sync policy before IO and no fallback to capture',async()=>{const s=full(),t=transport(s);const a=await cycle(s,t,'slot1',{approvalCurrent:false});ok(a.sent===0&&t.reads===0&&t.writes.length===0,'revoked');ok(s.load().capture.stage==='MANAGED','no downgrade to duplicate staging');}]);
 const results=[];for(const [name,f] of tests){try{await f();results.push({name,pass:true});}catch(e){results.push({name,pass:false,error:String(e)});}}
 return {passed:results.filter(x=>x.pass).length,total:results.length,results};
}

export const FIXED_BLOBS=Object.freeze({capture:'f4746a7ff5c7626beec4b953ffead889e2cd2135',sync:'48b7abac10cbb802cb8ba85cdc16ea900a5d58ed',legacy:'2a3ce66b034e7b282374973a87beddb9c03b531a'});
// Fixed refs: capture 8acdf8f01efd3efde8ba498b27fecf01c77c08ce; sync 52c82dd9120cc70c71b53b6cf2c5e9e0f59fb2a5; legacy 3dccc1ef628f5085773fc4182adaa03a700004ec.
if(typeof process!=='undefined'&&process.argv?.[1]&&import.meta.url===(await import('node:url')).pathToFileURL(process.argv[1]).href){
 const {readFile}=await import('node:fs/promises');const {createHash}=await import('node:crypto');const {pathToFileURL}=await import('node:url');
 const paths=process.argv.slice(2);if(paths.length!==3)throw Error('Require exact local capture, sync and legacy candidates in that order');
 const blobs=await Promise.all(paths.map(x=>readFile(x)));
 const sha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 for(const [i,k] of ['capture','sync','legacy'].entries())if(sha(blobs[i])!==FIXED_BLOBS[k])throw Error('Fixed blob mismatch: '+k);
 const capture=await import(pathToFileURL(paths[0]).href);
 const worker=await import(pathToFileURL(paths[1]).href);
 // Existing legacy module does not export its two functions. Load exact hash-checked local implementation with only standalone test tail excluded.
 const legacySource=blobs[2].toString('utf8');const cut=legacySource.indexOf('function run(){');if(cut<0)throw Error('Fixed legacy entry point unavailable');
 const legacy=Function(legacySource.slice(0,cut)+'\nreturn {prepare,response};')();
 const results=await integrationTest(capture,await worker.integrationApi(),legacy);
 console.log(JSON.stringify(results,null,2));if(results.passed!==results.total)throw Error('Integration candidate failed');
}
