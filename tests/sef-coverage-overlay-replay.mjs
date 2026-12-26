// Reclassify actual prior model decisions without changing bids, masked inputs
// or scores. Assert exact calls on every replayed candidate-side position.
import fs from 'node:fs';import assert from 'node:assert/strict';import {createSefResearchAdapter} from '../creole/v1/sef-single-call-adapter.mjs';
const D=JSON.parse(fs.readFileSync('v69-uniform-full/tables-top16.json')).boards,byId=new Map(D.map(b=>[b.id,b])),original=JSON.parse(fs.readFileSync('v69-uniform-full-result.json')).results,patch=JSON.parse(fs.readFileSync('v71-uniform-filtered-masked.json')).results,replacements=new Map(patch.map(b=>[b.id,b]));
const results=original.map(b=>replacements.get(b.id)||b),profile=process.env.SEF_PROFILE||'v73';
let positions=0,projections=0,conflicts=0,uncovered=0;const coveredBoards=[],resBoards=[],unknownBoards=[],remaining=[];
for(const b of results){const board=byId.get(b.id);let failed=false,res=false,unk=false;
 for(const team of ['ns','ew']){const auction=b[team],acts=new Map(auction.activations.map(x=>[x.at,x]));let pending=false,profileBlocked=false;
  for(let i=0;i<auction.history.length;i++){const step=auction.history[i];if(!team.toUpperCase().includes(step.seat))continue;const expected=acts.get(i)?.base??step.call;let count=0;
   const adapter=createSefResearchAdapter({profile,strict:false,supportsMaskedBid:true,askBid:async q=>{count++;if(q.allowedCalls){projections++;assert(q.allowedCalls.includes(expected));}assert.equal(q.position.hand,board.hands[step.seat]);return {call:expected};}});
   const outcome=await adapter.decide({dealer:board.dealer,seat:step.seat,hand:board.hands[step.seat],vul:board.vul,history:auction.history.slice(0,i),pending,profileBlocked});
   assert.equal(count,1);assert.equal(outcome.call,step.call,JSON.stringify({id:b.id,team,i,expected,actual:outcome.call,rule:outcome.rule}));pending=outcome.pending;profileBlocked=outcome.profileBlocked;positions++;
   if(outcome.conflict){conflicts++;failed=true;res=true;remaining.push({id:b.id,team,at:i,kind:outcome.conflict,call:step.call,history:auction.history.slice(0,i)});}
   if(outcome.coverage==='unresolved-continuation'){uncovered++;failed=true;unk=true;remaining.push({id:b.id,team,at:i,kind:'unresolved-continuation',call:step.call,history:auction.history.slice(0,i)});}
  }
 }
 if(!failed)coveredBoards.push(b.id);if(res)resBoards.push(b.id);if(unk)unknownBoards.push(b.id);
}
const summary={profile,boards:results.length,positions,projections,conflicts,uncovered,strictBoards:coveredBoards.length,reservedBoards:resBoards.length,uncoveredBoards:unknownBoards.length,capturedCallsExact:true,maxRequests:1,score:results.reduce((a,b)=>a+b.imp,0)};
fs.writeFileSync('v73-coverage-overlay-'+profile+'.json',JSON.stringify({summary,coveredBoards,resBoards,unknownBoards,remaining}));console.log(JSON.stringify(summary));
