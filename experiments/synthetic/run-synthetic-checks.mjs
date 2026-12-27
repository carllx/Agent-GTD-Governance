// 无第三方依赖，只运行已核验的固定合成资产；不访问任何账号。
import {readFileSync} from "node:fs";
import {verifyProjection} from "./GTD-03-projection-logic-test.mjs";
import {run as weeklyRun,runV10} from "./GTD-03-weekly-review-test.mjs";
import {run as syncRun} from "./GTD-03-sync-safety-gate-test.mjs";

function summarize(projection, weekly, extra, sync) {
  const groups=[
    {name:"交互小样内置逻辑", expected:29, total:projection.embedded.total, passed:projection.embedded.passed},
    {name:"交互独立组合逻辑", expected:16, total:projection.independent.total, passed:projection.independent.passed},
    {name:"周回顾", expected:15, total:weekly.length, passed:weekly.filter(x=>x.pass===true).length},
    {name:"周回顾补充反例", expected:8, total:extra.length, passed:extra.filter(x=>x.pass===true).length},
    {name:"同步安全门槛", expected:33, total:sync.length, passed:sync.filter(x=>x.pass===true).length}
  ];
  const fixtureExact=projection.fixtureExact===true;
  return {fixtureExact,groups,passed:groups.reduce((a,g)=>a+g.passed,0),total:groups.reduce((a,g)=>a+g.total,0),ok:fixtureExact&&groups.every(g=>g.total===g.expected&&g.passed===g.expected),limitations:"纯合成逻辑：不等于真实浏览器交互、远端条件写、同步或设备提醒。"};
}

try {
  const fixtureRaw=readFileSync(new URL("./GTD-03-5P-V1.json",import.meta.url),"utf8");
  const html=readFileSync(new URL("./GTD-03-projection-v1.html",import.meta.url),"utf8");
  const fixture=JSON.parse(fixtureRaw);
  const result=summarize(verifyProjection(html,fixtureRaw),weeklyRun(fixture),runV10(fixture),syncRun());
  console.log(JSON.stringify(result,null,2));
  if(!result.ok) process.exitCode=1;
} catch (error) {
  console.error("合成回归执行失败：",error);
  process.exitCode=1;
}
