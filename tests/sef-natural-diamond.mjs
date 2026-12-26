import assert from 'node:assert/strict';
import {roudiDecision} from '../creole/v1/sef-opening-conventions.mjs';
import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
const weak='9876.5.KT984.K74', opener='AT4.K92.AQJ65.T5';
let tests=0;
for(const dealer of 'NESW'){
 const hist=(calls)=>calls.reduce((h,call)=>[...h,{call,seat:currentTurnSeat(dealer,h)}],[]);
 const q=(calls,hand,nativeCall='2D')=>{const history=hist(calls);return {dealer,seat:currentTurnSeat(dealer,history),history,hand,nativeCall,roudiNaturalDiamond:true};};
 for(const m of ['C','D']){
  const a=q(['1'+m,'PASS','1S','PASS','1NT','PASS'],weak);
  assert.equal(roudiDecision(a)?.call,'2D');tests++;
  assert.equal(roudiDecision({...a,nativeCall:'PASS'}),null);tests++;
  assert.equal(roudiDecision({...a,roudiNaturalDiamond:false}),null);tests++;
  const b=q(['1'+m,'PASS','1S','PASS','1NT','PASS','2D','PASS'],opener,'2S');
  assert.equal(roudiDecision(b)?.call,'PASS');tests++;
  assert.equal(roudiDecision({...b,roudiNaturalDiamond:false}),null);tests++;
  const competed=q(['1'+m,'PASS','1S','PASS','1NT','X'],weak);
  assert.equal(roudiDecision(competed),null);tests++;
  const strong=q(['1'+m,'PASS','1S','PASS','1NT','PASS'],'AQJ87.K3.QJ2.743');
  assert.equal(roudiDecision(strong)?.call,'2C');tests++;
 }
}
console.log(`PASS ${tests} cases: 4 rotations, 2 minors, native pass, disabled flag, interference, real Roudi`);
