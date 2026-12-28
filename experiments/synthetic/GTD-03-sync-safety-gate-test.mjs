// GTD-03 同步安全决策门槛：无API、无真实账户、不写任何任务或日历。
// 仅对显式合成观测做建议状态，不实现同步器或保证服务器/设备行为。
export function decision(x) {
  if (!x.isolatedScope || x.nativeEnablesAll) return "HOLD_SCOPE";
  if (x.ordinaryTask || x.nativeAlreadyActive) return "NO_ADDITIONAL_MIRROR";
  if (x.tokenExpired) return "FULL_READ_NO_REMOTE_WRITE";
  if (!x.sourceComplete || !x.targetComplete) return "UNKNOWN_INCOMPLETE_READ";
  if (Number.isInteger(x.matchingActiveCount) && x.matchingActiveCount>1) return "HOLD_DUPLICATE_MATCHES";
  if (x.targetState==="cancelled" || x.targetState==="missing_previously_linked") {
    // 停止自动复建；若已实见幽灵旧提醒，同时保留通知失败结论。
    if (x.action==="notification" && x.identityMatch===true && (!x.recurring || x.instanceIdentity) && x.devicesActuallyObserved===true && x.oldNotificationArrived===true)
      return "HOLD_NO_AUTO_RECREATE_NOTICE_FAIL";
    return "HOLD_NO_AUTO_RECREATE";
  }
  if (x.recurring && !x.instanceIdentity) return "HOLD_INSTANCE_IDENTITY";
  if (x.action==="notification") {
    if (x.targetState!=="present") return "UNKNOWN_TARGET_PRESENCE";
    if (x.identityMatch!==true) return "HOLD_IDENTITY";
    if (x.sourceStillSame!==true) return "HOLD_SOURCE_CHANGED";
    if (x.matchingActiveCount!==1) return "UNKNOWN_NOTIFICATION_IDENTITY_COUNT";
    if (x.desiredFieldsMatch!==true) return "HOLD_POSTWRITE_DIVERGENCE";
    // updated 不表示所有提醒变更；syncToken 是否覆盖提醒并未实证。
    // 仅使用少数已知硬承诺事件的按 ID 定向回读，不能以轮询未报变化推定配置不变。
    if (x.reminderConfigMatches===false) return "HOLD_REMINDER_CONFIG_DRIFT";
    if (x.notificationOwners!==1) return "HOLD_DUPLICATE_OR_MISSING_OWNER";
    if (x.devicesActuallyObserved!==true) return "API_READBACK_NOT_DEVICE_PROOF";
    if (x.oldNotificationArrived===true || x.newNotificationMissing===true || x.sameDeviceDuplicate===true) return "NOTICE_FAIL";
    if (x.reminderConfigMatches!==true || x.oldNotificationArrived!==false || x.newNotificationMissing!==false || x.sameDeviceDuplicate!==false)
      return "UNKNOWN_NOTIFICATION_EVIDENCE";
    return "NOTICE_OBSERVED";
  }
  if (x.action==="recover") {
    if (x.matchingActiveCount!==1) return "HOLD_UNKNOWN_WRITE_NO_BLIND_RETRY";
    if (x.targetState==="present" && x.identityMatch && x.desiredFieldsMatch && x.sourceStillSame)
      return "RECONCILED_FIELDS_ONLY";
    return "HOLD_UNKNOWN_WRITE_NO_BLIND_RETRY";
  }
  if (!x.sourceStillSame) return "HOLD_SOURCE_CHANGED";
  if (x.action==="create") {
    if (!x.capCustomId || !x.capExactIdentityRead || !x.capPrivateMarker) return "HOLD_CREATE_CAPABILITY";
    if (x.targetState==="present") return x.matchingActiveCount===1 && x.identityMatch && x.desiredFieldsMatch ? "ALREADY_MATCHED" : "HOLD_ID_COLLISION";
    if (x.targetState!=="known_absent" || x.matchingActiveCount!==0) return "HOLD_UNKNOWN_WRITE_NO_BLIND_RETRY";
    return "CREATE_CANDIDATE_REQUIRES_EXPLICIT_AUTH";
  }
  if (!x.identityMatch) return "HOLD_IDENTITY";
  if (!x.capConditionalWrite) return "HOLD_NO_CONDITIONAL_WRITE";
  if (!x.expectedEtag || x.expectedEtag!==x.observedEtag || x.httpCode===412) return "HOLD_TARGET_CHANGED";
  if (x.action==="postread") return x.desiredFieldsMatch ? "RECONCILED_FIELDS_ONLY" : "HOLD_POSTWRITE_DIVERGENCE";
  return "NARROW_WRITE_CANDIDATE_REQUIRES_EXPLICIT_AUTH";
}
const base={isolatedScope:true,sourceComplete:true,targetComplete:true,sourceStillSame:true,identityMatch:true,desiredFieldsMatch:true,targetState:"present",matchingActiveCount:1,capCustomId:true,capExactIdentityRead:true,capPrivateMarker:true,capConditionalWrite:true,expectedEtag:"v1",observedEtag:"v1",action:"update"};
export const cases=[
  {id:"SC01",what:"普通任务没有日历硬承诺",input:{...base,ordinaryTask:true},expected:"NO_ADDITIONAL_MIRROR"},
  {id:"SC02",what:"开启Todoist全任务范围而用户只准单项目",input:{...base,nativeEnablesAll:true},expected:"HOLD_SCOPE"},
  {id:"SC03",what:"原生同步已开，不叠加第二桥",input:{...base,nativeAlreadyActive:true},expected:"NO_ADDITIONAL_MIRROR"},
  {id:"SC04",what:"当前Dot connector不能传确定性ID和私有标记",input:{...base,action:"create",targetState:"known_absent",matchingActiveCount:0,capCustomId:false,capPrivateMarker:false},expected:"HOLD_CREATE_CAPABILITY"},
  {id:"SC05",what:"当前Dot connector可读etag但写不能传预期etag",input:{...base,capConditionalWrite:false},expected:"HOLD_NO_CONDITIONAL_WRITE"},
  {id:"SC06",what:"A读v1，B先改v2，A的条件写被412拒绝",input:{...base,observedEtag:"v2",httpCode:412},expected:"HOLD_TARGET_CHANGED"},
  {id:"SC07",what:"create响应丢失；同一已知ID回读匹配唯一标记和字段，源版本未变",input:{...base,action:"recover"},expected:"RECONCILED_FIELDS_ONLY"},
  {id:"SC08",what:"create超时或409之后回读身份不明，不能换ID重试",input:{...base,action:"recover",identityMatch:false},expected:"HOLD_UNKNOWN_WRITE_NO_BLIND_RETRY"},
  {id:"SC09",what:"自定义ID撞到其他映射，不能替代原事件",input:{...base,action:"create",identityMatch:false},expected:"HOLD_ID_COLLISION"},
  {id:"SC10",what:"条件写后发现源版本已变，不能宣称两端一致",input:{...base,action:"postread",sourceStillSame:false},expected:"HOLD_SOURCE_CHANGED"},
  {id:"SC11",what:"曾绑定事件现在取消/删除，不静默复生",input:{...base,targetState:"cancelled"},expected:"HOLD_NO_AUTO_RECREATE"},
  {id:"SC12",what:"syncToken 410只重新全读，不删除远端/重建事件",input:{...base,tokenExpired:true},expected:"FULL_READ_NO_REMOTE_WRITE"},
  {id:"SC13",what:"重复发生期仅知道系列iCalUID，缺实例身份",input:{...base,recurring:true,instanceIdentity:false},expected:"HOLD_INSTANCE_IDENTITY"},
  {id:"SC14",what:"字段正确，但两个提醒责任主体",input:{...base,action:"notification",notificationOwners:2},expected:"HOLD_DUPLICATE_OR_MISSING_OWNER"},
  {id:"SC15",what:"API提醒正确，未观察Mac/iPhone设备实际收到",input:{...base,action:"notification",notificationOwners:1,devicesActuallyObserved:false},expected:"API_READBACK_NOT_DEVICE_PROOF"},
  {id:"SC16",what:"实际设备合成观测中旧提醒仍到达",input:{...base,action:"notification",notificationOwners:1,devicesActuallyObserved:true,oldNotificationArrived:true},expected:"NOTICE_FAIL"},
  {id:"SC17",what:"源或目标分页/授权不完整",input:{...base,targetComplete:false},expected:"UNKNOWN_INCOMPLETE_READ"},
  {id:"SC18",what:"假设REST能力完备且身份、基线匹配，只生成窄写候选",input:base,expected:"NARROW_WRITE_CANDIDATE_REQUIRES_EXPLICIT_AUTH"},
  {id:"SC19",what:"回读发现两条活动映射，不能因其中一条字段一致就确认",input:{...base,action:"recover",matchingActiveCount:2},expected:"HOLD_DUPLICATE_MATCHES"},
  {id:"SC20",what:"提醒配置已改但updated时间不变，配置回读不一致",input:{...base,action:"notification",reminderConfigMatches:false,notificationOwners:1,devicesActuallyObserved:false},expected:"HOLD_REMINDER_CONFIG_DRIFT"},
  {id:"SC21",what:"超时后同ID字段一致但无法完整核对重复映射数",input:{...base,action:"recover",matchingActiveCount:null},expected:"HOLD_UNKNOWN_WRITE_NO_BLIND_RETRY"},
  {id:"SC22",what:"假设REST稳定映射及完整空结果，只生成明确授权后的候选create",input:{...base,action:"create",targetState:"known_absent",matchingActiveCount:0},expected:"CREATE_CANDIDATE_REQUIRES_EXPLICIT_AUTH"},
  {id:"SC23",what:"目标已取消，不以设备观察掩盖失效",input:{...base,action:"notification",targetState:"cancelled",notificationOwners:1,devicesActuallyObserved:true},expected:"HOLD_NO_AUTO_RECREATE"},
  {id:"SC24",what:"周期实例身份缺失，不以提醒验证成功代替识别",input:{...base,action:"notification",recurring:true,instanceIdentity:false,notificationOwners:1,devicesActuallyObserved:true},expected:"HOLD_INSTANCE_IDENTITY"},
  {id:"SC25",what:"先前绑定目标失联，不能自动复建或宣称提醒成功",input:{...base,action:"notification",targetState:"missing_previously_linked",notificationOwners:1,devicesActuallyObserved:true},expected:"HOLD_NO_AUTO_RECREATE"},
  {id:"SC26",what:"实见已取消目标的幽灵旧提醒；同时保留禁止复建和失败",input:{...base,action:"notification",targetState:"cancelled",notificationOwners:1,devicesActuallyObserved:true,oldNotificationArrived:true},expected:"HOLD_NO_AUTO_RECREATE_NOTICE_FAIL"},
  {id:"SC27",what:"目标身份不匹配，即使实见设备通知也不能归属本事项",input:{...base,action:"notification",identityMatch:false,notificationOwners:1,devicesActuallyObserved:true},expected:"HOLD_IDENTITY"},
  {id:"SC28",what:"源版本已变，不能以旧版本通知验证新意图",input:{...base,action:"notification",sourceStillSame:false,notificationOwners:1,devicesActuallyObserved:true},expected:"HOLD_SOURCE_CHANGED"},
  {id:"SC29",what:"目标并非明确存在，不能宣称通知已观察成功",input:{...base,action:"notification",targetState:"known_absent",notificationOwners:1,devicesActuallyObserved:true},expected:"UNKNOWN_TARGET_PRESENCE"},
  {id:"SC30",what:"目标计划字段不匹配，通知观察不是正确时点证明",input:{...base,action:"notification",desiredFieldsMatch:false,notificationOwners:1,devicesActuallyObserved:true},expected:"HOLD_POSTWRITE_DIVERGENCE"},
  {id:"SC31",what:"活动映射数未知，不能证明通知唯一归属",input:{...base,action:"notification",matchingActiveCount:null,notificationOwners:1,devicesActuallyObserved:true},expected:"UNKNOWN_NOTIFICATION_IDENTITY_COUNT"},
  {id:"SC32",what:"设备已查看但提醒配置或负面观察缺项，不把缺失作无故障",input:{...base,action:"notification",notificationOwners:1,devicesActuallyObserved:true},expected:"UNKNOWN_NOTIFICATION_EVIDENCE"},
  {id:"SC33",what:"明确身份和配置、单责任方、设备真实观察且三种失败均明确未发生（合成正向）",input:{...base,action:"notification",reminderConfigMatches:true,notificationOwners:1,devicesActuallyObserved:true,oldNotificationArrived:false,newNotificationMissing:false,sameDeviceDuplicate:false},expected:"NOTICE_OBSERVED"}
];
export function run() {return cases.map(c=>({...c,actual:decision(c.input),pass:decision(c.input)===c.expected}));}


