import assert from 'node:assert/strict';import {prepareSefRequest,resolveSefResponse} from '../creole/v1/sef-single-call-adapter.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let n=0;for(const dealer of 'NESW'){
 function make(calls,hand,profile){let history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});return prepareSefRequest({dealer,seat:currentTurnSeat(dealer,history),history,hand,profile,vul:'None'});}
 const competed=['PASS','PASS','1C','1S','1NT','PASS'];
 const h='J.AK95.K98.JT853';
 const old=resolveSefResponse(make(competed,h,'v69'),'2C');assert.equal(old.conflict,'roudi-ambiguous-native-relay');n++;
 const now=resolveSefResponse(make(competed,h,'v70'),'2C');assert.equal(now.call,'2C');assert.equal(now.conflict,null);n+=2;
 const uncontested=['1D','PASS','1S','PASS','1NT','PASS'];
 const actual=resolveSefResponse(make(uncontested,'A876.98.K8.A9875','v70'),'2C');assert.equal(actual.conflict,'roudi-ambiguous-native-relay');n++;
}
console.log(n+' assertions passed');
