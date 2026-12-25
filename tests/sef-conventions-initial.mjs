import assert from 'node:assert/strict';
import {experimentalSefDecision as decide,countKeycards,encodeRKCB3041,decodeRKCB3041} from '../creole/v1/sef-conventions.mjs';
const rows=[
 ['B01','KQJ83.QJ7.KQ7.83','5D'],['B02','QJ983.KQ7.KQ7.J3','5C'],
 ['B03','AKJ83.QJ7.KQ7.83','5H'],['B04','AKQ83.J87.KQ7.83','5S'],
 ['B05','AKJ83.87.KJ7.A83','5C'],['B06','AKJ83.A7.KJ7.A83','5D'],
 ['K01','KQ8.KQ7.Q7.KJ987','5D'],['K02','QJ8.KQ7.Q7.KJ987','5C'],
 ['K03','AK8.QJ7.K7.QJ987','5H'],['K04','AKQ.QJ7.K7.QJ987','5S'],
 ['K05','AK8.AJ7.K7.QJ987','5C'],['K06','AK8.AJ7.K7.AJ987','5D']
];
function pos(bids,hand,dealer='N'){
 const h=[];const seats='NESW';
 for(const c of bids){h.push({seat:seats[(seats.indexOf(dealer)+h.length)%4],call:c});h.push({seat:seats[(seats.indexOf(dealer)+h.length)%4],call:'PASS'});}
 return {dealer,seat:seats[(seats.indexOf(dealer)+h.length)%4],history:h,hand};
}
for(const [id,hand,want] of rows){
 const seq=id[0]==='B'?['1S','2NT','4NT']:['1S','2C','2D','2S','4NT'];
 for(const seat of 'NESW')assert.equal(decide(pos(seq,hand,seat))?.call,want,id+' '+seat);
}
const cases=[
 ['ST1',['1NT','2C'],'AK83.KQJ9.A54.87','3C'],
 ['ST2',['1NT','2C'],'AJ83.KQJ9.A54.87','2NT'],
 ['ST3',['1NT','2C'],'AQ83.KQJ9.A54.87','2NT'],
 ['IN1',['1NT'],'KJ3.QT7.Q972.852','2C'],
 ['IN2',['1NT'],'KJ3.QJ7.Q972.852','2C'],
 ['N20',['1S','1NT'],'AKJ83.Q72.K84.92','PASS'],
 ['N21',['1S','1NT'],'AQJ83.K72.Q84.92','PASS'],
 ['N13',['1S','1NT'],'AKJ83.K72.84.Q92','PASS'],
 ['R01',['1C','1S','1NT'],'KQJ83.72.AJ73.82','2C'],
 ['R02',['1D','1S','1NT'],'KQJ83.72.82.AJ73','2C']
];
for(const [id,bids,hand,want] of cases)assert.equal(decide(pos(bids,hand))?.call,want,id);
for(const [bids,hand] of [
 [['1NT','4NT'],'AQ3.KQ7.KT87.J82'],[['1NT','4NT'],'AK3.KQ7.KJ87.J82'],
 [['1NT','2C'],'AK7.KQJ9.A54.873'],[['1NT','2C'],'AJ83.KQ7.AJ7.842'],
 [['1NT'],'AQ95.QT7.Q972.82'],[['1NT'],'83.72.KJ9872.852'],
 [['1S','1NT'],'AKJ83.Q72.AK4.92'],[['1S','1NT'],'AKJ83.Q72.KQ84.2'],
 [['1S','2S','4NT'],'AKJ83.87.KJ7.A83'],[['1S','2NT','4NT','5C'],'AKJ83.87.KJ7.A83']
])assert.equal(decide(pos(bids,hand)),null,bids.join(' '));
const wrong=pos(['1S','2NT','4NT'],rows[0][1]);assert.equal(decide({...wrong,seat:'N'}),null);
const competitive=structuredClone(wrong);competitive.history[1].call='X';assert.equal(decide(competitive),null);
assert.equal(decide({...wrong,hand:'KKJ83.QJ7.KQ7.83'}),null);
assert.equal(encodeRKCB3041(5,true),null);
assert.deepEqual(decodeRKCB3041('5C').counts,[0,3]);
let checked=0;let seed=12345678;
const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
const deck=[...'SHDC'].flatMap(s=>[...'AKQJT98765432'].map(r=>s+r));
for(let t=0;t<10000;t++){
 const cards=[...deck];for(let i=51;i>0;i--){const j=Math.floor(rng()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}
 const sample=cards.slice(0,13),hand=[...'SHDC'].map(s=>sample.filter(x=>x[0]===s).map(x=>x[1]).join('')).join('.');
 for(const trump of 'SHDC'){
  const n=sample.filter(x=>x[1]==='A'||x===trump+'K').length,queen=sample.includes(trump+'Q');
  assert.deepEqual(countKeycards(hand,trump),{keycards:n,queen});
  const call=encodeRKCB3041(n,queen);
  if(n<5){const decoded=decodeRKCB3041(call);assert(decoded.counts.includes(n));if(n===2)assert.equal(decoded.queen,queen);}
  else assert.equal(call,null);
  checked++;
 }
}
console.log(JSON.stringify({pass:true,documentedRKCB:rows.length,rotatedRKCB:48,documentedOther:cases.length,negative:13,randomHandTrump:checked}));
