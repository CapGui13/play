import assert from 'node:assert/strict';
import {projectFrenchToGib as project,acceptProjectedDecision as accept} from '../creole/v1/sef-semantic-projection.mjs';
import {experimentalSefDecision as decide,multiLandyProposal,multiLandyOptions} from '../creole/v1/sef-conventions.mjs';
function pos(bids,hand,dealer='N',full=false){
 const calls=full?bids:bids.flatMap(c=>[c,'PASS']);
 const seats='NESW',i=seats.indexOf(dealer);
 return {dealer,seat:seats[(i+calls.length)%4],history:calls.map((call,j)=>({seat:seats[(i+j)%4],call})),hand};
}
for(const dealer of 'NESW'){
 for(const m of 'HS'){
  const q=pos(['1NT','2C','2NT','3'+m],'AQ3.KJ2.AJ87.852',dealer),p=project(q);
  assert.equal(p.kind,'stayman-both-fit-invite');
  assert.deepEqual(p.history.map(x=>x.call),['1NT','PASS','2C','PASS','2'+m,'PASS','3'+m,'PASS']);
  assert.equal(accept(p,'4'+m,q)?.call,'4'+m);
  assert.equal(accept(p,'PASS',q)?.call,'PASS');
  assert.equal(accept(p,'3NT',q),null);
  assert.deepEqual(q.history.map(x=>x.call),['1NT','PASS','2C','PASS','2NT','PASS','3'+m,'PASS'],'no mutation');
 }
 const q=pos(['1NT','2C','PASS'],'KJ83.A72.Q72.987',dealer,true),p=project(q);
 assert.equal(p.kind,'landy-direct-choice');assert.equal(p.history[1].call,'2D');
 assert.equal(accept(p,'4S',q)?.call,'4S');assert.equal(accept(p,'2NT',q),null);
 const r=pos(['1NT','2C','PASS','3S','PASS'],'AJ83.KQ984.83.92',dealer,true),p2=project(r);
 assert.equal(p2.kind,'landy-natural-raise');assert.equal(accept(p2,'4S',r)?.call,'4S');assert.equal(accept(p2,'4H',r),null);
}
for(const seq of [['1NT','2C','X'],['1NT','2C','2D'],['1NT','2C','PASS','2D','PASS'],['1NT','2D','PASS'],['1NT','2C','PASS','2H','PASS','2S','PASS']]){
 const q=pos(seq,'KJ83.A72.Q72.987','N',true);assert.equal(project(q),null,seq.join(' '));
}
const f=multiLandyOptions('J972.AJ865..A984');assert(f.some(x=>x.call==='2C')&&f.some(x=>x.call==='2H'));
const q=pos(['1NT'],'J972.AJ865..A984','N',true);
assert.equal(multiLandyProposal({...q,nativeCall:'2H'})?.call,'2H','native suit is also target-compatible');
assert.equal(multiLandyProposal({...q,nativeCall:'2D'})?.call,'2C','native both-majors mapping');
assert.equal(multiLandyProposal({...q,nativeCall:'X'}),null);
assert.equal(decide({...pos(['1NT'],'Q74.K75.K95.QT73'),nativeCall:'3NT'}),null,'flat natural game retained');
assert.equal(decide(pos(['1NT','2C','2NT'],'K982.K72.Q72.987'))?.call,'3S');
assert.equal(decide(pos(['1NT','2C','2NT'],'AQ82.K72.Q72.987'))?.call,'4S');
assert.equal(decide(pos(['1NT','2C','3C'],'K982.K72.Q72.987'))?.call,'4S');
assert.equal(decide(pos(['1NT','2C','2NT','4S'],'AQ83.KQJ9.A54.87'))?.call,'PASS');
assert.equal(decide(pos(['1NT','2C','3C','3NT'],'AK83.KQJ9.A54.87'))?.call,'PASS');
assert.equal(multiLandyProposal(pos(['1NT','2C','PASS','2D','PASS','2H','PASS'],'KJ8.Q72.9872.872','N',true))?.call,'PASS');
assert.equal(multiLandyProposal(pos(['1NT','2D','PASS','2H','PASS','2S','PASS'],'KJ83.72.A72.9872','N',true))?.call,'PASS');
assert.equal(decide({...pos(['1NT'],'3.T6.KQT97543.Q3'),nativeCall:'3NT'}),null,'running long minor preserves native natural game');
assert.equal(decide({...pos(['1NT'],'832.T7.65.AQJ732'),nativeCall:'2C'})?.call,'2C','quality length invitation');
assert.equal(decide(pos(['1NT','2C','2H'],'832.T7.65.AQJ732'))?.call,'2NT','length invitation continuation');
assert.equal(multiLandyOptions('8754.KQ.AT97652.').some(x=>x.call==='X'),true);
assert.equal(multiLandyProposal({...pos(['1NT'],'8754.KQ.AT97652.','N',true),nativeCall:'2C'}),null,'non-equivalent artificial double deferred');
console.log(JSON.stringify({pass:true,projectionContexts:16,negativeContexts:5,nativeJudgmentAndContinuations:16,rotation:'NESW'}));
