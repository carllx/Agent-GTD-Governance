// GTD-02：Google Tasks MCP 只读边界候选（未部署）
// 仅返回身份与生命周期元数据；可信宿主须验证 RPC 身份、HTTP/MCP 错误及结构化回执。
// 命名空间是调用者的明确来源声明，不是对不透明 ID 的鉴证；OAuth 账户权限更广。
// 禁止写入、凭据、真实传输实现；缺失不得推断删除。
// get_task 无清单参数：扫描后任务可能移出清单，事后校验不能防止越界读取（TOCTOU）。
// 因此默认禁止；只有独立隔离及明确批准后才考虑开启，仍不等于权限隔离。
// 参考：https://developers.google.com/workspace/tasks/reference/mcp
// 自测：node GTD-02-tasks-read-gate.mjs --self-test
export function createTasksReadGate({idNamespace,listId,boundTaskIds=[],pageSize=100,maxPages=10,allowExactGet=false},callReadOnly){
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const record=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
  const opaque=x=>typeof x==='string'&&x.length>0&&x===x.trim()&&!/[\u0000-\u001f\u007f]/.test(x);
  const stableId=x=>opaque(x)&&!x.startsWith('~')&&!x.startsWith('@');
  const hold=reason=>({status:'HOLD',reason,absenceMeansDeleted:false});
  if(idNamespace!=='google-tasks-mcp'||!stableId(listId)||!Array.isArray(boundTaskIds)||!boundTaskIds.every(stableId)||typeof callReadOnly!=='function'||!Number.isInteger(pageSize)||pageSize<1||pageSize>100||!Number.isInteger(maxPages)||maxPages<1||maxPages>100||typeof allowExactGet!=='boolean')throw Error('INVALID_GATE_CONFIG');
  const bound=new Set(boundTaskIds);let latest=null,busy=false;
  function decoded(r){if(!record(r)||r.ok!==true||own(r,'error')||(own(r,'isError')&&r.isError!==false)||!record(r.data)||own(r.data,'error')||own(r.data,'isError'))throw Error('UNVERIFIED_REPLY');return r.data;}
  function observe(t,expectedId){
    if(!record(t)||!own(t,'id')||!stableId(t.id)||!own(t,'taskListId')||t.taskListId!==listId||(expectedId!==undefined&&t.id!==expectedId))throw Error('IDENTITY_OR_SCOPE_UNVERIFIED');
    for(const k of ['completed','deleted'])if(own(t,k)&&typeof t[k]!=='boolean')throw Error('INVALID_STATUS');
    if(own(t,'lastModified')&&!opaque(t.lastModified))throw Error('INVALID_VERSION_OBSERVATION');
    return Object.freeze({id:t.id,taskListId:listId,completed:own(t,'completed')?t.completed:null,deleted:own(t,'deleted')?t.deleted:null,lastModified:own(t,'lastModified')?t.lastModified:null});
  }
  const knownReasons=new Set(['UNVERIFIED_REPLY','IDENTITY_OR_SCOPE_UNVERIFIED','INVALID_STATUS','INVALID_VERSION_OBSERVATION','INVALID_PAGE','DUPLICATE_ID','INVALID_PAGE_TOKEN','PAGE_TOKEN_CYCLE','PAGE_LIMIT']);
  const safeReason=e=>knownReasons.has(e?.message)?e.message:'TRANSPORT_OR_RESPONSE_UNKNOWN';
  async function scan(...extra){
    if(extra.length)return hold('SCAN_ARGUMENTS_FORBIDDEN');if(busy)return hold('BUSY');
    busy=true;latest=null;const seen=new Map(),tokens=new Set();let token;
    try{
      for(let i=0;i<maxPages;i++){
        const args={filter:Object.freeze({taskListId:listId,state:'ALL',includeDeleted:true}),pageSize};
        if(token!==undefined)args.pageToken=token;
        const data=decoded(await callReadOnly('list_tasks',Object.freeze(args)));
        if(!own(data,'tasks')||!Array.isArray(data.tasks)||data.tasks.length>pageSize)throw Error('INVALID_PAGE');
        for(const task of data.tasks){const item=observe(task);if(seen.has(item.id))throw Error('DUPLICATE_ID');seen.set(item.id,item);}
        const next=own(data,'nextPageToken')?data.nextPageToken:'';
        if(next===''){latest=seen;return{status:'OBSERVED',pageChainComplete:true,absenceMeansDeleted:false,snapshotAtomic:false,records:[...seen.values()]};}
        if(!opaque(next))throw Error('INVALID_PAGE_TOKEN');if(tokens.has(next))throw Error('PAGE_TOKEN_CYCLE');tokens.add(next);token=next;
      }
      throw Error('PAGE_LIMIT');
    }catch(e){latest=null;return hold(safeReason(e));}finally{busy=false;}
  }
  async function getKnown(...args){
    if(!allowExactGet)return hold('EXACT_GET_DISABLED');if(args.length!==1||!stableId(args[0])||!bound.has(args[0]))return hold('UNBOUND_TASK_ID');
    const taskId=args[0];if(busy)return hold('BUSY');if(!latest||!latest.has(taskId))return hold('NOT_IN_COMPLETE_LIST_OBSERVATION');
    busy=true;
    try{const data=decoded(await callReadOnly('get_task',Object.freeze({taskId})));return{status:'OBSERVED',absenceMeansDeleted:false,snapshotAtomic:false,record:observe(data,taskId)};}
    catch(e){latest=null;return hold(safeReason(e));}finally{busy=false;}
  }
  return Object.freeze({scan,getKnown});
}

