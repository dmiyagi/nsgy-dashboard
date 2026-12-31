/* Run with the JavaScriptCore harness supplying the application source. */
function fn(name){const a=source.indexOf('function '+name+'('),line=source.slice(a,source.indexOf('\n',a));return line.endsWith('}')?line:source.slice(a,source.indexOf('\n}',a)+2)}
const result=new Function(`
let nccuCompact=true;const nccuSessionViews=new Map();let patient={id:'p',nccuView:'full'};
const findAny=()=>patient,renderNccu=()=>{};
const slotActiveKeys=r=>r.keys||[],slotDef=k=>({fields:k==='exam'?[['cur']]:[['goal'],['out24'],['shift']]});
const soProfileKeys=()=>null,slotAuto=()=>[],slotKeysFromBoxes=()=>[];
${['nccuViewOf','nccuIsCompact','toggleOneNccuCompact','setNccuCompact','nccuReady','slotVisibleFields','slotDefFields','slotCustom','examLatestEntry','examLatestText','slotVal'].map(fn).join('\n')}
const assert=(x,m)=>{if(!x)throw new Error(m)};
assert(nccuIsCompact(patient),'New session did not start compact');
toggleOneNccuCompact('p');assert(!nccuIsCompact(patient),'Card did not expand');
patient={id:'p',nccuView:'compact'};assert(!nccuIsCompact(patient),'Remote snapshot collapsed expanded card');
setNccuCompact(true);assert(nccuIsCompact(patient),'Compact all did not compact');
setNccuCompact(false);assert(!nccuIsCompact(patient),'Expand all did not expand');
toggleOneNccuCompact('p');assert(nccuIsCompact(patient),'Per-card Compact failed');
const r={keys:['exam','drain'],exam:'AOx3',slots:{drain:{goal:'EVD at 10',out24:'100'}}};
assert(!nccuReady(r),'Missing shift output was marked ready');
r.slots.drain.shift='20';assert(nccuReady(r),'All filled boxes did not become ready');
r.slots.drain.goal='  ';assert(!nccuReady(r),'Whitespace was counted as filled');
r.slotFieldsOff={'drain.goal':true};assert(nccuReady(r),'Hidden box prevented readiness');
if(slotVisibleFields(r,'drain').length!==2)throw new Error('Hiding one field removed the other fields');
return 'SO readiness / session view checks PASS';
`)();
report(result);
const routing=new Function(`
let writes=[];
const slotVal=(r,k,f)=>((r.slots||{})[k]||{})[f]||'';
const slotUpdate=(r,k,f,v)=>{r.slots=r.slots||{};r.slots[k]=r.slots[k]||{};r.slots[k][f]=v;writes.push([k,f,v])};
const SLOT_SEED=[],stampF=()=>{},sxNow=()=>1;
${['soSlotMapping','syncTemplateSlots','routeDaytimeUpdate','templateIndividualValue','cleanDiWatchDuplicates'].map(fn).join('\n')}
const r={morningNotes:'original baseline'};
routeDaytimeUpdate(r,'Concern for SIADH');
if(r.slots.sodiumStudies.concern!=='Concern for SIADH'||r.slots.sodiumStudies.urineOsm!==undefined)throw new Error('SIADH update invented results');
routeDaytimeUpdate(r,'Urine osm 650, urine sodium 72, serum osm 270');
if(r.slots.sodiumStudies.urineOsm!=='650'||r.slots.sodiumStudies.urineNa!=='72'||r.slots.sodiumStudies.serumOsm!=='270'||r.morningNotes!=='original baseline')throw new Error('Urine studies were not mapped or baseline was changed');
syncTemplateSlots(r,'BP goal','SBP <160');if(r.slots.bp.goal!=='SBP <160')throw new Error('Template did not populate corresponding board parameter');
const old={so:{'DI watch':'Na 142, UOP 240, 130, Urine Osm 650, spec grav 1.003'},slots:{gu:{cur:'Na 142, UOP 240, 130, Urine Osm 650'},sodiumStudies:{concern:'Na 142, UOP 240; Na 142, UOP 240, 130'}}};
if(templateIndividualValue(old,'DI watch','diWatch','na')!=='142'||templateIndividualValue(old,'DI watch','diWatch','uop')!=='240, 130'||templateIndividualValue(old,'DI watch','diWatch','urineOsm')!=='650'||templateIndividualValue(old,'DI watch','diWatch','sg')!=='1.003')throw new Error('DI watch did not split into distinct measurements');
cleanDiWatchDuplicates(old);if(old.slots.gu.cur!==''||old.slots.sodiumStudies.concern!==''||old.diWatchLegacy.length!==2)throw new Error('DI output duplicates were not removed and archived');
routeDaytimeUpdate(r,'Concern for SIADH, urine osm 650');routeDaytimeUpdate(r,'Concern for SIADH, urine osm 660');
if(r.slots.sodiumStudies.concern.includes(';'))throw new Error('Typing appended incremental concern copies');
return 'Template mapping / daytime sodium routing checks PASS';
`)();report(routing);

const chartResult=new Function(`${['chartOnlyChecks','chartCheckStage'].map(fn).join('\n')}
let c={wf:{}};let stage=chartCheckStage(c);if(stage.k!=='ccam'||stage.undo)throw new Error('First chart check did not advance AM');
c.wf.ccam=1;stage=chartCheckStage(c);if(stage.k!=='ccpm'||stage.undo)throw new Error('Second chart check did not advance PM');
c.wf.ccpm=2;stage=chartCheckStage(c);if(stage.k!=='ccpm'||!stage.undo)throw new Error('Completed chart card did not offer Undo');
return 'Chart checkmark sequence checks PASS';`)();report(chartResult);

const consentResult=new Function(`${['consentCueText','hasMissingConsentCue'].map(fn).join('\n')}
for(const prob of ['OR 10/13 (consented)','OR 10/13 [consented]','OR 10/13','OR tomorrow','consented'])if(hasMissingConsentCue({prob}))throw new Error('Consent suggestion appeared without explicit missing consent');
for(const prob of ['OR 10/13 (not consented)','OR tomorrow (not yet consented)','NOT CONSENTED'])if(!hasMissingConsentCue({prob}))throw new Error('Explicit missing consent was not suggested');
return 'Explicit not-consented suggestion checks PASS';`)();report(consentResult);

const evdResult=new Function(`
const slotDef=k=>({order:{exam:10,drain:15,icp:20,drainOutput:25,na:40}[k]});
const soProfileIndex=()=>null,soProfileKeys=()=>null;
const slotParentOf=k=>({icp:'drain',drainOutput:'drain',na:'neuroplan'})[k]||'';
${['slotOrderIndex','slotGatherChildren','slotSortedKeys','examLatestEntry','examLatestText','slotVal'].map(fn).join('\n')}
const r={slotOrder:['exam','icp','drain','na'],slots:{drain:{goal:'EVD at 0',out24:'235',shift:'20'}}};
const order=slotSortedKeys(r,['exam','icp','drain','na','drainOutput']);
if(order.join(',')!=='exam,drain,icp,drainOutput,na')throw new Error('EVD, ICP and output order is incorrect');
if(slotVal(r,'drainOutput','out24')!=='235'||slotVal(r,'drainOutput','shift')!=='20')throw new Error('Splitting output lost existing measurements');
return 'EVD → ICP → output layout / saved values checks PASS';`)();report(evdResult);

const nestResult=new Function(`
const slotDef=k=>({order:{exam:10,drain:15,icp:20,drainOutput:25,neuroplan:29,na:40,brace:68,bp:60}[k],custom:false});
const soProfileIndex=()=>null,soProfileKeys=()=>null;
const SLOT_PARENT={na:'neuroplan',brace:'neuroplan',icp:'drain',drainOutput:'drain'};
const SLOT_NEIGHBOUR=[];const SLOT_HEADS=['neuroplan','drain','bp','resp','gi'];
${['slotOrderIndex','slotIsHead','slotParentOf','slotGatherChildren','slotSortedKeys'].map(fn).join('\n')}
const flat=slotSortedKeys({},['neuroplan','na','bp','brace','drain','icp']);
if(flat.indexOf('brace')!==flat.indexOf('neuroplan')+2)throw new Error('Bracing did not join its heading');
if(flat.indexOf('brace')>flat.indexOf('bp'))throw new Error('Bracing was left below Cards / BP');
if(flat.indexOf('icp')!==flat.indexOf('drain')+1)throw new Error('ICP left its drain heading');
const mine=slotSortedKeys({slotOrder:['bp','neuroplan','na','brace']},['neuroplan','na','bp','brace']);
if(mine.join(',')!=='bp,neuroplan,na,brace')throw new Error('An order arranged by hand was overridden by nesting');
if(!slotIsHead('bp')||!slotIsHead('gi')||slotIsHead('labs'))throw new Error('Systems and report rows are not told apart');
return 'Section nesting / hand-arranged order checks PASS';`)();report(nestResult);

// The rounds card reads in a clinical order, and the exam it shows is the latest one.
const ORDERS={};source.replace(/\{k:"(\w+)",l:"[^"]*",order:(\d+)/g,(m,k,o)=>{ORDERS[k]=+o;return m});
const orderResult=new Function('ORDERS',`
const slotDef=k=>ORDERS[k]!==undefined?{k:k,l:k,order:ORDERS[k]}:null;
const soProfileKeys=()=>null,soProfileIndex=()=>null;
const SLOT_PARENT={na:'neuroplan',diWatch:'neuroplan',sodiumStudies:'neuroplan',asm:'neuroplan',steroid:'neuroplan',ac:'neuroplan',brace:'neuroplan',vasospasm:'neuroplan',icp:'drain',drainOutput:'drain'};
const SLOT_NEIGHBOUR=[];const SLOT_HEADS=['neuroplan','drain','bp','resp','gi','id','dispo'];
${['slotOrderIndex','slotIsHead','slotParentOf','slotGatherChildren','slotSortedKeys','examLatestEntry','examLatestText','slotVal','slotIsLive'].map(fn).join('\n')}
const keys=['exam','bp','ios','labs','imaging','asm','ac','steroid','id','na','icp','dispo','drain','drainOutput','neuroplan','vitals','resp','gi'];
const got=slotSortedKeys({},keys.slice());
const at=k=>got.indexOf(k);
if(got[0]!=='exam')throw new Error('The exam does not lead the card');
if(got.slice(1,4).join(',')!=='drain,icp,drainOutput')throw new Error('The drains do not follow the exam');
if(at('neuroplan')!==4)throw new Error('The plan does not open with neuro');
['na','asm','steroid','ac','bp','imaging'].forEach((k,i,a)=>{if(i&&at(k)<at(a[i-1]))throw new Error('The neuro block is out of order at '+k)});
if(at('resp')<at('imaging')||at('gi')<at('resp')||at('id')<at('gi'))throw new Error('The other systems do not follow the neuro block');
['vitals','ios','labs'].forEach(k=>{if(at(k)<at('dispo'))throw new Error(k+' was read inside the plan')});
// a hand-arranged order stands, and a row it does not name lands in place
const mine={slotOrder:['exam','bp','drain','neuroplan','dispo']};
const got2=slotSortedKeys(mine,['exam','bp','drain','neuroplan','dispo','na','icp','labs']);
if(got2.indexOf('bp')>got2.indexOf('drain')||got2.indexOf('drain')>got2.indexOf('neuroplan'))throw new Error('A hand-arranged order was overridden');
if(got2.indexOf('icp')!==got2.indexOf('drain')+1)throw new Error('ICP did not land under the drain');
if(got2.indexOf('na')<got2.indexOf('neuroplan')||got2.indexOf('na')>got2.indexOf('dispo'))throw new Error('Sodium did not land in the neuro block');
if(got2.indexOf('labs')!==got2.length-1)throw new Error('Labs did not land with the numbers');
// the exam box always pulls the most recent exam
const fresh={exam:'NEW exam',examAt:5000,slots:{exam:{cur:'OLD typed exam'}},slotAt:{'exam.cur':1000}};
if(slotVal(fresh,'exam','cur')!=='NEW exam')throw new Error('An older typed copy beat the newer rounds exam');
if(!slotIsLive(fresh,'exam','cur'))throw new Error('The newer rounds exam was not marked live');
const typed={exam:'old rounds exam',examAt:1000,slots:{exam:{cur:'typed later'}},slotAt:{'exam.cur':9000}};
if(slotVal(typed,'exam','cur')!=='typed later')throw new Error('A later board edit was thrown away');
const trend={exam:'rounds exam',examAt:1000,examHist:[{ts:9000,text:'latest trend exam'}]};
if(examLatestText(trend)!=='latest trend exam'||slotVal(trend,'exam','cur')!=='latest trend exam')throw new Error('The card did not pull the newest exam');
return 'Card order / latest exam checks PASS';`)(ORDERS);report(orderResult);

// Pulling a drain is its own short workflow.
const procChunk=(source.match(/PROC:\[\["staff"[\s\S]*?\]\],/)||[''])[0];
const PROC_WF=[];procChunk.replace(/\["(\w+)","([^"]*)"\]/g,(m,k,l)=>{PROC_WF.push([k,l]);return m});
const wfResult=new Function('PROC_WF',`
const TYPES={PROC:{},PCON:{},CONSULT:{}},TYPE_WF={PROC:PROC_WF};
const needsDVTHold=()=>true;
${['isDrainPull','noConsentProc','isDressingRemoval','workflowSet','visibleWorkflowSet','workflowComplete'].map(fn).join('\n')}
if(PROC_WF.length!==9)throw new Error('The procedure workflow was not read from the app');
const want='Hold DVT ppx,Order meds,Do proc,Procedure note,Update handoff,Add to proc list + log';
['drain pull','pull EVD','d/c lumbar drain','remove JP','hemovac removal'].forEach(prob=>{
  const c={id:'p',type:'PROC',prob:prob,steps:[],tasks:[],wf:{}};
  if(!isDrainPull(c))throw new Error('Not read as a drain pull: '+prob);
  const got=visibleWorkflowSet(c).map(x=>x[1]).join(',');
  if(got!==want)throw new Error('Drain pull workflow is wrong for '+prob+': '+got);
});
const dp={id:'p',type:'PROC',prob:'drain pull',steps:[],tasks:[],wf:{}};
visibleWorkflowSet(dp).forEach(([k])=>{dp.wf[k]=true});
if(!workflowComplete(dp))throw new Error('A drain pull cannot be finished');
const evd={id:'p2',type:'PROC',prob:'place EVD',steps:[],tasks:[],wf:{}};
const full=visibleWorkflowSet(evd).map(x=>x[1]).join(',');
if(['Tell nursing','Consent','Gather supplies'].some(x=>full.indexOf(x)<0))throw new Error('Placing an EVD lost its workflow: '+full);
const dress={id:'p3',type:'PROC',prob:'remove dssg',steps:[],tasks:[],wf:{}};
if(visibleWorkflowSet(dress).map(x=>x[0]).join(',')!=='supplies,doproc,handoff')throw new Error('Dressing removal changed');
return 'Drain pull workflow checks PASS';`)(PROC_WF);report(wfResult);

// Copying a whole list: one patient per block, a blank line between them,
// tabs only between columns.
const copyResult=new Function(`
const nccuIsRound=r=>!r.type;
${['copyCell','copyTableText','nccuTodoArr','copyTodosOf'].map(fn).join('\n')}
const rows=[['EXX','NCCU06','52F aSAH pcomm coiled POD2','follows commands, PERRL','quiet night\\nno events','Repeat CTH at 6am'],
            ['JON','4E12','28M MVC R crani SDH','drowsy, left drift','pulled line overnight',''],
            ['SMI','C5','L4-5 TLIF POD1','moving all four','','Brace fitting']];
const text=copyTableText(rows);
const blocks=text.split('\\n\\n');
if(blocks.length!==3)throw new Error('Patients are not separated by a blank line: '+blocks.length);
blocks.forEach((b,i)=>{
  if(b.indexOf('\\n')>=0)throw new Error('Patient '+i+' runs over more than one line');
  if(b.split('\\t').length!==6)throw new Error('Patient '+i+' is not six columns: '+b);
});
if(blocks[0].indexOf('quiet night no events')<0)throw new Error('A multi-line note broke the row: '+blocks[0]);
if(blocks[1].split('\\t')[5]!=='')throw new Error('A patient with no to-dos shifted the row instead of leaving a blank column');
if(copyCell('  spaced   out  ')!=='spaced out')throw new Error('Cell text was not tidied');
if(copyCell(null)!==''||copyCell(undefined)!=='')throw new Error('An empty field did not come out blank');
if(copyCell('tab\\there').indexOf('\\t')>=0)throw new Error('A tab inside a field would split a column');
// the sign-out list carries the morning baseline and the sign-out as well
const seven=copyTableText([['EXX','NCCU06','52F aSAH POD2','follows commands','stable overnight','q1h checks.','Repeat CTH'],
                           ['JON','4E12','28M MVC SDH','drowsy','','drowsy, left drift.','']]).split('\\n\\n');
seven.forEach((b,i)=>{if(b.split('\\t').length!==7)throw new Error('Sign-out patient '+i+' is not seven columns: '+b)});
if(seven[1].split('\\t')[4]!=='')throw new Error('An empty morning box shifted the row instead of leaving a blank column');
// only open to-dos are handed over
const todos=copyTodosOf({steps:[{t:'Repeat CTH at 6am',done:false},{t:'Call family',done:true},{t:'Wean cardene',done:false},{t:'   ',done:false}]});
if(todos!=='Repeat CTH at 6am · Wean cardene')throw new Error('Open to-dos came out wrong: '+todos);
if(copyTodosOf({steps:[]})!=='')throw new Error('A card with no to-dos did not come out blank');
return 'Copy-as-columns checks PASS';`)();report(copyResult);

// ---------- one light per thing, and one SO badge ----------
// Pending to-dos are the only dot on a rounds row now: the blue imaging light
// is gone, and SO is said once, after the three letters.
const rowLightsResult=(function(){
  ["roundImagingIndicator","roundImagingPendingText",".imgind",".roomresp","sodoneroom"].forEach(x=>{
    if(source.indexOf(x)>=0)throw new Error(x+' is still in the app');
  });
  const row=source.match(/function roundRowCard\(r\)\{[\s\S]*?\n\}\n/)[0];
  if(row.indexOf("roundTodoIndicator(r)")<0)throw new Error('the to-do light is gone from the row');
  if(row.indexOf("soMemberBadge")>=0)throw new Error('the row still carries a second SO badge');
  if(row.indexOf('class="rwho"')<0)throw new Error('the room pill changed shape');
  const open=source.match(/'<div class="badges">'\+roundIdentityBadges\(r\)[^\n]*/)[0];
  if(open.indexOf("soMemberBadge")>=0||open.indexOf("+nccu+")>=0)throw new Error('the open card still carries a second SO badge');
  const ident=source.match(/function roundIdentityBadges\(r,mask\)\{[\s\S]*?\n\}\n/)[0];
  if(ident.indexOf("soReadyBadge(r)")<0)throw new Error('the SO badge after the initials is gone');
  if(ident.indexOf("roomresp")>=0)throw new Error('the room pill still carries an SO dot');
  // pending to-dos read red
  const css=source.match(/\.todoind\{[^}]*\}/)[0];
  if(css.indexOf("var(--e3)")<0)throw new Error('the to-do light is not red');
  if(css.indexOf("var(--e2)")>=0)throw new Error('the to-do light is still orange');
  return 'Row lights / single SO badge checks PASS';
})();report(rowLightsResult);

// The SO board is the rounds list: rounds patients and chart checks, nothing else.
const boardResult=new Function(`
const soComparator=()=>((a,b)=>(a.created||0)-(b.created||0));
let S={rounds:[],consults:[]};
const roundArchived=r=>!!(r&&r.archiveUntil&&Date.now()<r.archiveUntil);
${['nccuIsRound','soOnActiveList','soBoardEligible','nccuPatients'].map(fn).join('\n')}
S.rounds=[{id:'r1',created:1,nccuSO:true},
          {id:'rw',created:2,nccuSO:true,listMode:'wound'},
          {id:'ro',created:3}];
S.consults=[{id:'cc',type:'CHART',created:4,nccuSO:true},
            {id:'cx',type:'CONSULT',created:5,nccuSO:true},
            {id:'cp',type:'PROC',created:6,nccuSO:true},
            {id:'cd',type:'CHART',created:7,nccuSO:true,closed:true},
            {id:'ch',type:'CHART',created:8,nccuSO:true,listHidden:true},
            {id:'cl',type:'CONSULT',created:9,nccuSO:true,roundId:'r1'}];
const ids=nccuPatients().map(x=>x.id);
if(ids.indexOf('r1')<0)throw new Error('A rounds patient fell off the SO board');
if(ids.indexOf('cc')<0)throw new Error('A chart check fell off the SO board');
if(ids.indexOf('cx')>=0)throw new Error('A plain consult is still on the SO board');
if(ids.indexOf('cp')>=0)throw new Error('A procedure card is still on the SO board');
if(ids.indexOf('cl')>=0)throw new Error('A consult linked to a rounds card is still on the SO board');
if(ids.indexOf('rw')>=0)throw new Error('A wound-list card is on the SO board');
if(ids.indexOf('ro')>=0)throw new Error('A rounds card that was never added is on the SO board');
if(ids.indexOf('cd')>=0||ids.indexOf('ch')>=0)throw new Error('A closed or hidden chart check is on the SO board');
if(ids.length!==2)throw new Error('The SO board holds more than the rounds list: '+ids.join(','));
if(!soBoardEligible({type:'CHART'})||soBoardEligible({type:'CONSULT'})||soBoardEligible(null))throw new Error('Eligibility is wrong');
return 'SO board membership checks PASS';`)();report(boardResult);

// One format for the whole board, with an Undo that puts every card back.
const tmplAllResult=new Function(`
const SO_TMPLS={nccu:{name:'NCCU'},nccushort:{name:'Short NCCU'},floor:{name:'Floor'}};
const soComparator=()=>((a,b)=>(a.created||0)-(b.created||0));
let S={rounds:[],consults:[]},toasts=[],undo=null;
const stampF=(r,k)=>{r.fAt=r.fAt||{};r.fAt[k]=1},syncLinkedSo=()=>{},findAny=id=>S.rounds.concat(S.consults).find(x=>x.id===id);
const showToast=(m,fn)=>{toasts.push(m);undo=fn||null};
const buildSOChips=()=>{},buildSOFields=()=>{},renderSoBoardBtn=()=>{},renderRounds=()=>{},renderNccu=()=>{},flushAutosave=()=>{},soId=null;
const document={getElementById:()=>null};
const esc=t=>String(t);
const roundArchived=r=>!!(r&&r.archiveUntil&&Date.now()<r.archiveUntil);
const soTmplPinned=r=>!!(r&&r.soTPin);
const soAutoTemplateAll=()=>{};
${['nccuIsRound','soOnActiveList','soBoardEligible','nccuPatients','soSetTemplateAll'].map(fn).join('\n')}
S.rounds=[{id:'a1',created:1,nccuSO:true,soT:'nccu',slotOrder:['exam','neuroplan','na'],exam:'follows commands',slots:{na:{goal:'Na 145'}}},
          {id:'a2',created:2,nccuSO:true,soT:'floor',exam:'drowsy'},
          {id:'off',created:3,soT:'floor'}];
S.consults=[{id:'cc',type:'CHART',created:4,nccuSO:true,soT:'floor'},
            {id:'cx',type:'CONSULT',created:5,nccuSO:true,soT:'floor'}];
const content=JSON.stringify([S.rounds[0].exam,S.rounds[0].slots,S.rounds[1].exam]);
soSetTemplateAll('nccushort');
if(S.rounds[0].soT!=='nccushort'||S.rounds[1].soT!=='nccushort')throw new Error('A board patient was left on the old format');
if(S.consults[0].soT!=='nccushort')throw new Error('A chart check on the board was left behind');
if(S.consults[1].soT!=='floor')throw new Error('A consult that is not on the board was changed');
if(S.rounds[2].soT!=='floor')throw new Error('A card that is not on the SO board was changed');
if(JSON.stringify([S.rounds[0].exam,S.rounds[0].slots,S.rounds[1].exam])!==content)throw new Error('Switching the format changed what was typed');
if(S.rounds[0].slotOrder)throw new Error('A hand-placed order survived the format change');
if(!S.rounds[0].fAt||!S.rounds[0].fAt.soT)throw new Error('The change was not stamped, so it would not sync');
if(!/2 patients|3 patients/.test(toasts[toasts.length-1]))throw new Error('The toast did not say how many moved: '+toasts[toasts.length-1]);
if(!undo)throw new Error('No Undo was offered');
undo();
if(S.rounds[0].soT!=='nccu'||S.rounds[1].soT!=='floor'||S.consults[0].soT!=='floor')throw new Error('Undo did not put the formats back');
if(JSON.stringify(S.rounds[0].slotOrder)!==JSON.stringify(['exam','neuroplan','na']))throw new Error('Undo did not put the hand-placed order back');
soSetTemplateAll('nccushort');
const stamps=S.rounds.map(r=>r.updatedAt).join(',');
soSetTemplateAll('nccushort');
if(S.rounds.map(r=>r.updatedAt).join(',')!==stamps)throw new Error('Running it again when every card matches still churned the cards');
if(!/already on Short NCCU/.test(toasts[toasts.length-1]))throw new Error('It did not say everything already matched: '+toasts[toasts.length-1]);
soSetTemplateAll('nope');
if(S.rounds[0].soT!=='nccushort')throw new Error('An unknown format was applied');
return 'Format-for-all checks PASS';`)();report(tmplAllResult);

const shortResult=new Function(`
const SO_PROFILES={},SO_PROFILE_ONLY={nccushort:true},SO_TMPLS={nccushort:{name:'Short NCCU',fields:[]}};
const soProfileCache={},SLOT_CUSTOM={},SO_SLOTS=[];
const slotDef=k=>({k:k,fields:[['goal'],['cur']],order:1});
const slotText=r=>String(r.raw||'');
const slotIsSpine=r=>/tlif|fusion|acdf|lami|cord/i.test(slotText(r));
const slotVal=(r,k,f)=>((r.slots||{})[k]||{})[f]||'';
const slotAuto=()=>['na','asm','drain','bp'],slotKeysFromBoxes=()=>['asm'],slotKeysBoxOff=()=>[];
const slotSortedKeys=(r,keys)=>keys;
${['slotFilled','soProfileForTemplate','soProfileKeys','soProfileIndex','slotActiveKeys'].map(fn).join('\n')}
SO_PROFILES.nccushort=r=>{
  const keys=['exam','neuroplan'];
  if(slotFilled(r,'ac')||/dvt|lovenox|heparin/i.test(slotText(r)))keys.push('ac');
  if(slotIsSpine(r)||slotFilled(r,'brace'))keys.push('brace');
  return keys;
};
const cranial={soT:'nccushort',raw:'aSAH pcomm coiled POD2, Keppra',slots:{na:{goal:'135-145'}}};
if(slotActiveKeys(cranial).join(',')!=='exam,neuroplan')throw new Error('Short NCCU brought rows it was not asked for');
const dvt={soT:'nccushort',raw:'aSAH POD2, lovenox held since 8/20',slots:{}};
if(slotActiveKeys(dvt).indexOf('ac')<0)throw new Error('Short NCCU dropped the DVT plan where it applies');
const spine={soT:'nccushort',raw:'L4-5 TLIF POD1, lovenox POD1',slots:{}};
if(slotActiveKeys(spine).join(',')!=='exam,neuroplan,ac,brace')throw new Error('Short NCCU dropped the spine plan');
const full={soT:'nccu',raw:'aSAH pcomm coiled POD2',slots:{}};
if(slotActiveKeys(full).indexOf('na')<0)throw new Error('A normal template lost its detected rows');
return 'Short NCCU walk checks PASS';`)();report(shortResult);

const compactExamResult=new Function(`
const examHistOpen={r:true};let S={rounds:[{id:'r',collapsed:false,examOpen:true}],consults:[{id:'c',type:'CHART',collapsed:false,examOpen:true}]};
const renderRounds=()=>{},renderCal=()=>{},save=()=>{};
${['compactExamTrend','togRoundCollapse','collapseRounds','collapseChartChecks'].map(fn).join('\n')}
togRoundCollapse('r');if(!S.rounds[0].collapsed||S.rounds[0].examOpen||examHistOpen.r)throw new Error('Card Compact did not close exam panels');
togRoundCollapse('r');if(S.rounds[0].examOpen)throw new Error('Reopening card reopened exam trend');
S.rounds[0].examOpen=true;collapseRounds(true);if(S.rounds[0].examOpen||S.consults[0].examOpen)throw new Error('Compact all did not close exam trends');
S.consults[0].examOpen=true;collapseChartChecks(true);if(S.consults[0].examOpen)throw new Error('Chart Compact did not close exam trend');
return 'Compact card / exam trend checks PASS';`)();report(compactExamResult);

// ---------- Morning-baseline change highlight ----------
function mbFn(n){
  const m=source.match(new RegExp("\\nfunction "+n+"\\([\\s\\S]*?\\n\\}\\n"));
  if(!m)throw new Error("could not find "+n);
  return m[0];
}
const mbResult=new Function(`
${mbFn("sameDayAs")}
${mbFn("roundBaselineFresh")}
${mbFn("roundOutdatedBits")}
function fieldStamp(r,k){return (r.fAt||{})[k]||0}
function roundBaselineStamp(r){return fieldStamp(r,"morningNotes")}
const now=Date.now();
const mk=o=>Object.assign({morningNotes:"base",fAt:{morningNotes:now},slotAt:{}},o);

if(!roundBaselineFresh(mk({})))throw new Error('Fresh baseline did not flag');
if(roundBaselineFresh(mk({mbSeen:now+1})))throw new Error('Acknowledged baseline still flagged');
if(roundBaselineFresh(mk({morningNotes:"   "})))throw new Error('Empty baseline flagged');
if(roundBaselineFresh(mk({fAt:{morningNotes:now-36*3600*1000}})))throw new Error("Yesterday's baseline flagged");
if(roundBaselineFresh(mk({fAt:{}})))throw new Error('Unstamped baseline flagged');

// what is older than the baseline, and what is not
const at=now;
let bits=roundOutdatedBits({exam:"AOx3",plan:"watch",fAt:{exam:at-1000,plan:at-1000},slotAt:{"a.b":at-1000}},at);
if(bits.join()!=="exam,plan,sign-out boxes")throw new Error('Outdated bits wrong: '+bits.join());
bits=roundOutdatedBits({exam:"AOx3",plan:"watch",fAt:{exam:at+1000,plan:at+1000},slotAt:{"a.b":at+1000}},at);
if(bits.length)throw new Error('Fresher fields reported as older: '+bits.join());
bits=roundOutdatedBits({exam:"",plan:"",fAt:{exam:at-1000,plan:at-1000},slotAt:{}},at);
if(bits.length)throw new Error('Empty fields reported as older: '+bits.join());
return 'Morning-baseline highlight checks PASS';`)();report(mbResult);

// the replaced baseline is kept, and both new fields travel between devices
const mbSyncResult=(function(){
  const save=source.match(/if\(kind==="morning"\)\{[\s\S]*?\n  \}/);
  if(!save)throw new Error('morning baseline capture missing from patientHandoffNotesSave');
  if(save[0].indexOf("r.mbPrev=was")<0)throw new Error('previous baseline not kept');
  if(save[0].indexOf('stampF(r,"mbPrev")')<0)throw new Error('mbPrev not stamped');
  const mf=source.match(/const MERGE_FIELDS=\[[\s\S]*?\];/);
  if(!mf)throw new Error('MERGE_FIELDS not found');
  ["mbPrev","mbSeen"].forEach(k=>{if(mf[0].indexOf('"'+k+'"')<0)throw new Error(k+' missing from MERGE_FIELDS')});
  if(source.indexOf('stampF(r,"mbSeen")')<0)throw new Error('mbSeen not stamped when cleared');
  // the marker belongs to the SO board only
  const card=source.match(/function nccuCardHtml\(r\)\{[\s\S]*?\n\}\n/);
  if(!card)throw new Error('nccuCardHtml not found');
  if((card[0].match(/roundBaselineChip\(r\)/g)||[]).length!==2)throw new Error('baseline chip missing from an SO card layout');
  if(card[0].indexOf("roundBaselineDiffHtml(r)")<0)throw new Error('baseline wording missing from the SO card');
  const rows=source.match(/function roundRowCard\(r[\s\S]*?\n\}\n/);
  if(rows&&rows[0].indexOf("roundBaselineChip")>=0)throw new Error('baseline chip leaked onto the rounds row');
  const notes=source.match(/function patientHandoffNotesHtml\(r\)\{[\s\S]*?\n\}\n/);
  if(notes&&notes[0].indexOf("roundBaselineDiffHtml")>=0)throw new Error('baseline wording leaked onto the rounds card');
  return 'Baseline highlight sync checks PASS';
})();report(mbSyncResult);

