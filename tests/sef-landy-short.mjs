import assert from 'node:assert/strict';import {multiLandyProposal} from '../creole/v1/sef-conventions.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let count=0;const short='4.5.KQJ9432.A643',weak='4.5.QJ9432.K6432',equal='43.52.KQJ932.A64',pref='874.5.KQJ932.A64';
for(const dealer of 'NESW'){
 const q=(calls,hand)=>{const history=calls.reduce((h,call)=>[...h,{call,seat:currentTurnSeat(dealer,h)}],[]);return {dealer,seat:currentTurnSeat(dealer,history),history,hand,landyNoPreference:true,nativeCall:'2S'};};
 let a=q(['1NT','2C','PASS'],short);assert.equal(multiLandyProposal(a)?.call,'2D');count++;
 assert.equal(multiLandyProposal({...a,landyNoPreference:false})?.call,undefined);count++;
 assert.equal(multiLandyProposal({...a,hand:weak})?.call,'2D');count++;
 assert.equal(multiLandyProposal({...a,hand:equal})?.call,'2D');count++;
 assert.equal(multiLandyProposal({...a,hand:pref})?.call,undefined);count++;
 assert.equal(multiLandyProposal(q(['1NT','2C','X'],short))?.call,undefined);count++;
 assert.equal(multiLandyProposal(q(['1NT','2C','PASS','2D','PASS','2S','PASS'],short))?.call,'PASS');count++;
 assert.equal(multiLandyProposal(q(['1NT','2C','PASS','2D','PASS','2S','PASS'],equal))?.call,undefined);count++;
}
console.log(`PASS ${count} rotated cases: equal short relay, weak behavior unchanged, competitive guard, short signoff`);
