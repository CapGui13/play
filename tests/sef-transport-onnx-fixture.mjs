import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
import {encode} from '../creole/v1/feature-encoder.mjs';import {createResearchTransport} from '../creole/v1/sef-transport-prototype.mjs';
export async function makeFixture(){
 const ortDir=process.env.CREOLE_ORT_DIR||path.resolve('node_modules/onnxruntime-web/dist');
 const ort=await import(pathToFileURL(path.join(ortDir,'ort.wasm.min.mjs')).href);
 const hash=b=>createHash('sha256').update(b).digest('hex');
 const model=fs.readFileSync(process.env.CREOLE_MODEL||'model.onnx'),wasm=fs.readFileSync(path.join(ortDir,'ort-wasm-simd-threaded.wasm'));
 assert.equal(hash(model),'e0ce3c26176e4002ecca261c8ea6747a6be81dcc0dc87c8a4a745218624b1b94');assert.equal(hash(wasm),'4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d');ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=wasm;
 const sess=await ort.InferenceSession.create(model,{executionProviders:['wasm']});
 return {transport:createResearchTransport({infer:async q=>{const f=encode(q);const o=await sess.run({x:new ort.Tensor('float32',f.x,[f.T,1272]),events:new ort.Tensor('int64',f.events,[f.T]),rel:new ort.Tensor('int64',f.rel,[f.T]),systems:new ort.Tensor('int64',f.systems,[2])});return o.logits.data;}}),close:()=>sess.release()};
}