// ---------- Rounds auto-updates the SO board ----------
const soPullResult=new Function(`
${(source.match(/function soPullParts\([\s\S]*?\n\}\n/)||[""])[0]}
${(source.match(/function soPullSame\([^\n]*\n/)||[""])[0]}
function examLatestText(r){return String(r.exam||"")}
function roundProblemText(r){return String(r.raw||"")}
const r={morningNotes:"a",daytimeNotes:"b",exam:"c",raw:"d"};
const p=soPullParts(r);
if(p.m!=="a"||p.d!=="b"||p.e!=="c"||p.o!=="d")throw new Error('Pull parts read the wrong fields');
if(!soPullSame(p,soPullParts(r)))throw new Error('Unchanged card reported as changed');
if(soPullSame(p,null))throw new Error('A card never pulled was treated as current');
["morningNotes","daytimeNotes","exam","raw"].forEach(k=>{
  const c=Object.assign({},r);c[k]=c[k]+"!";
  if(soPullSame(p,soPullParts(c)))throw new Error('A change to '+k+' did not trigger a pull');
});
return 'SO pull signature checks PASS';`)();report(soPullResult);

const soPullWiring=(function(){
  const fn=(source.match(/function soAutoPull\(r\)\{[\s\S]*?\n\}\n/)||[""])[0];
  if(!fn)throw new Error('soAutoPull not found');
  if(fn.indexOf("if(soPullSame(was,now))return 0")<0)throw new Error('pull does not stop when nothing moved');
  if(fn.indexOf("soRefreshFromBaseline")<0||fn.indexOf("soRefreshFromDaytime")<0)throw new Error('notes are not refiled on a pull');
  if(fn.indexOf('was&&was.o!==now.o')<0)throw new Error('the one-liner follows rounds without rounds having moved');
  if(fn.indexOf('r.soSnap["One-liner"]')<0)throw new Error('a replaced one-liner is not kept for the change view');
  const all=(source.match(/function soAutoPullAll\(\)\{[\s\S]*?\n\}\n/)||[""])[0];
  if(all.indexOf("if(soPulling)return 0")<0)throw new Error('no re-entry guard on the board pull');
  if(all.indexOf("if(n)autosave()")<0)throw new Error('a pull that changed nothing still saves');
  const render=(source.match(/function renderNccu\(\)\{[\s\S]*?renderNccuHighlightChips/)||[""])[0];
  if(render.indexOf("soAutoPullAll()")<0)throw new Error('the board does not pull when it opens');
  if(source.indexOf("let nccuCompact=true,nccuDiff=true")<0)throw new Error("today's changes are not shown by default");
  if(source.indexOf("function soPullUndoAll()")<0)throw new Error('a pull cannot be undone');
  return 'SO auto-pull wiring checks PASS';
})();report(soPullWiring);

// ---------- Grouping by tag ----------
const tagGroupResult=new Function(`
${(source.match(/function roundPrimaryTag\([\s\S]*?\n\}\n/)||[""])[0]}
${(source.match(/function roundHasTag\([\s\S]*?\n\}\n/)||[""])[0]}
${(source.match(/function roundTagsInUse\([\s\S]*?\n\}\n/)||[""])[0]}
${(source.match(/const ROUND_GROUP_ALL="\*";/)||[""])[0]}
${(source.match(/function roundTagSections\([\s\S]*?\n\}\n/)||[""])[0]}
function normalizeRoundTags(t){const o=[];(t||[]).forEach(x=>{x=String(x||"").trim();if(x&&o.indexOf(x)<0)o.push(x)});return o.slice(0,4)}
const S={};
const mk=(id,tags)=>({id:id,tags:tags});
const arr=[mk("a",["5E"]),mk("b",["5E"]),mk("c",["7W"]),mk("d",[]),mk("e",["7W","5E"])];

if(roundTagsInUse(arr).join()!=="5E,7W")throw new Error('Tags in use wrong: '+roundTagsInUse(arr));
if(roundPrimaryTag(arr[4])!=="7W")throw new Error('A card files under its first tag');
if(!roundHasTag(arr[4],"5E"))throw new Error('A later tag is not seen');

S.roundGroupTag="";
if(roundTagSections(arr)!==null)throw new Error('Sections built while grouping is off');

// every tag: each card lands in exactly one section
S.roundGroupTag="*";
let sec=roundTagSections(arr);
if(sec.map(x=>x[0]+":"+x[1].length).join(" ")!=="5E:2 7W:2 No tag:1")
  throw new Error('Every-tag sections wrong: '+sec.map(x=>x[0]+":"+x[1].length).join(" "));
let seen={};sec.forEach(x=>x[1].forEach(r=>{if(seen[r.id])throw new Error('Card '+r.id+' rendered twice');seen[r.id]=1}));
if(Object.keys(seen).length!==arr.length)throw new Error('A card was dropped from the sections');

// one tag: that tag, then everyone else — the card tagged second still counts
S.roundGroupTag="5E";
sec=roundTagSections(arr);
if(sec.map(x=>x[0]+":"+x[1].length).join(" ")!=="5E:3 Everyone else:2")
  throw new Error('Single-tag sections wrong: '+sec.map(x=>x[0]+":"+x[1].length).join(" "));
seen={};sec.forEach(x=>x[1].forEach(r=>{if(seen[r.id])throw new Error('Card '+r.id+' rendered twice');seen[r.id]=1}));
if(Object.keys(seen).length!==arr.length)throw new Error('A card was dropped from the single-tag sections');
return 'Tag grouping checks PASS';`)();report(tagGroupResult);

// chart checks count as patients, and they carry their tags into the list
const chartCountResult=(function(){
  const rc=source.match(/const total=list\.length\+chartItems\.length;[\s\S]*?archived\.length\+" archived":""\);/);
  if(!rc)throw new Error('The count does not include chart checks');
  if(rc[0].indexOf('" · incl "+chartItems.length+" chart check"')<0)throw new Error('The count does not say how many are chart checks');
  const proxy=source.match(/function chartCheckRoundProxy\(c\)\{[\s\S]*?\n\}\n/)[0];
  if(proxy.indexOf("((c&&c.tags)||[]).concat(roundTags(raw||label))")<0)throw new Error("A chart check's own tags are dropped");
  if(proxy.indexOf("normalizeRoundTags((r.tags||[]).concat(c&&c.tags||[]))")<0)throw new Error("A linked chart check's tags are dropped");
  return 'Chart checks counted as patients PASS';
})();report(chartCountResult);

// the setting is saved, stamped, shipped and merged like every other list setting
const tagSaveResult=(function(){
  const need=[
    ['d.roundGroupTag=String(d.roundGroupTag||"");','migrate does not default the setting'],
    ['d.roundGroupTagAt=d.roundGroupTagAt||0;','migrate does not default the stamp'],
    ['roundGroupTag:String(S.roundGroupTag||""),roundGroupTagAt:S.roundGroupTagAt||0,','the setting is not in syncDoc'],
    ['const lgt=local.roundGroupTagAt||0,rgt=remote.roundGroupTagAt||0;','merge does not compare the stamps'],
    ['roundGroupTag:roundGroupTag,roundGroupTagAt:roundGroupTagAt,','merge does not return the setting'],
    ['S.roundGroupTag=merged.roundGroupTag;S.roundGroupTagAt=merged.roundGroupTagAt;','a sync result does not apply the setting'],
    ['S.roundGroupTag=m.roundGroupTag;S.roundGroupTagAt=m.roundGroupTagAt;','a restored backup does not apply the setting']
  ];
  need.forEach(([frag,msg])=>{if(source.indexOf(frag)<0)throw new Error(msg)});
  const setter=source.match(/function setRoundGroupTag\(v\)\{[\s\S]*?\n\}\n/)[0];
  if(setter.indexOf("S.roundGroupTagAt=Date.now()")<0)throw new Error('the setter does not stamp the change');
  if(setter.indexOf("save()")<0)throw new Error('the setter does not save');
  // last write wins, both directions
  const win=(lv,lat,rv,rat)=>{
    const lgt=lat||0,rgt=rat||0;
    return (lgt||rgt)?(lgt>=rgt?String(lv||""):String(rv||"")):String(lv||rv||"");
  };
  if(win("5E",2000,"7W",9000)!=="7W")throw new Error('A newer remote choice did not win');
  if(win("5E",9000,"7W",2000)!=="5E")throw new Error('A newer local choice did not win');
  if(win("",0,"7W",0)!=="7W")throw new Error('An unstamped setting was lost');
  return 'Tag grouping save/sync checks PASS';
})();report(tagSaveResult);

// ---------- Find in context ----------
const ctxResult=new Function(`
${(source.match(/function ctxClauses\([\s\S]*?\n\}\n/)||[""])[0]}
${(source.match(/const CTX_MAX=\d+;/)||[""])[0]}
${(source.match(/function ctxSnippets\([\s\S]*?\n\}\n/)||[""])[0]}
function rxEsc(s){return String(s).replace(/[.*+?^\${}()|[\\]\\\\]/g,"\\\\$&")}

// a full stop only ends a clause when a space or the end follows it
let c=ctxClauses("cardene gtt 0.5 mg/hr for SBP < 140. Na 138, keep > 135");
if(c.length!==3)throw new Error('Clause split wrong: '+JSON.stringify(c));
if(c[0].indexOf("0.5")<0)throw new Error('A decimal was split apart');
c=ctxClauses("keppra 1g q.12h, dex 2.5 mg");
if(c.length!==2||c[0].indexOf("q.12h")<0)throw new Error('A dose abbreviation was split apart: '+JSON.stringify(c));
if(ctxClauses("one\\ntwo, three").length!==3)throw new Error('Line breaks do not split');

// the clause a term sits in comes back, and only that clause
let s=ctxSnippets("Na 138, cardene gtt for SBP less than 140, keppra 1g BID","cardene");
if(s.length!==1||s[0]!=="cardene gtt for SBP less than 140")throw new Error('Wrong clause: '+JSON.stringify(s));
if(ctxSnippets("keppra 1g BID","cardene").length)throw new Error('A term that is absent still matched');
if(!ctxSnippets("Cardene GTT at 3","CARDENE").length)throw new Error('Matching is case sensitive');

// a bare mention is widened, because it says nothing on its own
s=ctxSnippets("on cardene, titrate to SBP under 140","cardene");
if(s[0].indexOf("titrate")<0)throw new Error('A bare hit was not widened: '+JSON.stringify(s));

// long clauses are cut, not dumped whole
s=ctxSnippets("cardene "+new Array(60).join("word "),"cardene");
if(s[0].length>CTX_MAX)throw new Error('A long clause was not trimmed');
if(s[0].slice(-1)!=="\\u2026")throw new Error('A trimmed clause does not say it was trimmed');
return 'Find-in-context checks PASS';`)();report(ctxResult);

const ctxWiring=(function(){
  const src=source.match(/function roundCtxSources\(r\)\{[\s\S]*?\n\}\n/)[0];
  ["One-liner","Exam","To-do","Baseline","Daytime","Previous"].forEach(l=>{
    if(src.indexOf('"'+l+'"')<0)throw new Error(l+' is not searched');
  });
  if(src.indexOf("copyView(r)")<0)throw new Error('the slot scan reads the card itself, which lazily writes to it');
  if(source.indexOf("roundCtxHtml(r)+'</div>'")<0)throw new Error('the context box is missing from the collapsed row');
  const rr=source.match(/function renderRounds\(\)\{[\s\S]*?const groupPool=/)[0];
  if(rr.indexOf("roundCtxOnly&&roundCtxTerms.length")<0)throw new Error('Only matches does not narrow the list');
  if(rr.indexOf("renderRoundCtxChips(ctxCount)")<0)throw new Error('the term chips are never drawn');
  return 'Find-in-context wiring checks PASS';
})();report(ctxWiring);

// ---------- SO boxes: one line until opened, and draggable ----------
const slotOpenResult=(function(){
  const row=source.match(/function slotRowHtml\(r,k,first,last,tier\)\{[\s\S]*?\n\}\n/)[0];
  if(row.indexOf("const open=slotIsOpen(r.id,k)")<0)throw new Error('a row does not know whether it is open');
  if(row.indexOf('(open?\'<div class="slotfields')<0)throw new Error('the fields are drawn even when the box is closed');
  if(row.indexOf('(open?"":\'<span class="slotsum')<0)throw new Error('a closed box does not show what it says');
  ["slotDragStart","slotDragOver","slotDrop","slotDragEnd"].forEach(f=>{
    if(row.indexOf(f)<0)throw new Error(f+' is not wired to the row');
  });
  if(row.indexOf("slotGrabTap")<0)throw new Error('there is no tap-to-move for touch');
  if(source.indexOf("function slotIsOpen(id,k){return !!slotOpen[slotOpenKey(id,k)]}")<0)throw new Error('boxes do not default to closed');
  const reorder=source.match(/function slotReorder\([\s\S]*?\n\}\n/)[0];
  if(reorder.indexOf('stampF(r,"slotOrder")')<0)throw new Error('a dragged order is not stamped');
  if(reorder.indexOf("flushAutosave()")<0)throw new Error('a dragged order is not saved');
  if(source.indexOf("slotOpenAll")<0||source.indexOf("Open fields")<0||source.indexOf("Close fields")<0)throw new Error('no open-all / close-all control');
  return 'SO box collapse + drag checks PASS';
})();report(slotOpenResult);

// ---------- to-dos go through the capture box, nowhere else ----------
const capTodoResult=(function(){
  ["boardTodoText","captodo","capsub","Add any to-do"].forEach(x=>{
    if(source.indexOf(x)>=0)throw new Error('the separate to-do field is still there: '+x);
  });
  if(source.indexOf('id="boardTodoPatient"')>=0)throw new Error('the white patient dropdown is still there');
  // the capture box offers it, on a short entry and in the full list
  const rc=source.match(/function renderCapture\(\)\{[\s\S]*?\n\}\n/)[0];
  if(rc.indexOf('"Add as to-do"')<0)throw new Error('the full suggestion list no longer offers a to-do');
  if(rc.indexOf("if(text.length>=2)")<0)throw new Error('a short entry gets no to-do offer');
  if(rc.indexOf('<b>Add as to-do</b>')<0)throw new Error('the short-entry row is missing');
  // adding one still works the same way
  const add=source.match(/function addBoardTodo\([\s\S]*?\n\}\n/)[0];
  if(add.indexOf("attachBoardTodo")<0)throw new Error('a to-do no longer attaches to a patient');
  if(add.indexOf("if(!task)return")<0)throw new Error('a blank entry would now add a to-do');
  return 'Capture-box to-do checks PASS';
})();report(capTodoResult);

// the pace banner is gone from both lists; the Day view shows three dots now
const paceResult=(function(){
  const rounds=source.match(/<section class="view" id="view-rounds">[\s\S]*?<div class="roundentry">/)[0];
  if(rounds.indexOf('id="pacebar"')>=0)throw new Error('the pace timer is still on the rounds list');
  if(source.indexOf('id="pacebarday"')>=0)throw new Error('the Day view still carries the counting banner');
  if(source.indexOf('id="daymarks"')<0)throw new Error('the Day view has no milestone strip');
  const rp=source.match(/function renderPace\(\)\{[\s\S]*?\n/)[0];
  if(rp.indexOf("renderDayMarks")<0)throw new Error('the clock tick no longer redraws the Day view');

  // the five milestones, in order, with the wording that was asked for
  const marks=source.match(/const DAY_MARKS=\[[\s\S]*?\n\];/)[0];
  const ids=[...marks.matchAll(/id:"([a-z0-9]+)"/g)].map(m=>m[1]);
  if(ids.join()!=="report,am,rest,chart10,charts,pm,signout")throw new Error('the milestones are wrong or out of order: '+ids.join());
  // the day runs from morning report to evening sign-out
  if(source.indexOf("const DAY_START_MIN=6*60, DAY_END_MIN=18*60")<0)
    throw new Error('the day does not run from the 6 AM report to the 6 PM sign-out');
  [["8 AM","Plans sent out \u00b7 NCCU seen in person"],
   ["9:30 AM","Everyone else seen"],
   ["10 AM","Chart check \u2014 if no consult has come in"],
   ["12\u20131 PM","Chart check \u2014 protected hour"],
   ["4 PM","NCCU and critical care \u00b7 updates in person"]].forEach(([t,l])=>{
    if(marks.indexOf('"'+t+'"')<0)throw new Error('missing the time '+t);
    if(marks.indexOf(l)<0)throw new Error('missing the milestone: '+l);
  });
  // the 10 AM one is optional, so it must never read as a miss
  if(marks.indexOf("opt:true")<0)throw new Error('the optional chart check is not marked optional');
  const st=source.match(/function dayMarkState\([\s\S]*?\n\}/)[0];
  if(st.indexOf('m.opt?"past"')<0)throw new Error('an optional milestone would turn red like a missed one');
  // the protected hour is the noon chart check, and says what interrupts it
  if(marks.indexOf("Critical care or Hasbro ER only")<0)throw new Error('the protected hour does not say what may interrupt it');
  if(source.indexOf("PACE_SIT_AT=12*60")<0)throw new Error('the protected block no longer sits at noon');
  // the Sit-down block is offered, and the thing that offers it still exists
  if(source.indexOf("function protectLineHtml")<0)throw new Error('the protected-hour block lost its row');
  ["protectStart","protectEnd","PACE_SIT_MINS"].forEach(k=>{
    if(source.indexOf(k)<0)throw new Error('the protected block lost '+k);
  });
  // the 8 AM mark knows about the NCCU half of the morning
  const nc=source.match(/function nccuSeenCounts\(\)\{[\s\S]*?\n\}/)[0];
  if(nc.indexOf("r.nccuSO")<0)throw new Error('the 8 AM mark does not count NCCU patients');
  // a tick lands in day.checks, which already resets daily and merges per key
  const tog=source.match(/function togDayMark\([\s\S]*?\n\}/)[0];
  if(tog.indexOf("S.day.checks")<0)throw new Error('a tick is not stored with the rest of the day');
  if(tog.indexOf("S.day.at")<0)throw new Error('a tick carries no time, so it cannot merge between devices');
  if(tog.indexOf("ensureDay")<0)throw new Error('a tick could land on yesterday');
  // v0.0.358 retired the hour-by-hour strip: it said the same day as the bar
  // at the top of every view, in twice the words, and it overlapped itself.
  // The marks themselves still exist - the blocks and the bar both read them.
  const dm=source.match(/function dayMarksHtml\(\)\{[\s\S]*?\n\}/)[0];
  if(dm.indexOf('class="daymarks"')>=0)throw new Error('the crowded hour strip is back');
  if(dm.indexOf("protectLineHtml()")<0)throw new Error('the sit-down line was lost with it');
  if(source.indexOf("function dayMarkTitle")<0)throw new Error('the full wording is gone from the tooltips');
  [["am","Plans out"],["rest","Everyone seen"],["chart10","Chart if able"],
   ["charts","Protected hour"],["pm","NCCU"]].forEach(([id,short])=>{
    if(marks.indexOf(short)<0)throw new Error('no short label for the '+id+' mark');
  });
  // and the same day across the top of every view, as a line that fills
  if(source.indexOf('id="daystrip"')<0)throw new Error('there is no strip across the top of the app');
  const ds=source.match(/function dayStripHtml\(\)\{[\s\S]*?\n\}/)[0];
  ["dsblock","togDayMark","dshere","DAY_PHASES"].forEach(k=>{
    if(ds.indexOf(k)<0)throw new Error('the top strip has no '+k);
  });
  // the day is blocks of time, each sized by how long it lasts
  if(ds.indexOf("DAY_START_MIN")<0||ds.indexOf("DAY_END_MIN")<0)
    throw new Error('the strip is not laid out across the real day');
  if(!/flex:'\+\(p\.e-p\.s\)/.test(ds))throw new Error('a block is not as wide as it is long');
  const ph=source.match(/const DAY_PHASES=\[[\s\S]*?\n\];/)[0];
  if(!/\{id:"charts",\s*s:12\*60,\s*e:13\*60/.test(ph))throw new Error('12\u20131 is not a block of its own');
  // the day as it is actually worked
  [[6*60,8*60,"Report"],[8*60,9*60+30,"See everyone"],[9*60+30,10*60,"Chart if able"],
   [10*60,12*60,"Consults"],[12*60,13*60,"Protected"],[13*60,16*60,"Consults"],
   [16*60,17*60,"NCCU"],[17*60,18*60,"Consults"]].forEach(([st,en,word],i)=>{
    const p=(new Function(ph+"; return DAY_PHASES")())[i];
    if(!p||p.s!==st||p.e!==en)throw new Error('block '+(i+1)+' is not '+st+'\u2013'+en);
    if((p.full||p.l).indexOf(word)<0)throw new Error('block '+(i+1)+' is not about '+word+': '+p.l);
    if(p.l.length>9)throw new Error('block '+(i+1)+' has a label too long to read: '+p.l);
  });
  if((new Function(ph+"; return DAY_PHASES")()).length!==8)throw new Error('the day is not eight blocks');
  // every block has its own colour, and the dot travels the bar
  [1,2,3,4,5,6,7].forEach(c=>{
    if(!new RegExp("\\.dsblock\\.c"+c+"\\{background:#").test(source))throw new Error('block '+c+' has no colour');
  });
  if(!/\.dshere\{[^}]*left/.test(source)&&ds.indexOf('style="left:')<0)
    throw new Error('nothing shows where you are on the bar');
  // calm: an hour that has gone is quiet, never red
  if(ds.indexOf('"missed"')>=0||ds.indexOf("missed")>=0)throw new Error('the top strip still calls an hour missed');
  if(/\.dsmark\.(?:gone|ahead)[^}]*--e3/.test(source))throw new Error('a passed hour is drawn in red');
  if(/\.daymark\.missed[^}]*var\(--e3\)/.test(source))throw new Error('the Day page still turns a passed hour red');
  const rd=source.match(/function renderDayMarks\(\)\{[\s\S]*?\n\}/)[0];
  if(rd.indexOf("daystrip")<0)throw new Error('the top strip is never drawn');
  if(source.match(/function renderAll\(\)[^\n]*/)[0].indexOf("renderDayMarks()")<0)
    throw new Error('the top strip would go stale outside the Day view');
  return 'Day milestone strip checks PASS';
})();report(paceResult);

// ---------- The To-do board ----------
const todoBoardResult=new Function(`
${(source.match(/const TODO_ACUITY=\["now","today","soon"\];/)||[""])[0]}
${(source.match(/function todoAcuity\([\s\S]*?\n\}\n/)||[""])[0]}
${(source.match(/function todoPastDue\([^\n]*\n/)||[""])[0]}
${(source.match(/function todoBucket\([\s\S]*?\n\}\n/)||[""])[0]}
const iso=m=>new Date(Date.now()+m*60000).toISOString();

// a passed timer is overdue when you have not said how important it is
if(todoBucket({},{dueISO:iso(-5)})!=="over")throw new Error('A passed timer is not overdue');
if(todoBucket({worry:true},{dueISO:iso(-5)})!=="over")throw new Error('A passed timer was outranked');
// ...but an importance you chose yourself decides the section, overdue or not:
// the list segregates by importance first, and the clock orders within it
if(todoBucket({},{dueISO:iso(-5),p:"soon"})!=="soon")throw new Error('an importance you set was overridden by the clock');
if(todoBucket({},{dueISO:iso(-5),p:"now"})!=="now")throw new Error('an importance you set was overridden by the clock');
if(todoBucket({worry:true},{p:"soon"})!=="soon")throw new Error('an importance you set was overridden by the card');
if(!todoPastDue({dueISO:iso(-5)}))throw new Error('a passed timer is not flagged overdue for the chip');
if(todoPastDue({dueISO:iso(5)}))throw new Error('a future timer was called overdue');

// what you set on the to-do wins over what the card says
if(todoAcuity({worry:true},{p:"soon"})!=="soon")throw new Error('An explicit urgency was ignored');
if(todoAcuity({},{p:"now"})!=="now")throw new Error('An explicit Now was ignored');
if(todoAcuity({},{p:"nonsense"})!=="soon")throw new Error('A bad value was trusted');

// otherwise the card decides: a worried patient, then the timer, then whenever
if(todoAcuity({worry:true},{})!=="now")throw new Error('A worried patient is not urgent');
if(todoAcuity({},{dueISO:iso(30)})!=="now")throw new Error('A timer inside the hour is not Now');
if(todoAcuity({},{dueISO:iso(90)})==="now")throw new Error('A timer 90 min out was called Now');
if(todoAcuity({},{})!=="soon")throw new Error('A plain to-do did not fall through to When I can');
return 'To-do board acuity checks PASS';`)();report(todoBoardResult);

const todoBoardWiring=(function(){
  if(source.indexOf('data-view="todos"')<0)throw new Error('there is no To-dos tab');
  // v0.0.358 put Board first and made it the default; To-dos sits beside it
  const nav=source.match(/<nav>[\s\S]*?<\/nav>/)[0];
  const order=[...nav.matchAll(/data-view="([a-z]+)"/g)].map(m=>m[1]);
  if(order.indexOf("todos")!==1)throw new Error('To-dos is not the second tab: '+order.join(","));
  const actives=[...nav.matchAll(/data-view="([a-z]+)" class="active"/g)].map(m=>m[1]);
  if(actives.length!==1||actives[0]!=="board")throw new Error('the active tab is '+actives.join(",")+', not just Board');
  if(/<section class="view active" id="view-todos">/.test(source))throw new Error('To-dos is still marked active too');
  if(source.indexOf('if(b.dataset.view==="todos")renderTodos()')<0)throw new Error('the tab never draws itself');
  // the to-do is the headline, the patient the footnote
  const row=source.match(/function todoRowHtml\(row\)\{[\s\S]*?\n\}\n/)[0];
  const txtAt=row.indexOf('class="todotext"'),whoAt=row.indexOf('class="todowho"');
  if(txtAt<0||whoAt<0||txtAt>whoAt)throw new Error('the patient is not below the to-do');
  const css=source.match(/\.todotext\{[^}]*\}/)[0],whoCss=source.match(/\.todowhobtn\{[^}]*\}/)[0];
  if(css.indexOf("font-size:15.5px")<0)throw new Error('the to-do text is not the prominent one');
  if(whoCss.indexOf("font-size:11px")<0||whoCss.indexOf("var(--mut)")<0)throw new Error('the patient line is not played down');
  // one timer, shared by all three views
  const set=source.match(/function setNccuTodoDL\([\s\S]*?\n\}\n/)[0];
  ["renderNccu()","renderRounds()","renderTodos()"].forEach(f=>{
    if(set.indexOf(f)<0)throw new Error('setting a timer does not refresh '+f);
  });
  const sdl=source.match(/function todoSetDL\([\s\S]*?\n\}/)[0];
  if(sdl.indexOf("setNccuTodoDL")<0)throw new Error('the tab sets timers its own way instead of the shared one');
  // a preset also offers the Calendar alarm, when that default is on
  if(sdl.indexOf("todoAlarmOn()")<0)throw new Error('a preset timer skips the Calendar alarm default');
  const rows=source.match(/function todoRows\(\)\{[\s\S]*?\n\}\n/)[0];
  if(rows.indexOf("nccuTodoArr(r)")<0)throw new Error('the tab does not read the real to-dos');
  if(rows.indexOf("effectivelyDone(r,t)")<0)throw new Error('finished to-dos would still be listed');
  // and it is only a view: nothing is written while it draws
  if(rows.indexOf("=")>=0&&/\bslotActiveKeys\b/.test(rows))throw new Error('the tab lazily fills cards while reading');
  return 'To-do board wiring checks PASS';
})();report(todoBoardWiring);

// the urgency and the tab's own setting both travel between devices
const todoSaveResult=(function(){
  [['d.todoAll=!!d.todoAll;','migrate does not default the setting'],
   ['todoAll:!!S.todoAll,todoAllAt:S.todoAllAt||0,','the setting is not in syncDoc'],
   ['const lta=local.todoAllAt||0,rta=remote.todoAllAt||0;','merge does not compare the stamps'],
   ['todoAll:todoAll,todoAllAt:todoAllAt,','merge does not return the setting'],
   ['S.todoAll=merged.todoAll;','a sync result does not apply the setting'],
   ['S.todoAll=m.todoAll;','a restored backup does not apply the setting']
  ].forEach(x=>{if(source.indexOf(x[0])<0)throw new Error(x[1])});
  const mw=source.match(/function mergeWorkArray\([\s\S]*?\n\}\n/)[0];
  if(mw.indexOf("if((y.pAt||0)>(x.pAt||0))")<0)throw new Error('a newer urgency from the other device is dropped');
  const cyc=source.match(/function todoCycleAcuity\([\s\S]*?\n\}\n/)[0];
  if(cyc.indexOf("t.pAt=sxNow()")<0)throw new Error('setting an urgency is not stamped');
  if(cyc.indexOf("flushAutosave()")<0)throw new Error('setting an urgency is not saved');
  if(cyc.indexOf('"Undo"')<0)throw new Error('setting an urgency cannot be undone');
  return 'To-do board save/sync checks PASS';
})();report(todoSaveResult);

