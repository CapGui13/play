const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
let ctx=vm.createContext({URL,console});vm.runInContext(fs.readFileSync(__dirname+'/../bidding-rules.js','utf8')+'\n'+fs.readFileSync(__dirname+'/../brl/brl-engine.js','utf8')+'\nthis.x=BrlEngine._test;this.isCallLegal=isCallLegal;',ctx);
const x=ctx.x,weights=fs.readFileSync(process.argv[2]);if(crypto.createHash('sha256').update(weights).digest('hex')!=='2c470d9332c0a3949ff3dab5f5c658abc2caf3458e8a25129a124fbabfc55451')throw Error('wrong weights');
const model=new x.PolicyModel(weights.buffer.slice(weights.byteOffset,weights.byteOffset+weights.byteLength));
let seed=Number(process.argv[3]||20261229);function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const full=[...'CDHS'].flatMap(s=>[...'23456789TJQKA'].map(r=>s+r));
function random(a,n){let b=a.slice();for(let i=0;i<n;i++){let j=i+Math.floor(rng()*(b.length-i));[b[i],b[j]]=[b[j],b[i]]}return b.slice(0,n)}
const hand=a=>Object.fromEntries([...'CDHS'].map(s=>[s,a.filter(c=>c[0]===s).map(c=>c[1]).join('')]));
function decide(h,history,actor,v){let l=x.buildLegalMask(history,actor),p=model.policy(x.encodeObservation(h,'N',v,history,actor),l),mask=x.buildPlausibilityMask(h,history,actor,l),best=0;for(let i=1;i<38;i++)if(mask[i]&&p[i]>p[best])best=i;return x.actionToCall(best);}
let stats={};function add(key,good,more){const row=stats[key]??={n:0,match:0,bad:[],details:{}};row.n++;if(good)row.match++;else if(row.bad.length<5)row.bad.push(more);if(more.reply)row.details[more.reply]=(row.details[more.reply]||0)+1;}
for(let k=0;k<Number(process.argv[4]||2000);k++){
 let a,h,f;do{a=random(full,13);h=hand(a);f=x.handFacts(h)}while(!f.balanced||f.hcp<15||f.hcp>17);
 const v=['None','NS','EW','Both'][k%4];
 if(decide(h,[],'N',v)!=='1NT')continue;
 let other=hand(random(full.filter(c=>!a.includes(c)),13)),g=x.handFacts(other);
 let hist=[{seat:'N',call:'1NT'},{seat:'E',call:'PASS'}],b=decide(other,hist,'S',v);
 if(!['2C','2D','2H','2S','2NT','3C','3D','3H','3S','4NT'].includes(b))continue;
 hist.push({seat:'S',call:b},{seat:'W',call:'PASS'});let reply=decide(h,hist,'N',v);
 let checks={'2C':g.lengths.H>=4||g.lengths.S>=4,'2D':g.lengths.H>=5,'2H':g.lengths.S>=5,'2S':Math.max(g.lengths.C,g.lengths.D)>=5,'2NT':g.lengths.D>=5};
 add(b,!!checks[b],{other,g,reply,opener:h,v});
}
console.log(JSON.stringify(stats,null,2))
