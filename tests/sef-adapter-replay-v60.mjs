// Replays actual model outputs captured by the V37 benchmark, with no network
// or new inference. Verifies that the isolated adapter reproduces its calls.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createSefResearchAdapter} from '../creole/v1/sef-single-call-adapter.mjs';
const profile=process.env.SEF_PROFILE||'v37';
const dir=process.argv[2]||'top16',resultFile=process.argv[3]||'top16-v37-v37.json';const corpus=JSON.parse(fs.readFileSync(path.join(dir,'tables-top16.json'))).boards,byId=new Map(corpus.map(b=>[b.id,b])),res=JSON.parse(fs.readFileSync(resultFile)).results;
let positions=0,projections=0,conflicts=0,uncovered=0;for(const b of res){const board=byId.get(b.id);assert(board);for(const team of ['ns','ew']){const auction=b[team],acts=new Map(auction.activations.map(x=>[x.at,x]));let pending=false,profileBlocked=false;for(let i=0;i<auction.history.length;i++){
 const step=auction.history[i];if(!team.toUpperCase().includes(step.seat))continue;const activation=acts.get(i),expected=activation?.base??step.call;let count=0;
 const adapter=createSefResearchAdapter({strict:process.env.SEF_STRICT==='1',supportsMaskedBid:true,profile,askBid:async q=>{count++;if(q.allowedCalls)projections++;assert.equal(q.position.hand,board.hands[step.seat]);assert.deepEqual(Object.keys(q.position).sort(),['dealer','hand','history','system','theirSystem','vul']);return {call:expected};}});
 const outcome=await adapter.decide({dealer:board.dealer,seat:step.seat,hand:board.hands[step.seat],vul:board.vul,history:auction.history.slice(0,i),pending,profileBlocked});
 assert.equal(count,1);assert.equal(outcome.call,step.call,JSON.stringify({id:b.id,team,i,expected,rule:outcome.rule}));assert.equal(outcome.rule,activation?.rule??null,JSON.stringify({id:b.id,team,i,expected}));pending=outcome.pending;profileBlocked=outcome.profileBlocked;if(outcome.conflict)conflicts++;if(outcome.coverage==='unresolved-continuation')uncovered++;positions++;
 }assert.equal(profileBlocked,auction.profileBlocked);}}
console.log(JSON.stringify({boards:res.length,positions,projections,conflicts,uncovered,maxRequests:1,parity:'exact'}));
