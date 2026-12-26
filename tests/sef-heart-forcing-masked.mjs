import assert from 'node:assert/strict';
import {gcHeartForcingMaskedView,gcHeartForcingMaskedDecision} from '../creole/v1/sef-confirmed-v38.mjs';
import {currentTurnSeat,isCallLegal} from '../creole/v1/play-rules.mjs';
let n=0;
for(const dealer of 'NESW'){
 const calls=['1H','PASS','1S','PASS','2H','PASS','3C','PASS','3NT','PASS','4H','PASS'];
 const history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});
 const seat=currentTurnSeat(dealer,history);
 const q={dealer,seat,history,hand:'K2.AKJ987.543.A2'};
 const v=gcHeartForcingMaskedView(q);
 assert.deepEqual(v.history,history);n++;
 assert(v.allowed.includes('5H'));n++;
 assert(v.allowed.includes('4S'));n++;
 assert(!v.allowed.includes('4NT'));n++;
 assert(!v.allowed.includes('PASS'));n++;
 assert(v.allowed.every(c=>isCallLegal(history,c,seat)));n++;
 for(const nativeCall of v.allowed){assert.equal(gcHeartForcingMaskedDecision({...q,nativeCall}).call,nativeCall);n++;}
 assert.equal(gcHeartForcingMaskedView({...q,hand:'KQ2.AKJ98.543.A2'}),null);n++;
}
console.log(n+' assertions passed');
