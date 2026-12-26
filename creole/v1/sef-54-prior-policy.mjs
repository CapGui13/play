// Research V50: data-driven conservative screen for the 5-4 direct response.
// No additional native query. All calculations are own hand + public shortness.
// Estimate is only an offline DD prior, not a second bridge engine.
import {gcMinor54ViewRefined,gcMinor54ProjectedRefined} from './sef-confirmed-v38.mjs';
import {estimate54} from './sef-54-prior.mjs';
export function gcMinor54PriorView(q){
 const v=gcMinor54ViewRefined(q);if(!v)return null;
 const bids=q.history.filter(x=>x.call!=='PASS');
 if(bids.length!==2||bids[0].call!=='1NT'||!/^3[HS]$/.test(bids[1].call)||bids[0].seat!==q.seat)return v;
 const short=bids[1].call.at(-1),options=['C','D'].map(m=>({m,p:estimate54(q.hand,short,m),len:q.hand.split('.')[m==='C'?3:2].length})).filter(x=>x.p&&x.len>=4);
 if(!options.length)return v;
 options.sort((a,b)=>b.p.six-a.p.six||b.p.five-a.p.five);
 const {m,p}=options[0];
 // Preregistered thresholds, never conditioned on test outcome or opponent hands.
 if(p.six>=.65&&p.five>=.85&&p.five>=p.nt-.10&&v.allowed.includes('4'+m))return {...v,kind:'gc54-dd-prior-slam',allowed:['4'+m]};
 if(p.five>=.85&&p.nt<=.45&&v.allowed.includes('5'+m)){
  const allowed=v.allowed.filter(c=>c==='5'+m||(c==='4'+m&&p.six>=.45));
  if(allowed.length)return {...v,kind:'gc54-dd-prior-game',allowed};
 }
 return v;
}
export {gcMinor54ProjectedRefined as gcMinor54PriorDecision};
