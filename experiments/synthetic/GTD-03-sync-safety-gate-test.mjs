// GTD-03 同步安全决策门槛：无API、无真实账户、不写任何任务或日历。
// 仅对显式合成观测做建议状态，不实现同步器或保证服务器/设备行为。
export function decision(x) {
  if (!x.isolatedScope || x.nativeEnablesAll) return "HOLD_SCOPE";
  if (x.ordinaryTask || x.nativeAlreadyActive) return "NO_ADDITIONAL_MIRROR";
  if (x.tokenExpired) return "FULL_READ_NO_REMOTE_WRITE";
  if (!x.sourceComplete || !x.targetComplete) return "UNKNOWN_INCOMPLETE_READ";
  if (Number.isInteger(x.matchingActiveCount) && x.matchingActiveCount>1) return "HOLD_DUPLICATE_MATCHES";
  if (x.action==="notification") {
    if (x.reminderConfigMatches===false) return "HOLD_REMINDER_CONFIG_DRIFT";
    if (x.notificationOwners!==1) return "HOLD_DUPLICATE_OR_MISSING_OWNER";
    if (!x.devicesActuallyObserved) return "API_READBACK_NOT_DEVICE_PROOF";
    return x.oldNotificationArrived || x.newNotificationMissing || x.sameDeviceDuplicate ? "NOTICE_FAIL" : "NOTICE_OBSERVED";
  }
  if (x.targetState==="cancelled" || x.targetState==="missing_previously_linked") return "HOLD_NO_AUTO_RECREATE";
  if (x.recurring && !x.instanceIdentity) return "HOLD_INSTANCE_IDENTITY";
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
  {id:"SC22",what:"假设REST稳定映射及完整空结果，只生成明确授权后的候选create",input:{...base,action:"create",targetState:"known_absent",matchingActiveCount:0},expected:"CREATE_CANDIDATE_REQUIRES_EXPLICIT_AUTH"}
];
export function run() {return cases.map(c=>({...c,actual:decision(c.input),pass:decision(c.input)===c.expected}));}
