import assert from 'node:assert/strict';import {gcNaturalMajorCompletion} from '../creole/v1/sef-confirmed-v38.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let n=0;for(const dealer of 'NESW'){
 function q(calls,hand,nativeCall){let history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});return {dealer,seat:currentTurnSeat(dealer,history),history,hand,nativeCall};}
 const x=['1S','PASS','2D','PASS'];
 assert.equal(gcNaturalMajorCompletion(q(x,'KQ9843.A7.A95.96','2S')).call,'2S');n++;
 assert.equal(gcNaturalMajorCompletion(q([...x,'2S','PASS','4S','PASS'],'KQ9843.A7.A95.96','PASS')).call,'PASS');n++;
 const h=['1H','PASS','2C','PASS'];
 assert.equal(gcNaturalMajorCompletion(q(h,'AKJ8.AJT98.5.852','2H')).call,'2H');n++;
 assert.equal(gcNaturalMajorCompletion(q(h,'AKJ8.AJT9.52.852','2H')),null);n++;
 assert.equal(gcNaturalMajorCompletion(q(h,'A8.AJT98.KQJ5.82','2H')),null);n++;
 assert.equal(gcNaturalMajorCompletion(q([...h,'2H','PASS','3H','PASS'],'AKJ8.AJT98.5.852','4H')).call,'4H');n++;
 assert.equal(gcNaturalMajorCompletion(q(['1H','PASS','1S','PASS','2H','PASS','3C','PASS','3NT','PASS','4H','PASS'],'AKJ8.AJT98.5.852','PASS')),null);n++;
}
console.log(n+' assertions passed');
