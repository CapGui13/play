// Research only. GC agreements 2026-12-26 11:02-11:06.
// Keep a single native query; these opt-in decisions are tested separately.
import {isAuctionOver,isCallLegal,currentTurnSeat} from './play-rules.mjs';
import {fitEvaluation,countKeycards,encodeRKCB3041,interpretRKCB3041,agreedTrumpRKCB} from './sef-conventions.mjs';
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

// GC: direct 4NT over 1H is Blackwood; after 1H–1S–2H fit is not agreed.
// Experimental restricted direct route: clear fit, secure trump queen/10 cards,
// strong hand and all side controls. No hidden hand or second model call.
export function gcDirectHeartBlackwood(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,p,r}=h;
 const own=countKeycards(q.hand,'H');
 if(c==='1H'){
  const f=fitEvaluation(q.hand,'H',5),card=s=>q.hand.split('.')[S.indexOf(s)];
  const allControls=['S','D','C'].every(s=>L(s)>0&&(L(s)===1||/[AK]/.test(card(s))));
  if(f?.trumps>=3&&f.hld>=18&&own.keycards>=3&&(own.queen||f.known>=10)&&allControls&&
     (q.nativeCall==='4NT'||f.hld>=19))
    return r('4NT','gcbw-direct-heart');
 }
 if(c==='1H 4NT'&&b[0].seat===q.seat&&L('H')>=5){
  const ans=encodeRKCB3041(own.keycards,own.queen);
  if(ans)return r(ans,'gcbw-heart-answer');
 }
 const response=/^1H 4NT (5[CDHS])$/.exec(c);
 if(response&&b[1].seat===q.seat&&L('H')>=3){
  const f=fitEvaluation(q.hand,'H',5),info=interpretRKCB3041(q.hand,'H',response[1]);
  if(!info)return null;
  const min=Math.min(...info.possibleCombined),max=Math.max(...info.possibleCombined);
  if(min>=4&&(info.queenKnown||f?.known>=10))return r('6H','gcbw-heart-small-slam',true);
  if(max<=3)return r('5H','gcbw-heart-insufficient',true);
 }
 if(/^1H 4NT 5[CDHS] [56]H$/.test(c)&&b[0].seat===q.seat&&L('H')>=5)return r('PASS','gcbw-heart-stop',true);
 return null;
}

// GC 11:34: 4H after forcing third suit and opener 3NT is itself forcing,
// chelemisant. Trial continuation: ascending control bids with a legal
// signoff at 5H; RKCB only after actual fit. No new agreement about a void.
export function gcHeartForcingContinuation(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,p,r}=h;
 const m=/^1H 1S 2H 3[CD] (3NT|3S) 4H(?: (.*))?$/.exec(c);
 if(!m)return null;
 const opener=b[0].seat===q.seat;
 if(opener?L('H')<6:L('H')<3)return null;
 const rest=(m[2]||'').split(' ').filter(Boolean);
 const card=s=>q.hand.split('.')[S.indexOf(s)],control=s=>L(s)<=1||/[AK]/.test(card(s)),side=['S','C','D'];
 const known=new Set(rest.filter(x=>['4S','5C','5D'].includes(x)).map(x=>x.at(-1)));
 const keyIndex=rest.indexOf('4NT'),own=countKeycards(q.hand,'H');
 if(keyIndex>=0){
  if(rest.length===keyIndex+1){const ans=encodeRKCB3041(own.keycards,own.queen);return ans?r(ans,'gcforce-heart-keycard-response'):null;}
  if(rest.length===keyIndex+2){
   const info=interpretRKCB3041(q.hand,'H',rest.at(-1));if(!info)return null;
   const min=Math.min(...info.possibleCombined),max=Math.max(...info.possibleCombined),trumps=L('H')+(opener?3:6);
   // No trump queen enquiry invented above 5H in an ambiguous sequence.
   if(min>=4&&(info.queenKnown||trumps>=10))return r('6H','gcforce-heart-slam',true);
   if(rest.at(-1)==='5H')return r('PASS','gcforce-heart-signoff',true);
   if(max<=3||isCallLegal(h.a,'5H',q.seat))return r('5H','gcforce-heart-signoff',true);
   return null;
  }
  if(rest.length===keyIndex+3&&/^[56]H$/.test(rest.at(-1)))return r('PASS','gcforce-heart-end',true);
  return null;
 }
 if(rest.length&&/^[56]H$/.test(rest.at(-1)))return r('PASS','gcforce-heart-end',true);
 const all=side.every(s=>known.has(s)||control(s));
 // The known HLD floor is 16 for responder; opener's new HLD uses at
 // least three support. Let only a strong, sufficiently controlled hand
 // pose the Blackwood, and never imply it on the earlier repetition.
 const f=fitEvaluation(q.hand,'H',opener?3:6);
 const canAsk=f&&f.hld>=(opener?15:16)&&own.keycards>=2&&all&&side.every(s=>L(s)>0);
 if(canAsk&&isCallLegal(h.a,'4NT',q.seat))return r('4NT','gcforce-heart-blackwood');
 // Show the cheapest new control; do not make a control that is absent.
 const next=['4S','5C','5D'].find(call=>!known.has(call.at(-1))&&control(call.at(-1))&&isCallLegal(h.a,call,q.seat));
 if(next)return r(next,'gcforce-heart-control');
 if(all&&f?.hld>=18&&own.keycards>=2&&q.nativeCall==='6H')return r('6H','gcforce-heart-native-slam',true);
 return r('5H','gcforce-heart-signoff',true);
}

