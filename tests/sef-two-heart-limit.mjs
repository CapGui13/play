import assert from 'node:assert/strict';
import {experimentalSefDecision as d,fitEvaluation} from '../creole/v1/sef-conventions.mjs';
function pos(dealer,bids,hand,vul='None'){const s='NESW',i=s.indexOf(dealer),seq=bids.flatMap(c=>[c,'PASS']);return {dealer,seat:s[(i+seq.length)%4],history:seq.map((call,j)=>({call,seat:s[(i+j)%4]})),hand,vul,twoHeartLimit:true,completionStops:true};}
for(const dealer of 'NESW'){
 const call=(b,h,v)=>d(pos(dealer,b,h,v))?.call;
 const h='KQJ8.K8.KT73.652';
 assert.equal(call(['1H','1S','2H'],h),'3H');
 assert.notEqual(call(['1H','1S','2H'],'AQJ8.KQ8.AJ73.65'),'3H');
 assert.equal(call(['1H','1S','2H','3H'],'K87.AQT986.72.J5'),'PASS');
 assert.equal(call(['1H','1S','2H','3H'],'AK7.AQT986.K2.85'),'4H');
}
console.log('16 two-heart limit rotations passed');
