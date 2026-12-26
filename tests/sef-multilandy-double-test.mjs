import assert from 'node:assert/strict';
import {multiLandyDoubleDecision as d,doubleIntervene as allow} from '../creole/v1/sef-multilandy-double.mjs';
function pos(dealer,seq,hand,vul='None'){const s='NESW',i=s.indexOf(dealer);const history=seq.map((call,j)=>({call,seat:s[(i+j)%4]}));return {dealer,seat:s[(i+seq.length)%4],history,hand,vul};}
const dHand='KQ98.4.AJT976.65',cHand='AK97.4.86.QJT976',weak='J976.A87.975.862',weakMinor='87.654.KJ97.9862',fallback='J976.87.KJ97.862';
for(const dealer of 'NESW'){
 const call=(seq,h,vul)=>d(pos(dealer,seq,h,vul))?.call;
 assert.equal(call(['1NT'],dHand),'X');
 assert.equal(call(['1NT'],cHand),'X');
 assert.equal(call(['1NT'],'KQ98.54.AJT97.65'),undefined);
 assert.equal(call(['1NT','X','PASS'],weak),'2D');
 assert.equal(call(['1NT','X','PASS'],weakMinor),'2C');
 assert.equal(call(['1NT','X','PASS','2C','PASS'],dHand),'2D');
 assert.equal(call(['1NT','X','PASS','2C','PASS'],cHand),'PASS');
 assert.equal(call(['1NT','X','PASS','2D','PASS'],dHand),'2S');
 assert.equal(call(['1NT','X','PASS','2D','PASS','2S','PASS'],weak),'PASS');
 assert.equal(call(['1NT','X','PASS','2D','PASS','2H','PASS'],fallback),'2NT');
 assert.equal(call(['1NT','X','PASS','2D','PASS','2S','PASS','2NT','PASS'],dHand),'3D');
 assert.equal(call(['1NT','X','PASS','2D','PASS','2S','PASS','2NT','PASS','3D','PASS'],fallback),'PASS');
 assert.equal(call(['1NT','X','2H'],weak),undefined);
 assert.equal(call(['1NT','X','XX'],weak),undefined);
}
console.log('56 rotated assertions passed');
for(const dealer of 'NESW'){
 const call=(seq,h)=>d({...pos(dealer,seq,h),landyCompetition:true})?.call;
 assert.equal(call(['1NT','X','XX'],weak),'PASS');
 assert.equal(call(['1NT','X','XX','PASS','PASS'],dHand),'2D');
 assert.equal(call(['1NT','X','XX','PASS','PASS','2D','PASS'],weak),'PASS');
 assert.equal(call(['1NT','X','2H'],'87.654.KQ97.9862'),'2NT');
 assert.equal(call(['1NT','X','2H','2NT','PASS'],dHand),'3D');
 assert.equal(call(['1NT','X','2H','2NT','PASS','3D','PASS'],weakMinor),'PASS');
 assert.equal(call(['1NT','X','XX'],'J87654.87.KJ9.86'),'2S');
 assert.equal(call(['1NT','X','2H'],weak),'PASS');
}
console.log('32 competitive-double research rotations passed');
