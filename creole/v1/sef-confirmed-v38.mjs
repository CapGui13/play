// Research only. GC agreements 2026-12-26 11:02-11:06.
// Keep a single native query; these opt-in decisions are tested separately.
import {isAuctionOver,isCallLegal,currentTurnSeat} from './play-rules.mjs';
import {fitEvaluation} from './sef-conventions.mjs';
import {doubleShape,doubleIntervene} from './sef-multilandy-double.mjs';
const S='SHDC',SEATS='NESW',H={A:4,K:3,Q:2,J:1};
const same=(a,b)=>SEATS.indexOf(a)%2===SEATS.indexOf(b)%2;
function inspect({dealer,seat,history,hand}){
 if(!SEATS.includes(dealer)||dealer.length!==1||!SEATS.includes(seat)||seat.length!==1||!Array.isArray(history)||typeof hand!=='string')return null;
 const hh=hand.split('.');if(hh.length!==4||hh.join('').length!==13||hh.some(x=>!/^[AKQJT98765432]*$/.test(x)||new Set(x).size!==x.length))return null;
 const a=[];for(const x of history){if(!x||currentTurnSeat(dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(dealer,a)!==seat)return null;
 const cards=Object.fromEntries([...S].map((s,i)=>[s,hh[i]])),L=s=>cards[s].length,pts=s=>[...cards[s]].reduce((n,r)=>n+(H[r]||0),0),p=[...S].reduce((n,s)=>n+pts(s),0);
 const b=a.filter(x=>x.call!=='PASS'),c=b.map(x=>x.call).join(' '),own=b.every(x=>same(x.seat,seat)),stop=s=>cards[s].includes('A')||(L(s)>=2&&cards[s].includes('K'))||(L(s)>=3&&cards[s].includes('Q'));
 const choose=(suits)=>suits.sort((a,b)=>L(b)-L(a)||pts(b)-pts(a))[0];
 const r=(call,rule,done=false)=>isCallLegal(a,call,seat)?{call,rule,details:done?{terminal:true}:{continuation:rule.split('-').slice(0,2).join('-')}}:null;
 return {a,b,c,own,L,p,pts,stop,choose,r,reg:['4333','4432','5332'].includes(hh.map(s=>s.length).sort((a,b)=>b-a).join(''))};
}
export function gcMinor54(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,p,stop,choose,r,reg}=h;const responder=p>=10&&Math.min(L('C'),L('D'))===4&&Math.max(L('C'),L('D'))===5&&Math.min(L('H'),L('S'))===1&&Math.max(L('H'),L('S'))===3;
 if(c==='1NT'&&responder)return r(L('H')===1?'3H':'3S','gc54-shortness');
 const direct=/^1NT 3([HS])$/.exec(c);
 if(direct&&b[0].seat===q.seat&&p>=15&&p<=17&&reg){
  const short=direct[1],other=short==='H'?'S':'H';
  // 3NT is appropriate only with an actual stopper opposite the known singleton.
  if(stop(short)&&(stop(other)||q.nativeCall==='3NT'))return r('3NT','gc54-nt');
  // Natural 5-card major opposite the announced tripleton is a genuine fit;
  // no forcing preference invented, only preserve the native choice.
  if(L(other)===5&&q.nativeCall==='4'+other)return r(q.nativeCall,'gc54-major-game');
  const minor=choose(['C','D']);if(L(minor)>=4)return r('5'+minor,'gc54-minor-game');
 }
 const final=/^1NT 3[HS] (3NT|[45][CDHS])$/.exec(c);
 if(final&&b[1].seat===q.seat&&responder&&p<=12)return (/^(3NT|4[HS]|5[CD])$/.test(final[1]))?r('PASS','gc54-stop',true):null;
 return null;
}
export function gcMinor55(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,p,stop,choose,r,reg}=h;
 if(c==='1NT 3D'&&b[0].seat===q.seat&&p>=15&&p<=17&&reg){
  if(stop('H')!==stop('S'))return r(stop('H')?'3H':'3S','gc55-show-stopper');
  // A direct four-minor bid shows slam interest. Restrict to native choice
  // with a real fit, maximum opener and concentrated useful values.
  if(p===17&&/^4[CD]$/.test(q.nativeCall||'')&&L(q.nativeCall.at(-1))>=4&&h.pts(q.nativeCall.at(-1))>=5)
    return r(q.nativeCall,'gc55-slam-fit');
 }
 const shown=/^1NT 3D 3([HS])$/.exec(c);
 if(shown&&b[1].seat===q.seat&&L('C')===5&&L('D')===5&&p>=10){
  const other=shown[1]==='H'?'S':'H';
  if(stop(other))return r('3NT','gc55-complete-stoppers');
  // No premature 4m control invented; natural 5m with the native
  // preference if available, else strongest five-card minor.
  const minor=/^5[CD]$/.test(q.nativeCall||'')?q.nativeCall.at(-1):choose(['C','D']);
  if(p<=12)return r('5'+minor,'gc55-no-second-stopper');
 }
 if(/^1NT 3D 3[HS] (3NT|5[CD])$/.test(c)&&b[0].seat===q.seat&&p>=15&&p<=17&&reg)return r('PASS','gc55-opener-stop',true);
 return null;
}
export function gcDelayedHeartFit(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,p,choose,r}=h;const f=fitEvaluation(q.hand,'H',6);
 if(!f||f.trumps<3||f.hld<16||L('S')<4||b[1]?.seat!==q.seat)return null;
 if(c==='1H 1S 2H'){
  const minor=choose(['C','D']);if(L(minor)>=4)return r('3'+minor,'gcfit-heart-third-suit');
  // If the model already selects a forcing minor on a plausible 3-card suit,
  // keep it. No forced artificial 3C on a doubleton without a further agreement.
  if(/^3[CD]$/.test(q.nativeCall||'')&&L(q.nativeCall.at(-1))>=3)return r(q.nativeCall,'gcfit-heart-third-suit');
 }
 if(/^1H 1S 2H 3[CD] 3[CDS]$/.test(c)||/^1H 1S 2H 3[CD] 3NT$/.test(c)){
  if(isCallLegal(h.a,'3H',q.seat))return r('3H','gcfit-heart-delayed');
  if(isCallLegal(h.a,'4H',q.seat))return r('4H','gcfit-heart-delayed');
 }
 return null;
}
export function gcMultiLandyDouble(q){
 const h=inspect(q);if(!h)return null;
 const {b,c,L,p,r}=h;if(b[0]?.call!=='1NT'||same(b[0].seat,q.seat))return null;
 if(c==='1NT'){
  // Trial judgment, not a new agreement: preserve native pass and force
  // only shape-qualified active interventions.
  return doubleIntervene(q.hand,q.seat,q.vul)&&/^(X|2[CDHS])$/.test(q.nativeCall||'')?r('X','gcx-open'):null;
 }
 if(b[1]?.call!=='X'||!same(b[1].seat,q.seat))return null;
 const counter=b[1].seat===q.seat,f=doubleShape(q.hand),redoubled=b[2]?.call==='XX'&&!same(b[2].seat,q.seat);
 const rest=b.slice(redoubled?3:2);if(rest.some(x=>!same(x.seat,q.seat)))return null;
 const continuation=rest.map(x=>x.call).join(' ');
 if(!counter&&!rest.length){
  if(!redoubled&&p>=12&&Math.min(...[...S].map(L))>=2&&[...S].filter(s=>h.pts(s)>=3).length>=2&&q.nativeCall==='PASS')return r('PASS','gcx-penalty',true);
  if(p<=10||redoubled){
   if(Math.max(L('H'),L('S'))>=6)return r(L('H')>=6?'2H':'2S','gcx-natural-six');
   if(Math.max(L('H'),L('S'))>=4&&(Math.min(L('H'),L('S'))>=3||Math.min(L('C'),L('D'))<=1))return r('2D','gcx-major-preference');
   return r('2C','gcx-minor-preference');
  }
  return null;
 }
 if(counter&&f){
  if(continuation==='2C')return r(f.minor==='C'?'PASS':'2D','gcx-name-minor',f.minor==='C');
  if(continuation==='2D')return r('2'+f.major,'gcx-name-major');
  if(/^2[HS]$/.test(continuation))return r('PASS','gcx-natural-stop',true);
 }
 if(!counter&&p<=10){
  if(continuation==='2C 2D')return r('PASS','gcx-minor-stop',true);
  if(/^2D 2[HS]$/.test(continuation)&&(L(continuation.at(-1))>=3||q.nativeCall==='PASS'))return r('PASS','gcx-major-stop',true);
 }
 return null;
}

