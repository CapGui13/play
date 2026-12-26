import assert from 'node:assert/strict';import {gcRegularDefensePass} from '../creole/v1/sef-confirmed-v38.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let n=0;for(const dealer of 'NESW')for(const vul of ['None','NS','EW','All']){
 const history=[{seat:dealer,call:'1NT'}],seat=currentTurnSeat(dealer,history);
 for(const hand of ['A7.AQJ6.AT9.Q987','AKQ75.Q64.AT.Q84','KQJ.A63.KT9.9876']){const q={dealer,seat,history,hand,vul,nativeCall:'X'};assert.equal(gcRegularDefensePass(q).call,'PASS');n++;}
 for(const hand of ['6.K876.QJ6542.AT','QJT7.Q3.A.AJT952','K5.Q8.AT3.QJ9432']){assert.equal(gcRegularDefensePass({dealer,seat,history,hand,vul,nativeCall:'X'}),null);n++;}
 const ownHistory=[...history,{seat,call:'PASS'}];assert.equal(gcRegularDefensePass({dealer,seat:currentTurnSeat(dealer,ownHistory),history:ownHistory,hand:'A7.AQJ6.AT9.Q987',vul,nativeCall:'X'}),null);n++;
}
console.log(n+' assertions passed');
