const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
let ctx=vm.createContext({URL,console});vm.runInContext(fs.readFileSync(__dirname+'/../bidding-rules.js','utf8')+'\n'+fs.readFileSync(__dirname+'/../brl/brl-engine.js','utf8')+'\nthis.x=BrlEngine._test;this.isCallLegal=isCallLegal;',ctx);
const x=ctx.x,weights=fs.readFileSync(process.argv[2]);if(crypto.createHash('sha256').update(weights).digest('hex')!=='96cc4c3c993d168657e216b8b3bf3ebb681493b965dd6c908ecdee14d45b375f')throw Error('wrong weights');
const model=new x.PolicyModel(weights.buffer.slice(weights.byteOffset,weights.byteOffset+weights.byteLength));
let seed=Number(process.argv[3]||20261229);function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const full=[...'CDHS'].flatMap(s=>[...'23456789TJQKA'].map(r=>s+r));
function random(a,n){let b=a.slice();for(let i=0;i<n;i++){let j=i+Math.floor(rng()*(b.length-i));[b[i],b[j]]=[b[j],b[i]]}return b.slice(0,n)}
const hand=a=>Object.fromEntries([...'CDHS'].map(s=>[s,a.filter(c=>c[0]===s).map(c=>c[1]).join('')]));
function decide(h,history,actor,v){let l=x.buildLegalMask(history,actor),p=model.policy(x.encodeObservation(h,'N',v,history,actor),l),mask=x.buildPlausibilityMask(h,history,actor,l),best=0;for(let i=1;i<38;i++)if(mask[i]&&p[i]>p[best])best=i;return x.actionToCall(best);}

const seats=['N','E','S','W'],opp=(a,n)=>seats[(seats.indexOf(a)+n)%4];
let stats={},fixtures={};
function add(bucket,ok,note){const r=stats[bucket]??={n:0,ok:0,details:{}};r.n++;r.ok+=!!ok;if(note)r.details[note]=(r.details[note]||0)+1;}
function decide2(h,history,actor,v){let l=x.buildLegalMask(history,actor),p=model.policy(x.encodeObservation(h,'N',v,history,actor),l),mask=x.buildPlausibilityMask(h,history,actor,l),best=0;for(let i=1;i<38;i++)if(mask[i]&&p[i]>p[best])best=i;return x.actionToCall(best);}
for(let k=0;k<2000;k++){
 const opens=k%4,opener=seats[opens],partner=opp(opener,2),v=['None','EW','NS','Both'][Math.floor(k/4)%4];
 let a,h,f;do{a=random(full,13);h=hand(a);f=x.handFacts(h)}while(!f.balanced||f.hcp<15||f.hcp>17);
 let c=hand(random(full.filter(q=>!a.includes(q)),13)),g=x.handFacts(c);
 let pre=seats.slice(0,opens).map(seat=>({seat,call:'PASS'}));
 if(decide2(h,pre,opener,v)!=='1NT')continue;
 let hist=[...pre,{seat:opener,call:'1NT'},{seat:opp(opener,1),call:'PASS'}],b=decide2(c,hist,partner,v);
 if(!['2C','2D','2H','2S'].includes(b))continue;
 hist.push({seat:partner,call:b},{seat:opp(opener,3),call:'PASS'});
 let reply=decide2(h,hist,opener,v),checks={'2C':g.lengths.H>=4||g.lengths.S>=4,'2D':g.lengths.H>=5,'2H':g.lengths.S>=5,'2S':Math.max(g.lengths.C,g.lengths.D)>=5};
 const ok=checks[b];add(opens+':'+b,ok,reply);
 if(b==='2C'){
  const r={'2D':f.lengths.H<4&&f.lengths.S<4,'2H':f.lengths.H>=4,'2S':f.lengths.S>=4,'2NT':f.lengths.H>=4&&f.lengths.S>=4};add('Stayman reply '+reply,r[reply],f.lengths.H+'H/'+f.lengths.S+'S');
 }
 if(opens===0&&!fixtures[b])fixtures[b]={opener:h,responder:c,v,expected:b,reply};
}
console.log(JSON.stringify({stats,fixtures},null,2))