// V42/43 research judgment: retain the confirmed language, but do not
// automatically prefer NT over a robust minor fit. No new convention is
// assumed, and these versions are isolated from the earlier experiment.
export function gcMinor54Refined(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,p,stop,choose,r,reg}=h;
 const direct=/^1NT 3([HS])$/.exec(c);
 if(direct&&b[0].seat===q.seat&&p>=15&&p<=17&&reg){
  const short=direct[1],other=short==='H'?'S':'H',minor=choose(['C','D']);
  if(L(other)===5&&q.nativeCall==='4'+other)return r(q.nativeCall,'gc54-major-game');
  if(L(minor)>=4&&(!stop(short)||(p>=16&&h.pts(minor)>=4))){
   return r('5'+minor,'gc54-minor-game-refined');
  }
  if(stop(short)&&(stop(other)||q.nativeCall==='3NT'))return r('3NT','gc54-nt-refined');
 }
 // Native model misinterprets 3M, then 3NT (often overbids). Sign off
 // minimum / middling responder hands; keep native quantitative invitation
 // only with 15+ H and with credible major holdings.
 if(/^1NT 3[HS] 3NT$/.test(c)&&b[1].seat===q.seat&&p>=10&&p<=14&&Math.min(L('C'),L('D'))===4&&Math.max(L('C'),L('D'))===5&&Math.min(L('H'),L('S'))===1&&Math.max(L('H'),L('S'))===3)return r('PASS','gc54-nt-stop-refined',true);
 // Natural direct minor signoff. A strong responder may raise to 6m if
 // the native choice identifies that precise strain; never raise another suit.
 const game=/^1NT 3[HS] 5([CD])$/.exec(c);
 if(game&&b[1].seat===q.seat&&p>=10&&Math.min(L('C'),L('D'))===4&&Math.max(L('C'),L('D'))===5){
  if(p>=13&&q.nativeCall==='6'+game[1])return r(q.nativeCall,'gc54-native-slam',true);
  return r('PASS','gc54-minor-stop-refined',true);
 }
 return gcMinor54(q);
}
export function gcMinor55Refined(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,p,stop,choose,r,reg}=h;
 if(c==='1NT 3D'&&b[0].seat===q.seat&&p>=15&&p<=17&&reg){
  if(stop('H')!==stop('S')&&L('C')===3&&L('D')===3)return r(stop('H')?'3H':'3S','gc55-show-stopper-refined');
  // Return null to previous proven natural game policy when the opener
  // has an identifiable long/strong minor or the minor fit is uncertain.
  return null;
 }
 const shown=/^1NT 3D 3([HS])$/.exec(c);
 if(shown&&b[1].seat===q.seat&&L('C')===5&&L('D')===5&&p>=10){
  const other=shown[1]==='H'?'S':'H';
  // With only three cards total in the majors, Kx can be a fragile stopper.
  // Trial favor secure Ace/KQ and a native preference for NT on minimum.
  const cOther=q.hand.split('.')[S.indexOf(other)];
  if(p<=12&&(cOther.includes('A')||(/K/.test(cOther)&&/Q/.test(cOther))))return r('3NT','gc55-complete-secure-stoppers');
  return r('5'+choose(['C','D']),'gc55-choose-minor-refined');
 }
 return gcMinor55(q);
}
