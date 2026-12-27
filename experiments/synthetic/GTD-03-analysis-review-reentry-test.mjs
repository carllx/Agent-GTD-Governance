// 合成回归；保留原 b3dbe787 测试源和历史18例，不修改窗口原文件。
// 使用 node experiments/synthetic/GTD-03-analysis-review-reentry-test.mjs
import {readFileSync} from "node:fs";
export function verify(raw){
const excerpt=raw.slice(raw.indexOf("const key="),raw.indexOf("export function run(")).replace("export function windowFor","function windowFor");
const old=new Function(excerpt+";return windowFor")();
function parse(s){
 if(typeof s!=="string")return NaN;
 const m=s.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/);
 if(!m)return NaN; const [y,mo,d,h,min,sec]=m.slice(1,7).map(x=>Number(x||0));
 if(mo<1||mo>12||d<1||d>31||h>23||min>59||sec>59)return NaN;
 const dt=new Date(Date.UTC(y,mo-1,d,h,min,sec)); if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==mo-1||dt.getUTCDate()!==d)return NaN;
 return Date.parse(s);
}
const revised=excerpt.replace('const key=',"const parse="+parse.toString()+";const key=").replace('coverageComplete=false,actions={}','coverageComplete=false,actions={},as_of=null').replace('const exit=cmd?.mode==="exit"&&semantic(x)&&cmd.evidenceVersion===x.evidenceVersion;', 'const when=parse(cmd?.snooze_until),now=parse(as_of); const matchingExit=cmd?.mode==="exit"&&semantic(x)&&cmd.evidenceVersion===x.evidenceVersion; const exit=matchingExit&&Number.isFinite(when)&&Number.isFinite(now)&&when>now; const due=matchingExit&&!exit;').replace('const pending=!exit&&(join||(actionable&&(!current||x.reviewRequired===true)));','const pending=!exit&&(join||((actionable||due)&&(!current||x.reviewRequired===true)));').replace('needsAnalysis:pending,reasons','needsAnalysis:pending,canClassify:kind(x)!=="unknown"&&(["active","waiting","paused","someday"].includes(x.status)),reasons');
const revised2=revised.replace('const due=matchingExit&&!exit;', 'const explicitReview=cmd?.mode==="exit"&&typeof cmd.evidenceVersion==="string"&&cmd.evidenceVersion.trim().length>0&&Number.isFinite(when); const due=(matchingExit||explicitReview)&&!exit;');
const previous=new Function(revised+";return windowFor")(), patch=new Function(revised2+";return windowFor")();
const x={id:"R",kind:"task",status:"active",risk:"clear",evidenceVersion:"v1"}, k=JSON.stringify(["R",null]), NOW="2027-01-05T09:00:00+08:00";
const options=(until,as_of=NOW,version="v1")=>({as_of,actions:{[k]:{mode:"exit",evidenceVersion:version,snooze_until:until}}});
const cases=[
["R01",[{...x,risk:"high",status:"waiting"}],{},r=>r.highRisk.length===1&&r.analysis.length===0&&r.highRisk[0].canClassify===true],
["R02",[x],options("2027-01-05T10:00:00+08:00","2027-01-05T02:00:00Z"),r=>r.analysis.length===1],
["R03",[{...x,mtime:"later"}],options("2027-01-05T10:00:00+08:00"),r=>r.analysis.length===0],
["R04",[x],options(null),r=>r.analysis.length===1],
["R05",[x],options("2027-02-31T10:00:00+08:00"),r=>r.analysis.length===1],
["R06",[x],options("2027-01-05T10:00:00",null),r=>r.analysis.length===1],
["R07",[{...x,evidenceVersion:"v2",risk:"high"}],options("2027-01-05T10:00:00+08:00"),r=>r.highRisk.length===1&&r.highRisk[0].needsAnalysis===true&&r.analysis.length===0],
["R08",[{...x,status:"cancelled",risk:"high"},{...x,id:"C",status:"completed",risk:"high"}],options("2027-01-05T08:00:00+08:00"),r=>r.analysis.length===0&&r.highRisk.length===0],
["R09",[{...x,status:"waiting"}],options("2027-01-05T10:00:00+08:00","2027-01-05T10:00:00+08:00"),r=>r.analysis.length===1&&r.analysis[0].id==="R"],
["R10",[{...x,status:"waiting",evidenceVersion:"v2"}],options("2027-01-05T10:00:00+08:00"),r=>r.analysis.length===1&&r.analysis[0].id==="R"]
];
const results=cases.map(([id,items,opt,check])=>({id,old:check(old(items,opt)),previous:check(previous(items,opt)),candidate:check(patch(items,opt))}));
const summary={historical8:results.slice(0,8).filter(x=>x.old).length,firstCandidate8:results.slice(0,8).filter(x=>x.previous).length,firstCandidateR09R10:results.slice(8).filter(x=>x.previous).length,newCandidate:results.filter(x=>x.candidate).length};
if(summary.historical8!==3||summary.firstCandidate8!==8||summary.firstCandidateR09R10!==1||summary.newCandidate!==10)throw new Error("unexpected regression result");
return {results,summary};
}
const raw=readFileSync(new URL("./GTD-03-analysis-window-test.mjs",import.meta.url),"utf8");
console.log(JSON.stringify(verify(raw),null,2));
