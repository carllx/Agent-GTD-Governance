// GTD-02：新建操作收据候选，纯合成；不执行网络、不实现持久化或CAS。
// root独立实现；输入仅来自经事实验证的宿主适配器，不接自然语言或真实数据。
const str=x=>typeof x==='string'&&x.length>0&&x===x.trim()&&!/[\u0000-\u001f\u007f]/.test(x);
const key=x=>Array.isArray(x)&&x.length===3&&x.every(v=>str(v)&&!v.startsWith('@')&&!v.startsWith('~'))&&['google-tasks-rest','google-calendar-event','notion-page','agent-message'].includes(x[0])?JSON.stringify(x):null;
// JSON 数据结构语义相等：对象键序无关、数组位置有意义；非JSON/稀疏/过深值拒绝，避免 stringify 丢失信息。
function same(a,b,depth=0){
 if(depth>16)return false;
 if(a===null||b===null)return a===b;
 if(typeof a!==typeof b)return false;
 if(typeof a==='string'||typeof a==='boolean')return a===b;
 if(typeof a==='number')return Number.isFinite(a)&&Number.isFinite(b)&&a===b;
 if(typeof a!=='object')return false;
 const array=Array.isArray(a);if(array!==Array.isArray(b))return false;
 if(array){
  if(a.length!==b.length||Object.keys(a).length!==a.length||Object.keys(b).length!==b.length||Reflect.ownKeys(a).length!==a.length+1||Reflect.ownKeys(b).length!==b.length+1)return false;
  for(let i=0;i<a.length;i++){const x=Object.getOwnPropertyDescriptor(a,String(i)),y=Object.getOwnPropertyDescriptor(b,String(i));if(!x||!y||!Object.hasOwn(x,'value')||!Object.hasOwn(y,'value')||!same(x.value,y.value,depth+1))return false;}
  return true;
 }
 if(![Object.prototype,null].includes(Object.getPrototypeOf(a))||![Object.prototype,null].includes(Object.getPrototypeOf(b)))return false;
 const ak=Object.keys(a),bk=Object.keys(b);if(ak.length!==bk.length||Reflect.ownKeys(a).length!==ak.length||Reflect.ownKeys(b).length!==bk.length)return false;
 for(const k of ak){const x=Object.getOwnPropertyDescriptor(a,k),y=Object.getOwnPropertyDescriptor(b,k);if(!y||!y.enumerable||!Object.hasOwn(x,'value')||!Object.hasOwn(y,'value')||!same(x.value,y.value,depth+1))return false;}
 return true;
}
const out=(state,extra={})=>({state,willWrite:false,retry:false,...extra});
function classifyRoute(i){
 if(!i||!key(i.source)||!str(i.generation)||i.explicit!==true)return out('CLARIFY');
 if(i.kind==='fixed-event'&&i.source[0]==='google-calendar-event')return out('CALENDAR_ONLY');
 if(i.kind==='light-task'&&i.source[0]==='google-tasks-rest')return out('SOURCE_ONLY');
 if(i.kind==='managed-action'&&(i.source[0]==='google-tasks-rest'||i.source[0]==='agent-message'||i.source[0]==='google-calendar-event'))return out('NOTION_BIND_CANDIDATE');
 return out('CLARIFY');
}
function validOp(i){return i&&str(i.sourceScope)&&str(i.targetScope)&&classifyRoute(i).state==='NOTION_BIND_CANDIDATE'&&str(i.opId)&&str(i.sourceVersion)&&str(i.targetContainer)&&str(i.fingerprint)&&Array.isArray(i.desired)&&i.desired.length===2&&str(i.desired[0])&&(i.desired[1]===null||str(i.desired[1]));}
// null 是明确无日期；空字符串、缺失或其他类型不得伪造日期。
function validReceipt(r){if(!r||!validOp(r.intent))return false;const own=k=>Object.prototype.hasOwnProperty.call(r,k);switch(r.stage){case 'SUBMITTED':case 'UNKNOWN_HOLD':return !own('id')&&!own('version');case 'ACKED':return str(r.id)&&!own('version');case 'RECONCILED':return str(r.id)&&str(r.version);default:return false;}}
// Google Tasks REST supports cross-list moves; same opaque task ID in another list is ambiguous, not an automatic rebind.
function crossListAlias(a,b){return a.sourceScope===b.sourceScope&&a.source[0]==='google-tasks-rest'&&b.source[0]==='google-tasks-rest'&&a.source[2]===b.source[2]&&a.source[1]!==b.source[1];}
function fp(i){return JSON.stringify([i.sourceScope,i.targetScope,i.source,i.generation,i.sourceVersion,i.targetContainer,i.fingerprint,i.desired]);}
function prepare(i,ledger,proof){
 if(!validOp(i)||!Array.isArray(ledger)||ledger.some(r=>!validReceipt(r)))return out('INVALID_INPUT_HOLD');
 // 每次只使用一个经宿主核实的源账户/目标工作区；不同账户的账本不混用。
 if(proof?.sourceScope!==i.sourceScope||proof?.targetScope!==i.targetScope||key(proof?.source)!==key(i.source)||proof?.targetContainer!==i.targetContainer||ledger.some(r=>r.intent.sourceScope!==i.sourceScope||r.intent.targetScope!==i.targetScope))return out('SCOPE_IDENTITY_HOLD');
 if(ledger.some(r=>crossListAlias(r.intent,i)))return out('POSSIBLE_MOVED_TASK_HOLD');
 if(ledger.some(r=>r.intent.targetContainer===i.targetContainer&&r.intent.fingerprint===i.fingerprint&&r.intent.opId!==i.opId))return out('MARKER_COLLISION_HOLD');
 const hits=ledger.filter(r=>key(r.intent.source)===key(i.source)||r.intent.opId===i.opId);
 if(hits.length>1)return out('DUPLICATE_LEDGER_HOLD');
 if(hits.length===1){
  const r=hits[0];
  if(r.intent.opId===i.opId&&fp(r.intent)===fp(i))return out('HISTORY_ONLY_RECHECK_LIVE',{stage:r.stage});
  return out('SOURCE_OR_OP_ALREADY_RESERVED_HOLD');
 }
 if(proof?.explicitAuthority!==true||proof.singleWriter!==true||proof.scopeComplete!==true||proof.identityNoAlias!==true||proof.durableAppendAvailable!==true||proof.priorAttemptNeverSent!==true||proof.sourceVersion!==i.sourceVersion||proof.bindingCount!==0)return out('PREFLIGHT_HOLD');
 // 要先可靠持久化 SUBMITTED；不能据此自动发请求，未知永不重发。
 return out('PERSIST_BEFORE_SEND_CANDIDATE',{receipt:{intent:JSON.parse(JSON.stringify(i)),stage:'SUBMITTED'}});
}
function response(r,wire){
 if(!validReceipt(r)||r.stage!=='SUBMITTED')return out('HISTORY_ONLY_RECHECK_LIVE');
 const i=r.intent;
 if(wire?.trusted===true&&wire.wireCount===1&&wire.fingerprint===fp(i)&&wire.opId===i.opId&&wire.sourceScope===i.sourceScope&&wire.targetScope===i.targetScope&&wire.container===i.targetContainer&&str(wire.resultId)&&['SUCCESS','TRUSTED_COMMITTED_ID'].includes(wire.outcome))
 return out('ACK_ID_RECHECK',{receipt:{...r,stage:'ACKED',id:wire.resultId}});
 return out('UNKNOWN_HOLD',{receipt:{...r,stage:'UNKNOWN_HOLD'}});
}
function reconcile(r,source,target,ledger){
 if(!validReceipt(r)||!Array.isArray(ledger)||!['ACKED','RECONCILED'].includes(r.stage))return out('UNKNOWN_HOLD_NO_REPLAY');
 const i=r.intent;
 if(ledger.some(x=>!validReceipt(x)||x.intent.sourceScope!==i.sourceScope||x.intent.targetScope!==i.targetScope)||ledger.filter(x=>x.intent?.opId===i.opId&&same(x,r)).length!==1||ledger.filter(x=>x.intent?.opId===i.opId).length!==1||ledger.filter(x=>key(x.intent?.source)===key(i.source)).length!==1||ledger.some(x=>x.intent?.opId!==i.opId&&x.intent?.targetContainer===i.targetContainer&&x.id===r.id))return out('IDENTITY_COLLISION_HOLD');
 if(ledger.some(x=>crossListAlias(x.intent,i)))return out('POSSIBLE_MOVED_TASK_HOLD');
 if(source?.verified!==true||source.sourceScope!==i.sourceScope||key(source.source)!==key(i.source)||source.generation!==i.generation||source.version!==i.sourceVersion||source.lifecycle!=='active')return out('SOURCE_CHANGED_OR_UNKNOWN_HOLD');
 if(target?.verified!==true||target.targetScope!==i.targetScope||target.id!==r.id||target.container!==i.targetContainer||target.matchingCount!==1||target.lifecycle!=='active'||!str(target.version)||target.marker!==i.fingerprint||!same(target.fields,i.desired))return out('TARGET_CHANGED_OR_UNKNOWN_HOLD');
 if(r.stage==='RECONCILED'&&r.version!==target.version)return out('TARGET_CHANGED_OR_UNKNOWN_HOLD');
 return out('CURRENT_MATCH_OBSERVED',{receipt:{...r,stage:'RECONCILED',version:target.version}});
}
function run(){
 const i={sourceScope:'fixture-account-A',targetScope:'fixture-workspace-A',source:['google-tasks-rest','fixture-list','taskA'],generation:'g1',sourceVersion:'s1',targetContainer:'fixture-notion',fingerprint:'fixture-marker-A',desired:['相同标题','2030-01-01'],kind:'managed-action',explicit:true,opId:'opA'};
 const g={sourceScope:i.sourceScope,targetScope:i.targetScope,source:i.source,targetContainer:i.targetContainer,explicitAuthority:true,singleWriter:true,scopeComplete:true,identityNoAlias:true,durableAppendAvailable:true,priorAttemptNeverSent:true,sourceVersion:'s1',bindingCount:0};
 const p=prepare(i,[],g),r=p.receipt;
 const w={sourceScope:i.sourceScope,targetScope:i.targetScope,trusted:true,wireCount:1,fingerprint:fp(i),opId:'opA',container:'fixture-notion',resultId:'N-A',outcome:'SUCCESS'};
 const a=response(r,w).receipt,source={verified:true,sourceScope:i.sourceScope,source:i.source,generation:'g1',version:'s1',lifecycle:'active'},target={verified:true,targetScope:i.targetScope,id:'N-A',container:'fixture-notion',matchingCount:1,lifecycle:'active',version:'v1',marker:i.fingerprint,fields:i.desired};
 const yes=reconcile(a,source,target,[a]),h=yes.receipt;
 const cases=[
 ['明确纳管仅候选',()=>p.state==='PERSIST_BEFORE_SEND_CANDIDATE'&&!p.willWrite],
 ['不同命名空间/同opaque ID不合并',()=>prepare({...i,opId:'opB',fingerprint:'fixture-marker-B',source:['agent-message','fixture-list','taskA']},[h],{...g,source:['agent-message','fixture-list','taskA']}).state==='PERSIST_BEFORE_SEND_CANDIDATE'],
 ['同名同日不同ID',()=>prepare({...i,opId:'opB',fingerprint:'fixture-marker-B',source:['google-tasks-rest','fixture-list','taskB']},[h],{...g,source:['google-tasks-rest','fixture-list','taskB']}).state==='PERSIST_BEFORE_SEND_CANDIDATE'],
 ['新op同源阻止重建',()=>prepare({...i,opId:'opB',fingerprint:'fixture-marker-B'},[h],g).state==='SOURCE_OR_OP_ALREADY_RESERVED_HOLD'],
 ['代际变更不绕过',()=>prepare({...i,opId:'opB',fingerprint:'fixture-marker-B',generation:'g2'},[h],g).state==='SOURCE_OR_OP_ALREADY_RESERVED_HOLD'],
 ['同op跨源冲突',()=>prepare({...i,source:['google-tasks-rest','fixture-list','taskB']},[h],{...g,source:['google-tasks-rest','fixture-list','taskB']}).state==='SOURCE_OR_OP_ALREADY_RESERVED_HOLD'],
 ['重启只读核对',()=>prepare(i,JSON.parse(JSON.stringify([r])),g).state==='HISTORY_ONLY_RECHECK_LIVE'],
 ['无ID未知不重试',()=>{const u=response(r,{outcome:'TIMEOUT'}).receipt;return prepare(i,[u],g).state==='HISTORY_ONLY_RECHECK_LIVE'&&reconcile(u,source,target,[u]).state==='UNKNOWN_HOLD_NO_REPLAY'}],
 ['不可信ID拒绝',()=>response(r,{...w,trusted:false}).state==='UNKNOWN_HOLD'],
 ['重复wire拒绝',()=>response(r,{...w,wireCount:2}).state==='UNKNOWN_HOLD'],
 ['可信同请求回执+精确读回',()=>yes.state==='CURRENT_MATCH_OBSERVED'],
 ['源新版',()=>reconcile(h,{...source,version:'s2'},target,[h]).state==='SOURCE_CHANGED_OR_UNKNOWN_HOLD'],
 ['取消',()=>reconcile(h,source,{...target,lifecycle:'cancelled'},[h]).state==='TARGET_CHANGED_OR_UNKNOWN_HOLD'],
 ['缺失目标',()=>reconcile(h,source,null,[h]).state==='TARGET_CHANGED_OR_UNKNOWN_HOLD'],
 ['重复绑定',()=>reconcile(h,source,{...target,matchingCount:2},[h]).state==='TARGET_CHANGED_OR_UNKNOWN_HOLD'],
 ['缺现版本',()=>reconcile(h,source,{...target,version:undefined},[h]).state==='TARGET_CHANGED_OR_UNKNOWN_HOLD'],
 ['原样字段但新目标版本',()=>reconcile(h,source,{...target,version:'v2'},[h]).state==='TARGET_CHANGED_OR_UNKNOWN_HOLD'],
 ['同标题日期但错误ID',()=>reconcile(h,source,{...target,id:'other'},[h]).state==='TARGET_CHANGED_OR_UNKNOWN_HOLD'],
 ['无独占和持久确认',()=>[prepare(i,[],{...g,singleWriter:false}),prepare(i,[],{...g,durableAppendAvailable:false})].every(x=>x.state==='PREFLIGHT_HOLD')],
 ['固定事件,轻量待办不造镜像',()=>classifyRoute({...i,kind:'fixed-event',source:['google-calendar-event','fixture-calendar','E']}).state==='CALENDAR_ONLY'&&classifyRoute({...i,kind:'light-task'}).state==='SOURCE_ONLY'],
 ['不明确意图不创建',()=>classifyRoute({...i,explicit:false}).state==='CLARIFY'],
 ['读取收据必须与账本原条目一致',()=>reconcile({...h,id:'N-B'},source,{...target,id:'N-B'},[h]).state==='IDENTITY_COLLISION_HOLD'],
 ['另源已绑定同一目标',()=>reconcile(h,source,target,[h,{...h,intent:{...i,opId:'opB',fingerprint:'fixture-marker-B',source:['google-tasks-rest','fixture-list','taskB']}}]).state==='IDENTITY_COLLISION_HOLD'],
 ['损坏账本零候选',()=>prepare(i,[null],g).state==='INVALID_INPUT_HOLD'&&reconcile(h,source,target,[h,null]).state==='IDENTITY_COLLISION_HOLD'],
 ['异源同目标标记拒绝',()=>prepare({...i,opId:'opB',source:['google-tasks-rest','fixture-list','taskB']},[h],{...g,source:['google-tasks-rest','fixture-list','taskB']}).state==='MARKER_COLLISION_HOLD'],
 ['身份别名风险拒绝',()=>prepare(i,[],{...g,identityNoAlias:false}).state==='PREFLIGHT_HOLD'&&classifyRoute({...i,source:['google-tasks-rest','@default','taskA']}).state==='CLARIFY'],
 ['不同账户相同ID或目标工作区不支持混账',()=>prepare({...i,sourceScope:'fixture-account-B'},[h],{...g,sourceScope:'fixture-account-B'}).state==='SCOPE_IDENTITY_HOLD'&&prepare(i,[],{...g,targetScope:'fixture-workspace-B'}).state==='SCOPE_IDENTITY_HOLD'],
 ['错源预检不产生收据',()=>prepare(i,[],{...g,source:['google-tasks-rest','wrong','X']}).state==='SCOPE_IDENTITY_HOLD'],
 ['错误响应工作区拒绝',()=>response(r,{...w,targetScope:'fixture-workspace-B'}).state==='UNKNOWN_HOLD'],
 ['错误账户或工作区现值拒绝',()=>reconcile(h,{...source,sourceScope:'fixture-account-B'},target,[h]).state==='SOURCE_CHANGED_OR_UNKNOWN_HOLD'&&reconcile(h,source,{...target,targetScope:'fixture-workspace-B'},[h]).state==='TARGET_CHANGED_OR_UNKNOWN_HOLD'],
 ['明确无日期的完整创建回执及核对',()=>{const n={...i,desired:[i.desired[0],null]},p=prepare(n,[],g),a=response(p.receipt,{...w,fingerprint:fp(n)}).receipt;return p.state==='PERSIST_BEFORE_SEND_CANDIDATE'&&a.stage==='ACKED'&&reconcile(a,source,{...target,fields:n.desired},[a]).state==='CURRENT_MATCH_OBSERVED'&&reconcile(a,source,target,[a]).state==='TARGET_CHANGED_OR_UNKNOWN_HOLD'}],
 ['无日期与未知或空字符串区分',()=>[undefined,'',0,false].every(v=>prepare({...i,desired:[i.desired[0],v]},[],g).state==='INVALID_INPUT_HOLD')],
 ['不相关但损坏的已核销收据阻断全账本',()=>{const corrupt={intent:{...i,opId:'opB',source:['google-tasks-rest','fixture-list','taskB'],fingerprint:'B'},stage:'RECONCILED'};return prepare(i,[corrupt],g).state==='INVALID_INPUT_HOLD'&&reconcile(h,source,target,[h,corrupt]).state==='IDENTITY_COLLISION_HOLD'}],
 ['不同阶段禁止残留错误ID或版本',()=>[{...r,id:'N-A'},{...r,stage:'UNKNOWN_HOLD',id:'N-A'},{...a,version:'v1'},{...h,version:null}].every(bad=>prepare(i,[bad],g).state==='INVALID_INPUT_HOLD')],
 ['损坏提交回执不得接受wire',()=>response({...r,id:'unexpected'},w).state==='HISTORY_ONLY_RECHECK_LIVE'],
 ['同账户同REST任务ID跨清单：移动或歧义，不新建不合并',()=>{const j={...i,source:['google-tasks-rest','fixture-other-list','taskA'],sourceVersion:'s2',opId:'opB',fingerprint:'marker-B'};return prepare(j,[h],{...g,source:j.source,sourceVersion:'s2'}).state==='POSSIBLE_MOVED_TASK_HOLD'}],
 ['既有两份跨清单绑定也不冒称当前一致',()=>{const j={...h,id:'N-B',intent:{...i,source:['google-tasks-rest','fixture-other-list','taskA'],opId:'opB',fingerprint:'marker-B'}};return reconcile(h,source,target,[h,j]).state==='POSSIBLE_MOVED_TASK_HOLD'}],
 ['不同清单不同任务ID仍为条件候选（迁移ID可能变化由宿主另证）',()=>{const j={...i,source:['google-tasks-rest','fixture-other-list','taskB'],opId:'opB',fingerprint:'marker-B'};return prepare(j,[h],{...g,source:j.source}).state==='PERSIST_BEFORE_SEND_CANDIDATE'}],
 ['收据与intent仅键序不同仍精确匹配',()=>{const reordered={id:a.id,stage:a.stage,intent:Object.fromEntries(Object.entries(i).reverse())};return reconcile(a,source,target,[reordered]).state==='CURRENT_MATCH_OBSERVED'}],
 ['内容额外字段、缺失、undefined、NaN、数组重排不能被相等吞掉',()=>!same({x:undefined},{})&&!same({x:undefined},{x:undefined})&&!same([NaN],[null])&&!same(['a','b'],['b','a'])&&!same([,],[null])&&!same(a,{...a,extra:true})],
 ['循环及非JSON拒绝而不是抛异常或误报一致',()=>{const q={};q.self=q;return !same(q,q)&&!same(new Date(0),new Date(0))&&!same(Object.assign([1],{extra:1}),[1])&&!same({get x(){throw Error('getter')}},{x:1})}]
 ];
 const results=cases.map(([name,f])=>({name,pass:f()}));console.log(JSON.stringify({passed:results.filter(x=>x.pass).length,total:results.length,results}));if(results.some(x=>!x.pass))throw Error('synthetic failure');
}
run();