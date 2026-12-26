import assert from 'node:assert/strict';import {experimentalSefDecision} from '../creole/v1/sef-conventions.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let count=0;const opener='T83.AT4.AQ7.KQJ3',min='8.76.KJ974.AQ954',strong='A.76.KQ974.AQ954';
for(const dealer of 'NESW'){
 const q=(calls,hand,nativeCall,policy='direct')=>{const history=calls.reduce((h,call)=>[...h,{call,seat:currentTurnSeat(dealer,h)}],[]);return {dealer,seat:currentTurnSeat(dealer,history),history,hand,minorGameNT:true,minorGameMissingPolicy:policy,nativeCall};};
 assert.equal(experimentalSefDecision(q(['1NT','PASS','3D','PASS'],opener,'4H'))?.call,'5C');count++;
 assert.equal(experimentalSefDecision(q(['1NT','PASS','3D','PASS'],opener,'3NT','project'))?.call,'3NT');count++;
 assert.equal(experimentalSefDecision(q(['1NT','PASS','3D','PASS'],opener,'5D','project'))?.call,'5D');count++;
 assert.equal(experimentalSefDecision(q(['1NT','PASS','3D','PASS'],opener,'4H',''))?.call,undefined);count++;
 assert.equal(experimentalSefDecision(q(['1NT','PASS','3D','X'],opener,'4H'))?.call,undefined);count++;
 assert.equal(experimentalSefDecision(q(['1NT','PASS','3D','PASS','5C','PASS'],min,'5H'))?.call,'PASS');count++;
 assert.equal(experimentalSefDecision(q(['1NT','PASS','3D','PASS','5C','PASS'],strong,'6C'))?.call,'6C');count++;
}
console.log(`PASS ${count} rotated game choice and guard cases`);
