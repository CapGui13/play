import assert from 'node:assert/strict';
import {experimentalSefDecision as decide} from '../creole/v1/sef-conventions.mjs';
function pos(bids,hand,dealer,nativeCall){const s='NESW',i=s.indexOf(dealer),a=bids.flatMap(c=>[c,'PASS']);return {dealer,seat:s[(i+a.length)%4],history:a.map((call,j)=>({seat:s[(i+j)%4],call})),hand,nativeCall,userAgreementV13:true};}
for(const d of 'NESW'){
 const p=pos(['1S'],'7543.KT95.KQJ6.K',d,'4C');
 assert.equal(decide(p)?.call,'4C');assert.notEqual(decide({...p,userAgreementV13:false})?.call,'4C');
 assert.notEqual(decide({...p,nativeCall:'4D'})?.call,'4D');
 const nt=pos(['1NT','3C','3S'],'Q83.KJ2.KJ7.J842',d,'3NT');
 assert.equal(decide(nt)?.call,'3NT');assert.equal(decide({...nt,userAgreementV13:false})?.call,'4S');
 assert.equal(decide({...nt,nativeCall:'4S'})?.call,'4S');
}
console.log(JSON.stringify({pass:true,rotated:24}));