// GIB notes: 1NT–2S = Minor Suit Stayman, opener shows a four-card
// minor or 2NT, then responder's 3M shows shortness. Reconstruct only
// the public-equivalent history plus an opener's own known shape. Never
// reconstruct partner's hidden minor length. All output calls remain
// legal in both auctions and use a single native inference.
export function gcMinor54View(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {a,b,c,L,p,stop,choose,reg}=h;
 const direct=/^1NT 3([HS])$/.exec(c),fitted=/^1NT 3([HS]) 4([CD])$/.exec(c);
 if(!direct&&!fitted)return null;
 let proxy,allowed,short=(direct||fitted)[1];
 if(direct&&b[0].seat===q.seat&&p>=15&&p<=17&&reg){
  const m=choose(['C','D']),other=short==='H'?'S':'H';
  proxy=L(m)>=4?'3'+m:'2NT';
  allowed=[...(stop(short)?['3NT']:[]),...(L(other)===5?['4'+other]:[])];
  for(const s of ['C','D'])if(L(s)>=4)allowed.push('4'+s,'5'+s);
  if(!allowed.length)for(const s of ['C','D'])if(L(s)>=3)allowed.push('5'+s);
 }else if(fitted&&b[1].seat===q.seat&&p>=10&&Math.min(L('C'),L('D'))===4&&Math.max(L('C'),L('D'))===5&&L(short)===1&&L(short==='H'?'S':'H')===3){
  // Actual 4m is confirmed natural fit and slam interest.
  proxy='3'+fitted[2];allowed=['4NT','5'+fitted[2],'6'+fitted[2]];
 }else return null;
 const i=a.findIndex(x=>x.seat===b[1].seat&&x.call===b[1].call);
 const virtual=a.slice(0,i).map(x=>({...x}));
 const sequence=['2S','PASS',proxy,'PASS','3'+short,'PASS'];
 for(const call of sequence)virtual.push({seat:currentTurnSeat(q.dealer,virtual),call});
 if(fitted){for(const x of a.slice(i+2))virtual.push({...x});}
 // The original opener / responder turn is unchanged by inserting one round.
 const checked=inspect({...q,history:virtual});
 if(!checked)return null;
 allowed=[...new Set(allowed)].filter(call=>isCallLegal(virtual,call,q.seat)&&isCallLegal(a,call,q.seat));
 if(!allowed.length)return null;
 return {kind:'gc54-minor-stayman-shortness',history:virtual,allowed};
}
export function gcMinor54Projected(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,p,r}=h;
 const responder=p>=10&&Math.min(L('C'),L('D'))===4&&Math.max(L('C'),L('D'))===5&&Math.min(L('H'),L('S'))===1&&Math.max(L('H'),L('S'))===3;
 if(c==='1NT'&&responder)return r(L('H')===1?'3H':'3S','gc54-shortness');
 const key=/^1NT 3[HS] 4([CD]) 4NT$/.exec(c);
 if(key&&b[0].seat===q.seat&&L(key[1])>=4){
  const own=countKeycards(q.hand,key[1]),ans=encodeRKCB3041(own.keycards,own.queen);
  if(ans)return r(ans,'gc54-minor-keycard-response');
 }
 const response=/^1NT 3[HS] 4([CD]) 4NT (5[CDHS])$/.exec(c);
 if(response&&b[1].seat===q.seat&&responder){
  const info=interpretRKCB3041(q.hand,response[1],response[2]);
  if(!info)return null;
  const min=Math.min(...info.possibleCombined),max=Math.max(...info.possibleCombined);
  if(min>=4&&(info.queenKnown||L(response[1])+4>=10))return r('6'+response[1],'gc54-minor-keycard-slam',true);
  if(response[2]==='5'+response[1])return r('PASS','gc54-minor-keycard-signoff',true);
  if(isCallLegal(h.a,'5'+response[1],q.seat)&&max<=3)return r('5'+response[1],'gc54-minor-keycard-signoff',true);
  return null;
 }
 if(/^1NT 3[HS] 4[CD] 4NT 5[CDHS] [56][CD]$/.test(c)&&b[0].seat===q.seat)return r('PASS','gc54-minor-keycard-end',true);
 if(/^1NT 3[HS] 4[CD] [56][CD]$/.test(c)&&b[0].seat===q.seat)return r('PASS','gc54-minor-fit-end',true);
 const final=/^1NT 3[HS] (3NT|4[HS]|5[CD])$/.exec(c);
 if(final&&b[1].seat===q.seat&&responder){
  if(final[1]==='3NT'&&p>=15&&q.nativeCall==='4NT')return r('4NT','gc54-nt-quantitative');
  if(/^5[CD]$/.test(final[1])&&p>=13&&q.nativeCall==='6'+final[1].at(-1))return r(q.nativeCall,'gc54-native-slam',true);
  return r('PASS','gc54-projected-natural-stop',true);
 }
 return null;
}

// V48: preserve opponent's intervention in the translated auction, and
// permit a quantitative or natural minor slam try over 3NT with adequate
// values. The actual 3NT does not disclose a minor fit, so the virtual 2NT
// is a deliberately conservative approximation of the native inquiry.
export function gcMinor54ViewRefined(q){
 const h=inspect(q);if(!h)return null;
 const {a,b,c,L,p,stop,choose,reg}=h;
 const comp=/^1NT 3([HS]) (X|[34][CDHS])$/.exec(c);
 const nt=/^1NT 3([HS]) 3NT$/.exec(c);
 let short,proxy,allowed,sequence,i;
 if(comp&&b[0].seat===q.seat&&same(b[0].seat,b[1].seat)&&!same(b[2].seat,q.seat)&&p>=15&&p<=17&&reg){
  short=comp[1];const m=choose(['C','D']),other=short==='H'?'S':'H';
  proxy=L(m)>=4?'3'+m:'2NT';
  allowed=['PASS','X',...(stop(short)?['3NT']:[]),...(L(other)===5?['4'+other]:[])];
  for(const s of ['C','D'])if(L(s)>=4)allowed.push('4'+s,'5'+s);
  if(!allowed.some(call=>/^5[CD]$/.test(call)))for(const s of ['C','D'])if(L(s)>=3)allowed.push('5'+s);
  sequence=['2S','PASS',proxy,'PASS','3'+short,comp[2]];
 }else if(nt&&h.own&&b[1].seat===q.seat&&p>=11&&Math.min(L('C'),L('D'))===4&&Math.max(L('C'),L('D'))===5&&L(nt[1])===1&&L(nt[1]==='H'?'S':'H')===3){
  short=nt[1];proxy='2NT';
  // A strong hand may propose a genuine five-card minor as a slam try
  // or make a quantitative invitation. No fit is invented by the mapper.
  allowed=['PASS',...(p>=13?['4NT']:[]),...['C','D'].filter(s=>L(s)===5&&h.pts(s)>=4).map(s=>'4'+s)];
  sequence=['2S','PASS',proxy,'PASS','3'+short,'PASS','3NT','PASS'];
 }else return gcMinor54View(q);
 i=a.findIndex(x=>x.seat===b[1].seat&&x.call===b[1].call);
 const virtual=a.slice(0,i).map(x=>({...x}));for(const call of sequence)virtual.push({seat:currentTurnSeat(q.dealer,virtual),call});
 if(!inspect({...q,history:virtual}))return null;
 allowed=[...new Set(allowed)].filter(call=>isCallLegal(virtual,call,q.seat)&&isCallLegal(a,call,q.seat));
 if(!allowed.length)return null;
 return {kind:comp?'gc54-competitive-shortness':'gc54-nt-slam-choice',history:virtual,allowed};
}
export function gcMinor54ProjectedRefined(q){
 const h=inspect(q);if(!h)return null;
 if(/^1NT 3[HS] 3NT$/.test(h.c)&&h.p>=11&&gcMinor54ViewRefined(q))return null; // let projected model choose
 return gcMinor54Projected(q);
}