// 双入口生命周期总路由（合成研究候选；复用旧decision但不将旧的默认更新分支暴露为CRUD）。
// Calendar真实承诺；Notion行动/成果/拟议计划。同一字段仅一个权威；关系不是双全量复制。
export function routeLifecycle(intent,view,proof={}){
 const out=(state,more={})=>({state,willWrite:false,retry:false,deleteAllowed:false,newEventAllowed:false,writeSource:false,...more});
 const known=["read","create_task","create_calendar","promote_event","expand_task","organize","edit_plan","edit_commitment","complete_task","cancel_event","delete","restore","recover","sync_echo"];
 if(!intent||!known.includes(intent.action))return out("HOLD_UNKNOWN_ACTION");
 if(proof.isolated!==true||proof.permissionsComplete!==true||proof.coverageComplete!==true)return out("HOLD_SCOPE_OR_COVERAGE");
 if(intent.action==="read")return out("READ_OBSERVED_ONLY");
 if(proof.tokenExpired===true)return out("FULL_READ_NO_REMOTE_WRITE");
 if(typeof intent.opId!=="string"||!intent.opId||typeof intent.logicalId!=="string"||!intent.logicalId||typeof intent.generation!=="string"||!intent.generation)return out("HOLD_IDENTITY");
 if(view.logicalId!==intent.logicalId)return out("HOLD_IDENTITY");
 // 循环系列绝非发生期；整个系列更改需独立明确范围。
 if(view.recurring===true&&(intent.occurrence!==view.occurrence||!intent.occurrence||intent.seriesScope===true))return out("HOLD_OCCURRENCE_SCOPE");
 if(view.generation!==intent.generation)return out("HOLD_GENERATION");
 if(proof.explicitAuthority!==true)return out("HOLD_AUTHORITY");
 const receiptMatches=proof.receiptOpId===intent.opId&&proof.receiptLogicalId===intent.logicalId&&proof.receiptGeneration===intent.generation&&proof.receiptIntentFingerprint===intent.intentFingerprint&&typeof intent.intentFingerprint==="string"&&intent.intentFingerprint.length>0&&(!view.recurring||proof.receiptOccurrence===intent.occurrence);
 if(proof.sameOpCompleted===true||intent.action==="sync_echo"&&proof.knownEcho===true)return receiptMatches?out("NO_CHANGE_ALREADY_HANDLED"):out("HOLD_RECEIPT_IDENTITY");
 if(intent.action==="sync_echo")return out("HOLD_UNKNOWN_ECHO");
 if(intent.action==="recover")return out("RECONCILE_READ_ONLY");
 if(!["not_sent","definitively_rejected"].includes(proof.priorAttempt))return out("HOLD_UNKNOWN_NO_RETRY");
 if(proof.singleWriter!==true||typeof intent.expectedVersion!=="string"||!intent.expectedVersion||proof.currentVersion!==intent.expectedVersion)return out("HOLD_VERSION_OR_WRITER");
 // 映射数应在所有有写入含义的候选（含终态恢复）之前验证，回执/只读恢复仍不写。
 if(!Number.isInteger(view.bindingCount)||view.bindingCount<0||view.bindingCount>1)return out("HOLD_BINDING_COUNT");
 const validId=x=>typeof x==="string"&&x.trim().length>0;
 if(view.bindingCount===1&&![view.taskId,view.calendarId,view.eventId].every(validId))return out("HOLD_BINDING_IDENTITY");
 const localTaskAction=["expand_task","organize","edit_plan","complete_task"].includes(intent.action);
 // 已关联不等于共享生命周期：任务本地操作仅检查任务事实，不由会议取消状态覆盖。
 const lifecycle=view.bindingCount===1&&localTaskAction?view.taskLifecycle:view.lifecycle;
 if(view.bindingCount===1&&localTaskAction&&lifecycle!=="active")return out("HOLD_TASK_LIFECYCLE_REVIEW");
 // Alpha只在关联两端独立活动态已核验时提出跨源变更；终态/分歧人工复审，不动独立本地入口。
 if(view.bindingCount===1&&["promote_event","edit_commitment","cancel_event","delete","restore"].includes(intent.action)&&(view.taskLifecycle!=="active"||view.eventLifecycle!=="active"||view.lifecycle!=="active"))return out("HOLD_LINKED_LIFECYCLE_REVIEW");
 const crossAction=["promote_event","edit_commitment","cancel_event","delete","restore"].includes(intent.action);
 // 合成适配器证据：双方实际回读的绑定元数据须与当前完整对象元组一致；非空ID、标题或布尔identityMatch不够。
 const tuple={logicalId:view.logicalId,taskId:view.taskId,calendarId:view.calendarId,eventId:view.eventId,generation:view.generation,occurrence:view.recurring===true?view.occurrence:null};
 const taskBinding=proof.bindingEvidence?.task,eventBinding=proof.bindingEvidence?.event;
 const matchesBinding=b=>b&&validId(b.bindingId)&&Object.entries(tuple).every(([k,v])=>Object.hasOwn(b,k)&&b[k]===v);
 const reciprocal=!!(matchesBinding(taskBinding)&&matchesBinding(eventBinding)&&taskBinding.bindingId===eventBinding.bindingId);
 if(view.bindingCount===1&&crossAction&&!reciprocal)return out("HOLD_RECIPROCAL_BINDING_UNVERIFIED");
 // 仅候选提示，未经回读的Calendar状态不作事实宣称；独立本地任务不要求额外跨源确认。
 const localNotice=view.bindingCount===1?{calendarNotice:"LOCAL_ONLY_CALENDAR_UNCHANGED",calendarObservedState:reciprocal&&["active","cancelled"].includes(view.eventLifecycle)?view.eventLifecycle:"unknown"}:{};

 if(lifecycle==="missing_unknown")return out("HOLD_UNKNOWN_NOT_DELETED");
 if(lifecycle==="cancelled"||lifecycle==="deleted"||lifecycle==="completed"){
  if(intent.action!=="restore")return out("HOLD_TERMINAL_NO_RESURRECTION");
  if(proof.explicitRestore!==true||typeof intent.newGeneration!=="string"||!intent.newGeneration||intent.newGeneration===view.generation||proof.generationUnused!==true)return out("HOLD_RESTORE_GENERATION");
  return out("RESTORE_REVIEW_CANDIDATE",{preserveTombstone:true});
 }
 if(lifecycle!=="active")return out("HOLD_LIFECYCLE_UNKNOWN");
 if(intent.action==="restore")return out("HOLD_NOT_TERMINAL");
 if(["create_task","create_calendar","promote_event"].includes(intent.action)&&proof.priorAttempt!=="not_sent")return out("HOLD_CREATE_ATTEMPT_UNKNOWN");
 switch(intent.action){
 case "create_task":
  if(view.taskId||proof.noEquivalent!==true)return out("HOLD_OR_REUSE_EXISTING");
  return out("TASK_ONLY_CANDIDATE",{calendarMirror:false});
 case "create_calendar":
  if(view.calendarId||proof.noEquivalent!==true||proof.actualCommitment!==true)return out("HOLD_OR_REUSE_EXISTING");
  return out("CALENDAR_ONLY_CANDIDATE",{taskMirror:false});
 case "promote_event":
  if(!view.calendarId||!view.eventId||proof.calendarIdentityComplete!==true)return out("HOLD_CALENDAR_IDENTITY");
  if(view.bindingCount===1&&view.taskId)return out("REUSE_EXISTING_BINDING");
  if(view.bindingCount!==0||view.taskId||proof.noEquivalent!==true||proof.explicitManage!==true)return out("HOLD_PROMOTION_AMBIGUOUS");
  return out("BIND_MANAGEMENT_CANDIDATE",{preserveEventId:view.eventId,calendarMirror:false});
 case "expand_task":
  if(!view.taskId||proof.distinctOutcome!==true||proof.graphComplete!==true)return out("HOLD_EXPANSION");
  return out("SAME_TASK_PROJECT_CANDIDATE",{preserveTaskId:view.taskId,inheritDeadline:false,cascade:false});
 case "organize":
 case "edit_plan":
  if(!view.taskId)return out("HOLD_TASK_IDENTITY");
  if(proof.constraintsPass!==true||proof.conflictingFields===true)return out("HOLD_CONFLICT_KEEP_BOTH");
  return out("NOTION_LOCAL_CANDIDATE",{sourceCAS:false,calendarMirror:false,...localNotice});
 case "edit_commitment":
  if(!view.calendarId||!view.eventId||proof.calendarIdentityComplete!==true)return out("HOLD_CALENDAR_IDENTITY");
  if(proof.conflictingFields===true||proof.constraintsPass!==true)return out("HOLD_CONFLICT_KEEP_BOTH",{preserveCalendar:true});
  // 复用旧目标条件门的已绑定更新职责，绝不暴露为创建、删除、恢复路由。
  if(decision({...proof.legacyInput,action:"update"})!=="NARROW_WRITE_CANDIDATE_REQUIRES_EXPLICIT_AUTH")return out("HOLD_LEGACY_UPDATE_GATE");
  return out("CALENDAR_UPDATE_REVIEW_CANDIDATE",{sourceCAS:false});
 case "complete_task":
  if(!view.taskId)return out("HOLD_TASK_IDENTITY");
  return out("COMPLETE_THIS_TASK_CANDIDATE",{cancelCalendar:false,cascade:false,...localNotice});
 case "cancel_event":
  if(!view.calendarId||!view.eventId||proof.calendarIdentityComplete!==true)return out("HOLD_CALENDAR_IDENTITY");
  return out("CANCEL_THIS_EVENT_REVIEW",{completeTask:false,preserveHistory:true});
 case "delete":
  if(!["task","event"].includes(intent.objectType)||proof.exactDeleteTarget!==true||proof.explicitDelete!==true||intent.objectType==="task"&&!view.taskId||intent.objectType==="event"&&(!view.calendarId||!view.eventId))return out("HOLD_DELETE_SCOPE");
  return out("DELETE_THIS_OBJECT_REVIEW",{cascade:false,preserveHistory:true});
 default:return out("HOLD_UNKNOWN_ACTION");
 }
}
// 以下仅构造固定合成双端回读；生产必须由两个真实读取提供各自元数据。
function fixtureBinding(v){
 const tuple={logicalId:v.logicalId,taskId:v.taskId,calendarId:v.calendarId,eventId:v.eventId,generation:v.generation,occurrence:v.recurring===true?v.occurrence:null,bindingId:"synthetic-binding"};
 return {task:{...tuple},event:{...tuple}};
}
export function runLifecycle(){
 const v={logicalId:"L-C",generation:"g1",lifecycle:"active",bindingCount:0,calendarId:"calendar-test",eventId:"C"};
 const p={isolated:true,permissionsComplete:true,coverageComplete:true,explicitAuthority:true,priorAttempt:"not_sent",singleWriter:true,currentVersion:"s1",calendarIdentityComplete:true,noEquivalent:true,actualCommitment:true,explicitManage:true,constraintsPass:true,legacyInput:base};
 const i={logicalId:"L-C",generation:"g1",opId:"op1",expectedVersion:"s1",intentFingerprint:"fixture-intent"};
 const bound={...v,taskId:"manage-C",bindingCount:1,taskLifecycle:"active",eventLifecycle:"active"};
 const empty={...v,calendarId:null,eventId:null};
 const route=(action,item=v,proof=p,other={})=>routeLifecycle({...i,action,...other},item,{bindingEvidence:fixtureBinding(bound),...proof});
 const checks=[
 ["未知动作无法穿过原默认update",()=>decision({...base,action:"unrecognized"})==="NARROW_WRITE_CANDIDATE_REQUIRES_EXPLICIT_AUTH"&&route("unrecognized").state==="HOLD_UNKNOWN_ACTION"],
 ["原delete/restore不是同一个普通更新入口",()=>["delete","restore"].every(action=>decision({...base,action})==="NARROW_WRITE_CANDIDATE_REQUIRES_EXPLICIT_AUTH")&&route("delete").state==="HOLD_DELETE_SCOPE"&&route("restore").state==="HOLD_NOT_TERMINAL"],
 ["Calendar先建只候选独立承诺，无任务镜像",()=>{const x=route("create_calendar",empty);return x.state==="CALENDAR_ONLY_CANDIDATE"&&!x.taskMirror&&!x.newEventAllowed}],
 ["Notion先建只候选独立行动，无日历镜像",()=>{const x=route("create_task",empty);return x.state==="TASK_ONLY_CANDIDATE"&&!x.calendarMirror&&!x.willWrite}],
 ["明确升级只关联原C，不造新事件",()=>{const x=route("promote_event");return x.state==="BIND_MANAGEMENT_CANDIDATE"&&x.preserveEventId==="C"&&!x.newEventAllowed}],
 ["绑定已存在则重用，不再建管理行",()=>route("promote_event",bound).state==="REUSE_EXISTING_BINDING"],
 ["重复绑定、创建未知回执均停止",()=>route("promote_event",{...bound,bindingCount:2}).state==="HOLD_BINDING_COUNT"&&route("promote_event",v,{...p,priorAttempt:"unknown"}).state==="HOLD_UNKNOWN_NO_RETRY"],
 ["同标题不能跨对象ID绑定",()=>route("promote_event",{...v,logicalId:"other"}).state==="HOLD_IDENTITY"],
 ["任务升级成果保留原页面ID与截止归属",()=>{const x=route("expand_task",bound,{...p,distinctOutcome:true,graphComplete:true});return x.preserveTaskId==="manage-C"&&!x.inheritDeadline&&!x.cascade}],
 ["计划冲突保留双方，独立Calendar不被回滚",()=>route("edit_plan",bound,{...p,conflictingFields:true}).state==="HOLD_CONFLICT_KEEP_BOTH"&&route("edit_commitment",bound,{...p,constraintsPass:false}).preserveCalendar===true],
 ["实际承诺更新仅通过既有条件门生成候选",()=>route("edit_commitment",bound).state==="CALENDAR_UPDATE_REVIEW_CANDIDATE"&&route("edit_commitment",bound,{...p,legacyInput:{...base,observedEtag:"v2"}}).state==="HOLD_LEGACY_UPDATE_GATE"],
 ["旧版或权限未知不允许更改",()=>route("edit_plan",bound,{...p,currentVersion:"s2"}).state==="HOLD_VERSION_OR_WRITER"&&route("edit_plan",bound,{...p,permissionsComplete:false}).state==="HOLD_SCOPE_OR_COVERAGE"],
 ["旧门普通任务取消忽略残留，顶层取消不跳过",()=>decision({...base,ordinaryTask:true,action:"cancel"})==="NO_ADDITIONAL_MIRROR"&&route("cancel_event",bound).state==="CANCEL_THIS_EVENT_REVIEW"],
 ["完成任务不取消事件，事件取消不完成任务",()=>route("complete_task",bound).cancelCalendar===false&&route("cancel_event",bound).completeTask===false],
 ["未知缺失不是删除，终态拒绝迟到复活",()=>route("promote_event",{...v,lifecycle:"missing_unknown"}).state==="HOLD_UNKNOWN_NOT_DELETED"&&route("edit_commitment",{...bound,lifecycle:"cancelled"}).state==="HOLD_LINKED_LIFECYCLE_REVIEW"],
 ["删除需要明确对象及单独授权，不级联",()=>{const x=route("delete",bound,{...p,exactDeleteTarget:true,explicitDelete:true},{objectType:"task"});return x.state==="DELETE_THIS_OBJECT_REVIEW"&&!x.deleteAllowed&&!x.cascade}],
 ["恢复保留墓碑、新代际且旧请求拒绝",()=>route("restore",{...v,lifecycle:"cancelled"},{...p,explicitRestore:true,generationUnused:true},{newGeneration:"g2"}).preserveTombstone===true&&route("edit_plan",{...bound,generation:"g2"}).state==="HOLD_GENERATION"],
 ["循环实例必须明确、全系列另外审查",()=>route("complete_task",{...bound,recurring:true,occurrence:"C@1"},p,{occurrence:"C@2"}).state==="HOLD_OCCURRENCE_SCOPE"&&route("complete_task",{...bound,recurring:true,occurrence:"C@1"},p,{occurrence:"C@1",seriesScope:true}).state==="HOLD_OCCURRENCE_SCOPE"],
 ["同操作完成和已知同步回声不重复；未知回声隔离",()=>route("promote_event",bound,{...p,sameOpCompleted:true,receiptOpId:"op1",receiptLogicalId:"L-C",receiptGeneration:"g1",receiptIntentFingerprint:"fixture-intent"}).state==="NO_CHANGE_ALREADY_HANDLED"&&route("sync_echo",bound,{...p,knownEcho:true,receiptOpId:"op1",receiptLogicalId:"L-C",receiptGeneration:"g1",receiptIntentFingerprint:"fixture-intent"}).state==="NO_CHANGE_ALREADY_HANDLED"&&route("sync_echo",bound).state==="HOLD_UNKNOWN_ECHO"],
 ["重同步仅重读，未知操作恢复只读",()=>route("edit_commitment",bound,{...p,tokenExpired:true}).state==="FULL_READ_NO_REMOTE_WRITE"&&route("recover",bound,{...p,priorAttempt:"unknown"}).state==="RECONCILE_READ_ONLY"],
 ["自报已执行或同步回声无同源回执证据不能吞掉新操作",()=>route("promote_event",bound,{...p,sameOpCompleted:true}).state==="HOLD_RECEIPT_IDENTITY"&&route("sync_echo",bound,{...p,knownEcho:true}).state==="HOLD_RECEIPT_IDENTITY"],
 ["缺版本及缺请求尝试状态拒绝",()=>route("edit_plan",bound,{...p,currentVersion:undefined},{expectedVersion:undefined}).state==="HOLD_VERSION_OR_WRITER"&&route("edit_plan",bound,{...p,priorAttempt:undefined}).state==="HOLD_UNKNOWN_NO_RETRY"],
 ["已关联任务已完成、取消或未知不能被规划/升级/完成候选误放行",()=>["completed","cancelled",undefined].every(taskLifecycle=>["edit_plan","organize","expand_task","complete_task"].every(action=>route(action,{...bound,taskLifecycle},{...p,distinctOutcome:true,graphComplete:true}).state==="HOLD_TASK_LIFECYCLE_REVIEW"))],
 ["活动任务的本地规划不被关联事件取消或聚合状态拦住",()=>{const x=route("edit_plan",{...bound,lifecycle:"cancelled",taskLifecycle:"active",eventLifecycle:"cancelled"});return x.state==="NOTION_LOCAL_CANDIDATE"&&!x.calendarMirror&&!x.willWrite}],
 ["已有绑定但缺端身份不能建新管理任务/事件",()=>route("create_task",{...bound,taskId:null}).state==="HOLD_BINDING_IDENTITY"&&route("create_calendar",{...bound,calendarId:null}).state==="HOLD_BINDING_IDENTITY"],
 ["重复/未知绑定数终态恢复仍阻断",()=>[2,null].every(bindingCount=>route("restore",{...v,lifecycle:"cancelled",bindingCount},{...p,explicitRestore:true,generationUnused:true},{newGeneration:"g2"}).state==="HOLD_BINDING_COUNT")],
 ["非空但串绑其他事件、错误Calendar或另一侧指纹均拒绝跨源候选",()=>route("edit_commitment",{...bound,eventId:"OTHER"}).state==="HOLD_RECIPROCAL_BINDING_UNVERIFIED"&&route("cancel_event",{...bound,calendarId:"OTHER"}).state==="HOLD_RECIPROCAL_BINDING_UNVERIFIED"&&route("promote_event",bound,{...p,bindingEvidence:{...fixtureBinding(bound),event:{...fixtureBinding(bound).event,bindingId:"OTHER"}}}).state==="HOLD_RECIPROCAL_BINDING_UNVERIFIED"],
 ["缺任一侧回读，不允许以布尔identityMatch替代绑定证据",()=>route("edit_commitment",bound,{...p,bindingEvidence:null}).state==="HOLD_RECIPROCAL_BINDING_UNVERIFIED"],
 ["旧代际或错误发生期的绑定标记不得用于更新",()=>{const recurring={...bound,recurring:true,occurrence:"C@1"};const ep=fixtureBinding(recurring);return route("edit_commitment",recurring,{...p,bindingEvidence:{...ep,event:{...ep.event,occurrence:"C@2"}}},{occurrence:"C@1"}).state==="HOLD_RECIPROCAL_BINDING_UNVERIFIED"&&route("edit_commitment",bound,{...p,bindingEvidence:{...fixtureBinding(bound),event:{...fixtureBinding(bound).event,generation:"g0"}}}).state==="HOLD_RECIPROCAL_BINDING_UNVERIFIED"}],
 ["本地任务拟完成/改期提示日历不联动，无法回读时不虚称日历状态",()=>["complete_task","edit_plan"].every(action=>{const x=route(action,bound);const y=route(action,bound,{...p,bindingEvidence:null});return x.calendarNotice==="LOCAL_ONLY_CALENDAR_UNCHANGED"&&x.calendarObservedState==="active"&&y.calendarNotice==="LOCAL_ONLY_CALENDAR_UNCHANGED"&&y.calendarObservedState==="unknown"&&!x.willWrite&&!y.willWrite})],
 ];
 return checks.map(([name,f])=>({name,pass:!!f()}));
}

