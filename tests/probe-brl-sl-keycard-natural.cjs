const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const ctx=vm.createContext({URL,console});vm.runInContext(fs.readFileSync(__dirname+'/../bidding-rules.js','utf8')+'\n'+fs.readFileSync(__dirname+'/../brl/brl-engine.js','utf8')+'\nthis.x=BrlEngine._test;this.isCallLegal=isCallLegal;this.isAuctionOver=isAuctionOver;this.determineContract=determineContract;',ctx);
const x=ctx.x,weights=fs.readFileSync(process.argv[2]);if(crypto.createHash('sha256').update(weights).digest('hex')!=='96cc4c3c993d168657e216b8b3bf3ebb681493b965dd6c908ecdee14d45b375f')throw Error('wrong weights');
const model=new x.PolicyModel(weights.buffer.slice(weights.byteOffset,weights.byteOffset+weights.byteLength));
let seed=Number(process.argv[3]||181225);function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const full=[...'CDHS'].flatMap(s=>[...'23456789TJQKA'].map(r=>s+r));
function random(a,n){let b=a.slice();for(let i=0;i<n;i++){let j=i+Math.floor(rng()*(b.length-i));[b[i],b[j]]=[b[j],b[i]]}return b}
const hand=a=>Object.fromEntries([...'CDHS'].map(s=>[s,a.filter(c=>c[0]===s).map(c=>c[1]).join('')]));
function decide(h,history,actor,v,dealer){let l=x.buildLegalMask(history,actor),p=model.policy(x.encodeObservation(h,dealer,v,history,actor),l),mask=x.buildPlausibilityMask(h,history,actor,l),best=0;for(let i=1;i<38;i++)if(mask[i]&&p[i]>p[best])best=i;return x.actionToCall(best);}
const seats='NESW',n=Number(process.argv[4]||1000);let draws=0;
for(let k=0;k<n;k++){
 let hands,combined;do{const deck=random(full,52);hands=Object.fromEntries([...seats].map((s,i)=>[s,hand(deck.slice(13*i,13*(i+1)))]));combined=x.handFacts(hands.N).hcp+x.handFacts(hands.S).hcp;draws++;}while(k>=n/2&&(combined<29&&combined>11));
 const dealer=seats[k%4],v=['None','NS','EW','Both'][Math.floor(k/4)%4],history=[];
 while(!ctx.isAuctionOver(history)&&history.length<47){const actor=seats[(seats.indexOf(dealer)+history.length)%4],call=decide(hands[actor],history,actor,v,dealer);if(!ctx.isCallLegal(history,call,actor))throw Error('illegal');history.push({seat:actor,call});}
 if(history.some(e=>e.call==='4NT'))console.log(JSON.stringify({k,dealer,v,hands,history}));
 if(k%100===99)console.error('progress',k+1,'draws',draws);
}
console.error('done',n,draws);
