/* PLAY — délai réseau incluant le corps, traces locales sans données de partie. */
(function(root) {
'use strict';
const KEY='playNetworkTraceV1', MAX=160;
let memory=[], seq=0, traceLoaded=false, traceTimer=null, traceDirty=false;
const TIMING_FIELDS=['headersMs','dnsMs','connectMs','tlsMs','waitMs','bodyMs','reserveServerMs'];
function loadTrace() {
    if(traceLoaded)return;
    traceLoaded=true;
    try{const a=JSON.parse(root.sessionStorage.getItem(KEY)||'[]');if(Array.isArray(a))memory=a.slice(-MAX)}catch(_){}
}
function read() { loadTrace();return memory.slice(); }
function flushTrace() {
    if(traceTimer!==null){root.clearTimeout(traceTimer);traceTimer=null}
    if(!traceDirty)return;
    try{root.sessionStorage.setItem(KEY,JSON.stringify(memory));traceDirty=false}catch(_){}
}
function scheduleTrace() {
    if(traceTimer!==null)return;
    try{if(!root.sessionStorage)return;traceTimer=root.setTimeout(()=>{traceTimer=null;flushTrace()},2000)}catch(_){}
}
function record(label,phase,detail={}) {
    loadTrace();
    const e={at:Date.now(),label:String(label).slice(0,100),phase};
    if(Number.isFinite(detail.ms)) e.ms=Math.round(detail.ms);
    if(Number.isFinite(detail.status)) e.status=detail.status;
    if(typeof detail.id==='string') e.id=detail.id.slice(0,80);
    for(const k of TIMING_FIELDS){const v=detail[k];if(Number.isFinite(v)&&v>=0&&v<=600000)e[k]=Math.round(v);}
    memory.push(e);if(memory.length>MAX)memory.splice(0,memory.length-MAX);
    traceDirty=true;scheduleTrace();
    incidentFromNetwork(e.label,phase,e.status);
    return e;
}
function clear(){
    memory=[];traceLoaded=true;traceDirty=false;
    if(traceTimer!==null){root.clearTimeout(traceTimer);traceTimer=null}
    try{root.sessionStorage.removeItem(KEY)}catch(_){}
}
if(typeof root.addEventListener==='function')root.addEventListener('pagehide',flushTrace);
// Read the browser's existing Resource Timing entry, never send a probe or store a URL.
// A cross-origin service without Timing-Allow-Origin hides most timestamps. Missing
// timestamps must stay absent (zero would falsely suggest an instant network phase).
function resourceTiming(url, started) {
    try {
        const perf=root.performance;
        if(!perf||!Number.isFinite(started)||typeof perf.getEntriesByName!=='function')return {};
        const name=new URL(String(url),root.location?.href).href;
        const candidates=perf.getEntriesByName(name,'resource').filter(e=>e.initiatorType==='fetch'&&e.startTime>=started-1&&e.responseEnd>0);
        if(candidates.length!==1)return {};
        const e=candidates[0], out={};
        const interval=(key,a,b)=>{if(Number.isFinite(a)&&Number.isFinite(b)&&a>0&&b>=a)out[key]=b-a;};
        interval('dnsMs',e.domainLookupStart,e.domainLookupEnd);
        interval('connectMs',e.connectStart,e.connectEnd);
        interval('tlsMs',e.secureConnectionStart,e.connectEnd);
        interval('waitMs',e.requestStart,e.responseStart);
        interval('bodyMs',e.responseStart,e.responseEnd);
        const reserve=(e.serverTiming||[]).find(t=>t.name==='reserve');
        if(reserve&&Number.isFinite(reserve.duration)&&reserve.duration>=0)out.reserveServerMs=reserve.duration;
        return out;
    } catch (_) {return {};}
}
async function boundedFetch(label,url,options={},timeoutMs=12000){
    const started=Date.now(),id=started.toString(36)+'-'+Math.random().toString(36).slice(2,8)+'-'+(++seq);
    const controller=new AbortController(), upstream=options.signal;
    let timer,timedOut=false,headersMs;
    let startedPerformance=null;
    try{if(typeof root.performance?.now==='function')startedPerformance=root.performance.now();}catch(_){}
    const observedTiming=()=>({...resourceTiming(url,startedPerformance),headersMs});
    const forwardAbort=()=>controller.abort();
    if(upstream){if(upstream.aborted) forwardAbort();else upstream.addEventListener('abort',forwardAbort,{once:true});}
    record(label,'begin',{id});
    try{
        const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{
            timedOut=true;controller.abort();
            const e=new Error('Délai réseau dépassé : '+label);e.name='TimeoutError';reject(e);
        },timeoutMs);});
        const request=(async()=>{
            const r=await root.fetch(url,{...options,signal:controller.signal});
            headersMs=Date.now()-started;
            // fetch se résout aux en-têtes ; attendre aussi le corps.
            if(typeof r.clone==='function') await r.clone().arrayBuffer();
            return r;
        })();
        const r=await Promise.race([request,deadline]);
        record(label,r.ok?'ok':'http-error',{id,ms:Date.now()-started,status:r.status,...observedTiming()});
        return r;
    }catch(error){
        record(label,timedOut?'timeout':controller.signal.aborted?'aborted':'error',{id,ms:Date.now()-started,...observedTiming()});
        if(timedOut){const e=new Error('Délai réseau dépassé : '+label);e.name='TimeoutError';throw e;}
        throw error;
    }finally{clearTimeout(timer);if(upstream)upstream.removeEventListener('abort',forwardAbort);}
}

