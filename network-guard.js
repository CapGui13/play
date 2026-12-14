/* PLAY — délai réseau incluant le corps, traces locales sans données de partie. */
(function(root) {
'use strict';
const KEY='playNetworkTraceV1', MAX=160;
let memory=[], seq=0;
function read() {
    try { const a=JSON.parse(root.localStorage.getItem(KEY)||'[]'); if(Array.isArray(a)) return a.slice(-MAX); } catch (_) {}
    return memory.slice();
}
function record(label,phase,detail={}) {
    const e={at:Date.now(),label:String(label).slice(0,100),phase};
    if(Number.isFinite(detail.ms)) e.ms=Math.round(detail.ms);
    if(Number.isFinite(detail.status)) e.status=detail.status;
    if(typeof detail.id==='string') e.id=detail.id;
    memory=[...read(),e].slice(-MAX);
    try { root.localStorage.setItem(KEY,JSON.stringify(memory)); } catch (_) {}
    return e;
}
function clear(){memory=[];try{root.localStorage.removeItem(KEY)}catch(_){}}
async function boundedFetch(label,url,options={},timeoutMs=12000){
    const started=Date.now(),id=started.toString(36)+'-'+Math.random().toString(36).slice(2,8)+'-'+(++seq);
    const controller=new AbortController(), upstream=options.signal;
    let timer,timedOut=false;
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
            // fetch se résout aux en-têtes ; attendre aussi le corps.
            if(typeof r.clone==='function') await r.clone().arrayBuffer();
            return r;
        })();
        const r=await Promise.race([request,deadline]);
        record(label,r.ok?'ok':'http-error',{id,ms:Date.now()-started,status:r.status});
        return r;
    }catch(error){
        record(label,timedOut?'timeout':controller.signal.aborted?'aborted':'error',{id,ms:Date.now()-started});
        if(timedOut){const e=new Error('Délai réseau dépassé : '+label);e.name='TimeoutError';throw e;}
        throw error;
    }finally{clearTimeout(timer);if(upstream)upstream.removeEventListener('abort',forwardAbort);}
}

// A bounded, local-only record of the last failed room creation. Never stores
// error messages, URLs, credentials, pseudonyms, or game contents.
const ENTRY_ACTIVE='playEntryActiveV1',ENTRY_LAST='playEntryLastIncidentV1';
let entry=null,lastIncident=null;
function getEntryStorage(key){try{return JSON.parse(root.localStorage.getItem(key)||'null')}catch(_){return null}}
function putEntryStorage(key,value){try{root.localStorage.setItem(key,JSON.stringify(value))}catch(_){}}
function deleteEntryStorage(key){try{root.localStorage.removeItem(key)}catch(_){}}
function entrySnapshot(){return entry?{...entry,trace:read().filter(e=>e.at>=entry.started).slice(-80)}:null}
function persistEntry(){if(entry)putEntryStorage(ENTRY_ACTIVE,entrySnapshot())}
function finishEntry(outcome){
    if(!entry)return;
    const snapshot={...entrySnapshot(),outcome,ended:Date.now()};
    if(outcome!=='success'){lastIncident=snapshot;putEntryStorage(ENTRY_LAST,snapshot)}
    entry=null;deleteEntryStorage(ENTRY_ACTIVE);
}
function recoverEntry(){
const interrupted=getEntryStorage(ENTRY_ACTIVE);
if(interrupted&&Number.isFinite(interrupted.started)&&Date.now()-interrupted.started<7*86400000){
    lastIncident={...interrupted,outcome:'interrupted-or-reloaded',ended:Date.now()};
    putEntryStorage(ENTRY_LAST,lastIncident);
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
        entry.gaps=entry.gaps.slice(-12);record('entry.timer-gap','milestone',{ms:gap});persistEntry();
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
    root.addEventListener('error',e=>entryError(e.target===root?'javascript-error':'resource-error'),true);
    root.addEventListener('unhandledrejection',()=>entryError('unhandled-rejection'));
    root.addEventListener('pagehide',()=>{if(entry){entryError('pagehide');persistEntry()}});
    if(root.document)root.document.addEventListener('visibilitychange',()=>{if(entry){entryError('visibility-'+root.document.visibilityState);persistEntry()}});
}
root.recoverPlayEntryDiagnostic=recoverEntry;root.beginPlayEntryDiagnostic=beginEntry;root.stagePlayEntryDiagnostic=entryStage;
root.tickPlayEntryDiagnostic=entryTick;root.finishPlayEntryDiagnostic=finishEntry;
root.getPlayEntryDiagnostic=getEntryDiagnostic;

root.playNetworkFetch=boundedFetch;root.recordPlayNetworkEvent=record;root.getPlayNetworkTrace=read;root.clearPlayNetworkTrace=clear;
if(typeof module!=='undefined'&&module.exports)module.exports={boundedFetch,record,read,clear};
})(typeof window!=='undefined'?window:globalThis);