// V49: try a genuine slam-fit dialogue when the opener has a strong
// four-/five-card minor. Known public controls only, no hidden information.
// This is a conservative valuation trial, not a new ratified convention.
export function gcMinor54SlamView(q){
 const h=inspect(q);if(!h)return null;
 const {a,b,c,L,p,choose,reg}=h;
 const direct=/^1NT 3([HS])$/.exec(c);
 if(direct&&h.own&&b[0].seat===q.seat&&p>=15&&p<=17&&reg){
  const m=choose(['C','D']),strongFit=L(m)>=4&&((p>=16&&h.pts(m)>=4)||L(m)>=5)&&['S','H','C','D'].filter(s=>s!==m&&/[AK]/.test(q.hand.split('.')[S.indexOf(s)])).length>=2;
  const v=gcMinor54ViewRefined(q);
  if(strongFit&&v?.allowed.includes('4'+m))return {...v,kind:'gc54-strong-slam-fit',allowed:['4'+m]};
  return v;
 }
 const fit=/^1NT 3([HS]) 4([CD])(?: (.*))?$/.exec(c);
 if(!fit||!h.own)return gcMinor54ViewRefined(q);
 const short=fit[1],trump=fit[2],rest=(fit[3]||'').split(' ').filter(Boolean);
 if(rest.some(x=>x==='4NT')||rest.some(x=>!['4H','4S','5C','5D'].includes(x)))return null;
 if(rest.some(x=>x==='5'+trump||x==='6'+trump))return null;
 const sides=[...S].filter(s=>s!==trump),card=s=>q.hand.split('.')[S.indexOf(s)],control=s=>L(s)<=1||/[AK]/.test(card(s)),known=new Set(rest.map(c=>c.at(-1)));
 // Shortness was announced by responder, so that partner's control is public.
 known.add(short);
 const own=countKeycards(q.hand,trump),all=sides.every(s=>known.has(s)||control(s));
 const safeBW=own.keycards>=3&&own.queen&&sides.every(s=>L(s)>0)&&all&&p>=12;
 const allowed=['5'+trump];
 const next=['4H','4S','5C','5D'].find(call=>call.at(-1)!==trump&&!known.has(call.at(-1))&&control(call.at(-1))&&isCallLegal(a,call,q.seat)&&isCallLegal(a,'5'+trump,q.seat)&&(call[0]==='4'||'CDHS'.indexOf(call.at(-1))<'CDHS'.indexOf(trump)));
 if(next)allowed.push(next);
 if(safeBW&&isCallLegal(a,'4NT',q.seat))allowed.push('4NT');
 // No forced 6m without keycard information; if all controls and enough
 // personal keys, native 6m is an admissible choice.
 if(all&&own.keycards>=3&&p>=14)allowed.push('6'+trump);
 const i=a.findIndex(x=>x.seat===b[1].seat&&x.call===b[1].call),virtual=a.slice(0,i).map(x=>({...x}));
 for(const call of ['2S','PASS','3'+trump,'PASS','3'+short,'PASS'])virtual.push({seat:currentTurnSeat(q.dealer,virtual),call});
 for(const x of a.slice(i+2))virtual.push({...x});
 if(!inspect({...q,history:virtual}))return null;
 const mask=[...new Set(allowed)].filter(call=>isCallLegal(virtual,call,q.seat)&&isCallLegal(a,call,q.seat));
 return mask.length?{kind:'gc54-minor-slam-controls',history:virtual,allowed:mask}:null;
}
export function gcMinor54SlamProjected(q){
 const h=inspect(q);if(!h||!h.own)return gcMinor54ProjectedRefined(q);
 const {c,L,r}=h;
 const fit=/^1NT 3[HS] 4([CD])(?: (.*))?$/.exec(c);
 if(!fit)return gcMinor54ProjectedRefined(q);
 const trump=fit[1],rest=(fit[2]||'').split(' ').filter(Boolean),ki=rest.indexOf('4NT');
 if(rest.length&&new RegExp('^[56]'+trump+'$').test(rest.at(-1))&&(ki<0||rest.length>ki+2))return r('PASS','gc54-slam-fit-end',true);
 if(ki>=0){
  if(rest.length===ki+1){const own=countKeycards(q.hand,trump),ans=encodeRKCB3041(own.keycards,own.queen);return ans?r(ans,'gc54-slam-keycard-answer'):null;}
  if(rest.length===ki+2){
   const info=interpretRKCB3041(q.hand,trump,rest.at(-1));
   if(!info)return null;
   if(Math.min(...info.possibleCombined)>=4&&info.queenKnown)return r('6'+trump,'gc54-slam-keycard-contract',true);
   if(rest.at(-1)==='5'+trump)return r('PASS','gc54-slam-keycard-stop',true);
   return isCallLegal(h.a,'5'+trump,q.seat)?r('5'+trump,'gc54-slam-keycard-stop',true):null;
  }
 }
 if(gcMinor54SlamView(q))return null;
 return gcMinor54ProjectedRefined(q);
}

// V54: GC answered yes 26/12 12h34 to 4m natural forcing, 5-card
// minor with slam ambition, after 1NT–3M(short)–3NT. Follow-ups below
// are transparent research hypotheses, not accepted convention changes.
// Only the bidder's own hand and public auction are used; one native query.
export function gcMinor54NaturalTry(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,p,pts,r}=h;
 const start=/^1NT 3([HS]) 3NT$/.exec(c);
 if(start&&b[1].seat===q.seat&&p>=13&&Math.min(L('C'),L('D'))===4&&Math.max(L('C'),L('D'))===5&&L(start[1])===1&&L(start[1]==='H'?'S':'H')===3){
  const trump=L('C')===5?'C':'D';if(pts(trump)>=4&&(!q.naturalTrySelective||q.nativeCall==='4'+trump))return r('4'+trump,'gc54-natural-five-card-slam-try');
 }
 const trial=/^1NT 3([HS]) 3NT 4([CD])(?: (.*))?$/.exec(c);
 if(!trial)return null;
 const short=trial[1],trump=trial[2],rest=(trial[3]||'').split(' ').filter(Boolean),opener=b[0].seat===q.seat,responder=b[1].seat===q.seat;
 if(!opener&&!responder)return null;
 if(responder&&L(trump)!==5)return null; // actual 4m promises a five-card minor
 const keyI=rest.indexOf('4NT');
 if(rest.length&&/^[56][CD]$/.test(rest.at(-1))&&(keyI<0||rest.length>keyI+2))return r('PASS','gc54-natural-try-final',true);
 // With no fit, 4NT is a natural retreat: no invented Blackwood without agreed fit.
 if(!rest.length&&opener&&L(trump)<3)return r('4NT','gc54-natural-try-no-fit');
 if(rest.length===1&&rest[0]==='4NT'&&responder)return r('PASS','gc54-natural-try-nt-final',true);
 if(opener&&L(trump)<3)return null;
 const own=countKeycards(q.hand,trump),sides=[...S].filter(s=>s!==trump),card=s=>q.hand.split('.')[S.indexOf(s)],control=s=>L(s)<=1||/[AK]/.test(card(s)),controls=new Set(rest.slice(0,keyI<0?rest.length:keyI).map(x=>x.at(-1)));controls.add(short);
 if(keyI>=0){
  if(keyI===0)return null; // a prior cue explicitly agreed the fit
  if(rest.length===keyI+1){const ans=encodeRKCB3041(own.keycards,own.queen);return ans?r(ans,'gc54-natural-try-keycard-response'):null;}
  if(rest.length===keyI+2){const info=interpretRKCB3041(q.hand,trump,rest.at(-1));if(!info)return null;if(Math.min(...info.possibleCombined)>=4&&info.queenKnown)return r('6'+trump,'gc54-natural-try-chelem',true);if(rest.at(-1)==='5'+trump)return r('PASS','gc54-natural-try-keycard-stop',true);if(isCallLegal(h.a,'5'+trump,q.seat))return r('5'+trump,'gc54-natural-try-keycard-stop',true);return null;}
  return null;
 }
 // A 4-level side-suit cue means acceptance of the fit in this candidate.
 // Do not jump to keycards with no fit announcement; 5m is signoff.
 const fitConfirmed=rest.length>0&&rest.every(x=>/^4[CDHS]$/.test(x)&&x.at(-1)!==trump);
 if(rest.length&&!fitConfirmed)return null;
 if(opener&&!rest.length&&p<=15)return r('5'+trump,'gc54-natural-try-minimum',true);
 const all=sides.every(s=>controls.has(s)||control(s));
 if(fitConfirmed&&all&&own.keycards>=3&&own.queen&&isCallLegal(h.a,'4NT',q.seat))return r('4NT','gc54-natural-try-keycards');
 const next=['4D','4H','4S'].find(call=>call.at(-1)!==trump&&!controls.has(call.at(-1))&&control(call.at(-1))&&isCallLegal(h.a,call,q.seat));
 if(next)return r(next,'gc54-natural-try-control');
 // If only the singleton has been shown and no cue is legal, stop safely.
 return r('5'+trump,'gc54-natural-try-signoff',true);
}

