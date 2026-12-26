import assert from 'node:assert/strict';
import {experimentalSefDecision} from '../creole/v1/sef-conventions.mjs';
import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
const opener='AK3.KQ4.Q72.J863', noStop='T83.AT4.AQ7.KQJ3', minimum='8.76.KJ974.AQ954', strong='A.76.KQ974.AQ954';
let tests=0;
for(const dealer of 'NESW'){
 const q=(calls,hand,nativeCall)=>{const history=calls.reduce((h,call)=>[...h,{call,seat:currentTurnSeat(dealer,h)}],[]);return {dealer,seat:currentTurnSeat(dealer,history),history,hand,nativeCall,minorGameNT:true};};
 let a=q(['1NT','PASS','3D','PASS'],opener,'3H');assert.equal(experimentalSefDecision(a)?.call,'3NT');tests++;
 assert.equal(experimentalSefDecision({...a,minorGameNT:false})?.rule,undefined);tests++;
 assert.equal(experimentalSefDecision({...a,hand:noStop})?.rule,undefined);tests++;
 let b=q(['1NT','PASS','3D','PASS','3NT','PASS'],minimum,'4H');assert.equal(experimentalSefDecision(b)?.call,'PASS');tests++;
 assert.equal(experimentalSefDecision({...b,nativeCall:'4NT'})?.rule,undefined);tests++;
 assert.equal(experimentalSefDecision({...b,hand:strong})?.rule,undefined);tests++;
 assert.equal(experimentalSefDecision(q(['1NT','PASS','3D','X'],opener,'3H'))?.rule,undefined);tests++;
 assert.equal(experimentalSefDecision(q(['1NT','PASS'],minimum,'2S'))?.call,'3D');tests++;
}
console.log(`PASS ${tests} cases: supported natural game, disabled and competitive branches, min, strong and slam remain separate`);
