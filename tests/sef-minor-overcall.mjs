import assert from 'node:assert/strict';
import {gcMinorOvercallView,gcMinorOvercallDecision} from '../creole/v1/sef-confirmed-v38.mjs';
import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let n=0;
for(const dealer of 'NESW'){
 for(const vul of ['None','NS','EW','All']){
  const history=[{seat:dealer,call:'1NT'}],seat=currentTurnSeat(dealer,history);
  const q={dealer,seat,history,vul,hand:'K5.Q8.AT3.QJ9432'};
  assert.deepEqual(gcMinorOvercallView(q).allowed,['PASS','3C']);n++;
  for(const nativeCall of ['PASS','3C']){assert.equal(gcMinorOvercallDecision({...q,nativeCall}).call,nativeCall);n++;}
  assert.deepEqual(gcMinorOvercallView({...q,hand:'K5.Q8.QJ9432.AT3'}).allowed,['PASS','3D']);n++;
  assert.equal(gcMinorOvercallView({...q,hand:'K543.Q8.A.QJ9432'}),null);n++;
  assert.equal(gcMinorOvercallView({...q,hand:'K5.Q8.AT32.QJ943'}),null);n++;
  assert.equal(gcMinorOvercallDecision({...q,nativeCall:'2C'}),null);n++;
 }
}
console.log(n+' assertions passed');
