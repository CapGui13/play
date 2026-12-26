// Local loopback HTTP + Worker transport proof, no Railway/production access.
import fs from 'node:fs';import assert from 'node:assert/strict';import {Worker} from 'node:worker_threads';import http from 'node:http';
import {prepareSefRequest,resolveSefResponse} from '../creole/v1/sef-single-call-adapter.mjs';
import {supportsMaskCapability,validateResearchBid,createResearchTransport} from '../creole/v1/sef-transport-prototype.mjs';
import {makeFixture} from './sef-transport-onnx-fixture.mjs';
const positions=[];
for(const [dir,file] of [['random-v45-holdout','random-v45-holdout-candidate.json'],['gc-double-v38-holdout','gc-double-v38-gcx.json'],['gc-minor-v38-holdout','gc-minor-v43-55.json']]){
 const boards=new Map(JSON.parse(fs.readFileSync(dir+'/tables-top16.json')).boards.map(b=>[b.id,b])),res=JSON.parse(fs.readFileSync(file)).results;
 for(const [bi,b] of res.entries())for(const team of ['ns','ew']){
  let pending=false,profileBlocked=false;const auction=b[team],acts=new Map(auction.activations.map(x=>[x.at,x])),board=boards.get(b.id);
  for(const [i,step] of auction.history.entries()){
   if(!team.toUpperCase().includes(step.seat))continue;
   const act=acts.get(i),expected=act?.base??step.call;
   const p=prepareSefRequest({profile:'v45',dealer:board.dealer,seat:step.seat,hand:board.hands[step.seat],vul:board.vul,history:auction.history.slice(0,i),pending,profileBlocked});
   if(bi<3||p.requiresMask||act?.rule?.startsWith('gc'))positions.push({prepared:p,expected,final:step.call,rule:act?.rule??null});
   const r=resolveSefResponse(p,{call:expected});pending=r.pending;profileBlocked=r.profileBlocked;
  }
 }
}
const worker=new Worker(new URL('./sef-transport-worker.mjs',import.meta.url),{type:'module'});
let seq=0;const ask=(action,packet)=>new Promise((resolve,reject)=>{let id=++seq;const f=m=>{if(m.id!==id)return;worker.off('message',f);m.error?reject(Object.assign(Error(m.error),{code:m.error})):resolve(m.result);};worker.on('message',f);worker.postMessage({id,action,packet});});
assert(supportsMaskCapability(await ask('ready')));const fixture=await makeFixture();const t=fixture.transport;
const server=http.createServer(async(req,res)=>{try{
 let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>16000)throw Error('oversize');}
 const packet=JSON.parse(raw);const result=packet.action==='ready'?t.ready():await t.bid(packet);
 res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(result));
 }catch(e){res.writeHead(400,{'Content-Type':'application/json'});res.end(JSON.stringify({error:e.code||'invalid'}));}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const post=async packet=>{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(packet)});const j=await r.json();if(!r.ok)throw Object.assign(Error(j.error),{code:j.error});return j;};
assert(supportsMaskCapability(await post({action:'ready'})));assert(!supportsMaskCapability({ready:true,version:t.ready().version}));
const bad={action:'bid',position:{...positions[0].prepared.request.position,otherHands:['hidden']}};
await assert.rejects(ask('bid',bad),{code:'invalid-position'});await assert.rejects(post(bad),{code:'invalid-position'});
const invalidMask={action:'bid',position:positions[0].prepared.request.position,allowedCalls:['PASS','PASS']};await assert.rejects(ask('bid',invalidMask),{code:'invalid-mask'});await assert.rejects(post(invalidMask),{code:'invalid-mask'});
assert.equal(await ask('count'),0);assert.equal(t.count(),0);
let masks=0;for(const {prepared,expected,final,rule} of positions){
 const packet={action:'bid',...prepared.request};
 const [local,remote]=await Promise.all([ask('bid',packet),post(packet)]);
 assert.equal(local.call,remote.call);assert.equal(local.call,expected);
 const result=resolveSefResponse(prepared,local);assert.equal(result.call,final);assert.equal(result.rule,rule);
 if(packet.allowedCalls)masks++;
}
assert.equal(await ask('count'),positions.length);assert.equal(t.count(),positions.length);
console.log(JSON.stringify({positions:positions.length,masks,workerInferences:positions.length,httpInferences:positions.length,identical:true,invalidRequestsRejected:4,externalNetwork:false}));
await ask('close');await worker.terminate();await fixture.close();await new Promise(r=>server.close(r));
