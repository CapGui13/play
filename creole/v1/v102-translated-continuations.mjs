import{isCallLegal,currentTurnSeat,isAuctionOver}from './play-rules.mjs';
import{gcStrongMinorTexasV83,gcSpecificKeycardContinuation}from './sef-confirmed-v38.mjs';
const side=s=>'NS'.includes(s)?'NS':'EW';
export function resolveV102(q,out,{priorRules=[],pendingBefore=false,requiresMask=false,profileBlockedBefore=false}={}){
 if(!out||requiresMask||profileBlockedBefore||!pendingBefore||!Array.isArray(priorRules))return null;
 const a=[];for(const x of q.history||[]){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat)return null;
 const b=a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS'),c=b.map(x=>x.call).join(' '),own=x=>side(x.seat)===side(q.seat),proof=(slot,rule)=>priorRules.some(x=>x.at===b[slot]?.at&&x.rule===rule);
 // Multi-Landy 2D, partner's 2S pass/correct: with six H the only
 // natural correction is 3H. Preserve the selected 3H on the confirmed
 // strong single-major route, not a generic inference from 2D alone.
 if(c==='1NT 2D 2S'&&!own(b[0])&&own(b[1])&&own(b[2])&&q.seat===b[1].seat&&proof(1,'v101-multilandy-strong-single-major')&&out.call==='3H'&&out.base===out.call&&!out.conflict&&!out.profileBlocked&&q.hand.split('.')[1].length>=6&&isCallLegal(a,'3H',q.seat))return{...out,coverage:'explicit',semanticRule:'v102-multi-correct-to-hearts',pending:true};
 // Only the specifically translated eight-diamond case. No broad strong
 // Texas policy has been restored.
 if((/^1NT 2NT 3[CD](?: .*)?$/.test(c)&&proof(1,'v101-eight-diamond-texas')||/^1NT 2S (2NT|3C)(?: .*)?$/.test(c)&&proof(1,'v106-long-club-texas-with-shortness'))&&b.every(own)){
  const q2={...q,nativeCall:out.base,strongMinorTexasKeycards:true};
  let prop=gcSpecificKeycardContinuation(q2)||gcStrongMinorTexasV83(q2);
  if(!prop&&/^1NT 2S (2NT|3C)$/.test(c)&&q.seat===b[1].seat&&out.base==='3NT'){const h=q.hand.split('.'),short=h[0].length===0?'S':h[1].length===0?'H':null;if(short&&isCallLegal(a,'3'+short,q.seat))prop={call:'3'+short,rule:'v106-minor-texas-void-shortness',details:{continuation:'minor-transfer-shortness'}};}
  if(prop&&isCallLegal(a,prop.call,q.seat)){
   let pending=out.pending;if(prop.details?.continuation&&prop.call!=='PASS')pending=true;if(/^([34567](H|S|C|D|NT)|PASS)$/.test(prop.call)&&!prop.details?.continuation)pending=false;
   return{...out,call:prop.call,rule:prop.rule,coverage:'explicit',conflict:null,profileBlocked:false,pending};
  }
 }
 return null;
}
