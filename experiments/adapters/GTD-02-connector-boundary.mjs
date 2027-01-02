// UNDEPLOYED exact connector-boundary candidate. No account IDs, user data, credentials, network calls or automatic writes.
// Fixed controller 52c82dd9120cc70c71b53b6cf2c5e9e0f59fb2a5 integrationApi().runCycle(c,p,io).
// Private dispatcher, Notion raw parser, Tasks adapter and durable ledger are NOT implemented here.
export const tools=Object.freeze({nf:"mcp__codex_apps__notion_fetch",nr:"mcp__codex_apps__notion_query_data_sources",nw:"mcp__codex_apps__notion_notion_update_page",cr:"mcp__codex_apps__google_calendar_read_event",cw:"mcp__codex_apps__google_calendar_update_event"});
const has=(o,k)=>!!o&&Object.hasOwn(o,k),obj=o=>!!o&&typeof o==="object"&&!Array.isArray(o),str=x=>typeof x==="string"&&x.trim().length>0;
const canon=x=>Array.isArray(x)?x.map(canon):obj(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
const eq=(a,b)=>JSON.stringify(canon(a))===JSON.stringify(canon(b)),keys=(o,k)=>obj(o)&&eq(Object.keys(o).sort(),[...k].sort());
const iso=x=>str(x)&&Number.isFinite(Date.parse(x))&&new Date(Date.parse(x)).toISOString()===x;
const utc=x=>str(x)&&/T\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|\+00:00)$/.test(x)&&Number.isFinite(Date.parse(x));
const range=v=>keys(v,["start","end","tz"])&&iso(v.start)&&iso(v.end)&&v.tz==="UTC"&&Date.parse(v.start)<Date.parse(v.end);
const hold=reason=>({ok:false,state:"HOLD",reason}),ok=x=>({ok:true,...x});
const age=(t,p,n)=>iso(t)&&iso(n)&&Number.isSafeInteger(p.maxAgeMs)&&p.maxAgeMs>0&&p.maxAgeMs<=120000&&Date.parse(t)<=Date.parse(n)&&Date.parse(n)-Date.parse(t)<=p.maxAgeMs;
function gate(c,p,s,b,n){
 return c?.linked===true&&obj(c.ids)&&["notion","tasks","calendar"].every(k=>Array.isArray(c.ids[k])&&c.ids[k].length===2&&c.ids[k].every(str))&&p?.epoch===c.epoch&&p.owner===c.owner&&eq(p.ids,c.ids)&&p.approvalCurrent===true&&p.unsealed===true&&p.production===false&&p.onlyWriterAttested===true&&p.actualSlot===true&&str(p.slot)&&iso(n)&&iso(p.now)&&iso(p.expires)&&Date.parse(p.now)<=Date.parse(n)&&Date.parse(n)<Date.parse(p.expires)&&Number.isSafeInteger(p.maxAgeMs)&&p.maxAgeMs>0&&p.maxAgeMs<=120000&&s?.readApproved===true&&s.privateReceiptOnly===true&&s.freshIndependentFixture===true&&s.existingSealedFixture===false&&s.epoch===c.epoch&&s.owner===c.owner&&eq(s.ids,c.ids)&&s.slot===p.slot&&eq(s.binding,b)&&iso(s.expires)&&Date.parse(n)<Date.parse(s.expires);
}
const nFields=["title","status","commitment","plan","hardDeadline","importance","urgency","parent","dependencies"];
const nb=(c,b)=>obj(b)&&str(b.workspace)&&b.page===c.ids.notion[0]&&b.collection===c.ids.notion[1]&&b.collection.startsWith("collection://")&&str(b.marker)&&str(b.markerProperty)&&["title","text"].includes(b.markerType)&&obj(b.map)&&nFields.every(k=>str(b.map[k]))&&keys(b.status,["active","done"])&&str(b.status.active)&&str(b.status.done)&&b.status.active!==b.status.done;
const cb=(c,b)=>obj(b)&&b.event===c.ids.calendar[0]&&b.calendar===c.ids.calendar[1]&&str(b.calendar)&&b.calendar!=="primary"&&b.timezone==="UTC";
// Reauthorize every actual call, never run broad query. Identity from marker (not title), exact one row + page.
export function readRequests(c,p,s,b,n,k){
 if(!gate(c,p,s,b,n))return hold("SCOPE");
 if(k==="tasks")return hold("TASKS_CONNECTOR_UNAVAILABLE");
 if(k==="notion"&&nb(c,b.notion)){const z=b.notion;return ok({requests:[
 {tool:tools.nf,args:{id:z.collection,workspace:z.workspace}},
 {tool:tools.nf,args:{id:z.page,workspace:z.workspace}},
 {tool:tools.nr,args:{workspace:z.workspace,data:{mode:"rows",data_source_url:z.collection,limit:2,filter:{type:"group",operator:"and",filters:[{type:"property",property:z.markerProperty,propertyType:z.markerType,operator:"string_is",value:{type:"exact",value:z.marker}}]}}}}
 ]});}
 if(k==="calendar"&&cb(c,b.calendar)){const z=b.calendar;return ok({requests:[{tool:tools.cr,args:{calendar_id:z.calendar,event_id:z.event}}]});}
 return hold("BINDING");
}
const noMembers=x=>x===null||Array.isArray(x)&&x.length===0;
const calKeys=["id","etag","event_type","status","start","end","start_date","end_date","end_time_unspecified","attendees","recurrence","recurring_event_id","original_start_time","attachments","hangout_link","locked","organizer","reminders","summary"];
// read_event (not fetch) declares event_type. Missing optional Google properties are UNKNOWN, not null or empty.
// No top-level event IANA zone returned: only independently attested UTC fixture currently admissible.
export function calendarReceipt(c,p,s,b,n,t,reply,a){
 if(!gate(c,p,s,b,n)||!cb(c,b.calendar)||!age(t,p,n))return hold("SCOPE_FRESHNESS");
 const z=b.calendar,r=reply?.structuredContent;
 if(reply?.isError===true||!obj(r)||!calKeys.every(k=>has(r,k))||r.id!==z.event||!str(r.etag)||r.event_type!=="default"||!["confirmed","cancelled"].includes(r.status)||!str(r.summary))return hold("CALENDAR_RAW_PRESENCE_ID");
 if(a?.exactRequest!==true||a.authenticatedCalendar!==z.calendar||a.originalTimezone!=="UTC"||a.utcZoneIndependentlyVerified!==true)return hold("TIMEZONE_OR_SOURCE");
 if(!utc(r.start)||!utc(r.end)||Date.parse(r.start)>=Date.parse(r.end)||r.start_date!==null||r.end_date!==null||r.end_time_unspecified!==false)return hold("NOT_FIXED_UTC");
 if(!Array.isArray(r.attendees)||r.attendees.length||!noMembers(r.recurrence)||r.recurring_event_id!==null||r.original_start_time!==null||!noMembers(r.attachments)||r.hangout_link!==null||r.locked!==false||r.organizer?.is_self!==true)return hold("NONISOLATED_INCOMPLETE_EVENT");
 if(r.reminders?.use_default!==false||!Array.isArray(r.reminders.overrides)||r.reminders.overrides.some(x=>!obj(x)||!["popup","email"].includes(x.method)||!Number.isInteger(x.minutes)||x.minutes<0||x.minutes>40320))return hold("REMINDER_PRESENCE");
 // Full returned raw projection, including key presence and etag. Private version, not a provider CAS token.
 return ok({snapshot:{kind:"calendar",id:z.event,container:z.calendar,epoch:c.epoch,readAt:t,trusted:true,complete:true,version:JSON.stringify(canon(r)),values:{summary:r.summary,window:{start:new Date(r.start).toISOString(),end:new Date(r.end).toISOString(),tz:"UTC"},reminders:r.reminders.overrides.map(x=>x.minutes),status:r.status,eventType:"event"}},raw:canon(r)});
}
// Notion fetch has no declared typed property object; host private parser must attest the following envelope from
// exact collection schema + page fetch + complete marker rows. Never treat omitted property as empty.
// Schema-confirmed nonwritable formula/button display handles are not their evaluated values.
// lastEditedTime alone is inadequate (minute rounding). All represented raw property values and schema included.
export function notionReceipt(c,p,s,b,n,r){
 if(!gate(c,p,s,b,n)||!nb(c,b.notion)||!age(r?.readAt,p,n))return hold("SCOPE_FRESHNESS");
 const z=b.notion;
 if(r.workspace!==z.workspace||r.page!==z.page||r.collection!==z.collection||r.marker!==z.marker||r.exactRequests!==true||r.schemaFetched!==true||r.rowCount!==1||r.rowPage!==z.page||r.paginationComplete!==true||r.fetchRowWritableEqual!==true||r.schemaAllPropertiesCovered!==true||r.noTruncation!==true||r.noUnknownBlocks!==true||!str(r.lastEditedTime)||!obj(r.properties)||!obj(r.schema)||!eq(Object.keys(r.properties).sort(),Object.keys(r.schema).sort()))return hold("NOTION_RAW_SCHEMA_UNPROVED");
 if([z.markerProperty,...Object.values(z.map)].some(k=>!has(r.properties,k)||!["present","explicit_empty"].includes(r.properties[k]?.presence)||!has(r.properties[k],"value")))return hold("PROPERTY_ABSENT");
 if(r.properties[z.markerProperty].value!==z.marker||Object.values(r.properties).some(x=>!obj(x)||!["present","explicit_empty","unavailable_nonwritable"].includes(x.presence)||!str(x.type)||!has(x,"value")||!has(x,"raw")))return hold("PRESENCE");
 const pick=k=>r.properties[z.map[k]].value,state=Object.keys(z.status).find(k=>z.status[k]===pick("status"));
 const v=Object.fromEntries(nFields.map(k=>[k,k==="status"?state:pick(k)]));
 if(!str(v.title)||!["active","done"].includes(v.status)||!range(v.commitment)||!(v.plan===null||range(v.plan))||!(v.hardDeadline===null||iso(v.hardDeadline))||!Array.isArray(v.dependencies)||r.datePrecisionVerified!==true||r.relationsComplete!==true)return hold("NORMALIZATION_UNPROVED");
 return ok({snapshot:{kind:"notion",id:z.page,container:z.collection,epoch:c.epoch,readAt:r.readAt,trusted:true,complete:true,version:JSON.stringify(canon({lastEditedTime:r.lastEditedTime,properties:r.properties,schema:r.schema})),values:v},raw:canon(r.properties),schema:canon(r.schema)});
}
// Builder only: private host must reserve durable ATTEMPTED, reread all sources immediately before dispatch,
// validate current policy/time/identity and reread the ledger. Both provider update schemas lack CAS/If-Match.
export function writeRequest(c,p,s,b,n,k,patch,r,l){
 if(k==="tasks")return hold("TASKS_CONNECTOR_UNAVAILABLE");
 if(!gate(c,p,s,b,n)||s.writeApproved!==true||s.writePlan?.target!==k||!eq(s.writePlan.patch,patch)||s.writePlan.beforeVersion!==r?.snapshot?.version||r?.ok!==true||!age(r.snapshot.readAt,p,n)||r.snapshot.kind!==k||r.snapshot.id!==c.ids[k]?.[0]||r.snapshot.container!==c.ids[k]?.[1]||r.snapshot.epoch!==c.epoch||l?.durableReadback!==true||l.state!=="ATTEMPTED"||l.dispatchCount!==0||l.epoch!==c.epoch||l.owner!==c.owner||!eq(l.ids,c.ids)||l.slot!==p.slot||l.target!==k||!eq(l.patch,patch)||l.beforeVersion!==r.snapshot.version||!str(l.attemptId)||l.slotTargetKey!==JSON.stringify(canon([c.epoch,c.ids,k,p.slot]))||!obj(patch)||!Object.keys(patch).length)return hold("GRANT_RESERVATION");
 if(k==="notion"&&nb(c,b.notion)){
 const z=b.notion,props={};if(Object.keys(patch).some(key=>!["title","status","commitment"].includes(key)||!p.approved?.notion?.includes(key)))return hold("FIELD_SCOPE");
 if(has(patch,"title")){if(!str(patch.title))return hold("TITLE");props[z.map.title]=patch.title;}
 if(has(patch,"status")){if(!["active","done"].includes(patch.status))return hold("STATUS");props[z.map.status]=z.status[patch.status];}
 if(has(patch,"commitment")){if(!range(patch.commitment))return hold("COMMITMENT");const key=z.map.commitment;props["date:"+key+":start"]=patch.commitment.start;props["date:"+key+":end"]=patch.commitment.end;props["date:"+key+":is_datetime"]=1;}
 return ok({request:{tool:tools.nw,args:{command:"update_properties",page_id:z.page,workspace:z.workspace,allow_async:false,properties:props}},cas:false});
 }
 if(k==="calendar"&&cb(c,b.calendar)&&keys(patch,["window"])&&range(patch.window)&&p.approved?.calendar?.includes("window")&&r.snapshot.values.status==="confirmed"){
 const z=b.calendar,q=p.publish;
 if(q?.approved!==true||q.intent!=="publish_fixed_commitment"||q.eventId!==z.event||q.targetVersion!==r.snapshot.version||!eq(q.targetSnapshot,r.snapshot.values)||!eq(q.requestedWindow,patch.window)||q.constraintsChecked!==true)return hold("PREVIEW");
 return ok({request:{tool:tools.cw,args:{calendar_id:z.calendar,event_id:z.event,start_time:patch.window.start,end_time:patch.window.end,timezone_str:"UTC",notify:false}},cas:false});
 }
 return hold("TARGET_SCOPE");
}
// Independent postread only, not update response. Full returned projection raw comparison; not full hidden REST provider state.
// A successful ACK is not alone enough; unknown effect never retried or automatically attributed.
// reservation is the independently read-back, frozen ATTEMPTED ledger snapshot taken BEFORE dispatch.
// Never synthesize it from ACK or from the post-read values; caller persists UNKNOWN on any nonverified result.
export function verifyPostread(k,b,before,after,patch,ack,n,p,reservation){
 const unknown=reason=>({ok:false,state:"HOLD",reason,executionState:"UNKNOWN",retry:false});
 const r=reservation, prior=before?.snapshot, post=after?.snapshot;
 if(!p||!prior||!str(p.epoch)||!str(p.owner)||!str(p.slot)||!str(prior.version)||!obj(patch)||!Object.keys(patch).length||!obj(p.ids)||!Array.isArray(p.ids[k])||p.ids[k].length!==2||r?.durableReadback!==true||r.state!=="ATTEMPTED"||r.dispatchCount!==0||r.epoch!==p.epoch||r.owner!==p.owner||!eq(r.ids,p.ids)||r.target!==k||r.slot!==p.slot||r.beforeVersion!==prior.version||!eq(r.patch,patch)||!str(r.attemptId)||r.slotTargetKey!==JSON.stringify(canon([p.epoch,p.ids,k,p.slot]))||prior.id!==p.ids[k][0]||prior.container!==p.ids[k][1]||prior.epoch!==p.epoch)return unknown("POSTREAD_RESERVATION_UNPROVED");
 if(!before?.ok||!after?.ok||prior.kind!==k||post?.kind!==k||!age(post.readAt,p,n)||Date.parse(post.readAt)<=Date.parse(prior.readAt)||prior.id!==post.id||prior.container!==post.container||prior.epoch!==post.epoch)return unknown("POSTREAD_UNPROVED");
 if(!eq(post.values,{...prior.values,...patch}))return unknown("BUSINESS_DRIFT");
 if(k==="calendar"){
 const exempt=new Set(["start","end","etag","updated","sequence"]),rest=o=>Object.fromEntries(Object.entries(o).filter(([key])=>!exempt.has(key)));
 if(!obj(before.raw)||!obj(after.raw)||!eq(rest(before.raw),rest(after.raw))||!str(after.raw.etag)||after.raw.etag===before.raw.etag)return unknown("CALENDAR_RAW_DRIFT_OR_VERSION");
 }else if(k==="notion"){
 if(!obj(b?.notion?.map))return unknown("NOTION_TARGET_MAPPING");
 const target=new Set(Object.keys(patch).map(key=>b.notion.map[key])),rest=o=>Object.fromEntries(Object.entries(o).filter(([key])=>!target.has(key)));
 if(!obj(before.raw)||!obj(after.raw)||!eq(before.schema,after.schema)||!eq(rest(before.raw),rest(after.raw)))return unknown("NOTION_SCHEMA_OR_RAW_DRIFT");
 for(const key of target)if(!has(before.raw,key)||!has(after.raw,key)||before.raw[key].type!==after.raw[key].type||before.raw[key].presence!==after.raw[key].presence)return unknown("NOTION_TARGET_PRESENCE");
 }else return unknown("TASKS_UNAVAILABLE");
 if(ack?.attributedToExactAttempt!==true||ack?.synchronousSuccess!==true||ack.attemptId!==r.attemptId||ack.target!==r.target||ack.slot!==r.slot||ack.beforeVersion!==r.beforeVersion||!eq(ack.patch,r.patch))return {ok:false,state:"OBSERVED_AFTER_UNKNOWN_NO_ATTRIBUTION",reason:"NO_ATTRIBUTABLE_ACK",executionState:"UNKNOWN",retry:false};
 return ok({state:"VERIFIED_EFFECT",cas:false});
}
// Explicit no-op runtime entry: no fake Tasks or implied capability. Host dispatcher, parser, durable private ledger and exact native
// readback acceptance still required. Scope cannot be expanded through externally injected mock callbacks here.
export function readiness(){return {state:"HOLD_TASKS_UNIMPLEMENTED",controller:"52c82dd9120cc70c71b53b6cf2c5e9e0f59fb2a5",notion:"REQUEST_AND_RECEIPT_CONTRACT_ONLY",calendar:"REQUEST_AND_RECEIPT_CONTRACT_ONLY",tasks:"UNIMPLEMENTED",notionRawParser:"UNIMPLEMENTED",ledger:"UNIMPLEMENTED",dispatcher:"UNIMPLEMENTED",realIO:false,cas:false};}
export async function runWithConnectors(){return readiness();}
