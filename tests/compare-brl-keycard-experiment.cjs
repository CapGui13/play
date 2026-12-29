const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('node:assert/strict');
const root=__dirname+'/..',ctx=vm.createContext({console,URL}); vm.runInContext(fs.readFileSync(root+'/bidding-rules.js','utf8')+'\nthis.isCallLegal=isCallLegal;this.isAuctionOver=isAuctionOver;this.determineContract=determineContract;\n'+fs.readFileSync(root+'/brl/brl-engine.js','utf8')+'\n'+fs.readFileSync(root+'/brl/brl-keycard-experiment.js','utf8'),ctx);
const e=ctx.BrlKeycardExperiment,x=ctx.BrlEngine._test,seats='NESW',weights=fs.readFileSync(process.argv[2]);assert.equal(crypto.createHash('sha256').update(weights).digest('hex'),'96cc4c3c993d168657e216b8b3bf3ebb681493b965dd6c908ecdee14d45b375f');
const model=new x.PolicyModel(weights.buffer.slice(weights.byteOffset,weights.byteOffset+weights.byteLength));
function neural(r,h,actor){let l=x.buildLegalMask(h,actor),p=model.policy(x.encodeObservation(r.hands[actor],r.dealer,r.v,h,actor),l),mask=x.buildPlausibilityMask(r.hands[actor],h,actor,l),best=0;for(let i=1;i<38;i++)if(mask[i]&&p[i]>p[best])best=i;return x.actionToCall(best);}
const camp=s=>'NS'.includes(s)?'NS':'EW';
function score(c,tricks,vul){if(!c)return 0;let v=['Both',camp(c.declarer)].includes(vul),x=c.doubled==='XX'?2:c.doubled==='X'?1:0,m=2**x,n=tricks-c.level-6;if(n<0){const u=-n;return -(x?(v?200+300*(u-1):100+200*Math.min(u-1,2)+300*Math.max(u-3,0))*(m/2):u*(v?100:50));}const base=(c.level*('CD'.includes(c.strain)?20:30)+(c.strain==='NT'?10:0))*m,over=n*(x?(v?200:100)*(m/2):'CD'.includes(c.strain)?20:30),slam=c.level===6?(v?750:500):c.level===7?(v?1500:1000):0;return base+over+(base>=100?(v?500:300):50)+slam+50*x;}
const impThresholds=[20,50,90,130,170,220,270,320,370,430,500,600,750,900,1100,1300,1500,1750,2000,2250,2500,3000,3500,4000];
function imp(d){return Math.sign(d)*impThresholds.filter(x=>Math.abs(d)>=x).length;}
function pbn(r){return 'N:'+ [...seats].map(s=>[...'SHDC'].map(t=>[...r.hands[s][t]].sort((a,b)=>'AKQJT98765432'.indexOf(a)-'AKQJT98765432'.indexOf(b)).join('')).join('.')).join(' ');}
function shadowBids(r,h,a,c,f){
 const possible=e.decode(c.response,f),king=r.hands[a][c.trump].includes('K'),acs=new Set();
 for(const k of possible){if(k<=4)acs.add(k);if(!king&&k>=1)acs.add(k-1);}
 const aceAnswers=[...acs].filter(k=>k>=0&&k<=4).map(n=>n%3===0?'5C':n%3===1?'5D':'5H');
 return [...new Set(aceAnswers)].map(call=>{const alt=h.map((x,i)=>i===h.length-2?{...x,call}:x);return neural(r,alt,a)});
}
const posteriorTools=require('./keycard-public-posterior.cjs'),posteriorCache=new Map();
function posteriorInterpretation(r,h,actor,c,f,variant){
 const poss=e.decode(c.response,f),signoff=c.response==='5'+c.trump?'PASS':'5'+c.trump;
 if(poss.length!==2||!ctx.isCallLegal(h,signoff,actor))return null;
 const ownHand=r.hands[actor],partner=seats[(seats.indexOf(actor)+2)%4],ask=h.findIndex(b=>b.call==='4NT');
 // Never pass the actual partner hand or the record into the likelihood callback.
 const priorCalls=h.slice(0,ask).map((b,j)=>({b,prefix:h.slice(0,j)})).filter(({b})=>b.seat===partner);
 const key=JSON.stringify([r.dealer,r.v,actor,ownHand,h]);
 const priorOnly=variant==='posterior-prior',adaptive=variant==='posterior-adaptive-final',veto=variant==='posterior-veto-final'||adaptive,cacheKey=key+(priorOnly?'|prior':adaptive?'|model192':veto?'|model64':'|model');
 let p=posteriorCache.get(cacheKey);
 if(!p){
   const likelihood=candidate=>{
      let weight=1;
      for(const {b,prefix} of priorCalls){
        const legal=x.buildLegalMask(prefix,partner),prob=model.policy(x.encodeObservation(candidate,r.dealer,r.v,prefix,partner),legal),mask=x.buildPlausibilityMask(candidate,prefix,partner,legal);
        const idx=x.callToAction(b.call);
        if(idx<0||!legal[idx])return 0;
        // A deterministic bidding neural policy is not a calibrated posterior.
        // Temper the scored public calls, never claim a logical guarantee.
        weight*=Math.pow(Math.max(0.005,prob[idx]),0.65)*(mask[idx]?1:0.1);
      }
      return weight;
   };
   p=posteriorTools.posterior({ownHand,trump:c.trump,response:c.response,history:h,dealer:r.dealer,actor,vulnerable:r.v,samplesPerGroup:adaptive?192:veto?64:24,likelihood:priorOnly?undefined:likelihood});
   posteriorCache.set(cacheKey,p);
 }
 const votes={};
 for(const g of p.groups){
   const classic=['5C','5D','5H'][g.aces%3];
   if(votes[classic]===undefined){
     const projected=h.map((z,j)=>j===h.length-2?{...z,call:classic}:z);
     votes[classic]=neural(r,projected,actor);
   }
 }
 const support=p.groups.reduce((sum,g)=>sum+(g.totalKeys>=4&&(/^[67]/.test(votes[['5C','5D','5H'][g.aces%3]])||votes[['5C','5D','5H'][g.aces%3]]==='5NT')?g.mass:0),0);
 const threshold=adaptive?0.90:veto?0.98:variant==='posterior-balanced'?0.85:0.95, enough=p.safe>=threshold&&support>=(adaptive?0.75:veto?0.80:0.65)&&p.ess>=12;
 if(veto&&!enough&&!(p.safe<=0.10&&p.ess>=12))return null;
 const call=enough?'6'+c.trump:signoff;
 return {call,reason:enough?'posterior-ambiguous-slam':'posterior-ambiguous-signoff',belief:{safe:p.safe,support,ess:p.ess,samples:p.samples}};
}
function adapter(r,h,actor,network,variant){
 if(variant.endsWith('-final')){const end=e.finalSignoff(r.dealer,h,actor);if(end)return end;if(variant==='extended-plus-final')variant='extended-plus';}
 if(variant==='extended-strict'||variant==='extended-plus'||variant.startsWith('posterior-')){
   const ext=e.extended({dealer:r.dealer,history:h,actor,hand:r.hands[actor],networkCall:network,shadowNetwork:projected=>neural(r,projected,actor)});
   if(ext)return ext;
   if(variant.startsWith('posterior-')){const c=e.context(r.dealer,h,actor);if(c?.stage==='continue'){const z=posteriorInterpretation(r,h,actor,c,e.facts(r.hands[actor],c.trump),variant);if(z)return z;}}
   variant=variant==='extended-strict'?'strict':'public-neural-plus';
 }
 let out=e.decide({dealer:r.dealer,history:h,actor,hand:r.hands[actor],networkCall:network});
 if(variant==='strict'||!out||out.blocked)return out;
 const c=e.context(r.dealer,h,actor);if(c.stage!=='continue')return out;
 const f=e.facts(r.hands[actor],c.trump),poss=e.decode(c.response,f),min=Math.min(...poss)+f.keys,queen=f.queen||c.response==='5S';
 const signoff=c.response==='5'+c.trump?'PASS':'5'+c.trump,signoffLegal=ctx.isCallLegal(h,signoff,actor),choices=shadowBids(r,h,actor,c,f);
 if(!signoffLegal)return out;
 if(variant==='public-neural'||variant==='public-neural-plus'){
   const max=Math.max(...poss)+f.keys;
   const projected=c.response==='5S'?'5H':c.response;
   const shadow=h.map((x,i)=>i===h.length-2?{...x,call:projected}:x);
   const p=neural(r,shadow,actor),slam=/^[67]/.test(p)||p==='5NT';
   if(max<4)return {call:signoff,reason:'keys-proven-missing'};
   if(min===5&&queen&&/^7/.test(p))return {call:'7'+c.trump,reason:'all-five-queen-network-grand'};
   if(min>=4&&(queen||min===5||slam))return {call:'6'+c.trump,reason:'keys-proven-network'};
   if(variant==='public-neural-plus'&&max>=4&&slam&&poss.length>1)return {call:'6'+c.trump,reason:'ambiguous-key-network-judgment'};
   return {call:signoff,reason:'no-slam'};
 }
 if(min<4)return {call:signoff,reason:'missing-keys'};
 if(variant==='shadow'){
   const allSlam=choices.every(z=>/^[67](?:NT|[CDHS])$/.test(z));
   if(allSlam)return {call:'6'+c.trump,reason:'shadow-network-slam'};
   return {call:signoff,reason:'shadow-network-signoff'};
 }
 if(variant==='all4')return {call:'6'+c.trump,reason:'four-or-five-known-keys'};
 if(variant==='hybrid'){
   if(queen||choices.every(z=>/^[67](?:NT|[CDHS])$/.test(z)))return {call:'6'+c.trump,reason:'queen-or-shadow'};
   return {call:signoff,reason:'shadow-signoff'};
 }
 throw Error(variant);
}
(async()=>{
 const mod=await require(root+'/dds/dds_web_wasm.js')({wasmBinary:fs.readFileSync(root+'/dds/dds_web_wasm.wasm')});const ptr=mod._malloc(20*4);
 function table(r){const rc=mod.ccall('dds_web_calc_table','number',['string','number'],[pbn(r),ptr]);assert.equal(rc,1);const t={};let k=0;for(const suit of 'SHDCN'){t[suit]={};for(const seat of seats)t[suit][seat]=mod.getValue(ptr+4*k++,'i32');}return t;}
 function outcome(h,t,v,side){const c=ctx.determineContract(h);if(!c)return{call:'PASS',score:0};let tricks=t[c.strain==='NT'?'N':c.strain][c.declarer];return{call:c.level+c.strain,declarer:c.declarer,tricks,score:score(c,tricks,v)*(camp(c.declarer)===side?1:-1)};}
 const lines=fs.readFileSync(process.argv[3],'utf8').trim().split('\n').map(JSON.parse),variants=process.argv[4]?process.argv[4].split(','):['strict','shadow','hybrid','all4'];let totals=Object.fromEntries(variants.map(v=>[v,{imp:0,win:0,draw:0,loss:0,slams:0,make:0,failed:0,blocked:0,missing2:0}]));
 let covered=0,underfit=0,oldSlams=0,oldMake=0;
 for(const r of lines){const i=r.history.findIndex(z=>z.call==='4NT'),asker=r.history[i]?.seat,c=e.context(r.dealer,r.history.slice(0,i),asker);if(!c)continue;const partner=seats[(seats.indexOf(asker)+2)%4],fit=r.hands[asker][c.trump].length+r.hands[partner][c.trump].length;covered++;if(fit<8)underfit++;let t=table(r),orig=outcome(r.history,t,r.v,camp(asker));if(/^[67]/.test(orig.call)){oldSlams++;if(orig.tricks>=Number(orig.call[0])+6)oldMake++;}
  const rec={id:r.k,fit,trump:c.trump,orig,history:r.history.map(x=>x.call),variants:{}};
  for(const variant of variants){let h=r.history.slice(0,i),changes=[],stopped=false;
    while(!ctx.isAuctionOver(h)&&h.length<47){const a=seats[(seats.indexOf(r.dealer)+h.length)%4],network=r.challenge&&h.length===i?'4NT':neural(r,h,a),can=camp(a)===camp(asker)?adapter(r,h,a,network,variant):null;
      if(can?.blocked){totals[variant].blocked++;stopped=true;break;}
      const call=can?.call||network;assert(ctx.isCallLegal(h,call,a));if(can&&(call!==network||can.belief))changes.push({a,network,call,reason:can.reason,...(can.belief?{belief:can.belief}:{})});h.push({seat:a,call});
    }
    if(stopped){rec.variants[variant]={stopped,changes};continue;}const o=outcome(h,t,r.v,camp(asker)),delta=imp(o.score-orig.score),z=totals[variant];z.imp+=delta;z[delta>0?'win':delta<0?'loss':'draw']++;if(/^[67]/.test(o.call)){z.slams++;if(o.tricks>=Number(o.call[0])+6)z.make++;else z.failed++;if(e.facts(r.hands[asker],c.trump).keys+e.facts(r.hands[partner],c.trump).keys<4)z.missing2++;}rec.variants[variant]={...o,delta,changes};
  }
  console.log(JSON.stringify(rec));
 }
 console.error(JSON.stringify({total:lines.length,covered,underfit,oldSlams,oldMake,totals}));
})().catch(e=>{console.error(e);process.exit(1)});
