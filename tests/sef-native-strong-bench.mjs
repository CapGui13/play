import fs from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {encode,legalCalls} from '../creole/v1/feature-encoder.mjs';
import {strongAceResponse} from '../creole/v1/sef-opening-conventions.mjs';
const source=fs.readFileSync(new URL('../creole/v1/feature-encoder.mjs',import.meta.url),'utf8'),systems=JSON.parse(source.match(/const systems=(\[[^\n]*\]);/)[1]);
const ortDir=process.env.CREOLE_ORT_DIR,modelPath=process.env.CREOLE_MODEL;
assert(ortDir&&modelPath);
const ort=await import(pathToFileURL(path.join(ortDir,'ort.wasm.min.mjs')).href);
const hash=b=>createHash('sha256').update(b).digest('hex');
const model=fs.readFileSync(modelPath),wasm=fs.readFileSync(path.join(ortDir,'ort-wasm-simd-threaded.wasm'));
assert.equal(hash(model),'e0ce3c26176e4002ecca261c8ea6747a6be81dcc0dc87c8a4a745218624b1b94');assert.equal(hash(wasm),'4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d');
ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=wasm;
const session=await ort.InferenceSession.create(model,{executionProviders:['wasm']});
const rows=[],seats='NESW';
const boards=JSON.parse(fs.readFileSync(path.join(process.argv[2]||'opening-stress','tables-top16.json'))).boards;
for(const b of boards){
 const base={id:b.id,dealer:b.dealer,vul:b.vul,hand:b.hands[b.dealer],history:[]};
 const responder=seats[(seats.indexOf(b.dealer)+2)%4];
 if(b.family==='strong-22-23'){
  rows.push({...base,family:'opening-22-23',expected:['2C']});
  rows.push({...base,family:'relay-2C',hand:b.hands[responder],history:['2C','PASS'],expected:['2D']});
 }else if(b.family==='strong-24-plus'){
  rows.push({...base,family:'opening-24+',expected:['2D']});
  const response=strongAceResponse(b.hands[responder],'color-rank');
  if(response)rows.push({...base,family:'CRM-response',hand:b.hands[responder],history:['2D','PASS'],expected:[response]});
 }else if(b.family==='weak-6D')rows.push({...base,family:'weak-6D-no-opening-2D',expected:['PASS','1D','3D']});
 else if(b.family==='strong-20-21-control')rows.push({...base,family:'opening-20-21',expected:['2NT']});
}
const call=i=>i===35?'PASS':i===36?'X':i===37?'XX':`${1+Math.floor(i/5)}${['C','D','H','S','NT'][i%5]}`;
const outputs=[];
for(const system of systems){
 let exact=0;
 const by={},decisions=[];
 for(const r of rows){
  const q={...r,system,theirSystem:'gib_bbo'},f=encode(q),mask=legalCalls(q.history);
  const v=await session.run({x:new ort.Tensor('float32',f.x,[f.T,1272]),events:new ort.Tensor('int64',f.events,[f.T]),rel:new ort.Tensor('int64',f.rel,[f.T]),systems:new ort.Tensor('int64',f.systems,[2])});
  let idx=-1,best=-Infinity;for(let i=0;i<38;i++)if(mask[i]&&Number.isFinite(v.logits.data[i])&&v.logits.data[i]>best){best=v.logits.data[i];idx=i;}
  assert(idx>=0);const actual=call(idx),ok=r.expected.includes(actual),z=by[r.family]??={n:0,exact:0};z.n++;z.exact+=Number(ok);exact+=Number(ok);decisions.push({id:r.id,family:r.family,actual,expected:r.expected});
 }
 outputs.push({system,exact,total:rows.length,by,decisions});console.log(system,exact+'/'+rows.length,JSON.stringify(by));
}
outputs.sort((a,b)=>b.exact-a.exact);fs.writeFileSync(process.argv[3]||'native-strong-bench.json',JSON.stringify({rows,outputs},null,2));await session.release();
