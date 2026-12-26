import assert from 'node:assert/strict';import {gcNaturalForcingRebid} from '../creole/v1/sef-confirmed-v38.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let n=0;for(const dealer of 'NESW'){
 function q(calls,hand,nativeCall){let history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});return {dealer,seat:currentTurnSeat(dealer,history),history,hand,nativeCall};}
 const x=['1S','PASS','2C','PASS'];
 assert.equal(gcNaturalForcingRebid(q(x,'AKQJ8.A32.K54.76','2NT')).call,'2NT');n++;
 assert.equal(gcNaturalForcingRebid(q(x,'AKQJ8.A3.K543.76','2D')).call,'2D');n++;
 assert.equal(gcNaturalForcingRebid(q(x,'AKQJ8.A32.K54.76','2D')),null);n++;
 assert.equal(gcNaturalForcingRebid(q(x,'AKQJ8.A32.K54.76','4NT')),null);n++;
 assert.equal(gcNaturalForcingRebid(q(['1H','PASS','2C','PASS'],'AKJ8.AJT98.5.852','2S')),null);n++;
 assert.equal(gcNaturalForcingRebid(q([...x,'2NT','PASS','3NT','PASS'],'AKQJ8.A32.K54.76','PASS')).call,'PASS');n++;
}
console.log(n+' assertions passed');
