// Standalone prototype. Apache-2.0 upstream: Henning Sperr, Creole.
// This file and converted weights will need the upstream LICENSE/NOTICE at distribution.
import * as ort from './node_modules/onnxruntime-web/dist/ort.wasm.min.mjs';
import {encode,legalCalls} from './feature-encoder.mjs';
ort.env.wasm.numThreads=1;
ort.env.wasm.wasmPaths=new URL('./node_modules/onnxruntime-web/dist/',import.meta.url).href;
let sessionPromise; const C=['C','D','H','S','N'];
function callName(i){return i===35?'PASS':i===36?'X':i===37?'XX':`${1+Math.floor(i/5)}${C[i%5]}`;}
function session(){return sessionPromise??=(async()=>{const url=new URL('./creole-bids-half-storage.onnx',import.meta.url);return await ort.InferenceSession.create(url.href,{executionProviders:['wasm']});})().catch(e=>{sessionPromise=undefined;throw e;});}
let tail=Promise.resolve();self.onmessage=({data})=>{tail=tail.then(async()=>{let id=data?.id;try{const start=performance.now();if(data.kind==='init'){await session();self.postMessage({id,ok:true,ms:performance.now()-start});return;}if(data.kind!=='bid')throw Error('unknown message kind');const q=data.position;const mask=legalCalls(q.history);if(q.history.length>=47){self.postMessage({id,ok:true,call:'PASS',index:35,ms:0,cutoff:true});return;}const f=encode(q);if(f.systems.some(x=>x<0n))throw Error('unsupported system');const s=await session();const v=await s.run({x:new ort.Tensor('float32',f.x,[f.T,1272]),events:new ort.Tensor('int64',f.events,[f.T]),rel:new ort.Tensor('int64',f.rel,[f.T]),systems:new ort.Tensor('int64',f.systems,[2])});let pick=-1,best=-Infinity;for(let i=0;i<38;i++)if(mask[i]&&Number.isFinite(v.logits.data[i])&&v.logits.data[i]>best){best=v.logits.data[i];pick=i;}if(pick<0)throw Error('no valid model decision');self.postMessage({id,ok:true,index:pick,call:callName(pick),ms:performance.now()-start});}catch(e){self.postMessage({id,ok:false,error:String(e)});}});};
