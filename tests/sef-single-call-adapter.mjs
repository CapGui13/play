import assert from 'node:assert/strict';import {createSefResearchAdapter,prepareSefRequest} from '../creole/v1/sef-single-call-adapter.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let count=0;
for(const dealer of 'NESW'){
 const input=(calls,hand,extra={})=>{const history=calls.reduce((h,call)=>[...h,{call,seat:currentTurnSeat(dealer,h)}],[]);return {dealer,seat:currentTurnSeat(dealer,history),history,hand,vul:'None',...extra};};
 let sent=[];const adapter=(call,strict=true,supportsMaskedBid=true)=>createSefResearchAdapter({strict,supportsMaskedBid,askBid:async q=>{sent.push(q);return {call};}});
 const a=input(['1NT','PASS','2C','PASS','2NT','PASS','3S','PASS'],'KQ72.QJ83.K86.A9');
 assert.equal((await adapter('3NT').decide(a)).call,'3NT');assert.equal(sent.length,1);assert.deepEqual(sent[0].allowedCalls,['PASS','3NT','4S']);assert.deepEqual(sent[0].position.history,['1NT','PASS','2C','PASS','2S','PASS','3S','PASS']);count+=4;
 sent=[];await assert.rejects(adapter('3NT',true,false).decide(a),e=>e.code==='masked-bid-not-supported');assert.equal(sent.length,0);count+=2;
 sent=[];await assert.rejects(adapter('4H').decide(a),e=>e.code==='illegal-model-response');assert.equal(sent.length,1);count+=2;
 sent=[];const b=input(['1NT','2C','PASS'],'4.5.KQJ9432.A643');let r=await adapter('2S').decide(b);assert.equal(r.call,'2D');assert.equal(r.requests,1);assert.equal(sent.length,1);assert.deepEqual(sent[0].position.history,['1NT','2D','PASS']);count+=4;
 sent=[];const c=input(['1NT','PASS'],'8.76.KJ974.AQ954');r=await adapter('2S').decide({...c,deal:{hands:{E:'SECRET'}}});assert.equal(r.call,'3D');assert.equal(sent.length,1);assert.equal(JSON.stringify(sent).includes('SECRET'),false);assert.equal(Object.keys(sent[0].position).sort().join(','),'dealer,hand,history,system,theirSystem,vul');count+=4;
 const d=input(['1NT','PASS','3D','PASS'],'T83.AT4.AQ7.KQJ3');sent=[];assert.equal((await adapter('4H').decide(d)).call,'5C');assert.equal(sent.length,1);count+=2;
 const e=input(['1NT','PASS'],'6.A95.KQ942.A874');sent=[];await assert.rejects(adapter('2S').decide(e),e=>e.code==='profile-incomplete'&&e.diagnostic.conflict==='nt-response-reserved');assert.equal(sent.length,1);sent=[];r=await adapter('2S',false).decide(e);assert.equal(r.coverage,'reserved-conflict');assert.equal(r.profileBlocked,true);assert.equal(sent.length,1);count+=5;
 const f=input(['1NT','2C','PASS','2D','PASS','2H','PASS'],'43.52.KQJ932.A64',{pending:true});sent=[];r=await adapter('PASS').decide(f);assert.equal(r.call,'PASS');assert.equal(r.pending,false);assert.equal(r.coverage,'explicit');count+=3;
 const malformed=prepareSefRequest;assert.throws(()=>malformed({...a,hand:'AK.AK.XX.2'}),e=>e.code==='invalid-hand');count++;
}
console.log(`PASS ${count} assertions, four rotations: single request, mask capability, legal decisions, strict ambiguity, no hidden hands`);
