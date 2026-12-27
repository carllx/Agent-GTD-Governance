// GTD-03 固定合成夹具：仅逻辑及事件处理函数级测试；不加载真实浏览器，不连账号。
// 调用：import {verifyProjection} from './GTD-03-projection-logic-test.mjs';
// const result = verifyProjection(htmlTxt, fixtureTxt); result.independent.failed 为失败用例。
export function verifyProjection(html, fixtureRaw) {
  const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  if(scripts.length!==2) throw Error("预期两个内联脚本");
  const fixtureExact=scripts[0]===fixtureRaw;
  const stub=new Map();
  const dom={getElementById(id){if(id==="fixture")return {textContent:scripts[0]};
    if(!stub.has(id))stub.set(id,{addEventListener(){},replaceChildren(){},insertAdjacentHTML(){},showModal(){},close(){},value:"",checked:false});return stub.get(id)},
    addEventListener(){},querySelectorAll(){return []}};
  // 只执行已审查的本仓固定版本 HTML；替换末尾 render，禁止把此层证据称为 DOM/拖拽实测。
  const code=scripts[1].replace(/\brender\(\);\s*$/,"");
  const api=new Function("document",code+`
      render=()=>{};return {logicalSelftest,compute,commitPlan,preview,by,getItems:()=>copy(items),
      apply:()=>$('apply').onclick(),cancel:()=>$('cancel').onclick(),
      input:(v)=>{$('newstart').value=v;$('newstart').oninput()},
      isDisabled:()=>$('apply').disabled,classify,
      reset:()=>{$('reset').onclick()},stale:()=>{rev++},anchoredStart,grabbedOffset}`)(dom);
  const embedded=api.logicalSelftest(), before=api.getItems();
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const checks=[], assert=(name,pass)=>checks.push({name,pass:!!pass});
  const rejects=f=>{try{f();return false}catch(e){return true}};
  api.preview("P1");api.input("2027-01-08");
  assert("P1 默认父范围预览拒绝确定越截止",api.isDisabled());api.cancel();
  assert("取消后全量基线不变",eq(before,api.getItems()));
  api.preview("B");api.input("2027-01-06T16:00");
  assert("B 硬截止/依赖冲突在确认按钮被阻断",api.isDisabled());api.apply();
  assert("强行调用确认处理函数仍不写",eq(before,api.getItems()));api.cancel();
  api.preview("B");api.input("2027-01-05T14:00");
  assert("B 合法+1h预览可以确认",!api.isDisabled());api.apply();
  const moved=api.getItems(), b=moved.find(i=>i.id==="B"), baselineB=before.find(i=>i.id==="B");
  assert("确认只改 B 计划两字段",eq(b,{...baselineB,plan_start:"2027-01-05T14:00:00+08:00",plan_end:"2027-01-05T16:00:00+08:00"})&&moved.filter(i=>i.id!=="B").every(i=>eq(i,before.find(j=>j.id===i.id))));
  api.reset();api.preview("B");api.input("2027-01-05T14:00");api.stale();api.apply();
  assert("本地旧预览版本被拒绝",eq(before,api.getItems()));
  api.reset();api.classify("P1","low","not_urgent");
  assert("P1 仅改重要性，不暗锁紧迫",eq(api.by("P1"),{...before.find(i=>i.id==="P1"),importance:"low"}));api.reset();
  assert("缺依赖记录时阻断",api.compute("D2","2027-01-20","single",before.filter(i=>i.id!=="D")).blocked);
  const gap=api.compute("B","2027-01-04T13:00","single",before);
  assert("父计划范围偏差必须显式确认",!gap.blocked&&gap.ackRequired&&gap.issues.some(a=>a.key==="parent:P1S:B"));
  const bad=api.compute("B","2027-01-06T16:00","single",before);
  assert("绕开 UI 直接提交被阻断的提案也被拒绝",rejects(()=>api.commitPlan(before,bad)));
  assert("没有父偏差确认直接提交被拒绝",rejects(()=>api.commitPlan(before,gap)));
  const acknowledged=api.commitPlan(before,gap,true);
  assert("明确确认父范围偏差，不改父或硬截止",eq(acknowledged.find(i=>i.id==="P1S"),before.find(i=>i.id==="P1S"))&&acknowledged.find(i=>i.id==="B").hard_deadline===baselineB.hard_deadline);
  const good=api.compute("B","2027-01-05T14:00","single",before);
  const changed=JSON.parse(JSON.stringify(before));changed.find(i=>i.id==="C").plan_start="2027-01-06T14:00:00+08:00";
  assert("旧基线被核心写函数拒绝",rejects(()=>api.commitPlan(changed,good)));
  assert("篡改 proposal.blocked 不能绕过写边界",rejects(()=>api.commitPlan(before,{...bad,blocked:false},true)));
  assert("多日条抓取偏移换算正确",api.anchoredStart("2027-01-09",api.grabbedOffset("2027-01-05","2027-01-06"))==="2027-01-08");
  const summary=a=>({passed:a.filter(q=>q.pass).length,total:a.length,failed:a.filter(q=>!q.pass),checks:a});
  return {fixtureExact,embedded:summary(embedded),independent:summary(checks),limitations:"DOM stub，render 已关闭；并非真实交互、远端 CAS 或提醒同步测试。"};
}