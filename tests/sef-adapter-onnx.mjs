// Research-only verification with the actual local ONNX model, no network.
// Diagnostic corpus: first 100 boards and every additional masked position.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {encode} from '../creole/v1/feature-encoder.mjs';
import {createSefResearchAdapter,prepareSefRequest} from '../creole/v1/sef-single-call-adapter.mjs';
import {selectMaskedBid} from '../creole/v1/sef-masked-bid.mjs';
const profile=process.env.SEF_RESEARCH_PROFILE||'v37';
const dir=process.argv[2]||'random-holdout-v37',resultFile=process.argv[3]||'random-holdout-v37-v37.json';
const ortDir=process.env.CREOLE_ORT_DIR||path.resolve('node_modules/onnxruntime-web/dist');
const ort=await import(pathToFileURL(path.join(ortDir,'ort.wasm.min.mjs')).href);
const hash=b=>createHash('sha256').update(b).digest('hex');
const model=fs.readFileSync(process.env.CREOLE_MODEL||'model.onnx'),wasm=fs.readFileSync(path.join(ortDir,'ort-wasm-simd-threaded.wasm'));
assert.equal(hash(model),'e0ce3c26176e4002ecca261c8ea6747a6be81dcc0dc87c8a4a745218624b1b94');
assert.equal(hash(wasm),'4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d');
ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=wasm;
const session=await ort.InferenceSession.create(model,{executionProviders:['wasm']});
const corpus=JSON.parse(fs.readFileSync(path.join(dir,'tables-top16.json'))).boards,byId=new Map(corpus.map(b=>[b.id,b])),res=JSON.parse(fs.readFileSync(resultFile)).results;
let positions=0,projections=0,conflicts=0,inferences=0;
for(const [bi,b] of res.entries()){
 const board=byId.get(b.id);assert(board);
 for(const team of ['ns','ew']){
  const auction=b[team],acts=new Map(auction.activations.map(x=>[x.at,x]));let pending=false,profileBlocked=false;
  for(let i=0;i<auction.history.length;i++){
   const step=auction.history[i];if(!team.toUpperCase().includes(step.seat))continue;
   const activation=acts.get(i),expected=activation?.base??step.call;
   const input={dealer:board.dealer,seat:step.seat,hand:board.hands[step.seat],vul:board.vul,history:auction.history.slice(0,i),pending,profileBlocked};
   const prepared=prepareSefRequest({...input,profile}),check=bi<100||prepared.requiresMask||activation?.rule?.startsWith('gc');
   let count=0;
   const adapter=createSefResearchAdapter({profile,strict:false,supportsMaskedBid:true,askBid:async q=>{
    count++;
    if(!check)return {call:expected};
    assert.deepEqual(Object.keys(q.position).sort(),['dealer','hand','history','system','theirSystem','vul']);
    const f=encode(q.position);
    const v=await session.run({x:new ort.Tensor('float32',f.x,[f.T,1272]),events:new ort.Tensor('int64',f.events,[f.T]),rel:new ort.Tensor('int64',f.rel,[f.T]),systems:new ort.Tensor('int64',f.systems,[2])});inferences++;
    const selected=selectMaskedBid(v.logits.data,q.position.history,q.allowedCalls);
    assert.equal(selected.call,expected,JSON.stringify({id:b.id,team,i,expected,selected}));
    if(q.allowedCalls)projections++;
    return selected;
   }});
   const outcome=await adapter.decide(input);
   assert.equal(count,1);assert.equal(outcome.call,step.call,JSON.stringify({id:b.id,team,i,expected,rule:outcome.rule}));assert.equal(outcome.rule,activation?.rule??null);
   pending=outcome.pending;profileBlocked=outcome.profileBlocked;if(outcome.conflict&&check)conflicts++;if(check)positions++;
  }
  assert.equal(profileBlocked,auction.profileBlocked);
 }
}
assert.equal(positions,inferences);await session.release();
console.log(JSON.stringify({profile,boards:res.length,firstBoardsActuallyInferred:100,positions,projections,conflicts,inferences,maxRequests:1,parity:'exact',remainingPositions:'replay only',network:false}));
