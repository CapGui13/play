import assert from 'node:assert/strict';import {gcNaturalNTJudgment} from '../creole/v1/sef-confirmed-v38.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let n=0;for(const dealer of 'NESW'){
 function q(calls,hand,nativeCall){let history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});return {dealer,seat:currentTurnSeat(dealer,history),history,hand,nativeCall};}
 const x=['1NT','PASS','2C','PASS'];
 assert.equal(gcNaturalNTJudgment(q(x,'K6.T652.K3.AKQ64','2H')).call,'2H');n++;
 assert.equal(gcNaturalNTJudgment(q([...x,'2H','PASS','2NT','PASS'],'K6.T652.K3.AKQ64','3NT')).call,'3NT');n++;
 assert.equal(gcNaturalNTJudgment(q([...x,'2NT','PASS'],'KT5.9.KQ62.JT854','3NT')).call,'3NT');n++;
 assert.equal(gcNaturalNTJudgment(q(x,'AQ53.8742.A5.AQ2','2S')),null);n++;
 const ro=['1D','PASS','1S','PASS','1NT','PASS','2C','PASS','2D','PASS'];
 assert.equal(gcNaturalNTJudgment(q(ro,'KQJ53.A863.A87.T','3NT')).call,'3NT');n++;
 assert.equal(gcNaturalNTJudgment(q(ro,'AJ974.K7.T2.QJ86','2NT')).call,'2NT');n++;
 assert.equal(gcNaturalNTJudgment(q(ro.slice(0,-2),'KQ.A62.75.AQT982','3NT')),null);n++;
}
console.log(n+' assertions passed');
