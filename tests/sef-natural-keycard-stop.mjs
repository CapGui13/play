import assert from 'node:assert/strict';import {gcNaturalKeycardStop} from '../creole/v1/sef-confirmed-v38.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let n=0;for(const dealer of 'NESW'){
 function q(calls,hand,nativeCall){let history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});return {dealer,seat:currentTurnSeat(dealer,history),history,hand,nativeCall};}
 const x=['1S','PASS','2NT','PASS','4NT','PASS','5D','PASS'];
 assert.equal(gcNaturalKeycardStop(q(x,'AKQJ8.A32.K54.76','6S')).call,'6S');n++;
 assert.equal(gcNaturalKeycardStop(q(x,'AKQJ8.A32.K54.76','5H')),null);n++;
 assert.equal(gcNaturalKeycardStop(q([...x,'6S','PASS'],'T976.J54.Q76.A98','PASS')).call,'PASS');n++;
 assert.equal(gcNaturalKeycardStop(q([...x,'5H','PASS'],'T976.J54.Q76.A98','5S')),null);n++;
 assert.equal(gcNaturalKeycardStop(q(['1S','PASS','2D','PASS','4NT','PASS','5D','PASS'],'AKQJ8.A32.K54.76','6S')),null);n++;
}
console.log(n+' assertions passed');