// A bounded, local-only record of the last failed room creation. Never stores
// error messages, URLs, credentials, pseudonyms, or game contents.
const ENTRY_ACTIVE='playEntryActiveV1',ENTRY_LAST='playEntryLastIncidentV1';
let entry=null,lastIncident=null;
function getEntryStorage(key){try{return JSON.parse(root.sessionStorage.getItem(key)||'null')}catch(_){return null}}
function putEntryStorage(key,value){try{root.sessionStorage.setItem(key,JSON.stringify(value))}catch(_){}}
function deleteEntryStorage(key){try{root.sessionStorage.removeItem(key)}catch(_){}}
function entrySnapshot(){return entry?{...entry,trace:read().filter(e=>e.at>=entry.started).slice(-80)}:null}
function persistEntry(){if(entry)putEntryStorage(ENTRY_ACTIVE,entrySnapshot())}
function finishEntry(outcome){
    if(!entry)return;
    const snapshot={...entrySnapshot(),outcome,ended:Date.now()};
    if(outcome!=='success'){lastIncident=snapshot;putEntryStorage(ENTRY_LAST,snapshot);
        const kind=outcome==='peer-library-load-failed'?'peerjs':outcome==='ice-config-failed'?'turn':outcome==='room-code-reservation-failed'?'cloud':outcome.includes('initialization')?'javascript':outcome==='superseded'?'interrupted':'signaling';
        reportIncident(kind,outcome.includes('timeout')?'timeout':outcome==='superseded'?'interrupted':'error');
    }
    entry=null;deleteEntryStorage(ENTRY_ACTIVE);
}
function recoverEntry(){
const interrupted=getEntryStorage(ENTRY_ACTIVE);
if(root.performance?.getEntriesByType?.('navigation')?.[0]?.type!=='navigate'&&interrupted&&Number.isFinite(interrupted.started)&&Date.now()-interrupted.started<7*86400000){
    lastIncident={...interrupted,outcome:'interrupted-or-reloaded',ended:Date.now()};
    putEntryStorage(ENTRY_LAST,lastIncident);
    reportIncident('interrupted','interrupted');
}
deleteEntryStorage(ENTRY_ACTIVE);
}
function beginEntry(){
    if(entry)finishEntry('superseded');
    entry={started:Date.now(),stage:'create-start',lastTick:Date.now(),gaps:[],errors:[]};
    persistEntry();
}
function entryStage(stage){
    if(!entry)return;
    entry.stage=String(stage).slice(0,100);persistEntry();
}
function entryTick(){
    if(!entry)return;
    const now=Date.now(),gap=now-entry.lastTick;
    if(gap>3500){
        entry.gaps.push({at:now,ms:gap,visibility:root.document?.visibilityState||'unknown'});
        entry.gaps=entry.gaps.slice(-12);if(root.document?.visibilityState==='visible')reportIncident('timer-gap','interrupted');record('entry.timer-gap','milestone',{ms:gap});persistEntry();
    }
    entry.lastTick=now;
    if(!entry.lastPersist||now-entry.lastPersist>=5000){entry.lastPersist=now;persistEntry()}
}
function entryError(kind){
    if(!entry)return;
    entry.errors.push({at:Date.now(),kind});entry.errors=entry.errors.slice(-12);persistEntry();
}
function getEntryDiagnostic(){
    const last=lastIncident||getEntryStorage(ENTRY_LAST);
    return {current:entrySnapshot(),last:last&&Date.now()-last.started<7*86400000?last:null};
}
if(typeof root.addEventListener==='function'){
    root.addEventListener('error',e=>{entryError(e.target===root?'javascript-error':'resource-error');if(e.target===root)reportIncident('javascript','error')},true);
    root.addEventListener('unhandledrejection',()=>{entryError('unhandled-rejection');reportIncident('javascript','error')});
    root.addEventListener('pagehide',()=>{if(entry){entryError('pagehide');persistEntry()}});
    if(root.document)root.document.addEventListener('visibilitychange',()=>{if(entry){entryError('visibility-'+root.document.visibilityState);persistEntry()}});
}
root.recoverPlayEntryDiagnostic=recoverEntry;root.beginPlayEntryDiagnostic=beginEntry;root.stagePlayEntryDiagnostic=entryStage;
root.tickPlayEntryDiagnostic=entryTick;root.finishPlayEntryDiagnostic=finishEntry;
root.getPlayEntryDiagnostic=getEntryDiagnostic;


