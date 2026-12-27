# GTD-03：Google 专属虚构日历版本条件写实证

2026-12-27 10:39–10:40 北京时间。独立 Dot Agent 经用户 10:36 明确批准，仅设置由本 Google Apps Script 创建的专属二级日历和一条虚构事件；实际 OAuth 页面展开权限详情明确只允许新建辅助日历及查看、创建、更改和删除该应用创建的辅助日历中的活动。未要求或使用旧日历访问权限、后台触发器、部署、额外 scope、Notion token、邮件或访客。零付费。本证据不是跨应用端到端同步或终端通知通过。

## 真实运行和回读

- A 13:00–15:00 → B 14:00–16:00（2027-01-05 +08:00）：同一事件、If-Match e0 条件更新，GET回读B、新etag不等于e0。
- 故意以旧e0尝试C 15:00–17:00：捕获Google前置条件错误文本，随后GET与完整列表证实唯一事件仍为B、新etag不变、标记与ID匹配。未获得原始HTTP数字状态，不能说实际读到了数字412。
- 创建请求明确关闭提醒 useDefault=false，overrides=[]，实机检查无访客；后续条件更新仅改起止时间。最终未单独readback提醒配置，不是Mac/iPhone收到或未收提醒的证明。
- 唯一虚构事件保留供下一阶段，脚本Properties中保留阶段及回执并拒绝重跑。不得为复验重新创建另一日历或事件。真实账号、脚本、日历、事件标识和etag均不记录公开仓。
- 执行器日志显示18:39:48–54（时区未核实，实际墙钟北京时间约10:39–10:40）。各阶段如下，脱敏合成时段保留。

```text
CALENDAR_CREATE_ATTEMPTED
CALENDAR_CREATED
EVENT_CREATE_ATTEMPTED
EVENT_CREATED
A_READBACK_PASS
B_CONDITIONAL_WRITE_ATTEMPTED
B_READBACK_PASS
STALE_ETAG_WRITE_ATTEMPTED
STALE_PRECONDITION_REJECTED
{"oldEtagRejected":true,"uniqueAndUnchanged":true,"finalStart":"2027-01-05T14:00:00+08:00","finalEnd":"2027-01-05T16:00:00+08:00"}
CAS_PASS_KEEP_EVENT
执行完毕
```

## 最小脚本证据（不可直接重跑）

以下是实际运行版的脱敏文本，仅替换合成运行标识、事件ID和测试名称中的日期编号，其他控制逻辑保留。原测试仍存在，不创建第二份。以下并非可自动部署的生产代码；即使测试数据，也必须事前授权才可运行。真实脚本的回执仅保存在受控应用，禁止共享。

manifest:

```json
{
  "timeZone": "Asia/Shanghai",
  "dependencies": {
    "enabledAdvancedServices": [
      {"userSymbol": "Calendar", "serviceId": "calendar", "version": "v3"}
    ]
  },
  "exceptionLogging": "STACKDRIVER",
  "runtimeVersion": "V8",
  "oauthScopes": ["https://www.googleapis.com/auth/calendar.app.created"]
}
```