// V57 hypothesis, pending explicit agreement: quantitative 4NT after 3NT,
// show a genuine 4+ minor as an accepted slam direction when model accepts.
// Preserve native acceptance judgment in an equivalent quantitative auction,
// rather than permit an unmatched keycard response (e.g. 5S).
export function gcMinor54QuantitativeView(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,a,p,reg,L}=h;
 const opener=/^1NT 3[HS] 3NT 4NT$/.test(c)&&b[0].seat===q.seat&&p>=15&&p<=17&&reg;
 const responder=/^1NT 3([HS]) 3NT 4NT 5([CD])$/.exec(c);
 if(!opener&&!(responder&&b[1].seat===q.seat&&Math.min(L('C'),L('D'))===4&&Math.max(L('C'),L('D'))===5&&L(responder[1])===1))return null;
 const i=a.findIndex(x=>x.seat===b[1].seat&&x.call===b[1].call),virtual=a.slice(0,i).map(x=>({...x}));
 for(const call of ['4NT','PASS',...(opener?[]:['5'+responder[2],'PASS'])])virtual.push({seat:currentTurnSeat(q.dealer,virtual),call});
 const allowed=(opener?['PASS','6NT']:['6'+responder[2],'6NT']).filter(call=>isCallLegal(virtual,call,q.seat)&&isCallLegal(a,call,q.seat));
 if(!allowed.length||!inspect({...q,history:virtual}))return null;
 return {kind:opener?'gc54-quantitative-acceptance':'gc54-quantitative-fit-choice',history:virtual,allowed};
}
export function gcMinor54QuantitativeDecision(q){
 const h=inspect(q);if(!h||!h.own)return null;const {b,c,L,p,choose,r}=h;
 if(/^1NT 3[HS] 3NT 4NT$/.test(c)&&b[0].seat===q.seat){
  if(q.nativeCall==='PASS')return r('PASS','gc54-quantitative-stop',true);
  if(q.nativeCall==='6NT'){const m=choose(['C','D']);return L(m)>=4?r('5'+m,'gc54-quantitative-accepted-fit'):r('6NT','gc54-quantitative-accept',true);}
 }
 const final=/^1NT 3[HS] 3NT 4NT 5([CD])$/.exec(c);
 if(final&&b[1].seat===q.seat&&L(final[1])>=4){
  // 9-card fit plus the advertised singleton makes suit slam a sound trial;
  // with 8 trumps keep the model's legal choice. No partner hand assumption.
  const bid=L(final[1])===5?'6'+final[1]:q.nativeCall;
  if(['6'+final[1],'6NT'].includes(bid))return r(bid,'gc54-quantitative-final',true);
 }
 if(/^1NT 3[HS] 3NT 4NT (?:5[CD] )?6(?:[CD]|NT)$/.test(c))return r('PASS','gc54-quantitative-final-stop',true);
 return null;
}

// V58 test: GIB and the agreed French direct 4NT both use 0/3,1/4,
// 2 without/with queen. Do not force a direct BW because of an arbitrary
// HLD threshold; keep the native choice only with a real heart fit.
// Unsupported void or competition branches remain visible as uncovered.
export function gcDirectHeartBlackwoodSelective(q){
 const h=inspect(q);if(!h||!h.own)return null;const {b,c,L,r}=h;
 if(c==='1H'&&b[0].seat!==q.seat&&L('H')>=3&&q.nativeCall==='4NT')return r('4NT','gcbw-native-direct-heart');
 const response=/^1H 4NT$/.test(c);
 if(response&&b[0].seat===q.seat&&L('H')>=5&&['S','D','C'].every(s=>L(s)>0)){
  const own=countKeycards(q.hand,'H'),ans=encodeRKCB3041(own.keycards,own.queen);
  return ans?r(ans,'gcbw-native-heart-response'):null;
 }
 const ask=/^1H 4NT (5[CDHS])$/.exec(c);
 if(ask&&b[1].seat===q.seat&&L('H')>=3){
  const x=q.nativeCall;if(x==='5H'||x==='6H'||(x==='PASS'&&ask[1]==='5H'))return r(x,'gcbw-native-heart-decision',true);
  // Native queen inquiry only if the conventional cheapest non-signoff
  // step is legal. Its French follow-ups still require separate agreement.
  const queen=ask[1]==='5C'?'5D':ask[1]==='5D'?'5S':null;
  if(queen&&x===queen)return r(x,'gcbw-native-heart-queen-ask');
 }
 if(/^1H 4NT 5[CDHS] [56]H$/.test(c)&&b[0].seat===q.seat&&L('H')>=5)return r('PASS','gcbw-native-heart-stop',true);
 return null;
}

// V59 diagnostic: keep the actual forcing fit, but let the network choose
// among legal, truthful calls. No synthetic partner hand, no second query.
// Keycard replies and terminal signoffs stay in the earlier continuation.
export function gcHeartForcingMaskedView(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {a,b,c,L,r}=h;
 const m=/^1H 1S 2H 3[CD] (3NT|3S) 4H(?: (.*))?$/.exec(c);
 if(!m)return null;
 const opener=b[0].seat===q.seat;
 if(opener?L('H')<6:L('H')<3)return null;
 const rest=(m[2]||'').split(' ').filter(Boolean);
 if(!rest.every(x=>['4S','5C','5D'].includes(x)))return null;
 const control=s=>L(s)<=1||/[AK]/.test(q.hand.split('.')[S.indexOf(s)]);
 const side=['S','C','D'],known=new Set(rest.map(x=>x.at(-1)));
 const all=side.every(s=>known.has(s)||control(s));
 const f=fitEvaluation(q.hand,'H',opener?3:6),own=countKeycards(q.hand,'H');
 const allowed=['5H'];
 const next=['4S','5C','5D'].find(call=>!known.has(call.at(-1))&&control(call.at(-1))&&isCallLegal(a,call,q.seat));
 if(next)allowed.push(next);
 if(f&&f.hld>=(opener?15:16)&&own.keycards>=2&&all&&side.every(s=>L(s)>0))allowed.push('4NT');
 // No automatic slam without an actual keycard exchange unless this hand
 // alone contains four keycards and all side controls are accounted for.
 if(all&&own.keycards>=4&&(own.queen||L('H')+(opener?3:6)>=10))allowed.push('6H');
 const legal=allowed.filter(call=>isCallLegal(a,call,q.seat));
 return legal.length?{kind:'gcforce-heart-constrained-native',history:a,allowed:legal}:null;
}
export function gcHeartForcingMaskedDecision(q){
 const h=inspect(q),view=gcHeartForcingMaskedView(q);
 if(view&&view.allowed.includes(q.nativeCall))return h.r(q.nativeCall,'gcforce-heart-constrained-native',/^[56]H$/.test(q.nativeCall));
 return gcHeartForcingContinuation(q);
}

// GC 13:24: after an opposing 1NT, a natural minor overcall at 3m
// is a judgment call, taking vulnerability into account. Preserve the
// native model's judgment with the real auction and vulnerability.
// Only clear one-suiters; other shapes remain in the Multi-Landy profile.
export function gcMinorOvercallView(q){
 const h=inspect(q);if(!h||h.c!=='1NT'||same(h.b[0].seat,q.seat))return null;
 const minor=['C','D'].find(s=>h.L(s)>=6&&[...S].every(t=>s===t||h.L(t)<=3));
 if(!minor)return null;
 const allowed=['PASS','3'+minor].filter(call=>isCallLegal(h.a,call,q.seat));
 return allowed.length===2?{kind:'gc-minor-overcall-native',history:h.a,allowed}:null;
}
export function gcMinorOvercallDecision(q){
 const h=inspect(q),view=gcMinorOvercallView(q);
 if(!view||!view.allowed.includes(q.nativeCall))return null;
 // Natural overcall, not a new artificial relay.
 return h.r(q.nativeCall,'gc-minor-overcall-native',true);
}

