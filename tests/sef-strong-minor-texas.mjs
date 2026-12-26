import assert from 'node:assert/strict';
import {gcStrongMinorTexasDecision as d,gcStrongMinorTexasView as v,gcQuantitativeMinorJudgment as qj} from '../creole/v1/sef-confirmed-v38.mjs';
import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let n=0;for(const dealer of 'NESW'){
 function q(calls,hand,nativeCall){let history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});return {dealer,seat:currentTurnSeat(dealer,history),history,hand,nativeCall};}
 const clubs='AJ.95.A82.AQJ643',short='A.95.K82.AQJ6432',dias='AJ.95.AQJ643.A82',c=['1NT','PASS'],opener='KQ5.AJ4.K83.KT82';
 function eq(calls,h,base,b){assert.equal(d(q(calls,h,base))?.call,b);n++;}
 eq(c,clubs,'2NT','2S');eq(c,dias,'3C','2NT');eq(c,clubs,'3NT',undefined);
 for(const [t,h,positive,negative,m] of [['2S',clubs,'2NT','3C','C'],['2NT',dias,'3C','3D','D']]){
   const x=[...c,t,'PASS'];
   for(const rect of [positive,negative]){
    const y=[...x,rect,'PASS'];const proj=v(q(y,h,'4NT'));assert(proj&&proj.requiresExplicit&&proj.allowed.includes('4NT'));n++;
    assert.deepEqual(proj.history.map(z=>z.call),[...c,m==='C'?'2NT':'3C','PASS','3'+m,'PASS']);n++;
    eq(y,h,'4NT','4NT');eq(y,h,'4'+m,'4'+m);eq(y,h,'3H',undefined);eq(y,h,'3NT',undefined);
    eq([...y,'4NT','PASS'],opener,'5D',m==='C'?'5H':'5H');
   }
   eq([...x,positive,'PASS'],h,'PASS','3'+m);eq([...x,negative,'PASS'],h,'PASS','PASS');
 }
 eq([...c,'2S','PASS','3C','PASS'],short,'3S','3S');
 eq([...c,'2S','PASS','3C','PASS'],short,'3H',undefined);
 eq(['1NT','PASS','2S','X'],clubs,'4NT',undefined);
 assert.equal(qj(q([...c,'3S','PASS','3NT','PASS','4NT','PASS'],opener,'5C'))?.call,'5C');n++;
 assert.equal(qj(q([...c,'3S','PASS','3NT','PASS','4NT','PASS'],opener,'5D')),null);n++;
 assert.equal(qj(q([...c,'3S','PASS','3NT','PASS','4NT','PASS'],opener,'PASS'))?.call,'PASS');n++;
}
console.log(n+' assertions pass');
const {gcMinor54NativeJudgment:j}=await import('../creole/v1/sef-confirmed-v38.mjs');
for(const dealer of 'NESW'){
 function q(calls,hand,nativeCall){let history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});return {dealer,seat:currentTurnSeat(dealer,history),history,hand,nativeCall};}
 const c=['1NT','PASS'],hand='A.KT5.AQJ3.KJ643',opener='KQ5.AJ4.K83.KT82';
 assert.equal(j(q(c,hand,'3S'))?.call,'3S');n++;
 assert.equal(j(q(c,hand,'3H')),null);n++;
 assert.equal(j(q([...c,'3S','PASS'],opener,'3NT'))?.call,'3NT');n++;
 assert.equal(j(q([...c,'3S','PASS','3NT','PASS'],hand,'4NT'))?.call,'4NT');n++;
 assert.equal(j(q([...c,'3S','PASS','3NT','PASS','4NT','PASS'],opener,'5C'))?.call,'5C');n++;
 assert.equal(j(q([...c,'3S','PASS','3NT','PASS','4NT','PASS','5C','PASS'],hand,'6C'))?.call,'6C');n++;
}
console.log(n+' cumulative assertions pass');
