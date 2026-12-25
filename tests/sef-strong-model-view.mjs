import assert from 'node:assert/strict';
import {strongModelView as view} from '../creole/v1/sef-strong-model-view.mjs';
function pos(bids,hand,dealer='N'){const s='NESW',i=s.indexOf(dealer),a=bids.flatMap(c=>[c,'PASS']);return {dealer,seat:s[(i+a.length)%4],history:a.map((call,j)=>({seat:s[(i+j)%4],call})),hand};}
for(const d of 'NESW'){
 const a=view(pos(['2D','2H'],'AKQJ83.AK7.AK7.5',d));
 assert.ok(a.allowed.includes('2S'));assert.ok(!a.allowed.includes('6S'));assert.ok(!a.allowed.includes('PASS'));assert.deepEqual(a.history.map(x=>x.call),['2C','PASS','2D','PASS']);
 const b=view(pos(['2D','2H','2S'],'983.72.98753.852',d));assert.ok(b.allowed.includes('4S'));assert.ok(!b.allowed.includes('PASS'));
 const c=view(pos(['2D','2H','2S','3S'],'AKQJ83.AK7.AK7.5',d));assert.ok(c.allowed.includes('4S'));assert.ok(!c.allowed.includes('4NT'));
 assert.equal(view(pos(['2D','2H'],'83.72.KQJT83.852',d)),null);
 assert.equal(view(pos(['2D','2H','2S','3S','4NT'],'983.72.98753.852',d)),null);
 assert.equal(view(pos(['2D','2H','2S'],'A83.72.98753.852',d)),null);
}
console.log(JSON.stringify({pass:true,rotated:24}));