```javascript
// One-shot isolated synthetic test only. Never deploy or install triggers.
function myFunction() {
  const run='GTD03CAS_SYNTHETIC_RUN_REPLACE';
  const eventId='gtd03casrun00001';
  const p=PropertiesService.getScriptProperties();
  const guard=(ok,message)=>{if(!ok)throw new Error(message);};
  const mark=s=>{p.setProperty('stage',s);console.log(s);};
  guard(!p.getProperty('stage'),'Prior run exists; no automatic retry.');
  mark('CALENDAR_CREATE_ATTEMPTED');
  const c=Calendar.Calendars.insert({summary:'GTD-03 CAS synthetic only RUN_REPLACE',description:run,timeZone:'Asia/Shanghai'});
  guard(c.id&&c.summary==='GTD-03 CAS synthetic only RUN_REPLACE'&&c.description===run&&c.id!=='primary','Calendar identity unknown');p.setProperty('calendarId',c.id);mark('CALENDAR_CREATED');
  const cr=Calendar.Calendars.get(c.id);guard(cr.id===c.id&&cr.description===run,'Calendar readback mismatch');
  const empty=Calendar.Events.list(c.id,{maxResults:100,showDeleted:false});guard(!empty.nextPageToken&&!(empty.items||[]).length,'Calendar is not proven empty');
  const A={start:{dateTime:'2027-01-05T13:00:00+08:00',timeZone:'Asia/Shanghai'},end:{dateTime:'2027-01-05T15:00:00+08:00',timeZone:'Asia/Shanghai'}};
  const B={start:{dateTime:'2027-01-05T14:00:00+08:00',timeZone:'Asia/Shanghai'},end:{dateTime:'2027-01-05T16:00:00+08:00',timeZone:'Asia/Shanghai'}};
  const C={start:{dateTime:'2027-01-05T15:00:00+08:00',timeZone:'Asia/Shanghai'},end:{dateTime:'2027-01-05T17:00:00+08:00',timeZone:'Asia/Shanghai'}};
  const matches=(e,t)=>e.id===eventId&&e.extendedProperties&&e.extendedProperties.private&&e.extendedProperties.private.syntheticRun===run&&Date.parse(e.start.dateTime)===Date.parse(t.start.dateTime)&&Date.parse(e.end.dateTime)===Date.parse(t.end.dateTime)&&!(e.attendees||[]).length;
  mark('EVENT_CREATE_ATTEMPTED');
  const i=Calendar.Events.insert({id:eventId,summary:'GTD-03 synthetic CAS B',...A,extendedProperties:{private:{syntheticRun:run}},reminders:{useDefault:false,overrides:[]},transparency:'transparent',visibility:'private'},c.id,{sendUpdates:'none'});
  guard(i.id===eventId,'Event insert identity unknown');mark('EVENT_CREATED');
  const e0=Calendar.Events.get(c.id,eventId);guard(matches(e0,A)&&e0.etag,'A readback mismatch');p.setProperty('etagA',e0.etag);mark('A_READBACK_PASS');
  const unique=Calendar.Events.list(c.id,{maxResults:100,showDeleted:false});guard(!unique.nextPageToken&&unique.items.length===1&&unique.items[0].id===eventId,'Active event not unique');
  mark('B_CONDITIONAL_WRITE_ATTEMPTED');
  Calendar.Events.patch(B,c.id,eventId,{sendUpdates:'none'},{'If-Match':e0.etag});
  const e1=Calendar.Events.get(c.id,eventId);guard(matches(e1,B)&&e1.etag&&e1.etag!==e0.etag,'B readback mismatch');p.setProperty('etagB',e1.etag);mark('B_READBACK_PASS');
  mark('STALE_ETAG_WRITE_ATTEMPTED');
  let rejected=false;
  try{Calendar.Events.patch(C,c.id,eventId,{sendUpdates:'none'},{'If-Match':e0.etag});}catch(err){const msg=String(err.message||err);rejected=/412|precondition|conditionNotMet/i.test(msg);console.log(rejected?'STALE_PRECONDITION_REJECTED':'STALE_WRITE_UNKNOWN_ERROR');}
  const e2=Calendar.Events.get(c.id,eventId);
  const finalList=Calendar.Events.list(c.id,{maxResults:100,showDeleted:false});
  const unchanged=matches(e2,B)&&e2.etag===e1.etag&&!finalList.nextPageToken&&finalList.items.length===1&&finalList.items[0].id===eventId;
  console.log(JSON.stringify({oldEtagRejected:rejected,uniqueAndUnchanged:unchanged,finalStart:e2.start.dateTime,finalEnd:e2.end.dateTime}));
  guard(rejected&&unchanged,'CAS test not passed; preserve one event for review.');
  mark('CAS_PASS_KEEP_EVENT');
}
```

## 边界与下一验收

版本条件写（Compare-And-Swap 概念近似，服务端If-Match）通过的是单个 Google Event 资源，不等于Notion源端存在CAS、跨服务事务、完整持久操作回执、异常网络响应恢复、多写者安全、源端变更校验或终端通知。未验证Google原始HTTP数字状态、最终提醒配置、删除/取消后的失序、真正Notion自动同步。初次脚本若丢回执不盲重跑；Properties阶段守卫非跨资源原子锁。下一步仅在同一事件经明确提醒测试窗口的批准进行提醒及回读；Notion侧新只读连接/外部URL请求/后台触发不属于这次权限。

