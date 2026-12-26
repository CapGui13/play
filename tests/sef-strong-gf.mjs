import assert from 'node:assert/strict';
import {strongGameForceNaturalDecision as decide} from '../creole/v1/sef-opening-conventions.mjs';
function pos(bids,hand,dealer='N'){const s='NESW',i=s.indexOf(dealer),a=bids.flatMap(c=>[c,'PASS']);return {dealer,seat:s[(i+a.length)%4],history:a.map((call,j)=>({seat:s[(i+j)%4],call})),hand};}
const rows=[
 [['2D','2H'],'AKQ3.KQ7.AK87.K5','2NT'],
 [['2D','3C'],'AKQ3.KQ7.AK87.K5',null], // own club king, three? actual 2 aces, valid CRM club ace, should 3NT: corrected below
 [['2D','2H'],'AKQJ83.AK7.AK7.5','2S'],
 [['2D','3D'],'AKQJ83.AK7.KQ7.5','3S'],
 [['2D','2H'],'AKQJ983.AKQ.KQ.5','4S'],
 [['2D','2H','2S'],'983.72.98753.852','4S'],
 [['2D','2H','2S'],'983.72.98753.852','4S'],
 [['2D','3C','3NT'],'83.72.98753.A852',null], // nonbalanced
 [['2D','3C','3NT'],'832.72.9873.A852','PASS'],
 [['2D','2H','4S'],'983.72.98753.852','PASS']
];
rows[1][2]='3NT';
for(const [b,h,w] of rows)for(const d of 'NESW')assert.equal(decide(pos(b,h,d))?.call??null,w,JSON.stringify([b,h,d]));
console.log(JSON.stringify({pass:true,cases:rows.length,rotated:rows.length*4}));