// GC confirmed Drury after a prior pass for limit support with three or four
// trumps. Native GIB Reverse Drury uses the same initial 2C. Only the initial
// bid is mapped in this diagnostic; subsequent responses are not newly assumed.
export function gcPassedDruryDecision(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {a,b,c,r}=h,m=/^1([HS])$/.exec(c);
 if(!m||b[0].seat===q.seat)return null;
 const opening=a.findIndex(x=>x.call!=='PASS');
 if(opening<2||!a.slice(0,opening).some(x=>x.seat===q.seat&&x.call==='PASS'))return null;
 const f=fitEvaluation(q.hand,m[1],5);
 if(!f||![3,4].includes(f.trumps)||f.hld<11||f.hld>12)return null;
 // GIB already understands 2C as Reverse Drury. Mark this initial answer
 // explicit, but retain the native continuation while GC clarifies replies.
 return r('2C','gc-drury-limit',true);
}

// GC: no dedicated defence against weak 1NT for now; pass with a balanced
// hand and values. The same guard is used regardless of assumed NT range.
export function gcRegularDefensePass(q){
 const h=inspect(q);if(!h||h.c!=='1NT'||same(h.b[0].seat,q.seat)||!h.reg)return null;
 return h.r('PASS','gc-regular-nt-defense-pass',true);
}

// Coverage-only research: certify already-equivalent native calls in
// ordinary no-interference Stayman and a natural NT invitation after Roudi.
// Every result returns the actual native call, never changes the bidding.
export function gcNaturalNTCompletion(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,p,reg,r}=h,base=q.nativeCall;
 const opener=b[0]?.seat===q.seat;
 if(c==='1NT 2C'&&opener&&reg&&p>=15&&p<=17){
  const majors=['H','S'].filter(s=>L(s)>=4);
  const expected=majors.length===0?'2D':majors.length===1?'2'+majors[0]:null;
  if(expected&&base===expected)return r(base,'gc-natural-stayman-response');
 }
 if(/^1NT 2C 2[HSD] 2NT$/.test(c)&&opener&&reg&&p>=15&&p<=17&&['PASS','3NT'].includes(base))return r(base,'gc-natural-stayman-nt-choice',true);
 if(/^1NT 2C 2[HSD] 2NT 3NT$/.test(c)&&!opener&&base==='PASS')return r(base,'gc-natural-stayman-nt-stop',true);
 if(/^1[CD] 1[HS] 1NT 2C 2D 2NT$/.test(c)&&opener&&reg&&p>=12&&p<=14&&['PASS','3NT'].includes(base))return r(base,'gc-natural-roudi-nt-choice',true);
 if(/^1[CD] 1[HS] 1NT 2C 2D 2NT 3NT$/.test(c)&&!opener&&base==='PASS')return r(base,'gc-natural-roudi-nt-stop',true);
 return null;
}

// Coverage-only: existing forcing change of suit followed by a natural
// repeat, then a game signoff. No new slam route, no change to native call.
// In the special 1H--1S--2H--3m--3NT--4H sequence GC agreed 4H forcing;
// this function's pattern explicitly excludes it.
export function gcNaturalMajorCompletion(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,p,r}=h,base=q.nativeCall,opener=b[0]?.seat===q.seat;
 const a=/^1([HS]) 2([CDHS])$/.exec(c);
 if(opener&&a&&a[1]!==a[2]&&base==='2'+a[1]){
  const m=a[1],low=[...S].filter(s=>s!==m&&s!==a[2]&&'CDHS'.indexOf(s)<'CDHS'.indexOf(m));
  // Clear six-card repeat, or minimum irregular five-card hand with no
  // new lower four-card suit, no legal natural reverse. Native judgment.
  if(L(m)>=6||(L(m)===5&&p<=14&&!h.reg&&low.every(s=>L(s)<4)))return r(base,'gc-natural-major-repeat');
 }
 const sign=/^1([HS]) 2([CDHS]) 2([HS]) 3([HS])$/.exec(c);
 if(opener&&sign&&sign[1]===sign[3]&&sign[1]===sign[4]&&sign[2]!==sign[1]&&base==='4'+sign[1]){
  const f=fitEvaluation(q.hand,sign[1],3);
  // A natural signoff is a semantic choice, not a promise of a fixed HLD.
  // The model may decline a slam invitation with unsuitable controls.
  if(f)return r(base,'gc-natural-major-game-decline',true);
 }
 const end=/^1([HS]) 2([CDHS]) 2([HS]) (?:3([HS]) )?4([HS])$/.exec(c);
 if(end&&end[1]===end[3]&&(!end[4]||end[1]===end[4])&&end[1]===end[5]&&end[2]!==end[1]&&base==='PASS'&&L(end[1])>=(opener?5:3))return r('PASS','gc-natural-major-game-stop',true);
 return null;
}

// Coverage-only after the 2D Multi-Landy single-major relay has already
// publicly resolved the suit. In later competition ordinary Pass or a
// natural raise in that known major keeps its meaning. No penalty double,
// artificial counter or new suit is classified here.
export function gcNaturalResolvedMulti(q){
 const h=inspect(q);if(!h)return null;
 const {a,b,L,r}=h;if(b[0]?.call!=='1NT'||b[1]?.call!=='2D'||b[2]?.call!=='2H'||same(b[0].seat,q.seat)||!same(b[1].seat,q.seat)||!same(b[2].seat,q.seat))return null;
 const i=a.findIndex(x=>x.seat===b[1].seat&&x.call==='2D'),j=a.findIndex((x,k)=>k>i&&x.seat===b[2].seat&&x.call==='2H');
 // Undisturbed relay: all intervening calls are Pass before 2H.
 if(i<0||j!==i+2||a[i+1]?.call!=='PASS'||a[j+1]?.call!=='PASS')return null;
 const resolution=a[j+2];if(!resolution||resolution.seat!==b[1].seat||!['PASS','2S'].includes(resolution.call))return null;
 const m=resolution.call==='PASS'?'H':'S',intervenor=b[1].seat===q.seat;
 if(intervenor&&L(m)<6)return null;
 const later=a.slice(j+3),opposition=later.some(x=>!same(x.seat,q.seat)&&x.call!=='PASS');
 if(!opposition)return null;
 // Only natural competition in the already-known strain, never infer
 // hidden lengths or certify a pass over an arbitrary artificial route.
 if(later.some(x=>same(x.seat,q.seat)&&x.call!=='PASS'&&!new RegExp('^[2345]'+m+'$').test(x.call)))return null;
 if(q.nativeCall==='PASS')return r('PASS','gc-natural-resolved-multi-pass',true);
 if(new RegExp('^[34]'+m+'$').test(q.nativeCall||'')&&(intervenor?L(m)>=6:L(m)>=2))return r(q.nativeCall,'gc-natural-resolved-multi-raise',true);
 return null;
}


// Coverage-only after an already recognised RKCB 30–41 response with an
// agreed trump. A direct natural contract in that trump and the ensuing
// Pass are not artificial. Queen/king inquiries, void replies and doubles
// remain unclassified; do not treat them as equivalent by assumption.
export function gcNaturalKeycardStop(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,r,L}=h,idx=b.map(x=>x.call).lastIndexOf('4NT');if(idx<0)return null;
 const trump=agreedTrumpRKCB(b.slice(0,idx+1).map(x=>x.call));if(!trump)return null;
 const tail=b.slice(idx+1),ask=b[idx].seat,base=q.nativeCall;
 if(!tail.length||!/^5[CDHS]$/.test(tail[0].call)||tail[0].seat===ask)return null;
 if(tail.length===1&&q.seat===ask){
  if(base==='PASS'&&tail[0].call==='5'+trump)return r('PASS','gc-natural-keycard-in-trump-stop',true);
  if(new RegExp('^[567]'+trump+'$').test(base||'')&&L(trump)>=3)return r(base,'gc-natural-keycard-contract',true);
 }
 if(tail.length===2&&q.seat!==ask&&tail[1].seat===ask&&new RegExp('^[567]'+trump+'$').test(tail[1].call)&&base==='PASS'&&L(trump)>=3)return r('PASS','gc-natural-keycard-terminal-pass',true);
 return null;
}

