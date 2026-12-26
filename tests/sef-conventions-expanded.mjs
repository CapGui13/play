import assert from 'node:assert/strict';
import {experimentalSefDecision as decide,fitEvaluation,majorSupportClass,multiLandyShape,multiLandyProposal,minorTransferPositive} from '../creole/v1/sef-conventions.mjs';
function pos(bids,hand,dealer='N',full=false){
 const calls=full?bids:bids.flatMap(c=>[c,'PASS']);
 const seats='NESW',i=seats.indexOf(dealer);
 return {dealer,seat:seats[(i+calls.length)%4],history:calls.map((call,j)=>({seat:seats[(i+j)%4],call})),hand};
}
const cases=[
 ['F21',['1H'],'932.A62.KJ76.K92','2NT'],
 ['F22',['1H'],'82.KQ5.QT86.A653','2NT'],
 ['F23',['1S'],'J62.864.KQ98.KQ7','2NT'],
 ['F24',['1H'],'A84.KJ5.Q97.Q864','2NT'],
 ['F27',['1H'],'A942.Q652.QT5.42','3H'],
 ['fit-3-min',['1S','2NT'],'AQJ83.Q72.K84.92','3S'],
 ['fit-3-max',['1S','2NT'],'AQJ85.KQ2.A84.92','4S'],
 ['fit-3-stop',['1H','2NT','3H'],'932.A62.KJ76.K92','PASS'],
 ['fit-4-accept',['1H','3H'],'K92.AQJ83.Q43.92','4H'], // verify score boundary below
 ['fm-change-13-15',['1H'],'Q82.A62.AKJ7.932','2D'],
 ['fm-change-16',['1H'],'AQ2.KJ5.AKJ7.932','2D'],
 ['fm-delay-14',['1H','2D','2H'],'Q82.A62.AKJ7.932','4H'],
 ['fm-delay-17',['1H','2D','2H'],'AQ2.KJ5.AKJ7.932','3H'],
 ['fm-catchall-doubleton',['1S'],'AKJ72.AQ3.KQ8.92','2C'],
 ['fm-catchall-three',['1S'],'AKQ7.AJ2.Q83.J92','2C'],
 ['fm-catchall-delayed',['1S','2C','2D'],'AKJ72.AQ3.KQ8.92','3S'],
 ['fm-strong-rebid-adjustment',['1H','1S','2NT'],'AKJ2.Q74.QJ62.86','3H'],
 ['fm-low-2nt-not-strong',['1H','2D','2NT'],'Q82.A62.AKJ7.932','4H'],
 ['MI1',['1NT'],'83.72.KJ9872.852','2NT'],
 ['MI2',['1NT'],'83.72.852.KJ9872','2S'],
 ['M1-2NT',['1NT','2NT'],'KQ3.AJ2.AJ87.852','3C'],
 ['M2-2NT',['1NT','2NT'],'KQ3.AJ2.852.AJ87','3D'],
 ['M1-2S',['1NT','2S'],'KQ3.AJ2.AJ87.852','3C'],
 ['M2-2S',['1NT','2S'],'KQ3.AJ2.852.AJ87','2NT'],
 ['M1-return',['1NT','2NT','3C'],'83.72.KJ9872.852','3D'],
 ['M1-stop',['1NT','2NT','3D'],'83.72.KJ9872.852','PASS'],
 ['M2-return',['1NT','2S','2NT'],'83.72.852.KJ9872','3C'],
 ['M2-stop',['1NT','2S','3C'],'83.72.852.KJ9872','PASS'],
 ['M2-opener-stop',['1NT','2S','2NT','3C'],'KQ3.AJ2.852.AJ87','PASS'],
 ['M1-opener-stop',['1NT','2NT','3C','3D'],'KQ3.AJ2.AJ87.852','PASS'],
 ['F-strong-opener',['1H','2NT'],'876.AKQJ6.Q.AKQ7','3C'],
 ['RK-extended',['1S','2NT','3D','3S','4NT'],'KQJ83.QJ7.KQ7.83','5D'],
 ['RK-extended-2',['1S','2NT','4D','4S','4NT'],'KQJ83.QJ7.KQ7.83','5D'],
 ['RK-signoff',['1S','2NT','4NT','5C'],'AKJ83.87.KJ7.A83','5S'],
 ['5-5-GF',['1NT'],'83.7.AQ987.KJ982','3D'],
 ['IN3',['1NT','2C','2H'],'KJ3.QJ7.Q972.852','2NT'],
 ['IN4',['1NT','2C','2D'],'KJ3.QJ7.Q972.852','2NT'],
 ['ST-min-stop',['1NT','2C','2NT'],'KJ3.QT7.Q972.852','PASS'],
 ['ST-max-game',['1NT','2C','3C'],'KJ3.QT7.Q972.852','3NT'],
 ['IN-decline',['1NT','2C','2D','2NT'],'Q32.AJ8.AKJ7.842','PASS'],
 ['IN-accept',['1NT','2C','2H','2NT'],'AK7.KQJ9.A54.873','3NT'],
 ['chasse-S',['1NT','2C','2D'],'AQ983.KJ92.Q7.83','3H'],
 ['chasse-H',['1NT','2C','2D'],'KJ92.AQ983.Q7.83','3S'],
 ['chasse-S-fit',['1NT','2C','2D','3H'],'KQ3.AJ2.AJ87.852','4S'],
 ['chasse-H-fit',['1NT','2C','2D','3S'],'KQ3.AJ2.AJ87.852','4H'],
 ['chasse-S-no-fit',['1NT','2C','2D','3H'],'KQ.AJ2.AJ87.8523','3NT'],
 ['chasse-H-no-fit',['1NT','2C','2D','3S'],'KQ3.AJ.AJ87.8523','3NT'],
 ['DS-start',['1NT'],'KJ92.AQ3.Q72.832','3C'],
 ['DS-5S',['1NT','3C'],'AQ953.QT4.A32.A9','3S'],
 ['DS-5H',['1NT','3C'],'AQ3.KQJ98.A32.87','3H'],
 ['DS-no-5',['1NT','3C'],'AK83.KQJ9.A54.87','3D'],
 ['DS-no5-cross-S',['1NT','3C','3D'],'KJ92.AQ3.Q72.832','3H'],
 ['DS-no5-cross-H',['1NT','3C','3D'],'AQ3.KJ92.Q72.832','3S'],
 ['DS-fit-S',['1NT','3C','3D','3H'],'AK83.KQJ9.A54.87','4S'],
 ['DS-fit-H',['1NT','3C','3D','3S'],'AK83.KQJ9.A54.87','4H'],
 ['DS-nofit-S',['1NT','3C','3D','3H'],'KQ3.AJ2.AJ87.852','3NT'],
 ['DS-5H-fit',['1NT','3C','3H'],'KJ92.AQ3.Q72.832','4H'],
 ['DS-5H-nofit',['1NT','3C','3H'],'KJ92.AQ.Q732.832','3NT']
];
for(const [id,bids,hand,want] of cases){
 for(const dealer of 'NESW')assert.equal(decide(pos(bids,hand,dealer))?.call,want,id+' '+dealer+' '+JSON.stringify(fitEvaluation(hand,'H')));
}
const landy=[
 ['D11','AJ83.KQ984.83.92','2C'],['D12','AQJ83.KQ984.8.92','2C'],
 ['D13','AJ5.KJT853.J.875','2D'],['D14','KQJT83.A72.83.92','2D'],
 ['D15','83.KQJ84.8.AJ972','2H'],['D16','KQJ83.82.AJ972.8','2S'],
 ['D17','K8.A72.KQJT83.92',null],['D18','AK83.KQJ8.AQ7.82',null], // no minor fifth; no automatic X
 ['X-example','AJ83.82.KQJ972.8','X']
];
for(const [id,hand,want] of landy){
 assert.equal(multiLandyShape(hand)?.call,want,id);
 for(const d of 'NESW'){const q=pos(['1NT'],hand,d,true);assert.equal(multiLandyProposal(q)?.call??null,want,id+' direct '+d);const q2=pos(['1NT','PASS','PASS'],hand,d,true);assert.equal(multiLandyProposal(q2)?.call??null,want,id+' réveil '+d);}
}
for(const [id,bids,hand,want] of [
 ['C1',['1NT','2D','PASS'],'KJ83.72.A72.9872','2H'],
 ['C4',['1NT','2C','PASS'],'KJ83.72.A72.9872','2S'],
 ['landy-equal',['1NT','2C','PASS'],'KJ8.Q72.9872.872','2D'],
 ['landy-show-S',['1NT','2C','PASS','2D','PASS'],'AQJ83.KQ98.83.92','2S'],
 ['landy-show-H',['1NT','2C','PASS','2D','PASS'],'AJ83.KQ984.83.92','2H'],
 ['multi-pass',['1NT','2D','PASS','2H','PASS'],'AJ5.KJT853.J.875','PASS'],
 ['multi-correct',['1NT','2D','PASS','2H','PASS'],'KQJT83.A72.83.92','2S']
])assert.equal(multiLandyProposal(pos(bids,hand,'N',true))?.call,want,id);
assert.deepEqual(fitEvaluation('A942.Q652.QT5.42','H',5),{h:8,l:0,d:3,hld:11,trumps:4,known:9,shortness:1,extra:2,shortHonorAdjustment:0});
assert.equal(majorSupportClass('932.A62.KJ76.K92','H').hld,11);
assert.equal(majorSupportClass('Q82.A62.AKJ7.932','H').delayedLevel,4);
assert.equal(majorSupportClass('AQ2.KJ5.AKJ7.932','H').delayedLevel,3);
assert.equal(minorTransferPositive('KQ3.AJ2.AJ87.852','D'),true);
assert.equal(minorTransferPositive('KQ3.AJ2.852.AJ87','D'),false);
assert.equal(minorTransferPositive('KQ3.AJ2.QJ.AJ872','D'),false);
assert.equal(fitEvaluation('AKQJ.T987.65432.-','H',5).shortness,3);
assert.equal(decide(pos(['1H','2D','2H'],'932.A62.KJ76.K92')),null);
// Do not turn Drury into a game-forcing delayed fit after a passed response.
assert.equal(decide(pos(['PASS','PASS','PASS','1S','PASS','2C','PASS','2S','PASS'],'A872.T93.J8.KQ85','N',true)),null);
// Native judgment may promote a good invitation; keep it rather than downgrade.
assert.equal(decide({...pos(['1NT'],'JT7.43.AT82.A983'),nativeCall:'3NT'}),null);
assert.equal(decide({...pos(['1NT'],'JT7.43.AT82.A983'),nativeCall:'2S'})?.call,'2C');
assert.equal(majorSupportClass('643.AQJ42.Q764.J','S').hld,12);
assert.equal(decide(pos(['PASS','PASS','1H','PASS'],'932.A62.KJ76.K92','N',true)),null,'passed hand preserve Drury');
assert.equal(multiLandyProposal(pos(['1NT','PASS','2C'],'AJ83.KQ984.83.92','N',true)),null);
assert.equal(decide(pos(['1NT','4NT'],'AK3.KQ7.KJ87.J82')),null,'quantitative not RKCB');
console.log(JSON.stringify({pass:true,documentedAndLogicCases:cases.length,rotated:cases.length*4,landyShape:landy.length,landyDirectAndBalancing:landy.length*8,landyContinuations:7,evaluationAndGuards:16}));
