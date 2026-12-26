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