// Coverage-only: a previously recognised forcing change of suit followed
// by an explicit delayed major fit. Natural 4M decline of slam interest
// or a direct game fit and Pass preserve the native call. Excludes GC's
// five-call special 1H--1S--2H--3m--3NT--4H, which is forcing.
export function gcNaturalDelayedFitCompletion(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,r}=h,base=q.nativeCall,opener=b[0]?.seat===q.seat;
 const m=/^1([HS]) ([12][CDHS]) ([123][CDHS]|[123]NT) ([34])([HS])(?: (4[HS]))?$/.exec(c);
 if(!m||m[1]!==m[5]||m[2].at(-1)===m[1]||b[1].seat!==b[3].seat||b[0].seat!==b[2].seat)return null;
 const trump=m[1];
 if(m[4]==='3'&&!m[6]&&opener&&L(trump)>=5&&base==='4'+trump)return r(base,'gc-natural-delayed-fit-decline',true);
 if(m[4]==='4'&&!m[6]&&opener&&L(trump)>=5&&base==='PASS')return r(base,'gc-natural-delayed-fit-game-stop',true);
 if(m[4]==='3'&&m[6]==='4'+trump&&!opener&&L(trump)>=3&&base==='PASS')return r(base,'gc-natural-delayed-fit-game-stop',true);
 return null;
}

// Coverage-only for the native-equivalent 2M major+minor intervention
// after opposing 1NT. Direct Pass or natural same-major support is
// unambiguous. Do not classify a new suit or ask-for-minor responses.
export function gcNaturalMajorMinorSupport(q){
 const h=inspect(q);if(!h)return null;
 const {b,c,L,r}=h;if(b[0]?.call!=='1NT'||same(b[0].seat,q.seat)||!b[1]||!same(b[1].seat,q.seat))return null;
 const m=/^1NT 2([HS])(?: (.*))?$/.exec(c);if(!m)return null;
 const trump=m[1],overcaller=b[1].seat===q.seat,tail=m[2]?m[2].split(' '):[];
 if(b.slice(2).some(x=>!same(x.seat,q.seat)))return null;
 if(!tail.every(x=>new RegExp('^[34]'+trump+'$').test(x)))return null;
 const base=q.nativeCall;
 if(overcaller&&L(trump)<5)return null;
 if(base==='PASS')return r(base,'gc-natural-major-minor-pass',true);
 if(new RegExp('^[34]'+trump+'$').test(base||'')&&(overcaller?L(trump)>=5:L(trump)>=3))return r(base,'gc-natural-major-minor-raise',base[0]==='4');
 return null;
}

// Coverage-only after an already recognised forcing response. Certify the
// opener's natural 2NT with a regular opening hand, or a genuine economic
// new 4+ card suit. Do not classify reverses, artificial jumps, or an
// immediate 4NT when the trump is not agreed.
export function gcNaturalForcingRebid(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,p,reg,r}=h,base=q.nativeCall,opener=b[0]?.seat===q.seat;
 const m=/^1([HS]) 2([CDHS])$/.exec(c);
 if(opener&&m&&m[1]!==m[2]){
  if(base==='2NT'&&reg&&p>=12)return r(base,'gc-natural-forcing-nt-rebid');
  const suit=/^2([CDHS])$/.exec(base||'');
  if(suit&&suit[1]!==m[1]&&suit[1]!==m[2]&&'CDHS'.indexOf(suit[1])<'CDHS'.indexOf(m[1])&&L(suit[1])>=4)return r(base,'gc-natural-forcing-economic-rebid');
 }
 const final=/^1([HS]) 2([CDHS]) 2NT 3NT$/.exec(c);
 if(final&&opener&&final[1]!==final[2]&&reg&&base==='PASS')return r(base,'gc-natural-forcing-nt-game-stop',true);
 return null;
}

// Coverage-only extension for natural SA choices: after 1NT is already
// opened, a single-major truthful Stayman answer remains truthful on 5422.
// GC explicitly accepts the native choice of 3NT with a fit. After Roudi
// 2D/H/S, 3NT is natural, not a new convention. Do not classify nonstandard
// direct 2NT/3NT answers to 2C Roudi or an unagreed artificial response.
export function gcNaturalNTJudgment(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,p,r}=h,base=q.nativeCall,opener=b[0]?.seat===q.seat;
 if(c==='1NT 2C'&&opener&&p>=15&&p<=17){
  const majors=['H','S'].filter(s=>L(s)>=4),expected=majors.length===0?'2D':majors.length===1?'2'+majors[0]:null;
  if(expected&&base===expected)return r(base,'gc-natural-stayman-shape-response');
 }
 if(/^1NT 2C 2[HSD] 2NT$/.test(c)&&opener&&p>=15&&p<=17&&['PASS','3NT'].includes(base))return r(base,'gc-natural-stayman-shape-nt-choice',true);
 if(c==='1NT 2C 2NT'&&!opener&&Math.max(L('H'),L('S'))<4&&base==='3NT')return r(base,'gc-natural-stayman-both-nt-choice',true);
 if(c==='1NT 2C 2NT 3NT'&&opener&&base==='PASS')return r(base,'gc-natural-stayman-both-nt-stop',true);
 const ro=/^1[CD] 1([HS]) 1NT 2C (2[HSD])$/.exec(c);
 if(ro&&!opener&&L(ro[1])>=5){
  if(base==='3NT'&&p>=11)return r(base,'gc-natural-roudi-game-choice',true);
  if(ro[2]==='2D'&&base==='2NT'&&p>=10&&p<=12)return r(base,'gc-natural-roudi-nt-invite');
 }
 if(/^1[CD] 1[HS] 1NT 2C 2[HSD] 3NT$/.test(c)&&opener&&base==='PASS')return r(base,'gc-natural-roudi-game-pass',true);
 return null;
}

// GC 26/12 15:26: weak 5–5/6–5 minors: transfer to the better minor.
// Keep strength interval exactly the one posed (3–7 H); length, then honour
// points, then 10/9 as deterministic quality tie breaks, cheapest legal
// minor choice in an exact tie. No change to one-suited/strong hands.
export function gcWeakMinorPair(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,p,pts,r}=h;if(p<3||p>7||L('C')<5||L('D')<5)return null;
 const candidates=['C','D'].sort((a,b)=>L(b)-L(a)||pts(b)-pts(a)||
  ['T','9'].reduce((n,t,i)=>n+(Number(q.hand.split('.')[S.indexOf(b)].includes(t))-Number(q.hand.split('.')[S.indexOf(a)].includes(t)))*(2-i),0));
 const m=candidates[0];
 if(c==='1NT'&&b[0].seat!==q.seat){
  // Separate experimental policy (not a confirmed exception): retain
  // a native natural game judgment on a six-card minor, like the prior
  // one-suited policy. Keep the 5-5 and the responder's stops unchanged.
  if(q.weakMinorNativeGame&&L(m)>=6&&q.nativeCall==='3NT')return null;
  return r(m==='C'?'2S':'2NT','gc-minor-pair-transfer');
 }
 // On subsequent turns, the actual transfer identifies the agreed strain:
 // no need to re-evaluate the better minor, and never touch foreign bids.
 const route=/^1NT (2S|2NT) (2NT|3C|3D)$/.exec(c);
 if(route&&b[1].seat===q.seat){
  const m=route[1]==='2S'?'C':'D',positive=route[1]==='2S'?'2NT':'3C';
  if(route[2]===positive)return r('3'+m,'gc-minor-pair-rectify',true);
  if(route[2]==='3'+m)return r('PASS','gc-minor-pair-stop',true);
 }
 return null;
}

