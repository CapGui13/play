import{isCallLegal,currentTurnSeat,isAuctionOver}from './play-rules.mjs';
import{fitEvaluation}from './sef-conventions.mjs';
const side=s=>'NS'.includes(s)?'NS':'EW',H={A:4,K:3,Q:2,J:1};
function inspect(q){if(!q||typeof q.hand!=='string'||!Array.isArray(q.history))return null;const hh=q.hand.split('.');if(hh.length!==4||hh.join('').length!==13||hh.some(x=>!/^[AKQJT98765432]*$/.test(x)||new Set(x).size!==x.length))return null;const a=[];for(const x of q.history){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat)return null;const cards=Object.fromEntries([...'SHDC'].map((s,i)=>[s,hh[i]])),L=s=>cards[s].length,pts=s=>[...cards[s]].reduce((n,c)=>n+(H[c]||0),0),p=[...'SHDC'].reduce((n,s)=>n+pts(s),0),shape=hh.map(x=>x.length).sort((a,b)=>b-a).join('');return{hh,a,b:a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS'),L,pts,p,shape};}
export function translateV101Reserved(q,out,{requiresMask=false,profileBlockedBefore=false}={}){
 if(!out||requiresMask||profileBlockedBefore||out.coverage!=='reserved-conflict'||!out.conflict||out.base!==out.call)return null;const h=inspect(q);if(!h)return null;const{a,b,L,pts,p,shape}=h,c=b.map(x=>x.call).join(' '),own=x=>side(x.seat)===side(q.seat),ownV=q.vul==='Both'||q.vul==='All'||q.vul===side(q.seat),oppV=q.vul==='Both'||q.vul==='All'||q.vul===(side(q.seat)==='NS'?'EW':'NS');
 const r=(call,rule,pending)=>isCallLegal(a,call,q.seat)?{...out,call,rule,coverage:'explicit',conflict:null,profileBlocked:false,pending}:null;
 // On an opposing 1NT, keep the already calibrated vulnerability threshold.
 // GIB's 2M does not describe 4M+6m in target Multi-Landy. At unfavorable
 // vulnerability and <=11H the qualified X is unavailable: pass conservatively.
 if(c==='1NT'&&!own(b[0])&&out.conflict==='multi-landy-reserved'){
  const m=out.base.match(/^2([HS])$/)?.[1];
  if(m&&L(m)===4&&L(m==='H'?'S':'H')<=1&&Math.max(L('C'),L('D'))>=6&&ownV&&!oppV&&p<=11)return r('PASS','v101-multilandy-unfavorable-decline',false);
  // Strong true single major, incompatible penalty X: use agreed one-major Multi.
  if(out.base==='X'&&p>=16&&['H','S'].some(m=>L(m)>=6&&pts(m)>=6&&[...'SHDC'].every(s=>s===m||L(s)<=3)))return r('2D','v101-multilandy-strong-single-major',true);
  // GIB single suit on 2C but target 2C means both majors. At unfavorable
  // vulnerability, a weak two-minor hand is not licensed to jump blindly.
  if(out.base==='2C'&&ownV&&!oppV&&p<=10&&Math.max(L('C'),L('D'))>=6&&Math.min(L('C'),L('D'))>=4&&L('S')<=2&&L('H')<=2)return r('PASS','v101-multilandy-unfavorable-minor-decline',false);
 }
 // Passed responder, no fit; 2NT cannot be a three-trump fit or Drury.
 if(/^1[HS]$/.test(c)&&own(b[0])&&out.conflict==='major-support-reserved'&&out.base==='2NT'&&a.some(x=>x.seat===q.seat&&x.call==='PASS')&&L(c[1])===2&&p>=10&&p<=11&&['4333','4432'].includes(shape))return r('1NT','v101-passed-hand-natural-nt',false);
 // GC: natural 2D preference with four diamonds allowed at judgment.
 // Preserve the model's actual preference, do not force a Pass.
 if(c==='1D 1S 1NT'&&b.every(own)&&q.seat===b[1].seat&&out.conflict==='roudi-ambiguous-native-relay'&&out.base==='2D'&&L('S')===4&&L('D')===4&&p<=9&&['4432','4333'].includes(shape))return r('2D','v106-roudi-natural-diamond-preference-four',true);
 // Exact extreme long-diamond native transfer, not broad strong Texas.
 if(c==='1NT'&&own(b[0])&&out.conflict==='nt-response-reserved'&&out.base==='3C'&&L('D')>=8&&L('C')<=1&&p>=10&&L('H')<=3&&L('S')<=3)return r('2NT','v101-eight-diamond-texas',true);
 // Passed-hand invitation with four trumps: route through agreed Drury.
 if(c==='1S'&&own(b[0])&&out.conflict==='major-support-reserved'&&out.base==='3S'&&a.some(x=>x.seat===q.seat&&x.call==='PASS')&&L('S')===4&&p>=8&&p<=10&&fitEvaluation(q.hand,'S',5)?.hld>=11&&fitEvaluation(q.hand,'S',5)?.hld<=14)return r('2C','v106-passed-hand-drury-four',true);
 // Both minors 5-4, no four-card major or six-card suit: the target X is
 // not a penalty double, and no 5-5 minor intervention is promised.
 if(c==='1NT'&&!own(b[0])&&out.conflict==='multi-landy-reserved'&&out.base==='X'&&p>=15&&shape==='5422'&&L('S')===2&&L('H')===2&&Math.max(L('C'),L('D'))===5&&Math.min(L('C'),L('D'))===4)return r('PASS','v106-multilandy-no-compatible-action',false);
 // Known strong 6-4 minors and a void major: target 2S is genuine long
 // club Texas. Keep native decision, but attach the correct semantics.
 if(c==='1NT'&&own(b[0])&&out.conflict==='nt-response-reserved'&&out.base==='2S'&&p>=10&&L('C')>=6&&L('D')===4&&Math.min(L('S'),L('H'))===0)return r('2S','v106-long-club-texas-with-shortness',true);
 return null;
}
