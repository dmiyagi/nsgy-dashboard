/* Run with node tests/regressions.js; JavaScriptCore may supply `source`. */
const appSource = typeof source === 'string' ? source : require('fs').readFileSync(require('path').join(__dirname, '../index.html'), 'utf8');
new Function(appSource.includes('<script') ? [...appSource.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n') : appSource);
function extract(name) {
  const start=appSource.indexOf('function '+name+'(');
  if(start<0)throw new Error('Missing function: '+name);
  const firstLine=appSource.slice(start,appSource.indexOf('\n',start));
  if(firstLine.trim().endsWith('}'))return firstLine;
  return appSource.slice(start,appSource.indexOf('\n}',start)+2);
}
const names=['savedContentFingerprint','save','compactBoardForStartup','renderReadOnly','normalizeDeletionStamps','parseSyncDocument','mergeState','tombRevive','mergeWorkRecord','mergeExamHist','examTextKey','removePatientWork','workRemoved','mergeFields','mergeNamedList','fieldStamp','mergeWorkArray','mergeDoneList','mergeSxArray','mergeRoundCheckState','chartNextDueMin','applyChartSeenSnooze','toggleAutoTimers','attachBoardTodo','boardVisible','spineMotorParts','examOptionKey','reconcileTaskList','examReplaceFinding','examIntactText','examStructFromText','examGivenFields','examVisibleFields','examDefaultFields','examAllFieldKeys','examFieldKeysForMode','examMotorKeys','examRecord','examTextKey','examHistRecord','examHistForget','examHistRemember','roundExamIntact','roundExamSave','renderExamCards','examGrow','examGrowAll','roundExamBuilderHtml','examPickHtml','examFieldWrap','examInputHtml','examSpineMotorHtml','examGradeHtml','spineExamWarningHtml','examCarryoverText','examPupilParts','examPupilHtml','isDressingRemoval','workflowSet','normalizeDressingChecklist','setChartAutoTimers','soExamFirst','autoTimersDisabled','roundAutoTimersOff','setRoundAutoTimers','handoffNotesRecord','handoffNotesKey','handoffNotesSave'];
const optionConstants=(appSource.match(/const EX_[A-Z_]+_OPTS=[^\n]+/g)||[]).join("\n")+"\n"+(appSource.match(/const EX_GRADES=[^\n]+/)||[""])[0];
const labelConstant=(appSource.match(/const EX_LABELS=[^\n]+/)||[""])[0];
const setup=`
const SPINE_UE=["Delt","Bi","Tri","WE","FF","FA"],SPINE_LE=["IP","Quad","AT","EHL","Gastroc"];
const spineMusclesFor=l=>/ue$/i.test(String(l||""))?SPINE_UE:SPINE_LE;
${optionConstants}
${labelConstant}
const assert=(value,message)=>{if(!value)throw new Error(message)};
const workKey=t=>String(t||'').trim().toLowerCase(),wasDone=(o,t)=>(o.doneKeys||[]).includes(workKey(t));
let BOARD_AUTO_TIMERS_OFF=false,startupCompactBoard=true;
let S={tombFormat:2,consults:[],rounds:[],formerWounds:[]};
let writes=0,pushes=0,dirty=false,syncApplying=false,lastSaved=JSON.stringify(S);
const localStorage={setItem(){writes++}};const LS='local';
const markSyncDirty=()=>{dirty=true},schedulePush=()=>{pushes++};
const esc=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const examExpand=t=>({aox3:"AOx3",perrl:"PERRL",eomi:"EOMI",mae:"MAE x4",silt:"SILT","bue no drift":"BUE, no drift","rue + drift":"RUE, +drift","lue + drift":"LUE, +drift"}[t]||t);
const editedExamInputs=new Set();const autosave=()=>{};
const document={getElementById:()=>null},sxNow=()=>Date.now(),stampF=(r,k)=>{r.fAt=r.fAt||{};r.fAt[k]=Date.now()};
const touch=c=>c.updatedAt=Date.now(),render=()=>{},renderRounds=()=>{},renderCal=()=>{},showToast=()=>{},resetReviewClock=()=>{};
const nowMin=()=>600,chartSeenFollowupISO=()=> '2026-10-05T12:00:00Z';
const TOMB_KEEP_MS=45*24*3600*1000;
const TYPES={PROC:{},PCON:{},CONSULT:{}},TYPE_WF={PROC:[['staff','Tell nursing'],['consent','Consent']]},WF_ITEMS=[];
const effectivelyDone=(o,t)=>!!t.done;
const MERGE_FIELDS=['note','exam','plan','loc','prob','raw','morningNotes','daytimeNotes'];
`;
const checks=`
// Opening/compacting a device must never queue a write.
S.consults=[{id:'1',note:'old',updatedAt:100,collapsed:false}];lastSaved=JSON.stringify(S);
S.consults[0].collapsed=true;save();assert(!dirty&&pushes===0,'Compact view queued a remote write');
renderReadOnly(()=>{S.consults[0].reviewDueISO='generated';S.consults[0].collapsed=false});
assert(!dirty,'Rendering marked the device dirty');
S.consults[0].note='edited';S.consults[0].updatedAt=200;save();assert(dirty&&pushes===1,'Actual edit was not queued');
// A failed local write must remain eligible for retry rather than becoming the saved baseline.
const beforeFailure=lastSaved,originalWrite=localStorage.setItem;
S.consults[0].note='retry after storage failure';localStorage.setItem=()=>{throw new Error('storage full')};
try{save()}catch(e){}
assert(lastSaved===beforeFailure,'Failed storage write was recorded as saved');
localStorage.setItem=originalWrite;save();assert(lastSaved===JSON.stringify(S),'Local save retry failed');
// Field timestamps are compared BEFORE either device stamps are merged.
let field=mergeFields({updatedAt:900,note:'old',fAt:{note:100}},{updatedAt:800,note:'new',fAt:{note:800}});
assert(field.note==='new','Stale iOS field beat newer desktop field');
field=mergeFields({updatedAt:900,note:'',fAt:{note:900}},{updatedAt:800,note:'old',fAt:{note:800}});
assert(field.note==='','Older device refilled a cleared field');
field=mergeFields({updatedAt:100,note:'old',fAt:{note:100}},{updatedAt:900,note:'',fAt:{note:900}});
assert(field.note==='','Newer cleared field did not propagate');
// A record-level updatedAt is not a stamp on a field: a device that touched the
// card after my edit, without editing this field, must not bring its copy back.
field=mergeFields({updatedAt:100,note:'typed just now',fAt:{note:900}},{updatedAt:1000,note:'their stale copy'});
assert(field.note==='typed just now','An unstamped stale field overwrote a stamped edit');
let slotM=mergeFields({updatedAt:100,slots:{na:{goal:'EuNa'}},slotAt:{'na.goal':900}},{updatedAt:1000,slots:{na:{goal:'stale'}}});
assert(slotM.slots.na.goal==='EuNa','An unstamped stale box overwrote a stamped box');
slotM=mergeFields({updatedAt:100,slots:{na:{goal:'EuNa'}},slotAt:{'na.goal':900}},{updatedAt:1000,slots:{na:{goal:'really newer'}},slotAt:{'na.goal':950}});
assert(slotM.slots.na.goal==='really newer','A genuinely newer box edit was ignored');
slotM=mergeFields({updatedAt:100,slots:{},slotAt:{}},{updatedAt:90,slots:{bp:{goal:'SBP<160'}}});
assert(slotM.slots.bp&&slotM.slots.bp.goal==='SBP<160','A box only the other side has did not arrive');
let soM=mergeFields({updatedAt:100,so:{'Neuro plan':'q1h checks'},soAt:{'Neuro plan':900}},{updatedAt:1000,so:{'Neuro plan':'stale'}});
assert(soM.so['Neuro plan']==='q1h checks','An unstamped stale template field overwrote a stamped one');
// ...and that must not depend on which record the merge happens to start from:
// the device that merely opened the card last used to win every field on it.
const mineRec=()=>({id:'r1',created:1,updatedAt:100,exam:'my new exam',examAt:900,fAt:{exam:900,note:900},note:'my notes',
  so:{'Neuro plan':'my plan'},soAt:{'Neuro plan':900},slots:{na:{goal:'my goal'}},slotAt:{'na.goal':900},steps:[],tasks:[]});
const touchedRec=()=>({id:'r1',created:1,updatedAt:5000,exam:'their old exam',note:'their old note',
  so:{'Neuro plan':'their old plan'},slots:{na:{goal:'their old goal'}},steps:[],tasks:[]});
[[touchedRec(),mineRec(),'their record merged first'],[mineRec(),touchedRec(),'my record merged first']].forEach(([a,b,how])=>{
  const m=mergeWorkRecord(a,b);
  assert(m.exam==='my new exam','Exam lost to a card that was only opened ('+how+')');
  assert(m.note==='my notes','Note lost to a card that was only opened ('+how+')');
  assert(m.so['Neuro plan']==='my plan','Template field lost to a card that was only opened ('+how+')');
  assert(m.slots.na.goal==='my goal','Box lost to a card that was only opened ('+how+')');
});
// a genuinely newer edit on the other device still wins, whichever way round
const realEdit=()=>{const t=touchedRec();t.fAt={exam:9000,note:9000};t.examAt=9000;t.soAt={'Neuro plan':9000};t.slotAt={'na.goal':9000};return t};
[[mineRec(),realEdit()],[realEdit(),mineRec()]].forEach(pairRec=>{
  const m=mergeWorkRecord(pairRec[0],pairRec[1]);
  assert(m.exam==='their old exam'&&m.note==='their old note'&&m.so['Neuro plan']==='their old plan'&&m.slots.na.goal==='their old goal',
    'A genuinely newer edit on the other device was dropped');
});
// work this device holds is never discarded for the remote copy
const localOnly={tombFormat:2,consults:[],formerWounds:[],tomb:{},day:{date:'',checks:{}},
  rounds:[{id:'r1',created:1,updatedAt:100,fAt:{note:900},note:'typed here today',steps:[],tasks:[]},
          {id:'r2',created:2,updatedAt:100,fAt:{note:900},note:'a card the gist never saw',steps:[],tasks:[]}]};
const remoteOld={tombFormat:2,consults:[],formerWounds:[],tomb:{},day:{date:'',checks:{}},
  rounds:[{id:'r1',created:1,updatedAt:5000,note:'',steps:[],tasks:[]}]};
const pulled=mergeState(JSON.parse(JSON.stringify(localOnly)),JSON.parse(JSON.stringify(remoteOld)));
assert((pulled.rounds.find(r=>r.id==='r1')||{}).note==='typed here today','A pull wiped a note this device had typed');
assert(!!pulled.rounds.find(r=>r.id==='r2'),'A pull removed a card the gist had never seen');
const remoteDeleted=JSON.parse(JSON.stringify(remoteOld));remoteDeleted.tomb={r2:Date.now()-1000};
assert(!mergeState(JSON.parse(JSON.stringify(localOnly)),remoteDeleted).rounds.find(r=>r.id==='r2'),'A card deleted on the other device came back');
soM=mergeFields({updatedAt:100,so:{'Neuro plan':'q1h checks'},soAt:{'Neuro plan':900}},{updatedAt:1000,so:{'Neuro plan':'newer'},soAt:{'Neuro plan':950}});
assert(soM.so['Neuro plan']==='newer','A genuinely newer template edit was ignored');
let legacyPair=mergeFields({updatedAt:100,note:'mine',slots:{na:{goal:'mine'}}},{updatedAt:900,note:'theirs',slots:{na:{goal:'theirs'}}});
assert(legacyPair.note==='theirs'&&legacyPair.slots.na.goal==='theirs','Records with no stamps stopped merging on record time');
const now=Date.now();
const remote={tombFormat:2,consults:[{id:'p',updatedAt:now,note:'desktop new'}],rounds:[],tomb:{}};
const local={tombFormat:2,consults:[{id:'p',updatedAt:now-100,note:'iOS old'}],rounds:[],tomb:{}};
assert(mergeState(local,remote).consults[0].note==='desktop new','Newest record lost');
assert(remote.consults[0].note==='desktop new','Merge mutated the fetched remote baseline');
assert(mergeState({...local,tomb:{p:now-50}},remote).consults.length===1,'Old deletion wiped a newer edit');
assert(mergeState(local,{...remote,tomb:{p:now+1}}).consults.length===0,'New deletion lost');
const legacy={tomb:{p:now+7*24*3600*1000}};normalizeDeletionStamps(legacy);assert(legacy.tomb.p===now,'Legacy deletion timestamp migration');
let rejected=false;try{parseSyncDocument('{"broken":true}')}catch(e){rejected=true}assert(rejected,'Invalid remote data accepted');
// Per-card auto switches stop automatic chart timing, preserve manual dates.
const c={id:'chart',type:'CHART',worry:true,wf:{},snoozeISO:'manual',tasks:[]};S.consults=[c];
toggleAutoTimers(c.id);assert(c.autoTimersOff&&chartNextDueMin(c)===null,'Chart auto-off ignored');
applyChartSeenSnooze(c,'wseen1',true);assert(c.snoozeISO==='manual','Auto-off changed manual date');
toggleAutoTimers(c.id);assert(!c.autoTimersOff&&chartNextDueMin(c)===480,'Chart auto-on ignored');
applyChartSeenSnooze(c,'wseen1',true);assert(c.autoChartSnoozeISO===c.snoozeISO,'Auto snooze not tracked');
toggleAutoTimers(c.id);assert(c.snoozeISO===null,'Auto snooze retained after switching off');
BOARD_AUTO_TIMERS_OFF=true;assert(chartNextDueMin(c)===null,'Chart ignored shared global timer switch');BOARD_AUTO_TIMERS_OFF=false;
// General to-dos may attach and detach without losing their content.
S.rounds=[{id:'r1',label:'NCCU12 Wu',team:'BLUE'}];
const todo={type:'TODO',prob:'Print lists',tasks:[{t:'Print lists',done:false,dueISO:'2026-10-05'}]};
attachBoardTodo(todo,'');assert(todo.loc===''&&boardVisible(todo),'Unattached to-do missing from board');
attachBoardTodo(todo,'round:r1');assert(todo.roundId==='r1'&&todo.loc==='NCCU12 Wu','Patient attachment failed');
attachBoardTodo(todo,'');assert(!todo.roundId&&todo.tasks[0].dueISO==='2026-10-05','Detaching lost task data');
assert(spineMotorParts('4+/5',6).every(x=>x==='4+'),'Upper fraction shorthand');
assert(spineMotorParts('5/4/3/2/1',5).length===5,'Lower motor count');
assert(examOptionKey('withdraws')===examOptionKey('withdraw'),'Exam variant match');
const task={t:'scan',done:true,dueISO:'kept'};assert(reconcileTaskList({tasks:[task]},['call'])[0]===task,'Refresh lost saved task');
const sample='eyes closed\\nOx0 in Portuguese with son\\nPERRL\\nBUE squeeze hands to command\\nBLE wiggle toes to command';
const parsed=examStructFromText(sample);
assert(parsed.ox==='Ox0 in Portuguese with son','Orientation context was lost');
const fields=examGivenFields(parsed);
assert(fields.includes('ox')&&fields.includes('pup')&&fields.includes('bue')&&!fields.includes('corneal'),'Absent findings were added');
const defs=Object.fromEntries(examAllFieldKeys().map(k=>[k,1]));
assert(examVisibleFields({exam:sample},'basic',defs).length===fields.length,'Editor did not prioritize given findings');
assert(examVisibleFields({exam:sample,examFieldsCustom:true,examFieldLayout:'custom',examFields:[]},'basic',defs).length===0,'Removing every field restored defaults');
assert(examDefaultFields('pediatric','bilateral').includes('mental'),'Missing pediatric base');
assert(examDefaultFields('spine','bilateral').includes('bueSp'),'Missing bilateral spine base');
assert(examDefaultFields('intubated','unilateral').includes('rue'),'Missing unilateral intubated base');
assert(examCarryoverText('BUE 4/5\\nDysarthria',['BUE 5/5'])==='Dysarthria','Edited strength retained a contradictory old value');
const editor=roundExamBuilderHtml({id:'patient',exam:sample},sample);
assert(editor.includes('ex_ox_patient')&&!editor.includes('id="ex_corneal_patient"'),'Builder added absent fields');
const consult={id:'consult',type:'CONSULT',exam:sample,examMode:'basic'};S.consults.push(consult);
roundExamIntact(consult.id);
assert(consult.exam==='AOx3\\nPERRL\\nEOMI\\nBUE 5/5\\nBLE 5/5','Consult intact shortcut');
assert(consult.examHist.some(h=>h.text===sample),'Intact shortcut lost previous exam');
// An unchanged exam only re-times the newest trend entry.
const trend={id:'trend',examHist:[]};
assert(examHistRecord(trend,'AOx3  PERRL',1000)===true,'First exam was not logged');
assert(examHistRecord(trend,'AOx3 PERRL',2000)===false,'Identical exam added a second entry');
assert(trend.examHist.length===1&&trend.examHist[0].ts===2000,'Identical exam did not re-time the entry');
assert(examHistRecord(trend,'AOx3 PERRL',1500)===false||trend.examHist[0].ts===2000,'Older reading moved the time backwards');
assert(examHistRecord(trend,'Drowsy',3000)===true,'Changed exam was not logged');
assert(trend.examHist.length===2&&trend.examHist[1].text==='Drowsy','Changed exam replaced instead of appending');
assert(examHistRecord(trend,'AOx3 PERRL',4000)===true,'Exam that changed back was not logged again');
assert(examHistRecord(trend,'',5000)===false&&trend.examHist.length===3,'Blank exam was logged');
examHistRecord(trend,'Follows commands',6000);
assert(trend.examHist.length===3&&trend.examHist[0].text==='Drowsy','Trend did not stay at the last three');
assert(examGivenFields(examStructFromText(consult.exam)).includes('eomi'),'EOMI did not populate dropdown');
const spineIntact=examIntactText('spine','unilateral').split('\\n');
assert(spineIntact[0]==='Delt/Bi/Tri/WE/FF/FA'&&spineIntact[3]==='IP/Quad/AT/EHL/Gastroc','Intact spine muscle headers');
assert(spineIntact.filter(l=>/: /.test(l)).map(l=>l.split(': ')[1].split('/').length).join(',')==='6,6,5,5','Intact spine motor counts');
assert(spineIntact.slice(-2).join(',')==='no hoffmans,no clonus','Intact spine reflex lines');
const pupil=examStructFromText('PERRL · R pupil 3 mm');
assert(pupil.pupilR==='3'&&pupil.pupilL===''&&pupil.pup==='PERRL','Optional right-only pupil size');
assert(examStructFromText('R 5/5/5/5/5/5').pupilR==='','Spine motor grade became a pupil size');
const oldPupils=examStructFromText('R 3 brisk, L 4 reactive');
assert(examPupilParts(oldPupils).finding==='R brisk, L reactive','Old pupil sizes stayed in dropdown');
const pupilHtml=examPupilHtml('p',oldPupils);
assert(pupilHtml.includes('ex_pupR_p')&&pupilHtml.includes('ex_pupL_p'),'Missing independent pupil boxes');
const dressing={type:'PROC',prob:'remove drssg',wf:{},steps:[{t:'Rm dssg',done:true},{t:'Tell the staff thread (nurse + charge + covering APP)',done:false}],tasks:[{t:'Gauze',done:false}]};
normalizeDressingChecklist(dressing);
assert(workflowSet(dressing).map(x=>x[0]).join(',')==='supplies,doproc,handoff','Dressing checklist was not simplified');
assert(dressing.steps.length===0&&dressing.tasks.length===0&&dressing.wf.doproc&&dressing.procLegacyWork.length===3,'Legacy dressing work was lost or still required');
assert(!isDressingRemoval({type:'PROC',prob:'place EVD'}),'Other procedures were simplified');
assert(!EX_MOTOR_OPTS.some(x=>/^[0-5][+-]?$/.test(x)),'Single-digit motor options remained');
assert(EX_MOTOR_OPTS.includes('FC antigravity')&&EX_MOTOR_OPTS.includes('spont antigravity'),'Missing antigravity options');
assert(examOptionKey('4+')===examOptionKey('4+/5'),'Legacy short grade did not match full grade');
S.consults=[{id:'a',type:'CHART',autoTimersOff:false,snoozeISO:'auto',autoChartSnoozeISO:'auto'},{id:'b',type:'CHART',autoTimersOff:true,snoozeISO:'manual'},{id:'c',type:'CONSULT',autoTimersOff:false},{id:'d',type:'CHART',closed:true,autoTimersOff:false}];
setChartAutoTimers(true);assert(S.consults[0].autoTimersOff&&S.consults[1].autoTimersOff&&S.consults[0].snoozeISO===null&&S.consults[1].snoozeISO==='manual','Bulk off failed or cleared a manual date');
assert(!S.consults[2].autoTimersOff&&!S.consults[3].autoTimersOff,'Bulk chart toggle changed other cards');
setChartAutoTimers(false);assert(!S.consults[0].autoTimersOff&&!S.consults[1].autoTimersOff,'Bulk chart on failed');
setRoundAutoTimers(true);
assert(roundAutoTimersOff()&&autoTimersDisabled({type:'CHART'})&&autoTimersDisabled({type:'CONSULT',roundId:'round-1'}),'Rounds timer setting did not cover new or linked cards');
assert(!autoTimersDisabled({type:'CONSULT'}),'Rounds toggle affected unrelated board consults');
setRoundAutoTimers(false);
assert(!roundAutoTimersOff()&&!autoTimersDisabled(S.consults[0]),'Rounds timers could not be reenabled');
assert(S.consults[1].snoozeISO==='manual','Rounds timer toggle cleared a manually scheduled date');
assert(soExamFirst(['Events','One-liner','Labs','Exam','One-liner 2']).join('|')==='One-liner|One-liner 2|Exam|Events|Labs','Exam was not immediately after the one-liner');
handoffNotesSave('morning',{value:'NCCU12 Wu morning updates'});handoffNotesSave('daytime',{value:'NCCU12 Wu afternoon updates'});
const handoff=handoffNotesRecord();assert(handoff.morningNotes.includes('morning')&&handoff.daytimeNotes.includes('afternoon')&&!boardVisible(handoff),'Sign-out notes were not saved separately');
const mergedNotes=mergeFields({updatedAt:500,morningNotes:'old',daytimeNotes:'day new',fAt:{morningNotes:100,daytimeNotes:500}},{updatedAt:400,morningNotes:'morning new',daytimeNotes:'old day',fAt:{morningNotes:400,daytimeNotes:200}});
assert(mergedNotes.morningNotes==='morning new'&&mergedNotes.daytimeNotes==='day new','Independent handoff note edits were lost');
assert(mergeDoneList({tasks:[{t:'Fresh task',done:false}]},{tasks:[]}).length===0,'Untouched task auto-completed during sync');
assert(mergeDoneList({tasks:[{t:'Fresh task',done:false,undoneAt:20}]},{tasks:[{t:'Fresh task',done:true,doneAt:10}]}).length===0,'Older completion overrode Undo');
assert(mergeDoneList({tasks:[{t:'Fresh task',done:true,doneAt:30}]},{tasks:[{t:'Fresh task',done:false,undoneAt:20}]}).length===1,'Real completion was lost');
const updatedExam=examReplaceFinding('AOx1, PERRV, EOMI\\nRUE 4/5, LUE 5/5\\nPain limited','aox3');
assert(updatedExam.includes('AOx3')&&!updatedExam.includes('AOx1')&&updatedExam.includes('Pain limited')&&updatedExam.includes('RUE 4/5'),'Orientation was appended or unrelated exam was lost');
assert(examReplaceFinding(updatedExam,'perrl').includes('PERRL')&&!examReplaceFinding(updatedExam,'perrl').includes('PERRV'),'Pupil chip did not replace old finding');
assert(examReplaceFinding('BUE, no drift\\nSILT','rue + drift').includes('RUE, +drift')&&!examReplaceFinding('BUE, no drift','rue + drift').includes('no drift'),'Drift chip retained conflicting finding');
assert(examReplaceFinding('AOx3','aox3')==='AOx3','Repeated chip duplicated a finding');
const pending={id:'delete-test',tasks:[{t:'Review MRI',done:false}],steps:[]};
const staleTask=JSON.parse(JSON.stringify(pending));S.consults=[pending];S.rounds=[];
removePatientWork(pending,'Review MRI');
for(const pair of [[pending,staleTask],[staleTask,pending]]){
 const mergedTask=mergeWorkRecord(JSON.parse(JSON.stringify(pair[0])),JSON.parse(JSON.stringify(pair[1])));
 assert(mergedTask.tasks.length===0,'Deleted task returned from stale device');
 assert(reconcileTaskList(mergedTask,['Review MRI']).length===0,'Deleted task returned from generated list');
}
const reopened=JSON.parse(JSON.stringify(pending));reopened.workRestored={'review mri':pending.workDeleted['review mri']+1};reopened.tasks=[{t:'Review MRI',done:false}];
assert(mergeWorkRecord(reopened,JSON.parse(JSON.stringify(pending))).tasks.length===1,'Explicitly recreated task was deleted');
S.consults=[{id:'session-card',collapsed:false}];S.rounds=[{id:'session-round',collapsed:false}];startupCompactBoard=true;
compactBoardForStartup();assert(S.consults[0].collapsed&&S.rounds[0].collapsed&&!startupCompactBoard,'New session did not compact once');
S.consults[0].collapsed=false;S.rounds[0].collapsed=false;compactBoardForStartup();
assert(!S.consults[0].collapsed&&!S.rounds[0].collapsed,'Later refresh collapsed open cards');
// A card taken out of the trash must beat the tombstone that buried it, even
// when the device that deleted it had a clock minutes ahead. Comparing
// timestamps alone silently re-deleted the card on the next sync.
const TT=Date.now(),SKEW=90000;
const mkCard=(id,at)=>({id:id,type:'CONSULT',loc:'EDB27 Gar',created:at,updatedAt:at,steps:[],tasks:[],doneKeys:[]});
const mkDoc=o=>Object.assign({tombFormat:2,consults:[],rounds:[],formerWounds:[],tomb:{},tombClear:{},day:{date:'',checks:{}}},o);
S.tomb={t1:TT};S.tombClear={};
const revived=tombRevive('t1');
assert(revived>TT,'a revival does not outrank the tombstone it undoes');
assert(S.tomb.t1===undefined,'reviving a card left its tombstone in place');
const back=mergeState(mkDoc({consults:[mkCard('t1',TT-SKEW-10000)],tombClear:{t1:revived}}),mkDoc({tomb:{t1:TT}}));
assert(back.consults.length===1,'a restored card is deleted again by the other device');
assert(back.tomb.t1===undefined,'the cancelled tombstone is still being carried');
assert(back.tombClear.t1===revived,'the revival does not travel to the other device');
// deleting still deletes — before and after a revival
assert(mergeState(mkDoc({consults:[mkCard('d1',TT)],tomb:{d1:TT+1}}),mkDoc({})).consults.length===0,'a deleted card came back');
assert(mergeState(mkDoc({consults:[mkCard('t1',TT)],tombClear:{t1:TT},tomb:{t1:TT+9999}}),mkDoc({})).consults.length===0,'a card deleted after being restored came back');
// a device still on the old document format is unaffected
assert(mergeState(mkDoc({consults:[mkCard('l2',TT)]}),{tombFormat:2,consults:[],tomb:{l2:TT+1},day:{date:'',checks:{}}}).consults.length===0,'an old-format delete stopped working');
// revivals are pruned on the same clock as tombstones
assert(mergeState(mkDoc({consults:[mkCard('o1',TT)],tombClear:{o1:TT-50*24*3600*1000}}),mkDoc({})).tombClear.o1===undefined,'old revivals grow without bound');
return 'Regression checks PASS';
`;
const result=new Function(setup+names.map(extract).join('\n')+checks)();
if(typeof console!=='undefined')console.log(result);
if(typeof report==='function')report(result);
result;

// Sorting notes must preserve the clinical record and create tasks only for follow-ups.
const handoffSetup=`
let S={consults:[],rounds:[{id:'existing',label:'NCCU12 Wu',raw:'Original diagnosis',exam:'Original exam',steps:[],listMode:'wound',woundListed:true}]};
let nextId=0,boardTasks=[],explicitWrites=0;const flushAutosave=()=>{explicitWrites++};
const inputs={handoff_morning:{value:'NCCU12 Wu\\n\\tBaseline weakness'},handoff_daytime:{value:'NCCU12 Wu\\n\\tStrength improved'},handoff_followup:{value:'NCCU12 Wu\\n\\tReview MRI\\nB707 Li\\n\\tCheck sodium'}};
const document={getElementById:id=>inputs[id]};
const roundBedFromText=t=>(t.match(/^(NCCU[0-9]+|B[0-9]+)/)||[])[0],last3FromText=()=>'';
const roundLabel=t=>t.split(/\\s+/).slice(0,2).join(' ');
const findRoundLike=label=>S.rounds.find(r=>r.label===label);
const uid=()=>String(++nextId),normalizeRoundTags=x=>x,roundTags=()=>[],teamFromText=()=>'',attgFromText=()=>'',detectTmpl=()=> 'floor';
const esc=t=>String(t||'');
const workKey=t=>t.trim().toLowerCase(),wasDone=(r,t)=>false;
const stampF=(r,k)=>{r.fAt=r.fAt||{};r.fAt[k]=Date.now()},touch=r=>{r.updatedAt=Date.now()};
const syncRoundTodosToBoard=(r,lines)=>boardTasks.push(...lines),renderRounds=()=>{},save=()=>{},autosave=()=>{},showToast=()=>{};
const todayStr=()=>'2026-10-12',sxNow=()=>Date.now(),renderNccu=()=>{},findAny=id=>S.rounds.find(r=>r.id===id)||null,findAnyPt=id=>findAny(id);
let soNotesBatch=false;const fieldStamp=(r,k)=>(r.fAt&&r.fAt[k])||r.updatedAt||0;
// the word-diff engine itself is covered by so-board.js / so-change-reset.js
const nccuDiffParts=(a,b)=>[{t:String(b||""),s:"add"}];
const nccuTokenHtml=(t,mark)=>mark?'<mark class="chg">'+esc(t)+'</mark>':esc(t);
const sxAll=r=>r.sx||[],sxHasContent=r=>!!(r.sx&&r.sx.length);
const routeDaytimeUpdate=()=>{};
const slotKeyForLabel=()=>'',slotAddCustomRow=()=>'',slotDef=()=>null,slotFieldForText=()=>'cur';
${appSource.match(/const SO_LABEL_ALIAS=\[[\s\S]*?\n\];/)[0]}
const SLOT_SEED=[{k:'drain',f:'goal',re:/\\b(evd\\s*(?:at|@)\\s*[-\\d]+)/i}];
const slotVal=(r,k,f)=>((r.slots||{})[k]||{})[f]||'';
// this suite is about sorting notes, not about filing plans or de-duplicating
// a row; those are covered in so-board.js
let slotFilingPm=false;
const slotClauseSplit=l=>String(l||"").split(/\s*[,;.]\s*/);
const soFilePlans=()=>0,soFileWhy=()=>0,soFileConsults=()=>0,soFileRemovals=()=>0,slotVisibleFields=()=>[],slotRowSaysAlready=()=>false,slotSaySame=()=>false;
const slotUpdate=(r,k,f,v)=>{r.slots=r.slots||{};r.slots[k]=r.slots[k]||{};r.slots[k][f]=v};
`;
const handoffChecks=`
S.rounds[0].collapsed=false;sortHandoffNotes('morning');sortHandoffNotes('daytime');
if(S.rounds[0].collapsed)throw new Error('Sorting notes collapsed an open card');
const patient=S.rounds[0];
if(patient.raw!=='Original diagnosis'||patient.exam!=='Original exam'||patient.steps.length)throw new Error('Notes changed clinical data or became tasks');
if(!patient.morningNotes.includes('Baseline weakness')||!patient.daytimeNotes.includes('Strength improved'))throw new Error('Baseline and new information were not separated');
if(patient.listMode!=='rounds'||!patient.woundListed)throw new Error('Sorting did not add to rounds while retaining wound membership');
sortHandoffNotes('followup');patient.steps[0].done=true;sortHandoffNotes('followup');sortHandoffNotes('morning');
if(S.rounds.length!==2||patient.steps.length!==1||!patient.steps[0].done||boardTasks.length!==2)throw new Error('Repeated sorting duplicated patients/tasks or reset completion');
if(patient.morningNotes.split('Baseline weakness').length!==2)throw new Error('Repeated sorting duplicated notes');
patientHandoffNotesSave('existing','daytime',{value:'Edited new information'});
if(patient.daytimeNotes!=='Edited new information'||!patient.fAt.daytimeNotes)throw new Error('Per-patient note edit was not saved');
patient.note='Legacy free-form note';patient.previousDayNotes='Yesterday update';
const notesHtml=patientHandoffNotesHtml(patient);
if(notesHtml.includes('<details')||notesHtml.split('<textarea').length!==4||notesHtml.indexOf('Afternoon rounds')>notesHtml.indexOf('Morning rounds'))throw new Error('Notes are not open or afternoon-first');
if(notesHtml.indexOf('Previous day notes')<notesHtml.indexOf('Morning rounds'))throw new Error('Previous day notes are not last');
if(!previousDayNotesText(patient).includes('Legacy free-form note')||!previousDayNotesText(patient).includes('Yesterday update'))throw new Error('Existing notes were lost');
patientHandoffNotesSave('existing','previous',{value:'Yesterday update and retained legacy note'});
if(patient.previousDayNotes!=='Yesterday update and retained legacy note'||patient.note!==''||!patient.fAt.previousDayNotes||!patient.fAt.note)throw new Error('Previous notes did not save with independent stamps');
const noteInputs=[{dataset:{noteKind:'daytime'},value:'Afternoon explicit'},{dataset:{noteKind:'morning'},value:'Morning explicit'},{dataset:{noteKind:'previous'},value:'Previous explicit'}];
patientHandoffNotesSaveNow('existing',{closest:()=>({querySelectorAll:()=>noteInputs})});
if(explicitWrites!==1||patient.daytimeNotes!=='Afternoon explicit'||patient.morningNotes!=='Morning explicit'||patient.previousDayNotes!=='Previous explicit')throw new Error('Explicit save did not persist all three patient note areas');
return 'Handoff sorting checks PASS';
`;
const handoffResult=new Function(handoffSetup+['parseBlocks','handoffNotesKey','handoffNotesRecord','handoffNotesSave','sortHandoffNotes','soRollDay','soRestoreDay','lastMatch','seedValue','seedMergeValue','slotSeedApply','soFileLabelledLines','slotLabelSplit','slotAliasFor','soRefreshFromText','soRefreshFromBaseline','soRefreshFromDaytime','patientHandoffNotesRefresh','patientHandoffNotesSave','patientHandoffNotesSaveNow','previousDayNotesText','sameDayAs','roundBaselineStamp','roundBaselineFresh','roundOutdatedBits','roundBaselineDiffHtml','patientHandoffNotesHtml'].map(extract).join('\n')+handoffChecks)();
if(typeof console!=='undefined')console.log(handoffResult);
if(typeof report==='function')report(handoffResult);

const simpleSignoutCheck=new Function(`
const calls=[],input={value:'- MRI reviewed\\n\\n• Check sodium',focus(){}};
const document={getElementById:id=>id.startsWith('sxkind_')?{value:'loop'}:input};
const sxAdd=(id,t,role)=>{calls.push({id,t,role});return {t,role}};
const renderNccu=()=>{},renderRounds=()=>{},flushAutosave=()=>{},showToast=()=>{};
${extract('sxAddFromInput')}
sxAddFromInput('prefix-patient','patient');
if(calls.length!==2||calls[0].t!=='MRI reviewed'||calls[1].t!=='Check sodium'||calls.some(x=>x.id!=='patient'||x.role!=='loop')||input.value!=='')throw new Error('Multiline sign-out input was not separated or assigned correctly');
return 'Simple sign-out entry checks PASS';
`)();
if(typeof console!=='undefined')console.log(simpleSignoutCheck);
if(typeof report==='function')report(simpleSignoutCheck);

const signoutReliabilitySetup=`
let clock=100,undo=null;const r={id:'patient',sx:[{id:'line',t:'old',ts:10,day:'today'}]};
const findAny=()=>r,findAnyPt=()=>r,sxNow=()=>++clock;
const syncLinkedSo=()=>{},renderNccu=()=>{},flushAutosave=()=>{},autosave=()=>{};
const showToast=(text,callback)=>{undo=callback};
const workKey=t=>String(t||'').trim().toLowerCase();
`;
const signoutReliabilityChecks=`
const stale=JSON.parse(JSON.stringify(r));
sxEdit('patient','line',{value:'new information'});
for(const pair of [[r,stale],[stale,r]]){
 const merged=mergeSxArray(pair[0].sx,pair[1].sx,pair[0],pair[1]);
 if(merged[0].t!=='new information')throw new Error('Stale sign-out line overwrote an edit');
}
sxRemove('patient','line');
if(sxActive(r).length)throw new Error('Dropped line remained visible');
for(const pair of [[r,stale],[stale,r]]){
 if(!mergeSxArray(pair[0].sx,pair[1].sx,pair[0],pair[1])[0].dropped)throw new Error('Stale device resurrected a dropped line');
}
const dropped=JSON.parse(JSON.stringify(r));undo();
if(sxActive(r).length!==1)throw new Error('Undo did not restore the line');
for(const pair of [[r,dropped],[dropped,r]]){
 if(mergeSxArray(pair[0].sx,pair[1].sx,pair[0],pair[1])[0].dropped)throw new Error('Stale deletion overrode a newer Undo');
}
return 'Sign-out edit / drop / Undo sync checks PASS';
`;
const reliabilityResult=new Function(signoutReliabilitySetup+['sxList','sxActive','sxFind','sxEdit','sxRemove','mergeSxArray'].map(extract).join('\n')+signoutReliabilityChecks)();
if(typeof console!=='undefined')console.log(reliabilityResult);
if(typeof report==='function')report(reliabilityResult);

// Exercise the actual GET/merge/PATCH path with two saved device snapshots.
const syncNames=['doSync','savedContentFingerprint','stateSig','markSynced','localChangesPending','snapshotBeforeSync','syncBackups','preserveLocalCardView','parseSyncDocument','normalizeDeletionStamps','mergeState','mergeWorkRecord','mergeExamHist','examTextKey','workRemoved','mergeFields','mergeNamedList','fieldStamp','mergeWorkArray','mergeDoneList','mergeSxArray','mergeRoundCheckState','syncDoc'];
const syncSetup=`
const assert=(v,m)=>{if(!v)throw new Error(m)};
const workKey=t=>String(t||'').trim().toLowerCase(),wasDone=(o,t)=>(o.doneKeys||[]).includes(workKey(t));
const TOMB_KEEP_MS=45*24*3600*1000;
${appSource.match(/const MERGE_FIELDS=\[[\s\S]*?\];/)[0]}
const SYNC_FILE='board',SK_DIRTY='dirty',SK_LAST='last',LS='local',MIN_SYNC_GAP=0,SK_SYNCED='sig',SK_PREV='prev';
const isFatalSyncError=()=>false,fatalSyncHint=()=>'',scheduleSyncRetry=()=>{},showToast=()=>{},alert=()=>{},slotCustomScan=()=>{};
let dirty='',syncing=false,syncAgain=false,syncBlocked='',lastSyncAt=0,syncRunSeq=0,syncStartedAt=0,pushT=0,retryT=0,gistCache=null,gistEtag='',syncFail=0,syncApplying=false,startupCompactBoard=true,lastSaved='',BOARD_AUTO_TIMERS_OFF=false;
let patches=0,autosaveT=null;const flushAutosave=()=>{};
const values={},localStorage={getItem:k=>k==='dirty'?dirty:(values[k]===undefined?null:values[k]),setItem:(k,v)=>{values[k]=v},removeItem:k=>{delete values[k]}};
const cfg={token:'mock',gist:'mock'};
const syncCfg=()=>cfg,recoverStaleSync=()=>{},setDot=()=>{},openSync=()=>{},syncPausedUntil=()=>0,shouldPullSync=()=>true,hasSyncDirty=()=>!!dirty;
const clearTimeout=()=>{},schedulePush=()=>{},clearSyncDirty=()=>{dirty=''},renderAllSafe=()=>{},compactBoardForStartup=()=>{if(startupCompactBoard)S.consults.forEach(c=>c.collapsed=true)};
const document={getElementById:()=>null};
let remote={tombFormat:2,consults:[{id:'p',note:'desktop new',updatedAt:200,created:1}],rounds:[],tomb:{},day:{date:'',checks:{}}};
let S={tombFormat:2,consults:[{id:'p',note:'iOS old',updatedAt:100,created:1}],rounds:[],tomb:{}};
const ghGistGet=async()=>({gist:{files:{board:{content:JSON.stringify(remote)}}}});
const fetchGistFile=async f=>f.content;
const gh=async(path,opts)=>{patches++;remote=JSON.parse(JSON.parse(opts.body).files.board.content)};
`;
const syncChecks=`
return (async()=>{
 const clone=x=>JSON.parse(JSON.stringify(x));
 const seed=()=>({tombFormat:2,consults:[{id:'p',note:'baseline',exam:'baseline exam',updatedAt:100,created:1,fAt:{note:100,exam:100},sx:[{id:'line',t:'baseline line',ts:100}],tasks:[{t:'Check MRI',done:false}]}],rounds:[{id:'r',label:'NCCU12 Wu',raw:'baseline',morningNotes:'morning baseline',daytimeNotes:'',updatedAt:100,created:1,fAt:{morningNotes:100,daytimeNotes:100}}],tomb:{},day:{date:'',checks:{}}});
 for(const [sender,receiver] of [['desktop','iOS'],['iOS','desktop']]){
  remote=seed();S=clone(remote);dirty='';patches=0;
  const stale=clone(S);
  S.consults[0].note=sender+' new';S.consults[0].updatedAt=200;S.consults[0].fAt.note=200;
  S.rounds[0].daytimeNotes=sender+' daytime update';S.rounds[0].updatedAt=200;S.rounds[0].fAt.daytimeNotes=200;dirty='200';
  await doSync(true);
  assert(patches===1&&remote.consults[0].note===sender+' new',sender+' save did not reach server');
  S=clone(stale);dirty='';await doSync(true);
  assert(patches===1&&S.consults[0].note===sender+' new'&&S.rounds[0].daytimeNotes===sender+' daytime update',receiver+' stale reopening overwrote or missed sender data');
  assert(JSON.parse(values.local).consults[0].note===sender+' new',receiver+' did not persist pulled state locally');
  S.consults[0].note=receiver+' reply';S.consults[0].updatedAt=300;S.consults[0].fAt.note=300;dirty='300';await doSync(true);
  S=clone(stale);dirty='';await doSync(true);
  assert(patches===2&&S.consults[0].note===receiver+' reply',sender+' did not receive return edit');
  // A stale device editing a different field must preserve newer saved information.
  S=clone(stale);S.consults[0].exam=receiver+' offline exam';S.consults[0].fAt.exam=400;S.consults[0].updatedAt=400;
  S.rounds[0].morningNotes=receiver+' offline baseline';S.rounds[0].fAt.morningNotes=400;S.rounds[0].updatedAt=400;dirty='400';await doSync(true);
  assert(remote.consults[0].note===receiver+' reply'&&remote.consults[0].exam===receiver+' offline exam','Offline edit overwrote an unrelated newer field: '+receiver);
  assert(remote.rounds[0].morningNotes===receiver+' offline baseline'&&remote.rounds[0].daytimeNotes===sender+' daytime update','Offline baseline lost daytime notes: '+receiver);
  // Edits, drops and Undo must win over older line snapshots in either direction.
  S.consults[0].sx[0].t=sender+' edited line';S.consults[0].sx[0].updatedAt=500;S.consults[0].updatedAt=500;dirty='500';await doSync(true);
  S=clone(stale);S.consults[0].exam='another offline exam';S.consults[0].fAt.exam=550;S.consults[0].updatedAt=550;dirty='550';await doSync(true);
  assert(remote.consults[0].sx[0].t===sender+' edited line','Stale receiver overwrote sign-out edit: '+receiver);
  S.consults[0].sx[0].dropped=true;S.consults[0].sx[0].droppedAt=600;S.consults[0].sx[0].updatedAt=600;S.consults[0].updatedAt=600;dirty='600';await doSync(true);
  const dropped=clone(remote);
  S=clone(stale);S.consults[0].note='offline unrelated edit';S.consults[0].fAt.note=650;S.consults[0].updatedAt=650;dirty='650';await doSync(true);
  assert(remote.consults[0].sx[0].dropped,'Stale receiver restored dropped sign-out line: '+receiver);
  S.consults[0].sx[0].dropped=false;S.consults[0].sx[0].droppedAt=0;S.consults[0].sx[0].updatedAt=700;S.consults[0].updatedAt=700;dirty='700';await doSync(true);
  S=clone(dropped);S.consults[0].exam='edit after undo';S.consults[0].fAt.exam=750;S.consults[0].updatedAt=750;dirty='750';await doSync(true);
  assert(!remote.consults[0].sx[0].dropped,'Older deletion overrode Undo: '+receiver);
  assert(!remote.consults[0].tasks[0].done&&!(remote.consults[0].doneKeys||[]).includes('check mri'),'Untouched to-do auto-completed during device sync: '+receiver);
  const before=patches;S.consults[0].collapsed=false;dirty='';await doSync(true);
  assert(S.consults[0].collapsed===false,'Sync closed a locally open card: '+receiver);
  assert(patches===before,'Display-only reopening wrote remote data: '+receiver);
  // 2026-11-26: a day of notes was lost this way. The device had the notes, the
  // dirty flag did not survive, and the pull replaced everything with the gist.
  remote=seed();S=clone(remote);dirty='';patches=0;markSynced();
  S.consults[0].note='a day of notes typed here';S.consults[0].fAt.note=900;S.consults[0].updatedAt=900;
  S.consults.push({id:'new',note:'a card the gist never saw',created:910,updatedAt:910,fAt:{note:910},sx:[],tasks:[]});
  remote.consults[0].updatedAt=5000;            // the other device only opened the card
  dirty='';                                      // ...and the flag is gone
  assert(localChangesPending(),'Unflagged work was not seen as unsynced: '+receiver);
  await doSync(true);
  assert(S.consults[0].note==='a day of notes typed here','A pull wiped a day of notes: '+receiver);
  assert(!!S.consults.find(c=>c.id==='new'),'A pull removed a card the gist never saw: '+receiver);
  assert(remote.consults[0].note==='a day of notes typed here','Unflagged notes were never pushed: '+receiver);
  assert(!!remote.consults.find(c=>c.id==='new'),'An unflagged new card was never pushed: '+receiver);
  const quiet=patches;await doSync(true);
  assert(patches===quiet,'A second sync with nothing new wrote again: '+receiver);
  if(typeof report==='function')report(sender+' → '+receiver+' sync checks PASS');
 }
 return 'Bidirectional sync lifecycle checks PASS';
})()
`;

const syncResult=new Function(syncSetup+syncNames.map(n=>extract(n).replace(/^function doSync/, 'async function doSync')).join('\n')+syncChecks)();
syncResult.then(v=>{if(typeof console!=='undefined')console.log(v);if(typeof report==='function')report(v)},e=>{if(typeof report==='function')report('FAIL: '+e.message);else throw e});

// ---------- Cross-device: a tap-set flag is not silently reverted ----------
// Every one of these was lost before: whichever device merely opened the card
// last kept its own copy and the other device's change vanished.
const flagSyncResult=new Function(syncSetup+['mergeState','mergeWorkRecord','mergeExamHist','examTextKey','mergeFields','mergeNamedList','fieldStamp','mergeWorkArray','mergeDoneList','mergeSxArray','mergeRoundCheckState','normalizeDeletionStamps','workRemoved','removePatientWork'].map(extract).join('\n')+`
const T0=1000000,EDIT=T0+5000,OPEN=T0+9000;
const base=()=>({id:'r1',created:T0,updatedAt:T0,label:'N5-12 SMI',raw:'N5-12 SMI',listMode:'rounds',
  fAt:{},slotAt:{},slots:{},so:{},soAt:{},steps:[{t:'call family',done:false,ts:T0}],tasks:[],
  tags:[],worry:false,isFloor:false,nccuSO:false,soCcResp:false,archiveUntil:0,
  examHist:[{ts:T0,text:'old exam'}]});
const doc=o=>({tombFormat:2,consults:[],rounds:[o],formerWounds:[],tomb:{},day:{date:'',checks:{}},ts:Date.now()});

// the other device changed these and stamped them; this one just opened the card
const mineA=base();mineA.updatedAt=OPEN;
const theirA=base();theirA.updatedAt=EDIT;
const changed={tags:['5E'],worry:true,isFloor:true,nccuSO:true,soCcResp:true,archiveUntil:T0+99999};
Object.keys(changed).forEach(k=>{theirA[k]=changed[k];theirA.fAt[k]=EDIT});
let m=mergeState(doc(mineA),doc(theirA)).rounds[0];
Object.keys(changed).forEach(k=>{
  if(JSON.stringify(m[k])!==JSON.stringify(changed[k]))throw new Error(k+' from the other device was reverted');
});
// ...and it works the other way round too, so neither device wins by accident
m=mergeState(doc(theirA),doc(mineA)).rounds[0];
Object.keys(changed).forEach(k=>{
  if(JSON.stringify(m[k])!==JSON.stringify(changed[k]))throw new Error(k+' lost when merged the other way');
});
// a local edit still beats an older one from the other device
const mine=base();mine.updatedAt=EDIT;mine.worry=true;mine.fAt.worry=OPEN;
const theirs=base();theirs.updatedAt=OPEN;theirs.worry=false;theirs.fAt.worry=EDIT;
if(mergeState(doc(mine),doc(theirs)).rounds[0].worry!==true)throw new Error('a newer local flag was overwritten');

// the exam trend is a log: both devices' exams survive, newest three
const la=base();la.updatedAt=OPEN;la.examHist=[{ts:T0,text:'old exam'},{ts:T0+1,text:'desktop exam'}];
const rb=base();rb.updatedAt=EDIT;rb.examHist=[{ts:T0,text:'old exam'},{ts:T0+2,text:'phone exam'}];
const hist=mergeState(doc(la),doc(rb)).rounds[0].examHist.map(h=>h.text);
if(hist.indexOf('desktop exam')<0||hist.indexOf('phone exam')<0)throw new Error('an exam written on one device was dropped: '+hist.join('|'));
if(hist.length>3)throw new Error('the exam trend grew past three');

// a to-do timer is its own fact, with its own stamp
const due=new Date(T0+3600000).toISOString();
let L=base();L.updatedAt=OPEN;
let R=base();R.updatedAt=EDIT;R.steps[0].dueISO=due;R.steps[0].dAt=EDIT;
if(mergeState(doc(L),doc(R)).rounds[0].steps[0].dueISO!==due)throw new Error('a timer set on the other device was lost');
L=base();L.updatedAt=OPEN;L.steps[0].dueISO=due;L.steps[0].dAt=T0;
R=base();R.updatedAt=EDIT;R.steps[0].dueISO=null;R.steps[0].dAt=EDIT;
if(mergeState(doc(L),doc(R)).rounds[0].steps[0].dueISO)throw new Error('a timer cleared on the other device came back');
L=base();L.updatedAt=T0;L.steps[0].dueISO=due;L.steps[0].dAt=OPEN;
R=base();R.updatedAt=OPEN;R.steps[0].dueISO=null;R.steps[0].dAt=EDIT;
if(mergeState(doc(L),doc(R)).rounds[0].steps[0].dueISO!==due)throw new Error('a newer local timer was cleared by an older remote one');
// and a finished to-do still loses its timer
L=base();L.updatedAt=OPEN;L.steps[0].dueISO=due;L.steps[0].dAt=OPEN;
R=base();R.updatedAt=EDIT;R.steps[0].done=true;R.steps[0].doneAt=OPEN+1;
const fin=mergeState(doc(L),doc(R)).rounds[0].steps[0];
if(!fin.done||fin.dueISO)throw new Error('a finished to-do kept its timer');

// the urgency set on a to-do travels with it
L=base();L.updatedAt=OPEN;
R=base();R.updatedAt=EDIT;R.steps[0].p='now';R.steps[0].pAt=EDIT;
if(mergeState(doc(L),doc(R)).rounds[0].steps[0].p!=='now')throw new Error('a to-do urgency from the other device was lost');
return 'Cross-device flag / timer sync checks PASS';`)();report(flagSyncResult);

// the save stamps what actually changed on this device
const autoStampResult=(function(){
  const fn=appSource.match(/function autoStampChanges\([\s\S]*?\n\}\n/)[0];
  ["tags","worry","nccuSO","soCcResp","archiveUntil","examHist"].forEach(k=>{
    if(appSource.match(/const AUTO_STAMP=\[[^\]]*\]/)[0].indexOf('"'+k+'"')<0)throw new Error(k+' is not auto-stamped');
  });
  if(fn.indexOf("JSON.stringify(old[f])")<0)throw new Error('it does not compare against the last save');
  const save=appSource.match(/function save\(\)\{[\s\S]*?\n\}\n/)[0];
  if(save.indexOf("autoStampChanges")<0)throw new Error('the save does not stamp changes');
  if(save.indexOf("if(!syncApplying)autoStampChanges")<0)throw new Error('values a sync just applied would be stamped as local edits');
  const mf=appSource.match(/const MERGE_FIELDS=\[[\s\S]*?\];/)[0];
  ["tags","worry","isFloor","nccuSO","soCcResp","archiveUntil","soPull"].forEach(k=>{
    if(mf.indexOf('"'+k+'"')<0)throw new Error(k+' still never merges');
  });
  if(appSource.indexOf("function setDue(t,iso)")<0)throw new Error('timers are still written without a stamp');
  return 'Auto-stamp on save checks PASS';
})();report(autoStampResult);

// ---------- Board cards keep the other device's edits too ----------
// The v0.0.309 pass fixed the rounds cards. Board cards still lost their
// triage scores, their own timer and snooze, the workflow ticks and which
// patient a board to-do was pinned to.
const boardFieldResult=new Function(syncSetup+['mergeState','mergeWorkRecord','mergeExamHist','examTextKey','mergeFields','mergeNamedList','fieldStamp','mergeWorkArray','mergeDoneList','mergeSxArray','mergeRoundCheckState','normalizeDeletionStamps','workRemoved','removePatientWork'].map(extract).join('\n')+`
const assertB=(v,m)=>{if(!v)throw new Error(m)};
const T0=1000000,EDIT=T0+5000,OPEN=T0+9000;
const card=()=>({id:'c1',type:'TODO',created:T0,updatedAt:T0,loc:'NCCU1 SMI',prob:'chase path',
  fAt:{},steps:[],tasks:[{t:'chase path',done:false,ts:T0}],so:{},
  E:0,O:0,W:0,cQuick:1,domains:[],mods:[],lastDone:'',deadlineISO:null,snoozeISO:null,
  timersOff:false,evq:'',wf:{},needsInterpreter:false,language:'',roundId:null,sourceId:null,todoPatient:''});
const doc=c=>({tombFormat:2,consults:[c],rounds:[],formerWounds:[],tomb:{},day:{date:'',checks:{}},ts:Date.now()});

// every one of these, changed on the other device, used to be silently reverted
const changes={E:3,O:2,W:1,cQuick:3,domains:['airway'],mods:['anticoag'],lastDone:'called MRI',
  deadlineISO:'2026-12-20T18:00:00.000Z',snoozeISO:'2026-12-20T22:00:00.000Z',timersOff:true,
  evq:'does this need surgery',wf:{consent:true},needsInterpreter:true,language:'Spanish',
  roundId:'r9',sourceId:'b9',todoPatient:'round:r9'};
const mine=card();mine.updatedAt=OPEN;              // opened later, edited nothing
const theirs=card();theirs.updatedAt=EDIT;
Object.keys(changes).forEach(k=>{theirs[k]=changes[k];theirs.fAt[k]=EDIT});
let got=mergeState(doc(mine),doc(theirs)).consults[0];
Object.keys(changes).forEach(k=>{
  assertB(JSON.stringify(got[k])===JSON.stringify(changes[k]),k+' from the other device was reverted');
});
// and the same merged the other way round
got=mergeState(doc(theirs),doc(mine)).consults[0];
Object.keys(changes).forEach(k=>{
  assertB(JSON.stringify(got[k])===JSON.stringify(changes[k]),k+' was lost merging the other way');
});
// a newer local edit still wins
const a=card();a.updatedAt=EDIT;a.E=3;a.fAt.E=OPEN;
const b=card();b.updatedAt=OPEN;b.E=0;b.fAt.E=EDIT;
assertB(mergeState(doc(a),doc(b)).consults[0].E===3,'a newer local triage score was overwritten');
return 'Board-card cross-device field checks PASS';`)();report(boardFieldResult);

// every field above must also be stamped when it changes, or the merge above
// has nothing to go on
const boardStampResult=(function(){
  const mf=appSource.match(/const MERGE_FIELDS=\[[\s\S]*?\];/)[0];
  const au=appSource.match(/const AUTO_STAMP=\[[\s\S]*?\];/)[0];
  ["E","O","W","cQuick","domains","mods","lastDone","deadlineISO","snoozeISO","timersOff",
   "evq","wf","needsInterpreter","language","roundId","sourceId","todoPatient"].forEach(k=>{
    if(mf.indexOf('"'+k+'"')<0)throw new Error(k+' is not merged between devices');
    if(au.indexOf('"'+k+'"')<0)throw new Error(k+' is never stamped, so the merge cannot see the change');
  });
  // which box is open is this device's business, not the other device's
  if(mf.indexOf('"evOpen"')>=0)throw new Error('a UI toggle is being synced');
  if(mf.indexOf('"collapsed"')>=0)throw new Error('a UI toggle is being synced');
  return 'Board-card stamping checks PASS';
})();report(boardStampResult);

// ---- v0.0.349: every field a record carries actually crosses ----
(function(){
  var mf = source.match(/const MERGE_FIELDS=\[([\s\S]*?)\];/);
  var as = source.match(/const AUTO_STAMP=\[([\s\S]*?)\];/);
  if(!mf) throw new Error("MERGE_FIELDS is missing");
  if(!as) throw new Error("AUTO_STAMP is missing");
  var merged = {}, stamped = {};
  (mf[1].match(/"([^"]+)"/g)||[]).forEach(function(q){ merged[q.slice(1,-1)]=true });
  (as[1].match(/"([^"]+)"/g)||[]).forEach(function(q){ stamped[q.slice(1,-1)]=true });
  // these were each saved on the device that changed them and then dropped by
  // whichever device merely touched the card last
  ["examFields","examFieldsCustom","examFieldLayout","examLimbs","examMode",
   "woundChecks","woundLog","woundNextDate","woundListed","woundNote","woundOne",
   "reviewOff","reviewManual","autoTimersOff","autoChartSnoozeISO","closeChecks",
   "soPrev","soBig","soOneCount","sxChecksOff","sxPromptOff",
   "linkGroupId","linkDeclined","procSupplies","suppressedRoundDates","dismissedSuggestions"
  ].forEach(function(k){
    if(!merged[k]) throw new Error(k+" is not in MERGE_FIELDS — it will not cross between devices");
    if(!stamped[k]) throw new Error(k+" is not in AUTO_STAMP — a tap on it leaves no stamp, so the merge cannot date it");
  });
  // view state must stay OUT: it is this device's own, not content
  ["collapsed","examOpen","woundOpen","sxOpen","evOpen","scratchOpen","nccuCompact"].forEach(function(k){
    if(merged[k]) throw new Error(k+" is view state and must not be synced");
  });
  report("PASS the record fields that used to be dropped now merge and are stamped");
})();
