// Standalone prototype. Apache-2.0 upstream: Henning Sperr, Creole.
// This file and converted weights will need the upstream LICENSE/NOTICE at distribution.
import * as ort from './node_modules/onnxruntime-web/dist/ort.wasm.min.mjs';
import {ASSETS,readVerified,cacheAsset} from './asset-cache.mjs';
import {encode,legalCalls} from './feature-encoder.mjs';
import {createResearchTransport} from './sef-transport-prototype.mjs';
ort.env.wasm.numThreads=1;
ort.env.wasm.wasmPaths=new URL('./node_modules/onnxruntime-web/dist/',import.meta.url).href;
let sessionPromise; const C=['C','D','H','S','N'];
const WASM_BYTES=14848852, MODEL_BYTES=52747305;
function callName(i){return i===35?'PASS':i===36?'X':i===37?'XX':`${1+Math.floor(i/5)}${C[i%5]}`;}
function bootError(code,message){return Object.assign(Error(message||code),{code});}
function notify(id,stage,loaded,total){self.postMessage({id,kind:'progress',stage,loaded,total});}
// Read the actual decoded byte count, not Content-Length (GitHub Pages may gzip).
// Preallocate exactly once; no array of chunks or concatenation of the 50MB model.
async function asset(id,kind,relative,total,fresh,cachedOnly){
 const a=ASSETS.find(x=>x.kind===kind);
 try {
  notify(id,kind+'-download',0,total);
  let b=await readVerified(a);
  if(!b&&!cachedOnly){await cacheAsset(a,{onProgress:(loaded,total)=>notify(id,kind+'-download',loaded,total)}); b=await readVerified(a);}
  if(b){notify(id,kind+'-download',total,total);return new Uint8Array(b);}
 }catch(e){if(cachedOnly)throw bootError(kind+'-cache',String(e));}
 if(cachedOnly)throw bootError(kind+'-cache-miss');
 const url=new URL(relative,import.meta.url);
 if(fresh)url.searchParams.set('__creole_fresh','1');
 notify(id,kind+'-download',0,total);
 let response;
 try{response=await fetch(url.href,fresh?{cache:'reload'}:undefined);}
 catch(e){throw bootError(kind+'-network',String(e));}
 if(!response.ok)throw bootError(kind+'-http-'+response.status);
 if(!response.body||typeof response.body.getReader!=='function'){
  let bytes;
  try{bytes=new Uint8Array(await response.arrayBuffer());}catch(e){throw bootError(kind+'-body',String(e));}
  if(bytes.length!==total)throw bootError(kind+'-length');
  notify(id,kind+'-download',total,total);return bytes;
 }
 const reader=response.body.getReader(),bytes=new Uint8Array(total);
 let loaded=0,lastSentAt=-Infinity;
 try{
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   if(loaded+value.byteLength>total)throw bootError(kind+'-length');
   bytes.set(value,loaded);loaded+=value.byteLength;
   const now=performance.now();
   if(now-lastSentAt>=500 || loaded===total){notify(id,kind+'-download',loaded,total);lastSentAt=now;}
  }
 }catch(e){try{await reader.cancel();}catch(_){};throw e.code?e:bootError(kind+'-body',String(e));}
 finally{try{reader.releaseLock();}catch(_){}}
 if(loaded!==total)throw bootError(kind+'-length');
 return bytes;
}
function session(id,fresh=false,cachedOnly=false){
 return sessionPromise??=(async()=>{
  notify(id,'worker-ready');
  let model;
  try{
   ort.env.wasm.wasmBinary=await asset(id,'wasm','./node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm',WASM_BYTES,fresh,cachedOnly);
   model=await asset(id,'model','./creole-bids-half-storage.onnx',MODEL_BYTES,fresh,cachedOnly);
   notify(id,'session-init');
   try{return await ort.InferenceSession.create(model,{executionProviders:['wasm']});}
   catch(e){throw bootError('session-init',String(e));}
  }finally{model=undefined;ort.env.wasm.wasmBinary=undefined;}
 })().catch(e=>{sessionPromise=undefined;throw e;});
}
let researchCount=0;
const research=createResearchTransport({infer:async q=>{
 const f=encode(q);if(f.systems.some(x=>x<0n))throw Error('unsupported system');
 const s=await session('sef-research');researchCount++;
 const v=await s.run({x:new ort.Tensor('float32',f.x,[f.T,1272]),events:new ort.Tensor('int64',f.events,[f.T]),rel:new ort.Tensor('int64',f.rel,[f.T]),systems:new ort.Tensor('int64',f.systems,[2])});
 return v.logits.data;
}});
let tail=Promise.resolve();self.onmessage=({data})=>{tail=tail.then(async()=>{let id=data?.id;try{const start=performance.now();if(data.kind==='sef-ready'){await session(id,!!data.freshAssets,!!data.cachedOnly);self.postMessage({id,ok:true,...research.ready()});return;}if(data.kind==='sef-count'){self.postMessage({id,ok:true,count:researchCount});return;}if(data.kind==='sef-bid'){const result=await research.bid(data.packet);self.postMessage({id,ok:true,...result});return;}if(data.kind==='init'){await session(id,!!data.freshAssets,!!data.cachedOnly);self.postMessage({id,ok:true,ms:performance.now()-start});return;}if(data.kind!=='bid')throw Error('unknown message kind');const q=data.position;const mask=legalCalls(q.history);if(q.history.length>=47){self.postMessage({id,ok:true,call:'PASS',index:35,ms:0,cutoff:true});return;}const f=encode(q);if(f.systems.some(x=>x<0n))throw Error('unsupported system');const s=await session(id);const v=await s.run({x:new ort.Tensor('float32',f.x,[f.T,1272]),events:new ort.Tensor('int64',f.events,[f.T]),rel:new ort.Tensor('int64',f.rel,[f.T]),systems:new ort.Tensor('int64',f.systems,[2])});let pick=-1,best=-Infinity;for(let i=0;i<38;i++)if(mask[i]&&Number.isFinite(v.logits.data[i])&&v.logits.data[i]>best){best=v.logits.data[i];pick=i;}if(pick<0)throw Error('no valid model decision');self.postMessage({id,ok:true,index:pick,call:callName(pick),ms:performance.now()-start});}catch(e){self.postMessage({id,ok:false,error:String(e),code:e?.code||'worker-failed'});}});};
