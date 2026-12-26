import assert from 'node:assert/strict';
import {gamblingMinor,gambling3NTDecision as decide} from '../creole/v1/sef-opening-conventions.mjs';
function pos(bids,hand,dealer='N'){const s='NESW',i=s.indexOf(dealer),a=bids.flatMap(c=>[c,'PASS']);return {dealer,seat:s[(i+a.length)%4],history:a.map((call,j)=>({seat:s[(i+j)%4],call})),hand};}
const rows=[
 [[], '83.72.98.AKQJT83','3NT'],[[],'83.72.AKQJT83.98','3NT'],
 [[], 'A3.72.98.AKQJT83',null],[[],'83.Q2.Q8.AKQJT83',null],
 [[], '83.72.98.AKJT983',null],
 [['3NT'],'AK8.A92.KQ83.752','PASS'],
 [['3NT'],'K83.92.9873.8752','4C'],
 [['3NT','4C'],'83.72.AKQJT83.98','4D'],
 [['3NT','4C'],'83.72.98.AKQJT83','PASS'],
 [['3NT','5C'],'83.72.AKQJT83.98','5D'],
 [['3NT','5C'],'83.72.98.AKQJT83','PASS'],
 [['3NT','4C','4D'],'983.972.873.8752','PASS'],
 [['3NT','5C','5D'],'983.972.87.87542','PASS'],
 [['3NT','4D'],'83.72.98.AKQJT83','4NT'],
 [['3NT','4D'],'8.732.98.AKQJT83','4S'],
 [['3NT','4D'],'83.7.982.AKQJT83','4H'],
 [['3NT','4D'],'832.72.9.AKQJT83','5C'],
 [['3NT','4H'],'83.72.98.AKQJT83','PASS']
];
for(const [b,h,w] of rows)for(const d of 'NESW')assert.equal(decide(pos(b,h,d))?.call??null,w,JSON.stringify([b,h,d]));
assert.equal(gamblingMinor('83.72.98.AKQJT83'),'C');
const q=pos(['3NT'],'AK8.A92.KQ83.752');q.history[1].call='X';assert.equal(decide(q),null);
console.log(JSON.stringify({pass:true,rotated:rows.length*4,competitionExcluded:true}));
