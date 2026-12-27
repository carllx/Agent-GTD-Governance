// GTD-03: 简化合成设计门；不是生产同步器、真实CAS或完整三方一致性证明。
// 无依赖、无网络、无文件和账户读写。Node: node <file>.mjs
const base={id:"B",generation:"g1",status:"active",importance:"high",start:13,end:15,cutoff:18};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const groups=[["importance"],["start","end"],["cutoff"],["status"]];
// 原始8例中的候选逻辑原样保留；注意其已知缺陷。
const merge=(b,current,proposal,opts={})=>{if(!b||current.id!==b.id||proposal.id!==b.id||current.generation!==b.generation)return {state:"HOLD_ID_BASE"};if(current.status==="cancelled")return {state:"HOLD_TOMBSTONE",current,proposal};const conflicts=[],next={...current};for(const g of groups){const a=g.map(k=>b[k]),c=g.map(k=>current[k]),p=g.map(k=>proposal[k]);if(eq(a,p)||eq(c,p))continue;if(!eq(a,c)){conflicts.push({group:g,base:a,current:c,proposed:p});continue}g.forEach((k,i)=>next[k]=p[i])}if(conflicts.length)return {state:"HOLD_CONFLICT",conflicts,current,proposal};if(next.start>=next.end||next.end>next.cutoff)return {state:"HOLD_INVARIANT",current,proposal,next};if(eq(current,next))return {state:"NO_CHANGE"};if(!opts.atomic)return {state:"HOLD_NO_CAS",next};return {state:"CANDIDATE",next}};
const tests=[
["disjoint", {...base,importance:"low"}, {...base,start:14,end:16}, {atomic:true},"CANDIDATE"],
["same schedule conflict", {...base,start:14,end:16}, {...base,start:15,end:17}, {atomic:true},"HOLD_CONFLICT"],
["cross start end", {...base,start:14}, {...base,end:14}, {atomic:true},"HOLD_CONFLICT"],
["cross group deadline", {...base,cutoff:16}, {...base,end:17}, {atomic:true},"HOLD_INVARIANT"],
["offline cancel", {...base,status:"cancelled"}, {...base,start:14,end:16}, {atomic:true},"HOLD_TOMBSTONE"],
["identical retry", {...base,start:14,end:16}, {...base,start:14,end:16}, {atomic:true},"NO_CHANGE"],
["missing atomic", {...base,importance:"low"}, {...base,start:14,end:16}, {atomic:false},"HOLD_NO_CAS"],
["old generation", {...base,generation:"g2"}, {...base,start:14,end:16}, {atomic:true},"HOLD_ID_BASE"]];
const original=tests.map(([id,c,p,opt,expect])=>({id,expect,actual:merge(base,c,p,opt)}));
const negative=[
["proposal gen mismatch",base,{...base,generation:"g0",start:14,end:16},"HOLD_ID_BASE"],
["completed late edit",{...base,status:"completed"},{...base,start:14,end:16},"HOLD_TERMINAL"],
["partial proposal",base,{id:"B",generation:"g1",start:14,end:16},"HOLD_INCOMPLETE_PROPOSAL"]];
const guard=(base,current,proposal)=>{if(!base||!current||!proposal||[current,proposal].some(x=>x.id!==base.id||x.generation!==base.generation))return "HOLD_ID_BASE";if(["cancelled","completed"].includes(current.status))return "HOLD_TERMINAL";if([base,current,proposal].some(x=>["importance","start","end","cutoff","status"].some(k=>!Object.hasOwn(x,k)||x[k]===undefined)))return "HOLD_INCOMPLETE_PROPOSAL";return "CONTINUE_EXISTING_CANDIDATE_GATE"};
const counterexamples=negative.map(([id,c,p,expected])=>({id,expected,actual:merge(base,c,p,{atomic:true}),actualNoCAS:merge(base,c,p,{atomic:false}),guard:guard(base,c,p)}));
const guardControl=guard(base,{...base,importance:"low"},{...base,start:14,end:16});
// ABA 独立演示：重放幂等不能仅以当前值和基线是否相等判定。
const B={id:"B",generation:"g1",start:13,end:15,status:"active"};
const A={...B,start:14,end:16};
const simplistic=(baseline,cur,p)=>JSON.stringify(cur)===JSON.stringify(baseline)?p:cur;
const first=simplistic(B,B,A);
const revert=simplistic(A,first,B);
const lateDuplicate=simplistic(B,revert,A);
const received=new Set(["op-A","op-human-revert"]);
const receiptGuard=received.has("op-A")?revert:simplistic(B,revert,A);
const aba={first,revert,lateDuplicate,receiptGuard,duplicateWouldUndoRevert:!eq(lateDuplicate,revert),sameBaselineABA:eq(revert,B),guardPreservesRevert:eq(receiptGuard,revert)};
const summary={original:original.filter(x=>x.expected===x.actual.state||x.expect===x.actual.state).length,expectedOldFailures:counterexamples.filter(x=>x.actual.state==="CANDIDATE"&&x.expected!==x.actual.state&&x.actualNoCAS.state==="HOLD_NO_CAS").length,guardRejects:counterexamples.filter(x=>x.guard===x.expected).length,guardControl,aba:aba.duplicateWouldUndoRevert&&aba.sameBaselineABA&&aba.guardPreservesRevert};
console.log(JSON.stringify({original,counterexamples,guardControl,aba,summary},null,2));
if(summary.original!==8||summary.expectedOldFailures!==3||summary.guardRejects!==3||summary.guardControl!=="CONTINUE_EXISTING_CANDIDATE_GATE"||!summary.aba)throw new Error("Synthetic expectation mismatch");
// 已知未覆盖：字段授权、发生期、版本及回执持久化、CAS、缺失证据/真实 null 语义、时间精度、跨项目依赖等。
