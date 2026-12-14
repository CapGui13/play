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
root.playNetworkFetch=boundedFetch;root.recordPlayNetworkEvent=record;root.getPlayNetworkTrace=read;root.clearPlayNetworkTrace=clear;
if(typeof module!=='undefined'&&module.exports)module.exports={boundedFetch,record,read,clear};
})(typeof window!=='undefined'?window:globalThis);
