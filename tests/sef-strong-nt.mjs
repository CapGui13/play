import assert from 'node:assert/strict';
import {strongNTDecision} from '../creole/v1/sef-opening-conventions.mjs';
function pos(bids,hand,dealer='N'){const seats='NESW',i=seats.indexOf(dealer),calls=bids.flatMap(c=>[c,'PASS']);return {dealer,seat:seats[(i+calls.length)%4],history:calls.map((call,j)=>({seat:seats[(i+j)%4],call})),hand};}
const rows=[
 [['2C','2D','2NT'],'83.72.98753.9852','PASS'],
 [['2D','2H','2NT'],'83.72.98753.9852','3NT'], // no major, game forced
 [['2D','2H','2NT'],'832.72.9873.9852','3NT'],
 [['2C','2D','2NT'],'83.987532.73.852','3D'],
 [['2D','2H','2NT'],'83.987532.73.852','3D'],
 [['2D','2H','2NT'],'9832.9873.73.852','3C'],
 [['2C','2D','2NT'],'Q9832.9873.7.852','3H'], // weak Texas rather than forcing Stayman
 [['2C','2D','2NT'],'K9832.Q873.7.852','3C'],
 [['2C','2D','2NT','3C'],'AKQ3.KQJ7.AK8.52','3NT'],
 [['2C','2D','2NT','3C'],'AKJ3.KQ7.AK87.K5','3S'],
 [['2C','2D','2NT','3C'],'AKJ.KQ7.AK87.K52','3D'],
 [['2C','2D','2NT','3C','3D'],'K9832.Q873.7.852','3H'],
 [['2C','2D','2NT','3C','3D','3H'],'AKJ.KQ7.AK87.K52','4S'],
 [['2C','2D','2NT','3C','3NT'],'K9832.Q873.7.852','4D'],
 [['2C','2D','2NT','3C','3NT','4D'],'AKQ3.KQJ7.AK8.52','4S'],
 [['2C','2D','2NT','3D'],'AKJ3.KQ7.AK87.K5','3H'],
 [['2C','2D','2NT','3D','3H'],'83.987532.73.852','PASS'],
 [['2D','2H','2NT','3D','3H'],'83.987532.73.852','4H'],
 [['2D','2H','2NT','3D','3H'],'832.98753.73.852','3NT'],
 [['2D','2H','2NT','3D','3H','3NT'],'AKQ3.KQ7.AK87.K5','4H'],
];
for(const [b,h,w] of rows)for(const d of 'NESW')assert.equal(strongNTDecision(pos(b,h,d))?.call??null,w,JSON.stringify([b,h,d]));
console.log(JSON.stringify({pass:true,cases:rows.length,rotated:rows.length*4}));
