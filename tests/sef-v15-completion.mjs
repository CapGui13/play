import assert from 'node:assert/strict';
import {experimentalSefDecision as decide} from '../creole/v1/sef-conventions.mjs';
function pos(bids,hand,dealer,nativeCall){const s='NESW',i=s.indexOf(dealer),a=bids.flatMap(c=>[c,'PASS']);return {dealer,seat:s[(i+a.length)%4],history:a.map((call,j)=>({seat:s[(i+j)%4],call})),hand,nativeCall,userAgreementV13:true,completionStops:true};}
for(const d of 'NESW'){
 for(const [b,h] of [
  [['1NT','3C','3S','3NT'],'AKQ83.KJ7.J85.Q2'],
  [['1NT','3C','3S','4S'],'AKQ83.KJ7.J85.Q2'],
  [['1NT','3C','3D','3H','4S'],'KQ83.KJ7.Q85.972'],
  [['1H','1S','1NT','4H'],'K87.AQJ83.82.K92'],
  [['1S','2C','2D','4S'],'AQJ83.K87.82.K92']
 ]){const p=pos(b,h,d,'4NT');assert.equal(decide(p)?.call,'PASS',JSON.stringify([b,h,d]));assert.notEqual(decide({...p,completionStops:false})?.rule,decide(p)?.rule);}
 const high=pos(['1S','2C','2D','4S'],'AKQJ83.AK7.AK7.5',d,'4NT');
 assert.notEqual(decide(high)?.rule,'major-delayed-game-stop');
 const dsDifferent=pos(['1NT','3C','3S','4H'],'AKQ83.KJ7.J85.Q2',d,'4NT');
 assert.notEqual(decide(dsDifferent)?.rule,'double-stayman-opener-stop');
}
console.log(JSON.stringify({pass:true,rotated:28}));
for(const d of 'NESW'){
 const p=pos(['1S','2C','3C'],'QJ83.K87.AQ7.932',d,'PASS');
 assert.equal(decide(p)?.call,'4S');assert.equal(decide({...p,completionStops:false})?.call,undefined);
 const genuineFit=pos(['1S','2C','3C'],'KQ3.AQ8.KQ7.A832',d,'4C');
 assert.equal(decide(genuineFit),null);
 const newSuit=pos(['1H','1S','3C'],'AKQ83.KQ7.82.K92',d,'PASS');
 assert.equal(decide(newSuit)?.call,'3H');
}
console.log(JSON.stringify({pass:true,additionalRotations:12}));
