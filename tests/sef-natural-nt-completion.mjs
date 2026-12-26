import assert from 'node:assert/strict';import {gcNaturalNTCompletion} from '../creole/v1/sef-confirmed-v38.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let n=0;for(const dealer of 'NESW'){
 function q(calls,hand,nativeCall){const history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});return {dealer,seat:currentTurnSeat(dealer,history),history,hand,nativeCall};}
 const st=['1NT','PASS','2C','PASS'];
 assert.equal(gcNaturalNTCompletion(q(st,'AQ532.874.A52.AQ','2S')).call,'2S');n++;
 assert.equal(gcNaturalNTCompletion(q(st,'AQ53.8742.A5.AQ2','2S')),null);n++;
 assert.equal(gcNaturalNTCompletion(q(st,'AQ532.874.A52.AQ','2H')),null);n++;
 const inv=[...st,'2S','PASS','2NT','PASS'];
 for(const call of ['PASS','3NT']){assert.equal(gcNaturalNTCompletion(q(inv,'AQ532.874.A52.AQ',call)).call,call);n++;}
 assert.equal(gcNaturalNTCompletion(q(inv,'AQ532.874.A52.AQ','4S')),null);n++;
 const r=['1D','PASS','1S','PASS','1NT','PASS','2C','PASS','2D','PASS','2NT','PASS'];
 assert.equal(gcNaturalNTCompletion(q(r,'A9.Q543.9853.AK4','3NT')).call,'3NT');n++;
 assert.equal(gcNaturalNTCompletion(q(r,'A9.Q543.9853.AK4','PASS')).call,'PASS');n++;
 assert.equal(gcNaturalNTCompletion(q([...r,'3NT','PASS'],'QJ754.AJ8.KT.T86','PASS')).call,'PASS');n++;
 assert.equal(gcNaturalNTCompletion(q(['1NT','2D','2H','PASS'],'AQ532.874.A52.AQ','2S')),null);n++;
}
console.log(n+' assertions passed');
