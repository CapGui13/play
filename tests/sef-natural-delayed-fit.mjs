import assert from 'node:assert/strict';import {gcNaturalDelayedFitCompletion} from '../creole/v1/sef-confirmed-v38.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let n=0;for(const dealer of 'NESW'){
 function q(calls,hand,nativeCall){let history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});return {dealer,seat:currentTurnSeat(dealer,history),history,hand,nativeCall};}
 const x=['1S','PASS','2C','PASS','2NT','PASS','3S','PASS'];
 assert.equal(gcNaturalDelayedFitCompletion(q(x,'AKQJ8.A32.K54.76','4S')).call,'4S');n++;
 assert.equal(gcNaturalDelayedFitCompletion(q([...x,'4S','PASS'],'T976.J54.Q76.A98','PASS')).call,'PASS');n++;
 const y=['1S','PASS','2C','PASS','2NT','PASS','4S','PASS'];
 assert.equal(gcNaturalDelayedFitCompletion(q(y,'AKQJ8.A32.K54.76','PASS')).call,'PASS');n++;
 assert.equal(gcNaturalDelayedFitCompletion(q(x,'AKQJ8.A32.K54.76','4NT')),null);n++;
 assert.equal(gcNaturalDelayedFitCompletion(q(['1H','PASS','1S','PASS','2H','PASS','3C','PASS','3NT','PASS','4H','PASS'],'AKJ8.AJT98.5.852','PASS')),null);n++;
}
console.log(n+' assertions passed');
