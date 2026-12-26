import assert from 'node:assert/strict';import {gc4441Stayman} from '../creole/v1/sef-confirmed-v38.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let n=0;
for(const dealer of 'NESW'){
 function q(calls,hand,nativeCall){let history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});return {dealer,seat:currentTurnSeat(dealer,history),history,hand,nativeCall};}
 const c=['1NT','PASS'],hands=['KQ98.AJ92.3.QJT8','KQ98.3.AJ92.QJT8','3.KQ98.AJ92.QJT8'];
 for(let i=0;i<3;i++){const base=['3D','3H','3S'][i];assert.equal(gc4441Stayman(q(c,hands[i],base))?.call,'2C');n++;
  for(const other of ['PASS','2C','3NT']){assert.equal(gc4441Stayman(q(c,hands[i],other)),null);n++;}}
 assert.equal(gc4441Stayman(q(c,'Q963.AJT9.9.KQT8','3D'))?.call,'2C');n++;
 assert.equal(gc4441Stayman(q(c,'85.7.J8765.KT942','3D')),null);n++;
 assert.equal(gc4441Stayman(q(c,'KT98.7652.3.QT98','3D')),null);n++;
 assert.equal(gc4441Stayman(q(['1NT'],'KQ98.AJ92.3.QJT8','3D')),null);n++;
}
console.log(n+' assertions pass');
