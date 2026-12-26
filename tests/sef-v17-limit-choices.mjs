import assert from 'node:assert/strict';
import {experimentalSefDecision as decide} from '../creole/v1/sef-conventions.mjs';
function pos(bids,hand,dealer,nativeCall,vul){const s='NESW',i=s.indexOf(dealer),a=bids.flatMap(c=>[c,'PASS']);return {dealer,seat:s[(i+a.length)%4],history:a.map((call,j)=>({seat:s[(i+j)%4],call})),hand,nativeCall,vul,limitCalibration:true,limitNaturalChoices:true};}
for(const d of 'NESW'){
 const own='NS'.includes(d)?'NS':'EW';
 const h='AK973.Q875.Q.KT5';
 assert.equal(decide(pos(['1S','2NT'],h,d,'4S',own))?.call,'3H');
 assert.equal(decide(pos(['1S','2NT'],h,d,'4S','None'))?.call,'3S');
 assert.equal(decide(pos(['1S','2NT','3H'],'QJ8.AKJ6.J84.732',d,'4S',own))?.call,'4H');
 assert.equal(decide(pos(['1S','2NT','3H'],'AT9.QT7.A954.Q72',d,'4H',own))?.call,'4S');
 assert.equal(decide(pos(['1S','2NT','3H','4H'],h,d,'4NT',own))?.call,'PASS');
 const p=pos(['1S','2NT'],'AKQ83.KJ7.AJ7.82',d,'3NT',own);
 assert.equal(decide(p)?.call,'3NT');assert.notEqual(decide({...p,limitNaturalChoices:false})?.call,'3NT');
 assert.equal(decide(pos(['1S','2NT'],'JT983.AKQ.AQ7.K2',d,'4S',own))?.call,'3NT');
 assert.equal(decide(pos(['1S','2NT','3NT'],'AT9.QT7.A954.Q72',d,'4S',own))?.call,'PASS');
 assert.equal(decide(pos(['1S','2NT','3NT'],'Q83.2.AJ987.J432',d,'PASS',own))?.call,'4S');
 assert.equal(decide(pos(['1S','2NT','3NT','4S'],'AKQ83.KJ7.AJ7.82',d,'4NT',own))?.call,'PASS');
}
console.log(JSON.stringify({pass:true,rotated:44}));
for(const d of 'NESW'){
 const own='NS'.includes(d)?'NS':'EW',h='AK973.Q875.Q.KT5';
 assert.equal(decide({...pos(['1S','2NT'],h,d,'4S',own),limitChoiceRefinement:true})?.call,'4S');
 const strong=pos(['1S','2NT'],'AKQ83.KJ7.AJ7.82',d,'4NT',own);
 assert.equal(decide({...strong,limitChoiceRefinement:true})?.call,'3NT');
 assert.notEqual(decide({...strong,limitNaturalChoices:false,limitChoiceRefinement:true})?.call,'3NT');
}
console.log(JSON.stringify({pass:true,refinementRotations:12}));
for(const d of 'NESW'){
 const own='NS'.includes(d)?'NS':'EW';
 const newpos=(b,h,n)=>({...pos(b,h,d,n,own),limitChoiceRefinement:true,limitSecondFitJudgment:true});
 // 6-card spade suit is a nine-card known fit; avoid forcing heart strain on mere 4-card support.
 assert.equal(decide(newpos(['1S','2NT'],'AK9863.KT98..J76','4S'))?.call,'4S');
 assert.equal(decide(newpos(['1S','2NT','3H'],'AQ5.9762.K3.K873','4H'))?.call,'4S');
 assert.equal(decide(newpos(['1S','2NT','3H'],'JT8.A962.A6.J962','4S'))?.call,'4H');
}
console.log('12 second-fit discrimination rotations passed');
for(const d of 'NESW'){
 const own='NS'.includes(d)?'NS':'EW';
 const np=(h,n,policy)=>({...pos(['1S','2NT'],h,d,n,own),limitChoiceRefinement:true,limitSecondFitJudgment:true,limitNTPolicy:policy});
 assert.notEqual(decide(np('AKQ83.KJ7.AJ7.82','4NT','native-only'))?.call,'3NT');
 assert.notEqual(decide(np('AKQ83.KJ7.AJ7.82','4NT','selective'))?.call,'3NT');
 assert.equal(decide(np('AT983.KQJ.AJ7.K2','4NT','selective'))?.call,'3NT');
 assert.equal(decide(np('AKQ83.KJ7.AJ7.82','3NT','native-only'))?.call,'3NT');
}
console.log('16 policy-separation rotations passed');
