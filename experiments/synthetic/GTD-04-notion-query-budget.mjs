// Synthetic evidence gate only: no API, storage, lock/CAS, authorization, or writes.
// One assigned reader per workspace/epoch/phase; host must supply genuine evidence.
// Never use this gate to infer absence outside this exact fresh-epoch query.
const text = x => typeof x === "string" && x.trim() !== "";
const iso = s => typeof s==="string" && Number.isFinite(Date.parse(s));
const result = (state, extra={}) => ({state,willWrite:false,retry:false,callQuery:false,historyComplete:false,...extra});
function valid(c){
 return c && ["workspace","epoch","reader","assignedReader","title","ordinaryKey","managedKey"].every(k=>text(c[k])) &&
 c.ordinaryKey!==c.managedKey && ["PRECHECK","POSTCHECK","REPLAY"].includes(c.phase) &&
 c.scopeConfirmed===true && c.approvalCurrent===true && c.actualSlot===true;
}
// Pure proposal only; pass shared cooldown and per-phase claim from trusted host.
// Returned candidate is not an execution permit or a durable claim.
export function queryBudget(c, ledger={}){
 if(!valid(c)||c.reader!==c.assignedReader)return result("HOLD_SCOPE_OR_READER");
 if(ledger.workspace!==c.workspace || ledger.epoch!==c.epoch || typeof ledger.phaseClaims!=="object" || !ledger.phaseClaims || !iso(c.now))return result("HOLD_LEDGER_UNKNOWN");
 if(ledger.cooldown && (ledger.cooldown.workspace!==c.workspace || !iso(ledger.cooldown.notBefore)))return result("HOLD_COOLDOWN_UNKNOWN");
 if(ledger.cooldown && Date.parse(c.now)<Date.parse(ledger.cooldown.notBefore))return result("HOLD_QUERY_COOLDOWN");
 const claim=ledger.phaseClaims[c.phase];
 if(claim!==false)return result("HOLD_PHASE_QUERY_USED_OR_UNKNOWN");
 return result("ONE_EXACT_OR_READ_CANDIDATE",{callQuery:true,queryLimit:1});
}
// The adapter must attest this was the exact bounded OR, not arbitrary search or history.
export function inspect(c, evidence, receipt={}){
 const hold=(s,more={})=>result(s,more);
 if(!valid(c)||c.reader!==c.assignedReader)return hold("HOLD_SCOPE_OR_READER");
 if(!evidence || evidence.workspace!==c.workspace || evidence.epoch!==c.epoch || evidence.phase!==c.phase || evidence.reader!==c.reader||evidence.phaseClaimVerified!==true)return hold("HOLD_EVIDENCE_BINDING");
 if(evidence.error){
   const e=evidence.error;
   if(e.code==="usage_limit_reached" && e.classification==="entitlement"){
     const seconds=e.retry_after_seconds;
     if(!iso(evidence.observedAt)||!Number.isFinite(seconds)||seconds<=0)return hold("HOLD_QUERY_ENTITLEMENT_UNKNOWN");
     return hold("HOLD_QUERY_ENTITLEMENT",{cooldown:{workspace:c.workspace,notBefore:new Date(Date.parse(evidence.observedAt)+Math.ceil(seconds)*1000).toISOString()}});
   }
   return hold("HOLD_QUERY_ERROR");
 }
 if(evidence.exactFilter!==true||evidence.coverageKnown!==true||evidence.queryCount!==1||evidence.has_more!==false||evidence.next_cursor||(evidence.request_status!==undefined && evidence.request_status?.type!=="complete")||!Array.isArray(evidence.rows))return hold("HOLD_QUERY_INCOMPLETE");
 const rows=evidence.rows;
 if(rows.some(r=>!r||!text(r.id)||!text(r.key)||!text(r.title)||r.title!==c.title||![c.ordinaryKey,c.managedKey].includes(r.key)))return hold("HOLD_ROW_IDENTITY");
 if(new Set(rows.map(r=>r.id)).size!==rows.length)return hold("HOLD_DUPLICATE");
 const ordinary=rows.filter(r=>r.key===c.ordinaryKey),managed=rows.filter(r=>r.key===c.managedKey);
 if(ordinary.length||managed.length>1)return hold("HOLD_UNEXPECTED_BINDING");
 const matched=managed[0];
 const exactReceipt=receipt.workspace===c.workspace&&receipt.epoch===c.epoch&&receipt.key===c.managedKey&&text(receipt.operationId);
 if(!exactReceipt)return hold("HOLD_RECEIPT_UNKNOWN");
 if(c.phase==="PRECHECK"){
   if(receipt.state!=="NOT_ATTEMPTED"||receipt.neverDispatched!==true)return hold("HOLD_PRIOR_ATTEMPT");
   return matched?hold("HOLD_EXISTING_BINDING"):hold("OBSERVED_ZERO_FRESH_SCOPE_ONLY",{oneCreateCandidate:true});
 }
 if(receipt.state!=="ATTEMPTED"&&receipt.state!=="VERIFIED")return hold("HOLD_RECEIPT_UNKNOWN");
 if(!matched)return hold("HOLD_NOT_OBSERVED_NO_RETRY");
 // Direct lookup is required in addition to set observation; receipt must identify
 // exactly the same page, scope, and business snapshot (no authorization inferred).
 const d=evidence.direct;
 if(!text(receipt.pageId)||receipt.pageId!==matched.id||!d||d.id!==matched.id||d.key!==matched.key||d.title!==matched.title||d.workspace!==c.workspace||d.epoch!==c.epoch||d.fieldsVerified!==true||d.versionMatch!==true)return hold("HOLD_TARGET_READBACK");
 return hold("OBSERVED_UNIQUE_IN_FRESH_SCOPE",{ordinaryCount:0,managedCount:1});
}
export function directOnly(c,d){
 if(!valid(c)||c.reader!==c.assignedReader||!d||!text(d.id)||d.key!==c.managedKey||d.title!==c.title||d.workspace!==c.workspace||d.epoch!==c.epoch||d.fieldsVerified!==true||d.versionMatch!==true)return result("HOLD_TARGET_READBACK");
 return result("OBSERVED_TARGET_UNIQUENESS_UNKNOWN");
}
export function selfTest(){
 const c={workspace:"W",epoch:"E",reader:"R",assignedReader:"R",title:"Synthetic T",ordinaryKey:"K0",managedKey:"K1",phase:"PRECHECK",scopeConfirmed:true,approvalCurrent:true,actualSlot:true,now:"2030-01-01T03:00:00Z"};
 const l={workspace:"W",epoch:"E",phaseClaims:{PRECHECK:false,POSTCHECK:false,REPLAY:false}};
 const e={workspace:"W",epoch:"E",phase:"PRECHECK",reader:"R",phaseClaimVerified:true,exactFilter:true,coverageKnown:true,queryCount:1,has_more:false,rows:[]};
 const r={workspace:"W",epoch:"E",key:"K1",operationId:"OP",state:"NOT_ATTEMPTED",neverDispatched:true};
 const v={id:"P",key:"K1",title:"Synthetic T"},d={...v,workspace:"W",epoch:"E",fieldsVerified:true,versionMatch:true};
 const post={...c,phase:"POSTCHECK"},ep={...e,phase:"POSTCHECK",rows:[v],direct:d},rp={...r,state:"ATTEMPTED",pageId:"P"};
 const cases=[
 ["assigned read budget",()=>queryBudget(c,l).callQuery===true],
 ["other reader",()=>queryBudget({...c,reader:"X"},l).state==="HOLD_SCOPE_OR_READER"],
 ["phase claimed",()=>queryBudget(c,{...l,phaseClaims:{PRECHECK:true}}).state==="HOLD_PHASE_QUERY_USED_OR_UNKNOWN"],
 ["phase missing",()=>queryBudget(c,{...l,phaseClaims:{}}).state==="HOLD_PHASE_QUERY_USED_OR_UNKNOWN"],
 ["post phase independent",()=>queryBudget(post,{...l,phaseClaims:{PRECHECK:true,POSTCHECK:false}}).callQuery===true],
 ["future shared cooldown",()=>queryBudget(c,{...l,cooldown:{workspace:"W",notBefore:"2030-01-01T03:14:00Z"}}).state==="HOLD_QUERY_COOLDOWN"],
 ["next legal actual slot",()=>queryBudget({...post,now:"2030-01-01T03:30:00Z"}, {...l,cooldown:{workspace:"W",notBefore:"2030-01-01T03:14:00Z"}}).callQuery===true],
 ["later clock not an actual slot",()=>!queryBudget({...post,actualSlot:false},l).callQuery],
 ["fresh zero only",()=>{const x=inspect(c,e,r);return x.state==="OBSERVED_ZERO_FRESH_SCOPE_ONLY"&&x.oneCreateCandidate&&!x.historyComplete}],
 ["unknown create empty",()=>inspect(c,e,{...r,state:"ATTEMPTED"}).state==="HOLD_PRIOR_ATTEMPT"],
 ["unknown post empty",()=>inspect(post,{...ep,rows:[]},rp).state==="HOLD_NOT_OBSERVED_NO_RETRY"],
 ["known direct alone",()=>directOnly(post,d).state==="OBSERVED_TARGET_UNIQUENESS_UNKNOWN"],
 ["positive exact set+page",()=>inspect(post,ep,rp).state==="OBSERVED_UNIQUE_IN_FRESH_SCOPE"],
 ["replay current re-read",()=>inspect({...post,phase:"REPLAY"},{...ep,phase:"REPLAY"},{...rp,state:"VERIFIED"}).state==="OBSERVED_UNIQUE_IN_FRESH_SCOPE"],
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
 ["invariant no remote writes or retries",()=>[queryBudget(c,l),inspect(c,e,r),inspect(post,ep,rp),directOnly(post,d)].every(x=>!x.willWrite&&!x.retry&&!x.historyComplete)]
 ];
 const rows=cases.map(([name,f])=>({name,pass:!!f()}));
 if(rows.some(r=>!r.pass))throw Error(JSON.stringify(rows.filter(r=>!r.pass)));
 return rows;
}
console.log(JSON.stringify(selfTest(),null,2));
