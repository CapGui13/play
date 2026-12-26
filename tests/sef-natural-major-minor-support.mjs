import assert from 'node:assert/strict';import {gcNaturalMajorMinorSupport} from '../creole/v1/sef-confirmed-v38.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let n=0;for(const dealer of 'NESW'){
 function q(calls,hand,nativeCall){let history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});return {dealer,seat:currentTurnSeat(dealer,history),history,hand,nativeCall};}
 const x=['1NT','2S','PASS'];
 assert.equal(gcNaturalMajorMinorSupport(q(x,'Q987.K654.76.A98','3S')).call,'3S');n++;
 assert.equal(gcNaturalMajorMinorSupport(q(x,'Q9.K654.765.A987','PASS')).call,'PASS');n++;
 assert.equal(gcNaturalMajorMinorSupport(q(x,'Q9.K654.765.A987','3S')),null);n++;
 assert.equal(gcNaturalMajorMinorSupport(q(x,'Q9.K654.765.A987','2NT')),null);n++;
 assert.equal(gcNaturalMajorMinorSupport(q([...x,'3S','PASS'],'AKJ82.3.AQ765.82','4S')).call,'4S');n++;
 assert.equal(gcNaturalMajorMinorSupport(q(['1NT','2S','3D'],'Q987.K654.76.A98','3S')),null);n++;
}
console.log(n+' assertions passed');
