import assert from 'node:assert/strict';import {gcNaturalStaymanGame as f} from '../creole/v1/sef-confirmed-v38.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let n=0;for(const dealer of 'NESW'){
 function q(calls,hand,nativeCall){let history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});return {dealer,seat:currentTurnSeat(dealer,history),history,hand,nativeCall};}
 const c=['1NT','PASS','2C','PASS'],hand='KQ98.AJ92.3.QJT8',opener='KQ5.AJ4.K83.KT82';
 function eq(calls,h,b,expected){assert.equal(f(q(calls,h,b))?.call,expected);n++;}
 eq([...c,'2D','PASS'],hand,'3NT','3NT');
 eq([...c,'2H','PASS'],hand,'4H','4H');
 eq([...c,'2S','PASS'],hand,'4S','4S');
 eq([...c,'2S','PASS'],hand,'3NT','3NT');
 eq([...c,'2H','PASS'],hand,'4S',undefined);
 eq([...c,'2D','PASS'],hand,'4H',undefined);
 eq([...c,'2D','PASS','3NT','PASS'],opener,'PASS','PASS');
 eq([...c,'2H','PASS','4H','PASS'],'KQ5.AJ84.K83.KT8','PASS','PASS');
 eq([...c,'2H','PASS','4H','PASS'],opener,'PASS',undefined);
 eq([...c,'2H','PASS','4H','PASS'],'KQ5.AJ84.K83.KT8','4NT',undefined);
 eq([...c,'2H','2S'],hand,'4H',undefined); // competitor
}
console.log(n+' assertions pass');
