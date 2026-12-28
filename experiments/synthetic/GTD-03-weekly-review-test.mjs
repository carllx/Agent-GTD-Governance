// GTD-03 项目推进路径周回顾：纯合成。只输出审查建议，不读/写真任务，不设新提醒。
function instant(s) {
  return typeof s==="string" && /T/.test(s) && /(Z|[+-]\d{2}:\d{2})$/.test(s) ? Date.parse(s) : NaN;
}
// 日级边界仅用于项目路径，不把全天项目换算为小时容量。
function validCivilDate(s) {
  if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
  const t=Date.parse(s+"T00:00:00Z");
  return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s;
}
function asCalendarDay(now,zone){
  if(!Number.isFinite(now)||typeof zone!=="string"||!zone.trim()||/^[+-]/.test(zone))return null;
  try {
    const parts=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now).map(p=>[p.type,p.value]));
    const day=parts.year+"-"+parts.month+"-"+parts.day;
    return validCivilDate(day)?day:null;
  }catch{return null;}
}
export function review(p){
  const now=instant(p.as_of),due=instant(p.review?.due_at),finished=instant(p.review?.completed_at);
  let cadence="REVIEW_TIME_UNKNOWN";
  if(Number.isFinite(now)&&Number.isFinite(due)) {
    // 实际已完成对当前回顾周期的证据，不能以任务更新时间或未来时间代替。
    const matched=p.review?.cycle_id && p.review?.completed_cycle_id===p.review.cycle_id;
    if(matched&&p.review?.completion_verified===true&&Number.isFinite(finished)&&finished<=now) cadence="REVIEW_RECORDED";
    else cadence=now>=due?"REVIEW_DUE":"REVIEW_NOT_DUE";
  }
  const base={cadence,followup:"UNKNOWN_OR_NOT_APPLICABLE",action:"DO_NOT_MUTATE"};
  if(!p.coverageComplete||!Array.isArray(p.currentActions))return {...base,path:"UNKNOWN_COVERAGE"};
  if(p.lifecycle==="paused"||p.lifecycle==="someday")return {...base,path:"RESPECT_DEFERRED",action:"REVIEW_ONLY_IF_TRIGGERED"};
  if(p.lifecycle!=="active")return {...base,path:"LIFECYCLE_NOT_ACTIVE"};
  const waits=p.currentActions.filter(x=>x.kind==="waiting"&&x.waitingConfirmed===true);
  const followupDue=waits.filter(x=>x.followupConfirmed===true&&Number.isFinite(instant(x.followupAt))&&Number.isFinite(now)&&instant(x.followupAt)<=now).map(x=>x.id);
  const followupUnknown=waits.filter(x=>x.followupConfirmed!==true||!Number.isFinite(instant(x.followupAt))||!Number.isFinite(now)).map(x=>x.id);
  const extra={followup:followupDue.length?"WAITING_FOLLOWUP_DUE":followupUnknown.length?"WAITING_FOLLOWUP_UNKNOWN":waits.length?"WAITING_FOLLOWUP_NOT_DUE":"NOT_APPLICABLE",followupDue,followupUnknown};
  const confirmedNext=p.currentActions.filter(x=>x.kind==="next"&&x.clarified===true&&x.predecessorsConfirmed===true);
  if(confirmedNext.length)return {...base,...extra,path:"HAS_CONFIRMED_NEXT_ACTION",action:"PRESENT_EXISTING_ID",nextIds:confirmedNext.map(x=>x.id)};
  // 日历事件即使仍存在或过去曾确认，也不证明当前项目仍有推进路径。
  // 只接受独立确认的精确占时或可信日历当地日期范围内/未来的全天承诺；疑似取消或未知端点交给澄清，
  // 绝不因未证路径重建既有事件或自动完成项目。
  const currentCommitment=p.currentActions.some(x=>{
    if(x.kind!=="calendar"||x.confirmed!==true||x.eventLifecycle!=="active"||x.endTimeUnspecified!==false)return false;
    if(x.allDay===true){
      // 必须保留源日级类型，按同一源日历可信时区比较排他性结束日。
      if(x.startsAt!=null||x.endsAt!=null||x.calendarZoneVerified!==true||!validCivilDate(x.startDate)||!validCivilDate(x.endDate)||x.startDate>=x.endDate)return false;
      const today=asCalendarDay(now,x.calendarTimeZone);
      return today!==null&&today<x.endDate;
    }
    if(x.allDay!==false||x.startDate!=null||x.endDate!=null)return false;
    const start=instant(x.startsAt),end=instant(x.endsAt);
    return Number.isFinite(now)&&Number.isFinite(start)&&Number.isFinite(end)&&!x.startsAt.endsWith("-00:00")&&!x.endsAt.endsWith("-00:00")&&start<end&&end>now;
  });
  if(waits.length||currentCommitment)return {...base,...extra,path:"HAS_WAITING_OR_COMMITMENT",action:followupDue.length?"PROPOSE_EXISTING_FOLLOWUP_NOT_SEND":"DO_NOT_CREATE_DUPLICATE"};
  if(p.currentActions.length>0)return {...base,...extra,path:"CURRENT_ACTION_UNVERIFIED",action:"CLARIFY_EXISTING_NOT_DUPLICATE"};
  if(p.allDescendantsComplete===true)return {...base,...extra,path:"NO_CURRENT_PATH_OUTCOME_REVIEW",action:"NO_AUTO_COMPLETE"};
  return {...base,...extra,path:"NO_CURRENT_PATH_CONFIRMED",action:"PROPOSE_MINIMAL_NEXT_ACTION"};
}
export function run(fixture){
  const x=id=>fixture.items.find(q=>q.id===id);
  const base={as_of:fixture.as_of,coverageComplete:true,lifecycle:"active",currentActions:[],allDescendantsComplete:false};
  const cases=[
    {id:"WR01",what:"P3/D尚无可执行证据，D2在合成FS假设下依赖D",input:{...base,project_id:"P3",currentActions:[{id:x("D").id,kind:"next",clarified:false},{id:x("D2").id,kind:"next",clarified:true,predecessorsConfirmed:false}]},expected:{path:"CURRENT_ACTION_UNVERIFIED",cadence:"REVIEW_TIME_UNKNOWN"}},
    {id:"WR02",what:"合成补充D已有明确下一步，不另建",input:{...base,project_id:"P3",currentActions:[{id:"D",kind:"next",clarified:true,predecessorsConfirmed:true},{id:"D2",kind:"next",clarified:true,predecessorsConfirmed:false}]},expected:{path:"HAS_CONFIRMED_NEXT_ACTION",nextIds:["D"]}},
    {id:"WR03",what:"合成等待C且约定回访已到, 仍用现存ID",input:{...base,project_id:"P2",currentActions:[{id:"C",kind:"waiting",waitingConfirmed:true,followupConfirmed:true,followupAt:"2027-01-05T08:00:00+08:00"}]},expected:{path:"HAS_WAITING_OR_COMMITMENT",followup:"WAITING_FOLLOWUP_DUE",action:"PROPOSE_EXISTING_FOLLOWUP_NOT_SEND"}},
    {id:"WR04",what:"同一期等待无确切回访，时间未知不自动催",input:{...base,project_id:"P2",currentActions:[{id:"C",kind:"waiting",waitingConfirmed:true}]},expected:{path:"HAS_WAITING_OR_COMMITMENT",followup:"WAITING_FOLLOWUP_UNKNOWN",action:"DO_NOT_CREATE_DUPLICATE"}},
    {id:"WR05",what:"明确暂停，虽回顾到期仍不可自动恢复",input:{...base,project_id:"P3",lifecycle:"paused",review:{due_at:"2027-01-05T08:00:00+08:00"}},expected:{path:"RESPECT_DEFERRED",cadence:"REVIEW_DUE"}},
    {id:"WR06",what:"合成全部已知子项完成且覆盖完整，核成果不自动关项目",input:{...base,project_id:"P1",allDescendantsComplete:true},expected:{path:"NO_CURRENT_PATH_OUTCOME_REVIEW",action:"NO_AUTO_COMPLETE"}},
    {id:"WR07",what:"读取不完整，不能判定没有下一步或项目完成",input:{...base,project_id:"P1",allDescendantsComplete:true,coverageComplete:false},expected:{path:"UNKNOWN_COVERAGE"}},
    {id:"WR08",what:"覆盖完整且明确active、无行动/等待/承诺",input:{...base,project_id:"P3"},expected:{path:"NO_CURRENT_PATH_CONFIRMED",action:"PROPOSE_MINIMAL_NEXT_ACTION"}},
    {id:"WR09",what:"补充E当前发生期已澄清，历史完成不覆盖本期",input:{...base,project_id:"P4",currentActions:[{id:"E",occurrence_id:x("E").occurrence_id,kind:"next",clarified:true,predecessorsConfirmed:true}]},expected:{path:"HAS_CONFIRMED_NEXT_ACTION",nextIds:["E"]}},
    {id:"WR10",what:"明确回顾到期且有下一步，两个信号并存",input:{...base,project_id:"P3",review:{due_at:"2027-01-05T08:00:00+08:00"},currentActions:[{id:"D",kind:"next",clarified:true,predecessorsConfirmed:true}]},expected:{path:"HAS_CONFIRMED_NEXT_ACTION",cadence:"REVIEW_DUE"}},
    {id:"WR11",what:"已确认Calendar承诺，勿建同义待办",input:{...base,project_id:"P5",currentActions:[{id:"F",kind:"calendar",confirmed:true,eventLifecycle:"active",allDay:false,endTimeUnspecified:false,startsAt:"2027-01-05T09:00:00+08:00",endsAt:"2027-01-05T10:30:00+08:00"}]},expected:{path:"HAS_WAITING_OR_COMMITMENT",action:"DO_NOT_CREATE_DUPLICATE"}},
    {id:"WR12",what:"实际验证完成当前回顾周期，才认回顾完成；仍不说明业务进度",input:{...base,project_id:"P3",review:{cycle_id:"review-01",due_at:"2027-01-05T08:00:00+08:00",completed_cycle_id:"review-01",completed_at:"2027-01-05T08:30:00+08:00",completion_verified:true}},expected:{cadence:"REVIEW_RECORDED",path:"NO_CURRENT_PATH_CONFIRMED"}},
    {id:"WR13",what:"未来回顾时间/普通更新时间不能冒作本周期已完成",input:{...base,project_id:"P3",review:{cycle_id:"review-01",due_at:"2027-01-05T08:00:00+08:00",completed_cycle_id:"review-01",completed_at:"2027-01-05T09:30:00+08:00",completion_verified:true},updated_at:"2027-01-05T08:55:00+08:00"},expected:{cadence:"REVIEW_DUE"}},
    {id:"WR14",what:"明确已知下一步和等待回访同时保留，不互相覆盖",input:{...base,project_id:"P1",currentActions:[{id:"B",kind:"next",clarified:true,predecessorsConfirmed:true},{id:"P1V",kind:"waiting",waitingConfirmed:true,followupConfirmed:true,followupAt:"2027-01-05T08:00:00+08:00"}]},expected:{path:"HAS_CONFIRMED_NEXT_ACTION",followup:"WAITING_FOLLOWUP_DUE",nextIds:["B"],followupDue:["P1V"]}}
,
    {id:"WR16",what:"过去已确认的日历承诺仍存在，不冒充当前推进路径、不复制",input:{...base,project_id:"P5",currentActions:[{id:"past-event",kind:"calendar",confirmed:true,eventLifecycle:"active",allDay:false,endTimeUnspecified:false,startsAt:"2027-01-04T09:00:00+08:00",endsAt:"2027-01-04T10:00:00+08:00"}]},expected:{path:"CURRENT_ACTION_UNVERIFIED",action:"CLARIFY_EXISTING_NOT_DUPLICATE"}},
    {id:"WR17",what:"取消或未知状态的未来日历事件不是活跃承诺",input:{...base,project_id:"P5",currentActions:[{id:"cancelled-event",kind:"calendar",confirmed:true,eventLifecycle:"cancelled",allDay:false,endTimeUnspecified:false,startsAt:"2027-01-06T09:00:00+08:00",endsAt:"2027-01-06T10:00:00+08:00"},{id:"unknown-event",kind:"calendar",confirmed:true,allDay:false,endTimeUnspecified:false,startsAt:"2027-01-06T09:00:00+08:00",endsAt:"2027-01-06T10:00:00+08:00"}]},expected:{path:"CURRENT_ACTION_UNVERIFIED",action:"CLARIFY_EXISTING_NOT_DUPLICATE"}},
    {id:"WR18",what:"已确认但时间精度未知，保留原路径待澄清而不重复创建",input:{...base,project_id:"P5",currentActions:[{id:"unknown-time",kind:"calendar",confirmed:true,eventLifecycle:"active",startsAt:"2027-01-06",endsAt:"2027-01-07"}]},expected:{path:"CURRENT_ACTION_UNVERIFIED",action:"CLARIFY_EXISTING_NOT_DUPLICATE"}},
    {id:"WR19",what:"占位结束时间仍晚于现在，但不证明当前承诺；显式未知/未返回均保守",input:{...base,currentActions:[{id:"placeholder",kind:"calendar",confirmed:true,eventLifecycle:"active",allDay:false,endTimeUnspecified:true,startsAt:"2027-01-05T08:30:00+08:00",endsAt:"2027-01-05T09:30:00+08:00"},{id:"missing",kind:"calendar",confirmed:true,eventLifecycle:"active",allDay:false,startsAt:"2027-01-05T08:30:00+08:00",endsAt:"2027-01-05T09:30:00+08:00"}]},expected:{path:"CURRENT_ACTION_UNVERIFIED",action:"CLARIFY_EXISTING_NOT_DUPLICATE"}},
    {id:"WR20",what:"同一源日历还处于全天承诺的当地日期；不按用户时区或UTC提前过期",input:{...base,as_of:"2027-01-05T01:00:00Z",currentActions:[{id:"all-day",kind:"calendar",confirmed:true,eventLifecycle:"active",allDay:true,endTimeUnspecified:false,startDate:"2027-01-04",endDate:"2027-01-05",calendarTimeZone:"America/Los_Angeles",calendarZoneVerified:true}]},expected:{path:"HAS_WAITING_OR_COMMITMENT",action:"DO_NOT_CREATE_DUPLICATE"}},
    {id:"WR21",what:"到了同一源日历排他性结束日，不再把活动算作当前；未来另一时区当天不替代源日历",input:{...base,as_of:"2027-01-05T08:00:00Z",currentActions:[{id:"expired-day",kind:"calendar",confirmed:true,eventLifecycle:"active",allDay:true,endTimeUnspecified:false,startDate:"2027-01-04",endDate:"2027-01-05",calendarTimeZone:"America/Los_Angeles",calendarZoneVerified:true}]},expected:{path:"CURRENT_ACTION_UNVERIFIED",action:"CLARIFY_EXISTING_NOT_DUPLICATE"}},
    {id:"WR22",what:"无可信源时区、非法日期或混合源日期类型不推断全天承诺",input:{...base,currentActions:[{id:"unknown-zone",kind:"calendar",confirmed:true,eventLifecycle:"active",allDay:true,endTimeUnspecified:false,startDate:"2027-01-05",endDate:"2027-01-06"},{id:"invalid-day",kind:"calendar",confirmed:true,eventLifecycle:"active",allDay:true,endTimeUnspecified:false,startDate:"2027-02-30",endDate:"2027-03-02",calendarTimeZone:"Asia/Shanghai",calendarZoneVerified:true},{id:"mixed",kind:"calendar",confirmed:true,eventLifecycle:"active",allDay:true,endTimeUnspecified:false,startDate:"2027-01-05",endDate:"2027-01-06",startsAt:"2027-01-05T00:00:00+08:00",endsAt:"2027-01-06T00:00:00+08:00",calendarTimeZone:"Asia/Shanghai",calendarZoneVerified:true}]},expected:{path:"CURRENT_ACTION_UNVERIFIED",action:"CLARIFY_EXISTING_NOT_DUPLICATE"}}
  ];
  const out=cases.map(c=>{const actual=review(c.input);return {...c,actual,pass:Object.entries(c.expected).every(([k,v])=>JSON.stringify(actual[k])===JSON.stringify(v))}});
  const actual={sameTitle:x("P1V").title===x("P5V").title,differentID:x("P1V").id!==x("P5V").id,current:x("E").occurrence_id,prior:x("E").history[0].occurrence_id,priorStatus:x("E").history[0].status};
  const expected={sameTitle:true,differentID:true,current:"E@2027-01-05",prior:"E@2026-12-29",priorStatus:"completed"};
  out.push({id:"WR15",what:"同名不同ID及本期/历史发生期独立",actual,expected,pass:JSON.stringify(actual)===JSON.stringify(expected)&&x("E").status!=="completed"});
  return out;
}

