'use strict';
// Balanced challenge, NOT a sample of naturally reached 4SA auctions. Construct
// public 1M-3M-4NT positions with plausible high-card bands and an actual fit.
// Truth used only for cohort membership; no truth reaches the candidate.
const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('node:assert/strict');
const ctx=vm.createContext({URL,console});let root=__dirname+'/..';
vm.runInContext(fs.readFileSync(root+'/bidding-rules.js','utf8')+'\n'+fs.readFileSync(root+'/brl/brl-engine.js','utf8')+'\nthis.x=BrlEngine._test;this.isCallLegal=isCallLegal;this.isAuctionOver=isAuctionOver;this.determineContract=determineContract;\n'+fs.readFileSync(root+'/brl/brl-keycard-experiment.js','utf8'),ctx);
const x=ctx.x,e=ctx.BrlKeycardExperiment,w=fs.readFileSync(process.argv[2]);assert.equal(crypto.createHash('sha256').update(w).digest('hex'),'96cc4c3c993d168657e216b8b3bf3ebb681493b965dd6c908ecdee14d45b375f');const model=new x.PolicyModel(w.buffer.slice(w.byteOffset,w.byteOffset+w.byteLength));
let seed=Number(process.argv[3]||410030);const target=Number(process.argv[4]||17);
function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;}
const suits='CDHS',seats='NESW',deck=[...suits].flatMap(s=>[...'23456789TJQKA'].map(r=>s+r));
function shuffled(xs){let b=xs.slice();for(let i=0;i<b.length;i++){let j=i+Math.floor(rng()*(b.length-i));[b[i],b[j]]=[b[j],b[i]];}return b;}
function hand(a){return Object.fromEntries([...suits].map(s=>[s,a.filter(c=>c[0]===s).map(c=>c[1]).join('')]));}
function neural(h,hist,a,v,d){const l=x.buildLegalMask(hist,a),p=model.policy(x.encodeObservation(h,d,v,hist,a),l),mask=x.buildPlausibilityMask(h,hist,a,l);let best=0;for(let i=1;i<38;i++)if(mask[i]&&p[i]>p[best])best=i;return x.actionToCall(best);}
const cohort={low:0,high:0};let draws=0;
while((cohort.low<target||cohort.high<target)&&draws<2500000){
 draws++;
 const wanted=cohort.low<target&&(cohort.low<=cohort.high||cohort.high>=target)?'low':'high';
 const trump='HS'[draws%2];
 const patterns=wanted==='low'?[[2,0],[1,0],[1,1],[0,2]]:[[2,3],[1,3],[1,4],[0,5]];
 const [ka,kb]=patterns[Math.floor(draws/2)%patterns.length];
 const keys=shuffled(deck.filter(c=>c.endsWith('A')||c===trump+'K')),others=shuffled(deck.filter(c=>!keys.includes(c)));
 const ca=keys.slice(0,ka).concat(others.slice(0,13-ka)),cb=keys.slice(ka,ka+kb).concat(others.slice(13-ka,26-ka-kb));
 const rest=shuffled(deck.filter(c=>!ca.includes(c)&&!cb.includes(c))),cards=ca.concat(cb,rest);
 const a=hand(ca),b=hand(cb),ah=x.handFacts(a).hcp,bh=x.handFacts(b).hcp;
 if(ah<16||ah>21||bh<8||bh>12||ah+bh<27||a[trump].length<5||b[trump].length<4)continue;
 const fa=e.facts(a,trump),fb=e.facts(b,trump),resp=e.encode(fb),poss=e.decode(resp,fa);
 if(poss.length!==2||Math.max(...poss)+fa.keys<4||Math.min(...poss)+fa.keys>=4)continue;
 if(trump==='H'&&!fa.queen&&fa.keys<2)continue;
 const truth=fa.keys+fb.keys>=4?'high':'low';if(cohort[truth]>=target)continue;
 const index=cohort.low+cohort.high, dealer=seats[index%4],partner=seats[(seats.indexOf(dealer)+2)%4],v=['None','NS','EW','Both'][Math.floor(index/4)%4],hands={[dealer]:a,[partner]:b,[seats[(seats.indexOf(dealer)+1)%4]]:hand(cards.slice(26,39)),[seats[(seats.indexOf(dealer)+3)%4]]:hand(cards.slice(39,52))};
 const history=['1'+trump,'PASS','3'+trump,'PASS','4NT','PASS'].map((call,j)=>({call,seat:seats[(seats.indexOf(dealer)+j)%4]}));
 while(!ctx.isAuctionOver(history)&&history.length<47){const actor=seats[(seats.indexOf(dealer)+history.length)%4],call=neural(hands[actor],history,actor,v,dealer);assert(ctx.isCallLegal(history,call,actor));history.push({seat:actor,call});}
 cohort[truth]++;console.log(JSON.stringify({k:index,dealer,v,hands,history,challenge:truth}));
}
console.error(JSON.stringify({cohort,draws,synthetic:true,conditionedKeys:true}));assert.equal(cohort.low,target);assert.equal(cohort.high,target);