一手资料：[Calendar OAuth scopes](https://developers.google.com/workspace/calendar/api/auth)、[Advanced Calendar](https://developers.google.com/apps-script/advanced/calendar)、[Versions/If-Match](https://developers.google.com/workspace/calendar/api/guides/version-resources)、[Calendar triggers](https://developers.google.com/apps-script/reference/script/trigger-builder)。


## 设备提醒第一轮与快速复测（2026-12-27 11:15）

用户事先批准观察 Mac 与 iPhone，始终使用原同一应用专属合成事件，未新建事件/日历或新增账号权限。

**第一轮**：10:58:28 实际条件改期并读回，仍同 ID/标记/唯一列表，最终单个 popup 提前2分钟、useDefault=false。旧提醒目标11:04，新提醒目标11:07，事件11:09–11:11+08。用户11:07:25提供实际系统通知截图，标题与11:09事件一致（私有截图不入仓）；11:09明确确认11:04没有旧提醒，11:11称iPhone好像未收到。Mac/系统通知实见 PASS，旧提醒抑制用户观察 PASS（仅该次），iPhone未观察到，**移动通知未通过**，不能把Mac证明外推至手机。

**快速复测**：用户11:11明确要求尽量一分钟内再测原同一事件。11:13:11实际条件PATCH提交后初次校验不满足全部断言，停止且未重试写；独立只读核实实际最终事件11:14:26–11:16:26+08、单popup提前0分钟、useDefault=false、原ID/marker/唯一、etag变化、status confirmed。首次guard不一致原因为未知（可能时钟精度/读回延迟但未证）；不将回读延迟当原子事务。11:15:48用户明确报告Mac与iPhone均未收到。**该次实际系统提醒失败**，未证明是传播时延、零提前提醒设置、设备同步或其他原因。与第一轮同时存在两个变量：调度提前量较长/短及popup提前2分钟/0分钟，不能推出单一故障原因。禁止因失败无界重试、重新创建事件、或擅自改真实通知设置。先确认iPhone日历中是否实际可见合成事件，再按手机原生Calendar/Google Calendar及通知权限分别诊断；如需再试由用户确认方便的时窗。仍不能声称生产同步已通过。


### 设备诊断实证（11:17–11:26）

用户确认 iPhone Apple Calendar 能看到同一测试日程；事件详情 Alert 1 = At time of event、Alert 2 = None，符合一次0分钟popup的预期显示；用户确认系统 Customize Notifications → Upcoming Events 已开启。用户检查 Calendar Accounts → Fetch New Data，Google 账户显示 **Fetch**，其iCloud账户显示Push（账户标识不入仓）。这支持“手机最终收到事件及配置，但第三方账户更新可能不够及时”的具体线索；仍未证明11:14:26之前是否已同步、实际Fetch频率、单日历Event Alerts或Focus影响。Apple [Calendar settings](https://support.apple.com/en-euro/guide/iphone/iphc37be2016/ios) 说明不支持Push的账户可按Fetch周期刷新，Automatically在充电且Wi-Fi时获取；不能把iCloud账户Push等同Google账户Push。Google [同步手机](https://support.google.com/calendar/answer/151674?co=GENIE.Platform%3DiOS&hl=en) 与 [iOS通知设置](https://support.google.com/calendar/answer/37242?co=GENIE.Platform%3DiOS&hl=en-7) 将官方Google Calendar App列为另一候选通知路径，未安装或修改任何设备设置。优先查实际Fetch间隔及原生App通知，不切换iCloud、不全局调整账户或新增提醒责任方。


### Google Calendar iPhone App 第三轮实测（11:27–11:37）

用户确认 Apple Calendar 的 Google账户 Fetch 间隔为 Automatically、iCloud的Push为独立账户；已安装官方Google Calendar App、系统 Allow Notifications 开启、能看到原同一合成事件。用户配合第三轮，仅同一事件条件改期：11:32:20 实际GET确认事件11:38–11:40+08，唯一popup提前2分钟、useDefault=false，同ID/marker、新etag、完整列表唯一；无任何新授权或新数据对象。11:37:02用户报告 Mac 收到11:36提醒，iPhone未收到。手机官方App显示事件不等于推送送达，且未证明其在提醒前已获得最新版本及通知字段。该次iPhone通知验收未通过。待核官方App事件自身 Notifications=2 min before、系统立即送达与Focus。只做有区分力的后续验证，不盲目重复该测试；不修改真实通知设置、不切换iCloud、不给苹果和Google同时安排重复提醒。原唯一测试事件保留待复核。依据 [Google iOS通知设置](https://support.google.com/calendar/answer/37242?co=GENIE.Platform%3DiOS)；[Apple通知设置](https://support.apple.com/guide/iphone/change-notification-settings-iph7c3d96bab/ios?tab=tab-support)。


## MVP alpha 15:32 最小真实双端只读观测（非联动）

用户14:38明确暂缓提醒故障，优先双入口生命周期安全；14:54提出先MVP。此次独立Dot Agent仅运行原授权 `calendar.app.created` Apps Script **已经存在的纯读取函数**（GET原Calendar、GET原固定ID/私有试验标记、list原隔离日历），未修改脚本、属性或事件，未新建/删除，未新增scope/URLFetch/触发器。真实脱敏回执（IDE23:32:53，北京15:32:53）：

```text
actualStart=2026-12-27 12:10:00 +08
actualEnd=2026-12-27 12:12:00 +08
reminders={useDefault:false,overrides:[{minutes:2,method:'popup'}]}
etagChanged=true; sameId=true; unique=true; status=confirmed
```

原Calendar标记、事件固定ID/私有syntheticRun均符合，列表无下一页且只有1条同ID、无访客；实际事件已过去，不安排新提醒。注意：etagChanged仅对比11:07运行保留的旧etag，不证明与11:46最后版本一致；历史attemptTarget字段亦不是当前状态。**当前12:10–12:12与Dot 11:46已证的11:52–11:54不同，原因/变更者未经核实。** 用户曾说手机自行调整可能收到提醒，但不能根据该表述确定这一变更的主体、具体时点或消息送达。不得把它覆盖回旧时段或推定远端错误，保持原事件现态。

另外经已授权的独立Notion只读连接器读取原隔离B固定页，返回祖先为原虚构5项目库，夹具ID=B、任务、进行中；计划2027-01-05 05:00–07:00Z（北京时间13–15），硬截止2027-01-06 04:00Z（北京时间12点），重要性未评估／有效紧迫紧急／人工锁否；新增专用本地承诺返回无起止值、is_datetime=0。公式值仅返回不透明引用，不冒称已解析；页最后编辑时间15:06:21+08，不能证明15:32后读取时的实时原子快照。两次各自授权范围内的真实读取，不等于同一跨应用事务或完整Notion关系覆盖。不能凭实验标题、历史标记或夹具字母建立共同逻辑身份或业务等同关系。

**用户体验候选状态：两端独立观察｜待核对关联。** 原Calendar时段与Notion拟议时段不同，尚无共同绑定证据；不是已证业务同步冲突或错误。保持各自原值，不写入、回滚、复制、建立绑定或重新触发通知。后续若需真实跨端验证，先在现授权隔离范围证明对象身份、明确绑定意图、最新目标版本和读回策略；不需要额外权限前不索要，任何新增权限/真实任务/部署另批。


## 16:43–16:52 | MVP 首次真实配对、手工编排受控联动（虚构）

用户明确批准仅原独立 Notion 库/原专属应用创建的测试日历各增一条配对虚构记录，过去时段、零提醒、零访客、不扩 scope、不部署或触发器，旧17条及原提醒事件不动；新记录保留供核验。此处全部时间与任务内容为虚构试验，私有页/日历/事件ID、版本串、脚本地址及账号不入仓。

| 实际步骤（北京） | 证据与结果 |
| --- | --- |
| 16:45–16:46 创建 | 两独立 Dot Agent 各一次创建新行/事件，初始12/26 14:00–14:15；Notion 18条、原17×24字段/24定义/8视图净差异[]；Google showDeleted:true完整列表2项（原、新各1），原事件规范化完整签名及etag精确相同；新事件confirmed，无访客/循环、useDefault=false、无overrides。私有唯一映射存原脚本属性：实际固定页ID、calendarId+eventId、显式测试marker、time_commitment_of_task、generation1、两端基线；公开记录仅称A。 |
| 16:46 Notion 一次改期 | 精确重读创建版本，只有新行计划两个端点改为14:30–14:45，初始硬截止16:00、状态进行中、无依赖；API is_datetime=1，原17行不变；无CAS。 |
| 16:47 **实际缺陷：午夜精度误判** | 浏览器PST中该精确截止显示12/26 00:00，Formula实际提示“⛔ HOLD｜时段精度未知”，虽API明确is_datetime=1。未点本地确认，未向Calendar发布。**安全保守但真实误拦**，午夜不能当日期精度真值。独立正向对照仅将新虚构夹具截止改早为15:45（更严格、PST 23:45、仍晚于计划）；不调整旧任务/真实硬截止或修改公式，保留负向证据。 |
| 16:48 正向对照 | 甘特新行真实显示“待确认变更”，唯一Button点击一次→“本地承诺与计划一致”，读回专用Date起止14:30–14:45、is_datetime=1，与计划准确一致，独立截止15:45，状态进行中；原17无变化。 |
| 16:49:59 预览 | 现存Apps Script追加定向手动核验/预览/单次条件写功能；原6函数、manifest/scope、触发器/部署均未改变。实际新事件旧基准14:00–14:15、精确etag与创建相同、原事件签名一致，私有保存绑定、来源观察版本、目标预览版本与唯一op_id；预览日志calendarWrite=false。 |
| 16:50:46 真实发布 | root独立重新读取同Notion新页版本、计划/专用承诺、截止、进行中与精度均与预览相同；在用户已授权该次试验范围内手工确认（不是用户在界面再次点发布）。脚本单写者锁、预览阶段/绑定代次/版本+当前目标精确校验，先记录PATCH_ATTEMPTED，再仅新事件start/end If-Match 写，按原ID GET/list读回新14:30–14:45、status confirmed、reminders useDefault=false无overrides、新etag与真实响应一致且不同于旧值、原事件完整签名一致、2条未增。PUBLISHED_READBACK_PASS。 |
| 16:50:59 重放负对照 | 实际再次选择同一发布函数，前置阶段守卫拒绝：Not a fresh approved preview; HOLD, no retry。无第二次PATCH；旧预览已消费且etag变化，不能重用；这是脚本门拒绝而非本轮服务端原始HTTP 412证据。 |
| 16:51:18 任务完成 | 独立Notion Agent重读完全相同版本，单次状态进行中→已完成，计划/本地承诺14:30–14:45、独立截止15:45、所有关系不变；18条，原17/24定义/8视图净差异[]。未调用Calendar。 |
| 16:51:56 Google GET/list只读 | 实际PUBLISHED_READBACK_PASS，同新ID、confirmed、14:30–14:45、提醒仍空，etagSameAsPublication=true（与发布之后精确相同），原事件签名相同、仍2条。不取消、不删、不二次改期。 |

**裁决：** 一对真实虚构记录的手动编排、显式绑定、正向单次条件改期、重复发布拒绝、完成不误动日程通过；负向午夜精度误判已实机复现且安全HOLD。没有把两个平台变成持续同步器、Notion CAS、全图保护或手机提醒通过；两端无跨服务原子性，完成负向仅证本次手动流程不发一条取消操作，不证明尚未部署的自动机制。双端保留新虚构对象，不清理、不碰旧对象。下一最小缺口：从可信结构化日期精度验证（is_datetime/原始日期时间等）与时区边界替换午夜推断的方式，保守未知不自动发布；先独立反审再决定可逆最薄修正，不加任意新schema/视图。 

### 午夜误拦修复边界（独立只读反审，候选）

独立实际Dot Agent复核官方 [Formula 函数](https://www.notion.com/help/formula-syntax)、[数据库日期属性](https://www.notion.com/help/database-properties)、[API Date](https://developers.notion.com/reference/page-property-values#date)。没有找到官方保证原生Formula可反查日期属性 Include time / 原始精度的函数；`format()`、`formatDate()`、`timestamp()`、`hour()`、两端相等均不能仅凭文档保证区别纯日期与精确午夜；`is_datetime`是本轮连接器真实返回字段，并非公有REST保证。原始API的ISO纯日期/日期时间、偏移（或明确时区）及`end=null` 可提供结构证据，不能用显示字符串、午夜或区间非零推断精度。无新增字段的`format(dateStart(...))`仅待验证诊断候选，不能冒称安全可用。原生HOLD暂保留；受控发布须读取同一对象的原始类型、时区及相关字段版本，精确午夜不能被无故改期，也不得绕过本地HOLD或把纯日期指定为未经用户认可的具体时刻。若本地无法可靠判别，明确提示人工核对，保持安全，待最薄可逆修复经实证后采用。

最短反例集：纯日期单点/范围应保守未知；明确带偏移的午夜（包括跨时区显示午夜）仍是精确时刻；精确跨午夜正时段以实际instant比较；截止有end即范围，不能把等端点范围默认为单点；混合精度、缺时区、无法唯一解析的DST时刻HOLD。以上仅静态设计/官方契约分析，本轮没有修改原Formula、数据、视图或运行额外原生试验。

### 17:30 实机只读诊断环境检查

独立Dot Agent实际打开现有原生Formula编辑器，见 `Preview with` 样本选择、实时结果和 Debug mode；未见明确 Save / Cancel / Discard（仅关闭 X），因此不证明输入能隔离预览或退出丢弃，**未输入任何公式文本，不用共享公式现场尝试**。当前18条、24属性、8视图全量回读净差异=[]。18条当前22个非空日期字段：9个纯日期、13个精确日期时间；13个精确字段的所有非空端点按America/Los_Angeles换算无一午夜。历史明确精确午夜样本属于前一负向快照，已完成的新测试行现态保持，不能为复验重写。原位纯日期与非午夜datetime对照可用；精确午夜只能先以 `parseDate` 常量探测公式类型序列化（若输出同纯日期即证此候选不可用；若不同，仍不能证明真实属性午夜全部可辨）。后续若需独立临时公式诊断须在明确批准的隔离范围进行，不改共享公式、既有记录或视图；仅真实可复核证据决定是否采用。 

### 18:00 | 零 schema 变更的安全裁决候选（时区反例）

本轮主协调者独立核对[官方账号时区设置](https://www.notion.com/help/account-settings)与[日期属性](https://www.notion.com/help/database-properties)，时区可手动设置或自动更新，日期是否含具体时刻是独立设置；文档未保证Formula的显示时区/格式可识别属性原始精度。实际运行 JavaScript Intl 时区转换：虚构精确截止2026-12-26 16:00+08 = 2026-12-26 00:00 PST；2027-07-05 15:00+08 = 2027-07-05 00:00 PDT；2027-01-05 00:00+08 = 2027-01-04 08:00 PST。前一例复核已有实际缺陷的时间关系；后二例为计算反例，不是新增Notion实机。**当地午夜未必罕见：远端宿主可能在普通工作时段误拦，夏令时又改变触发对应时间。** 不用改时区、改真实截止或猜测显示时刻来绕过警报。保持现有原生HOLD及本地确认门；发布前结构化ISO时间、可信偏移/明确时区及全字段版本检查是必要条件而非单独放行条件；本地承诺未成立或依赖、硬截止、关联、生命周期仍不确定即不发布。若仅因精度误拦，保留拟议值和告警，给出可供人工核对的准确原因；未来另经明确授权和实证的替代本地确认路径才可解除。MVP先不新增诊断字段，因为即使格式化常量可区分也没有真实属性精度契约保证。暂列已知受控限制，非已修复；不重复写新旧虚构记录、共享公式、账号时区或测试脚本，也不重新运行已消费的发布操作。
