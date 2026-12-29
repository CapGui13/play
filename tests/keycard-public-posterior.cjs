'use strict';
// Research only. The inputs are the decision maker's own hand and a public
// response. Sample synthetic partner hands; never use the real partner hand.
const SUITS='CDHS', RANKS='23456789TJQKA', SEATS='NESW';
const deck=[...SUITS].flatMap(s=>[...RANKS].map(r=>s+r));
function choose(n,k){if(k<0||k>n)return 0;k=Math.min(k,n-k);let a=1;for(let i=1;i<=k;i++)a=a*(n-k+i)/i;return Math.round(a);}
function handCards(hand){return [...SUITS].flatMap(s=>[...String(hand?.[s]||'').toUpperCase()].map(r=>s+r));}
function cardHand(cards){return Object.fromEntries([...SUITS].map(s=>[s,cards.filter(c=>c[0]===s).map(c=>c[1]).join('')]));}
function answer(n,q){return n%3===0?'5C':n%3===1?'5D':q?'5S':'5H';}
function strata({ownHand,trump,response,minFit=8}){
 const own=handCards(ownHand);if(own.length!==13||new Set(own).size!==13||own.some(c=>!deck.includes(c))||![...SUITS].includes(trump))throw Error('invalid own hand/trump');
 const unseen=deck.filter(c=>!own.includes(c));const key=unseen.filter(c=>c.endsWith('A')||c===trump+'K');const q=trump+'Q',missQ=unseen.includes(q);
 const rest=unseen.filter(c=>!key.includes(c)&&c!==q);const tr=rest.filter(c=>c[0]===trump),side=rest.filter(c=>c[0]!==trump);
 const ownTr=own.filter(c=>c[0]===trump).length,ownKeys=own.filter(c=>c.endsWith('A')||c===trump+'K').length;
 const groups=new Map();
 for(let bits=0;bits<2**key.length;bits++)for(let qHere=0;qHere<=(missQ?1:0);qHere++){
  let fixed=key.filter((_,i)=>bits&(1<<i)),n=fixed.length,aces=fixed.filter(c=>c.endsWith('A')).length,K=fixed.includes(trump+'K');
  if(response&&answer(n,!!qHere)!==response)continue;
  if(qHere)fixed.push(q);const nTr=fixed.filter(c=>c[0]===trump).length;
  for(let t=0;t<=tr.length;t++){
   const k=13-fixed.length-t;if(ownTr+nTr+t<minFit)continue;
   const weight=choose(tr.length,t)*choose(side.length,k);if(!weight)continue;
   const id=[n,aces,+K,qHere].join(':');let group=groups.get(id);
   if(!group){group={keys:n,aces,K,queen:!!qHere,totalKeys:ownKeys+n,totalWeight:0,strata:[]};groups.set(id,group);}
   group.totalWeight+=weight;group.strata.push({fixed,t,k,weight});
  }
 }
 return {groups:[...groups.values()],tr,side,totalWeight:[...groups.values()].reduce((s,g)=>s+g.totalWeight,0)};
}
function rng(seed){let s=2166136261;for(const c of String(seed))s=Math.imul(s^c.charCodeAt(0),16777619)>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/2**32;};}
function sample(a,n,random){let b=a.slice();for(let i=0;i<n;i++){let j=i+Math.floor(random()*(b.length-i));[b[i],b[j]]=[b[j],b[i]];}return b.slice(0,n);}
function weightedChoice(rows,total,random){let rem=random()*total;for(const r of rows){rem-=r.weight;if(rem<0)return r;}return rows.at(-1);}
function sampleGroup(group,table,random){let s=weightedChoice(group.strata,group.totalWeight,random);return cardHand(s.fixed.concat(sample(table.tr,s.t,random),sample(table.side,s.k,random)));}
function posterior({ownHand,trump,response,history,dealer,actor,vulnerable,minFit=8,samplesPerGroup=24,likelihood}){
 if(!Number.isInteger(samplesPerGroup)||samplesPerGroup<1||samplesPerGroup>256)throw Error('invalid sample count');
 const t=strata({ownHand,trump,response,minFit});if(!t.totalWeight)return {groups:[],mass:0,safe:0,ess:0,samples:0};
 const seed=JSON.stringify({own:handCards(ownHand).sort(),trump,response,history,dealer,actor,vulnerable});let random=rng(seed),sum=0,squares=0,used=0;
 const groups=t.groups.map(g=>{
   let w=0;
   for(let i=0;i<samplesPerGroup;i++){
    const candidate=sampleGroup(g,t,random);
    const likelihoodWeight=likelihood?Number(likelihood(candidate)):1;
    if(!Number.isFinite(likelihoodWeight)||likelihoodWeight<0||likelihoodWeight>1)throw Error('invalid likelihood');
    const each=g.totalWeight/t.totalWeight/samplesPerGroup*likelihoodWeight;w+=each;squares+=each*each;used++;
   }
   sum+=w;return {keys:g.keys,aces:g.aces,K:g.K,queen:g.queen,totalKeys:g.totalKeys,prior:g.totalWeight/t.totalWeight,mass:w};
 });
 if(!sum)return {groups:[],mass:0,safe:0,ess:0,samples:used};
 for(const g of groups)g.mass/=sum;
 return {groups,mass:sum,safe:groups.filter(g=>g.totalKeys>=4).reduce((a,g)=>a+g.mass,0),ess:sum*sum/squares,samples:used};
}
module.exports={choose,handCards,cardHand,answer,strata,rng,sampleGroup,posterior};
