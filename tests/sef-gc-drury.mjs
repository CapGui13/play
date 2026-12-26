import assert from 'node:assert/strict';import {gcPassedDruryDecision} from '../creole/v1/sef-confirmed-v38.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let n=0;for(const dealer of 'NESW')for(const [calls,hand] of [[['PASS','PASS','1S','PASS'],'AT43.T852.AJ.654'],[['PASS','PASS','PASS','1H','PASS'],'AT7.QT64.K6.9542']]){
 const history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});const seat=currentTurnSeat(dealer,history),q={dealer,seat,history,hand,nativeCall:'3'+calls.find(x=>x.startsWith('1')).slice(1)};
 assert.equal(gcPassedDruryDecision(q).call,'2C');n++;
 assert.equal(gcPassedDruryDecision({...q,hand:'T2.KQ.Q532.A5432'}),null);n++;
 assert.equal(gcPassedDruryDecision({...q,nativeCall:'2C'}).call,'2C');n++;
 const noPass=[{seat:dealer,call:calls.find(x=>x.startsWith('1'))},{seat:currentTurnSeat(dealer,[{}]),call:'PASS'}];assert.equal(gcPassedDruryDecision({...q,dealer,seat:currentTurnSeat(dealer,noPass),history:noPass}),null);n++;
}
console.log(n+' assertions passed');
