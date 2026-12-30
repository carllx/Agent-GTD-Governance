// 合成 REST 页面链观察候选。无网络、写入、权限或原子快照实现；不替代 MCP gate。
// 真实宿主必须独立提供可信的逐页请求/响应及清单头尾证明；本文仅验证模拟证据。
const own=(o,k)=>Object.hasOwn(o,k), obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const opaque=x=>typeof x==='string'&&x.trim()===x&&x.length>0&&!/[\u0000-\u001f\u007f]/.test(x);
const id=x=>opaque(x)&&!x.startsWith('@')&&!x.startsWith('~');
// RFC3339 格式及日历日期基本有效性；拒绝 JS Date.parse 自动归一化的无效日期。闰秒保守拒绝。
const ts=x=>{
 if(typeof x!=='string')return false;
 const m=x.match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.\d+)?(Z|([+-])(\d\d):(\d\d))$/);if(!m)return false;
 const [y,mo,d,h,mi,s]=m.slice(1,7).map(Number),leap=y%4===0&&(y%100!==0||y%400===0),days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
 return y>0&&mo>=1&&mo<=12&&d>=1&&d<=days[mo-1]&&h<=23&&mi<=59&&s<=59&&(m[7]==='Z'||Number(m[9])<=23&&Number(m[10])<=59)&&Number.isFinite(Date.parse(x));
};
const fields='kind,nextPageToken,items(id,title,status,etag,updated,due,deleted,hidden,parent,completed,position,assignmentInfo,deadline)';
const hold=reason=>({status:'INCOMPLETE_HOLD',reason,observations:[],reviewCandidates:[],absenceMeansDeleted:false,snapshotAtomic:false,writes:0});
export function observeRestBatch(config,evidence){
  if(!obj(config)||config.namespace!=='google-tasks-rest'||!id(config.sourceScope)||!id(config.listId)||!opaque(config.listTitle)||!Number.isInteger(config.pageSize)||config.pageSize<1||config.pageSize>100||!Number.isInteger(config.maxPages)||config.maxPages<1||config.maxPages>100)return hold('INVALID_CONFIG');
  const {sourceScope,listId,listTitle,pageSize,maxPages}=config;
  const listOk=x=>obj(x)&&x.verified===true&&x.sourceScope===sourceScope&&x.listId===listId&&x.title===listTitle;
  if(!obj(evidence)||!listOk(evidence.before)||!listOk(evidence.after)||!Array.isArray(evidence.pages)||evidence.pages.length<1||evidence.pages.length>maxPages)return hold('LIST_OR_PAGE_SCOPE');
  const seen=new Set(),tokens=new Set(),observations=[],reviewCandidates=[];let expected;
  for(let i=0;i<evidence.pages.length;i++){
    const p=evidence.pages[i],req=p?.request,b=p?.body;
    const exp={listId,maxResults:pageSize,showCompleted:true,showDeleted:true,showHidden:true,showAssigned:false,fields,...(expected!==undefined?{pageToken:expected}:{})};
    if(!obj(p)||p.verified!==true||p.sourceScope!==sourceScope||p.ok!==true||own(p,'error')||!obj(req)||Object.keys(req).length!==Object.keys(exp).length||Object.entries(exp).some(([k,v])=>!own(req,k)||req[k]!==v))return hold('REQUEST_OR_TRANSPORT');
    if(!obj(b)||own(b,'error')||b.kind!=='tasks#tasks'||!Array.isArray(b.items)||b.items.length>pageSize)return hold('MALFORMED_PAGE');
    for(const row of b.items){
      if(!obj(row)||!own(row,'id')||!id(row.id)||seen.has(row.id))return hold('DUPLICATE_OR_INVALID_ID');
      seen.add(row.id);
      if(['deleted','hidden'].some(k=>own(row,k)&&typeof row[k]!=='boolean')||own(row,'assignmentInfo'))return hold('FLAG_OR_ASSIGNED_SCOPE');
      const key=JSON.stringify(['google-tasks-rest',listId,row.id]);
      if(row.deleted===true){observations.push({sourceScope,key,lifecycle:'EXPLICIT_TOMBSTONE',deleted:true});continue}
      // Omitted optional booleans remain unknown; not asserted to prove false. No managed-candidate for unknown flags.
      const deleted=own(row,'deleted')?row.deleted:null,hidden=own(row,'hidden')?row.hidden:null;
      if(own(row,'status')&&!['needsAction','completed'].includes(row.status))return hold('INVALID_STATUS');
      if(own(row,'parent')&&!id(row.parent)||own(row,'title')&&typeof row.title!=='string'||own(row,'due')&&!ts(row.due)||own(row,'position')&&!opaque(row.position)||own(row,'updated')&&!ts(row.updated)||own(row,'etag')&&!opaque(row.etag)||own(row,'completed')&&!ts(row.completed))return hold('INVALID_FIELD');
      if(row.status==='needsAction'&&(hidden===true||own(row,'completed'))||row.status==='completed'&&(!own(row,'completed')||own(row,'updated')&&Date.parse(row.completed)>Date.parse(row.updated)))return hold('CONTRADICTORY_LIFECYCLE');
      const lifecycle=deleted===null||!own(row,'status')?'UNKNOWN':row.status==='completed'?'COMPLETED':'ACTIVE';
      observations.push({sourceScope,key,lifecycle,deleted,hidden});
      // Narrow candidate only: independent top-level active task, explicit flags, known content/version, no deadline/assignment.
      if(lifecycle==='ACTIVE'&&deleted===false&&hidden===false&&!own(row,'parent')&&!own(row,'deadline')&&opaque(row.title)&&opaque(row.etag)&&ts(row.updated))
         reviewCandidates.push({sourceScope,key,requiresExactRead:true,requiresExplicitManagement:true});
    }
    const next=own(b,'nextPageToken')?b.nextPageToken:undefined; // documented string; absent/empty indicates terminal, null invalid.
    if(next===undefined||next===''){if(i!==evidence.pages.length-1)return hold('UNEXPECTED_EXTRA_PAGE');return {status:'OBSERVED',observations,reviewCandidates,absenceMeansDeleted:false,snapshotAtomic:false,writes:0,scope:'NON_ASSIGNED_ONLY'};}
    if(!opaque(next)||tokens.has(next))return hold('TOKEN_INVALID_OR_CYCLE');
    tokens.add(next);expected=next;
  }
  return hold('MISSING_NEXT_PAGE');
}
export function run(){
 const config={sourceScope:'fixture-account-A',namespace:'google-tasks-rest',listId:'fixture-list',listTitle:'fixture',pageSize:2,maxPages:4};
 const list={verified:true,sourceScope:config.sourceScope,listId:config.listId,title:config.listTitle};
 const active={id:'A',title:'同名测试',status:'needsAction',deleted:false,hidden:false,etag:'v1',updated:'2030-01-01T01:00:00Z',due:'2030-01-02T00:00:00Z'};
 const completed={...active,id:'C',status:'completed',hidden:true,completed:'2030-01-01T00:59:00Z'};
 const twin={...active,id:'B'}, deleted={id:'D',deleted:true};
 const page=(items,reqToken,next)=>({verified:true,sourceScope:config.sourceScope,ok:true,request:{listId:config.listId,maxResults:2,showCompleted:true,showDeleted:true,showHidden:true,showAssigned:false,fields,...(reqToken===undefined?{}:{pageToken:reqToken})},body:{kind:'tasks#tasks',items,...(next===undefined?{}:{nextPageToken:next})}});
 const observe=(pages,extra={},c=config)=>observeRestBatch(c,{before:list,after:list,pages,...extra});
 const test=(name,fn)=>({name,pass:!!fn()});
 const H=(r)=>r.status==='INCOMPLETE_HOLD'&&r.observations.length===0&&r.reviewCandidates.length===0&&r.writes===0&&!r.absenceMeansDeleted&&!r.snapshotAtomic;
 const tests=[
 test('混合分页：同名同日两活跃、隐藏完成、稀疏墓碑',()=>{const r=observe([page([active,completed],undefined,'t'),page([twin,deleted],'t')]);return r.status==='OBSERVED'&&r.observations.map(x=>x.lifecycle).join(',')==='ACTIVE,COMPLETED,ACTIVE,EXPLICIT_TOMBSTONE'&&r.reviewCandidates.length===2&&r.reviewCandidates[0].key!==r.reviewCandidates[1].key&&r.writes===0&&!r.absenceMeansDeleted&&!r.snapshotAtomic}),
 test('同一个ID在不同清单的复合键不同',()=>{const first=observe([page([active])]);const c={...config,listId:'other'},l={...list,listId:'other'},p=page([active]);p.request.listId='other';const second=observeRestBatch(c,{before:l,after:l,pages:[p]});return first.reviewCandidates[0].key!==second.reviewCandidates[0].key}),
 test('省略删除标志不冒充false',()=>{const {deleted,...r}=active;const q=observe([page([r])]);return q.status==='OBSERVED'&&q.observations[0].lifecycle==='UNKNOWN'&&q.reviewCandidates.length===0}),
 test('省略隐藏标志不自动归类待绑定',()=>{const {hidden,...r}=active;return observe([page([r])]).reviewCandidates.length===0}),
 test('清单空响应仅观察、不推断删除',()=>{const r=observe([page([])]);return r.status==='OBSERVED'&&!r.absenceMeansDeleted&&!r.observations.length}),
 test('缺末页',()=>H(observe([page([active],undefined,'t')]))),
 test('错请求游标',()=>H(observe([page([active],undefined,'t'),page([twin],'wrong')]))),
 test('额外终止页',()=>H(observe([page([active]),page([twin])]))),
 test('循环游标',()=>H(observe([page([active],undefined,'t'),page([twin],'t','t')]))),
 test('重复ID即使业务值一致',()=>H(observe([page([active],undefined,'t'),page([active],'t')]))),
 test('null、空白、数字续页',()=>[null,'  ',0].every(t=>H(observe([page([active],undefined,t)])))),
 test('提前断页并丢字段',()=>{const p=page([],'t');delete p.body.items;return H(observe([page([active],undefined,'t'),p]))}),
 test('中途传输失败',()=>H(observe([page([active],undefined,'t'),{...page([twin],'t'),ok:false}]))),
 test('空项数组可终止，缺items不可推断为空',()=>{const p=page([]);delete p.body.items;return H(observe([p]))}),
 test('非完整全态标志',()=>{const p=page([active]);p.request.showHidden=false;return H(observe([p]))}),
 test('偷偷附加筛选',()=>{const p=page([active]);p.request.updatedMin='2030-01-01';return H(observe([p]))}),
 test('清单尾部身份漂移',()=>H(observe([page([active])],{after:{...list,listId:'new'}}))),
 test('deleted非布尔',()=>H(observe([page([{...active,deleted:'false'}])]))),
 test('反常隐藏未完成',()=>H(observe([page([{...active,hidden:true}])]))),
 test('完成缺时间',()=>H(observe([page([{...active,status:'completed'}])]))),
 test('已委派任务',()=>H(observe([page([{...active,assignmentInfo:{}}])]))),
 test('子项、有期限字段不作新建候选',()=>{const r=observe([page([{...active,parent:'P'},{...twin,deadline:{}}])]);return r.status==='OBSERVED'&&r.reviewCandidates.length===0}),
 test('页超限',()=>H(observe([page([active],undefined,'t'),page([twin],'t')],{}, {...config,maxPages:1}))),
 test('错误命名空间与默认别名拒绝',()=>H(observe([page([active])],{}, {...config,namespace:'google-tasks-mcp'}))&&H(observe([page([active])],{}, {...config,listId:'@default'}))),
 test('账户范围不匹配整批拒绝',()=>H(observe([page([active])],{after:{...list,sourceScope:'fixture-account-B'}}))&&H(observe([{...page([active]),sourceScope:'fixture-account-B'}]))),
 test('同一个清单/任务ID在不同账户必须以范围区分',()=>{const a=observe([page([active])]);const scope='fixture-account-B',b=observeRestBatch({...config,sourceScope:scope},{before:{...list,sourceScope:scope},after:{...list,sourceScope:scope},pages:[{...page([active]),sourceScope:scope}]});return a.reviewCandidates[0].sourceScope!==b.reviewCandidates[0].sourceScope&&a.reviewCandidates[0].key===b.reviewCandidates[0].key}),
 test('无效日期、非法时刻或偏移不被自动归一化',()=>['2030-02-31T00:00:00Z','2030-04-31T00:00:00Z','2030-01-01T24:00:00Z','2030-01-01T00:00:00+25:00'].every(d=>H(observe([page([{...active,due:d}])])))),
 test('合法闰日与时区偏移不丢失',()=>observe([page([{...active,due:'2032-02-29T00:00:00+08:00'}])]).reviewCandidates.length===1),
 ];if(tests.some(x=>!x.pass))throw Error(JSON.stringify(tests));return tests;
}
if(typeof process!=='undefined'&&process.argv?.[2]==='--self-test')console.log(JSON.stringify(run(),null,2));