// ---------- To-do timers match the board list, in look and in behaviour ----------
const todoTimerResult=(function(){
  const btn=source.match(/function todoTimerBtn\(row\)\{[\s\S]*?\n\}/)[0];
  // the chip is coloured by the section it sits in, not by fmtDL's own idea of
  // "soon" (15 min) — otherwise a to-do in the amber Now section wore a grey chip
  // the chip tracks the clock (red the moment it runs out), the section tracks
  // the importance you chose — so the chip reads from both
  if(btn.indexOf('row.over?"over":row.bucket')<0)throw new Error('the timer chip is not coloured from the bucket and the clock');
  if(/dl\.cls/.test(btn))throw new Error('the chip still uses fmtDL classes, which disagree with the sections');
  // the same presets the board list offers
  const row=source.match(/function todoTimerRow\(row\)\{[\s\S]*?\n\}/)[0];
  const board=source.match(/function stepTimerRow\(c,i\)\{[\s\S]*?\n\}/)[0];
  const presets=s=>(s.match(/\["(\+?[^"]+)",(\d+)\]/g)||[]).join("|");
  if(presets(row)!==presets(board))throw new Error('the to-do presets differ from the board list: '+presets(row)+' vs '+presets(board));
  if(row.indexOf("clear")<0)throw new Error('no way to clear a to-do timer');
  // every colour the scheme uses is actually defined
  ["over","now","today","soon"].forEach(b=>{
    if(source.indexOf(".todoitem .tbtn.set.b-"+b)<0)throw new Error("no chip colour for "+b);
    if(source.indexOf(".todoitem.b-"+b)<0)throw new Error("no row colour for "+b);
    if(b!=="over"&&source.indexOf(".todosec.s-"+b)<0)throw new Error("no section colour for "+b);
  });
  if(source.indexOf(".todoacu.a-over")<0)throw new Error('the acuity tag has no overdue colour');
  if(!/animation:pulse/.test(source.match(/\.todoitem \.tbtn\.set\.b-over\{[^}]*\}/)[0]))throw new Error('an overdue to-do timer does not pulse like the board list');
  // an overdue to-do says so on the tag, as its section does
  const acu=source.match(/function todoAcuityBtn\(row\)\{[\s\S]*?\n\}/)[0];
  if(acu.indexOf("row.over")<0)throw new Error('the acuity tag ignores an expired timer');
  // choosing an importance is one tap to open, one to pick — not a cycle
  if(source.indexOf("function todoAcuRow(row)")<0)throw new Error('there is no importance picker');
  if(source.indexOf("function todoSetAcuity(")<0)throw new Error('an importance cannot be set directly');
  if(acu.indexOf("togTodoAcu")<0)throw new Error('the tag does not open the picker');
  // the list segregates by importance first, then by the clock inside it
  const rows=source.match(/function todoRows\(\)\{[\s\S]*?\n\}/)[0];
  if(rows.indexOf("rank(a)!==rank(b)")<0)throw new Error('rows are not ordered by importance first');
  if(rows.indexOf("a.due-b.due")<0)throw new Error('rows are not ordered by due time within an importance');
  // the minute tick reaches this tab, so a timer runs out on its own
  const all=source.match(/function renderAll\(\)\{[^\n]*\n/)[0];
  if(all.indexOf("renderTodos()")<0)throw new Error('the clock tick never re-renders the To-dos tab');
  // and it is still one timer object shared with Rounds and the SO board
  if(source.match(/function todoSetDL\([\s\S]*?\n\}/)[0].indexOf("setNccuTodoDL")<0)throw new Error('the tab sets timers its own way instead of the shared one');
  return 'To-do timer / colour scheme checks PASS';
})();report(todoTimerResult);

// ---------- Logistics how-tos: one source, found by what you actually type ----------
const howToResult=new Function(`
const assert=(v,m)=>{if(!v)throw new Error(m)};
${['refTerms'].map(fn).join('\n')}
${source.match(/const REF_FILLER=\[[^\]]*\];/)[0]}
${source.match(/const HOWTO_PLACE=[^\n]+/)[0]}
${source.match(/const HOWTOS=\[[\s\S]*?\n\];/)[0]}
${['howToHits'].map(fn).join('\n')}

// every spelling of Women & Infants people actually use
["WICU","wicu","W&I","w & i","NICU","women and infants","Women & Infants"].forEach(p=>{
  assert(HOWTO_PLACE.test(" "+p.toLowerCase()+" "),p+" is not recognised as W&I");
});
// a normal consult line must not drag a how-to in
["NCCU1 SMI 55yo SDH on eliquis","call mom re goals","place EVD 4E"].forEach(t=>{
  assert(howToHits(t).length===0,"a how-to fired on: "+t);
});
// the examples asked for, each landing somewhere sensible
const titles=t=>howToHits(t).map(x=>x.h?x.h.title:"GROUP");
assert(titles("how to epic WICU").join().indexOf("Epic chart")>=0,'"how to epic WICU" did not find the chart how-to');
assert(titles("epic NICU").join().indexOf("Epic chart")>=0,'"epic NICU" did not find the chart how-to');
assert(titles("WICU").join()==="GROUP",'"WICU" alone should offer the whole group, got: '+titles("WICU").join());
assert(titles("push images from WICU").join().indexOf("Push imaging")>=0,'"push images from WICU" missed the imaging how-to');
assert(titles("merge charts WICU").join().indexOf("Merge")>=0,'merging was not found');

// the search drops filler words, which is why the long phrasings work
assert(refTerms("how to epic WICU").join()==="epic,wicu",'filler words were not dropped: '+refTerms("how to epic WICU").join());
assert(refTerms("push images from WICU").join()==="push,images,wicu",'got: '+refTerms("push images from WICU").join());
assert(refTerms("how to").length>0,'a search of only filler words returned nothing to match on');

// the facts themselves, so a careless edit cannot quietly drop a number
const blob=JSON.stringify(HOWTOS);
["43000","444-7100","45119","41248","401-444-4133","45606","46686","43300","45139","44375","LifeImage","alias"].forEach(n=>{
  assert(blob.indexOf(n)>=0,"the how-tos lost: "+n);
});
return 'Logistics how-to checks PASS';`)();report(howToResult);

const howToWiring=(function(){
  if(source.indexOf('<div id="howtos"></div>')<0)throw new Error('the Reference tab has nowhere to put them');
  if(source.match(/function renderAll\(\)\{[^\n]*\n/)[0].indexOf("renderHowTos()")<0)throw new Error('the cards are never built');
  if(source.indexOf("howToHits(text).forEach")<0)throw new Error('the capture box never offers a how-to');
  // "WICU" is four characters; the short-text early return must not swallow it
  if(!/text\.length<4[^\n]*howToHits\(text\)\.length/.test(source))throw new Error('a short query like WICU never reaches the suggestions');
  // only one copy of these facts
  if(source.indexOf("Peds Babies + chart admin")>=0)throw new Error('the old prose card is still there, so the numbers can drift apart');
  if((source.match(/Data Integrity 44375|data integrity 44375/gi)||[]).length>2)throw new Error('the merge number is written in more than one place');
  return 'How-to wiring checks PASS';
})();report(howToWiring);

// ---------- To-dos: added here, timed to the clock, handed to iOS ----------
const todoAddResult=(function(){
  // a to-do can be typed straight onto this board
  if(source.indexOf('id="todoNew"')<0)throw new Error('there is no box to type a to-do into');
  if(source.indexOf('id="todoNewPt"')<0)throw new Error('there is no patient picker');
  const add=source.match(/function todoAddNew\(\)\{[\s\S]*?\n\}/)[0];
  if(add.indexOf("addBoardTodo")<0)throw new Error('it does not go through the normal board to-do path');
  // ...with or without a patient: a loose to-do is a source for this board
  const src=source.match(/function todoSourcePatients\(\)\{[\s\S]*?\n\}/)[0];
  if(src.indexOf('type==="TODO"')<0)throw new Error('a patient-less to-do would never show up here');
  if((src.match(/loose/g)||[]).length<3)throw new Error('loose to-dos are not included on both sides of the SO-board switch');
  // a timer can be set to a clock time, and a time gone by means tomorrow
  const at=source.match(/function todoSetAt\([\s\S]*?\n\}/)[0];
  if(at.indexOf("setDue")<0)throw new Error('a clock time does not stamp the timer, so it would not sync');
  // a date can be picked as well as a time
  const parse=source.match(/function todoParseAt\([\s\S]*?\n\}/)[0];
  if(parse.indexOf("d.setDate(d.getDate()+1)")<0)throw new Error('a bare time already past today does not roll to tomorrow');
  if(!/\(\\d\{4\}\)-/.test(parse))throw new Error('a full date cannot be entered');
  if(source.indexOf('type="datetime-local"')<0)throw new Error('the timer row has no date field');
  // and the Calendar alarm is the default when a time is set
  if(at.indexOf("todoAlarmOn()")<0)throw new Error('setting a time does not offer the Calendar alarm');
  if(source.indexOf("function todoAlarmOn(){return S.todoAlarm!==false}")<0)throw new Error('the Calendar alarm is not on by default');
  // the iPhone alarm is a real calendar alarm
  const ics=source.match(/function todoAlarm\([\s\S]*?\n\}/)[0];
  ["BEGIN:VALARM","ACTION:DISPLAY","TRIGGER:PT0M","DTSTART:","text/calendar"].forEach(k=>{
    if(ics.indexOf(k)<0)throw new Error("the alarm file is missing "+k);
  });
  if(ics.indexOf("t.dueISO")<0)throw new Error('the alarm is not tied to the to-do deadline');
  return 'To-do add / clock time / alarm checks PASS';
})();report(todoAddResult);

// ---------- Contradictions collapse to the latest thing said ----------
const seedExclusiveResult=new Function(`
const assert=(v,m)=>{if(!v)throw new Error(m)};
${['seedValue','lastMatch','drugId','drugKey'].map(fn).join('\n')}
${source.match(/const DRUG_TAIL=[\s\S]*?;\n/)[0]}
${source.match(/const DRUG_ALIAS=\{[\s\S]*?\};\n/)[0]}
${source.match(/const SLOT_SEED=\[[\s\S]*?\n\];/)[0]}
const seed=k=>SLOT_SEED.filter(x=>x.k===k&&x.all)[0];
const V=(k,t)=>seedValue(seed(k),t);

// a Tmax and an "afebrile" are the same fact: the later one is the true one
assert(V("vitals","Tmax 101.1, NGTD. Morning baseline afebrile, trached")==="afebrile",
  'a Tmax still sat beside afebrile');
assert(V("vitals","afebrile overnight, then Tmax 101.1 this afternoon").indexOf("Tmax 101.1")>=0,
  'a fever stated after afebrile did not win');
assert(V("vitals","afebrile overnight, then Tmax 101.1").indexOf("afebrile")<0,
  'afebrile survived a later fever');
// ...and the same fact said twice collapses to the later value
assert(V("vitals","hr 110 earlier, now hr 78")==="hr 78",'an old heart rate was kept');
assert(V("labs","wbc 14.2 inr 1.1, repeat wbc 8.1").indexOf("wbc 14.2")<0,'an old WBC was kept');
assert(V("labs","wbc 14.2 inr 1.1, repeat wbc 8.1").indexOf("inr 1.1")>=0,'a different analyte was dropped');
// airway and oxygen are each single-valued
assert(V("vent","intubated, later extubated").indexOf("intubated,")<0&&V("vent","intubated, later extubated").indexOf("extubated")>=0,
  'intubated and extubated both stood');
assert(V("vent","on 4L nc, then room air").indexOf("room air")>=0&&V("vent","on 4L nc, then room air").indexOf("4L")<0,
  'two different oxygen deliveries both stood');

// but a list is still a list: two drips are both running
const drips=V("drips","propofol gtt at 30 mcg/kg/min, fentanyl gtt 50");
assert(drips.indexOf("propofol")>=0&&drips.indexOf("fentanyl")>=0,'a second drip was swallowed');
// ...while a new rate for the same drug replaces the old rate
const rate=V("drips","propofol at 30 mcg/kg/min, later propofol at 80 mcg/kg/min");
assert(rate.indexOf("80")>=0&&rate.indexOf("30")<0,'an old drip rate was kept: '+rate);
const lines=V("lines","R a-line, cvl rij, foley, evd");
["a-line","cvl","foley","evd"].forEach(x=>assert(lines.toLowerCase().indexOf(x)>=0,'a line was dropped: '+x));
// the same words read twice by two patterns are one fact
assert(V("ppx","dvt ppx scds, ppi").split(" · ").length===2,'an overlapping sub-match became a second fact');

// only one reader writes the Vent / O2 box, or their answers stack up
assert(SLOT_SEED.filter(x=>x.k==="vent").length===1,'the Vent / O2 box has more than one reader again');
return 'Contradicting-fact seed checks PASS';`)();report(seedExclusiveResult);

// ---------- The SO card reads back; the rows are for editing ----------
const slotShutResult=(function(){
  const fn2=source.match(/function slotBoardHtml\(r\)\{[\s\S]*?\n  let html=/)[0];
  if(fn2.indexOf("slotBoardIsOpen")<0)throw new Error('the parameter rows are not collapsible');
  if(fn2.indexOf("Edit parameters")<0)throw new Error('there is no way to open them for editing');
  if(source.indexOf("let slotBoardOpen={}")<0)throw new Error('nothing tracks which card is being edited');
  const tog=source.match(/function toggleSlotBoard\([\s\S]*?\n\}/)[0];
  if(tog.indexOf("slotOpen={}")<0)throw new Error('closing the block leaves its fields open');
  // every open to-do shows on a compact SO row, not just the next one
  const todo=source.match(/function nccuCompactTodoHtml\(r\)\{[\s\S]*?\n\}/)[0];
  if(todo.indexOf("nccuNextTodo")>=0)throw new Error('the SO row still shows only the next to-do');
  if(todo.indexOf("open.map")<0)throw new Error('the SO row does not list every open to-do');
  if(todo.indexOf("effectivelyDone")<0)throw new Error('finished to-dos would be listed too');
  return 'SO card collapse / every-to-do checks PASS';
})();report(slotShutResult);

// ===== Calendar, wound filter, notes and quick exam checks =====
(function(){
  // deleting a rounds patient takes their calendar items with them
  const del=source.match(/function delRound\([\s\S]*?\n\}/)[0];
  if(del.indexOf("c.roundId===id")<0)throw new Error('deleting a patient leaves their calendar items behind');
  if(del.indexOf("renderCal()")<0)throw new Error('the calendar is not refreshed after a delete');
  const res=source.match(/function restoreRound\([\s\S]*?\n\}/)[0];
  if(res.indexOf("calGone")<0)throw new Error('undoing a delete does not bring the calendar items back');
  const cal=source.match(/function renderCal\(\)\{[\s\S]*?\n\}\n/)[0];
  if(cal.indexOf("(S.rounds||[]).some(r=>r.id===c.roundId)")<0)
    throw new Error('the calendar would still list a patient who has gone from Rounds');
  // a timed to-do belongs on the calendar
  if(cal.indexOf("calTodoSources()")<0)throw new Error('timed to-dos do not reach the calendar');
  if(cal.indexOf("calOpenTodo")<0)throw new Error('a calendar to-do does not open the To-dos tab');
  const src=source.match(/function calTodoSources\(\)\{[\s\S]*?\n\}/)[0];
  if(src.indexOf("S.rounds")<0||src.indexOf('type==="CHART"')<0)
    throw new Error('the calendar only scans some patients for timers');
  report("PASS calendar follows the patient list and carries timed to-dos");

  // the wound list can be taken out of the Rounds view
  const rr=source.match(/function renderRounds\(\)\{[\s\S]*?\n\}\n/)[0];
  if(rr.indexOf("S.roundNoWound")<0)throw new Error('the wound mix ignores the no-wound switch');
  if(!/S\.roundNoWound\?"":renderRoundWoundList/.test(source))
    throw new Error('the wound section still renders with the switch on');
  if(source.indexOf('id="noWoundBtn"')<0)throw new Error('there is no button for the wound filter');
  if(source.match(/function syncDoc\(\)[^\n]*/)[0].indexOf("roundNoWound")<0)
    throw new Error('the wound filter would not travel between devices');
  report("PASS the Rounds view can show patients and chart checks only");

  // the notes box is the afternoon / daytime information
  const ns=source.match(/function nccuNoteSave\([\s\S]*?\n\}/)[0];
  if(ns.indexOf('daytimeNotes')<0)throw new Error('the notes box does not feed the daytime information');
  if(ns.indexOf('stampF(rec,"daytimeNotes")')<0)throw new Error('daytime notes typed here would not sync');
  const nh=source.match(/function nccuNoteHtml\([\s\S]*?\n\}/)[0];
  if(nh.indexOf("roundDaytimeText(r)")<0)throw new Error('the box does not read back the daytime notes');
  report("PASS notes on a card file into the afternoon / daytime information");

  // quick exam: one row per field, each starting where it was
  const q=source.match(/function examQuickHtml\([\s\S]*?\n\}/)[0];
  if(q.indexOf("All unchanged")<0)throw new Error('there is no one-tap way to carry the exam forward');
  const sd=source.match(/function examQuickSeed\([\s\S]*?\n\}/)[0];
  if(sd.indexOf("roundPrevExamText")<0)throw new Error('the quick exam does not start from the previous exam');
  if(sd.indexOf("examGivenFields")<0)throw new Error('it shows fields the last exam never had');
  const qs=source.match(/function examQuickSave\([\s\S]*?\n\}/)[0];
  ["examHistRecord","stampF(r,\"exam\")"].forEach(f=>{
    if(qs.indexOf(f)<0)throw new Error('a quick exam does not '+(f[0]==='e'?'join the trend':'sync'));
  });
  if(source.indexOf("toggleExamQuick")<0)throw new Error('the exam does not open the quick picker');
  report("PASS quick exam carries the last exam forward, one row per field");
})();

// ===== Relevant-but-blank row checks =====
(function(){
  const sl=source.match(/function slotLines\(r\)\{[\s\S]*?\n\}/)[0];
  if(sl.indexOf("empty:true")<0)throw new Error('a blank but relevant box is still dropped from the card');
  if(sl.indexOf("slotEmptyHint")<0)throw new Error('a blank row offers no prompt for what goes in it');
  // only boxes the detectors picked for THIS patient, never the whole catalogue
  if(sl.indexOf("slotActiveKeys")<0&&source.match(/function slotLines[\s\S]*?slotActiveKeys/)===null)
    throw new Error('blank rows are not limited to the boxes relevant to this patient');
  // and they must never reach the copied or spoken sign-out
  const tx=source.match(/function sxText\([^\n]*/)[0];
  if(tx.indexOf("!l.empty")<0)throw new Error('blank rows would be copied into the sign-out text');
  // tapping one goes to that box with the panel open
  const ob=source.match(/function openSlotBox\([\s\S]*?\n\}/)[0];
  ["slotBoardOpen[id]=true","slotOpen[slotOpenKey(id,k)]=true"].forEach(f=>{
    if(ob.indexOf(f)<0)throw new Error('tapping a blank row does not open its box: '+f);
  });
  if(source.indexOf("openSlotBox(\\'")<0&&source.indexOf('openSlotBox(\\"')<0&&!/openSlotBox\(/.test(source.match(/function sxPreviewHtml[\s\S]*?\n\}/)[0]))
    throw new Error('the blank row on the card is not wired to open its box');
  // quiet styling, so filled content still leads
  if(source.indexOf(".pl.state.blank")<0)throw new Error('a blank row has no styling of its own');
  report("PASS relevant-but-blank boxes show on the card and stay out of the copy");
})();

// ===== Simplified milestones + exam formatting checks =====
(function(){
  // four milestones on a consult card, built from keys that already existed
  const simple=source.match(/const CONSULT_WF_SIMPLE=\[[\s\S]*?\];/)[0];
  const labels=[...simple.matchAll(/,"([^"]+)"\]/g)].map(m=>m[1]);
  if(labels.join()!=="Handoff,Seen,Staffed,Note")throw new Error('the milestones are not the four asked for: '+labels.join());
  const keys=[...simple.matchAll(/\["([a-zA-Z]+)",/g)].map(m=>m[1]);
  keys.forEach(k=>{
    if(source.match(/const WF_ITEMS=\[[^\n]*/)[0].indexOf('"'+k+'"')<0)
      throw new Error('milestone '+k+' is a new key, so old ticks would be lost');
  });
  // the full eight-step chain is still recorded underneath
  const full=source.match(/const WF_ITEMS=\[[^\n]*/)[0];
  ["list","pendnote","staffedC","commplan"].forEach(k=>{
    if(full.indexOf('"'+k+'"')<0)throw new Error('the full chain lost '+k+', which the intern build needs');
  });
  // Staffed must not wait on a step that is no longer on screen
  const pre=source.match(/function consultWfPrereqMissing\([\s\S]*?\n\}/)[0];
  if(/staffedA:\[\[\"staffedC\"/.test(pre))throw new Error('Staffed still blocks on the hidden Staffed-Chief step');
  // taking a step back takes the note with it
  const clr=source.match(/function clearConsultWfAfter\([\s\S]*?\n\}/)[0];
  if(clr.indexOf('"signednote"')<0)throw new Error('un-ticking an earlier step leaves a signed note stranded');
  report("PASS rounds list shows four milestones, full chain still recorded");

  // the exam is written one finding per line, and the box grows to show it all
  const qt=source.match(/function examQuickCompose\([\s\S]*?\n\}/)[0];
  if(qt.indexOf('join("\\n")')<0)throw new Error('the exam is squashed onto one line again');
  if(source.indexOf("textarea.examta{overflow-y:hidden")<0)throw new Error('the exam box would still scroll inside itself');
  if(source.match(/function renderAll\(\)[^\n]*/)[0].indexOf("examGrowAll()")<0)
    throw new Error('the exam box is not re-fitted after a render');
  // copying and selecting are both one tap
  if(source.indexOf("function selectRoundExam")<0)throw new Error('there is no one-tap select for pasting the exam');
  // an unchanged exam must not stamp, sync or churn the record
  const qs=source.match(/function examQuickSave\([\s\S]*?\n\}/)[0];
  if(qs.indexOf('String(r.exam||"").trim()===String(txt).trim()')<0)
    throw new Error('saving an identical exam would still mark the record dirty');
  report("PASS exam reads one finding per line, fits its box, and does not over-save");
})();

// ===== Pasted Epic header checks =====
(function(){
  const hdr=source.match(/function tcEpicHeader\([\s\S]*?\n\}/)[0];
  if(hdr.indexOf("hdr.raw=raws.join")<0)throw new Error('the pasted header is not kept verbatim');
  if(hdr.indexOf("hdr.room=")<0)throw new Error('the room is not pulled out of the header');
  if(hdr.indexOf("hdr.pt3=")<0)throw new Error('the patient initials are not pulled out of the header');
  // the banner must match with no sex stated: "... is a 71 y.o."
  const ban=source.match(/const TC_EPIC_BANNER=[^\n]*/)[0];
  if(!/\(\?:\\s\*,\?\\s\*\(male\|female\|man\|woman\|m\|f\)\\b\)\?/.test(ban))
    throw new Error('an age with no sex beside it would not match the banner');
  // the account number must never be read as an age
  if(source.indexOf("const TC_EPIC_ACCT")<0)throw new Error('the account-number line is not recognised');
  const ex=source.match(/function tcExtract\([\s\S]*?\n  if\(hdr\.room\)/)[0];
  if(ex.indexOf("hdr.raw?hdr.body:text")<0)throw new Error('a header pasted on its own would echo into the problem');
  // the header goes back on top of the HPI untouched
  if(source.indexOf('out.hpi=out.epic.raw+"\\n"+out.hpi')<0)throw new Error('the header is not put back above the one-liner');
  // room + patient land in a field that is actually stored
  if(source.match(/const TC_SECTIONS=\[[\s\S]*?\];/)[0].indexOf('k:"loc"')<0)
    throw new Error('there is no Room / patient field');
  ["const TC_PARTS=","const FTC="].forEach(n=>{
    if(source.match(new RegExp(n+"[^\\n]*"))[0].indexOf('"loc"')<0)
      throw new Error(n+' does not persist the Room / patient field');
  });
  // a title with an empty body must not throw
  if(/let title=sugns\[0\]\|\|sents\[0\]\.slice/.test(source))
    throw new Error('a header with no story still crashes the title');
  report("PASS a pasted Epic header keeps its lines and yields room + patient");
})();

// ===== Standing chart checks =====
(function(){
  const assert=(x,m)=>{if(!x)throw new Error(m)};
  // a chart check is never a to-do: it must be kept out of every open list
  assert(/if\(!t\|\|isChartCheck\(t\)\|\|effectivelyDone\(r,t\)\)return;/.test(source),
    'chart checks would still sit in the to-do buckets');
  ["rStepsHtml","nccuTodoHtml","chartCheckTasksHtml","stepsHtml"].forEach(n=>{
    const f=source.match(new RegExp("function "+n+"\\([\\s\\S]*?\\n\\}"))[0];
    if(f.indexOf("ccOpenIdx")<0)throw new Error(n+' still mixes chart checks into the to-do rows');
    if(f.indexOf("ccLineHtml")<0)throw new Error(n+' has no chart-check line');
  });
  // the tick is for today only, and ticking never marks the item done
  const tog=source.match(/function ccToggleToday\([\s\S]*?\n\}/)[0];
  if(tog.indexOf("x.done")>=0)throw new Error('ticking a chart check would mark it done and hide it');
  if(tog.indexOf("todayStr()")<0)throw new Error("the tick does not reset with the day");
  // only the x removes it
  const chip=source.match(/function ccChipHtml\([\s\S]*?\n\}/)[0];
  if(chip.indexOf("nccuTodoRemove")<0)throw new Error('there is no way to take a chart check off the list');
  // flagging one clears whatever it carried as a to-do
  const flag=source.match(/function ccSetFlag\([\s\S]*?\n\}/)[0];
  if(flag.indexOf("x.done=false")<0||flag.indexOf("rememberDone(o,x.t,false)")<0)
    throw new Error('a finished to-do made into a chart check would stay crossed off');
  // both devices have to agree about the flag and about today's tick
  const mw=source.match(/function mergeWorkArray\([\s\S]*?\n\}/)[0];
  ["x.ccFlagAt","x.ccAt","if(x.cc)return x;"].forEach(k=>{
    if(mw.indexOf(k)<0)throw new Error('sync does not carry '+k);
  });
  // behaviour, run for real
  const fn2=n=>{const a=source.indexOf('function '+n+'('),line=source.slice(a,source.indexOf('\n',a));
    return line.endsWith('}')?line:source.slice(a,source.indexOf('\n}',a)+2)};
  const out=new Function(`
    const todayStr=()=>new Date().toDateString();
    const workKey=t=>String(t||'').trim().toLowerCase();
    const rememberDone=()=>{};
    let S={rounds:[{id:'r',steps:[]}],consults:[{id:'c',roundId:'r',tasks:[]}]};
    const item={t:'check Na',done:true},copy={t:'check Na',done:true};
    S.rounds[0].steps.push(item);S.consults[0].tasks.push(copy);
    const findAny=id=>S.rounds[0];
    const nccuTodoArr=r=>r.steps;
    const renderNccu=()=>{},renderRounds=()=>{},render=()=>{},renderTodos=()=>{},flushAutosave=()=>{},showToast=()=>{};
    const releasePicker=()=>{};
    let opened=[];const ccEnableSlot=(r,t)=>{opened.push(t);return ""},ccSlotLabel=k=>k;
    ${["isChartCheck","ccCheckedToday","ccOpenIdx","ccIdxOf","ccRelated","ccEachCopy","ccRedraw","ccSetFlag","ccToggleToday"].map(fn2).join("\n")}
    ccSetFlag('r',0,true);
    const res={flagged:isChartCheck(item),copyFlagged:isChartCheck(copy),done:item.done,
               openRows:ccOpenIdx(S.rounds[0].steps).length,ccRows:ccIdxOf(S.rounds[0].steps).length};
    ccToggleToday('r',0);
    res.ticked=ccCheckedToday(item);res.copyTicked=ccCheckedToday(copy);
    res.stillThere=S.rounds[0].steps.length;
    ccToggleToday('r',0);
    res.untick=ccCheckedToday(item);
    item.ccDay='Mon Jan 01 2024';
    res.staleTick=ccCheckedToday(item);
    res.openedBox=opened.length>0;
    return res;
  `)();
  assert(out.flagged&&out.copyFlagged,'the board copy did not become a chart check too');
  assert(out.done===false,'the old done tick survived the change');
  assert(out.openRows===0&&out.ccRows===1,'the chart check still counts as an open to-do');
  assert(out.ticked&&out.copyTicked,"today's tick did not reach both copies");
  assert(out.stillThere===1,'ticking it took it off the list');
  assert(out.untick===false,'the tick could not be cleared');
  assert(out.staleTick===false,"yesterday's tick still reads as checked");
  assert(out.openedBox,'flagging a chart check did not ask for its sign-out box');
  report("PASS chart checks stay on the card, tick for the day, and leave only when removed");
})();

// ===== Quick exam: a picker per field, seeded from the last exam =====
(function(){
  const assert=(x,m)=>{if(!x)throw new Error(m)};
  // every field offers its own list, and any field can be typed instead
  const fh=source.match(/function examQuickFieldHtml\([\s\S]*?\n\}/)[0];
  if(fh.indexOf("examQuickOptsFor")<0)throw new Error('a field has no list of its own to pick from');
  if(fh.indexOf('class="eqin"')<0)throw new Error('a field cannot be filled in by hand');
  if(fh.indexOf("examQuickType")<0)throw new Error('there is no way to swap a list for a blank');
  // the value last used must survive even when it is not one of the options
  if(fh.indexOf("list.push(val)")<0)throw new Error('a hand-written value from last time would be dropped');
  // typing must not redraw the card out from under the cursor
  const set=source.match(/function examQuickSet\([\s\S]*?\n\}/)[0];
  if(set.indexOf("renderExamCards")>=0)throw new Error('typing in a field would re-render and lose focus');
  if(set.indexOf("examQuickPreview")<0&&set.indexOf("eqprev_")<0)throw new Error('the preview does not follow what you pick');
  if(set.indexOf("examQuickDirty")<0)throw new Error('a changed field is not marked as changed, so the save cannot tell what moved');
  // The rows are a copy of the last exam. Once that exam moves, the copy is
  // stale and saving it would put the old exam back — v0.0.329 did exactly that.
  const ens=source.match(/function examQuickEnsure\([\s\S]*?\n\}/)[0];
  if(ens.indexOf("examQuickFrom")<0)throw new Error('the quick panel is not tied to the exam it was seeded from');
  if(/if\(!r\|\|examQuickFields\[r\.id\]\)return/.test(ens))throw new Error('the quick panel caches its rows forever and will clobber a newer exam');
  // Saving must rewrite only the lines that moved, never recompose the exam
  const sv=source.match(/function examQuickSave\([\s\S]*?\n\}/)[0];
  if(sv.indexOf("examQuickComposeOver")<0)throw new Error('saving recomposes the whole exam and drops what it cannot parse');
  // and clearing an exam has to claim a time of its own, or the other device wins
  const cl=source.match(/function clearRoundExam\(id\)[\s\S]*?\n\}/)[0];
  if(cl.indexOf('stampF(r,"exam")')<0)throw new Error('a cleared exam is not stamped and comes back on the next sync');
  const rs=source.match(/function roundExamSave\([\s\S]*?\n\}/)[0];
  if(!/r\.exam="";r\.examAt=sxNow\(\);stampF\(r,"exam"\)/.test(rs))throw new Error('saving an emptied exam box is not stamped');
  // a deleted exam must not come back from the other device
  const mh=source.match(/function mergeExamHist\([\s\S]*?\n\}/)[0];
  if(mh.indexOf("dead.indexOf")<0)throw new Error('the trend merges as a union, so a deleted exam returns');
  // free text is exam too: it is editable in the panel, not just carried along
  if(source.indexOf("function examQuickFreeLines(")<0)throw new Error('the free-text part of the exam cannot be found');
  const fhtml=source.match(/function examQuickFreeHtml\([\s\S]*?\n\}/)[0];
  if(fhtml.indexOf("examQuickSetFree")<0)throw new Error('the free-text box does not save what you type');
  if(fhtml.indexOf("textarea")<0)throw new Error('free text is not editable as free text');
  const sf=source.match(/function examQuickSetFree\([\s\S]*?\n\}/)[0];
  if(sf.indexOf("renderExamCards")>=0)throw new Error('typing free text would re-render and lose the cursor');
  const co=source.match(/function examQuickComposeOver\([\s\S]*?\n\}/)[0];
  if(co.indexOf("freeMoved")<0)throw new Error('an edited free-text block is not written back into the exam');
  // the SO board is the rounds list, read the way the Rounds view reads it
  const oal=source.match(/function soOnActiveList\([\s\S]*?\n\}/)[0];
  if(!/r\.listMode==="rounds"/.test(oal))throw new Error('a patient off the rounds list still sits on the SO board');
  if(oal.indexOf("roundArchived(r)")<0)throw new Error('an archived patient still sits on the SO board');
  if(!/r\.closed/.test(oal))throw new Error('a closed patient still sits on the SO board');
  if(oal.indexOf("r.roundId")<0)throw new Error('a chart card whose patient has left the list still sits on the SO board');
  const board=new Function(`
    const roundArchived=r=>!!(r&&r.archiveUntil&&Date.now()<r.archiveUntil);
    const S={rounds:[],consults:[]};
    ${oal}
    const mk=(id,x)=>{const r=Object.assign({id:id},x||{});S.rounds.push(r);return r};
    mk("on");mk("chart",{listMode:"chart"});mk("wound",{listMode:"wound"});
    mk("arch",{archiveUntil:Date.now()+864e5});mk("shut",{closed:true});
    const gone={id:"cOfGone",roundId:"wound"},orphan={id:"cOrphan",roundId:"nosuch"},free={id:"cFree"};
    S.consults.push(gone,orphan,free);
    return {on:soOnActiveList(S.rounds[0]),chart:soOnActiveList(S.rounds[1]),
            wound:soOnActiveList(S.rounds[2]),arch:soOnActiveList(S.rounds[3]),
            shut:soOnActiveList(S.rounds[4]),
            cOfGone:soOnActiveList(gone),cOrphan:soOnActiveList(orphan),cFree:soOnActiveList(free)};
  `)();
  if(!board.on)throw new Error('a patient on the rounds list is off the SO board');
  if(board.chart)throw new Error('a patient on the chart list is still on the SO board');
  if(board.wound)throw new Error('a patient on the wound list is still on the SO board');
  if(board.arch)throw new Error('an archived patient is still on the SO board');
  if(board.shut)throw new Error('a closed patient is still on the SO board');
  if(board.cOfGone)throw new Error('a chart card whose patient left the list is still on the SO board');
  if(board.cOrphan)throw new Error('a chart card with no patient left is still on the SO board');
  if(!board.cFree)throw new Error('a chart card of its own dropped off the SO board');
  // a mis-aimed double tap must not zoom the page, and no field may be under 16px on a phone
  if(!/body\{touch-action:manipulation\}/.test(source))throw new Error('a double tap still zooms the page');
  const mq=source.match(/@media\(max-width:620px\)\{[\s\S]{0,700}?input\[type=text\][\s\S]*?font-size:16px/);
  if(!mq)throw new Error('a phone field under 16px will zoom iOS in on focus');
  if(source.indexOf(".exambuilder select,.exambuilder input,.exambuilder textarea{font-size:16px}")<0)throw new Error('the exam builder boxes still zoom iOS in');
  // the card reads exam first, and the actions sit at the top of it
  const body=source.match(/roundCardActionsHtml\(r\)\+[\s\S]*?\}\)\.join\(""\);/);
  if(!body)throw new Error('the action row is not at the top of the rounds card');
  const b=body[0];
  if(b.indexOf("roundExamHtml(r)")<0||b.indexOf("patientHandoffNotesHtml(r)")<0)throw new Error('the card lost its exam or its notes');
  if(b.indexOf("roundExamHtml(r)")>b.indexOf("patientHandoffNotesHtml(r)"))throw new Error('the exam still reads below the sign-out notes');
  if(b.indexOf("roundCardActionsHtml(r)")>b.indexOf("roundExamHtml(r)"))throw new Error('the actions are not above the exam');
  const acts=source.match(/function roundCardActionsHtml\([\s\S]*?\n\}/)[0];
  ["Wound list","Chart check","roundSendOpts","roundSend("].forEach(x=>{
    if(acts.indexOf(x)<0)throw new Error('the action row lost '+x);
  });
  // the card opens on the written exam; the quick exam waits to be asked for
  const io2=source.match(/function examQuickIsOpen\([\s\S]*?\n\}/)[0];
  if(/return true/.test(io2))throw new Error('the quick exam opens by itself — a screenful of "not examined"');
  // a standing chart check is an acknowledgement, not work to finish
  const comp=source.match(/function nccuCompactTodoHtml\([\s\S]*?\n\}/)[0];
  if(comp.indexOf("isChartCheck(t)")<0)throw new Error('a chart check still shows as a to-do on the SO board card');
  // and the morning reset clears the day's acknowledgements too
  const cs=source.match(/function clearSeen\([\s\S]*?\n\}/)[0];
  if(cs.indexOf("eachChartCheck")<0)throw new Error('Reset leaves yesterday\'s chart-check ticks standing');
  if(cs.indexOf("beforeCC")<0)throw new Error('the reset of chart-check ticks cannot be undone');
  // the exam box fits its exam after an ORDINARY redraw, not only a full one:
  // every renderRounds replaces the textarea, and a fresh one is back at its
  // 60px minimum with the rest of the exam hidden below the fold
  const rr=source.slice(source.indexOf("function renderRounds()"));
  const rrBody=rr.slice(0,rr.indexOf("\n}")+2);
  if(rrBody.indexOf("examGrowAll")<0)throw new Error('an ordinary rounds redraw leaves the exam box clipped');
  const grow=source.match(/function examGrowAll\([\s\S]*?\n\}/)[0];
  if(grow.indexOf("requestAnimationFrame")<0)throw new Error('a box laid out after the render never gets its height');
  // A native dropdown dies with the element it was opened on, so no ordinary
  // redraw may replace the list while one is open — that is how a chart check
  // picked from the list silently failed to register.
  if(source.indexOf("function pickerHeldIn(")<0)throw new Error('nothing stops a redraw closing an open dropdown');
  ["renderRounds()","renderTodos()","renderNccu()"].forEach(fnName=>{
    const at=source.indexOf("function "+fnName);
    if(at<0)throw new Error(fnName+' is missing');
    const head=source.slice(at,at+420);
    if(head.indexOf("pickerHeldIn")<0&&head.indexOf("redrawHeldIn")<0)
      throw new Error(fnName+' still redraws over an open dropdown or a field being typed in');
  });
  const rd=source.match(/function ccRedraw\([\s\S]*?\n?\}/)[0];
  if(rd.indexOf("releasePicker")<0)throw new Error('picking from the list would defer its own redraw and show nothing');
  // the quick exam carries the intact templates, and Fields is gone with the
  // builder it opened — one place to fill an exam in, not two
  if(source.indexOf("const EX_TEMPLATES=")<0)throw new Error('there are no intact-exam templates');
  const tpl=source.match(/const EX_TEMPLATES=[\s\S]*?\n\];/)[0];
  ["cranial","intubated","baby","spine"].forEach(k=>{
    if(tpl.indexOf('"'+k+'"')<0)throw new Error('the '+k+' template is missing');
  });
  if(source.indexOf("function examQuickTemplatesHtml(")<0)throw new Error('the templates are not offered in the quick exam');
  if(/⤢ Fields/.test(source))throw new Error('the Fields button is still there');
  const trend=source.match(/<summary>Exam trend<\/summary>'\+[\s\S]{0,260}?<\/details>'/);
  if(!trend)throw new Error('the Exam trend section could not be found');
  if(trend[0].indexOf("roundExamBuilderHtml")>=0)throw new Error('Exam trend still opens the field builder');
  if(trend[0].indexOf("roundExamHistoryHtml")<0)throw new Error('Exam trend does not show the exams');
  const hist=source.match(/function roundExamHistoryHtml\([\s\S]*?\n\}/)[0];
  if(hist.indexOf("<summary>Last 3 exams")>=0)throw new Error('the exams are still behind a second click');
  if(hist.indexOf("examTextKey")<0)throw new Error('the trend repeats the same exam instead of showing three different ones');
  // and a field can be dragged, or tapped, into a new place
  ["eqDragStart","eqDrop","eqReorder","eqGrabTap"].forEach(f=>{
    if(source.indexOf("function "+f+"(")<0)throw new Error(f+' is missing — fields cannot be reordered');
  });
  const fieldRow=source.match(/function examQuickFieldHtml\([\s\S]*?\n\}/)[0];
  if(fieldRow.indexOf("eqgrip")<0)throw new Error('a field row has no handle to drag');
  // a limb's motor exam is one box per muscle, not one box of slashes
  if(source.indexOf("const EQ_SPINE=")<0)throw new Error('a limb\'s muscles have no boxes of their own');
  if(source.indexOf("function eqSpineGridHtml(")<0)throw new Error('the muscle boxes are never drawn');
  if(source.indexOf("function eqSpineApply(")<0)throw new Error('typing in a muscle box changes nothing');
  const grid=source.match(/function eqSpineGridHtml\([\s\S]*?\n\}/)[0];
  if(grid.indexOf("spineMotorParts")<0)throw new Error('an exam already written as 4-/4/4/4/4 does not fill the boxes');
  const apply=source.match(/function eqSpineApply\([\s\S]*?\n\}/)[0];
  if(apply.indexOf("examQuickSet")<0)throw new Error('a changed muscle never reaches the exam');
  if(apply.indexOf('"NT"')<0)throw new Error('a muscle left blank among graded ones loses its place');
  const sp=new Function(`
    const EQ_SPINE_UE=["Delt","Bi","Tri","WE","FF","FA"], EQ_SPINE_LE=["IP","Quad","AT","EHL","Gastroc"];
    ${source.match(/const EQ_SPINE=[\s\S]*?\};/)[0]}
    return {le:EQ_SPINE.rleSp.length,ue:EQ_SPINE.bueSp.length,named:EQ_SPINE.rleSp[0]};
  `)();
  if(sp.le!==5||sp.ue!==6)throw new Error('a limb has the wrong number of muscles');
  if(sp.named!=="IP")throw new Error('the muscle boxes are not named');
  // the field's own label must not restyle the little label inside each box
  if(/\.eqfield label\{flex:0 0 108px/.test(source))throw new Error('the muscle labels are dragged out of place by the field label');
  // a recognised line typed into free text becomes that field's own row
  if(source.indexOf("function examQuickFreeAbsorb(")<0)
    throw new Error('a finding typed into free text never becomes a field');
  const abs=source.match(/function examQuickFreeAbsorb\([\s\S]*?\n\}/)[0];
  if(abs.indexOf("examStructFromText")<0)throw new Error('free text is never read for findings');
  if(abs.indexOf("examQuickDirty")<0)throw new Error('a field lifted out of free text is not saved');
  if(abs.indexOf("examQuickSetFree")<0)throw new Error('the line stays in free text as well as in its field');
  if(abs.indexOf("keep.push(line)")<0)throw new Error('free text the parser cannot place is thrown away');
  const freeHtml=source.match(/function examQuickFreeHtml\([\s\S]*?\n\}/)[0];
  if(freeHtml.indexOf("examQuickFreeAbsorb")<0)throw new Error('nothing lifts the findings out when you tap away');
  // and the eye findings are read the way they are actually written
  const eyes=new Function(`
    const out={};const s=arguments[0];
    ${source.match(/if\(\/\\beyes\?\\s\+\(\?:open\\s\+\)\?spontaneously[\s\S]*?out\.eye="closed";/)[0]}
    return out.eye||"";
  `);
  [["Eyes to stimulation","open to stimulation"],["eyes to stim","open to stimulation"],
   ["Eyes to voice","open to voice"],["eyes to pain","opens to pain"],
   ["eyes open to voice","open to voice"],["eyes closed","closed"]].forEach(([t,want])=>{
    if(eyes(t)!==want)throw new Error('"'+t+'" reads as "'+eyes(t)+'", not "'+want+'"');
  });
  // the rows on the card ARE the order of the written exam
  const composeFn=source.match(/function examQuickComposeOver\([\s\S]*?\n\}/)[0];
  if(composeFn.indexOf("fields.forEach")<0)
    throw new Error('the written exam does not follow the order the rows are in');
  if(composeFn.indexOf("prevLine[g]")<0)
    throw new Error('a field nobody touched is reworded instead of kept word for word');
  if(composeFn.indexOf("freeFirst")<0)
    throw new Error('free text does not keep its place around the fields');
  const reord=source.match(/function eqReorder\([\s\S]*?\n\}/)[0];
  if(reord.indexOf("EQ_ORDER")<0)throw new Error('moving a row does not count as a change');
  // and reopening the panel must not re-sort what was just saved
  const seed=source.match(/function examQuickSeed\([\s\S]*?\n\}/)[0];
  if(seed.indexOf("examQuickLineGroups")<0||seed.indexOf("byLine")<0)
    throw new Error('the rows come up in a different order than the exam is written in');
  // the sign regexes: "\b-" can never match, so "- cough" read as present
  if(/\\b\(\?:no\|absent\|-\)/.test(source))throw new Error('"- cough" still reads as a present cough reflex');
  const signs=new Function(`
    const out={};const s=arguments[0];
    ${source.match(/if\(\/\(\?:\\bno\\b[\s\S]*?out\.cough="Present cough reflex";/)[0]}
    return out.cough||"";
  `);
  [["- cough","Absent cough reflex"],["+ cough","Present cough reflex"],
   ["no cough","Absent cough reflex"],["cough","Present cough reflex"]].forEach(([t,want])=>{
    if(signs(t)!==want)throw new Error('"'+t+'" reads as "'+signs(t)+'", not "'+want+'"');
  });
  // ticking a to-do anywhere ticks every copy of it — the to-do board and the
  // rounds card held the same item and only the one you touched went done
  const everywhere=source.match(/function workSetDoneEverywhere\([\s\S]*?\n\}/);
  if(!everywhere)throw new Error('a to-do ticked in one place stays open in the other');
  if(everywhere[0].indexOf("ccRelated")<0)throw new Error('the tick does not reach the cards tied to this one');
  if(everywhere[0].indexOf("isChartCheck")<0)throw new Error('a standing chart check of the same name is swept with the to-do');
  ["nccuTodoToggle","rStepDone","rStepUndo","doneStep","undoStep"].forEach(f=>{
    const fn2=source.match(new RegExp("function "+f+"\\([\\s\\S]*?\\n\\}"));
    if(!fn2)throw new Error(f+' is missing');
    if(fn2[0].indexOf("workSetDoneEverywhere")<0)throw new Error(f+' ticks only one copy of the to-do');
  });
  const tog=source.match(/function nccuTodoToggle\([\s\S]*?\n\}/)[0];
  if(tog.indexOf("renderTodos")<0)throw new Error('the to-do board does not redraw when a to-do is ticked elsewhere');
  report("PASS the card leads with its actions and exam, and chart checks are ticks, not to-dos");
  // the builder and the quick view read from one list, not two
  ["EX_OX_OPTS","EX_EYE_OPTS","EX_CMD_OPTS","EX_MOD_OPTS","EX_DRE_OPTS","EX_PUP_OPTS","EX_LABELS"].forEach(c=>{
    if(source.indexOf("const "+c+"=")<0)throw new Error(c+' is not shared with the exam builder');
  });
  const fn2=n=>{const a=source.indexOf('function '+n+'('),line=source.slice(a,source.indexOf('\n',a));
    return line.endsWith('}')?line:source.slice(a,source.indexOf('\n}',a)+2)};
  const order=source.match(/const EX_QUICK_ORDER=[\s\S]*?\];/)[0];
  const out=new Function(`
    ${order}
    ${["examQuickLineFor","examQuickCompose"].map(fn2).join("\n")}
    const text=examQuickCompose({ox:"AOx3",pup:"PERRL",pupilR:"3",pupilL:"3",bue:"5/5",ble:"5/5",
                                 drift:"no drift",rueSens:"SILT",dermSens:"C6",hc:"42 cm",dre:"+ DRE"});
    return {text:text,lines:text.split("\\n")};
  `)();
  assert(out.lines.length===8,'the exam did not come out one finding per line: '+JSON.stringify(out.lines));
  assert(out.lines[0]==="AOx3",'the orientation line is not first');
  assert(out.lines[1]==="PERRL · R pupil 3 mm, L pupil 3 mm",'the pupil sizes are not kept with the finding');
  assert(out.lines.indexOf("BUE 5/5")>=0&&out.lines.indexOf("BLE 5/5")>=0,'motor groups lost their labels');
  assert(out.lines.indexOf("Sensation: RUE SILT; C6")>=0,'sensation by limb and dermatome did not join up');
  assert(out.lines.indexOf("Head circumference: 42 cm")>=0,'the head circumference was written twice over');
  assert(out.text.indexOf(", ")<0||out.text.indexOf("pupil 3 mm, L")>=0,'findings were joined with commas again');
  report("PASS the quick exam is one picker per field and writes a line for each");
})();

// ===== The free-text pad on a rounds card =====
(function(){
  const assert=(x,m)=>{if(!x)throw new Error(m)};
  const h=source.match(/function roundFreeNotesHtml\([\s\S]*?\n\}/)[0];
  assert(h.indexOf("r.freeNotes")>=0,'the pad does not read back what was typed');
  assert(h.indexOf("roundFreeNotesSave")>=0,'the pad never saves');
  assert(h.indexOf("examGrow(this)")>=0,'the pad would scroll inside itself instead of growing');
  // it is on the rounds card, under the sign-out notes
  assert(/patientHandoffNotesHtml\(r\)\+\n\s*roundFreeNotesHtml\(r\)/.test(source),
    'the pad is not on the rounds card');
  // saving: stamped, shared with the linked board card, and not on every keystroke
  const sv=source.match(/function roundFreeNotesSave\([\s\S]*?\n\}/)[0];
  assert(sv.indexOf('stampF(rec,"freeNotes")')>=0,'notes typed here would not sync');
  assert(sv.indexOf('String(r.freeNotes||"")===v')>=0,'an unchanged pad would still mark the card dirty');
  assert(sv.indexOf("c.roundId===r.id")>=0,'the rounds entry and its board card would keep different notes');
  assert(sv.indexOf("autosave()")>=0,'the pad writes through on every keystroke');
  // and it merges between devices like every other typed field
  const mf=source.match(/const MERGE_FIELDS=\[[\s\S]*?\];/)[0];
  assert(mf.indexOf('"freeNotes"')>=0,'the pad is not merged between devices');
  report("PASS each rounds card carries a free-text pad that saves and syncs");
})();

// ===== Two drugs in one box, and the day as the unit of update =====
(function(){
  const assert=(x,m)=>{if(!x)throw new Error(m)};
  // the morning baseline sets the box; what you are told later updates it
  const mg=source.match(/function seedMergeValue\([\s\S]*?\n\}/)[0];
  assert(mg.indexOf('if(mode==="set")return fresh;')>=0,
    "the morning baseline would pile onto yesterday instead of starting the day");
  assert(/function soRefreshFromBaseline\(r\)\{return soRefreshFromText\(r,r&&r\.morningNotes,"set"\)\}/.test(source),
    'the baseline does not own the box for the day');
  assert(source.indexOf('soRefreshFromText(r,txt,"update")')>=0,
    'an afternoon change does not read as an update to the same box');
  // every drug line keeps one entry per drug
  const seeds=source.match(/const SLOT_SEED=\[[\s\S]*?\n\];/)[0];
  ["asm","ac","steroid","id"].forEach(k=>{
    const at=seeds.indexOf('{k:"'+k+'",f:');
    const entry=seeds.slice(at,seeds.indexOf("\n {k:",at+1));
    assert(entry.indexOf("all:[")>=0,'the '+k+' line still keeps only one drug');
    assert(entry.indexOf("drugId")>=0,'the '+k+' line does not identify a drug by its name');
  });
  assert(source.indexOf("const DRUG_TAIL=")>=0,'a drug carries no dose, route or frequency');
  // run it for real
  const fn2=n=>{const a=source.indexOf('function '+n+'('),line=source.slice(a,source.indexOf('\n',a));
    return line.endsWith('}')?line:source.slice(a,source.indexOf('\n}',a)+2)};
  const tail=source.match(/const DRUG_TAIL=[\s\S]*?;\n/)[0];
  const out=new Function(`
    ${tail}
    ${source.match(/const DRUG_ALIAS=\{[\s\S]*?\};\n/)[0]}
    ${fn2("drugKey")}
    ${fn2("drugId")}
    ${fn2("seedValue")}
    ${fn2("lastMatch")}
    ${fn2("seedMergeValue")}
    const abx={k:"id",f:"goal",all:[{re:new RegExp(/\\b(?:vanc\\w*|cefepime|zosyn|flagyl)\\b/.source+DRUG_TAIL,"i"),id:drugId}],key:drugKey};
    const am="Cefepime 2 g IV q8h Broad gram-negative coverage, including Pseudomonas. "+
             "Vancomycin 1 g IV q12h MRSA and other gram-positive coverage; pharmacy managed.";
    const both=seedValue(abx,am);
    const pm=seedValue(abx,"vanc stopped this afternoon");
    return {both:both,
            setMode:seedMergeValue(abx,"Ceftriaxone 2 g IV daily",both,"set"),
            update:seedMergeValue(abx,both,pm,"update")};
  `)();
  assert(/cefepime 2 g IV q8h/i.test(out.both)&&/vancomycin 1 g IV q12h/i.test(out.both),
    'only one antibiotic was recorded: '+out.both);
  assert(out.both.split(" · ").length===2,'the two antibiotics did not come out as two entries: '+out.both);
  assert(out.setMode===out.both,"yesterday's antibiotic survived this morning's baseline: "+out.setMode);
  assert(/cefepime 2 g IV q8h/i.test(out.update)&&/vanc stopped/i.test(out.update),
    'an afternoon change to one drug did not leave the other alone: '+out.update);
  assert(out.update.split(" · ").length===2,'the afternoon update changed the shape of the line: '+out.update);
  report("PASS a box holds every drug on it; morning sets the day, the afternoon updates it");
})();

// ===== The chart-check list, and the box it opens =====
(function(){
  const assert=(x,m)=>{if(!x)throw new Error(m)};
  assert(source.indexOf("const CC_CATALOG=")>=0,'there is no list of chart-check items to pick from');
  assert(source.indexOf("function ccPickerHtml")>=0,'the list is nowhere on the card');
  assert(/ccChipHtml\(o,i,list\[i\]\)\)\.join\(""\)\+ccPickerHtml\(o\)/.test(source),
    'the picker is not on the chart-check line');
  // the strip is on the card even before there is a chart check on it
  const rs=source.match(/function rStepsHtml\([\s\S]*?\n\}/)[0];
  assert(rs.indexOf("ccLineHtml(r,st,true)")>=0,'a card with no chart checks offers no way to add one');
  assert(rs.indexOf('if(!st.length)return ""')<0,'an empty card drops the chart-check line entirely');
  // adding one opens its sign-out box
  const add=source.match(/function ccAddFromList\([\s\S]*?\n\}/)[0];
  assert(add.indexOf("ccEnableSlot")>=0,'adding a chart check does not open the box that answers it');
  const en=source.match(/function ccEnableSlot\([\s\S]*?\n\}/)[0];
  assert(en.indexOf("o.slotsOn[k]=true")>=0,'the box is not switched on');
  assert(en.indexOf('stampF(o,"slotsOn")')>=0,'the opened box would not sync');
  assert(en.indexOf("ccRelated(r)")>=0,'the box opens on only one of the linked cards');
  // flagging a typed to-do opens it too
  const flag=source.match(/function ccSetFlag\([\s\S]*?\n\}/)[0];
  assert(flag.indexOf("ccEnableSlot")>=0,'making a to-do a chart check does not open its box');
  // the routing itself
  const fn2=n=>{const a=source.indexOf('function '+n+'('),line=source.slice(a,source.indexOf('\n',a));
    return line.endsWith('}')?line:source.slice(a,source.indexOf('\n}',a)+2)};
  const out=new Function(`
    ${source.match(/const CC_CATALOG=\[[\s\S]*?\n\];/)[0]}
    ${source.match(/const CC_SLOT_HINTS=\[[\s\S]*?\n\];/)[0]}
    const SO_SLOTS=[{k:"imaging",l:"Imaging pending",re:/mri|\\bcth?\\b/i},{k:"na",l:"Sodium",re:/sodium/i},
      {k:"vasospasm",l:"Vasospasm / TCD"},{k:"heme",l:"Heme"},{k:"endo",l:"Endo"},{k:"drainOutput",l:"EVD / drain output"},
      {k:"drain",l:"EVD / drain"},{k:"icp",l:"ICP"},{k:"id",l:"ID"},{k:"bp",l:"Cards / BP"},{k:"asm",l:"Seizure meds"},
      {k:"ac",l:"Anticoagulation"},{k:"steroid",l:"Steroids"},{k:"vent",l:"Vent / O2"},{k:"diet",l:"Diet / feeds"},
      {k:"bowel",l:"Bowel"},{k:"gu",l:"GU / voiding"},{k:"ssi",l:"SSI / wound concern"},{k:"exam",l:"Exam"},{k:"dispo",l:"Dispo"}];
    const slotDef=k=>SO_SLOTS.find(s=>s.k===k)||null;
    ${fn2("ccSlotFor")}
    return {hct:ccSlotFor("HCT"),headct:ccSlotFor("Head CT"),na:ccSlotFor("check Na daily"),
            icp:ccSlotFor("ICP trend"),tcd:ccSlotFor("TCDs"),abx:ccSlotFor("abx day 4"),
            evdOut:ccSlotFor("EVD output"),nothing:ccSlotFor("call the sister"),
            catalogueAllMap:CC_CATALOG.every(([l,k])=>!!slotDef(k))};
  `)();
  assert(out.hct==="imaging",'"HCT" did not open the Imaging box: '+out.hct);
  assert(out.headct==="imaging",'"Head CT" did not open the Imaging box');
  assert(out.na==="na"&&out.icp==="icp"&&out.tcd==="vasospasm"&&out.abx==="id",
    'a typed chart check went to the wrong box: '+JSON.stringify(out));
  assert(out.evdOut==="drainOutput",'EVD output landed on the wrong row: '+out.evdOut);
  assert(out.nothing==="",'a chart check about nothing on the board opened a box anyway: '+out.nothing);
  assert(out.catalogueAllMap,'a catalogue item points at a box that does not exist');
  report("PASS the chart-check list opens the sign-out box that answers it");
})();

// ===== Chart checks take a timer and a priority; red is reserved =====
(function(){
  const assert=(x,m)=>{if(!x)throw new Error(m)};
  const row=source.match(/function ccBoardRowHtml\([\s\S]*?\n\}/)[0];
  assert(row.indexOf("todoAcuityBtn(row)")>=0,'a chart check cannot be ranked');
  assert(row.indexOf("todoTimerBtn(row)")>=0,'a chart check cannot carry a timer');
  assert(row.indexOf("todoAcuRow(row)")>=0&&row.indexOf("todoTimerRow(row)")>=0,
    'the pickers never open');
  const rows=source.match(/function ccBoardRows\([\s\S]*?\n\}/)[0];
  ["bucket:todoBucket(r,t)","over:todoPastDue(t)","due:t.dueISO"].forEach(k=>{
    assert(rows.indexOf(k)>=0,'the chart-check row is missing '+k);
  });
  assert(/if\(a\.on!==b\.on\)return a\.on\?1:-1;\s*\n\s*if\(rank\(a\)!==rank\(b\)\)/.test(rows),
    'chart checks are not sorted by importance then the clock');
  // an overdue chart check alerts like any other timer
  const nd=source.match(/function todoNotifyDue\([\s\S]*?\n\}/)[0];
  assert(nd.indexOf("ccBoardRows()")>=0,'an overdue chart check never says so');
  // ticking a timed daily check rolls its timer instead of leaving it overdue
  const tog=source.match(/function ccToggleToday\([\s\S]*?\n\}/)[0];
  assert(tog.indexOf("next.setDate(next.getDate()+1)")>=0,
    "a daily check ticked today would read overdue forever");
  // the chip on the card shows the timer
  const chip=source.match(/function ccChipHtml\([\s\S]*?\n\}/)[0];
  assert(chip.indexOf("cctime")>=0,'the timer is invisible on the card');
  // free text, not just the catalogue
  assert(source.indexOf("function ccAddOwn")>=0,'there is no way to type your own chart check');
  const pick=source.match(/function ccPickerHtml\([\s\S]*?\n\}/)[0];
  assert(pick.indexOf("ccOwnOpen")>=0,'the list does not offer to type your own');
  assert(pick.indexOf('id="ccown_')>=0,'typing your own has nowhere to type');
  // The choice is a tap on a button, never a <select>: the phone kept losing the
  // change event and the pick just sat there in the closed dropdown.
  assert(!/<select[^>]*ccpick/.test(source),'the chart check is still picked from a dropdown');
  assert(pick.indexOf("ccPickFromList")>=0,'a chart check cannot be tapped from the list');
  // the parameter picker on the SO card had the same lost-event problem
  assert(!/<select[^>]*onchange="slotAddFromSelect/.test(source),
    'a parameter is still picked from a dropdown');
  assert(/function slotAddHtml\(/.test(source),'the parameter list is never drawn');
  assert(/function slotAddPick\(/.test(source),'tapping a parameter does nothing');
  assert(/function slotAddToggle\(/.test(source),'the parameter list cannot be opened');
  const sa=source.match(/function slotAddHtml\([\s\S]*?\n\}/)[0];
  assert(sa.indexOf("slotaddbtn")>=0,'there is no button to open the parameter list');
  assert(sa.indexOf('id="slotfind_')>=0,'there is no way to find a parameter in a long list');
  assert(sa.indexOf("__new")>=0,'a box with your own name can no longer be added');
  const sap=source.match(/function slotAddPick\([\s\S]*?\n\}/)[0];
  assert(sap.indexOf("slotToggle")>=0,'a tapped parameter never reaches the card');
  // the format is read off the patient unless it has been pinned by hand
  ["soAutoTmpl","soTmplPinned","soTmplKey","soAutoTemplate","soAutoTemplateAll"].forEach(f=>{
    if(source.indexOf("function "+f+"(")<0)throw new Error(f+' is missing — the format cannot follow the patient');
  });
  const tk=source.match(/function soTmplKey\([\s\S]*?\n\}/)[0];
  if(tk.indexOf("soAutoTmpl")<0)throw new Error('the format is not read off the patient');
  const pickTmpl=source.match(/function soPickTemplate\([\s\S]*?\n\}/)[0];
  if(pickTmpl.indexOf("soTPin=true")<0)throw new Error('choosing a format by hand does not hold it');
  const tmplAllFn=source.match(/function soSetTemplateAll\([\s\S]*?\n\}/)[0];
  if(tmplAllFn.indexOf("soTPin=true")<0)throw new Error('"Format for all" does not hold the format');
  if(tmplAllFn.indexOf('"@auto"')<0)throw new Error('there is no way back to reading each patient');
  const tmplAll=source.match(/function renderSoTmplAll\([\s\S]*?\n\}/)[0];
  if(tmplAll.indexOf("@auto")<0)throw new Error('the Auto choice is not offered on the board');
  const chips=source.match(/function buildSOChips\([\s\S]*?\n\}/)[0];
  if(chips.indexOf("soAutoTemplate")<0)throw new Error('a card cannot be put back to Auto');
  // an old doc: a stored format the patient does not read as was deliberate
  if(source.indexOf("d.soTmplAuto")<0)throw new Error('old cards are not moved onto the new rule');
  // and a limb's spine row says spine, like the two-limb rows above it
  ["rueSp","lueSp","rleSp","lleSp"].forEach(k=>{
    const m=source.match(new RegExp(k+':"([^"]+)"'));
    if(!m||!/ spine$/.test(m[1]))throw new Error(k+' is labelled "'+(m?m[1]:"?")+'", not "… spine"');
  });
  // a muscle with no side on it is not offered on its own
  if(source.indexOf("const EQ_NO_SIDE=")<0)throw new Error('sideless muscles are still offered as fields');
  const noSide=source.match(/const EQ_NO_SIDE=\[[^\]]*\]/)[0];
  ["delt","bi","tri","we","ff","fa","spl"].forEach(k=>{
    if(noSide.indexOf('"'+k+'"')<0)throw new Error('"'+k+'" can still be added on its own, with no side');
  });
  const addList=source.match(/const rest=examAllFieldKeys\(\)[^;]*;/)[0];
  if(addList.indexOf("EQ_NO_SIDE")<0)throw new Error('the add-a-field list does not leave them out');
  // but an exam that already uses one still draws it
  const fieldHtml=source.match(/function examQuickFieldHtml\([\s\S]*?\n\}/)[0];
  if(fieldHtml.indexOf("EQ_NO_SIDE")>=0)throw new Error('an old exam using one of them would stop rendering');
  // a limb is often written as a sentence: keep all of it
  const va=source.match(/const valAfter=[\s\S]*?\n  \};/)[0];
  if(/\[\^\\\\t,;\\\\n\]/.test(va))throw new Error('a limb value is still cut off at the first comma');
  if(va.indexOf("EX_NEXT_FIELD")<0)throw new Error('a limb value is not cut where the next field begins');
  // a value no list offers opens as a box you can type a line into
  const fh2=source.match(/function examQuickFieldHtml\([\s\S]*?const typed=[^;]*;/)[0];
  if(fh2.indexOf("written")<0||fh2.indexOf("chose")<0)
    throw new Error('a written line cannot be edited as a line');
  // one previous line can answer several fields — write it once
  const co2=source.match(/function examQuickComposeOver\([\s\S]*?\n\}/)[0];
  if(co2.indexOf("usedLine")<0)throw new Error('a line shared by several fields is repeated');
  // the exam keeps its lines on the SO card, in the box and on the clipboard
  if(source.indexOf("function sxExamLines(")<0)throw new Error('the exam is still flattened onto one line');
  const asm=source.match(/function sxAssemble\([\s\S]*?\n\}/)[0];
  if(asm.indexOf("sxExamLines")<0)throw new Error('the SO card does not use the long exam form');
  const nf=source.match(/function nccuFieldHtml\([\s\S]*?\n\}/)[0];
  if(nf.indexOf('"<br>"')<0)throw new Error('the card draws no line breaks in the exam');
  const slotIn=source.match(/const ctl=multi[\s\S]*?: '<input class="slotin/)[0];
  if(slotIn.indexOf("textarea")<0)throw new Error('the exam box on the SO card is still one line');
  // a note saves on EVERY card that shows a notes pad, not just rounds ones
  if(source.indexOf("function findAnyPt(")<0)throw new Error('there is no resolver covering every card with notes');
  const fap=source.match(/function findAnyPt\([^\n]*\n?[^\n]*/)[0];
  if(fap.indexOf("formerWounds")<0)throw new Error('a former-wound patient cannot save a note');
  ["patientHandoffNotesSave","roundFreeNotesSave","patientHandoffNotesRefresh","soRollDayManual"].forEach(fn=>{
    const body=source.match(new RegExp("function "+fn+"\\([\\s\\S]*?\\n\\}"))[0];
    if(body.indexOf("findAnyPt")<0)throw new Error(fn+' still looks only on the rounds list, so the note is dropped');
  });
  // a dropped note must never again be silent
  const phns=source.match(/function patientHandoffNotesSave\([\s\S]*?\n\}/)[0];
  if(phns.indexOf("console.error")<0)throw new Error('a note that cannot be saved is still lost without a word');
  // the boxes being typed into carry ids, so the caret survives a redraw
  const notesHtml2=source.match(/function patientHandoffNotesHtml\([\s\S]*?\n\}/)[0];
  if(notesHtml2.indexOf('id="note_')<0)throw new Error('the notes boxes have no id: a redraw destroys what is being typed');
  if(source.indexOf('<textarea class="sxtext" id="sxt_')<0)throw new Error('the sign-out line editor has no id');
  if(source.indexOf('<input class="slotin" id="tmplin_')<0)throw new Error('the template field boxes have no id');
  // and any field that still lacks one holds the redraw off instead
  if(source.indexOf("function editHeldIn(")<0)throw new Error('a focused id-less field is still destroyed by a redraw');
  const held=source.match(/function editHeldIn\([\s\S]*?\n\}/)[0];
  if(held.indexOf("!a.id")<0)throw new Error('editHeldIn does not test for a missing id');
  if((source.match(/redrawHeldIn\(/g)||[]).length<5)throw new Error('not every list redraw waits for typing to stop');
  // one timer, every copy of the to-do
  if(source.indexOf("function workSetDueEverywhere(")<0)
    throw new Error('a timer set on one card does not reach the others');
  const wsd=source.match(/function workSetDueEverywhere\([\s\S]*?\n\}/)[0];
  ["ccRelated","isChartCheck","setDue","workKey"].forEach(fn=>{
    if(wsd.indexOf(fn)<0)throw new Error('workSetDueEverywhere does not use '+fn);
  });
  ["setRStepDL","setNccuTodoDL","todoSetAt"].forEach(fn=>{
    const body=source.match(new RegExp("function "+fn+"\\([\\s\\S]*?\\n\\}"))[0];
    if(body.indexOf("workSetDueEverywhere")<0)
      throw new Error(fn+' sets the time on one copy only, so it does not sync');
  });
  // the rounds card can pick a time, not only "+1h"
  const rrow=source.match(/function rStepTimerRow\([\s\S]*?\n\}/)[0];
  if(rrow.indexOf("todoAtBoxHtml")<0)throw new Error('the rounds to-do cannot be given a time');
  if(rrow.indexOf("todoAlarmBtnsHtml")<0)throw new Error('the rounds to-do offers no alarm');
  // the time box carries an id and does not get redrawn out from under a phone
  const box=source.match(/function todoAtBoxHtml\([\s\S]*?\n\}/)[0];
  if(box.indexOf('id="at_')<0)throw new Error('the time box has no id, so a redraw destroys the picker');
  const setAt=source.match(/function todoSetAt\([\s\S]*?\n\}/)[0];
  if(setAt.indexOf("holder")<0)throw new Error('committing a time still redraws the row holding the picker');
  if(/openTodoTimer=null;\s*\n\s*renderNccu\(\);renderRounds\(\);render\(\);renderTodos\(\);renderCal\(\);flushAutosave\(\);\s*\n\s*const sameDay/.test(setAt))
    throw new Error('the row still closes on every change from the picker');
  // the sign-out notes are named for when they were written
  const hn=source.match(/function patientHandoffNotesHtml\([\s\S]*?\n\}/)[0];
  [["daytime","Afternoon rounds"],["morning","Morning rounds"],["previous","Previous day notes"]].forEach(([k,l])=>{
    assert(hn.indexOf('"'+l+'"')>=0,'the '+k+' note is not called "'+l+'"');
  });
  assert(/function ccPickFromList\(/.test(source),'tapping a chart check does nothing');
  assert(/function ccListToggle\(/.test(source),'the chart-check list cannot be opened');
  assert(pick.indexOf('id="ccfind_')>=0,'there is no way to find a check in a long list');
  // and the SO board writes its cards even when the work before them fails
  const rn=source.match(/function renderNccu\([\s\S]*?\n\}/)[0];
  assert(/catch\(e\)\{console\.error\("SO board setup failed/.test(rn),
    'one throw before the cards leaves the SO board blank');
  // the red dot on a rounds row is for to-dos and urgent checks only
  const ind=source.match(/function roundTodoIndicator\([\s\S]*?\n\}/)[0];
  assert(ind.indexOf("!isChartCheck(s)")>=0,'a quiet standing chart check still reddens the row');
  assert(ind.indexOf('s.p==="now"')>=0&&ind.indexOf("todoPastDue(s)")>=0,
    'an urgent or overdue chart check does not raise the dot');
  const fn2=n=>{const a=source.indexOf('function '+n+'('),line=source.slice(a,source.indexOf('\n',a));
    return line.endsWith('}')?line:source.slice(a,source.indexOf('\n}',a)+2)};
  const out=new Function(`
    const todayStr=()=>new Date().toDateString();
    const effectivelyDone=(o,t)=>!!t.done;
    const todoPastDue=t=>!!(t&&t.dueISO&&Date.parse(t.dueISO)<=Date.now());
    ${fn2("isChartCheck")}
    ${fn2("ccCheckedToday")}
    ${fn2("roundTodoIndicator")}
    const quiet={steps:[{t:"Head CT",cc:true},{t:"Cultures",cc:true}]};
    const urgent={steps:[{t:"Head CT",cc:true,p:"now"}]};
    const overdue={steps:[{t:"Na",cc:true,dueISO:new Date(Date.now()-3600e3).toISOString()}]};
    const ticked={steps:[{t:"Na",cc:true,p:"now",ccDay:new Date().toDateString()}]};
    const todo={steps:[{t:"call family"}]};
    return {quiet:roundTodoIndicator(quiet),urgent:roundTodoIndicator(urgent),
            overdue:roundTodoIndicator(overdue),ticked:roundTodoIndicator(ticked),
            todo:roundTodoIndicator(todo)};
  `)();
  assert(out.quiet==="",'two quiet chart checks still put a red dot on the patient');
  assert(out.urgent.indexOf("todoind")>=0,'an urgent chart check does not show');
  assert(out.overdue.indexOf("todoind")>=0,'an overdue chart check does not show');
  assert(out.ticked==="",'a chart check already done today still shows');
  assert(out.todo.indexOf("todoind")>=0,'an ordinary to-do lost its dot');
  report("PASS chart checks rank and time like to-dos; the red dot stays meaningful");
})();

// ===== A chart-check card opens on the work, not on the reading =====
(function(){
  const assert=(x,m)=>{if(!x)throw new Error(m)};
  const card=source.match(/\(open\?'<div class="wounddetail">'\+[\s\S]*?chartCheckNoteHtml\(c\)/)[0];
  const iTasks=card.indexOf("chartCheckTasksHtml(c)");
  const iAdd=card.indexOf("chartCheckTodoAddHtml(c)");
  const iInfo=card.indexOf("patientSavedInfo(");
  const iNote=card.indexOf("chartCheckNoteHtml(c)");
  assert(iTasks>=0&&iInfo>=0,'the chart-check card lost a section');
  assert(iTasks<iInfo,"the to-dos still sit below the sign-out notes on a chart-check card");
  assert(iAdd>iTasks&&iAdd<iInfo,'the add box was left behind at the bottom');
  assert(iNote>iInfo,'the chart-check note jumped above the notes it belongs with');
  report("PASS a chart-check card leads with its to-dos");
})();

// ===== The to-do patient list is who you are carrying, nobody else =====
(function(){
  const assert=(x,m)=>{if(!x)throw new Error(m)};
  const fn=n=>{const a=source.indexOf('function '+n+'(');return source.slice(a,source.indexOf('\n}',a)+2)};
  const pick=fn("boardTodoPatientChoices");
  assert(pick.indexOf("soOnActiveList")>=0,'the list still offers patients who are off the rounds list');
  assert(pick.indexOf("!c.listHidden")>=0,'the list still offers hidden board cards');
  const out=new Function(`
    const roundArchived=r=>!!(r&&r.archiveUntil&&Date.now()<r.archiveUntil);
    ${fn("soOnActiveList")}
    const S={
      rounds:[{id:"a",label:"C465 All"},
              {id:"b",label:"M059 BLUE",listMode:"wound"},
              {id:"c",label:"B704 Dum",listMode:"rounds"},
              {id:"d",label:"51SC09",listMode:"chart"}],
      consults:[{id:"e",loc:"EDB27 Gar",type:"CONSULT"},
                {id:"f",loc:"M680 Gar",type:"CONSULT",listHidden:true},
                {id:"g",loc:"C227 Chr",type:"CONSULT",closed:true},
                {id:"h",loc:"M005 Pri",type:"TODO"}]
    };
    ${fn("boardTodoPatientChoices")}
    return boardTodoPatientChoices().map(x=>x.label);
  `)();
  // the picker is the rounds list: the chart and wound lists, and hidden or
  // closed board cards, are all off it
  assert(out.join()==="B704 Dum,C465 All,EDB27 Gar",
    'the patient list is wrong: '+out.join(", "));
  // but a to-do already hung on someone off the list keeps them
  const opts=fn("boardTodoPatientOptions");
  assert(opts.indexOf("off the list")>=0,
    'an existing to-do on a wound-list patient would be cut loose by the picker');
  assert(source.indexOf("function boardTodoPatientLabel")>=0,'nothing can name an off-list patient');
  report("PASS the to-do patient list holds only rounds and board patients");
})();

// ===== "When I can" is the default, so it is not written on every row =====
(function(){
  const assert=(x,m)=>{if(!x)throw new Error(m)};
  const fn=n=>{const a=source.indexOf('function '+n+'(');return source.slice(a,source.indexOf('\n}',a)+2)};
  const out=new Function(`
    const TODO_ACUITY=["now","today","soon"];
    const TODO_ACUITY_LABEL={now:"Now",today:"Today",soon:"When I can"};
    const todoAcuity=()=>"soon";
    const esc=x=>String(x);
    ${fn("todoAcuityBtn")}
    return {
      unranked:todoAcuityBtn({r:{id:"a"},i:0,t:{},set:false,over:false}),
      ranked:todoAcuityBtn({r:{id:"a"},i:0,t:{p:"now"},set:true,over:false}),
      late:todoAcuityBtn({r:{id:"a"},i:0,t:{},set:false,over:true})
    };
  `)();
  const shown=h=>h.slice(h.indexOf(">")+1).replace("</button>","");
  assert(shown(out.unranked).indexOf("When I can")<0,'every unranked row still says "When I can"');
  assert(out.unranked.indexOf("bare")>=0&&out.unranked.indexOf("\u25cb")>=0,
    'an unranked row has no mark left to tap');
  assert(out.unranked.indexOf("togTodoAcu")>=0,'an unranked row can no longer be ranked');
  assert(shown(out.ranked).indexOf("Now")>=0&&out.ranked.indexOf("bare")<0,'a ranked row lost its label');
  assert(shown(out.late).indexOf("Overdue")>=0,'an overdue row lost its label');
  // and the remove x looks like every other card's x
  assert(/\.todoitem \.xbtn\{[^}]*background:transparent/.test(source),
    'the remove x on a to-do row is still a filled button');
  report("PASS a row says the priority only when there is one to say");
})();

// ===== A card opens on the exam; the list lights are switches; old values show
(function(){
  const assert=(x,m)=>{if(!x)throw new Error(m)};
  const fn=n=>{const a=source.indexOf('function '+n+'(');return source.slice(a,source.indexOf('\n}',a)+2)};

  // the quick picker stays shut until it is opened
  const isOpen=fn("examQuickIsOpen");
  assert(!/return true/.test(isOpen),'the quick exam opens by itself');
  assert(isOpen.indexOf("examQuickOpen[r.id]")>=0,'opening the exam on a card is not remembered');
  const q=new Function(`
    const examQuickOpen={a:false,b:true};
    const roundPrevExamText=r=>r.prev||"";
    ${isOpen}
    return {closed:examQuickIsOpen({id:"a",prev:"AOx3"}),
            forced:examQuickIsOpen({id:"b",prev:""}),
            fresh:examQuickIsOpen({id:"c",prev:"AOx3"}),
            nothing:examQuickIsOpen({id:"d",prev:""})};
  `)();
  assert(q.fresh===false,'the quick exam opens by itself on a card with a last exam');
  assert(q.nothing===false,'the quick exam opens by itself on a card with no exam');
  assert(q.closed===false,'closing the picker on a card is not remembered');
  assert(q.forced===true,'opening the picker on a card is not remembered');
  assert(fn("examQuickHtml").indexOf("examQuickEnsure")>=0,
    'an opened picker would render with no fields');

  // the lights on a rounds row are the switches
  const dots=fn("chartDotsHtml");
  assert(dots.indexOf("toggleRoundChart")>=0,'the lights on the list cannot be tapped');
  assert(dots.indexOf("aria-pressed")>=0,'the lights do not say whether they are on');
  assert(/chartDotsHtml\(r,true\)/.test(source),'the rounds list still draws dead lights');
  // tall enough for a thumb, narrow enough to leave room for the patient
  const pad=(source.match(/\.chartdotbtn\.big\{[^}]*padding:(\d+)px (\d+)px/)||[]).slice(1).map(Number);
  assert(pad[0]>=10,'the lights are too short for a thumb');
  assert(pad[1]<=5,'the lights eat the room the bed and one-liner need');
  // and a parameter box on a phone is typed into without the page zooming
  assert(/@media\(max-width:620px\)\{[\s\S]*?\.slotin\{font-size:16px/.test(source),
    'tapping a parameter on iOS would zoom the whole page');
  // and that tap merges per check, so two phones cannot clobber each other
  assert(fn("toggleRoundChart").indexOf("chartChecksAt[k]")>=0,
    'a tapped light carries no stamp, so a sync would pick a whole-object winner');

  // a value older than a day shows it, and can be swept
  const st=new Function(`
    const slotVal=(r,k,f)=>((r.slots||{})[k]||{})[f]||"";
    const slotActiveKeys=()=>["na"];
    const slotVisibleFields=()=>[["v","Na"],["w","Osm"]];
    const SO_STALE_MS=24*3600*1000;
    ${fn("slotStale")}
    ${fn("slotStaleFields")}
    ${fn("slotStaleAgeHtml")}
    const day=24*3600*1000, now=Date.now();
    const r={slots:{na:{v:"148",w:"310"}},slotAt:{"na.v":now-2*day,"na.w":now-60000}};
    return {old:slotStale(r,"na","v"), fresh:slotStale(r,"na","w"),
            blank:slotStale({slots:{},slotAt:{"na.v":now-2*day}},"na","v"),
            unstamped:slotStale({slots:{na:{v:"148"}},slotAt:{}},"na","v"),
            list:slotStaleFields(r).map(x=>x.join(".")).join(),
            age:slotStaleAgeHtml(r,"na","v")};
  `)();
  assert(st.old===true,'a two-day-old value does not read as old');
  assert(st.fresh===false,'a value typed a minute ago reads as old');
  assert(st.blank===false,'an empty box counts as an old value');
  assert(st.unstamped===false,'a value with no stamp is guessed to be old');
  assert(st.list==="na.v",'the sweep would take the wrong fields: '+st.list);
  assert(st.age==="2 days old",'the age reads wrong: '+st.age);
  const clear=fn("soClearStale");
  assert(clear.indexOf("slotCaptureChange")>=0,'a sweep loses what the value was earlier today');
  assert(clear.indexOf('stampF(r,"slots")')>=0,'a swept card would not survive a sync');
  assert(clear.indexOf("showToast")>=0&&clear.indexOf('"Undo"')>=0,'a sweep cannot be undone');
  assert(/\.slotin\.stale\{/.test(source)&&/\.slotsum\.stale\{/.test(source),
    'an old value looks the same as a fresh one');
  assert(source.indexOf("const SO_STALE_MS=24*3600*1000")>=0,'old is no longer a day old');
  report("PASS the card opens on the exam, the list lights switch, old values show and sweep");
})();

// ---- v0.0.348: an empty box on a filled row is visible ----
(function(){
  function has(re,msg){ if(!re.test(source)) throw new Error(msg); }
  has(/function slotBlankFields\(/, "slotBlankFields is missing");
  has(/function slotFieldShort\(/, "slotFieldShort is missing");
  has(/function sxBlankFieldsHtml\(/, "sxBlankFieldsHtml is missing");
  // only on a row that has something in it
  var m = source.match(/function slotBlankFields\(r,k\)\{[\s\S]*?\n\}/);
  if(!m) throw new Error("could not read slotBlankFields");
  if(!/if\(!f\.some\(/.test(m[0])) throw new Error("slotBlankFields must stay silent on a wholly blank row");
  // slotLines carries them, sxAssemble passes them on, the card draws them
  if(!/blanks:slotBlankFields\(r,k\)/.test(source)) throw new Error("slotLines does not carry blanks");
  if(!/empty:l\.empty,hint:l\.hint,blanks:l\.blanks/.test(source)) throw new Error("sxAssemble drops blanks");
  if(!/sxBlankFieldsHtml\(r,l\)/.test(source)) throw new Error("the card does not draw the blank boxes");
  // the lean text still reads l.text only; the full one (v0.0.350) carries them
  if(!/function sxText\(r\)\{return sxAssemble\(r\)\.filter\(l=>!l\.empty\)/.test(source))
    throw new Error("sxText no longer filters on l.empty");
  // the editor marks an empty box too
  if(!/const blank=!String\(slotVal\(r,k,fk\)\|\|""\)\.trim\(\);/.test(source))
    throw new Error("slotRowHtml does not work out which boxes are blank");
  if((source.match(/\(blank\?" blank":""\)/g)||[]).length !== 2)
    throw new Error("both the input and the exam textarea should carry the blank class");
  if(!/\.slotin\.blank\{/.test(source)) throw new Error(".slotin.blank style is missing");
  if(!/\.blankfld\{/.test(source)) throw new Error(".blankfld style is missing");
  report("PASS an empty box shows on the card and in the editor");
})();

// ---- v0.0.348: New day carries the afternoon down too ----
(function(){
  if(!/function soRollDay\(r,clearMorning,forceDay\)\{/.test(source))
    throw new Error("soRollDay no longer takes forceDay");
  if(!/const dayIsOld=!!dayText&&\(!!forceDay\|\|fieldStamp\(r,"daytimeNotes"\)<midnight\.getTime\(\)\);/.test(source))
    throw new Error("the afternoon note is not forced down on a manual roll");
  if(!/const before=soRollDay\(r,true,true\);/.test(source))
    throw new Error("soRollDayManual must force the afternoon down");
  if(!/const before=soRollDay\(r\);/.test(source))
    throw new Error("the automatic roll must NOT force it, or a fresh afternoon note is lost");
  // the carried text keeps the morning first, then the afternoon
  if(!/const carried=\[String\(r\.morningNotes\|\|""\)\.trim\(\),dayIsOld\?dayText:""\]/.test(source))
    throw new Error("Previous day should read morning then afternoon");
  // Undo still restores all three boxes
  if(!/\["morningNotes","daytimeNotes","previousDayNotes","note","soDayKey","slotPrev"\]\.forEach/.test(source))
    throw new Error("soRestoreDay no longer restores the three note boxes");
  report("PASS New day moves the afternoon into Previous day as well");
})();

// ---- v0.0.350: a copy reproduces the card, blanks and all ----
(function(){
  if(!/function sxTextFull\(r\)\{/.test(source)) throw new Error("sxTextFull is missing");
  var m = source.match(/function sxTextFull\(r\)\{[\s\S]*?\n\}/);
  if(!/l\.empty/.test(m[0])) throw new Error("sxTextFull must keep the wholly blank rows");
  if(!/l\.blanks/.test(m[0])) throw new Error("sxTextFull must keep the blank boxes on a filled row");
  if(!/___/.test(m[0])) throw new Error("a blank should read as ___");
  // the lean copy stays lean: it is what sxText is for
  if(!/function sxText\(r\)\{return sxAssemble\(r\)\.filter\(l=>!l\.empty\)/.test(source))
    throw new Error("sxText should still drop the blanks");
  if(!/function soClipboardText\(r,full\)\{/.test(source)) throw new Error("soClipboardText takes no full flag");
  // all three copy buttons ask for the whole card
  ["const txt=soClipboardText\\(r,true\\);","toClip\\(soClipboardText\\(r,true\\)\\)","card=soClipboardText\\(r,true\\)"]
    .forEach(function(re){ if(!new RegExp(re).test(source)) throw new Error("a copy button still drops the blanks: "+re) });
  // Copy SO board reads the cards, not a separate template dump
  var cn = source.match(/function copyNccuSignout\(\)\{[\s\S]*?\n\}/);
  if(!cn) throw new Error("copyNccuSignout is missing");
  if(/soTemplateFields\(r\)/.test(cn[0])) throw new Error("Copy SO board is still assembling its own dump");
  if(!/soClipboardText\(r,true\)/.test(cn[0])) throw new Error("Copy SO board does not copy the card");
  if(!/nccuTodoArr\(r\)/.test(cn[0])) throw new Error("Copy SO board should still carry the to-dos");
  report("PASS a copy carries the whole card, filled boxes and blank ones alike");
})();

// ---- v0.0.351: the chart-check tabs and flags are on the SO card ----
(function(){
  if(!/function nccuChartRowHtml\(r,compact\)\{/.test(source)) throw new Error("nccuChartRowHtml is missing");
  var m = source.match(/function nccuChartRowHtml\(r,compact\)\{[\s\S]*?\n\}/);
  if(!/roundWorkRecord\(r\.id\)/.test(m[0])) throw new Error("the milestones must come off the rounds record");
  if(!/toggleRoundChart\(/.test(m[0])) throw new Error("the tabs must be tappable from here");
  if(!/ccLineHtml\(r,list,true\)/.test(m[0])) throw new Error("the standing chart checks are missing from the card");
  // v0.0.360: the compact row is the lights alone - the swirl counter wrapped
  // onto a second line, and the To-dos board already gathers those checks
  if(!/if\(compact\)\{\s*return own\?chartDotsHtml\(own,true\):"";/.test(m[0].replace(/\n\s*/g," ").replace(/\s+/g," ")))
    if(!/return own\?chartDotsHtml\(own,true\):"";/.test(m[0]))
      throw new Error("the compact row should be the lights alone");
  if(/\\u21bb/.test(m[0])) throw new Error("the swirl is back on the compact row");
  // drawn on both the expanded card and the compact row
  var card = source.match(/function nccuCardHtml\(r\)\{[\s\S]*?\n\}/);
  if((card[0].match(/nccuChartRowHtml\(/g)||[]).length !== 2)
    throw new Error("the row should be on the expanded card and the compact one");
  if(!/nccuChartRowHtml\(r,true\)/.test(card[0])) throw new Error("the compact card should get the compact row");
  // ticking a milestone has to redraw this view, or the card goes stale
  var tog = source.match(/function toggleRoundChart\(id,k\)\{[\s\S]*?\n\}/);
  if(!/renderNccu\(\)/.test(tog[0])) throw new Error("toggleRoundChart no longer redraws the SO board");
  if(!/chartChecksAt\[k\]=Date\.now\(\)/.test(tog[0])) throw new Error("a milestone must stay stamped, or it will not sync");
  if(!/\.nccuchart\{/.test(source)) throw new Error(".nccuchart style is missing");
  report("PASS the chart-check tabs and flags show, and work, on the SO card");
})();

// ---- v0.0.352: the SO card reads quietly; the SO tag carries the state ----
(function(){
  var card = source.match(/function nccuCardHtml\(r\)\{[\s\S]*?\n\}/);
  // no "Incomplete" chip and no change flag on the card any more
  if(/Incomplete/.test(card[0])) throw new Error("the Incomplete chip is still on the SO card");
  if(/chgbadge|chgreset/.test(card[0])) throw new Error("the change flag is still on the SO card");
  if(/nccuChangeCount\(r\)/.test(card[0])) throw new Error("the card should not be counting changes any more");
  if(/soMemberBadge\(/.test(card[0])) throw new Error("the duplicate SO chip is still there");
  // the SO tag says it instead, in red or green
  var rb = source.match(/function soReadyBadge\(r\)\{[\s\S]*?\n\}/);
  if(!/\" on\":\" bad\"/.test(rb[0])) throw new Error("the SO tag does not go red when boxes are blank");
  if(!/data-ready/.test(rb[0])) throw new Error("the SO tag must be the one the live refresh updates");
  if(!/\.bg\.sodone\.bad\{/.test(source)) throw new Error("the red SO tag has no style");
  var rf = source.match(/function refreshNccuReady\(id\)\{[\s\S]*?\n\}/);
  if(/'Incomplete'/.test(rf[0])) throw new Error("the live refresh still writes Incomplete");
  if(!/classList\.toggle\('bad'/.test(rf[0])) throw new Error("the live refresh does not drive the red state");
  // recompress / open loops still get said
  if(!/function nccuStateBadge\(r\)\{/.test(source)) throw new Error("nccuStateBadge is missing");
  var sb = source.match(/function nccuStateBadge\(r\)\{[\s\S]*?\n\}/);
  if(!/to recompress/.test(sb[0])||!/open loops/.test(sb[0])) throw new Error("the real warnings were dropped too");
  // the change highlight is quieter on the card but still a highlight
  if(!/\.nccucard \.sxpreview mark\.chg\{/.test(source)) throw new Error("the quieter change mark is missing");
  var q = source.match(/\.nccucard \.sxpreview mark\.chg\{[^}]*\}/)[0];
  if(!/background:transparent/.test(q)) throw new Error("the change mark is still a block of colour");
  if(!/rgba\(242,211,75/.test(q)) throw new Error("a change must still read as a change");
  report("PASS the SO card is quieter and the SO tag carries red/green");
})();

// ---- v0.0.352: Rounds' Reset also resets the SO board's change tracking ----
(function(){
  var cs = source.match(/function clearSeen\(\)\{[\s\S]*?\n\}/);
  if(!cs) throw new Error("clearSeen is missing");
  if(!/nccuPatients\(\)\.filter\(r=>nccuChangeCount\(r\)>0\)/.test(cs[0]))
    throw new Error("Reset does not pick up the SO cards that moved");
  if(!/soPts\.forEach\(nccuResetOne\)/.test(cs[0])) throw new Error("Reset does not clear the SO board's highlights");
  if(!/beforeSo\.forEach\(b=>nccuApplySnap\(findAny\(b\.id\),b\.st\)\)/.test(cs[0]))
    throw new Error("Undo does not put the SO highlights back");
  if(!/!n&&!beforeCC\.length&&!soPts\.length/.test(cs[0]))
    throw new Error('"Nothing to reset" would fire with SO cards still to clear');
  if(!/SO card/.test(cs[0])) throw new Error("the toast should say how many SO cards were cleared");
  report("PASS Reset on Rounds also starts the SO board's day over");
})();

// ---- v0.0.353: a collapsed rounds row is tighter and even ----
(function(){
  // the lights sit as one block on the left
  if(!/\n\.chartdotbtn\.big\{padding:11px 2px;/.test(source)) throw new Error("the lights are spaced out again");
  if(!/\.chartdots\.tap\{gap:0/.test(source)) throw new Error("the lights lost their zero gap");
  if(!/\.crow button\.rcheck\+\.chartdots\{margin-left:-2px\}/.test(source))
    throw new Error("the lights are not tucked against the check");
  // a phone still gets a thumb-sized target
  var mq = source.match(/@media\(max-width:520px\)\{[^}]*\.chartdotbtn\.big\{[^}]*\}/);
  if(!mq||!/padding:11px 5px!important/.test(mq[0])) throw new Error("the phone lost its tap targets");
  // the SO tag is one line, never stacked
  var so = source.match(/\.crow \.bg\.sodone\{[^}]*\}/);
  if(!so) throw new Error("the row's SO tag has no style of its own");
  if(!/white-space:nowrap/.test(so[0])) throw new Error("the SO tag can still stack onto two lines");
  if(!/flex:0 0 auto/.test(so[0])) throw new Error("the SO tag can still be squeezed");
  // a tag is legible or it is not drawn - never shrunk to one letter
  var rt = source.match(/\.rtags \.bg\{[^}]*\}/)[0];
  if(!/min-width:42px/.test(rt)) throw new Error("tags can still shrink to an initial");
  if(!/white-space:nowrap/.test(rt)) throw new Error("tags can still wrap");
  // and the row carries one extra tag, not two
  var rc = source.match(/function roundRowCard\(r\)\{[\s\S]*?\n\}/)[0];
  if(!/\.slice\(0,1\)\.map/.test(rc)) throw new Error("the row is still stacking two spare tags");
  report("PASS the collapsed rounds row is tighter and reads evenly");
})();

// ---- v0.0.354: the team is a swatch when closed, the word when open ----
(function(){
  if(!/function teamBadgeHtml\(team,square\)\{/.test(source)) throw new Error("teamBadgeHtml is missing");
  var tb = source.match(/function teamBadgeHtml\(team,square\)\{[\s\S]*?\n\}/)[0];
  if(!/square\?' teamsq':''/.test(tb)) throw new Error("the swatch class is never applied");
  if(!/aria-label=/.test(tb)) throw new Error("the swatch must still say which team it is");
  if(!/title="'\+esc\(team\)\+' team"/.test(tb)) throw new Error("the swatch needs a tooltip");
  // the closed rounds row asks for the swatch; the open card does not
  var rc = source.match(/function roundRowCard\(r\)\{[\s\S]*?\n\}/)[0];
  if(!/teamBadgeHtml\(team,true\)/.test(rc)) throw new Error("the closed rounds row still spells the team out");
  // the SO board follows the same rule: compact is masked, expanded is not
  var ib = source.match(/function roundIdentityBadges\(r,mask\)\{[\s\S]*?\n\}/)[0];
  if(!/teamBadgeHtml\(team,!!mask\)/.test(ib)) throw new Error("the compact SO row does not use the swatch");
  // and the wound row only when compact
  var wb = source.match(/function woundRowBadges\(r,former,latest,kind,compact\)\{[\s\S]*?\n\}/)[0];
  if(!/teamBadgeHtml\(team,!!compact\)/.test(wb)) throw new Error("the wound row does not follow the same rule");
  // nothing should be building a team badge by hand on a closed row any more
  if(/teamBadgeClass\(team\)\+'">'\+esc\(team\)/.test(rc)) throw new Error("roundRowCard still hand-builds the badge");
  // the swatch is a filled square in the team's own colour
  var css = source.match(/\.bg\.teamsq,[^{]*\{[^}]*\}/)[0];
  if(!/background:currentColor/.test(css)) throw new Error("the swatch is not filled with the team colour");
  if(!/text-indent:-999px/.test(css)) throw new Error("the word is still taking up room in the swatch");
  if(!/width:13px/.test(css)||!/height:13px/.test(css)) throw new Error("the swatch is not square");
  report("PASS the team reads as a swatch when closed and a word when open");
})();

// ---- v0.0.355: the sign-out boxes lose their decorative stripes ----
(function(){
  // every box on the card is edged in the ordinary border grey
  [".sxpreview","\\.nccufield\\.nbox","\\.nccufield\\.tbox","\\.nccufield\\.extrabox",
   "\\.nccusec\\.plansec \\.nccufield","\\.nccusec\\.reportsec \\.nccufield",
   "\\.nccunote-c","\\.nccunext","\\.pl\\.sub"].forEach(function(sel){
    var m = source.match(new RegExp("\\n"+sel.replace(/^\./,"\\.")+"\\{[^}]*\\}"));
    if(!m) throw new Error("rule went missing: "+sel);
    var bl = m[0].match(/border-left:[^;}]*/);
    if(!bl) throw new Error("no left border on "+sel);
    if(!/var\(--line\)/.test(bl[0]))
      throw new Error("a decorative stripe is still coloured: "+sel+" -> "+bl[0]);
  });
  // an SO card's left edge is plain: it was red on every card, acuity or not
  if(!/\.nccucard\{border-left-color:var\(--e0\)\}/.test(source))
    throw new Error("the SO card still carries a meaningless red edge");
  // and the same edge closed as open - .card.crowwrap would turn it blue
  if(!/\.card\.nccucard,\.card\.nccucard\.crowwrap\{border-left-color:var\(--e0\)\}/.test(source))
    throw new Error("a compact SO card still goes blue");
  var cw = source.indexOf(".card.woundcard,.card.crowwrap,.card.E0{");
  if(source.indexOf(".card.nccucard,.card.nccucard.crowwrap{") < cw)
    throw new Error("the override must come after the rule it overrides");
  // but on the Rounds list a red edge is a worry patient, set per patient
  var rr = source.match(/function roundRowCard\(r\)\{[\s\S]*?\n\}/)[0];
  if(!/border-left-color:'\+\(r\.worry\?'var\(--e3\)'/.test(rr))
    throw new Error("the rounds worry border was taken out with the decoration");
  // and a change is still amber
  if(!/\.nccucard \.sxpreview mark\.chg\{/.test(source)) throw new Error("the change mark went too");
  report("PASS the sign-out boxes are plain; acuity and changes keep their colour");
})();

// ---- v0.0.357: the card's chrome gets out of the way ----
(function(){
  var a = source.match(/function roundCardActionsHtml\(r\)\{[\s\S]*?\n\}/)[0];
  // one row of actions, and the send controls only when asked for
  if(!/quietbtns/.test(a)) throw new Error("the action row is still loud");
  if(!/const open=!!roundSendOpen\[r\.id\]/.test(a)) throw new Error("the send row is not on a toggle");
  if(!/\(open\?'<div class="sendto">/.test(a)) throw new Error("the send row is still always drawn");
  if(!/Send to/.test(a)) throw new Error("there is no way to open the send row");
  // the words that said nothing
  ["\u270e Edit","\uff0b Wound list","\u25a4 Chart check","\u2192 Send"].forEach(function(t){
    if(a.indexOf(t)>=0) throw new Error("still wordy: "+t);
  });
  // only an ON state carries colour
  if(!/\.quietbtns button\{border-color:transparent/.test(source))
    throw new Error("an idle action still has a box around it");
  ["w-e2","w-e3","w-acc"].forEach(function(c){
    if(!new RegExp("\\.quietbtns button\\.on\\."+c+"\\{").test(source))
      throw new Error("an ON state lost its colour: "+c);
  });
  if(!/\.quietbtns button:hover\{border-color:var\(--line\)/.test(source))
    throw new Error("an action should find its edge on hover");
  // toggling redraws and is never saved to the record
  var tg = source.match(/function toggleRoundSend\(id\)\{[\s\S]*?\n\}/)[0];
  if(!/renderRounds\(\)/.test(tg)) throw new Error("the toggle does not redraw");
  if(/stampF|touch\(|save\(\)/.test(tg)) throw new Error("opening a row must not write to the record");
  if(!/delete roundSendOpen\[id\]/.test(source.match(/function roundSendClear\(id\)\{[^}]*\}/)[0]))
    throw new Error("sending should close the row again");
  report("PASS the card's actions sit back until you look at them");
})();

// ---- v0.0.357: the scratch pad stops repeating itself ----
(function(){
  var n = (source.match(/Indent a line with Tab to make it a task/g)||[]).length;
  if(n) throw new Error("the Tab hint is still said "+n+" time(s) in the old wording");
  if(!/Tab-indent a line to make it a task/.test(source)) throw new Error("the hint should still be in the empty box");
  if((source.match(/Tab-indent a line to make it a task/g)||[]).length!==1)
    throw new Error("the hint is said more than once again");
  if(/>Save scratch pad</.test(source)) throw new Error("the Save button still repeats the panel's name");
  report("PASS the scratch pad says each thing once");
})();

// ---- v0.0.358: six tabs, Board first, Day and Booking under Reference ----
(function(){
  var nav = source.match(/<nav>[\s\S]*?<\/nav>/)[0];
  var order = (nav.match(/data-view="([a-z]+)"/g)||[]).map(function(x){return x.slice(11,-1)});
  if(order[0]!=="board") throw new Error("Board is not the first tab: "+order.join(","));
  if(order.indexOf("day")>=0||order.indexOf("booking")>=0) throw new Error("Day/Booking are still tabs");
  if(order.length!==6) throw new Error("expected six tabs, got "+order.length);
  if(!/data-view="board" class="active"/.test(nav)) throw new Error("Board is not the default tab");
  if(!/<section class="view active" id="view-board">/.test(source)) throw new Error("Board is not the default view");
  if(/<section class="view active" id="view-todos">/.test(source)) throw new Error("To-dos is still the default view");
  // the two old sections live inside Reference now, with their guts intact
  if(/id="view-day"|id="view-booking"/.test(source)) throw new Error("an old section was left behind");
  ["ref-day","ref-booking"].forEach(function(id){
    if(!new RegExp('<details class="ref" id="'+id+'">').test(source)) throw new Error(id+" is missing from Reference");
  });
  ['id="daymarks"','id="blocks"','id="bookinglist2"'].forEach(function(h){
    if(source.indexOf(h)<0) throw new Error("content lost in the move: "+h);
  });
  if(/#view-booking details\.ref/.test(source)) throw new Error("the search still looks in the old section");
  if(!/function openRefSection\(id\)\{/.test(source)) throw new Error("nothing opens a nested section any more");
  report("PASS Board leads, and Day and Booking are reference");
})();

// ---- v0.0.358: the rounds toolbar and the day strip calm down ----
(function(){
  var bar = source.match(/<div class="roundtoolbar" aria-label="Rounds tools">[\s\S]*?\n  <\/div>/)[0];
  if(!/<details class="moretools">/.test(bar)) throw new Error("there is no More for the rare controls");
  ["copyRounds()","copyRoundsTable()","toggleRound24()","toggleSoAll()","toggleFloorGroup()",
   "exportRoundsToSel()","purgeChartChecks()","roundGroupTagSel"].forEach(function(x){
    var more = bar.match(/<details class="moretools">[\s\S]*?<\/details>/)[0];
    if(more.indexOf(x)<0) throw new Error("should be behind More: "+x);
  });
  ["toggleSoCcFilter()","toggleRoundWounds()","clearSeen()","collapseRounds(true)"].forEach(function(x){
    var more = bar.match(/<details class="moretools">[\s\S]*?<\/details>/)[0];
    if(more.indexOf(x)>=0) throw new Error("should have stayed out: "+x);
  });
  // one primary action, not four
  var entry = source.match(/<div class="roundentrytools"[\s\S]*?<\/div>/)[0];
  if((entry.match(/class="btn"/g)||[]).length!==1) throw new Error("there should be exactly one solid button");
  if((entry.match(/class="btn sec"/g)||[]).length!==3) throw new Error("the three adds should step back");
  // the word Sort said once, not five times
  if(/>Sort: room</.test(source)) throw new Error("the sort buttons still repeat the word");
  if(!/<span class="sortlab">Sort<\/span>/.test(source)) throw new Error("the sort group lost its label");
  // the crowded hour strip is gone; the bar at the top still says the day
  var dm = source.match(/function dayMarksHtml\(\)\{[\s\S]*?\n\}/)[0];
  if(/class="daymarks"/.test(dm)) throw new Error("the crowded hour strip is still drawn");
  if(!/protectLineHtml\(\)/.test(dm)) throw new Error("the sit-down line went with it");
  if(!/function dayStripHtml\(\)\{/.test(source)) throw new Error("the day bar itself must stay");
  // 6 PM is one monochrome glyph
  var ds = source.match(/function dayStripHtml\(\)\{[\s\S]*?\n\}/)[0];
  if(/' 6 PM<\/button>'/.test(ds)) throw new Error("6 PM is still spelled out");
  if(!/\\u2691/.test(ds)||!/\\u2690/.test(ds)) throw new Error("6 PM is not a flag");
  if(!/aria-label="6 PM sign-out"/.test(ds)) throw new Error("the flag must still say what it is");
  var css = source.match(/button\.dsend\.done\{[^}]*\}/)[0];
  if(/var\(--ok\)/.test(css)) throw new Error("the flag should be monochrome");
  report("PASS the rounds toolbar and the day strip are quieter");
})();

// ---- v0.0.358: a closed SO card says the milestones with lights ----
(function(){
  var m = source.match(/function nccuChartRowHtml\(r,compact\)\{[\s\S]*?\n\}/)[0];
  var comp = m.match(/if\(compact\)\{[\s\S]*?\n  \}/)[0];
  if(!/chartDotsHtml\(own,true\)/.test(comp)) throw new Error("the closed card is not using the lights");
  if(/nccuwf/.test(comp)) throw new Error("the worded tabs are still on the closed card");
  // and the open card still spells them out
  if(!/nccuwf/.test(m)) throw new Error("the open card lost its worded milestones");
  if(!/ccLineHtml\(r,list,true\)/.test(m)) throw new Error("the open card lost its standing checks");
  // it rides on the line the card already had
  var card = source.match(/function nccuCardHtml\(r\)\{[\s\S]*?\n\}/)[0];
  var crow = card.match(/'<div class="crow"[\s\S]*?'<\/div>'/)[0];
  if(crow.indexOf("nccuChartRowHtml(r,true)")<0) throw new Error("the lights are not on the card's own row");
  report("PASS a closed SO card says the milestones with lights, on one line");
})();

// ---- v0.0.358: ICP is the max, not the goal ----
(function(){
  var def = source.slice(source.indexOf('{k:"icp",l:"ICP"'), source.indexOf('{k:"drainOutput"'));
  if(/ICP goal \(<20\)/.test(def)) throw new Error("the ICP box still asks for a goal");
  if(!/\["goal","ICP max"(?:,"d")?\]/.test(def)) throw new Error("the ICP box does not ask for the max");
  if(!/"max "\+v\.goal/.test(def)) throw new Error("the sign-out line still says goal");
  // and a note that says "ICP max 24" lands in it
  if(!/\{k:"icp",f:"goal",re:\/\\bicps\?\\s\*max/.test(source))
    throw new Error("a note saying ICP max does not fill the box");
  report("PASS ICP asks for the max");
})();

// ---- v0.0.358: internal absence markers are not highlighted ----
(function(){
  var neg = source.match(/\n\.neg\{[^}]*\}/)[0];
  if(/var\(--ok\)/.test(neg)) throw new Error('"no" and "neg" are still painted green');
  if(!/color:inherit/.test(neg)) throw new Error("the absence marker should read as ordinary text");
  if(/mark\.chg \.neg\{color:#7ef0b6\}/.test(source)) throw new Error("still highlighted inside a change mark");
  if(/\.nccucard \.sxpreview mark\.chg \.neg\{color:#7ef0b6\}/.test(source))
    throw new Error("still highlighted on the SO card");
  // NEG_RE itself stays: it is how the app finds an absence
  if(!/const NEG_RE=/.test(source)) throw new Error("the matcher itself should not have been removed");
  report("PASS no, neg and denies read as plain words");
})();

// ---- v0.0.358: one type scale in the parameter editor ----
(function(){
  [".slotsum.stale",".slotwas"].forEach(function(sel){
    var m = source.match(new RegExp("\\"+sel.replace(/\./g,"\\.")+"\\{[^}]*\\}"));
    if(m&&/font-style:italic/.test(m[0])) throw new Error("still italic: "+sel);
  });
  var weights = [".slotrow em",".slotrow.parent em",".slotrow.sub em"].map(function(sel){
    var m = source.match(new RegExp(sel.replace(/\./g,"\\.").replace(/ /g," ")+"\\{[^}]*\\}"));
    if(!m) throw new Error("rule went missing: "+sel);
    if(/font-weight:800/.test(m[0])) throw new Error("a third weight is still in play: "+sel);
    return (m[0].match(/font-size:([\d.]+)px/)||[])[1];
  });
  weights.forEach(function(w){
    if(w && (Number(w)<11.5||Number(w)>12.5)) throw new Error("a label is off the scale: "+w+"px");
  });
  var ph = source.match(/\.slotin\.blank::placeholder\{[^}]*\}/)[0];
  if(/font-weight:700/.test(ph)) throw new Error("a blank box still shouts louder than a filled one");
  report("PASS the parameter editor runs one type scale");
})();

// ---- v0.0.359: a Board card's to-dos reach the To-dos view ----
(function(){
  var f = source.match(/function todoSourcePatients\(\)\{[\s\S]*?\n\}/)[0];
  // open board cards are a source, and closed or hidden ones are not
  if(!/const board=\(S\.consults\|\|\[\]\)\.filter/.test(f))
    throw new Error("the Board's own cards are still not a to-do source");
  var board = f.match(/const board=[^;]*;/)[0];
  ["!c.closed","!c.listHidden",'c.type!=="TODO"','c.type!=="CHART"'].forEach(function(x){
    if(board.indexOf(x)<0) throw new Error("board source is missing a guard: "+x);
  });
  // they come through whichever way the SO-board-only switch is set
  var beforeIf = f.slice(0, f.indexOf("if(S.todoAll)"));
  if(beforeIf.indexOf("add(board)")<0) throw new Error("the switch can still hide a Board card's to-dos");
  // and nothing is listed twice
  if(!/const seen=\{\}|out=\[\],seen=\{\}/.test(f)) throw new Error("there is no dedupe");
  if(!/if\(x&&!seen\[x\.id\]\)/.test(f)) throw new Error("the dedupe does not check the id");
  // the CHART rule that skipped a card whose patient is already listed stays
  if(f.indexOf("!seen[c.roundId||c.id]")<0) throw new Error("a chart check can now double a rounds patient");
  // rounds still only join in Every-patient mode
  var inIf = f.slice(f.indexOf("if(S.todoAll)"));
  if(inIf.indexOf("S.rounds")<0) throw new Error("rounds should still be behind the switch");
  report("PASS a Board card's to-dos show up on the To-dos board");
})();

// ---- v0.0.360: mobile, plainer text, and sync ----
(function(){
  // nothing in here that mobile Safari cannot parse
  var js = source.replace(/^[\s\S]*?<script/,"<script");
  [[/\(\?<[=!]/,"regex lookbehind"],[/\.at\(\s*-\d/,"Array.at(-n)"],[/Object\.hasOwn/,"Object.hasOwn"],
   [/structuredClone/,"structuredClone"],[/\.findLast/,"findLast"],[/\.replaceAll\(/,"replaceAll"]].forEach(function(p){
    if(p[0].test(js)) throw new Error("mobile Safari may not have "+p[1]);
  });
  // the flag is a glyph there, not an emoji
  var fve = source.match(/\n[^\n]*\{font-variant-emoji:text[^\n]*/g)||[];
  if(!/\.dsend/.test(fve.join(""))) throw new Error("the 6 PM flag can come out as an emoji");
  report("PASS the mobile build stays inside Safari's reach");
})();
(function(){
  // one explanation helper, and the long hints now go through it
  if(source.indexOf("function infoDot(")<0) throw new Error("there is no (i) helper");
  var f = source.match(/function infoDot\([\s\S]*?\n\}/)[0];
  if(f.indexOf("showToast(")<0) throw new Error("the (i) must say its line on a tap: a phone has no hover");
  if(f.indexOf("title=")<0) throw new Error("the (i) lost its tooltip on the desktop");
  if(source.indexOf('<span class="todosechint">stays on the list')>=0)
    throw new Error("the chart-check sentence is still printed on the page");
  if(source.indexOf('<span class="todosechint">\'+esc(b[2])')>=0)
    throw new Error("the bucket hints are still printed on the page");
  if(source.indexOf('placeholder="Room, Name (only three letters), Handoff"')<0)
    throw new Error("the paste box does not carry the short placeholder");
  if(/placeholder="Example: Loc\/Bed/.test(source)) throw new Error("the four-line example is still in the box");
  report("PASS an explanation sits behind an (i) instead of on the page");
})();
(function(){
  // one glyph means remove
  var bad = (source.match(/>\u00d7<\/button>/g)||[]).length + (source.match(/>\u232b<\/button>/g)||[]).length;
  if(bad) throw new Error("there are still "+bad+" buttons using another x");
  if(source.indexOf("\u232b Trash")>=0) throw new Error("the trash header still carries its own glyph");
  // a change is not a warning
  if(/#nccuResetBtn\{border-color:var\(--e1\)/.test(source)) throw new Error("Reset all is still yellow");
  if(/\.nccuhadd\{border:1px solid var\(--e1\)/.test(source)) throw new Error("the highlight button is still yellow");
  if(source.indexOf('onclick="addNccuHighlight()">Add<')>=0) throw new Error('the highlight button still says "Add"');
  if(source.indexOf('onclick="addNccuHighlight()">Highlight<')<0) throw new Error("the highlight button lost its label");
  report("PASS one x, and a change is no longer coloured as a warning");
})();
(function(){
  // the Board box answers reference questions where you stand
  if(source.indexOf("function refHits(")<0) throw new Error("the box does not search the guide");
  var f = source.match(/function refHits\([\s\S]*?\n\}/)[0];
  if(f.indexOf("#view-ref details.ref")<0) throw new Error("refHits is not reading the guide");
  if(f.indexOf("refTerms(")<0) throw new Error("refHits should score the same way the guide's own search does");
  var t = source.match(/function capRefToggle\([\s\S]*?\n\}/)[0];
  if(/nav button\[data-view="ref"\]/.test(t)) throw new Error("reading the answer still jumps to the Reference tab");
  if(t.indexOf('querySelector(".rb")')<0) throw new Error("the row does not pull the section's body in");
  if(!/refHits\(text\)\.length/.test(source)) throw new Error("a short reference question is still swallowed by the length gate");
  report("PASS the Board box pulls the reference answer up where you are");
})();
(function(){
  // the fields that never crossed between devices
  var mf = source.match(/const MERGE_FIELDS\s*=\s*\[([\s\S]*?)\];/)[1];
  var as = source.match(/const AUTO_STAMP\s*=\s*\[([\s\S]*?)\];/)[1];
  ["sxMigrated","sxReadAt","autoWoundDate","procLegacyWork"].forEach(function(k){
    if(mf.indexOf('"'+k+'"')<0) throw new Error(k+" still cannot cross between devices");
    if(as.indexOf('"'+k+'"')<0) throw new Error(k+" changes without a stamp, so an older device can win");
  });
  ["reviewAt","reviewDueISO"].forEach(function(k){
    if(mf.indexOf('"'+k+'"')<0) throw new Error(k+" does not merge");
    if(as.indexOf('"'+k+'"')>=0) throw new Error(k+" is a clock: auto-stamping it would mark the record dirty every tick");
  });
  var rc = source.match(/function resetReviewClock\([\s\S]*?\n\}/)[0];
  if(!/if\(force\)\{stampF\(c,"reviewAt"\);stampF\(c,"reviewDueISO"\)\}/.test(rc))
    throw new Error("a review you re-armed by hand is not stamped");
  report("PASS six more record fields survive the trip between devices");
})();
(function(){
  // the last chance to push before a phone freezes the tab
  var f = source.match(/async function doSync\(([^)]*)\)/)[1];
  if(f.indexOf("urgent")<0) throw new Error("doSync has no urgent mode");
  if(!/if\(gap>0\)\{if\(auto&&!urgent\)\{schedulePush\(gap\);return\}/.test(source))
    throw new Error("a hide-time push still gives up inside the rate floor");
  if(!/if\(auto&&!urgent&&!shouldPullSync\(\)\)return;/.test(source))
    throw new Error("a hide-time push can still be skipped as nothing-to-do");
  if(!/pagehide[\s\S]{0,90}doSync\(true,true\)/.test(source)) throw new Error("pagehide is not urgent");
  if(!/document\.hidden\)\{flushAutosave\(\);if\(hasSyncDirty\(\)\)doSync\(true,true\)\}/.test(source))
    throw new Error("hiding the tab is not urgent");
  report("PASS the phone pushes on its way out instead of leaving a frozen timer");
})();

// ---- v0.0.361: the EVD level box, and a reset that clears yesterday's numbers ----
(function(){
  var d = source.match(/\{k:"drain",l:"EVD \/ drain"[\s\S]*?\n  \}\},/)[0];
  if(d.indexOf('["level","EVD @ (cm)"]')<0) throw new Error("the drain level is not its own box");
  if(d.indexOf('v.level')<0) throw new Error("the sign-out line does not carry the level");
  // it is drawn with the exam, not buried in the sign-out editor
  if(source.indexOf("function evdLevelHtml(")<0) throw new Error("there is no EVD box");
  var ex = source.match(/function roundExamHtml\(r\)\{[\s\S]*?return evdLevelHtml\(r\)\+/);
  if(!ex) throw new Error("the EVD box is not above the exam");
  var h = source.match(/function hasDrain\(r\)\{[\s\S]*?\n\}/)[0];
  if(h.indexOf('slotActiveKeys(r).indexOf("drain")')<0)
    throw new Error("a patient with an EVD but an empty box would not get one");
  var set = source.match(/function setEvdLevel\(id,v\)\{[\s\S]*?\n\}/)[0];
  if(set.indexOf('slotSet(id,"drain","level"')<0) throw new Error("the box does not save through the stamped path");
  if(!/if\(next===cur\)return;/.test(set)) throw new Error("the box rewrites the record when nothing changed");
  if(!/\.evdfld \.evdrow \.evdin\{/.test(source)) throw new Error("the box style is not specific enough to beat .fld input");
  // a handoff line that says where it sits fills the box
  if(source.indexOf('{k:"drain",f:"level",re:')<0) throw new Error("nothing reads the level out of the handoff line");
  report("PASS the EVD level has its own box beside the exam");
})();
(function(){
  // a reset clears the values that are only true for a day. The list of three
  // became a mark on each field in v0.0.369; the three still clear.
  function fieldOf(slot,f){
    var def = source.slice(source.indexOf('{k:"'+slot+'",l:'));
    def = def.slice(0, def.indexOf("\n {k:\""));
    var m = def.match(new RegExp('\\["'+f+'","[^"]*"(,"d")?\\]'));
    if(!m) throw new Error("no field "+slot+"."+f+" to check");
    return !!m[1];
  }
  [['na','cur','sodium value'],['heme','hb','Hb value'],['icp','goal','ICP max']].forEach(function(p){
    if(!fieldOf(p[0],p[1])) throw new Error("a reset does not clear the "+p[2]);
  });
  // ...and leaves the goals, which are standing orders
  [['na','goal'],['heme','hbGoal']].forEach(function(p){
    if(fieldOf(p[0],p[1])) throw new Error("a reset must not wipe a goal: "+p.join("."));
  });
  var c = source.match(/function clearDailyValues\(r,now\)\{[\s\S]*?\n\}/)[0];
  if(c.indexOf("slotCaptureChange(")<0) throw new Error("clearing a value must be visible as a change");
  if(c.indexOf('stampF(r,"slots")')<0) throw new Error("a cleared value is not stamped, so an older device would win");
  var cs = source.match(/function clearSeen\(\)\{[\s\S]*?\n\}\n/)[0];
  if(cs.indexOf("clearDailyValues(r,nowV)")<0) throw new Error("the Reset button does not clear the values");
  if(cs.indexOf("restoreDailyValues(")<0) throw new Error("Undo does not bring the values back");
  if(!/!n&&!beforeCC\.length&&!soPts\.length&&!nVals/.test(cs))
    throw new Error('a reset with only values to clear would say "Nothing to reset"');
  if(cs.indexOf('nVals+" value"')<0) throw new Error("the toast does not count the values");
  report("PASS a reset clears Na, Hb and ICP max, keeps the goals, and undoes");
})();

// ---- v0.0.362: the rounds card buttons were all dead ----
(function(){
  var f = source.match(/function roundCardActionsHtml\(r\)\{[\s\S]*?\n\}/)[0];
  // The onclick strings are arguments to btn(), so they are delimited by
  // double quotes. Writing \' inside one is just a quote - the id never
  // broke out of the string and every button rendered togWorry(''+r.id+'').
  var deadLines = f.split("\n").filter(function(l){ return /^\s*btn\(/.test(l) && /"\w+\(\\'/.test(l) });
  if(deadLines.length) throw new Error(deadLines.length+" button(s) escape a quote inside a double-quoted argument, so the id stays literal");
  ["togWorry","toggleRoundFloor","roundEdit","roundMarkSO","roundAddWoundAndRemove",
   "roundAddChartAndRemove","toggleRoundSend"].forEach(function(fn){
    if(f.indexOf('"'+fn+"('\"+r.id+\"')\"")<0) throw new Error(fn+" does not get the patient's id");
  });
  // the send row below it builds inside a single-quoted string, where \' is right
  if(f.indexOf("roundSendPick(\\''+r.id+'\\'")<0) throw new Error("the send row lost its id");
  report("PASS every button on a rounds card carries the patient's id");
})();
(function(){
  // the same mistake anywhere else: a double-quoted JS string holding an
  // onclick body that tries to escape its way out to a concatenation
  // a line that passes a handler as an argument (fn(..., "handler(...)", ...))
  // must not try to escape a quote: inside a double-quoted argument \' is
  // just a quote, so the concatenation never happens.
  var bad = source.split("\n").filter(function(l){
    return /^\s*\w+\([^'\n]*"[A-Za-z_$][\w$]*\(\\'/.test(l);
  });
  if(bad.length) throw new Error("still "+bad.length+" dead handler line(s): "+bad[0].trim().slice(0,70));
  report("PASS no other handler escapes a quote out of a double-quoted string");
})();
(function(){
  // which list a patient belongs on comes first on a wound card
  if(source.indexOf("'<div class=\"wounddetail\">'+patientMoveButtons(r)+patientSavedInfo(r)+")<0)
    throw new Error("the list-move row is not at the top of the wound card");
  if(source.indexOf("woundLogHtml(r,former)+patientMoveButtons(r)+")>=0)
    throw new Error("the wound card still has the move row at the bottom too");
  if(source.indexOf("woundLogHtml(r,former)+'</div>'")<0)
    throw new Error("the wound card lost its log");
  // the chart-check card keeps its own, where it was
  if(source.indexOf("chartCheckNoteHtml(c)+(chartCheckRound(c)?patientMoveButtons(chartCheckRound(c)):\"\")+")<0)
    throw new Error("the chart-check card lost its list-move row");
  report("PASS the wound card opens on the list-move row");
})();
(function(){
  // typing MRI finds the numbers, not just the pages
  if(!/if\(!bookCue\)phoneSuggestFor\(text\)\.forEach/.test(source))
    throw new Error("the box only searches the phone directory when booking");
  var i = source.indexOf("if(!bookCue)phoneSuggestFor(text)");
  var j = source.indexOf("refHits(text).forEach(h=>{\n    capActions.push");
  if(!(i>0&&j>i)) throw new Error("the numbers should come before the reference pages");
  report("PASS typing MRI turns up the MRI numbers");
})();

// ---- v0.0.363: a wholly blank row is marked like a half-blank one ----
(function(){
  if(source.indexOf("function slotAllBlankFields(")<0) throw new Error("a blank row has no field list");
  var a = source.match(/function slotAllBlankFields\(r,k\)\{[\s\S]*?\n\}/)[0];
  if(a.indexOf("slotVisibleFields(r,k)")<0) throw new Error("it should list the boxes that row actually shows");
  if(a.indexOf("slotFieldShort(")<0) throw new Error("the names should read short, as on a filled row");
  // the empty row carries them
  if(source.indexOf("empty:true,hint:slotEmptyHint(r,k),blanks:slotAllBlankFields(r,k),text:\"\"")<0)
    throw new Error("the empty row does not carry its blanks");
  // ...and the preview draws them with the same marker
  var p = source.match(/function sxPreviewHtml\(r,open\)\{[\s\S]*?\n\}/)[0];
  if(p.indexOf("const chips=sxBlankFieldsHtml(r,l);")<0)
    throw new Error("the empty row still prints a grey dash instead of the markers");
  if(p.indexOf('(chips?" haschips":"")')<0) throw new Error("the row is not told it has markers");
  if(p.indexOf("chips||' <span class=\"blankmark\">")<0)
    throw new Error("a row with no boxes at all should still fall back to the dash");
  // a row that needs filling in must not read as switched off
  if(!/\.pl\.state\.blank\.haschips\{opacity:1\}/.test(source))
    throw new Error("the markers are still dimmed by the row's opacity");
  if(!/\.pl\.state\.blank\.haschips \.plab\{color:#7fa0cc\}/.test(source))
    throw new Error("the label still reads as a disabled row");
  // and none of this reaches the copied sign-out
  if(/sxBlankFieldsHtml/.test(source.match(/function soClipboardText[\s\S]*?\n\}/)[0]))
    throw new Error("the markers must not go into the copy");
  report("PASS a wholly blank row marks what is missing, like a half-blank one");
})();

// ---- v0.0.364: the rounds entry block folds away ----
(function(){
  if(!/<details class="roundadd" id="roundadd" ontoggle="roundAddToggled\(this\.open\)">/.test(source))
    throw new Error("the entry block is not foldable");
  if(source.indexOf("<summary>Add patients</summary>")<0) throw new Error("the fold has no label");
  // the four buttons and the box are inside it
  var d = source.slice(source.indexOf('<details class="roundadd"'), source.indexOf('<div class="roundtoolbar"'));
  ["parseRounds()","addFloorCardsFromRoundsInput()","addChartChecksFromRoundsInput()",
   "addWoundChecksFromRoundsInput()",'id="dropbox"'].forEach(function(x){
    if(d.indexOf(x)<0) throw new Error(x+" is outside the fold");
  });
  // v0.0.360 put the hint line in as a second grid column, which pushed the
  // button column onto its own full-width row
  if(d.indexOf('<div class="dropwrap">')<0) throw new Error("the hint line is still a grid column of its own");
  if(!/\.roundentry \.dropwrap\{min-width:0/.test(source)) throw new Error("the box column can overflow");
  if(!/\.roundentry\{display:grid;grid-template-columns:minmax\(0,1fr\) 172px/.test(source))
    throw new Error("the two-column entry layout is gone");
  // it opens itself while there is nothing to round on
  var rr = source.match(/function renderRounds\(\)\{[\s\S]*?const rc=document\.getElementById\("roundcount"\)/)[0];
  if(!/if\(ra&&!roundAddTouched&&ra\.open!==!total\)\{roundAddAuto\+\+;ra\.open=!total\}/.test(rr))
    throw new Error("it does not open itself on an empty list, or fights the user");
  var t = source.match(/function roundAddToggled\(\)\{[\s\S]*?\}/)[0];
  if(!/if\(roundAddAuto>0\)\{roundAddAuto--;return\}/.test(t))
    throw new Error("opening it ourselves is counted as the user choosing, so it would never fold again");
  report("PASS the rounds entry block folds away and opens itself when empty");
})();

// ---- v0.0.365: the EVD box can be dismissed ----
(function(){
  var h = source.match(/function hasDrain\(r\)\{[\s\S]*?\n\}/)[0];
  if(h.indexOf('if((r.slotsOff||{}).drain)return false;')<0)
    throw new Error("saying there is no drain does not hide the box");
  // ...and it has to be the first check, or a stray value keeps it on screen
  if(h.indexOf('slotsOff')>h.indexOf('slotVal(r,"drain","level")'))
    throw new Error("a value left in the box would override the dismissal");
  var d = source.match(/function dropEvdBox\(id\)\{[\s\S]*?\n\}/)[0];
  if(d.indexOf('slotToggle(id,"drain")')<0)
    throw new Error("the dismissal should use the same switch the sign-out editor uses");
  if(d.indexOf('"Undo"')<0) throw new Error("dismissing it cannot be undone");
  if(/delete .*slots\[.*drain/.test(d)||/slots\.drain=/.test(d))
    throw new Error("dismissing the box must not throw away what was typed in it");
  // the button is on the box
  if(source.indexOf("dropEvdBox(")<0) throw new Error("there is no way to dismiss it");
  var e = source.match(/function evdLevelHtml\(r\)\{[\s\S]*?\n\}/)[0];
  if(e.indexOf("dropEvdBox(")<0) throw new Error("the dismiss button is not on the box");
  if(source.indexOf('class="xf evdx"')<0) throw new Error("the dismiss button is not the standard one");
  if(!/\.evdfld \.evdx::after\{content:"";position:absolute/.test(source))
    throw new Error("the dismiss button has no thumb-sized hit area");
  report("PASS the EVD box can be dismissed on a patient who has no drain");
})();

// v0.0.366 — an exam re-read after it was once deleted from the trend has to
// survive the merge. The deletion list was bare text with no time, so it was a
// permanent blacklist: the device that re-read the exam cleared its own copy of
// the key, and the other device's copy came straight back through the union and
// deleted the new entry again. Neuro exams repeat verbatim, so this showed up
// as the exam syncing but its trend entry never arriving.
(function(){
  var f = source.match(/function examHistForget\(r,texts\)\{[\s\S]*?\n\}/)[0];
  if(f.indexOf("examHistGoneAt")<0&&f.indexOf("examHistGoneStamps")<0)
    throw new Error("a deletion from the trend is still recorded with no time");
  if(f.indexOf("sxNow()")<0)
    throw new Error("the deletion is not dated from the shared clock");
  var rm = source.match(/function examHistRemember\(r,text\)\{[\s\S]*?\n\}/)[0];
  if(rm.indexOf("examHistGoneAt")<0)
    throw new Error("re-reading an exam leaves the deletion's date behind");
  // the merge has to compare the deletion's time against the reading's time
  var m = source.match(/function mergeExamHist\(([^)]*)\)\{[\s\S]*?\n\}/);
  if(m[1].indexOf("goneAt")<0)
    throw new Error("the trend merge is not given the deletion dates");
  if(!/deadAt\[k\]===undefined\|\|deadAt\[k\]>=ts/.test(m[0]))
    throw new Error("a deletion still buries a reading made after it");
  // an undated deletion is older data and must still bury the text outright,
  // or every exam deleted before this version comes back on the next sync
  if(m[0].indexOf("deadAt[k]===undefined")<0)
    throw new Error("deletions already on file would stop holding");
  // the dates are merged by hand, newest deletion winning, not field-wholesale
  var w = source.match(/function mergeWorkRecord\(primary,secondary\)\{[\s\S]*?\n\}/)[0];
  if(!/Math\.max\(pa\[k\]\|\|0,sa\[k\]\|\|0\)/.test(w))
    throw new Error("the deletion dates do not merge to the latest one");
  if(w.indexOf("primary.examHistGoneAt")<0)
    throw new Error("the deletion dates never reach the merged record");
  if(!/mergeExamHist\(primary\.examHist,secondary\.examHist,primary\.examHistGone,primary\.examHistGoneAt\)/.test(w))
    throw new Error("the trend merge is called without the dates");
  // merged by hand, so it must stay out of the wholesale field list
  var mf = source.match(/const MERGE_FIELDS=\[[\s\S]*?\];/)[0];
  if(mf.indexOf("examHistGoneAt")>=0)
    throw new Error("examHistGoneAt would be overwritten wholesale as well");
  // and the deletions already on file get dated from the record itself
  if(source.indexOf("examHistGoneDated")<0)
    throw new Error("deletions already on file are never dated, so the fix misses existing patients");
  var mig = source.match(/if\(!d\.examHistGoneDated\)\{[\s\S]*?\n  \}/)[0];
  if(mig.indexOf("r.updatedAt||r.created")<0)
    throw new Error("both devices have to date a given deletion identically");
  report("PASS an exam re-read after being deleted from the trend survives the merge");
})();

// v0.0.367 — to-dos can be added from the sign-out view itself. Sign-out is
// when the work being handed over gets named, and it was the one list you
// could not add to without leaving the view for the template panel.
(function(){
  // one add path, shared, so a to-do typed anywhere reaches the other lists
  // and the other device the same way
  var core = source.match(/function nccuTodoAddText\(id,text\)\{[\s\S]*?\n\}/);
  if(!core) throw new Error("there is no shared way to put a to-do on a patient");
  core = core[0];
  if(core.indexOf("ts:sxNow()")<0)
    throw new Error("a to-do added this way is not stamped, so it loses the merge");
  if(core.indexOf("syncRoundTodosToBoard")<0||core.indexOf("syncBoardTodoToRounds")<0)
    throw new Error("a to-do added this way does not reach the linked card");
  if(core.indexOf("flushAutosave()")<0)
    throw new Error("a to-do added this way is not written out at once");
  if(!/renderTodos\(\)/.test(core))
    throw new Error("the to-do board is not told about it");
  if(core.indexOf("Already on the list")<0)
    throw new Error("the same to-do can be added twice");
  // the template panel's box now goes through that same path
  var panel = source.match(/function nccuTodoAdd\(id\)\{[\s\S]*?\n\}/)[0];
  if(panel.indexOf("nccuTodoAddText(")<0)
    throw new Error("the template panel still has its own copy of the add");
  // the card's own box
  var card = source.match(/function soTodoAddFromCard\(id\)\{[\s\S]*?\n\}/)[0];
  if(card.indexOf("nccuTodoAddText(")<0)
    throw new Error("the sign-out card has its own copy of the add");
  // its input must not collide with the template panel's, which can be open too
  if(card.indexOf("sotodoin_")<0||card.indexOf("nccutodoin_")>=0)
    throw new Error("the two to-do boxes would share one element id");
  if(!/nx\.value="";nx\.focus\(\)/.test(card))
    throw new Error("the box does not stay ready for the next one");
  // folded away until wanted: a board of fifteen must not be fifteen text boxes
  var html = source.match(/function soTodoAddHtml\(r\)\{[\s\S]*?\n\}/)[0];
  if(html.indexOf("soTodoTyping[r.id]")<0)
    throw new Error("the box is always open");
  if(html.indexOf("+ to-do")<0)
    throw new Error("there is nothing to tap to open it");
  if(html.indexOf("event.stopPropagation()")<0)
    throw new Error("tapping it would fold the compact card instead");
  if(html.indexOf("\\'Escape\\'")<0&&html.indexOf("Escape")<0)
    throw new Error("there is no way out of the box with the keyboard");
  var open = source.match(/function soTodoOpen\(id,on\)\{[\s\S]*?\n\}/)[0];
  if(open.indexOf("soTodoTyping={}")<0)
    throw new Error("more than one card's box can be open at a time");
  // on both the compact and the expanded card
  var c = source.match(/function nccuCardHtml\(r\)\{[\s\S]*?\n\}/)[0];
  if((c.match(/soTodoAddHtml\(r\)/g)||[]).length<2)
    throw new Error("the adder is missing from one of the two card states");
  // thumb-sized on the phone without changing the layout
  if(!/\.sotodoadd button::after\{content:"";position:absolute/.test(source))
    throw new Error("the buttons are too small to hit on a phone");
  report("PASS a to-do can be added from the sign-out card, on both card states");
})();

// ---- v0.0.368: scheduler & APP directory in the reference guide ----
(function(){
  const need=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" "+msg);
  const no=(re,msg)=>report((re.test(source)?"FAIL":"PASS")+" "+msg);

  need(/const SCHEDULERS=\[/, "the attending/scheduler directory is a data table, not markup");
  need(/const SCHED_FELLOWS=\[/, "fellows are their own table");
  // every attending on the printed directory, each with a number
  const block=(source.match(/const SCHEDULERS=\[([\s\S]*?)\n\];/)||[])[1]||"";
  const rows=block.split("\n").filter(l=>/^\s*\[/.test(l));
  report((rows.length===20?"PASS":"FAIL")+" 20 attendings in the directory (got "+rows.length+")");
  report((rows.every(l=>/"\d{3}-\d{4}"/.test(l))?"PASS":"FAIL")+" every attending row carries an office number");
  const fblock=(source.match(/const SCHED_FELLOWS=\[([\s\S]*?)\n\];/)||[])[1]||"";
  const frows=fblock.split("\n").filter(l=>/^\s*\[/.test(l));
  report((frows.length===4?"PASS":"FAIL")+" 4 fellows in the directory (got "+frows.length+")");

  // coverage sits on the row it affects, not in a footnote
  need(/Lisa out — Evelyn Alves covering/, "Chen's row carries its own coverage note");
  need(/Eva has not started — Julia Britto covering/, "Cielo's row carries its own coverage note");
  need(/Sarah Richardson out — Paula Reisler covering/, "Klinge's row carries its own coverage note");
  need(/No assigned APP — David Coletta covering/, "Sampath's row says covering, not assigned");
  no(/"David Coletta","APP coverage by David Coletta"/, "Sampath's row does not say the same thing twice");
  need(/Lindsey Maroney has not started/, "Sastry's row carries its own coverage note");

  // searching from any direction
  need(/function renderSchedulers\(\)\{/, "the directory has its own renderer");
  need(/function renderSchedulers\(\)\{[\s\S]{0,140}const box=document\.getElementById\("schedq"\)/, "the section's own search box feeds it");
  need(/\[local,globalSearch\.trim\(\)\.toLowerCase\(\)\]/, "the global search reaches the directory too");
  need(/terms\.every\(q=>row\.join\(" "\)\.toLowerCase\(\)\.includes\(q\)\)/, "a row matches on any of its fields — surgeon, scheduler, APP or number");
  need(/renderHowTos\(\);renderPhones\(\);renderSchedulers\(\);/, "renderAll draws the directory, so the omnibox can find it");
  need(/id="schedq"[\s\S]{0,200}id="schedlist"/, "the section markup has both the box and the list");
  need(/Scheduler &amp; APP directory/, "the section is titled so it can be found");

  // a name whose surname is not its last word still reads right
  need(/function schedLead\(row\)\{return row\[5\]\|\|schedSurname\(row\[0\]\)\}/, "a row can override the name it leads with");
  need(/"Rasha Elbady Ahmed",[^\n]*"Elbady Ahmed"/, "Elbady Ahmed leads with both words");
  need(/class="cwho" title="'\+esc\(row\[0\]\)/, "the row's full name is a press away");

  // tap to copy, the way the booking templates do
  need(/function schedCopy\(kind,i\)\{/, "a row copies");
  need(/toClip\(schedLineText\(row\)\);/, "it copies the whole answer, not just the number");
  need(/showToast\("Copied — "\+schedLead\(row\)\)/, "and says whose row it copied");

  // the caveats the directory was transcribed with
  need(/Numbers as printed on the directory, no area code added/, "the no-area-code caveat is on the section");
  need(/Coverage as of <b>12\/10\/2026<\/b>/, "the coverage date is on the section");
  need(/\.schedrow \.schednum\{/, "the number is the emphasised part of the row");
  no(/const SCHED_ASOF/, "no unread constant left behind");
  need(/\.schedrow \.schedcover\{[^}]*color:var\(--e2\)/, "coverage is flagged amber — red stays for what is urgent");
})();

// ---- v0.0.369: the parameter editor on a phone, and goals vs today's values ----
(function(){
  const need=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" "+msg);
  const no=(re,msg)=>report((re.test(source)?"FAIL":"PASS")+" "+msg);

  // --- the layout ---
  // the .slotin rule was never closed, so the browser threw away three rules
  no(/\.slotin\{[^}]*\n\.slotcell-exam/, "the .slotin rule is closed before the next one starts");
  need(/\.slotin\{[^}]*font-family:var\(--font\);font-size:12\.5px;padding:5px 8px\}/, "the parameter box keeps its own font and padding");
  need(/\n\.slotfields \.slotcell-exam\{flex:1 1 100%\}/, "the exam box is a rule again, and specific enough to get the full width");
  need(/\ntextarea\.slotin\.examta\{resize:vertical;min-height:52px/, "the exam textarea is a rule again, so it keeps its line breaks");
  // every child of the row has a place at phone width
  const ph=(source.match(/@media\(max-width:620px\)\{\.slotrow\{grid-template-columns:15px[\s\S]*?align-items:center\}\}/)||[""])[0];
  report((/grid-template-areas:"g lab x" "v v v"/.test(ph)?"PASS":"FAIL")+" the phone row is grip · label · controls, then the value on its own line");
  ["\\.slotgrip\\{grid-area:g","\\.slotrow em\\{grid-area:lab","\\.slotctl\\{grid-area:x","\\.slotfields,\\.slotsum\\{grid-area:v"]
    .forEach(sel=>report((new RegExp(sel).test(ph)?"PASS":"FAIL")+" "+sel.replace(/\\\\/g,"")+" is placed, not left to auto-flow"));
  no(/grid-template-areas:"lab x" "f f"/, "the old two-column phone grid is gone");

  // --- goals vs values ---
  no(/const DAILY_VALUES=/, "the hardcoded three-field list is gone");
  need(/function slotFieldIsDaily\(k,f\)\{/, "whether a box holds today's value is asked of the field itself");
  need(/return !!\(row&&row\[2\]==="d"\)/, "a third \"d\" in the field definition marks it");
  need(/function dailyValuesOn\(r\)\{[\s\S]{0,300}SO_SLOTS\.forEach/, "the clear walks the definitions rather than a separate list");
  // the pair the user named
  need(/\["goal","SBP goal"\],\["cur","what holds it · rhythm","d"\]/, "SBP goal stays, the BP value clears");
  need(/\["goal","sodium goal"\],\["cur","last sodium value","d"\]/, "the sodium goal stays, the sodium value clears");
  need(/\["hbGoal","Hb goal"\],\["hb","Hb value","d"\]/, "the Hb goal stays, the Hb value clears");
  need(/\["goal","ICP max","d"\],\["cur","current ICP range \+ waveform","d"\]/, "ICP max is an observed value, so it clears");
  need(/\["out24","output last 24 h","d"\],\["shift","output last shift","d"\]/, "drain output clears");
  need(/\["tmax","Tmax","d"\],\["cur","cultures","d"\]/, "Tmax and cultures clear, the antibiotic course stays");
  need(/\["cur","what happened, in the order it happened","d"\]/, "overnight events clear");
  need(/\["cur","Tmax · HR · SBP · SpO2","d"\]/, "vitals clear");
  // the standing orders the user did NOT ask to lose
  no(/\["cur","EVD · a-line · CVL · Foley · drains","d"\]/, "lines are a standing order and stay");
  no(/\["cur","code status","d"\]/, "code status stays");
  no(/\["cur","who to call","d"\]/, "who to call stays");
  no(/\["cur","NPO · clears · regular · TF at goal","d"\]/, "the diet order stays");
  no(/\["cur","weight \(kg\)","d"\]/, "the weight stays");
  no(/\["level","EVD @ \(cm\)","d"\]/, "the EVD level stays");

  // --- the clear has to survive a sync ---
  need(/if\(r\.slots\[row\]\)r\.slots\[row\]\[f\]="";/, "clearing empties the box in place so its stamp can travel");
  no(/if\(r\.slots\[row\]\)delete r\.slots\[row\]\[f\];/, "the key is no longer deleted, which left the sync nothing to carry");
  need(/if\(pHas&&!!sStamp&&ss>ps\)\{[\s\S]{0,160}primary\.slots\[k\]\[f\]="";/, "a stamped, newer emptying clears the other device's value");
  need(/const row=\(k==="drainOutput"\)\?"drain":k;[\s\S]{0,200}r\.slots\[row\]/, "the drain output row clears where it is actually stored");

  // --- saying which is which, once ---
  need(/const daily=slotFieldIsDaily\(k,fk\);/, "the row knows which of its boxes clear");
  need(/\(daily\?" daily":""\)/, "and marks them");
  need(/\.slotin\.daily\{border-left:2px solid var\(--teal\)\}/, "with a teal edge, not a word beside every box");
  need(/today\\'s value — Reset \\u2713 clears it/, "hovering one says so");
  need(/infoDot\("A box with a teal edge holds today's value/, "and the rule is stated once on the panel");
})();

// ---- v0.0.370: a row never says the same thing twice ----
(function(){
  const need=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" dedupe — "+msg);
  const no=(re,msg)=>report((!re.test(source)?"PASS":"FAIL")+" dedupe — "+msg);

  // the comparison itself
  need(/function slotSaySame\(a,b\)\{/, "one place decides whether two boxes say the same thing");
  need(/if\(short\.split\(" "\)\.length<2\)return false;/,
    "a lone number is never a repeat — \"Na goal > 150\" and \"Na 150\" are two facts");
  need(/\.replace\(\/\(\\d\)\\s\+\(\?=\(\?:mg\|g\|gm\|mcg\|units\?\|u\|ml\|cc\|cm\|l\)\\b\)\/g,"\$1"\)/,
    "\"1 g\" and \"1g\" are the same dose");
  need(/function slotRowSaysAlready\(r,k,text\)\{/, "and one place asks whether the row carries it already");
  need(/return !!v&&v\.length>=t\.length&&slotSaySame\(v,t\)/,
    "only an equal-or-fuller box blocks the write, so a fragment never displaces the full phrase");

  // the writers that could create a repeat
  need(/if\(slotRowSaysAlready\(r,seed\.k,v\)\)return 0;/, "a seed will not file what the row already says");
  need(/if\(slotRowSaysAlready\(r,k,named\.v\)\)return 0;/, "nor will a labelled line");
  need(/const echo=names\.find\(f=>slotSaySame\(slotVal\(r,k,f\),text\)&&[\s\S]{0,120}length<=String\(text\)\.trim\(\)\.length\);[\s\S]{0,40}if\(echo\)return echo;/,
    "a fuller version lands on the box that holds the shorter one, not in a second box");

  // the card line
  need(/function slotReadVals\(r,k\)\{/, "the card and the editor read the row through one function");
  need(/return orig\[o\]\.length>t\.length\|\|[\s\S]{0,120}fields\.indexOf\(o\)<fields\.indexOf\(f\)/,
    "of two boxes saying the same thing the fuller one speaks, with the row's order breaking a tie");
  need(/const vals=slotReadVals\(r,k\);/, "the editor read-back goes through it");
  need(/const vals=slotReadVals\(r,k\);vis\.forEach/, "and so does the card line");

  // the two number-shaped repeats the phrase rule deliberately will not touch
  need(/\{k:"icp",f:"cur",re:\/\\bicps\?\\s\*\(\?!max\)/,
    "\"ICP max 7\" is the ceiling, so it no longer fills the current-ICP box too");
  need(/\{k:"icp",f:"cur",re:\/\\bicps\?\\s\*max\(\?:imum\)\?\\s\*\\d\{1,2\}\\s\*\[,;\]\?\\s\*\(\?:now\|currently\|running\|sitting\)/,
    "a note that gives both still fills both");
  need(/const said=!!lvl&&new RegExp\("\(\?:@\|\\\\bat\|\\\\bto\|\\\\bopen at\|\\\\bset at\)\\\\s\*"\+/,
    "the EVD @ box is not appended when the drain line already states that level");
  need(/lvl\.replace\(\/\[\.\*\+\?\^\$\{\}\(\)\|\[\\\]\\\\\]\/g,"\\\\\$&"\)\+"\(\?!\\\\d\)"/,
    "and 15 is not read as said by a line that says 150");

  // the cross-row repeat
  need(/\{k:"meds",f:"cur",all:\[\/\\bnimodipine\[\^,;\.\\n\]\{0,18\}\/i\]\}/,
    "keppra has its own row, so Daily meds no longer files it a second time");
})();

// ---- v0.0.370: a bare word is not a result ----
(function(){
  const need=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" dedupe — "+msg);
  need(/\|cultures\?\\b\[\^\\S\\n\]\*\[:\\-\]\?\[\^\\S\\n\]\*\[\^\\s,\.;\\n\]\[\^,\.;\\n\]\*\|/,
    "\"pan cultures\" no longer overwrites a real culture result with the bare word");
})();

// ---- v0.0.371: a plan is not a parameter ----
(function(){
  const need=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" plan — "+msg);
  const no=(re,msg)=>report((!re.test(source)?"PASS":"FAIL")+" plan — "+msg);

  // recognising one
  need(/const PLAN_LEAD=\/\^/, "an intention is recognised by how the clause opens");
  const lead=(source.match(/const PLAN_LEAD=(\/[\s\S]*?\/i);/)||[])[1]||"";
  ["will","plan","going to","hop","would like to","want","aim","intend","may","might",
   "consider","anticipate","need","await"].forEach(w=>
    report((lead.indexOf(w)>=0?"PASS":"FAIL")+" plan — the opening words include \""+w+"\""));
  need(/const PLAN_TAIL=\/\\b\(\?:plann\(\?:ed\|ing\)\|pending\|to follow\|tbd\)\\s\*\$\/i/,
    "and the ones written back to front — \"trach/peg planning\"");
  need(/if\(PLAN_LEAD\.test\(s\)\|\|PLAN_TAIL\.test\(s\)\)return "plan";/, "a clause is a plan on either shape");

  // routing it to a row
  need(/function slotClauseTopic\(r,clause\)\{/, "a clause is matched to the row it is about");
  need(/const d=slotDef\(k\),re=d&&\(d\.topic\|\|d\.re\|\|d\.pick\);/,
    "including rows whose own detector is a function — they carry a topic regex instead");
  need(/topic:\/\\bna\\b\|sodium\|euna/, "sodium has one");
  need(/topic:\/\\bsbp\\b\|\\bmap\\b\|\\bbp\\b\|cardene/, "so does cards / BP");
  need(/function slotRowForPlan\(r,clause,carry\)\{/, "and a plan is given to that row");
  need(/const SLOT_PLAN_VERBS=\[/, "a plan whose verb names the thing — \"will clamp\" — still finds its row");
  need(/\[\/\\bclamp\|[\s\S]{0,120},"drain"\]/, "clamping is the drain's");
  need(/if\(carry\)return carry;/, "and a clause that names nothing belongs to the last one that did");
  need(/return "neuroplan";/, "an unattached plan still lands somewhere you will read it");

  // where it goes
  need(/function slotPlanBoxOn\(r,k\)\{[\s\S]{0,260}concat\(\[\{k:"plan",l:"plan \/ action"\}\]\)/,
    "the row gains its own plan \/ action box");
  need(/if\(slotCustom\(r,kk\)\.some\(f=>f\.k==="plan"\)\)return;/, "once, not once per plan");
  need(/function soFilePlans\(r,text,mode\)\{/, "the sweep is its own pass over the note");
  need(/n\+=soFilePlans\(r,t,mode\);/, "run on the baseline and on what you are told later");
  no(/if\(mode!=="set"&&was\)\{/, "the afternoon no longer piles onto the morning's plan");
  need(/const v=joined;\s*\n\s*if\(v===was\)return;/, "it replaces it — the afternoon is the newer truth");
  need(/if\(\(slotVisibleFields\(r,k\)\|\|\[\]\)\.some\(x=>x\[0\]!=="plan"&&slotSaySame\(slotVal\(r,k,x\[0\]\),joined\)\)\)return;/,
    "a row that already states the plan in another box does not get it twice");

  // how it reads
  need(/return said\?\(sxPeriod\(said\)\+" "\+\(lead\|\|word\)\+plan\):\(lead\+plan\);/,
    "the plan reads as its own sentence, not as another comma-separated value");
  need(/const lead=\/\\bplans\?\\b\/i\.test\(d\.l\|\|""\)&&word==="Plan: "\?"":word;/,
    "and a row already called Neuro plan does not say the word twice");
  need(/f\.k!=="plan"/, "so it is kept out of the row's ordinary value list");

  // a bare wean is not a ventilator wean
  need(/wean\\w\*\[\^,\.;\\n\]\{0,24\}\?\(\?:vent\|trach\|ett\|peep\|fio2\|o2\\b\|oxygen\|\\bnc\\b\|extubat\)/,
    "\"will wean off\" after cardene no longer lands on Pulm");
  no(/\(\?:extubat\|sbt\|wean\)\\w\*\[\^,\.;\\n\]\*/, "the old catch-all wean is gone");

  // and the sodium goal stopped stuttering
  need(/replace\(\/\^\(\?:goal\\s\*na\|na\\s\*goal\|goal\)\\s\*\/i,""\)/,
    "\"Na goal > 150\" no longer prints as \"Goal Na goal > 150\"");
})();

// ---- v0.0.372: what was done, and what is gone ----
(function(){
  const need=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" action — "+msg);
  const no=(re,msg)=>report((!re.test(source)?"PASS":"FAIL")+" action — "+msg);

  // an action is not a parameter either
  need(/const ACTION_LEAD=\/\^/, "what was already done is recognised as well as what is planned");
  const act=(source.match(/const ACTION_LEAD=(\/[\s\S]*?\/i);/)||[])[1]||"";
  ["giv","start","sent","ordered","held","stopp","discontinued","clamped","pulled","removed","resumed","weaned"]
    .forEach(w=>report((act.indexOf(w)>=0?"PASS":"FAIL")+" action — the opening words include \""+w+"\""));
  no(/clamp\(\?:ed\)\?/, "a bare \"clamp\" is gone — \"clamp trial\" is a thing, not a thing done");
  no(/pull\(\?:ed\)\?/, "and so is a bare \"pull\" — \"for potential pull\"");
  need(/function slotPlanKind\(t\)\{/, "a clause says which of the two it is");
  need(/if\(ACTION_LEAD\.test\(s\)\)return "action";/, "\u2026 and the card leads with Action: or Plan: accordingly");
  need(/const word=slotPlanKind\(plan\)==="action"\?"Action: ":"Plan: ";/, "read off the value itself");

  // a clause written without a comma
  need(/const PLAN_SPLIT=new RegExp/, "a note that leaves out the comma is still two statements");
  need(/function slotSplitClause\(clause\)\{/, "\u2026 and is read as the two halves it is");
  need(/if\(!s\|\|slotPlanKind\(s\)\)return \[s\];/, "a clause that is already one statement is left alone");
  need(/return \(head&&tail&&slotPlanKind\(tail\)\)\?\[head,tail\]:\[s\];/,
    "and it only splits where the second half really is a plan or an action");
  need(/slotSplitClause\(String\(raw\|\|""\)\.trim\(\)\)\.forEach\(clause=>\{/, "the sweep reads both halves");

  // what the note says is gone
  need(/const GONE_WORDS=\/\\b\(\?:removed\|taken out\|took out\|came out\|discontinued/,
    "a note can say a thing is out");
  need(/const SLOT_GONE=\[/, "and the board knows which boxes stop being true");
  need(/"drain",\["level","goal\?"\]/, "an EVD that is out stops asserting a level \u2014 somebody acts on that number");
  need(/function soFileRemovals\(r,text\)\{/, "the sweep is its own pass");
  need(/n\+=soFileRemovals\(r,t\);/, "run on the baseline and on the afternoon");
  need(/const kept=cur\.split\(\/\\s\*\\u00b7\\s\*\/\)\.filter\(x=>x\.trim\(\)&&!inLines\.test\(x\)\)/,
    "and it comes off the list of what is still in the patient");
  need(/const v=String\(slotVal\(r,row,k\)\|\|""\)\.trim\(\);/, "a box that was already empty is not touched");

  // ceftriaxone is written CTX on a neurosurgery sign-out
  need(/ceftriaxone\|rocephin\|cftx\|ctx\\b\|cefepime/, "CTX is read as an antibiotic");
  need(/ctx:"ceftriaxone",cftx:"ceftriaxone"/, "and is the same drug as the one written out in full");
})();

// ---- v0.0.372: HCT is a head CT ----
(function(){
  const need=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" action — "+msg);
  need(/\\bcth\\b\|\\bhct\\b\(\?!\\s\*\\d\)/, "HCT turns the imaging row on, so a CT plan is not carried onto the drain");
  need(/mri\|cth\?\|hct\(\?!\\s\*\\d\)\|cta/, "and the imaging seeds read it too");
  need(/\(\?:repeat\|pending\|f\\\/\?u\|follow-\?up\|get\|obtain\)\\s\+\(\?:mri\|cth\?\|hct\(\?!\\s\*\\d\)/,
    "including \"will get HCT tomorrow\"");
  need(/hct\\b\(\?!\\s\*\\d\)/, "a haematocrit — Hct 28 — stays out of it");
})();

// ---- v0.0.372: the afternoon box is where you reach for it ----
(function(){
  const need=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" layout — "+msg);
  const no=(re,msg)=>report((!re.test(source)?"PASS":"FAIL")+" layout — "+msg);
  need(/nccuChartRowHtml\(r\)\+soTodoAddHtml\(r\)\+\s*\n\s*nccuNoteHtml\(r\)\+/,
    "the afternoon notes sit directly under the to-dos");
  no(/const body=sxPreviewHtml\(r\)\+slotBoardHtml\(r\)\+sxCardHtml\(r\)\+nccuNoteHtml\(r\);/,
    "and no longer at the foot of the card, below everything else");
  need(/const body=sxPreviewHtml\(r\)\+slotBoardHtml\(r\)\+sxCardHtml\(r\);/,
    "the rest of the card is unchanged");
})();

// ---- v0.0.373: thirteen defects found by running a real rounds list ----
(function(){
  const has=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" real — "+msg);
  const no=(re,msg)=>report((!re.test(source)?"PASS":"FAIL")+" real — "+msg);

  // a clock time is not the name of a box
  has(/\/\\d\\s\*\$\/\.test\(l\)&&\/\^\\d\/\.test\(v\)/, "\"around 4:30 pm\" no longer makes a row called \"around 4\"");
  // every I/O needs a real figure
  has(/\\bin\\s\*\\d\[\\d\.\]\*/, "\"locked in. Carl\" no longer files an I/O of \"in.\"");
  no(/\\bin\\s\*\[\\d\.\]\+/, "the pattern that let a bare full stop count is gone");
  // a seeded value never opens or closes on punctuation
  has(/replace\(\/\^\[\\s,;:\u00b7-\]\+\/,""\)\.replace\(\/\[\\s,;:\u00b7\]\+\$\/,""\)/,
    "\"Overnight events: , on vancomycin\" loses its leading comma");
  // a box does not repeat its own name inside its value
  has(/slotSaySame\(f\.l,v\)\|\|new RegExp/, "a box called \"last at\" holding \"last at 11:30\" prints once");
  // one @ per drain line
  has(/const at=\/\[@\]\/\.test\(lvl\)\?lvl:\("@ "\+lvl\)/, "\"Certas @ 2\" does not become \"@ Certas @ 2\"");
  // the heading already says the room and the name
  has(/function soLinerText\(r,text\)/, "the one-liner drops a room and name the heading already gave");
  has(/soLinerText\(r,liners\.join/, "and the sign-out heading uses it");
  // got / received are how these notes say a thing was done
  has(/\|obtained\|got\\b\|received\|repeated/, "\"got 1u PRBCs\" and \"got MRI\" read as actions");
  // a drain that came out
  has(/removed\|taken out\|took out\|came out/, "\"Carl took out drain\" is a removal");
  has(/const DRAIN_LEVEL_ONLY=/, "and a goal holding nothing but the level is cleared with it");
  has(/\["level","goal\?"\]/, "on both the EVD and the lumbar drain");
  // an echo is a cardiac question
  has(/\\becho\\b\|\\btte\\b\|\\btee\\b\|\\bekgs\?\\b\|\\btrops\?\\b/,
    "\"ECHO pending\" goes to Cards / BP, not onto whichever row came last");
  // the board does not say a thing twice
  has(/function slotTextOnBoard\(r,text\)/, "a plan already stated somewhere on the board is not filed again");
  has(/if\(plan&&!slotTextOnBoard\(r,plan\)\)/, "and the plan pass checks it");
  // "given" as a preposition
  has(/function slotGivenIsPreposition\(t\)/, "\"given poor exam we have to push\" is not something that was given");
  has(/if\(slotGivenIsPreposition\(s\)\)return "";/, "and slotPlanKind consults it");
  // a clause keeps its subject
  has(/if\(!\/\\s\/\.test\(head\)\)return \[s\];/,
    "\"CSF sent yesterday\" is not cut into \"CSF\" and a headless action");
  has(/const rest=s\.replace\(\/\^\\S\+\\s\+\/,""\);/,
    "but \"Carl will pull at 5\" is still read as a plan");
  // a plan has to name something
  has(/const PLAN_EMPTY=/, "\"these are pending\" names nothing and is not filed");
  // trach/peg is a plan, not an airway
  has(/\\btrach\(\?:eostomy\)\?\\b\(\?!\\s\*\\\/\?\\s\*peg\)/,
    "\"trach/peg planning\" no longer puts an intubated patient down as trached");
  // a value carrying its own comma
  has(/replace\(\/\\s\*,\(\?:\\s\*,\)\+\/g,","\)/, "\", ,\" is collapsed in a card line");
})();

// ---- v0.0.373: a carried row reaches one clause, not the whole note ----
(function(){
  const has=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" carry — "+msg);
  has(/const k=slotRowForPlan\(r,clause,carry\);\s*\n\s*carry="";/,
    "an ECHO no longer pulls every later plan onto Cards / BP");
  has(/\\bprbcs\?\\b\|\\bprbc\\b\|transfus/, "\"got 1u PRBCs\" goes to Heme");
})();
(function(){
  report((/\\bpull\(\?:ing\)\?\\s\+at\\s\*\\d/.test(source)?"PASS":"FAIL")+
    " carry — \"Carl will pull at 5\" is a drain plan, whatever clause came before it");
})();

// ---- v0.0.374: the survival guide is searchable ----
(function(){
  const has=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" ref — "+msg);
  const txt=(t,msg)=>report((source.indexOf(t)>=0?"PASS":"FAIL")+" ref — "+msg);
  [["ref-dotphrases","dot phrases"],["ref-epicrx","prescribing after discharge"],
   ["ref-extns","workroom and Hasbro extensions"],["ref-vendors","vendors and reps"],
   ["ref-vent","vent settings order"],
   ["ref-sahmimic","vasospasm mimics"],["ref-imgreq","how imaging is asked for"],
   ["ref-irrecovery","neuro IR recovery orders"],["ref-bookcodes","booking and CPT codes"],
   ["ref-workupcues","workup cues"],["ref-survival2026","the full source text"]]
    .forEach(([id,what])=>has(new RegExp('id="'+id+'"'),what+" has a section of its own"));
  // things that were previously findable nowhere
  [[".OPIOIDRISK","the must-use opioid risk phrase"],["MPRAGE","Malik's MRI wording"],
   ["orders only","the Epic encounter type that lets you prescribe after discharge"],
   ["Biasetti","the cranioplasty rep"],["1070002314","the TCAR booking number"],
   ["Radial artery compression","the neuro IR recovery order"],
   ["ipsilateral canthus","the EVD aiming point"],["ZEROING COMPLETE","the bolt zero reference"],
   ["bactiseal","the antibiotic catheter"],["cyproheptadine","the baclofen withdrawal dose"],
   ["RCVS","the vasospasm mimic"],["NOMS","the spine metastasis framework"]]
    .forEach(([t,what])=>txt(t,what+" can now be found"));
  // a colleague's usernames do not belong in a file that syncs to a gist
  // Nobody's real address belongs in a file this repo serves publicly. Checked
  // by shape rather than by listing the ones removed — writing them here would
  // put them back in the repo.
  const mails=(source.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)||[])
    .filter(m=>!/@example\.(?:com|edu)$/i.test(m)&&!/@globusmedical\.com$/i.test(m));
  report((mails.length===0?"PASS":"FAIL "+mails.join(" "))+
    " ref — the only personal email addresses in the guide are made-up example ones");
  report((/id="ref-logins"/.test(source)&&/jdoe@example\.com/.test(source)?"PASS":"FAIL")+
    " ref — the login example survives, as a made-up one showing the shape");
  // a patient-shaped example should not read like a record either
  report((!/\bis a \d{1,3} y\.o\./.test(source.replace(/Example A Testpatient is a 71 y\.o\./g,""))?"PASS":"FAIL")+
    " ref — the Epic header example is the made-up one and nothing else");
  // the raw text is escaped, not raw HTML
  no_lt();
  function no_lt(){
    const i=source.indexOf("Source survival guide text");
    const j=source.indexOf("</details>",i);
    const body=source.slice(i,j);
    report((body.indexOf("<")===body.lastIndexOf("<")||!/[^&]<[a-z/]/.test(body.replace(/<\/?(?:div|p|details|summary)[^>]*>/g,""))?"PASS":"FAIL")+
      " ref — the pasted text is escaped, so a \"<\" in a trial criterion cannot break the page");
  }
})();

// ---- v0.0.376: craniocervical stability + NOMS ----
(function(){
  const has=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" ccj/noms — "+msg);
  const txt=(t,msg)=>report((source.indexOf(t)>=0?"PASS":"FAIL")+" ccj/noms — "+msg);
  // wired in like every other calculator
  has(/renderCcjAid\("ref","ref_ccj",true\);renderNomsAid\("ref","ref_noms",true\)/,
    "both render with the rest of the reference aids");
  has(/ccj:ns=>\{CCJ_STATE\[ns\]=/, "Clear resets the craniocervical boxes");
  has(/noms:ns=>\{NOMS_STATE\[ns\]=/, "Clear resets the NOMS picks");
  has(/ccj:ccjSummary,noms:nomsSummary/, "Copy produces a line for each");
  // a measurement left empty must not read as normal
  has(/if\(v===undefined\|\|v===null\|\|String\(v\)\.trim\(\)===""\)return null;/,
    "an empty measurement box reads as not measured, never as normal");
  has(/Number\.isFinite\(n\)\?n:null/, "and so does a box with something that is not a number in it");
  has(/missing\.push\(l2\)/, "what has not been measured is named in the read-out");
  // the two published protocols are not interchangeable
  has(/cciBad=v=>mdc\?v>=1\.5:v>2\.5/, "Martinez-del-Campo and Gire use their own cutoffs");
  has(/mdc\?3:5/, "and their own condylar sums");
  // a divide that could blow up
  has(/oa!==null&&oa>0/, "Powers is not computed with an opisthion-to-C1 of zero");
  has(/bai>12\|\|bai<-4/, "BAI is read as signed, so a posterior basion is caught");
  // the thing it must never say
  txt("does not clear the C-spine", "the summary always says it cannot clear a C-spine");
  txt("No traction", "traction is called out as discouraged");
  txt("Normal CT measurements do not exclude", "and that normal numbers do not exclude ligamentous injury");
  // paediatric thresholds are deliberately not automated
  has(/Paediatric thresholds are age-specific and are not worked out here/,
    "paediatric measurements are not scored against adult cutoffs");
  // NOMS reads the SINS already in the app rather than asking twice
  has(/const sins=sinsTotal\?sinsTotal\(/, "the mechanical axis reads the existing SINS calculator");
  has(/s\.unstable\|\|\(sins!==null&&sins>=7\)/, "SINS 7 or more counts as unstable, and judgement can override");
  // the branches that must not produce an automatic answer
  has(/band==="mid"\|\|s\.rad==="unknown"\|\|s\.prior/,
    "grade 1c, unknown histology and prior radiation go to review, not to a recommendation");
  has(/const invasive=lab=>s\.cand==="limited"/,
    "a limited-intervention patient is not offered decompression");
  has(/if\(s\.deficit\)return \{cls:"bad",head:"Urgent/,
    "a new or progressive deficit leads the answer instead of being a footnote");
  has(/if\(s\.cand==="none"\)return/, "someone who cannot have surgery gets the non-operative pathway");
  // the measurement box does not trip the iOS zoom
  has(/\.ccjin\{[^}]*font-size:16px/, "the measurement box is 16px, so iOS does not zoom on focus");
})();

// ---- v0.0.377: mBIG, and reading it off a new consult ----
(function(){
  const has=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" mbig — "+msg);
  const txt=(t,msg)=>report((source.indexOf(t)>=0?"PASS":"FAIL")+" mbig — "+msg);
  // wired in everywhere the other aids are
  has(/renderMbigAid\("ref","ref_mbig",true\)/, "renders in the reference guide");
  has(/renderMbigAid\("form","f_mbig",false\)/, "renders in the consult form");
  has(/renderMbigAid\(p,p\+"_mbig",false\)/, "renders in the text card");
  has(/id="f_mbig"/, "the consult form has somewhere to put it");
  has(/"f_phases","f_mbig","f_phvd"\]\.forEach/, "and clears it when the form is not a consult");
  has(/mbig:ns=>\{MBIG_TOUCHED\[ns\]=\{\};MBIG_STATE\[ns\]=\{\}/, "Clear drops both what was read and what was typed");
  has(/mbig:mbigSummary/, "Copy produces a line");
  // the negation-first ordering, which is what made every case read as mBIG 3
  has(/if\(\/\\bno \(\?:asa\|aspirin\)\\b/, "\"no aspirin\" is tested before \"aspirin\"");
  has(/if\(\/\\bno \(\?:skull\|calvarial\|temporal bone\) \(\?:fracture\|fx\)/,
    "\"no skull fracture\" is tested before \"skull fracture\"");
  has(/if\(\/\\bno \(\?:t\?sah\|subarachnoid\)/, "\"no tSAH\" is tested before \"tSAH\"");
  has(/const says=\(re,neg\)=>\{\s*\n\s*if\(neg\.test\(t\)\)return "n";/,
    "and the shared helper checks the negation first by construction");
  // a number beats the word
  has(/Number\(lvl\[1\]\)>=80\?"y":"n"/, "a stated EtOH level is compared with 80 rather than read as a word");
  // silence is not a negative
  has(/if\(v===undefined\|\|v===null\|\|String\(v\)===""\)unknown\.push\(label\)/,
    "a field the note does not state is listed as not stated");
  has(/floor:unknown\.length>0&&cat<3/,
    "and the answer reads as a floor while anything is unstated");
  txt("at least mBIG ", "the summary says \"at least\" rather than asserting a category");
  txt("Nothing here is being read as absent", "and says so on the card");
  txt("does not authorise discharge on its own", "no category discharges anybody by itself");
  // what the person types wins over what the note said
  has(/function mbigVal\(ns,k\)\{\s*\n\s*const t=MBIG_TOUCHED\[ns\]\|\|\{\};\s*\n\s*if\(t\[k\]!==undefined\)return t\[k\];/,
    "a field set by hand is not overwritten by the next parse of the note");
  // the EDH rule
  has(/high\.push\("EDH \\u2014 any size"\)|high\.push\("EDH — any size"\)/, "any EDH is high risk");
  txt("<b>Any EDH is mBIG 3</b>", "and the table says so in bold under it");
  // the policy that changes the answer travels with the data
  has(/d\.mbigAsa=MBIG_ASA\[d\.mbigAsa\]\?d\.mbigAsa:"any"/, "the aspirin policy has a default");
  has(/mbigAsa:String\(S\.mbigAsa\|\|"any"\),mbigAsaAt:S\.mbigAsaAt\|\|0/, "it goes into the sync document");
  has(/const mbigAsaAt=Math\.max\(lma,rma\)/, "it merges by stamp like every other synced setting");
  has(/mbigAsa:mbigAsa,mbigAsaAt:mbigAsaAt/, "and comes back out of the merge");
  has(/S\.mbigAsaAt=Date\.now\(\);\s*\n\s*save\(\);markSyncDirty\(\);schedulePush\(\)/,
    "changing it marks the state dirty so the other device gets it");
  // only for the injury it is for
  has(/traumaScoreText\(txt\)&&\/\\b\(\?:\[ac\]\?sdh\|subdural\|edh\|epidural\|contusion/,
    "it only appears for a head injury with blood on the CT");
  txt("Adult blunt TBI with traumatic intracranial haemorrhage only", "and says what it is for");
})();

// ---- v0.0.378: reference tables that survive a phone ----
(function(){
  const has=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" reftbl — "+msg);
  const no=(re,msg)=>report((re.test(source)?"FAIL":"PASS")+" reftbl — "+msg);
  has(/\.rt \.rtr\{display:grid;grid-template-columns:minmax\(104px,36%\) 1fr/,
    "a row is a grid of label and value, not spaces holding columns apart");
  has(/@media\(max-width:480px\)\{\.rt \.rtr\{grid-template-columns:1fr/,
    "and the value drops under its label on a phone");
  has(/\.rtcards\{display:grid;grid-template-columns:repeat\(auto-fit,minmax\(220px,1fr\)\)/,
    "a per-category matrix is cards that reflow: three across on a laptop, one per row on a phone");
  has(/\.prex\{white-space:pre;overflow-x:auto/,
    "text that is genuinely column-aligned scrolls sideways instead of wrapping into nonsense");
  // the ASCII tables are actually gone, not merely restyled
  no(/GCS\s{10,}13\u201315/, "the mBIG criteria are no longer spaced-out text");
  no(/Traynelis I\s{6,}anterior/, "nor the Traynelis table");
  no(/low \u00b7 sensitive \u00b7 stable\s{6,}cEBRT/, "nor the NOMS matrix");
  no(/CCI \u2014 Martinez-del-Campo\s{6,}/, "nor the craniocervical thresholds");
  // and the content survived the conversion
  const t=(str,msg)=>report((source.indexOf(str)>=0?"PASS":"FAIL")+" reftbl — "+msg);
  t("Any EDH is mBIG 3", "the EDH rule is still stated");
  t("bilateral or &gt;3 mm", "the mBIG 3 SAH criterion survived escaping");
  t("separation surgery + SBRT", "the NOMS high/resistant/stable row survived");
  t("\u2265 1.5 mm", "the CCI threshold survived");
  report((/class="rtr"/.test(source)?"PASS":"FAIL")+" reftbl — rows are real markup");
})();

// ---- v0.0.379: the engine stopped reading its own boilerplate back ----
(function(){
  const has=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" cues — "+msg);
  const no=(re,msg)=>report((re.test(source)?"FAIL":"PASS")+" cues — "+msg);
  // 1. word boundaries: "fusion" was matching conFUSION
  has(/function tcIsSpineText\(t\)\{return !carotidText\(t\)&&\/\\b\(\?:spine\|/,
    "the spine cue is anchored on word boundaries");
  no(/facet\|dens\|odontoid\|hangman\|jefferson\|TAL\|PLC\|burst\|lami\|fusion\|tlif/,
    "the unanchored alternation that matched conFUSION, reCORD and DENSe is gone");
  // 2. the operating room is capitalised; "or" is a conjunction
  has(/function orPlanText\(t\)\{/, "an OR plan has its own test");
  has(/\\bto the OR\\b\|\\bOR\\b\(\?!\[a-z\]\)/, "which keeps the case of OR rather than matching \"or\"");
  no(/\{re:\/\\bor\\b\|book\(ed\|ing\)\?\|pre-\?op\|surgery\|operative\/i,n:"OR documentation/,
    "the suggestion no longer fires on the word \"or\"");
  no(/if\(\/pre-\?op\|\\bor\\b\|book\|surgery\|operative\|tumou\?r/,
    "and nor does the labs list");
  // 3. "No AC/AP on chart review" is the commonest way a note names a thinner
  has(/function acOnBoardText\(t\)\{\s*\n\s*return positiveCueText/,
    "anticoagulation is read through the negation-aware helper");
  has(/\{re:acOnBoardText,label:"Anticoagulant\/antiplatelet mentioned/,
    "the flag uses it");
  has(/\{re:acOnBoardText,n:"Anticoagulation on board"/,
    "and so does the suggestion, which had its own copy of the regex");
  has(/if\(acOnBoardText\(t\)\)\{\["last dose","renal function","reversal plan"\]/,
    "a reversal plan is only planned when there is something to reverse");
  // 4. a template prompt is not a finding
  has(/function stripTemplateCues\(s\)\{/, "generated scaffolding is stripped before the cues read it");
  has(/if \(\?:relevant\|applicable\|able\|needed\|indicated\|concern\|cauda\|retention/,
    "so \"PVR if cauda/retention\" cannot be read back as a cauda equina patient");
  has(/\.map\(i=>stripTemplateCues\(/, "and formClinicalText runs everything through it");
  // 5. aSDH and cSDH are how the bleed is actually written
  has(/\\b\[ac\]\?sdh\\b/, "aSDH and cSDH count as SDH");
  no(/\\bsdh\\b/, "the bare form that missed them both is gone");
  // nobody needs a pregnancy test at 78
  has(/function tcCouldBePregnant\(t\)\{/, "a pregnancy test is only suggested where it could apply");
  has(/Number\(age\[1\]\)<11\|\|Number\(age\[1\]\)>55/, "by age");
  has(/\\b\(\?:male\|man\|\\bM\\b\|gentleman\|his\\b\)/, "and by what the note says");
})();

// ---- v0.0.380: PHVD ----
(function(){
  const has=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" phvd — "+msg);
  const txt=(t,msg)=>report((source.indexOf(t)>=0?"PASS":"FAIL")+" phvd — "+msg);
  // the two ELVIS arms, each needing both of its parts
  has(/const lt=d!==null&&d>0&&\(\(ahw!==null&&ahw>6\)\|\|\(tod!==null&&tod>25\)\)/,
    "the low threshold is VI > p97 AND (AHW > 6 OR TOD > 25)");
  has(/const ht=d!==null&&d>4&&ahw!==null&&ahw>10/,
    "the high threshold is VI > p97 + 4 AND AHW > 10");
  has(/const ht=L\.ht\|\|R\.ht, lt=L\.lt\|\|R\.lt/, "either side can trigger either arm");
  // urgency is not a threshold question
  has(/const st=s\.icp==="y"\?"urgent"/, "signs of raised ICP come before any threshold");
  txt("do not wait for a tense fontanelle", "and the card says why they are late in a premature skull");
  // the refusal to invent normative data
  has(/const d=\(p97!==null&&p97>0&&vi!==null\)\?vi-p97:null/,
    "no VI judgement is made without an entered 97th centile");
  txt("No normative VI curve is built in", "and the card says so rather than approximating one");
  txt("an approximated curve would be worse than none", "with the reason");
  has(/if\(p97===null\)missing\.push\("the PMA-specific VI 97th centile"\)/,
    "a missing centile is named, not silently skipped");
  // FOHR
  has(/\(f\+o\)\/\(2\*b\)/, "FOHR is (frontal + occipital) over twice biparietal");
  has(/fohrFlag:fohr!==null&&fohr>=0\.55/, "flagged at 0.55");
  txt("not a standalone indication for surgery", "which is not by itself an indication");
  // what it refuses to do
  txt("not an instruction to tap", "10 mL/kg is shown as a reference volume only");
  txt("Do not treat a CSF protein of 150 or 200 mg/dL as a mandatory criterion",
    "and no CSF laboratory threshold is applied");
  txt("Grade alone does not determine the need for CSF diversion", "grade does not decide diversion");
  txt("thresholds inform the decision; they do not make it", "the summary says what it is");
  // the level I negatives are recorded
  txt("Routine serial LPs to prevent shunting", "the CNS level I recommendations are in the reference");
  txt("recommend against <i>routine repeated</i> LPs", "with the distinction that matters at the bedside");
  // it appears where it belongs
  has(/phvd:phvdSummary/, "Copy produces a line");
  has(/phvd:ns=>\{PHVD_STATE\[ns\]=Object\.assign\(\{\},PHVD_BLANK\)/, "Clear resets it");
  has(/renderPhvdAid\("ref","ref_phvd",true\)/, "it renders in the reference guide");
  has(/renderPhvdAid\("form","f_phvd",false\)/, "and in the consult form");
  has(/function phvdRelevantText\(t\)\{/, "gated on the text being a neonate with intraventricular blood");
  has(/if\(ns!=="ref"&&!force&&!phvdRelevantText\(scoreContextText\(ns\)\)\)\{el\.innerHTML="";return\}/,
    "so it stays out of the way of every other consult");
  // the honest limits
  txt("It is a single time point", "the single-time-point limit is stated");
  txt("That is not built yet", "and the longitudinal tracker is named as not built");
})();

// ---- v0.0.381: the reason a target was set ----
(function(){
  const has=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" why — "+msg);
  const txt=(t,msg)=>report((source.indexOf(t)>=0?"PASS":"FAIL")+" why — "+msg);
  has(/const WHY_RE=\/\\b\(per\|as per\|2\\\/2\|due to\|secondary to\|because of\|i\\\/s\\\/o\|in the setting of/,
    "a reason is read from unambiguous causal leads");
  has(/\{k:"why",l:"rationale"\}/, "and lands in a box called rationale");
  has(/function slotWhyBoxOn\(r,k\)\{/, "which only exists on a row once that row has one");
  has(/if\(slotCustom\(r,kk\)\.some\(f=>f\.k==="why"\)\)return;/, "and is never added twice");
  // where it ends
  has(/\.replace\(\/\\s\+\\b\(\?:requiring\|requires\|require\|getting/,
    "\"per OBGYN requiring cardene\" keeps the reason and drops the separate fact");
  has(/now that\|now\|since\|after\|before\|but\|though\|although\|who\|which\|that\)\\b\[\\s\\S\]\*\$/,
    "and a reason ends at the next clause rather than running on");
  has(/if\(rest\.split\(\/\\s\+\/\)\.length>6\)return "";/, "a phrase too long to be a reason is not one");
  // what it refuses
  txt('"for X" is deliberately not one of them', "\"for\" is not treated as a reason");
  txt("ok for toradol", "because that is a permission, not a reason");
  has(/function slotRowForWhy\(r,clause\)\{[\s\S]{0,200}return verb\?verb\[1\]:"";/,
    "a reason with no row is dropped rather than parked on Neuro plan");
  // how it reads
  has(/said\.slice\(0,i\+av\.length\)\+" \("\+why\+"\)"\+said\.slice\(i\+av\.length\)/,
    "it reads in brackets beside the value it explains \u2014 \"SBP < 130 (per OBGYN), cardene\"");
  has(/r\.slots\[kk\]\.whyAt=anchor/, "so the note records which value the reason followed");
  has(/const i=before\.lastIndexOf\(v\.toLowerCase\(\)\);\s*\n\s*if\(i>pos\)\{pos=i;anchor=f\}/,
    "which is the last one said before it");
  has(/:said\+" \("\+why\+"\)"\)/, "and falls to the end of the line when there is nothing to anchor to");
  has(/if\(why&&!slotSaySame\(said,why\)&&said\.toLowerCase\(\)\.indexOf\(why\.toLowerCase\(\)\)<0\)/,
    "and is not repeated when the line already says it");
  has(/f\.k!=="plan"&&f\.k!=="why"/, "so it is not also listed as an ordinary box");
  has(/if\(had\.toLowerCase\(\)!==why\.toLowerCase\(\)\|\|String\(\(r\.slots&&r\.slots\[kk\]\|\|\{\}\)\.whyAt\|\|""\)!==anchor\)\{/,
    "the afternoon note overwrites the morning reason, like every other value");
  has(/n\+=soFileWhy\(r,t,mode\);/, "and it runs as part of the note pull");
  // the crash a real note caused
  has(/if\(\/\^\\d\+\(\?:\\\.\\d\+\)\?\\s\*%\/\.test\(t\)\)return "drip:hts";/,
    "a drip written as 3% is HTS, not a nameless drug");
  has(/return "drip:"\+\(d\?d\[0\]:t\.replace/, "and a drip with no letters no longer throws");
  has(/return "lab:"\+\(d\?d\[0\]\.toLowerCase\(\)\.replace\(\/\^hb\$\/,"hgb"\):/, "nor does a lab");
  report((/match\(\/\^\[\^\\s0-9@\]\+\/i\)\[0\]/.test(source)?"FAIL":"PASS")+
    " why — the unguarded match that crashed the pull on \"3% HTS\" is gone");
})();

// ---- v0.0.382: a run-on note, consults, and what the afternoon added ----
(function(){
  const has=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" runon — "+msg);
  const txt=(t,msg)=>report((source.indexOf(t)>=0?"PASS":"FAIL")+" runon — "+msg);
  // a sign-out is punctuated with dashes and hashes, not commas
  has(/function slotClauseSplit\(line\)\{/, "a line is split into clauses before anything reads it");
  has(/\.replace\(\/\\s\+\[-\\u2013\\u2014\]\(\?=\[A-Za-z#\]\)\/g," , "\)/,
    "\" -q1 neurochecks\" is a bullet, so it ends the clause before it");
  has(/\.replace\(\/\\s\*#\(\?=\\S\)\/g," , "\)/, "and so is \"#Right brain abscess\"");
  txt('"L4-5", "pre-op" and "SBP 120 - 140" are not',
    "a dash inside a word or between numbers is not a bullet");
  has(/Get\|Continue\|Follow\|Check\|Start\|Stop\|Repeat/,
    "an instruction in capitals with no comma in front of it starts a clause");
  // a label can sit mid-line now, without changing a labelled whole line
  has(/if\(named\)\{n\+=soFileNamed\(r,named,used,filed\);return\}/,
    "a labelled line still keeps the whole line as its value");
  txt("is it worth looking for labels inside it",
    "and only an unlabelled line is searched for labels inside it");
  has(/n\+=soFileNamed\(r,slotLabelSplit\(p\),used,filed\);/,
    "so \"-Imaging: CT brain STAT\" files to Imaging");
  // orders with no verb
  has(/\[\/\\bdvt\\s\*\(\?:ppx\|prophy\\w\*\)\|\\bppx\\b\|prophylax\/i,"ppx"\]/, "DVT prophylaxis names its row");
  has(/\[\/neuro \?checks\?\|\\bq\\d\+\\s\*h\?\\s\*neuro\/i,"neuroplan"\]/, "so does \"q1 neurochecks\"");
  has(/get\\b\|obtain\\b\|order\\b\|repeat\\b\|recheck\\b/, "the imperative counts as a plan lead");
  txt("no \"will\" in front of any of them", "because that is how an instruction is written");
  // a plan that repeats the row
  txt("a plan to continue something the row already records is not news",
    "\"will continue keppra\" is dropped when the row already says keppra");
  has(/if\(head&&slotTextOnBoard\(r,head\)\)plan="";/, "by looking at what the plan is about");
  has(/const PLAN_NOTHING=/, "and \"follow ID final plan\" no longer files the bare word \"plan\"");
  // "in24 hours" was an intake of 24
  has(/\\bin\\s\*\\d\[\\d\.\]\*\\s\*\(\?:l\|ml\|cc\)\\b/, "a volume needs its unit");
  txt("is a deadline, not 24 mL in", "so a deadline is not filed as an I/O");
  // consults
  has(/function soFileConsults\(r,text,mode\)\{/, "a consult is read out of the note");
  has(/const said="consulted"\+\(why\?" for "\+why\[1\]/, "and says the row was consulted, with the reason");
  txt('"vanc per ID" is not a consult', "while a service named in passing is not one");
  has(/if\(!k\)k=slotAddCustomRow\(r,label\);/, "a service with no row of its own gets one");
  // what the afternoon added
  has(/let slotFilingPm=false;/, "the daytime pass is marked while it runs");
  has(/if\(slotFilingPm&&old!==v\)\{r\.slotPm=r\.slotPm\|\|\{\};/, "so a value it changes is recorded as new");
  has(/const wasPm=slotFilingPm;slotFilingPm=\(mode!=="set"\);/, "only the daytime pass, not the baseline");
  has(/function sxMarkPm\(r,k,text\)\{/, "and the card marks those words");
  txt("the sentinels survive escaping", "without cutting into a tag");
  has(/mark\.pmnew\{background:rgba\(255,209,102,\.16\)/, "with a highlight");
  has(/if\(r\.slotPm\)\{r\.slotPm=\{\};stampF\(r,"slotPm"\)\}/, "which Reset \u2713 clears, since they belong to that day");
})();

// ---- v0.0.383: a spine exam records a score per muscle ----
(function(){
  const has=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" spine — "+msg);
  const txt=(t,msg)=>report((source.indexOf(t)>=0?"PASS":"FAIL")+" spine — "+msg);
  has(/const SPINE_UE=\["Delt","Bi","Tri","WE","FF","FA"\];/, "an arm is six muscles");
  has(/const SPINE_LE=\["IP","Quad","AT","EHL","Gastroc"\];/, "a leg is five");
  txt("The header line and the count of scores both come from here",
    "and both the header and the scores are built from that one list");
  has(/function spineSeries\(limb,grade\)\{/, "tapping a grade writes a score per muscle");
  has(/return limb\+": "\+spineMusclesFor\(limb\)\.map\(\(\)=>g\)\.join\("\/"\);/,
    "one per muscle of that limb, so an arm gets six and a leg five");
  has(/\.replace\(\/\\s\*\\\/\\s\*5\\s\*\$\/,""\)/, "written as 4+\/4+\/4+\u2026 rather than 4+\/5\/4+\/5");
  has(/const spine=tcExamMode\(p\)==="spine";/, "only in a spine exam");
  txt("Anywhere else a limb has a single grade", "elsewhere a limb keeps one grade");
  has(/spineSeries\(limb,val==="no movement"\?"0":val\)/, "and \u201cnone\u201d sets every muscle to 0");
  // the duplication that insert had
  has(/if\(mode==="spine"\)return examIntactText\("spine",limbs\);/,
    "an inserted spine exam says the muscle order and the reflexes once");
  report((/"Spine motor order: Delt\/Bi\/Tri\/WE\/FF\/FA \u00b7 IP\/Quad\/AT\/EHL\/Gastroc\\n"\+/.test(source)?"FAIL":"PASS")+
    " spine — the preamble that repeated both lists into the text is gone");
})();

// ---- v0.0.384: a banner that opens the story is not the whole note ----
(function(){
  const has=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" banner — "+msg);
  const txt=(t,msg)=>report((source.indexOf(t)>=0?"PASS":"FAIL")+" banner — "+msg);
  const no=(re,msg)=>report((re.test(source)?"FAIL":"PASS")+" banner — "+msg);
  no(/\(male\|female\|man\|woman\|m\|f\)\\b\)\?\.\*\$\/i;/,
    "the banner no longer runs to the end of the line");
  has(/\(male\|female\|man\|woman\|m\|f\)\\b\)\?\/i;/, "it ends after the age and sex");
  txt("the banner can open the story rather than stand on its own line",
    "so a prose note starting with a name is still read");
  has(/raws\.push\(after\.trim\(\)\?b\[0\]:raw\);/,
    "only the banner is kept as header, and a header on its own line is kept exactly");
  // the history strip that ate the story
  has(/\+p\[0\]\.source\+"\)\[a-z\]\*","gi"\)/,
    "a history term is removed without the clause behind it");
  txt("A history term used to be stripped along with everything after it",
    "which with no comma in the sentence had been the whole story");
  has(/\.replace\(\/\^PMH\\s\+\(\?:including\|includes\|include\|significant for\|notable for\|of\|w\\\/\)\\s\*\/i,""\)/,
    "and the words that introduced it come off the front");
  txt("who told you comes before", "as does who reported it");
  // the problem itself
  has(/if\(!prob&&story\.length\)prob=story\.shift\(\);/,
    "a first sentence that is only history hands the problem to the next one");
  has(/const probLc=prob\.replace\(\/\^\(\[A-Z\]\)\(\[a-z\]\{2,\}\)/,
    "and the problem is not capitalised mid-sentence");
  txt("name keeps its capitals.", "though an acronym keeps its capitals");
  // the duplication
  has(/const onlyLifted=x=>\{/, "a sentence that only restates a lifted history is not story");
  txt("same fact twice; a sentence that is only a history already lifted out",
    "so the one-liner does not say the medication twice");
})();

// ---- v0.0.385: board to rounds carries the exam and the plan ----
(function(){
  const has=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" toRounds — "+msg);
  const txt=(t,msg)=>report((source.indexOf(t)>=0?"PASS":"FAIL")+" toRounds — "+msg);
  has(/function boardFillRoundFromTc\(c,r\)\{/, "a card sent to rounds brings its exam and plan with it");
  txt("Sending a card to rounds was throwing both away",
    "which is what left the rounds card blank");
  has(/if\(part\.exam&&!String\(r\.exam\|\|""\)\.trim\(\)\)\{/,
    "the exam fills an empty exam and never overwrites one already written");
  has(/r\.exam=part\.exam;r\.examAt=sxNow\(\);stampF\(r,"exam"\);/,
    "stamped like any other exam edit, so it survives a sync");
  has(/if\(typeof examHistRecord==="function"\)examHistRecord\(r,part\.exam\);/,
    "and it joins the exam trend");
  has(/if\(cur\.toLowerCase\(\)\.indexOf\(part\.plan\.toLowerCase\(\)\)<0\)\{/,
    "a plan already carried across is not carried again");
  has(/n\+=soRefreshFromText\(r,part\.plan,"set"\)\|\|0/,
    "and the plan is distributed over the sign-out rows");
  txt("drops anything the board already says", "dropping what the board already says");
  // nothing is invented for a card that never went through the text card
  has(/return \{exam:String\(tc\.exam\|\|""\)\.trim\(\),plan:String\(tc\.plan\|\|""\)\.trim\(\)\};/,
    "only what the text card actually holds is carried");
  txt("generated plan is not information carried across", "because a generated plan is invention");
  has(/boardFillRoundFromTc\(c,r\);\n  c\.roundId=r\.id;touch\(c\);/,
    "on both paths that build a rounds record from a card");
  // the seed that read the next line
  has(/cultures\?\\b\[\^\\S\\n\]\*\[:\\-\]\?\[\^\\S\\n\]\*/,
    "a culture result stops at the end of its own line");
  txt("next line as the culture result", "rather than swallowing the line below it");
})();

// ---- v0.0.386: a board card is itself a to-do ----
(function(){
  const has=(re,msg)=>report((re.test(source)?"PASS":"FAIL")+" cardTodo — "+msg);
  const txt=(t,msg)=>report((source.indexOf(t)>=0?"PASS":"FAIL")+" cardTodo — "+msg);
  has(/function boardCardRows\(\)\{/, "an open board card reaches the to-do board");
  txt("A phone call", "a call is a thing to do");
  txt("so is the note still owed on a consult", "and so is a note still owed");
  has(/let pend=null;try\{pend=compactPending\(c\)\}catch\(e\)\{return\}/,
    "the row is whatever the card is waiting on");
  txt("done button acts on, so the two can never disagree",
    "the same thing the card's own done button acts on, so they cannot disagree");
  has(/if\(pend\.kind==="task"\)return;/, "a to-do written on the card is not listed twice");
  has(/if\(c\.type==="TODO"\|\|c\.type==="CHART"\)return;/, "and neither are the lists that are already to-dos");
  has(/if\(!TYPES\[c\.type\]\)return;/, "a bookkeeping record is not work");
  has(/if\(!c\|\|c\.closed\|\|c\.listHidden\)return;/, "a closed card drops off");
  has(/const t=\{t:txt,dueISO:c\.deadlineISO\|\|"",p:undefined\};/,
    "the card's own deadline drives which section it sits in");
  has(/function todoCardDone\(id\)\{/, "ticking it off advances the card");
  has(/if\(typeof rowDone==="function"\)rowDone\(id\);/, "through the card's own done path");
  has(/function todoOpenCard\(id\)\{/, "and the row jumps to the card on the Board");
  has(/\.todoitem\.fromcard\{border-left:2px solid var\(--acc\)\}/,
    "a borrowed row is marked, so it does not read as one typed here");
  has(/\(card\?"":todoAcuityBtn\(row\)\+todoTimerBtn\(row\)\)/,
    "it carries no acuity or timer of its own \u2014 the card already has both");
})();

// ---- v0.0.387: bracing and spine imaging reference ----
(function(){
  const has=(t,msg)=>report((source.indexOf(t)>=0?"PASS":"FAIL")+" brace — "+msg);
  const no=(t,msg)=>report((source.indexOf(t)<0?"PASS":"FAIL")+" brace — "+msg);
  has('id="ref-brace-sec"', "the section is in the reference guide");
  // the three questions it separates
  has("is it mechanically unstable", "it separates instability from compression from immobilisation");
  has("A neurologically intact patient can still have a highly unstable fracture",
    "and says plainly that an intact exam does not mean a stable fracture");
  // what each device is for
  has("Restrict cervical motion while healing", "the Aspen's purpose");
  has("Resists thoracolumbar flexion", "the Jewett's");
  has("Additional immobilisation, particularly lower cervical", "the CTO's");
  // durations
  has("Aspen \u00d7 6\u201312 weeks", "a stable body compression fracture gets a duration");
  has("Odontoid type II", "and type II odontoid is flagged");
  has("significant nonunion risk", "with its nonunion risk named");
  has("Hangman's type I", "and Hangman's type I is in the table");
  // where a collar is not enough
  has("Perched, jumped or locked facets", "the patterns a collar cannot hold are listed");
  has("A collar cannot compensate for complete disruption", "and why");
  // the classifications
  has("SLIC \u2014 subaxial cervical", "SLIC is here for C3\u2013C7");
  has("Rotation/translation 4", "with its morphology points");
  has("Operative favoured", "and what each total means");
  has("TLICS is in this guide as its own calculator", "TLICS points at the calculator rather than repeating it");
  // the imaging questions
  has("does the spine maintain alignment under physiologic loading", "uprights answer one question");
  has("Do not mobilise a potentially grossly unstable", "with the obvious caution");
  has("is there pathological motion between segments", "flex-ex answers another");
  has("&gt; 3.5 mm", "with the classic translation threshold");
  has("&gt; 11\u00b0", "and the angulation one");
  has("Acute flex-ex is generally low yield", "and says when it is not worth getting");
  has("answers a question CT cannot", "MRI is gated on changing management");
  has("Do not delay time-critical decompression", "and never delays a decompression already indicated");
  has("Oedema alone does not establish complete ligamentous disruption",
    "STIR oedema is not by itself a disrupted ligament");
  // the consults
  has("Back pain, new urinary retention, saddle anaesthesia", "the emergencies are spelled out");
  has("Emergent lumbar MRI", "with what to order");
  // provenance and honesty
  has("Greenberg\u2019s Handbook of Neurosurgery, 10th edition", "the source is named");
  has("representative clinical practice, not a single validated protocol",
    "and the durations are not presented as a protocol");
  has("Brown\u2019s own spine service protocols", "with local protocols explicitly unverified");
  has("skin breakdown, dysphagia, pressure injury", "the harms of a long collar are not left out");
  // nothing hotlinked from a third party
  no("openai.com", "no third-party image is hotlinked into the file");
})();
