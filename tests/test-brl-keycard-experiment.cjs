const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({console});
vm.runInContext(fs.readFileSync(__dirname+'/../bidding-rules.js','utf8')+'\nthis.isCallLegal=isCallLegal;\n'+fs.readFileSync(__dirname+'/../brl/brl-keycard-experiment.js','utf8'),ctx);
const e=ctx.BrlKeycardExperiment;
let n=0;function check(a,b){assert.equal(a,b);n++;}
const seats='NESW';const ranks='23456789TJQKA';const deck=[...'CDHS'].flatMap(s=>[...ranks].map(r=>s+r));
let seed=20261229;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;}
function random(a,k){let b=a.slice();for(let i=0;i<k;i++){let j=i+Math.floor(rnd()*(b.length-i));[b[i],b[j]]=[b[j],b[i]];}return b;}
function hand(a){return Object.fromEntries([... 'CDHS'].map(s=>[s,a.filter(c=>c[0]===s).map(c=>c[1]).join('')]));}
let distribution={},attempts=0,unsafe=0,slams=0,ambiguous=0;
for(const trump of 'HS')for(const dealer of seats)for(let lead=0;lead<4;lead++)for(let i=0;i<200;i++){
  const cards=random(deck,26),a=hand(cards.slice(0,13)),b=hand(cards.slice(13,26));
  const fa=e.facts(a,trump),fb=e.facts(b,trump);
  const ownKeys=h=>Object.values(h).filter(s=>s.includes('A')).length+Number(h[trump].includes('K'));
  check(fa.keys,ownKeys(a));check(fb.keys,ownKeys(b));
  const response=fb.keys%3===0?'5C':fb.keys%3===1?'5D':fb.queen?'5S':'5H';
  const calls=Array(lead).fill('PASS').concat(['1'+trump,'PASS','3'+trump,'PASS','4NT','PASS']);
  const hist=calls.map((call,j)=>({call,seat:seats[(seats.indexOf(dealer)+j)%4]}));
  const actor=seats[(seats.indexOf(dealer)+calls.length)%4],asker=seats[(seats.indexOf(actor)+2)%4];
  const r=e.decide({dealer,history:hist,actor,hand:b,networkCall:'PASS'});check(r.call,response);
  distribution[response]=(distribution[response]||0)+1;
  check(e.decode(response,fa).includes(fb.keys),true);
  const ask=e.decide({dealer,history:hist.slice(0,-2),actor:asker,hand:a,networkCall:'4NT'});
  check(ask?.call||'4NT',trump==='H'&&!fa.queen&&fa.keys<2?'4'+trump:'4NT');
  if(trump==='H'&&!fa.queen&&fa.keys<2)continue;
  const h=hist.concat([{seat:actor,call:response},{seat:seats[(seats.indexOf(actor)+1)%4],call:'PASS'}]);
  const c=e.decide({dealer,history:h,actor:asker,hand:a,networkCall:'6'+trump});
  attempts++;check(!!c.blocked,false);check(ctx.isCallLegal(h,c.call,asker),true);
  if(e.decode(response,fa).length>1)ambiguous++;
  if(c.call==='6'+trump){slams++;if(fa.keys+fb.keys<4)unsafe++;check(fa.keys+fb.keys>=4,true);check(fa.queen||fb.queen||fa.keys+fb.keys===5,true);}
  // Partner private hand is not an input; no synthetic inference observes it.
  const wrongOrder=hist.slice();wrongOrder[1]={...wrongOrder[1],seat:wrongOrder[0].seat};
  check(e.decide({dealer,history:wrongOrder,actor,hand:b,networkCall:'PASS'}),null);
}
check(unsafe,0);
console.log(JSON.stringify({assertions:n,responseDistribution:distribution,validRobotAsks:attempts,ambiguous,slams,slamsMissingTwoKeys:unsafe,scope:'direct major fit randomized positions; never loaded by site'}));
