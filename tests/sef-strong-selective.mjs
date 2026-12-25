import assert from 'node:assert/strict';
import {strongSelectiveDecision as decide} from '../creole/v1/sef-opening-conventions.mjs';
function pos(bids,hand,dealer='N',nativeCall){const s='NESW',i=s.indexOf(dealer),a=bids.flatMap(c=>[c,'PASS']);return {dealer,seat:s[(i+a.length)%4],history:a.map((call,j)=>({seat:s[(i+j)%4],call})),hand,nativeCall};}
const rows=[
 [['2D','2H'],'AKQJ83.AK7.AK7.5','2S','5NT'],
 [['2D','2H'],'AKQJ83.AK7.AK7.5',null,'2S'],
 [['2D','2H'],'AKQ3.KQ7.AK87.K5','2NT','4NT'],
 [['2D','3C'],'AKQ3.KQ7.AK87.K5','3NT','4NT'],
 [['2D','2H','2NT','3NT'],'AKQ3.KQ7.AK87.K5','PASS','6NT'],
 [['2D','2NT','2NT'],'K83.KQ7.9873.852',null,null], // invalid equal bid
 [['2D','2NT','3NT'],'K83.KQ7.Q873.852','4NT',null],
 [['2D','2NT','3NT','4NT'],'AKQ3.AK7.AQ87.K5','6NT',null],
 [['2D','2NT','3NT','4NT'],'AKQ3.KQ7.AK87.K5','PASS',null]
];
for(const [b,h,w,n] of rows)for(const d of 'NESW')assert.equal(decide(pos(b,h,d,n))?.call??null,w,JSON.stringify([b,h,d]));
console.log(JSON.stringify({pass:true,rotated:rows.length*4}));
