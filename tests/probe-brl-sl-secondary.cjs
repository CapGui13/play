const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
let ctx=vm.createContext({URL,console});vm.runInContext(fs.readFileSync(__dirname+'/../bidding-rules.js','utf8')+'\n'+fs.readFileSync(__dirname+'/../brl/brl-engine.js','utf8')+'\nthis.x=BrlEngine._test;this.isCallLegal=isCallLegal;',ctx);
const x=ctx.x,weights=fs.readFileSync(process.argv[2]);if(crypto.createHash('sha256').update(weights).digest('hex')!=='96cc4c3c993d168657e216b8b3bf3ebb681493b965dd6c908ecdee14d45b375f')throw Error('wrong weights');
const model=new x.PolicyModel(weights.buffer.slice(weights.byteOffset,weights.byteOffset+weights.byteLength));
let seed=Number(process.argv[3]||20261229);function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const full=[...'CDHS'].flatMap(s=>[...'23456789TJQKA'].map(r=>s+r));
function random(a,n){let b=a.slice();for(let i=0;i<n;i++){let j=i+Math.floor(rng()*(b.length-i));[b[i],b[j]]=[b[j],b[i]]}return b.slice(0,n)}
const hand=a=>Object.fromEntries([...'CDHS'].map(s=>[s,a.filter(c=>c[0]===s).map(c=>c[1]).join('')]));
function decide(h,history,actor,v){let l=x.buildLegalMask(history,actor),p=model.policy(x.encodeObservation(h,'N',v,history,actor),l),mask=x.buildPlausibilityMask(h,history,actor,l),best=0;for(let i=1;i<38;i++)if(mask[i]&&p[i]>p[best])best=i;return x.actionToCall(best);}

const aSeats=['N','E','S','W'],count=(h,rank)=>Object.values(h).filter(v=>v.includes(rank)).length;
const records={stayOpen:{},bw:{},weakTwo:{},strongTwo:{}};
function add(bucket,key,call){const a=records[bucket][key]??={};a[call]=(a[call]||0)+1;}
function H(h,c){return c?(h[c]||'').length:0;}
for(let k=0;k<600;k++){
 const v=['None','NS','EW','Both'][k%4],h=hand(random(full,13)),f=x.handFacts(h),op=decide(h,[],'N',v);
 if(op==='2C')add('strongTwo',f.hcp,([0,1,2,3,4].find(n=>count(h,'A')===n)||0)+'A');
 if(op==='2D')add('weakTwo',f.lengths.D,op);
}
for(const calls of [['1S','PASS','3S','PASS','4NT','PASS'],['1H','PASS','3H','PASS','4NT','PASS']]){
 const strain=calls[0][1],hist=calls.map((call,i)=>({seat:aSeats[i%4],call}));
 for(let ac=0;ac<=4;ac++)for(let k=0;k<45;k++){
  let h,f;do{h=hand(random(full,13));f=x.handFacts(h);}while(count(h,'A')!==ac||f.lengths[strain]<3||f.hcp<8||f.hcp>18);
  const c=decide(h,hist,'S',['None','NS','EW','Both'][k%4]);
  add('bw',strain+':'+ac,c);
 }
}
// 2C opening forced uncontested, randomized response: identify whether 2D functions as waiting.
// Forced positions measure a conditional response, not an actual learned opening frequency.
for(let k=0;k<300;k++){
 const h=hand(random(full,13)),f=x.handFacts(h),hist=[{seat:'N',call:'2C'},{seat:'E',call:'PASS'}];
 let b=decide(h,hist,'S',['None','NS','EW','Both'][k%4]);if(b==='2D')add('stayOpen','2D length '+f.lengths.D,b);else add('stayOpen','other',b);
}
console.log(JSON.stringify(records,null,2))
