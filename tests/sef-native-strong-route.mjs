import assert from 'node:assert/strict';
import {nativeStrong3NTRouting as decide} from '../creole/v1/sef-opening-conventions.mjs';
function pos(bids,hand,dealer,nativeCall){const s='NESW',i=s.indexOf(dealer),a=bids.flatMap(c=>[c,'PASS']);return {dealer,seat:s[(i+a.length)%4],history:a.map((call,j)=>({seat:s[(i+j)%4],call})),hand,nativeCall};}
for(const d of 'NESW'){
 const h='AQ.K84.AK75.AKQ7';
 assert.equal(decide(pos([],h,d,'3NT'))?.call,'2C');assert.equal(decide(pos([],h,d,'2C')),null);
 assert.equal(decide(pos(['2C','2D'],h,d,'2NT'))?.call,'3NT');assert.equal(decide(pos(['2C','2D'],h,d,'3NT')),null);
 assert.equal(decide(pos(['2C','2NT'],h,d,'4NT')),null);
 assert.equal(decide(pos([], 'AKQ3.KQ7.AK87.K5',d,'2C')),null);
 assert.equal(decide(pos(['2C','2D'],'AKQ3.KQ7.AK87.K5',d,'2NT')),null);
}
console.log(JSON.stringify({pass:true,rotated:28}));