export async function runSyntheticTests(log=console.log){
// 合成测试：运行 node GTD-02-tasks-read-gate.mjs；不接网络或真实数据。
const ok=data=>({ok:true,data}),row=(id,list='fixture-list',extra={})=>({id,taskListId:list,...extra}),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),assert=(x,m='assertion')=>{if(!x)throw Error(m)};
let passed=0;async function test(n,f){await f();passed++;log('PASS',n)}
function h(replies,opts={}){const calls=[];const gate=createTasksReadGate({idNamespace:'google-tasks-mcp',listId:'fixture-list',boundTaskIds:['a'],pageSize:2,maxPages:3,...opts},async(n,a)=>{calls.push([n,JSON.parse(JSON.stringify(a))]);const q=replies.shift();if(q instanceof Error)throw q;return q});return{gate,calls}}
function hold(r,why){assert(r.status==='HOLD'&&r.reason===why,JSON.stringify(r));assert(!r.absenceMeansDeleted&&!('records' in r)&&!('record' in r))}
await test('invalid config',()=>{let count=0;for(const c of [{listId:''},{listId:'  '},{listId:'~default'},{listId:'~alias'},{listId:' x'},{listId:'x ',pageSize:0},{listId:'x',pageSize:0},{listId:'x',pageSize:101},{listId:'x',maxPages:0},{listId:'x',boundTaskIds:['']}]){let threw=false;try{createTasksReadGate({idNamespace:'google-tasks-mcp',...c},()=>{count++})}catch{threw=true}assert(threw)}assert(count===0)});
await test('forged filter/token',async()=>{const{gate,calls}=h([]);hold(await gate.scan({taskListId:'other',pageToken:'oops'}),'SCAN_ARGUMENTS_FORBIDDEN');assert(!calls.length)});
await test('exact pagination + minimal payload',async()=>{const{gate,calls}=h([ok({tasks:[row('a','fixture-list',{completed:false,deleted:false,title:'synthetic-secret',lastModified:'2030-01-01T00:00:00Z'})],nextPageToken:'t1'}),ok({tasks:[row('b','fixture-list',{deleted:true})],nextPageToken:''})]);const r=await gate.scan();assert(r.status==='OBSERVED'&&r.pageChainComplete&&!r.snapshotAtomic&&!r.absenceMeansDeleted);assert(same(calls,[['list_tasks',{filter:{taskListId:'fixture-list',state:'ALL',includeDeleted:true},pageSize:2}],['list_tasks',{filter:{taskListId:'fixture-list',state:'ALL',includeDeleted:true},pageSize:2,pageToken:'t1'}]]));assert(r.records[0].completed===false&&r.records[1].deleted===true&&r.records[1].completed===null&&!('title'in r.records[0]))});
await test('explicit empty terminal',async()=>{const r=await h([ok({tasks:[],nextPageToken:''})]).gate.scan();assert(r.status==='OBSERVED'&&!r.records.length&&!r.absenceMeansDeleted)});
await test('omitted terminal/status unknown',async()=>{const r=await h([ok({tasks:[row('a')]})]).gate.scan();assert(r.status==='OBSERVED'&&r.records[0].completed===null&&r.records[0].deleted===null&&r.records[0].lastModified===null)});
await test('missing tasks',async()=>hold(await h([ok({nextPageToken:''})]).gate.scan(),'INVALID_PAGE'));
await test('other/missing identity',async()=>{for(const bad of [row('b','other'),{id:'b'},row(''),row('~default')])hold(await h([ok({tasks:[row('a')],nextPageToken:'t'}),ok({tasks:[bad]})]).gate.scan(),'IDENTITY_OR_SCOPE_UNVERIFIED')});
await test('duplicate IDs',async()=>hold(await h([ok({tasks:[row('a')],nextPageToken:'t'}),ok({tasks:[row('a')]})]).gate.scan(),'DUPLICATE_ID'));
await test('invalid status/version',async()=>{hold(await h([ok({tasks:[row('a','fixture-list',{deleted:'false'})]})]).gate.scan(),'INVALID_STATUS');hold(await h([ok({tasks:[row('a','fixture-list',{lastModified:''})]})]).gate.scan(),'INVALID_VERSION_OBSERVATION')});
await test('token cycle/type/cap',async()=>{hold(await h([ok({tasks:[row('a')],nextPageToken:'t'}),ok({tasks:[row('b')],nextPageToken:'t'})]).gate.scan(),'PAGE_TOKEN_CYCLE');for(const q of [null,123,'   '])hold(await h([ok({tasks:[row('a')],nextPageToken:q})]).gate.scan(),'INVALID_PAGE_TOKEN');const a=h([ok({tasks:[row('a')],nextPageToken:'next'})],{maxPages:1});hold(await a.gate.scan(),'PAGE_LIMIT');assert(a.calls.length===1)});
await test('partial failure no leak',async()=>{const r=await h([ok({tasks:[row('a')],nextPageToken:'t'}),new Error('private-auth detail')]).gate.scan();hold(r,'TRANSPORT_OR_RESPONSE_UNKNOWN');assert(!JSON.stringify(r).includes('private-auth'))});
await test('malformed/error transport',async()=>{for(const r of [null,{}, {ok:false,data:{tasks:[]}}, {ok:true,data:{tasks:[]},error:'contradiction'},{ok:true,data:{tasks:[]},isError:true},ok({tasks:[],error:'contradiction'}),{ok:true,data:'{}'}])hold(await h([r]).gate.scan(),'UNVERIFIED_REPLY')});
await test('GET disabled',async()=>{const{gate,calls}=h([ok({tasks:[row('a')]})]);await gate.scan();hold(await gate.getKnown('a'),'EXACT_GET_DISABLED');assert(calls.length===1)});
await test('GET bound+complete',async()=>{const{gate,calls}=h([ok({tasks:[row('a'),row('b')]})],{allowExactGet:true});hold(await gate.getKnown('a'),'NOT_IN_COMPLETE_LIST_OBSERVATION');await gate.scan();hold(await gate.getKnown('b'),'UNBOUND_TASK_ID');hold(await gate.getKnown('x'),'UNBOUND_TASK_ID');assert(calls.length===1)});
await test('GET explicit tombstone',async()=>{const{gate,calls}=h([ok({tasks:[row('a')]}),ok(row('a','fixture-list',{completed:true,deleted:true}))],{allowExactGet:true});await gate.scan();const r=await gate.getKnown('a');assert(r.status==='OBSERVED'&&r.record.deleted===true&&same(calls[1],['get_task',{taskId:'a'}]))});
await test('GET moved/missing/wrong ID',async()=>{for(const bad of [row('a','other'),{id:'a'},{taskListId:'fixture-list'},row('b')]){const{gate,calls}=h([ok({tasks:[row('a')]}),ok(bad)],{allowExactGet:true});await gate.scan();hold(await gate.getKnown('a'),'IDENTITY_OR_SCOPE_UNVERIFIED');hold(await gate.getKnown('a'),'NOT_IN_COMPLETE_LIST_OBSERVATION');assert(calls.length===2)}});
await test('incomplete rescan clears membership',async()=>{const{gate,calls}=h([ok({tasks:[row('a')]}),ok({tasks:[row('a')],nextPageToken:'t'}),new Error('failed')],{allowExactGet:true});await gate.scan();hold(await gate.scan(),'TRANSPORT_OR_RESPONSE_UNKNOWN');hold(await gate.getKnown('a'),'NOT_IN_COMPLETE_LIST_OBSERVATION');assert(calls.length===3)});
await test('fresh page chain',async()=>{const{gate,calls}=h([ok({tasks:[row('a')],nextPageToken:'t'}),ok({tasks:[row('b')]}),ok({tasks:[]})]);await gate.scan();await gate.scan();assert(!('pageToken'in calls[2][1]))});
await test('busy serializes',async()=>{let release,count=0;const gate=createTasksReadGate({idNamespace:'google-tasks-mcp',listId:'fixture-list',boundTaskIds:['a'],allowExactGet:true},async()=>{count++;return new Promise(r=>{release=r})});const p=gate.scan();hold(await gate.scan(),'BUSY');hold(await gate.getKnown('a'),'BUSY');release(ok({tasks:[row('a')]}));await p;assert(count===1)});
await test('explicit namespace required and REST namespace rejected',()=>{for(const idNamespace of [undefined,'google-tasks-rest','wrong']){let threw=false;try{createTasksReadGate({listId:'fixture-list',idNamespace},()=>{throw Error('unexpected')})}catch(e){threw=e.message==='INVALID_GATE_CONFIG'}assert(threw,'namespace accepted')}});
await test('REST default alias forbidden both config and returned ID',async()=>{for(const c of [{listId:'@default'},{listId:'fixture-list',boundTaskIds:['@default']}]){let threw=false;try{createTasksReadGate({idNamespace:'google-tasks-mcp',...c},()=>{})}catch(e){threw=e.message==='INVALID_GATE_CONFIG'}assert(threw,'REST alias accepted')};hold(await h([ok({tasks:[row('@default')]})]).gate.scan(),'IDENTITY_OR_SCOPE_UNVERIFIED')});
log(passed+'/21 synthetic tests passed');return passed;

}
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('GTD-02-tasks-read-gate.mjs') && process.argv[2] === '--self-test') await runSyntheticTests();
