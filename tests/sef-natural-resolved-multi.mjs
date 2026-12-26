import assert from 'node:assert/strict';import {gcNaturalResolvedMulti} from '../creole/v1/sef-confirmed-v38.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let n=0;for(const dealer of 'NESW'){
 function q(calls,hand,nativeCall){let history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});return {dealer,seat:currentTurnSeat(dealer,history),history,hand,nativeCall};}
 const h=['PASS','1NT','2D','PASS','2H','PASS','PASS','3D'];
 assert.equal(gcNaturalResolvedMulti(q(h,'KQT6.Q6.T542.T96','PASS')).call,'PASS');n++;
 assert.equal(gcNaturalResolvedMulti(q([...h,'PASS','PASS'],'AJ5.KJT853.J.875','3H')).call,'3H');n++;
 assert.equal(gcNaturalResolvedMulti(q([...h,'PASS','PASS'],'AJ5.KJT853.J.875','3S')),null);n++;
 assert.equal(gcNaturalResolvedMulti(q([...h,'PASS','PASS'],'AJ5.KJT85.J2.875','3H')),null);n++;
 assert.equal(gcNaturalResolvedMulti(q(h,'KQT6.Q6.T542.T96','X')),null);n++;
}
console.log(n+' assertions passed');
