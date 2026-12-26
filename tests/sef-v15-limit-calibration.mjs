import assert from 'node:assert/strict';
import {experimentalSefDecision as decide,fitEvaluation} from '../creole/v1/sef-conventions.mjs';
function pos(bids,hand,dealer,vul,nativeCall){const s='NESW',i=s.indexOf(dealer),a=bids.flatMap(c=>[c,'PASS']);return {dealer,seat:s[(i+a.length)%4],history:a.map((call,j)=>({seat:s[(i+j)%4],call})),hand,vul,nativeCall,limitCalibration:true};}
const rows=[
 [['1H','2NT'],'KQ83.Q9832.Q.KQJ','3H','4H'],
 [['1S','2NT'],'AT732.AQ9.J6.K97','3S','4S'],
 [['1S','3S'],'AQ752.62.J84.KJ6','PASS','PASS'],
 [['1H','3H'],'43.AQ843.AT86.J7','PASS','PASS']
];
for(const d of 'NESW')for(const [b,h,none,all] of rows){
 const m=b[0].at(-1),n=b[1]==='2NT'?3:4;assert.equal(fitEvaluation(h,m,n).hld,15);
 assert.equal(decide(pos(b,h,d,'None','4'+m))?.call,none);
 assert.equal(decide(pos(b,h,d,'All','4'+m))?.call,all);
 const own='NS'.includes(d)?'NS':'EW';assert.equal(decide(pos(b,h,d,own,'4'+m))?.call,all);
 assert.equal(decide(pos(b,h,d,own==='NS'?'EW':'NS','4'+m))?.call,none);
 assert.equal(decide({...pos(b,h,d,'All','4'+m),limitCalibration:false}),null);
 assert.equal(decide(pos(b,h,d,undefined,'4'+m)),null);
}
console.log(JSON.stringify({pass:true,rotated:96}));
