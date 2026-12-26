import assert from 'node:assert/strict';
import {experimentalSefDecision as d} from '../creole/v1/sef-conventions.mjs';
function pos(dealer,bids,hand,nativeCall='PASS'){const seat='NESW',i=seat.indexOf(dealer),seq=bids.flatMap(c=>[c,'PASS']);return {dealer,seat:seat[(i+seq.length)%4],history:seq.map((call,j)=>({call,seat:seat[(i+j)%4]})),hand,nativeCall,delayedSlamControls:true};}
for(const dealer of 'NESW'){
 const call=(b,h,n)=>d(pos(dealer,b,h,n))?.call;
 assert.equal(call(['1S','2C','2S','3S'],'AKJ84.A5.KQ6.T73'),'4D');
 assert.equal(call(['1S','2C','2S','3S'],'AKJ84.A5.KQ6.K73'),'4NT');
 assert.equal(call(['1S','2C','2S','3S'],'QT984.A5.KQ6.K73'),'4S');
 assert.equal(call(['1S','2C','2S','3S','4NT'],'Q73.KQ8.AJ.AK943'),'5S');
 // Without explicit 2/1 fit the new rule stays off.
 assert.notEqual(d(pos(dealer,['1H','1S','2H','3H'],'A54.AKT985.K653.'))?.rule,'delayed-slam-control');
 const legacy={...pos(dealer,['1S','2C','2S','3S'],'AKJ84.A5.KQ6.K73'),delayedSlamControls:false};assert.notEqual(d(legacy)?.rule,'delayed-slam-blackwood');
}
console.log('24 delayed-fit controls rotations passed');
const {inferDelayedKeycardCount:infer}=await import('../creole/v1/sef-conventions.mjs');
const q={hand:'AJ952.K754.Q5.A2',trump:'S',reply:'5C',partnerOpener:true,partnerSide:'H',partnerControls:['D']};
const a=infer(q);assert.deepEqual(a,infer(q));assert(a.accepted>0);assert(a.confidence>=0.5&&a.confidence<=1);
assert.equal(infer({...q,reply:'5H'}),null);
const impossible=infer({...q,hand:'AKQJT.AK.AK.AKJ2'});assert(impossible===null||impossible.selected===null);
console.log('deterministic keycard inference: no actual hidden hands, high-confidence guard');
const {delayedFitKeycardView:view}=await import('../creole/v1/sef-conventions.mjs');
for(const d of 'NESW'){
 const p=pos(d,['1S','2C','2D','3S','4D','4NT'],'AKJ84.A5.KQ6.T73');
 const v=view(p);assert(v);assert.equal(v.history.map(x=>x.call).join(' '),'1S PASS 2C PASS 2D PASS 3S PASS 4S PASS 4NT PASS');
 const z=pos(d,['1S','2C','2D','3S','4C','4D','4NT','5C'],'AKJ84.A5.KQ6.T73');
 const w=view(z);assert(w);assert.equal(w.history.map(x=>x.call).join(' '),'1S PASS 2C PASS 2D PASS 3S PASS 4NT PASS 5C PASS');
 const bad={...p,history:p.history.map((x,i)=>i===1?{...x,call:'X'}:x)};assert.equal(view(bad),null);
}
console.log('12 canonical public-auction projections passed');
