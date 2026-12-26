// GTD-03 项目推进路径周回顾：纯合成。只输出审查建议，不读/写真任务，不设新提醒。
function instant(s) {
  return typeof s==="string" && /T/.test(s) && /(Z|[+-]\d{2}:\d{2})$/.test(s) ? Date.parse(s) : NaN;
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
  if(waits.length||p.currentActions.some(x=>x.kind==="calendar"&&x.confirmed===true))return {...base,...extra,path:"HAS_WAITING_OR_COMMITMENT",action:followupDue.length?"PROPOSE_EXISTING_FOLLOWUP_NOT_SEND":"DO_NOT_CREATE_DUPLICATE"};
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
    {id:"WR11",what:"已确认Calendar承诺，勿建同义待办",input:{...base,project_id:"P5",currentActions:[{id:"F",kind:"calendar",confirmed:true}]},expected:{path:"HAS_WAITING_OR_COMMITMENT",action:"DO_NOT_CREATE_DUPLICATE"}},
    {id:"WR12",what:"实际验证完成当前回顾周期，才认回顾完成；仍不说明业务进度",input:{...base,project_id:"P3",review:{cycle_id:"review-01",due_at:"2027-01-05T08:00:00+08:00",completed_cycle_id:"review-01",completed_at:"2027-01-05T08:30:00+08:00",completion_verified:true}},expected:{cadence:"REVIEW_RECORDED",path:"NO_CURRENT_PATH_CONFIRMED"}},
    {id:"WR13",what:"未来回顾时间/普通更新时间不能冒作本周期已完成",input:{...base,project_id:"P3",review:{cycle_id:"review-01",due_at:"2027-01-05T08:00:00+08:00",completed_cycle_id:"review-01",completed_at:"2027-01-05T09:30:00+08:00",completion_verified:true},updated_at:"2027-01-05T08:55:00+08:00"},expected:{cadence:"REVIEW_DUE"}},
    {id:"WR14",what:"明确已知下一步和等待回访同时保留，不互相覆盖",input:{...base,project_id:"P1",currentActions:[{id:"B",kind:"next",clarified:true,predecessorsConfirmed:true},{id:"P1V",kind:"waiting",waitingConfirmed:true,followupConfirmed:true,followupAt:"2027-01-05T08:00:00+08:00"}]},expected:{path:"HAS_CONFIRMED_NEXT_ACTION",followup:"WAITING_FOLLOWUP_DUE",nextIds:["B"],followupDue:["P1V"]}}
  ];
  const out=cases.map(c=>{const actual=review(c.input);return {...c,actual,pass:Object.entries(c.expected).every(([k,v])=>JSON.stringify(actual[k])===JSON.stringify(v))}});
  const actual={sameTitle:x("P1V").title===x("P5V").title,differentID:x("P1V").id!==x("P5V").id,current:x("E").occurrence_id,prior:x("E").history[0].occurrence_id,priorStatus:x("E").history[0].status};
  const expected={sameTitle:true,differentID:true,current:"E@2027-01-05",prior:"E@2026-12-29",priorStatus:"completed"};
  out.push({id:"WR15",what:"同名不同ID及本期/历史发生期独立",actual,expected,pass:JSON.stringify(actual)===JSON.stringify(expected)&&x("E").status!=="completed"});
  return out;
}