// GC 26/12 15:26: 3M after minor transfer shows shortage, 4m natural
// slam try, 4NT RKCB after EITHER rectification. GIB's documented 2NT
// club and 3C diamond transfers are semantically equivalent on 6+ cards.
// Preserve the model's decision to initiate the transfer; don't impose
// new strength cutoffs or new continuations on an ambiguous hand.
function minorTexasRoute(h){
 const match=/^1NT (2S|2NT) (2NT|3C|3D)(?: (.*))?$/.exec(h.c);
 if(!match)return null;const m=match[1]==='2S'?'C':'D',pos=m==='C'?'2NT':'3C';
 if(match[2]!==pos&&match[2]!=='3'+m)return null;
 return {m,positive:match[2]===pos,tail:(match[3]||'').split(' ').filter(Boolean)};
}
export function gcStrongMinorTexasView(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const x=minorTexasRoute(h);if(!x||h.b[1].seat!==q.seat||h.p<8||h.L(x.m)<6||h.L('H')>=4||h.L('S')>=4||h.L(x.m==='C'?'D':'C')>=5)return null;
 // Only responder's first rebid and direct RKCB continuation: GIB
 // knows the long minor but not our extra modulation information.
 if(x.tail.length&&!(x.tail.length===2&&x.tail[0]==='4NT'&&/^5[CDHS]$/.test(x.tail[1])))return null;
 const virtual=h.a.map(e=>({...e}));const i=virtual.findIndex(e=>e.seat===h.b[1].seat&&e.call===h.b[1].call),j=virtual.findIndex((e,k)=>k>i&&e.seat===h.b[2].seat&&e.call===h.b[2].call);
 virtual[i].call=x.m==='C'?'2NT':'3C';virtual[j].call='3'+x.m;
 if(!inspect({...q,history:virtual}))return null;
 const calls=['PASS',...Array.from({length:7},(_,i)=>[...'CDHS','NT'].map(s=>(i+1)+s)).flat(),'X','XX'];
 const allowed=calls.filter(c=>isCallLegal(virtual,c,q.seat)&&isCallLegal(h.a,c,q.seat));
 if(!allowed.length)return null;
 // Must be handled by the explicit rule below; unknown native outcomes
 // remain unresolved (not released as equivalent by generic projection).
 return {kind:'gc-strong-minor-texas',history:virtual,allowed,requiresExplicit:true};
}
export function gcStrongMinorTexasDecision(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,p,r}=h,base=q.nativeCall;
 if(c==='1NT'&&b[0].seat!==q.seat&&p>=8&&L('H')<4&&L('S')<4){
  if(base==='2NT'&&L('C')>=6&&L('D')<5)return r('2S','gc-strong-texas-clubs');
  if(base==='3C'&&L('D')>=6&&L('C')<5)return r('2NT','gc-strong-texas-diamonds');
 }
 const x=minorTexasRoute(h);if(!x)return null;
 const {m,positive,tail}=x,responder=b[1].seat===q.seat,own=countKeycards(q.hand,m);
 if(!tail.length&&responder&&p>=8&&L(m)>=6){
  if(base==='PASS')return r(positive?'3'+m:'PASS','gc-strong-texas-native-stop',true);
  if(/^3[HS]$/.test(base||'')&&L(base.at(-1))<=1)return r(base,'gc-strong-texas-shortness');
  if(base==='4'+m)return r(base,'gc-strong-texas-slam-try');
  if(base==='4NT')return r(base,'gc-strong-texas-keycard-ask');
  if(['5'+m,'6'+m,'6NT','7'+m,'7NT'].includes(base))return r(base,'gc-strong-texas-natural-game-slam',true);
  // 3NT/other suits still require an explicit agreement: no invented
  // slam meaning or premature terminal classification.
  return null;
 }
 if(tail.length===1&&tail[0]==='4NT'&&!responder){
  const ans=encodeRKCB3041(own.keycards,own.queen);
  return ans?r(ans,'gc-strong-texas-keycard-answer'):null;
 }
 if(tail.length===2&&tail[0]==='4NT'&&/^5[CDHS]$/.test(tail[1])&&responder&&L(m)>=6){
  const info=interpretRKCB3041(q.hand,m,tail[1]);if(!info)return null;
  if(base==='PASS'&&tail[1]==='5'+m)return r(base,'gc-strong-texas-keycard-stop',true);
  if(base==='5'+m)return r(base,'gc-strong-texas-keycard-stop',true);
  if(base==='6'+m&&Math.max(...info.possibleCombined)>=4)return r(base,'gc-strong-texas-native-small-slam',true);
  return null;
 }
 if(tail.length===3&&tail[0]==='4NT'&&/^5[CDHS]$/.test(tail[1])&&/^[567][CD]$/.test(tail[2])&&tail[2].endsWith(m)&&!responder&&base==='PASS')return r('PASS','gc-strong-texas-terminal-pass',true);
 return null;
}

// Agreement 5 permits (does not oblige) 5m on a real four-card minor
// when accepting quantitative 4NT. V57 forced 5m and lost IMP; retain
// only the model's actual compatible choice, no reconstruction or mask.
export function gcQuantitativeMinorJudgment(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,r,p,reg}=h,base=q.nativeCall;
 if(/^1NT 3[HS] 3NT 4NT$/.test(c)&&b[0].seat===q.seat&&reg&&p>=15&&p<=17){
  if(['PASS','6NT'].includes(base))return r(base,'gc-quantitative-native-judgment',true);
  if(/^5[CD]$/.test(base||'')&&L(base.at(-1))>=4)return r(base,'gc-quantitative-minor-proposal');
 }
 const fit=/^1NT 3([HS]) 3NT 4NT 5([CD])$/.exec(c);
 if(fit&&b[1].seat===q.seat&&L(fit[1])===1&&L(fit[2])>=4&&Math.min(L('C'),L('D'))===4&&Math.max(L('C'),L('D'))===5&&['6NT','6'+fit[2]].includes(base))
  return r(base,'gc-quantitative-native-slam-choice',true);
 return null;
}

// V78: certify the already compatible native direct shortness route, not
// earlier rejected V55/V57 forced actions. Keep 3NT and 4NT judgment
// unchanged, and expose 5m acceptance only with an actual four-card suit.
export function gcMinor54NativeJudgment(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,r,p,reg,stop}=h,base=q.nativeCall;
 const shape=Math.min(L('C'),L('D'))===4&&Math.max(L('C'),L('D'))===5&&Math.min(L('H'),L('S'))===1&&Math.max(L('H'),L('S'))===3;
 if(c==='1NT'&&b[0].seat!==q.seat&&p>=10&&shape&&/^3[HS]$/.test(base||'')&&L(base.at(-1))===1)return r(base,'gc54-native-shortness');
 const direct=/^1NT 3([HS])$/.exec(c);
 if(direct&&b[0].seat===q.seat&&reg&&p>=15&&p<=17&&base==='3NT'&&stop(direct[1]))return r(base,'gc54-native-nt');
 const nt=/^1NT 3([HS]) 3NT$/.exec(c);
 if(nt&&b[1].seat===q.seat&&shape&&L(nt[1])===1&&p>=10){
  if(base==='PASS')return r(base,'gc54-native-nt-stop',true);
  if(base==='4NT')return r(base,'gc54-native-quantitative');
 }
 return gcQuantitativeMinorJudgment(q);
}