const lifecycleResults=runLifecycle();
console.log(JSON.stringify(lifecycleResults,null,2));
if(lifecycleResults.length!==30||lifecycleResults.some(x=>!x.pass))throw Error('synthetic lifecycle routing mismatch');


// MVP alpha连续用户旅程：路由只给候选；状态推进来自明确标注的独立虚构观察，不由候选自动写回。
export function runMvpJourney(){
 const p={isolated:true,permissionsComplete:true,coverageComplete:true,explicitAuthority:true,priorAttempt:"not_sent",singleWriter:true,calendarIdentityComplete:true,noEquivalent:true,actualCommitment:true,explicitManage:true,constraintsPass:true,legacyInput:cases.find(x=>x.id==="SC18").input};
 const snapshots={event:{logicalId:"L-C",generation:"g1",version:"c0",recurring:true,occurrence:"C@2027-01-06",lifecycle:"active",bindingCount:0,calendarId:null,eventId:null},task:{logicalId:"L-B1",generation:"g1",version:"t0",lifecycle:"active",bindingCount:0,taskId:null},history:[]};
 const rec=[];
 const chk=(stage,action,v,proof,expected,extra={})=>{
  const intent={action,logicalId:v.logicalId,generation:v.generation,occurrence:v.occurrence,expectedVersion:v.version,opId:stage,intentFingerprint:stage,...extra};
  const result=routeLifecycle(intent,v,{...p,currentVersion:v.version,bindingEvidence:v.bindingCount===1?fixtureBinding(v):null,...proof});
  rec.push({stage,expected,actual:result.state,pass:result.state===expected&&["willWrite","retry","deleteAllowed","newEventAllowed","writeSource"].every(k=>result[k]===false),preserveEventId:result.preserveEventId});return result;
 };
 chk("T1","create_calendar",snapshots.event,{},"CALENDAR_ONLY_CANDIDATE");
 // 虚构用户原生创建后的独立读取。
 snapshots.event={...snapshots.event,version:"c1",calendarId:"CAL-TEST",eventId:"C-1",calendarTime:["13:00","15:00"]};
 const promote=chk("T2","promote_event",snapshots.event,{},"BIND_MANAGEMENT_CANDIDATE");
 if(promote.preserveEventId!=="C-1")throw Error("event identity");
 // 独立虚构观察确认管理行存在。两端生命周期独立字段，非由候选自动生成。
 snapshots.event={...snapshots.event,version:"c2",taskId:"N-C",bindingCount:1,taskLifecycle:"active",eventLifecycle:"active",importance:"high",plan:["13:00","15:00"]};
 chk("T2-repeat","promote_event",snapshots.event,{},"REUSE_EXISTING_BINDING");
 chk("T3","create_task",snapshots.task,{},"TASK_ONLY_CANDIDATE");
 snapshots.task={...snapshots.task,version:"t1",taskId:"N-B1",importance:"high",plan:["10:00","11:00"]};
 chk("T4a","organize",snapshots.task,{},"NOTION_LOCAL_CANDIDATE");
 // 人工重要性修改后的独立观测。
 snapshots.task={...snapshots.task,version:"t2",importance:"low"};
 chk("T4b","edit_plan",snapshots.task,{},"HOLD_VERSION_OR_WRITER",{expectedVersion:"t1"});
 chk("T4c","edit_plan",snapshots.task,{},"NOTION_LOCAL_CANDIDATE");
 snapshots.task={...snapshots.task,version:"t3",plan:["11:00","12:00"]};
 snapshots.event={...snapshots.event,version:"c3",calendarTime:["11:30","13:30"]};
 chk("T5","edit_commitment",snapshots.event,{constraintsPass:false},"HOLD_CONFLICT_KEEP_BOTH");
 // 另外明确模拟人类把准备计划复原至10–11的独立观察，非自动解决、不回滚Calendar。
 snapshots.task={...snapshots.task,version:"t4",plan:["10:00","11:00"]};
 chk("T6a","edit_commitment",snapshots.event,{},"CALENDAR_UPDATE_REVIEW_CANDIDATE");
 chk("T6b","recover",snapshots.event,{priorAttempt:"unknown"},"RECONCILE_READ_ONLY");
 chk("T6c","edit_commitment",snapshots.event,{priorAttempt:"unknown"},"HOLD_UNKNOWN_NO_RETRY");
 // 另一个明确虚构人类原生日历操作：取消原事件，管理任务保持active。
 snapshots.event={...snapshots.event,version:"c4",eventLifecycle:"cancelled"};
 snapshots.history.push({eventId:"C-1",occurrence:snapshots.event.occurrence,generation:"g1",eventLifecycle:"cancelled"});
 chk("T7","edit_commitment",snapshots.event,{},"HOLD_LINKED_LIFECYCLE_REVIEW");
 chk("T8a","restore",snapshots.event,{explicitRestore:true,generationUnused:true},"HOLD_LINKED_LIFECYCLE_REVIEW",{newGeneration:"g2"});
 // 仅模拟人类随后单独确认且原生恢复后的独立观察（非执行上一步）。
 snapshots.event={...snapshots.event,version:"c5",generation:"g2",eventLifecycle:"active"};
 chk("T8b","edit_plan",snapshots.event,{},"HOLD_GENERATION",{generation:"g1"});
 chk("T8c","complete_task",snapshots.event,{},"HOLD_OCCURRENCE_SCOPE",{occurrence:"C@2027-01-13"});
 chk("T8d","complete_task",snapshots.event,{},"COMPLETE_THIS_TASK_CANDIDATE");
 chk("X1","edit_plan",snapshots.task,{permissionsComplete:false},"HOLD_SCOPE_OR_COVERAGE");
 chk("X2","edit_plan",snapshots.task,{coverageComplete:false},"HOLD_SCOPE_OR_COVERAGE");
 chk("X3","edit_commitment",snapshots.event,{tokenExpired:true},"FULL_READ_NO_REMOTE_WRITE");
 const receipt={sameOpCompleted:true,receiptOpId:"R",receiptLogicalId:snapshots.event.logicalId,receiptGeneration:"g2",receiptIntentFingerprint:"R",receiptOccurrence:"C@2027-01-13"};
 chk("R","edit_commitment",snapshots.event,receipt,"HOLD_RECEIPT_IDENTITY");
 chk("R","edit_commitment",snapshots.event,{...receipt,receiptOccurrence:snapshots.event.occurrence},"NO_CHANGE_ALREADY_HANDLED");
 const other={...snapshots.event,lifecycle:"completed",taskLifecycle:"completed",eventLifecycle:"active"};
 chk("X4","edit_commitment",other,{},"HOLD_LINKED_LIFECYCLE_REVIEW");
 chk("X5","edit_commitment",{...snapshots.event,eventLifecycle:undefined},{},"HOLD_LINKED_LIFECYCLE_REVIEW");
 if(rec.length!==23||rec.some(r=>!r.pass)||snapshots.event.eventId!=="C-1"||snapshots.event.bindingCount!==1||snapshots.task.importance!=="low"||snapshots.history.length!==1)throw Error("MVP journey mismatch");
 return {results:rec,snapshots};
}
const mvpJourney=runMvpJourney();
console.log(JSON.stringify(mvpJourney,null,2));
