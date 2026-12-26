import assert from 'node:assert/strict';import {gcMinor54NaturalTry} from '../creole/v1/sef-confirmed-v38.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let count=0;const ask=(dealer,calls,hand)=>{const history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});return gcMinor54NaturalTry({dealer,history,seat:currentTurnSeat(dealer,history),hand});};
for(const dealer of 'NESW'){
 const s=['1NT','PASS','3H','PASS','3NT','PASS'];assert.equal(ask(dealer,s,'KQJ.4.AJ92.KQ932').call,'4C');count++;
 assert.equal(ask(dealer,s,'KQJ.4.KQ932.AJ92').call,'4D');count++;
 assert.equal(ask(dealer,s,'J84.4.J932.KQ932'),null);count++;
 assert.equal(ask(dealer,s,'KQJ.42.AJ9.KQ932'),null);count++;
 const t=[...s,'4C','PASS'];assert.equal(ask(dealer,t,'AQ3.KQJ92.A65.32').call,'4NT');count++;
 assert.equal(ask(dealer,[...t,'4NT','PASS'],'KQJ.4.AJ92.KQ932').call,'PASS');count++;
 assert.equal(ask(dealer,t,'AQ2.KQJ9.A65.432').call,'4D');count++;
 assert.equal(ask(dealer,[...t,'4D','PASS'],'KQJ.4.AJ92.KQ932').call,'4S');count++;
 assert.equal(ask(dealer,[...t,'5C','PASS'],'KQJ.4.AJ92.KQ932').call,'PASS');count++;
 assert.equal(ask(dealer,['1NT','PASS','3H','4H','3NT','PASS'],'KQJ.4.AJ92.KQ932'),null);count++;
}
console.log(count+' assertions passed');