// Only predefined categories are transmitted; raw traces never leave the device.
const INCIDENT_KEY='playIncidentQueueV1';
const INCIDENT_KINDS=['peerjs','signaling','webrtc','turn','pusher','save','cloud','loading','javascript','timer-gap','interrupted'];
const INCIDENT_REASONS=['timeout','error','http-error','unavailable','interrupted','fallback'];
let incidentEnabled=false,incidentQueue=[],incidentBatch=null,incidentTimer=null,incidentSending=false;
const recentIncident=new Map();
function scheduleIncident(delay=30000){
    if(!incidentEnabled||incidentTimer||!incidentQueue.length&&!incidentBatch)return;
    incidentTimer=root.setTimeout(()=>{incidentTimer=null;flushIncidents()},delay);
}
function storeIncidents(){try{root.sessionStorage.setItem(INCIDENT_KEY,JSON.stringify({queue:incidentQueue,batch:incidentBatch}))}catch(_){}}
function reportIncident(kind,reason){
    if(!incidentEnabled||!INCIDENT_KINDS.includes(kind)||!INCIDENT_REASONS.includes(reason))return;
    const k=kind+':'+reason,now=Date.now();
    if(now-(recentIncident.get(k)||0)<15000)return;
    recentIncident.set(k,now);
    incidentQueue.push({kind,reason});incidentQueue=incidentQueue.slice(-80);storeIncidents();scheduleIncident();
}
function newIncidentId(){
    const bytes=new Uint8Array(16);root.crypto.getRandomValues(bytes);
    return Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join('');
}
function cleanIncidentEvents(a){
    return Array.isArray(a)?a.filter(e=>e&&INCIDENT_KINDS.includes(e.kind)&&INCIDENT_REASONS.includes(e.reason)).slice(-80).map(e=>({kind:e.kind,reason:e.reason})):[];
}
async function flushIncidents(){
    try {
        if (/^\d{8}$/.test(String(new URLSearchParams(location.search).get('room')||""))
          || (typeof currentRoomCode!=="undefined" && /^\d{8}$/.test(String(currentRoomCode||"")))
          || (typeof peerConn!=="undefined" && peerConn?._directCreate)) return;
    } catch (_) {}
    if(!incidentEnabled||incidentSending||(!incidentQueue.length&&!incidentBatch))return;
    if(root.navigator?.onLine===false){scheduleIncident(60000);return;}
    incidentSending=true;let timer;
    try{
        if(!incidentBatch){
            const id=newIncidentId();
            incidentBatch={id,created:Date.now(),events:incidentQueue.splice(0,20)};storeIncidents();
        }
        // A retry after a lost response retains the same batch ID, including across reload.
        if(Date.now()-incidentBatch.created>=47*3600000){incidentBatch=null;storeIncidents();return;}
        const ctrl=new AbortController();timer=root.setTimeout(()=>ctrl.abort(),8000);
        const r=await root.fetch('https://api-gen-beta.vercel.app/api/play-incidents?batch='+incidentBatch.id,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(incidentBatch.events),credentials:'omit',cache:'no-store',signal:ctrl.signal});
        if(r.ok||r.status===400){incidentBatch=null;storeIncidents();}
    }catch(_){/* keep the batch intact for the next retry */}
    finally{root.clearTimeout(timer);incidentSending=false;scheduleIncident(60000)}
}
function initIncidents(){
    if(incidentEnabled)return;
    incidentEnabled=true;
    try{
        const a=JSON.parse(root.sessionStorage.getItem(INCIDENT_KEY)||'[]');
        incidentQueue=cleanIncidentEvents(Array.isArray(a)?a:a?.queue);
        const b=a?.batch;
        if(b&&/^[a-f0-9]{32}$/.test(b.id)&&Number.isFinite(b.created)&&Date.now()-b.created<47*3600000){
            const events=cleanIncidentEvents(b.events).slice(0,20);
            if(events.length)incidentBatch={id:b.id,created:b.created,events};
        }
    }catch(_){}
    root.addEventListener('online',()=>scheduleIncident(1000));
    scheduleIncident(1000);
}
function incidentFromNetwork(label,phase,status){
    if(phase==='http-error'&&label==='cloud.put-session'&&status===409)return;
    if(!['timeout','error','http-error'].includes(phase))return;
    const kind=label.startsWith('peerjs.cdn.')?'peerjs':label.startsWith('cloud.')||label.startsWith('room.')?'cloud':label.startsWith('library.')||label.startsWith('pool.')?'loading':null;
    if(kind)reportIncident(kind,phase);
}
root.initPlayIncidents=initIncidents;root.reportPlayIncident=reportIncident;

root.playNetworkFetch=boundedFetch;root.recordPlayNetworkEvent=record;root.getPlayNetworkTrace=read;root.clearPlayNetworkTrace=clear;
if(typeof module!=='undefined'&&module.exports)module.exports={boundedFetch,record,read,clear};
})(typeof window!=='undefined'?window:globalThis);
