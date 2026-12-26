import assert from 'node:assert/strict';import {gcDirectHeartBlackwoodSelective} from '../creole/v1/sef-confirmed-v38.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let count=0;const ask=(dealer,calls,hand,nativeCall)=>{const history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});return gcDirectHeartBlackwoodSelective({dealer,history,seat:currentTurnSeat(dealer,history),hand,nativeCall});};
for(const dealer of 'NESW'){
 const s=['1H','PASS'];assert.equal(ask(dealer,s,'AQ98.KQ4.AJ4.643','4NT').call,'4NT');count++;assert.equal(ask(dealer,s,'AQ98.KQ4.AJ4.643','1S'),null);count++;assert.equal(ask(dealer,s,'AQ98.KQ.AJ4.6432','4NT'),null);count++;
 const t=[...s,'4NT','PASS'];assert.equal(ask(dealer,t,'K7.AJT987.A43.52','5H').call,'5H');count++; // two aces, no trump queen
 const u=[...t,'5H','PASS'];assert.equal(ask(dealer,u,'AQ98.KQ4.AJ4.643','PASS').call,'PASS');count++;assert.equal(ask(dealer,u,'AQ98.KQ4.AJ4.643','6H').call,'6H');count++;
 assert.equal(ask(dealer,[...t,'5C','PASS'],'AQ98.KQ4.AJ4.643','5D').call,'5D');count++;
}
console.log(count+' assertions passed');
