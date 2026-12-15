(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.PitwallCore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const VERSION=1, OFFSET_SEC=10;
function uid(){return 'id_'+Math.random().toString(36).slice(2,11)+'_'+Date.now().toString(36);}
function parseDuration(raw){
  if(typeof raw==='number')return Number.isFinite(raw)&&raw>=0?Math.floor(raw):null;
  if(typeof raw!=='string')return null;
  let s=raw.trim();
  // iPhone numeric keyboards make ':' awkward. 3842 => 38:42; 10503 => 1:05:03.
  if(/^\d{1,6}$/.test(s)){if(s.length<=4){s=s.padStart(4,'0');s=s.slice(0,-2)+':'+s.slice(-2);}else{s=s.padStart(6,'0');s=s.slice(0,2)+':'+s.slice(2,4)+':'+s.slice(4);}}
  if(!/^\d{1,3}:\d\d(?::\d\d)?$/.test(s))return null;
  const p=s.split(':').map(Number);if(p.some(n=>!Number.isFinite(n)))return null;
  if(p.length===2){if(p[1]>=60)return null;return p[0]*60+p[1];}
  if(p[1]>=60||p[2]>=60)return null;return p[0]*3600+p[1]*60+p[2];
}
function fmt(seconds,alwaysHours=false){let s=Math.max(0,Math.floor(Number(seconds)||0));let h=Math.floor(s/3600);s%=3600;let m=Math.floor(s/60), sec=s%60;const two=n=>String(n).padStart(2,'0');return h>0||alwaysHours?`${h}:${two(m)}:${two(sec)}`:`${two(m)}:${two(sec)}`;}
const RACE_DEFAULTS={minDriveSec:0,pitStopSec:0,endMode:'time',startAt:null,lengthSec:null,targetLaps:null};
const STRATEGY_DEFAULTS={order:[],finisherId:null,overrides:{},lengths:{},plannedStops:null,configured:false};
// Fills in fields added after v1 so older saved races and backups keep working.
function normalize(s){
 s.race={...RACE_DEFAULTS,...s.race};
 s.strategy={...STRATEGY_DEFAULTS,...(s.strategy||{})};
 if(!s.strategy.overrides||typeof s.strategy.overrides!=='object')s.strategy.overrides={};
 if(!s.strategy.lengths||typeof s.strategy.lengths!=='object')s.strategy.lengths={};
 const ids=new Set(s.drivers.map(d=>d.id));
 s.strategy.order=(Array.isArray(s.strategy.order)?s.strategy.order:[]).filter(id=>ids.has(id));
 if(s.strategy.finisherId&&!ids.has(s.strategy.finisherId))s.strategy.finisherId=null;
 for(const k of Object.keys(s.strategy.overrides))if(!ids.has(s.strategy.overrides[k]))delete s.strategy.overrides[k];
 return s;
}
function createState(){const drivers=Array.from({length:3},(_,i)=>({id:uid(),name:`Driver ${i+1}`,archived:false}));return normalize({version:VERSION,race:{name:'New Race',maxStintSec:70*60,minRestSec:60*60,mandatoryStops:18,createdAt:Date.now()},drivers,starterId:drivers[0].id,phase:'setup',active:null,stints:[],pitEvents:[],laps:[],strategy:{order:drivers.map(d=>d.id)},lastSaved:Date.now()});}
function clone(state){return JSON.parse(JSON.stringify(state));}
function assert(ok,msg){if(!ok)throw Error(msg);}
function driverById(s,id){return s.drivers.find(d=>d.id===id);}
function activeSeconds(s,now=Date.now()){if(s.phase!=='running'||!s.active)return null;return Math.max(0,Math.floor(s.active.baseSec+Math.max(0,now-s.active.anchorMs)/1000));}
function pitCount(s){return s.pitEvents.length;}
function activeDriverId(s){return s.phase==='running'?s.active.driverId:(s.phase==='waiting'?s.starterId:null);}
function raceStarted(s){return s.stints.length>0||s.pitEvents.length>0;}
function setupRace(s,{name,drivers,starterId,maxStintSec,minRestSec,mandatoryStops,minDriveSec=0,pitStopSec=0,endMode='time',startAt=null,lengthSec=null,targetLaps=null}){
 assert(Array.isArray(drivers)&&drivers.length>=1&&drivers.length<=30,'Add between 1 and 30 drivers.');
 const seen=new Set();drivers.forEach(d=>{assert(d.name&&typeof d.name==='string'&&d.name.trim().length<=50,'Each driver needs a name (up to 50 characters).');const key=d.name.trim().toLowerCase();assert(!seen.has(key),'Driver names must be unique.');seen.add(key);});
 assert(drivers.some(d=>d.id===starterId),'Choose a starting driver.');
 assert(Number.isInteger(maxStintSec)&&maxStintSec>=60&&maxStintSec<=86400,'Maximum stint must be between 1 minute and 24 hours.');
 assert(Number.isInteger(minRestSec)&&minRestSec>=0&&minRestSec<=86400,'Rest period must be between 0 and 24 hours.');
 assert(Number.isInteger(mandatoryStops)&&mandatoryStops>=0&&mandatoryStops<=1000,'Pit-stop target must be 0–1000.');
 assert(Number.isInteger(minDriveSec)&&minDriveSec>=0&&minDriveSec<=7*86400,'Minimum drive time must be between 0 and 7 days.');
 assert(Number.isInteger(pitStopSec)&&pitStopSec>=0&&pitStopSec<=3600,'Minimum pit stop time must be between 0 and 1 hour.');
 assert(endMode==='time'||endMode==='laps','Choose how the race ends.');
 assert(startAt===null||Number.isFinite(startAt),'Enter a valid race start.');
 assert(lengthSec===null||(Number.isInteger(lengthSec)&&lengthSec>=60&&lengthSec<=7*86400),'Race length must be between 1 minute and 7 days.');
 if(endMode==='laps')assert(Number.isInteger(targetLaps)&&targetLaps>=1&&targetLaps<=100000,'Enter the lap target for a lap race.');
 else assert(targetLaps===null||(Number.isInteger(targetLaps)&&targetLaps>=1),'Lap target must be a whole number.');
 const out=clone(s);normalize(out);const oldIds=new Set(out.drivers.map(d=>d.id));const newIds=new Set(drivers.map(d=>d.id));
 if(out.phase!=='setup'){
  const inUse=new Set([...out.stints.map(e=>e.driverId),...out.pitEvents.map(e=>e.outgoingId).filter(Boolean),...out.pitEvents.map(e=>e.incomingId).filter(Boolean),out.active?.driverId].filter(Boolean));
  if(raceStarted(out))inUse.add(out.starterId);
  for(const id of inUse){if(oldIds.has(id)&&!newIds.has(id))throw Error('A driver already associated with race timings cannot be removed. Rename them instead.');}
  if(raceStarted(out))assert(out.starterId===starterId,'The starting driver cannot be changed after the first handover.');
 }
 out.drivers=drivers.map(d=>({id:d.id,name:d.name.trim(),archived:!!d.archived}));out.race={...out.race,name:String(name||'Race').trim().slice(0,100)||'Race',maxStintSec,minRestSec,mandatoryStops,minDriveSec,pitStopSec,endMode,startAt,lengthSec,targetLaps};out.starterId=starterId;
 // Keep the rotation in step with the driver list: drop removed drivers, append new ones.
 const st=out.strategy;st.order=st.order.filter(id=>newIds.has(id));for(const d of out.drivers)if(!oldIds.has(d.id))st.order.push(d.id);
 if(out.phase==='setup'&&!st.configured)st.order=out.drivers.map(d=>d.id);
 normalize(out);out.lastSaved=Date.now();return out;
}
function beginRace(s){assert(s.phase==='setup','Race already created.');const out=clone(s);out.phase='waiting';return out;}
function handover(s,{outgoingWatch,incomingWatch,incomingId,lapTotal=null},now=Date.now()){
 assert(['waiting','running'].includes(s.phase),'Create a race before recording a handover.');
 const outSec=parseDuration(outgoingWatch),inSec=parseDuration(incomingWatch);
 assert(outSec!==null&&outSec>0&&outSec<=86400,'Enter a valid stopped stopwatch time.');
 assert(inSec!==null&&inSec>=0&&inSec<=86400,'Enter a valid running stopwatch time.');
 assert(driverById(s,incomingId)&&!driverById(s,incomingId).archived,'Select a valid incoming driver.');
 const outgoingId=activeDriverId(s);assert(incomingId!==outgoingId,'Use Same-driver Pit Stop when the driver is unchanged.');
 if(s.phase==='running')assert(outSec+15>=s.active.baseSec,'Stopped stopwatch is earlier than the last synchronized running reading. Tap the active timer to correct it first.');
 const out=clone(s);
 const no=out.stints.length+1;
 // Snapshot of the clock before this handover so it can be undone exactly.
 const prevSnap={phase:out.phase,active:out.active?{...out.active}:null};
 const evId=uid();
 out.stints.push({id:uid(),driverId:outgoingId,sequence:no,durationSec:outSec,recordedAt:now});
 out.pitEvents.push({id:evId,type:'handover',outgoingId,incomingId,at:now,prev:prevSnap});
 out.active={driverId:incomingId,baseSec:inSec+OFFSET_SEC,anchorMs:now,sequence:no+1};out.phase='running';
 if(lapTotal!==null&&lapTotal!==undefined&&String(lapTotal).trim()!==''){
  const prev=out.laps.at(-1);const value=Number(lapTotal);assert(Number.isInteger(value)&&value>=0&&(prev===undefined||value>=prev.total),'Lap total must be a nondecreasing whole number.');
  out.laps.push({id:uid(),total:value,at:now,driverId:incomingId,stintSequence:out.active.sequence,stopCount:pitCount(out),handoverId:evId});
 }
 out.lastSaved=now;return out;
}
function handoverList(s){return s.pitEvents.map((e,i)=>({e,i})).filter(x=>x.e.type==='handover');}
// Strategy overrides are keyed by stint number. When a stint disappears, later numbers move down by one.
function shiftOverrides(out,removedSeq){for(const key of ['overrides','lengths']){const o=out.strategy?.[key];if(!o)continue;const n={};for(const [k,v] of Object.entries(o)){const seq=Number(k);if(seq>removedSeq)n[seq-1]=v;else if(seq<removedSeq)n[seq]=v;}out.strategy[key]=n;}}
// Reverses the most recent handover: removes its pit stop and completed stint,
// and the outgoing driver becomes current again with their clock continuing.
function undoLastHandover(s,now=Date.now()){
 assert(s.phase==='running','There is no handover to undo.');
 const out=clone(s);const hs=handoverList(out);assert(hs.length,'There is no handover to undo.');
 const {e:ev,i:idx}=hs.at(-1);const stint=out.stints.at(-1);
 assert(stint&&stint.driverId===ev.outgoingId,'Handover records are inconsistent and cannot be undone automatically.');
 const restoredId=ev.outgoingId,undoneSeq=out.active.sequence;
 out.pitEvents.splice(idx,1);out.stints.pop();
 // Same-driver stops recorded after the undone handover belong to the restored driver.
 for(const e of out.pitEvents.slice(idx))if(e.type==='same-driver'){e.outgoingId=restoredId;e.incomingId=restoredId;}
 // Drop the lap checkpoint entered with this handover; re-home later checkpoints.
 out.laps=out.laps.filter(l=>!(l.handoverId===ev.id||(!l.handoverId&&l.at===ev.at&&l.stintSequence===undoneSeq)));
 for(const l of out.laps){if(l.at>=ev.at){l.stopCount=Math.max(0,l.stopCount-1);if(l.stintSequence===undoneSeq){l.stintSequence=stint.sequence;l.driverId=restoredId;}}}
 if(ev.prev){out.phase=ev.prev.phase;out.active=ev.prev.active?{...ev.prev.active}:null;}
 else if(out.stints.length===0){out.phase='waiting';out.active=null;}
 else{out.phase='running';out.active={driverId:restoredId,baseSec:stint.durationSec,anchorMs:ev.at,sequence:stint.sequence};}
 shiftOverrides(out,undoneSeq);
 out.lastSaved=now;return out;
}
// Deletes any handover. The latest one is undone exactly; an earlier one is
// merged: the outgoing driver is treated as having driven straight through the
// following stint, so the two stopped-stopwatch times are added together.
function removeHandover(s,id,now=Date.now()){
 const hs=handoverList(s);const k=hs.findIndex(x=>x.e.id===id);assert(k>=0,'Handover not found.');
 if(k===hs.length-1)return undoLastHandover(s,now);
 const out=clone(s);const H=handoverList(out);const {e:ev,i}=H[k];const next=H[k+1].e;const A=ev.outgoingId;
 assert(next.incomingId!==A,`Deleting this would have ${driverById(out,A)?.name||'that driver'} handing over to themselves at the next handover. Change or delete that handover first.`);
 const seqA=k+1,seqB=k+2;const sA=out.stints.find(x=>x.sequence===seqA),sB=out.stints.find(x=>x.sequence===seqB);
 assert(sA&&sB,'Stint records are inconsistent and cannot be merged automatically.');
 sB.driverId=A;sB.durationSec+=sA.durationSec;sB.editedAt=now;
 out.stints=out.stints.filter(x=>x!==sA);for(const x of out.stints)if(x.sequence>seqA)x.sequence--;
 out.pitEvents.splice(i,1);
 for(let j=i;j<out.pitEvents.length&&out.pitEvents[j]!==next;j++){const e=out.pitEvents[j];if(e.type==='same-driver'){e.outgoingId=A;e.incomingId=A;}}
 next.outgoingId=A;if(next.prev?.active){next.prev.active.driverId=A;next.prev.active.baseSec+=sA.durationSec;}
 for(const e of out.pitEvents)if(e.prev?.active&&e.prev.active.sequence>seqA)e.prev.active.sequence--;
 for(const l of out.laps){if(l.handoverId===ev.id)delete l.handoverId;if(l.at>=ev.at)l.stopCount=Math.max(0,l.stopCount-1);if(l.stintSequence===seqB)l.driverId=A;if(l.stintSequence>seqA)l.stintSequence--;}
 out.active.sequence--;
 shiftOverrides(out,seqA);
 out.lastSaved=now;return out;
}
// Changes who took over at a handover (any handover, not only the latest).
// Moves that stint's time, laps and same-driver stops to the corrected driver.
function changeHandoverDriver(s,eventId,newId,now=Date.now()){
 const out=clone(s);const hs=handoverList(out);const k=hs.findIndex(x=>x.e.id===eventId);assert(k>=0,'Handover not found.');
 const {e:ev,i}=hs[k];const d=driverById(out,newId);
 assert(d&&!d.archived,'Select a valid driver.');
 assert(newId!==ev.outgoingId,'The incoming driver must be different from the outgoing driver.');
 const next=hs[k+1];
 if(next)assert(next.e.incomingId!==newId,`${d.name} took over at the following handover, so they cannot also be the driver handing over to them. Fix the later handover first.`);
 if(newId===ev.incomingId)return out;
 const seq=k+2,end=next?next.i:out.pitEvents.length;
 ev.incomingId=newId;ev.editedAt=now;
 for(let j=i+1;j<end;j++){const e=out.pitEvents[j];if(e.type==='same-driver'){e.outgoingId=newId;e.incomingId=newId;}}
 if(next){next.e.outgoingId=newId;if(next.e.prev?.active)next.e.prev.active.driverId=newId;}
 const st=out.stints.find(x=>x.sequence===seq);if(st)st.driverId=newId;
 for(const l of out.laps)if(l.stintSequence===seq)l.driverId=newId;
 if(!next&&out.active)out.active.driverId=newId;
 out.lastSaved=now;return out;
}
// Corrects the clock time a pit stop happened (used for rest timing and the plan).
function setPitEventTime(s,id,hhmm,now=Date.now()){
 const m=/^(\d{1,2}):(\d{2})$/.exec(String(hhmm||'').trim());assert(m&&+m[1]<24&&+m[2]<60,'Enter the time as HH:MM.');
 const out=clone(s);const i=out.pitEvents.findIndex(e=>e.id===id);assert(i>=0,'Pit stop not found.');const ev=out.pitEvents[i];
 const d=new Date(ev.at);d.setHours(+m[1],+m[2],0,0);let t=d.getTime();const day=864e5;if(t-ev.at>day/2)t-=day;else if(ev.at-t>day/2)t+=day;
 if(Math.floor(t/60000)===Math.floor(ev.at/60000))return out;
 const prev=out.pitEvents[i-1],next=out.pitEvents[i+1];
 assert(!prev||t>=prev.at,'That time is before the previous pit stop.');
 assert(!next||t<=next.at,'That time is after the next pit stop.');
 assert(t<=now+60000,'That time is in the future.');
 ev.at=t;ev.editedAt=now;out.lastSaved=now;return out;
}
function sameDriverStop(s,now=Date.now()){
 assert(s.phase!=='setup','Create the race before recording pit stops.');const out=clone(s);
 out.pitEvents.push({id:uid(),type:'same-driver',outgoingId:activeDriverId(out),incomingId:activeDriverId(out),at:now});out.lastSaved=now;return out;
}
function removeSameDriverStop(s,id){const out=clone(s);const i=out.pitEvents.findIndex(e=>e.id===id&&e.type==='same-driver');assert(i>=0,'Pit stop not found or cannot be removed.');const at=out.pitEvents[i].at;out.pitEvents.splice(i,1);for(const l of out.laps)if(l.at>=at)l.stopCount=Math.max(0,l.stopCount-1);out.lastSaved=Date.now();return out;}
function editStint(s,stintId,duration){const t=parseDuration(duration);assert(t!==null&&t>0&&t<=86400,'Invalid stopped stopwatch time.');const out=clone(s);const item=out.stints.find(e=>e.id===stintId);assert(item,'Stint not found.');if(item.durationSec===t)return out;item.durationSec=t;item.editedAt=Date.now();out.lastSaved=Date.now();return out;}
function resyncActive(s,runningWatch,now=Date.now()){assert(s.phase==='running','No active stint.');const sec=parseDuration(runningWatch);assert(sec!==null&&sec>=0&&sec<=86400,'Invalid running stopwatch time.');const out=clone(s);out.active.baseSec=sec+OFFSET_SEC;out.active.anchorMs=now;out.lastSaved=now;return out;}
function recordLaps(s,total,now=Date.now(),correctLatest=false){assert(s.phase!=='setup','Create the race before entering laps.');const n=Number(total);assert(String(total).trim()!==''&&Number.isInteger(n)&&n>=0,'Enter a valid whole-number lap count.');const out=clone(s);const prev=out.laps.at(-1);const prevBefore=out.laps.at(-2);
 if(correctLatest){assert(prev,'No checkpoint to correct.');assert(!prevBefore||n>=prevBefore.total,'Corrected count cannot be below the previous checkpoint.');prev.total=n;prev.correctedAt=now;}
 else {assert(!prev||n>=prev.total,'Lap total cannot be less than the previous checkpoint. Use Correct latest instead.');out.laps.push({id:uid(),total:n,at:now,driverId:activeDriverId(out),stintSequence:out.active?.sequence||1,stopCount:pitCount(out)});}
 out.lastSaved=now;return out;
}
function paceInfo(s){if(s.laps.length<2)return null;const prev=s.laps[s.laps.length-2],cur=s.laps.at(-1),delta=cur.total-prev.total,secs=(cur.at-prev.at)/1000;const crossesStop=cur.stopCount!==prev.stopCount, crossesDriver=cur.driverId!==prev.driverId,valid=delta>0&&secs>0;const secondsPerLap=valid?secs/delta:null;const dirty=crossesStop||crossesDriver;const usable=valid&&!dirty&&secondsPerLap>=15&&secondsPerLap<=1200;return {delta,elapsedSec:secs,secondsPerLap,usable,crossesStop,crossesDriver,dirty};}
function totals(s,now=Date.now()){const out={};s.drivers.forEach(d=>out[d.id]={completedSec:0,totalSec:0,completedStints:0,isActive:false});for(const st of s.stints){if(!out[st.driverId])continue;out[st.driverId].completedSec+=st.durationSec;out[st.driverId].completedStints++;}for(const key of Object.keys(out))out[key].totalSec=out[key].completedSec;if(s.phase==='running'&&s.active&&out[s.active.driverId]){out[s.active.driverId].isActive=true;out[s.active.driverId].totalSec+=activeSeconds(s,now);}return out;}
function rests(s,now=Date.now()){const o={};const active=activeDriverId(s);for(const driver of s.drivers){if(driver.id===active){o[driver.id]={status:s.phase==='running'?'driving':'starting',elapsedSec:0};continue;}const ev=[...s.pitEvents].reverse().find(e=>e.type==='handover'&&e.outgoingId===driver.id);if(!ev){o[driver.id]={status:'available',elapsedSec:null};continue;}const sec=Math.max(0,Math.floor((now-ev.at)/1000));o[driver.id]={status:sec>=s.race.minRestSec?'ready':'resting',elapsedSec:sec};}return o;}
function warnings(s,now=Date.now()){const sec=activeSeconds(s,now);if(sec===null)return {level:'none',remaining:null};const remaining=s.race.maxStintSec-sec;return {level:remaining<=0?'danger':remaining<=120?'danger-soon':remaining<=300?'warning':'safe',remaining};}

// ---------- Strategy ----------
function setStrategy(s,{order,finisherId=null,plannedStops=null,starterId}){
 const out=clone(s);normalize(out);const ids=new Set(out.drivers.filter(d=>!d.archived).map(d=>d.id));
 assert(Array.isArray(order)&&order.length>=1,'Put at least one driver in the rotation.');
 assert(order.every(id=>ids.has(id))&&new Set(order).size===order.length,'Invalid rotation order.');
 assert(finisherId===null||ids.has(finisherId),'Choose a valid finishing driver.');
 assert(plannedStops===null||(Number.isInteger(plannedStops)&&plannedStops>=0&&plannedStops<=1000),'Planned pit stops must be a whole number.');
 if(starterId&&starterId!==out.starterId){assert(!raceStarted(out),'The starting driver cannot be changed after the first handover.');assert(ids.has(starterId),'Choose a valid starting driver.');out.starterId=starterId;}
 out.strategy={...out.strategy,order:[...order],finisherId,plannedStops,configured:true};out.lastSaved=Date.now();return out;
}
function setStintOverride(s,seq,driverId){const out=clone(s);normalize(out);assert(Number.isInteger(seq)&&seq>=1,'Invalid stint.');if(driverId){assert(driverById(out,driverId)&&!driverById(out,driverId).archived,'Choose a valid driver.');out.strategy.overrides[seq]=driverId;}else delete out.strategy.overrides[seq];out.lastSaved=Date.now();return out;}
function clearOverrides(s){const out=clone(s);normalize(out);out.strategy.overrides={};out.strategy.lengths={};out.lastSaved=Date.now();return out;}
// Fixes a planned stint's length (for the current stint: its total length). null = let the plan decide.
function setStintLength(s,seq,lenSec){const out=clone(s);normalize(out);assert(Number.isInteger(seq)&&seq>=1,'Invalid stint.');if(lenSec===null||lenSec===undefined)delete out.strategy.lengths[seq];else{assert(Number.isInteger(lenSec)&&lenSec>=60,'Stint length must be at least 1 minute.');assert(lenSec<=out.race.maxStintSec,`That is over the maximum stint (${fmt(out.race.maxStintSec)}).`);out.strategy.lengths[seq]=lenSec;}out.lastSaved=Date.now();return out;}
// Works out when the race will end. Lap races use the average race pace
// (laps per elapsed time, pit stops included) once a lap count is known.
function raceEnd(s,now=Date.now()){
 const r={...RACE_DEFAULTS,...s.race};const scheduledAt=r.startAt&&r.lengthSec?r.startAt+r.lengthSec*1000:null;
 if(r.endMode!=='laps')return {mode:'time',endAt:scheduledAt,source:scheduledAt?'time':'unknown',scheduledAt};
 const last=s.laps.at(-1);const done=last?.total??0;const lapsLeft=Math.max(0,(r.targetLaps||0)-done);let pace=null;
 if(last&&r.startAt&&last.total>0&&last.at>r.startAt)pace=(last.at-r.startAt)/1000/last.total;
 else if(s.laps.length>=2){const a=s.laps[0];const dl=last.total-a.total,dt=(last.at-a.at)/1000;if(dl>0&&dt>0)pace=dt/dl;}
 if(pace&&last)return {mode:'laps',endAt:last.at+lapsLeft*pace*1000,source:'pace',lapsDone:done,lapsLeft,pace,scheduledAt};
 return {mode:'laps',endAt:scheduledAt,source:scheduledAt?'scheduled':'unknown',lapsDone:done,lapsLeft,pace:null,scheduledAt};
}
// Builds the remaining stint plan from the rotation, overrides and race limits.
function planStrategy(s,now=Date.now()){
 s=normalize(clone(s));const r=s.race,M=r.maxStintSec,P=r.pitStopSec||0,REST=r.minRestSec,MIN=r.minDriveSec||0;
 const end=raceEnd(s,now);
 if(s.phase==='setup')return {ready:false,reason:'Create the race first.',end};
 if(!end.endAt)return {ready:false,reason:r.endMode==='laps'?'Set the race start and expected length in Race settings. Lap races switch to live pace once lap counts are entered.':'Set the race start and race length in Race settings.',end};
 const active=s.drivers.filter(d=>!d.archived),activeIds=new Set(active.map(d=>d.id));
 let order=s.strategy.order.filter(id=>activeIds.has(id));if(!order.length)order=active.map(d=>d.id);
 let curId,e,planStart;
 if(s.phase==='running'){curId=s.active.driverId;e=activeSeconds(s,now);planStart=now;}
 else{curId=s.starterId;if(r.startAt&&now>r.startAt){e=Math.floor((now-r.startAt)/1000);planStart=now;}else{e=0;planStart=r.startAt&&r.startAt>now?r.startAt:now;}}
 const T=Math.floor((end.endAt-planStart)/1000);
 const done=pitCount(s),reqLeft=Math.max(0,r.mandatoryStops-done);
 const issues=[],notes=[];
 if(T<=0)return {ready:true,finished:true,end,issues,notes,stints:[],drivers:{},stopsDone:done,reqLeft};
 const capNow=Math.max(0,M-e);
 const neededForTime=Math.ceil(Math.max(0,T-capNow)/(M+P));
 const plannedLeft=s.strategy.plannedStops!=null?Math.max(0,s.strategy.plannedStops-done):0;
 const seq0=s.phase==='running'?s.active.sequence:1;
 // Short stints you set reduce how much each stint can cover, so add stops until the race is covered.
 const capOf=i=>{const v=s.strategy.lengths?.[seq0+i];return Number.isInteger(v)?(i===0?Math.max(Math.min(v,M),e):Math.min(v,M)):(i===0?Math.max(M,e):M);};
 let S=Math.max(reqLeft,neededForTime,plannedLeft);
 const covered=n=>{let c=0;for(let i=0;i<=n;i++)c+=capOf(i);return c>=T-n*P+e;};
 while(S<1000&&!covered(S))S++;
 const N=S+1;
 // Driver for each remaining stint.
 const ov=s.strategy.overrides||{};const slots=[curId];const from=[s.phase==='running'?'current':'start'];
 let ptr=order.indexOf(curId);
 for(let i=1;i<N;i++){const seq=seq0+i;let id=ov[seq];let src='override';if(!id||!activeIds.has(id)){id=order[(ptr+1)%order.length];src='rotation';}slots.push(id);from.push(src);const pi=order.indexOf(id);if(pi>=0)ptr=pi;}
 const fin=s.strategy.finisherId&&activeIds.has(s.strategy.finisherId)?s.strategy.finisherId:null;
 if(fin){
  if(N===1){if(curId!==fin)issues.push({kind:'finisher',text:`${driverById(s,fin).name} is set to finish, but no more stops are planned.`});}
  else{
   if(from[N-1]!=='override'){slots[N-1]=fin;from[N-1]='finisher';}
   if(N>=3&&slots[N-2]===fin&&from[N-2]==='rotation'){const before=slots[N-3];const alt=order.find(id=>id!==fin&&id!==before)||order.find(id=>id!==fin);if(alt){slots[N-2]=alt;}}
  }
 }
 // Stint lengths: every stint gets at least its driver's share of the time they still
 // need, then spare time is spread so stints are as even as possible (never over max).
 const tot=totals(s,now);const completed={};for(const d of active)completed[d.id]=tot[d.id]?.completedSec||0;
 // Lengths you set are fixed; a driver's remaining need is shared over their other stints.
 const setLen=s.strategy.lengths||{};
 const fixed=slots.map((_,i)=>{const v=setLen[seq0+i];return Number.isInteger(v)?(i===0?Math.max(Math.min(v,M),e):Math.min(v,M)):null;});
 const need={};for(const d of active)need[d.id]=Math.max(0,MIN-completed[d.id]);
 const fixedSum={},freeCount={};slots.forEach((id,i)=>{if(fixed[i]!==null)fixedSum[id]=(fixedSum[id]||0)+fixed[i];else freeCount[id]=(freeCount[id]||0)+1;});
 const cap=slots.map((_,i)=>fixed[i]!==null?fixed[i]:(i===0?Math.max(M,e):M));
 const lower=slots.map((id,i)=>{if(fixed[i]!==null)return fixed[i];let l=freeCount[id]?Math.max(0,need[id]-(fixedSum[id]||0))/freeCount[id]:0;if(i===0)l=Math.max(l,e);return Math.min(l,cap[i]);});
 const anyFixed=fixed.some(x=>x!==null);
 const D=Math.max(0,T-S*P)+e;
 const sumLower=lower.reduce((a,b)=>a+b,0),sumCap=cap.reduce((a,b)=>a+b,0);
 let len;
 if(sumLower>D){len=lower.map((l,i)=>i===0?Math.max(e,l*D/sumLower):l*D/sumLower);issues.push({kind:'time',text:`Minimum drive times don't fit in the time left. Short by ${fmt(sumLower-D)}.${anyFixed?' Check the stint lengths you set.':''}`});}
 else if(sumCap<D){len=[...cap];issues.push({kind:'stops',text:anyFixed?`The stint lengths you set leave ${fmt(D-sumCap)} of race time uncovered. Lengthen some stints or plan more stops.`:`Not enough stints to cover the race within the maximum stint. Plan more stops.`});}
 else{let lo=0,hi=Math.max(...cap);for(let k=0;k<60;k++){const mid=(lo+hi)/2;const sum=lower.reduce((a,l,i)=>a+Math.min(cap[i],Math.max(l,mid)),0);if(sum>D)hi=mid;else lo=mid;}len=lower.map((l,i)=>Math.min(cap[i],Math.max(l,lo)));}
 len=len.map(x=>Math.floor(x));
 if(!issues.length){const diff=Math.round(D)-len.reduce((a,b)=>a+b,0);let j=len.length-1;while(j>0&&fixed[j]!==null)j--;if(fixed[j]===null)len[j]+=diff;}
 // Timeline and rest checks.
 const lastOut={};for(const ev of s.pitEvents)if(ev.type==='handover')lastOut[ev.outgoingId]=ev.at;
 const stints=[];let t=planStart-e*1000;
 slots.forEach((id,i)=>{const startAt=t,endAt=t+len[i]*1000;let restSec=null,restShortSec=0;
  if(i>0&&lastOut[id]!==undefined){restSec=Math.floor((startAt-lastOut[id])/1000);if(restSec<REST)restShortSec=REST-restSec;}
  stints.push({seq:seq0+i,driverId:id,startAt,endAt,lenSec:len[i],remainingSec:i===0?Math.max(0,len[i]-e):len[i],current:i===0,fixed:fixed[i]!==null,source:from[i],restSec,restShortSec});
  lastOut[id]=endAt;t=endAt+P*1000;});
 for(const st of stints)if(st.restShortSec>0)issues.push({kind:'rest',seq:st.seq,text:`Stint ${st.seq}: ${driverById(s,st.driverId).name} would be ${fmt(st.restShortSec)} short of minimum rest.`});
 if(e>M)issues.push({kind:'max',text:s.phase==='running'?`Current stint is over the maximum by ${fmt(e-M)}.`:`The starting stint is over the maximum by about ${fmt(e-M)} (estimated from race start).`});
 // Per-driver projection.
 const drivers={};
 for(const d of active){const planned=stints.filter(x=>x.driverId===d.id).reduce((a,x)=>a+x.lenSec,0);const live=d.id===curId?e:0;const projected=completed[d.id]+planned;const stillNeed=Math.max(0,MIN-completed[d.id]-live);
  const k=Math.ceil(stillNeed/M);const latestAt=stillNeed>0?end.endAt-(stillNeed+Math.max(0,k-1)*(REST+P))*1000:null;
  const next=stints.find(x=>!x.current&&x.driverId===d.id);
  drivers[d.id]={completedSec:completed[d.id],liveSec:live,plannedSec:planned,projectedSec:projected,stillNeedSec:stillNeed,shortSec:MIN>0?Math.max(0,MIN-projected):0,latestAt,nextStartAt:next?.startAt??null,stintsPlanned:stints.filter(x=>x.driverId===d.id&&!x.current).length,inRotation:order.includes(d.id)};
  if(MIN>0&&projected+1<MIN)issues.push({kind:'min',driverId:d.id,text:`${d.name} is planned for ${fmt(projected)}, ${fmt(MIN-projected)} short of the minimum.`});
  if(latestAt&&d.id!==curId&&latestAt-now<3600e3)notes.push({kind:'latest',text:`${d.name} must be in the kart by ${new Date(latestAt).toTimeString().slice(0,5)} to reach the minimum.`});
 }
 const spareSec=Math.round(D-sumLower);
 if(!issues.length&&MIN>0&&spareSec<1200)notes.push({kind:'spare',text:`Only ${fmt(Math.max(0,spareSec))} spare driving time after minimums.`});
 const status=issues.length?'problem':notes.length?'tight':'ok';
 return {ready:true,finished:false,status,end,T,S,N,reqLeft,neededForTime,plannedLeft,stopsDone:done,driveLeftSec:Math.round(D-e),spareSec,avgSec:Math.round(len.slice(1).reduce((a,b)=>a+b,0)/Math.max(1,N-1)),stints,drivers,issues,notes,order,finisherId:fin,currentId:curId};
}
function validateBackup(s){assert(s&&s.version===VERSION&&Array.isArray(s.drivers)&&Array.isArray(s.stints)&&Array.isArray(s.pitEvents)&&Array.isArray(s.laps),'Backup is not a supported Pitwall v1 file.');assert(['setup','waiting','running'].includes(s.phase),'Invalid race state.');assert(s.race&&Number.isInteger(s.race.maxStintSec)&&Number.isInteger(s.race.minRestSec)&&Number.isInteger(s.race.mandatoryStops),'Invalid race settings.');const ids=new Set(s.drivers.map(d=>d.id));assert(ids.size===s.drivers.length&&ids.has(s.starterId),'Invalid drivers in backup.');for(const e of s.stints)assert(ids.has(e.driverId)&&Number.isInteger(e.durationSec)&&e.durationSec>0,'Invalid stint in backup.');for(const e of s.pitEvents)assert(e&&(e.type==='handover'||e.type==='same-driver')&&Number.isFinite(e.at),'Invalid pit stop in backup.');if(s.phase==='running')assert(s.active&&ids.has(s.active.driverId)&&Number.isFinite(s.active.baseSec)&&Number.isFinite(s.active.anchorMs),'Invalid live timer in backup.');for(const p of s.laps)assert(Number.isInteger(p.total)&&p.total>=0&&Number.isFinite(p.at),'Invalid lap checkpoint in backup.');return true;}
return {VERSION,OFFSET_SEC,uid,parseDuration,fmt,normalize,createState,clone,driverById,activeSeconds,pitCount,activeDriverId,raceStarted,setupRace,beginRace,handover,undoLastHandover,removeHandover,changeHandoverDriver,setPitEventTime,sameDriverStop,removeSameDriverStop,editStint,resyncActive,recordLaps,paceInfo,totals,rests,warnings,setStrategy,setStintOverride,setStintLength,clearOverrides,raceEnd,planStrategy,validateBackup};
});