// Gemini v10 附加场景：日期级仅比较民用日期，不当作精确流逝小时。
// 本函数限固定合成参考时区的日期比较；未实现任意时区或真实回顾持久化。
function civilDayDiff(earlier,later){
 const a=Date.parse(earlier+"T00:00:00Z"),b=Date.parse(later+"T00:00:00Z");
 return (b-a)/86400000
}
export function runV10(fixture){
 const asof=fixture.as_of,day=asof.slice(0,10),orig=id=>fixture.items.find(x=>x.id===id);
 const p3={...orig("P3"),hard_deadline:null,effective_urgency:"not_urgent"};
 const d={...orig("D"),last_progressed_at:"2026-12-15"};
 const base={as_of:asof,coverageComplete:true,lifecycle:"active",currentActions:[]};
 const m1=review({...base,project_id:p3.id,currentActions:[{id:d.id,kind:"next",clarified:false},{id:"D2",kind:"next",clarified:true,predecessorsConfirmed:false}]});
 const dReady=review({...base,project_id:p3.id,currentActions:[{id:d.id,kind:"next",clarified:true,predecessorsConfirmed:true},{id:"D2",kind:"next",clarified:true,predecessorsConfirmed:false}]});
 const w1={id:"W1",status:"waiting_for",asked_at:"2026-12-22",hard_deadline:"2027-01-12"};
 const wait=review({...base,currentActions:[{id:w1.id,kind:"waiting",waitingConfirmed:true}]});
 const p5={...orig("P5"),override_lock:true,effective_urgency:"not_urgent"};
 const remainingHours=(Date.parse(p5.hard_deadline)-Date.parse(asof))/3600000;
 // 仅演示确认过的实际周期内不重复；不声称已有持久化去重或设备观察。
 // 回顾提示独立于硬风险层：周期未知不自动推送回顾，但真实硬风险仍独立展示。
 const key=(cycle,item,signal,evidenceVersion)=>cycle?JSON.stringify([cycle,item,signal,evidenceVersion]):null;
 // 周期提示仅在身份与实质证据版本明确时去重；粘性布尔标记不能绕过同键已见记录。
 const shouldSurface=(cycle,item,signal,evidenceVersion,seen)=>[cycle,item,signal,evidenceVersion].every(x=>typeof x==="string"&&x.trim().length>0)&&!seen.has(key(cycle,item,signal,evidenceVersion));
 const results=[
  {id:"GM07",what:"实质新版本已见过，粘性materialChange=true不得反复提示",expected:{first:true,repeated:false},actual:{first:shouldSurface("review-01","W1","waiting","v2",new Set([key("review-01","W1","waiting","v1")]),true),repeated:shouldSurface("review-01","W1","waiting","v2",new Set([key("review-01","W1","waiting","v2")]),true)}},
  {id:"GM08",what:"周期、来源事项、提示类型或实质证据版本缺失，不自动发周期提示",expected:{noVersion:false,blankVersion:false,noItem:false,noSignal:false,noCycle:false},actual:{noVersion:shouldSurface("review-01","W1","waiting",null,new Set()),blankVersion:shouldSurface("review-01","W1","waiting"," ",new Set()),noItem:shouldSurface("review-01",null,"waiting","v2",new Set()),noSignal:shouldSurface("review-01","W1",null,"v2",new Set()),noCycle:shouldSurface(null,"W1","waiting","v2",new Set())}},
  {id:"GM01",what:"M1距最后已记录推进的民用日期差，不等于证实持续停滞",expected:{daysSinceRecorded:21,path:"CURRENT_ACTION_UNVERIFIED",planStart:null,importance:"high",urgency:"not_urgent"},actual:{daysSinceRecorded:civilDayDiff(d.last_progressed_at,day),path:m1.path,planStart:d.plan_start,importance:p3.importance,urgency:p3.effective_urgency}},
  {id:"GM02",what:"D未排期却明确可执行；不能将0排期当0下一行动",expected:{path:"HAS_CONFIRMED_NEXT_ACTION",nextIds:["D"],planStart:null},actual:{path:dReady.path,nextIds:dReady.nextIds,planStart:d.plan_start}},
  {id:"GM03",what:"M2等候与日期级截止只是民用日期差，无约定回访则未知",expected:{daysSinceAsked:14,daysToDueDate:7,followup:"WAITING_FOLLOWUP_UNKNOWN",action:"DO_NOT_CREATE_DUPLICATE"},actual:{daysSinceAsked:civilDayDiff(w1.asked_at,day),daysToDueDate:civilDayDiff(day,w1.hard_deadline),followup:wait.followup,action:wait.action}},
  {id:"GM04",what:"P5客观2h风险与人工不急锁并存",expected:{remainingHours:2,lock:true,effective:"not_urgent"},actual:{remainingHours,lock:p5.override_lock,effective:p5.effective_urgency}},
  {id:"GM05",what:"同一已确认回顾周期不重复提示；实质新风险例外；未知周期不自动推送",expected:{first:true,repeat:false,newRisk:true,unknownCycle:false},actual:{first:shouldSurface("review-01","W1","waiting","v1",new Set()),repeat:shouldSurface("review-01","W1","waiting","v1",new Set([key("review-01","W1","waiting","v1")])),newRisk:shouldSurface("review-01","W1","waiting","v2",new Set([key("review-01","W1","waiting","v1")]),true),unknownCycle:shouldSurface(null,"W1","waiting","v1",new Set())}},
  {id:"GM06",what:"同一回顾周期不同事项/发生期独立展现，不按标题或周期全局吞掉",expected:{sameSeen:false,otherItem:true,otherOccurrence:true},actual:{sameSeen:shouldSurface("review-01","E@2027-01-05","review","v1",new Set([key("review-01","E@2027-01-05","review","v1")])),otherItem:shouldSurface("review-01","P1V","review","v1",new Set([key("review-01","P5V","review","v1")])),otherOccurrence:shouldSurface("review-01","E@2027-01-12","review","v1",new Set([key("review-01","E@2027-01-05","review","v1")]))}}
 ];
 return results.map(x=>({...x,pass:JSON.stringify(x.actual)===JSON.stringify(x.expected)}))
}