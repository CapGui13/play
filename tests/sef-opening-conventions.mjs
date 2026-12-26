import assert from 'node:assert/strict';
import {roudiDecision,strongOpeningClassification,strongAceResponse,strongOpeningDecision} from '../creole/v1/sef-opening-conventions.mjs';
function pos(bids,hand,dealer='N',full=false){const seats='NESW',i=seats.indexOf(dealer),calls=full?bids:bids.flatMap(c=>[c,'PASS']);return {dealer,seat:seats[(i+calls.length)%4],history:calls.map((call,j)=>({seat:seats[(i+j)%4],call})),hand};}
const rows=[
 ['R01',['1C','1S','1NT'],'KQJ83.72.AJ73.82','2C'],['R02',['1D','1S','1NT'],'KQJ83.72.82.AJ73','2C'],
 ['R03',['1D','1S','1NT','2C'],'A83.KQ7.KJ87.952','2H'],['R04',['1D','1S','1NT','2C'],'A83.KQ7.AJ87.952','2S'],
 ['Roudi-2fit',['1C','1S','1NT','2C'],'A8.KQ7.AJ87.9523','2D'],
 ['Roudi-weak-C',['1C','1S','1NT'],'J964.4.Q6.KJ9753','2C'],
 ['Roudi-weak-C-return',['1C','1S','1NT','2C','2H'],'J964.4.Q6.KJ9753','3C'],
 ['Roudi-weak-C-opener-stop',['1C','1S','1NT','2C','2H','3C'],'A83.KQ7.KJ87.952','PASS'],
 ['Roudi-no-fit-NT-invite',['1C','1S','1NT','2C','2D'],'AQ962.Q4.K95.764','2NT'],
 ['Roudi-six-invite',['1D','1S','1NT','2C','2D'],'KQT963.3.A94.974','3S'],
 ['Roudi-six-fit-game',['1D','1S','1NT','2C','2H'],'KQT963.3.A94.974','4S'],
 ['Roudi-fit-max-game',['1C','1H','1NT','2C','2S'],'K7.AK862.QJ6.542','4H'],
 ['Roudi-min-stop',['1C','1H','1NT','2C','2H'],'K7.KQ862.QJ6.542','PASS'],
 ['Roudi-strong-no-fit-game',['1D','1H','1NT','2C','2D'],'K7.KQT82.AJ6.542','3NT'],
 ['Roudi-other-major',['1C','1S','1NT','2C','2D'],'AQ975.KJ54.9.875','2H']
];
for(const [id,bids,hand,wanted] of rows)for(const d of 'NESW')assert.equal(roudiDecision(pos(bids,hand,d))?.call,wanted,id+' '+d);
for(const [hand,wanted] of [['AKJ3.KQ7.AK87.K5','2C'],['AKQ3.KQ7.AK87.K5','2D'],['AKQJ83.AK7.AK7.5','2D'],['AQ3.KQ7.AK87.Q52','2NT']])assert.equal(strongOpeningClassification(hand)?.call,wanted,hand);
assert.equal(strongOpeningDecision({...pos([],'83.72.KQJT83.852'),nativeCall:'2D'})?.call,'PASS');
assert.equal(strongOpeningDecision(pos(['2C'],'83.72.KQJT83.852'))?.call,'2D');
assert.equal(strongOpeningDecision(pos(['2C','2D'],'AKJ3.KQ7.AK87.K5'))?.call,'2NT');
assert.equal(strongOpeningDecision(pos(['2D','2H'],'AKQ3.KQ7.AK87.K5'))?.call,'2NT');
assert.equal(strongAceResponse('K83.72.QT983.852'),'2H');
assert.equal(strongAceResponse('K83.K2.T9873.852'),'2NT');
assert.equal(strongAceResponse('A83.72.QT983.852'),'2S');
assert.equal(strongAceResponse('K83.72.AT983.852'),'3D');
assert.equal(strongAceResponse('K83.72.QT983.A52'),'3C');
assert.equal(strongAceResponse('A83.72.AT983.852'),null);
assert.equal(strongAceResponse('A83.72.AT983.852','simple-3NT'),'3NT');
assert.equal(strongAceResponse('A83.A2.QT983.852','color-rank'),'3S');
assert.equal(strongAceResponse('K83.A2.AT983.852','color-rank'),'3H');
assert.equal(strongAceResponse('A83.72.QT983.A52','color-rank'),'3H');
assert.equal(strongAceResponse('A83.72.AT983.852','color-rank'),'3NT');
assert.equal(strongAceResponse('K83.72.AT983.A52','color-rank'),'3S');
assert.equal(strongAceResponse('K83.A2.QT983.A52','color-rank'),'3NT');
assert.equal(strongAceResponse('A83.A2.AT983.852','color-rank'),'4NT');
assert.equal(strongAceResponse('A83.A2.AT983.A52','color-rank'),null);
console.log(JSON.stringify({pass:true,roudiCases:rows.length,rotated:rows.length*4,strongCases:23}));
for(const d of 'NESW'){
 const r=(b,h)=>roudiDecision({...pos(b,h,d),roudiRefinement:true})?.call;
 assert.equal(r(['1D','1S','1NT','2C','2D'],'KQT963.3.A94.974'),'2S');
 assert.equal(r(['1D','1S','1NT','2C'],'KQ3.A74.QJ87.J52'),'2S');
 assert.equal(r(['1D','1S','1NT','2C'],'K73.AQ4.QJ87.J52'),'2H');
 assert.equal(r(['1C','1S','1NT','2C','2D','2H'],'A8.KQJ7.QJ87.952'),'PASS');
 assert.equal(r(['1C','1S','1NT','2C','2D','2H'],'A8.KQT7.AJ87.952'),'4H');
 assert.equal(r(['1C','1S','1NT','2C','2D','3H'],'A8.KQ7.AJ87.9523'),'3NT');
 assert.equal(r(['1C','1S','1NT','2C','2D','3H'],'A8.KQT7.AJ87.952'),'4H');
}
console.log('28 Roudi refinement rotations passed');
for(const d of 'NESW'){
 const r=(b,h,policy)=>roudiDecision({...pos(b,h,d),roudiPolicy:policy})?.call;
 assert.equal(r(['1D','1S','1NT','2C','2D'],'KQT963.3.A94.974','six'),'2S');
 assert.equal(r(['1D','1S','1NT','2C','2D'],'KQT963.3.A94.974','fit13'),'3S');
 assert.equal(r(['1D','1S','1NT','2C'],'KQ3.A74.QJ87.J52','fit13'),'2S');
 assert.equal(r(['1D','1S','1NT','2C'],'KQ3.A74.QJ87.J52','six'),'2H');
}
console.log('16 Roudi isolation rotations passed');
for(const d of 'NESW'){
 const r=(h)=>roudiDecision({...pos(['1D','1S','1NT','2C'],h,d),roudiPolicy:'fit13cal'})?.call;
 // 13H with two good trumps but flat hand is minimum; a useful
 // 5-card side suit/short doubleton upgrades HLD.
 assert.equal(r('KQ3.A74.QJ87.J52'),'2H');
 assert.equal(r('A83.K7.AJ872.J54'),'2S');
}
console.log('8 calibrated 13H classification rotations passed');
