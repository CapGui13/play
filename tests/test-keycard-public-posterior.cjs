const assert=require('node:assert/strict'),m=require('./keycard-public-posterior.cjs');
const deck=[...'CDHS'].flatMap(s=>[...'23456789TJQKA'].map(r=>s+r)),random=m.rng('20261229');
let n=0;function ck(x){assert(x);n++;}
for(let k=0;k<200;k++){
 const xs=deck.slice();for(let i=0;i<13;i++){const j=i+Math.floor(random()*(xs.length-i));[xs[i],xs[j]]=[xs[j],xs[i]];}
 const own=m.cardHand(xs.slice(0,13)),trump='HS'[k%2];
 const noFit=m.strata({ownHand:own,trump,response:null,minFit:0});ck(noFit.totalWeight===m.choose(39,13));
 let total=0;for(const response of ['5C','5D','5H','5S']){
  const t=m.strata({ownHand:own,trump,response,minFit:8});total+=t.totalWeight;
  if(!t.totalWeight)continue;
  const a=m.posterior({ownHand:own,trump,response,minFit:8,samplesPerGroup:4,history:[],dealer:'N',actor:'N',vulnerable:'None'});
  ck(Math.abs(a.groups.reduce((s,g)=>s+g.mass,0)-1)<1e-10);ck(a.safe>=0&&a.safe<=1+1e-10);
  for(const g of t.groups){const p=m.sampleGroup(g,t,random),cards=m.handCards(p),keys=cards.filter(c=>c.endsWith('A')||c===trump+'K').length;
   ck(cards.length===13&&new Set(cards).size===13&&cards.every(c=>!xs.slice(0,13).includes(c)));
   ck(own[trump].length+p[trump].length>=8);ck(keys===g.keys);ck(m.answer(keys,p[trump].includes('Q'))===response);
   ck(cards.filter(c=>c.endsWith('A')).length===g.aces);ck(!!p[trump].includes('K')===g.K);
  }
 }
 ck(total===m.strata({ownHand:own,trump,response:null,minFit:8}).totalWeight);
}
const probe={ownHand:{C:'AKJ',D:'987',H:'543',S:'6542'},trump:'S',response:'5C',minFit:8,samplesPerGroup:32,history:[],dealer:'N',actor:'N',vulnerable:'None'};
const broad=m.posterior(probe);ck(broad.safe>0&&broad.safe<1);
const fav=m.posterior({...probe,likelihood:candidate=>m.handCards(candidate).filter(c=>c.endsWith('A')||c==='SK').length===3?1:0});
ck(Math.abs(fav.safe-1)<1e-12);ck(fav.ess>0);
const repeat=m.posterior(probe);ck(JSON.stringify(repeat)===JSON.stringify(broad));
const anti=m.posterior({...probe,likelihood:candidate=>m.handCards(candidate).filter(c=>c.endsWith('A')||c==='SK').length===0?1:0});
ck(anti.safe===0);
console.log(JSON.stringify({assertions:n,method:'exact combinations + stratified synthetic partner samples, no hidden cards'}));
