import assert from 'node:assert/strict';import {gcMinor54QuantitativeView,gcMinor54QuantitativeDecision} from '../creole/v1/sef-confirmed-v38.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let count=0;const ask=(dealer,calls,hand,nativeCall)=>{const history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});return {dealer,history,seat:currentTurnSeat(dealer,history),hand,nativeCall};};
for(const dealer of 'NESW'){
 const s=['1NT','PASS','3H','PASS','3NT','PASS','4NT','PASS'];const q=ask(dealer,s,'AQ2.KQJ9.A65.432','PASS');assert.deepEqual(gcMinor54QuantitativeView(q).allowed,['PASS','6NT']);count++;assert.equal(gcMinor54QuantitativeDecision(q).call,'PASS');count++;
 assert.equal(gcMinor54QuantitativeDecision(ask(dealer,s,'AQ2.KQJ9.A65.432','6NT')).call,'6NT');count++;
 const fit=ask(dealer,s,'AQ3.KQJ.A654.432','6NT');assert.equal(gcMinor54QuantitativeDecision(fit).call,'5D');count++;
 const x=[...s,'5D','PASS'];assert.deepEqual(gcMinor54QuantitativeView(ask(dealer,x,'KQJ.4.KQ932.AJ92','6NT')).allowed,['6D','6NT']);count++;
 assert.equal(gcMinor54QuantitativeDecision(ask(dealer,x,'KQJ.4.KQ932.AJ92','6NT')).call,'6D');count++;
 assert.equal(gcMinor54QuantitativeDecision(ask(dealer,x,'KQJ.4.AJ92.KQ932','6NT')).call,'6NT');count++;
 assert.equal(gcMinor54QuantitativeDecision(ask(dealer,[...x,'6D','PASS'],'AQ3.KQJ.A654.432','PASS')).call,'PASS');count++;
}
console.log(count+' assertions passed');