// GIB direct 3D/H/S can show 4441 shortness. It does NOT mean GC's
// 5-5 minors or 5-4-3-1 short major. A true 4441 game-going hand has
// at least one four-card major, so start ordinary Stayman, not Texas
// or the wrong minor-shape convention. Never alter other native decisions.
export function gc4441Stayman(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,p,r}=h,base=q.nativeCall;
 if(c!=='1NT'||b[0].seat===q.seat||p<10||!/^3[DHS]$/.test(base||''))return null;
 const short=base.at(-1);
 if(L(short)!==1||[...S].some(s=>s!==short&&L(s)!==4))return null;
 return r('2C','gc4441-natural-stayman');
}

// Coverage only: after an ordinary Stayman answer, natural 3NT and a
// four-card major game fit are explicit target contracts. GC has agreed
// that native judgment can prefer 3NT even with a fit. Do not force any
// game, infer a slam meaning, classify an interference or an artificial
// splinter. Only called for already pending convention paths.
export function gcNaturalStaymanGame(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,c,L,p,r}=h,base=q.nativeCall,opener=b[0]?.seat===q.seat;
 const ans=/^1NT 2C 2([DHS])$/.exec(c);
 if(ans&&!opener&&p>=10){
  if(base==='3NT')return r(base,'gc-natural-stayman-game-nt',true);
  if(ans[1]!=='D'&&base==='4'+ans[1]&&L(ans[1])>=4)return r(base,'gc-natural-stayman-game-fit',true);
 }
 const terminal=/^1NT 2C 2([DHS]) (3NT|4[HS])$/.exec(c);
 if(terminal&&opener&&base==='PASS'&&(terminal[2]==='3NT'||(terminal[1]!=='D'&&terminal[2]==='4'+terminal[1]&&L(terminal[1])>=4)))
  return r('PASS','gc-natural-stayman-game-pass',true);
 return null;
}

// V83 research only. GC 26/12 17:44: direct 3NT after minor Texas
// proposes that contract and shows shortage in the other minor. Preserve
// native choice, never force 3NT just because a shortage is present.
export function gcStrongMinorTexasV83(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const x=minorTexasRoute(h),base=q.nativeCall;
 if(x){const {m,tail}=x,other=m==='C'?'D':'C',responder=h.b[1].seat===q.seat;
  if(!tail.length&&responder&&h.p>=8&&h.L(m)>=6&&base==='3NT'&&h.L(other)<=1)
    return h.r('3NT','gc-texas-other-minor-short',false);
  if(tail.join(' ')==='3NT'&&!responder&&h.reg&&h.p>=15&&h.p<=17){
   // The opener retains judgment; certify only compatible accepting or
   // natural fit choices. In particular don't manufacture 5m with no fit.
   if(base==='PASS'&&h.stop(other))return h.r(base,'gc-texas-nt-accept',true);
   if(base==='5'+m&&h.L(m)>=2)return h.r(base,'gc-texas-nt-decline',true);
   if(base==='4'+m&&h.L(m)>=3)return h.r(base,'gc-texas-nt-slam-try');
  }
  if(tail.join(' ')==='3NT 5'+m&&responder&&base==='PASS')return h.r(base,'gc-texas-minor-game-stop',true);
 }
 return gcStrongMinorTexasDecision(q);
}
// Only agreed trump auctions in the existing whitelist (plus direct 1H
// Blackwood and French minor Texas). Recognition is exact and competitive
// auctions are intentionally excluded. A new enquiry is not prescribed:
// responses to the already asked queen/king question are encoded explicitly.
export function gcSpecificKeycardContinuation(q){
 const h=inspect(q);if(!h||!h.own)return null;
 const {b,L,r,a}=h,idx=b.findIndex(e=>e.call==='4NT');if(idx<1||idx+2>=b.length)return null;
 const prefix=b.slice(0,idx+1).map(e=>e.call),response=b[idx+1].call;
 if(!['5C','5D','5H','5S'].includes(response))return null;
 let trump=agreedTrumpRKCB(prefix);
 if(!trump&&prefix.join(' ')==='1H 4NT')trump='H';
 if(!trump&&q.strongMinorTexasKeycards===true){const x=minorTexasRoute(h);if(x&&x.tail[0]==='4NT')trump=x.m;}
 if(!trump)return null;
 const asker=b[idx].seat,partner=b[idx+1].seat,own=countKeycards(q.hand,trump),suits='CDHS';
 const ordered=['5C','5D','5H','5S','5NT','6C','6D','6H','6S','6NT','7C','7D','7H','7S','7NT'];
 const cmp=(v,w)=>ordered.indexOf(v)-ordered.indexOf(w);
 const ask=ordered.slice(ordered.indexOf(response)+1).find(x=>x[0]==='5'&&x!=='5'+trump&&x!=='5NT');
 const extra=b.slice(idx+2).map(e=>e.call);
 const naturalContract=c=>['5'+trump,'6'+trump,'7'+trump,'6NT','7NT'].includes(c);
 const advancedAsk=extra[0]==='5NT'||(['5C','5D'].includes(response)&&extra[0]===ask);
 const plausibleReply=extra[0]==='5NT'?/^6[CDHS]$/.test(extra[1]||''):/^[56][CDHS]$/.test(extra[1]||'');
 if(advancedAsk&&plausibleReply&&extra.length===2&&q.seat===asker){
  if(q.nativeCall==='PASS'&&naturalContract(extra[1]))return r('PASS','gc-rkcb-advanced-stop',true);
  if(naturalContract(q.nativeCall)&&L(trump)>=3)return r(q.nativeCall,'gc-rkcb-advanced-contract',true);
 }
 if(advancedAsk&&plausibleReply&&extra.length===3&&q.seat===partner&&naturalContract(extra[2])&&q.nativeCall==='PASS')return r('PASS','gc-rkcb-advanced-terminal-pass',true);
 const kings=[...suits].filter(s=>s!==trump&&q.hand.split('.')[S.indexOf(s)].includes('K'));
 const sideKing=kings.map(s=>'6'+s).find(x=>cmp(x,'6'+trump)<0&&isCallLegal(a,x,q.seat));
 const queenKing=ordered.find(x=>/^[56][CDHS]$/.test(x)&&kings.includes(x[1])&&cmp(x,'6'+trump)<0&&isCallLegal(a,x,q.seat));
 // Standard specific-king response: show cheapest side king below 6 trump;
 // 6 trump denies a side king. Above-trump side kings are not guessed.
 if(extra.length===1&&extra[0]==='5NT'&&q.seat===partner){
  if(sideKing)return r(sideKing,'gc-rkcb-specific-king');
  if(!kings.length)return r('6'+trump,'gc-rkcb-no-side-king');
  return null;
 }
 if(extra.length!==1||!['5C','5D'].includes(response)||extra[0]!==ask||q.seat!==partner)return null;
 const cheapestTrump=['5'+trump,'6'+trump].find(x=>isCallLegal(a,x,q.seat));
 if(!own.queen)return cheapestTrump?r(cheapestTrump,'gc-rkcb-deny-queen'):null;
 if(queenKing)return r(queenKing,'gc-rkcb-queen-and-king');
 if(!kings.length&&cheapestTrump==='5'+trump)return r('6'+trump,'gc-rkcb-queen-no-side-king');
 return null;
}
