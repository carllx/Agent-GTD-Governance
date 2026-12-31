// Synthetic evidence gate only: no API, storage, lock/CAS, authorization, or writes.
// One assigned reader per workspace/epoch/phase; host must supply genuine evidence.
// Never use this gate to infer absence outside this exact fresh-epoch query.
const text = x => typeof x === "string" && x.trim() !== "";
const plain = x => x!==null&&typeof x==="object"&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
// Strict UTC timestamps; reject Date.parse normalization (e.g. February 30).
const iso = s => {
 if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(s))return false;
 const n=Date.parse(s);
 return Number.isFinite(n)&&new Date(n).toISOString()===(s.includes(".")?s:s.replace("Z",".000Z"));
};
const inSlot=(c,t)=>iso(t)&&Date.parse(t)>=Date.parse(c.slotStart)&&Date.parse(t)<Date.parse(c.slotEnd)&&Date.parse(t)<=Date.parse(c.now);
// Canonical selector records the complete, fixed three-clause OR and query limit.
const scopeOf=c=>JSON.stringify(["rows","or",["事项","title","string_is",c.title],["夹具ID","text","string_is",c.ordinaryKey],["夹具ID","text","string_is",c.managedKey],c.limit]);
const bound=(c,e)=>e&&e.workspace===c.workspace&&e.container===c.container&&e.epoch===c.epoch&&e.operationId===c.operationId&&e.phase===c.phase&&e.slotId===c.slotId&&e.reader===c.reader&&e.queryScope===c.queryScope&&inSlot(c,e.observedAt);
const exactReceipt=(c,r)=>r&&r.workspace===c.workspace&&r.container===c.container&&r.epoch===c.epoch&&r.key===c.managedKey&&r.operationId===c.operationId&&r.queryScope===c.queryScope;
const readableReceipt=(c,r)=>exactReceipt(c,r)&&["ATTEMPTED","VERIFIED"].includes(r.state)&&text(r.pageId);
const result = (state, extra={}) => ({state,willWrite:false,retry:false,callQuery:false,historyComplete:false,...extra});
function valid(c){
 return c && ["workspace","container","epoch","operationId","slotId","reader","assignedReader","title","ordinaryKey","managedKey"].every(k=>text(c[k])) &&
 c.ordinaryKey!==c.managedKey && Number.isInteger(c.limit)&&c.limit>=1&&c.limit<=100&&c.queryScope===scopeOf(c) && ["PRECHECK","POSTCHECK","REPLAY"].includes(c.phase) &&
 c.scopeConfirmed===true && c.approvalCurrent===true && c.actualSlot===true &&
 iso(c.slotStart)&&iso(c.slotEnd)&&Date.parse(c.slotStart)<Date.parse(c.slotEnd)&&inSlot(c,c.now);
}
// Pure proposal only; pass shared cooldown and per-phase claim from trusted host.
// Returned candidate is not an execution permit or a durable claim.
export function queryBudget(c, ledger={}){
 if(!valid(c)||c.reader!==c.assignedReader)return result("HOLD_SCOPE_OR_READER");
 if(!plain(ledger)||ledger.workspace!==c.workspace || ledger.container!==c.container || ledger.epoch!==c.epoch || ledger.operationId!==c.operationId || typeof ledger.phaseClaims!=="object" || !ledger.phaseClaims || !iso(c.now))return result("HOLD_LEDGER_UNKNOWN");
 // Missing cooldown is unknown; explicit null is a trusted host observation of none.
 if(!Object.prototype.hasOwnProperty.call(ledger,"cooldown") || (ledger.cooldown!==null && (!plain(ledger.cooldown)||ledger.cooldown.workspace!==c.workspace||!iso(ledger.cooldown.notBefore))))return result("HOLD_COOLDOWN_UNKNOWN");
 if(ledger.cooldown && Date.parse(c.now)<Date.parse(ledger.cooldown.notBefore))return result("HOLD_QUERY_COOLDOWN");
 const claim=ledger.phaseClaims[c.phase];
 // A consumed phase cannot be reset merely because a new slot starts.
 if(!claim||claim.state!=="UNUSED"||claim.slotId!==c.slotId||claim.operationId!==c.operationId||claim.reader!==c.reader||claim.queryScope!==c.queryScope)return result("HOLD_PHASE_QUERY_USED_OR_UNKNOWN");
 return result("ONE_EXACT_OR_READ_CANDIDATE",{callQuery:true,queryLimit:1});
}
// The adapter must attest this was the exact bounded OR, not arbitrary search or history.
export function inspect(c, evidence, receipt={}){
 const hold=(s,more={})=>result(s,more);
 if(!valid(c)||c.reader!==c.assignedReader)return hold("HOLD_SCOPE_OR_READER");
 if(!bound(c,evidence)||evidence.phaseClaimVerified!==true)return hold("HOLD_EVIDENCE_BINDING");
 if(evidence.error){
   // The trusted adapter supplies normalized retry_after_seconds and actual HTTP status.
   // The owner must persist returned workspace cooldown before another reader/slot.
   const e=evidence.error, unknown={cooldown:{workspace:c.workspace,status:"UNKNOWN"},requiresPersistedCooldown:true};
   const entitlement=e.code==="usage_limit_reached"&&e.classification==="entitlement";
   const rateLimited=e.http_status===429&&e.code==="rate_limited";
   if(entitlement||rateLimited){
     const state=entitlement?"HOLD_QUERY_ENTITLEMENT":"HOLD_QUERY_RATE_LIMIT", seconds=e.retry_after_seconds;
     if(e.rate_limit_reason==="public_api_request_blocked"||!Number.isFinite(seconds)||seconds<=0)return hold(state+"_UNKNOWN",unknown);
     const delay=Math.ceil(seconds)*1000, until=Date.parse(evidence.observedAt)+delay;
     if(!Number.isSafeInteger(delay)||!Number.isSafeInteger(until)||Math.abs(until)>8640000000000000)return hold(state+"_UNKNOWN",unknown);
     const notBefore=new Date(until).toISOString();
     if(!iso(notBefore))return hold(state+"_UNKNOWN",unknown);
     return hold(state,{cooldown:{workspace:c.workspace,notBefore},requiresPersistedCooldown:true});
   }
   return hold("HOLD_QUERY_ERROR",unknown);
 }
 if(evidence.exactFilter!==true||evidence.coverageKnown!==true||evidence.queryCount!==1||evidence.has_more!==false||(evidence.next_cursor!==undefined&&evidence.next_cursor!==null)||(evidence.request_status!==undefined && evidence.request_status?.type!=="complete")||!Array.isArray(evidence.rows))return hold("HOLD_QUERY_INCOMPLETE");
 const rows=evidence.rows;
 if(rows.some(r=>!r||!text(r.id)||!text(r.key)||!text(r.title)||r.title!==c.title||![c.ordinaryKey,c.managedKey].includes(r.key)))return hold("HOLD_ROW_IDENTITY");
 if(new Set(rows.map(r=>r.id)).size!==rows.length)return hold("HOLD_DUPLICATE");
 const ordinary=rows.filter(r=>r.key===c.ordinaryKey),managed=rows.filter(r=>r.key===c.managedKey);
 if(ordinary.length||managed.length>1)return hold("HOLD_UNEXPECTED_BINDING");
 const matched=managed[0];
 if(!exactReceipt(c,receipt))return hold("HOLD_RECEIPT_UNKNOWN");
 if(c.phase==="PRECHECK"){
   if(receipt.state!=="NOT_ATTEMPTED"||receipt.neverDispatched!==true)return hold("HOLD_PRIOR_ATTEMPT");
   return matched?hold("HOLD_EXISTING_BINDING"):hold("OBSERVED_ZERO_FRESH_SCOPE_ONLY",{oneCreateCandidate:true});
 }
 if(receipt.state!=="ATTEMPTED"&&receipt.state!=="VERIFIED")return hold("HOLD_RECEIPT_UNKNOWN");
 if(!matched)return hold("HOLD_NOT_OBSERVED_NO_RETRY");
 // Direct lookup is required in addition to set observation; receipt must identify
 // exactly the same page, scope, and business snapshot (no authorization inferred).
 const d=evidence.direct;
 if(!readableReceipt(c,receipt)||receipt.pageId!==matched.id||!bound(c,d)||d.id!==matched.id||d.key!==matched.key||d.title!==matched.title||d.fieldsVerified!==true||d.versionMatch!==true)return hold("HOLD_TARGET_READBACK");
 return hold("OBSERVED_UNIQUE_IN_FRESH_SCOPE",{ordinaryCount:0,managedCount:1});
}
export function directOnly(c,d,receipt={}){
 if(!valid(c)||c.reader!==c.assignedReader||!readableReceipt(c,receipt)||!bound(c,d)||d.id!==receipt.pageId||d.key!==c.managedKey||d.title!==c.title||d.fieldsVerified!==true||d.versionMatch!==true)return result("HOLD_TARGET_READBACK");
 return result("OBSERVED_TARGET_UNIQUENESS_UNKNOWN");
}
export function selfTest(){
 const c={workspace:"W",container:"C",limit:10,epoch:"E",operationId:"OP",slotId:"S1",reader:"R",assignedReader:"R",title:"Synthetic T",ordinaryKey:"K0",managedKey:"K1",phase:"PRECHECK",scopeConfirmed:true,approvalCurrent:true,actualSlot:true,now:"2030-01-01T03:00:00Z",slotStart:"2030-01-01T03:00:00Z",slotEnd:"2030-01-01T03:10:00Z"};
 c.queryScope=scopeOf(c);
 const post={...c,phase:"POSTCHECK",slotId:"S2",now:"2030-01-01T03:30:00Z",slotStart:"2030-01-01T03:30:00Z",slotEnd:"2030-01-01T03:40:00Z"};
 const replay={...post,phase:"REPLAY",slotId:"S3",now:"2030-01-01T04:00:00Z",slotStart:"2030-01-01T04:00:00Z",slotEnd:"2030-01-01T04:10:00Z"};
 const claim=(slotId,state="UNUSED")=>({slotId,operationId:"OP",state,reader:c.reader,queryScope:c.queryScope});
 const l={workspace:"W",container:"C",epoch:"E",operationId:"OP",cooldown:null,phaseClaims:{PRECHECK:claim("S1"),POSTCHECK:claim("S2"),REPLAY:claim("S3")}};
 const env=x=>({workspace:x.workspace,container:x.container,epoch:x.epoch,operationId:x.operationId,phase:x.phase,slotId:x.slotId,reader:x.reader,observedAt:x.now,queryScope:x.queryScope});
 const e={...env(c),phaseClaimVerified:true,exactFilter:true,coverageKnown:true,queryCount:1,has_more:false,rows:[]};
 const r={workspace:"W",container:"C",epoch:"E",key:"K1",operationId:"OP",queryScope:c.queryScope,state:"NOT_ATTEMPTED",neverDispatched:true};
 const v={id:"P",key:"K1",title:"Synthetic T"},d={...v,...env(post),fieldsVerified:true,versionMatch:true};
 const ep={...e,...env(post),rows:[v],direct:d},rp={...r,state:"ATTEMPTED",pageId:"P"};
 const cases=[
 ["assigned read budget",()=>queryBudget(c,l).callQuery===true],
 ["null and nonplain ledger hold",()=>[null,[],42,new Date(0)].every(x=>queryBudget(c,x).state==="HOLD_LEDGER_UNKNOWN")],
 ["missing cooldown holds",()=>{const {cooldown,...rest}=l;return queryBudget(c,rest).state==="HOLD_COOLDOWN_UNKNOWN"}],
 ["explicit known no cooldown candidate",()=>queryBudget(c,{...l,cooldown:null}).callQuery===true],
 ["other reader",()=>queryBudget({...c,reader:"X"},l).state==="HOLD_SCOPE_OR_READER"],
 ["phase claimed",()=>queryBudget(c,{...l,phaseClaims:{PRECHECK:claim("S1","USED")}}).state==="HOLD_PHASE_QUERY_USED_OR_UNKNOWN"],
 ["phase missing",()=>queryBudget(c,{...l,phaseClaims:{}}).state==="HOLD_PHASE_QUERY_USED_OR_UNKNOWN"],
 ["post phase independent",()=>queryBudget(post,{...l,phaseClaims:{PRECHECK:claim("S1","USED"),POSTCHECK:claim("S2")}}).callQuery===true],
 ["future shared cooldown",()=>queryBudget(c,{...l,cooldown:{workspace:"W",notBefore:"2030-01-01T03:14:00Z"}}).state==="HOLD_QUERY_COOLDOWN"],
 ["next legal actual slot",()=>queryBudget({...post,now:"2030-01-01T03:30:00Z"}, {...l,cooldown:{workspace:"W",notBefore:"2030-01-01T03:14:00Z"}}).callQuery===true],
 ["later clock not an actual slot",()=>!queryBudget({...post,actualSlot:false},l).callQuery],
 ["fresh zero only",()=>{const x=inspect(c,e,r);return x.state==="OBSERVED_ZERO_FRESH_SCOPE_ONLY"&&x.oneCreateCandidate&&!x.historyComplete}],
 ["unknown create empty",()=>inspect(c,e,{...r,state:"ATTEMPTED"}).state==="HOLD_PRIOR_ATTEMPT"],
 ["unknown post empty",()=>inspect(post,{...ep,rows:[]},rp).state==="HOLD_NOT_OBSERVED_NO_RETRY"],
 ["known direct alone",()=>directOnly(post,d,rp).state==="OBSERVED_TARGET_UNIQUENESS_UNKNOWN"],
 ["positive exact set+page",()=>inspect(post,ep,rp).state==="OBSERVED_UNIQUE_IN_FRESH_SCOPE"],
 ["replay current re-read",()=>inspect(replay,{...ep,...env(replay),direct:{...d,...env(replay)}},{...rp,state:"VERIFIED"}).state==="OBSERVED_UNIQUE_IN_FRESH_SCOPE"],
 ["ordinary no management",()=>inspect(post,{...ep,rows:[v,{...v,id:"Q",key:"K0"}]},rp).state==="HOLD_UNEXPECTED_BINDING"],
 ["same id repeated",()=>inspect(post,{...ep,rows:[v,v]},rp).state==="HOLD_DUPLICATE"],
 ["different ids same key",()=>inspect(post,{...ep,rows:[v,{...v,id:"Q"}]},rp).state==="HOLD_UNEXPECTED_BINDING"],
 ["unknown key",()=>inspect(post,{...ep,rows:[{...v,key:"OTHER"}]},rp).state==="HOLD_ROW_IDENTITY"],
 ["unknown title",()=>inspect(post,{...ep,rows:[{...v,title:"OTHER"}]},rp).state==="HOLD_ROW_IDENTITY"],
 ["missing row key",()=>inspect(post,{...ep,rows:[{id:"P",title:c.title}]},rp).state==="HOLD_ROW_IDENTITY"],
 ["pagination incomplete",()=>inspect(post,{...ep,has_more:true},rp).state==="HOLD_QUERY_INCOMPLETE"],
 ["explicit incomplete",()=>inspect(post,{...ep,request_status:{type:"incomplete"}},rp).state==="HOLD_QUERY_INCOMPLETE"],
 ["missing rows",()=>inspect(post,{...ep,rows:undefined},rp).state==="HOLD_QUERY_INCOMPLETE"],
 ["missing coverage",()=>inspect(post,{...ep,coverageKnown:undefined},rp).state==="HOLD_QUERY_INCOMPLETE"],
 ["target wrong version",()=>inspect(post,{...ep,direct:{...d,versionMatch:false}},rp).state==="HOLD_TARGET_READBACK"],
 ["receipt unknown id",()=>inspect(post,ep,{...rp,pageId:undefined}).state==="HOLD_TARGET_READBACK"],
 ["entitlement read never executed",()=>{const x=inspect(c,{...e,observedAt:c.now,error:{code:"usage_limit_reached",classification:"entitlement",retry_after_seconds:808}},r);return x.state==="HOLD_QUERY_ENTITLEMENT"&&x.cooldown.notBefore==="2030-01-01T03:13:28.000Z"&&!x.callQuery}],
 ["generic error no inference",()=>inspect(c,{...e,error:{code:"unknown"}},r).state==="HOLD_QUERY_ERROR"],
 ["phase evidence crossed",()=>inspect(post,e,rp).state==="HOLD_EVIDENCE_BINDING"],
 ["missing phase claim proof",()=>inspect(post,{...ep,phaseClaimVerified:false},rp).state==="HOLD_EVIDENCE_BINDING"],
 ["unknown query status",()=>inspect(post,{...ep,request_status:{type:"unknown"}},rp).state==="HOLD_QUERY_INCOMPLETE"],
 ["old verified does not show current",()=>inspect(post,{...ep,rows:[]},{...rp,state:"VERIFIED"}).state==="HOLD_NOT_OBSERVED_NO_RETRY"],
 ["other container evidence",()=>inspect(post,{...ep,container:"X"},rp).state==="HOLD_EVIDENCE_BINDING"],
 ["old same phase/epoch slot",()=>inspect({...post,slotId:"S4"},ep,rp).state==="HOLD_EVIDENCE_BINDING"],
 ["stale observedAt",()=>inspect(post,{...ep,observedAt:"2030-01-01T03:29:59Z"},rp).state==="HOLD_EVIDENCE_BINDING"],
 ["future observedAt",()=>inspect(post,{...ep,observedAt:"2030-01-01T03:30:01Z"},rp).state==="HOLD_EVIDENCE_BINDING"],
 ["invalid date normalization",()=>inspect(post,{...ep,observedAt:"2030-02-30T03:30:00Z"},rp).state==="HOLD_EVIDENCE_BINDING"],
 ["cross slot old claim",()=>queryBudget({...c,slotId:"S9"},l).state==="HOLD_PHASE_QUERY_USED_OR_UNKNOWN"],
 ["other operation old claim",()=>queryBudget({...c,operationId:"NEW"},l).state==="HOLD_LEDGER_UNKNOWN"],
 ["same operation consumed phase",()=>queryBudget({...c,slotId:"S9"},{...l,phaseClaims:{PRECHECK:claim("S9","USED")}}).state==="HOLD_PHASE_QUERY_USED_OR_UNKNOWN"],
 ["huge finite retry hold",()=>inspect(c,{...e,error:{code:"usage_limit_reached",classification:"entitlement",retry_after_seconds:1e300}},r).state==="HOLD_QUERY_ENTITLEMENT_UNKNOWN"],
 ["nonnumeric retry hold",()=>inspect(c,{...e,error:{code:"usage_limit_reached",classification:"entitlement",retry_after_seconds:"808"}},r).state==="HOLD_QUERY_ENTITLEMENT_UNKNOWN"],
 ["invalid cooldown date hold",()=>queryBudget(c,{...l,cooldown:{workspace:"W",notBefore:"2030-02-30T03:00:00Z"}}).state==="HOLD_COOLDOWN_UNKNOWN"],
 ["direct missing receipt",()=>directOnly(post,d).state==="HOLD_TARGET_READBACK"],
 ["direct wrong receipt page",()=>directOnly(post,d,{...rp,pageId:"Q"}).state==="HOLD_TARGET_READBACK"],
 ["direct illegal receipt state",()=>directOnly(post,d,{...rp,state:"NOT_ATTEMPTED"}).state==="HOLD_TARGET_READBACK"],
 ["direct old slot",()=>directOnly(post,{...d,slotId:"S1"},rp).state==="HOLD_TARGET_READBACK"],
 ["changed title context scope inconsistent",()=>inspect({...c,title:"X"},e,r).state==="HOLD_SCOPE_OR_READER"],
 ["changed ordinary key with rebuilt selector still rejects old evidence",()=>{const x={...c,ordinaryKey:"K2"};x.queryScope=scopeOf(x);return inspect(x,e,r).state==="HOLD_EVIDENCE_BINDING"}],
 ["new selector evidence old receipt rejected",()=>{const x={...c,title:"T2"};x.queryScope=scopeOf(x);return inspect(x,{...e,queryScope:x.queryScope},r).state==="HOLD_RECEIPT_UNKNOWN"}],
 ["changed query limit rejects prior claim",()=>{const x={...c,limit:9};x.queryScope=scopeOf(x);return queryBudget(x,l).state==="HOLD_PHASE_QUERY_USED_OR_UNKNOWN"}],
 ["same claim different reader",()=>queryBudget({...c,reader:"R2",assignedReader:"R2"},l).state==="HOLD_PHASE_QUERY_USED_OR_UNKNOWN"],
 ["malformed cursor zero and empty string",()=>[0,"",false].every(next_cursor=>inspect(c,{...e,next_cursor},r).state==="HOLD_QUERY_INCOMPLETE")],
 ["explicit null cursor accepted",()=>inspect(c,{...e,next_cursor:null},r).state==="OBSERVED_ZERO_FRESH_SCOPE_ONLY"],
 ["standard 429 delay explicit",()=>{const x=inspect(c,{...e,error:{http_status:429,code:"rate_limited",retry_after_seconds:20}},r);return x.state==="HOLD_QUERY_RATE_LIMIT"&&x.cooldown.notBefore==="2030-01-01T03:00:20.000Z"&&x.requiresPersistedCooldown}],
 ["429 no trustworthy delay persists unknown",()=>{const x=inspect(c,{...e,error:{http_status:429,code:"rate_limited"}},r);return x.state==="HOLD_QUERY_RATE_LIMIT_UNKNOWN"&&x.cooldown.status==="UNKNOWN"&&queryBudget(post,{...l,cooldown:x.cooldown}).state==="HOLD_COOLDOWN_UNKNOWN"}],
 ["generic unknown error cannot reset cooldown",()=>{const x=inspect(c,{...e,error:{code:"unknown"}},r);return x.cooldown.status==="UNKNOWN"&&x.requiresPersistedCooldown&&queryBudget(post,{...l,cooldown:x.cooldown}).state==="HOLD_COOLDOWN_UNKNOWN"}],
 ["invariant no remote writes or retries",()=>[queryBudget(c,l),inspect(c,e,r),inspect(post,ep,rp),directOnly(post,d,rp)].every(x=>!x.willWrite&&!x.retry&&!x.historyComplete)]
 ];
 const rows=cases.map(([name,f])=>({name,pass:!!f()}));
 if(rows.some(r=>!r.pass))throw Error(JSON.stringify(rows.filter(r=>!r.pass)));
 return rows;
}
console.log(JSON.stringify(selfTest(),null,2));
