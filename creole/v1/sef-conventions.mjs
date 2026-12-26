// Experimental French profile. No runtime registration yet: do not feed a modified
// convention history to the GIB model without a coherent continuation policy.
import {isAuctionOver,isCallLegal,currentTurnSeat} from './play-rules.mjs';
const SEATS='NESW',SUITS='SHDC',RANKS='AKQJT98765432';
const normalize=c=>c==='P'?'PASS':/^[1-7]N$/.test(c)?c+'T':c;
function readHand(hand){
 const fields=typeof hand==='string'?hand.split('.'):SUITS.split('').map(s=>Array.isArray(hand?.[s])?hand[s].join(''):hand?.[s]);
 if(fields.length!==4||fields.some(x=>typeof x!=='string'))return null;
 const h={},all=[];
 for(let i=0;i<4;i++){const cards=fields[i].toUpperCase().replace(/10/g,'T').replace(/^[-—]$/,'');if([...cards].some(r=>!RANKS.includes(r))||new Set(cards).size!==cards.length)return null;h[SUITS[i]]=cards;all.push(...cards);}
 if(all.length!==13)return null;
 const points=all.reduce((a,r)=>a+({A:4,K:3,Q:2,J:1}[r]||0),0);
 return {cards:h,points,shape:Object.values(h).map(x=>x.length).sort((a,b)=>b-a).join('')};
}
// Uncontested auctions only. Validate seat order and intrinsic legality, not partner hands.
function cleanAuction(dealer,seat,history,{allowOpponents=false}={}){
 if(!SEATS.includes(dealer)||dealer.length!==1||!SEATS.includes(seat)||seat.length!==1||!Array.isArray(history))return null;
 const accepted=[];
 for(const a of history){
  if(!a||typeof a.call!=='string'||a.seat!==currentTurnSeat(dealer,accepted))return null;
  const call=normalize(a.call);
  if(!/^(PASS|X|XX|[1-7](C|D|H|S|NT))$/.test(call)||!isCallLegal(accepted,call,a.seat))return null;
  accepted.push({seat:a.seat,call});
 }
 if(isAuctionOver(accepted)||currentTurnSeat(dealer,accepted)!==seat)return null;
 const bids=accepted.filter(x=>x.call!=='PASS');
 if(!allowOpponents&&bids.some(x=>SEATS.indexOf(x.seat)%2!==SEATS.indexOf(seat)%2))return null;
 return {history:accepted,bids,calls:bids.map(x=>x.call)};
}
// Nominal SEF HLD: honors, length of a 5+ suit with K or two honors Q/J,
// shortages outside trump, 2 for the known ninth trump then 1 per extra.
// No quality revaluation or guessed partner length. Named partner opening promises 5.
export function fitEvaluation(hand,trump,partnerMinimum=5){
 const h=readHand(hand);
 if(!h||!SUITS.includes(trump)||trump.length!==1||!Number.isInteger(partnerMinimum)||partnerMinimum<0||partnerMinimum>13||partnerMinimum+h.cards[trump].length>13)return null;
 const n=h.cards[trump].length,known=n+partnerMinimum;
 if(known<8)return null;
 let length=0,shortness=0,shortHonorAdjustment=0;
 for(const suit of SUITS){
  const cards=h.cards[suit],hasQuality=/[AK]/.test(cards)||(/Q/.test(cards)&&/J/.test(cards));
  if(hasQuality)length+=Math.max(0,cards.length-4);
  if(suit!==trump){
   const d=Math.max(0,3-cards.length);shortness+=d;
   // Do not count the same value as honors and shortage for a singleton/
   // doubleton K,Q,J. Aces keep their own value. This is a conservative
   // deterministic valuation; borderline judgment is still evaluated.
   const wasted=[...cards].reduce((n,r)=>n+({K:3,Q:2,J:1}[r]||0),0);
   shortHonorAdjustment+=Math.min(d,wasted);
  }
 }
 const extra=known>=9?2+known-9:0;
 return {h:h.points,l:length,d:shortness+extra-shortHonorAdjustment,hld:h.points+length+shortness+extra-shortHonorAdjustment,trumps:n,known,shortness,extra,shortHonorAdjustment};
}
export function majorSupportClass(hand,trump){
 if(!'HS'.includes(trump)||trump.length!==1)return null;
 const f=fitEvaluation(hand,trump,5);if(!f||f.trumps<3)return null;
 if(f.hld>=13)return {...f,kind:'forcing-game',delayedLevel:f.hld>=16?3:4};
 if(f.hld>=11&&f.hld<=12&&f.trumps===3)return {...f,kind:'limit-three',call:'2NT'};
 if(f.hld>=11&&f.hld<=12&&f.trumps===4)return {...f,kind:'limit-four',call:'3'+trump};
 // Four-card jump is explicitly 11–12 HLD, not a pure HCP threshold.
 return {...f,kind:'other'};
}
export function minorTransferPositive(hand,trump){
 const h=readHand(hand);if(!h||!'CD'.includes(trump)||trump.length!==1)return null;
 return h.cards[trump].length>=3&&/[AKQ]/.test(h.cards[trump]);
}
export function multiLandyOptions(hand){
 const h=readHand(hand);if(!h)return null;
 const L=s=>h.cards[s].length,maj=['H','S'],min=['C','D'],options=[];
 if(Math.max(L('H'),L('S'))>=5&&Math.min(L('H'),L('S'))>=4)options.push({kind:'both-majors',call:'2C',points:h.points});
 for(const m of maj)for(const n of min)if(L(m)>=5&&L(n)>=4)options.push({kind:'major-minor',call:'2'+m,major:m,minor:n,points:h.points});
 for(const m of maj)for(const n of min)if(L(m)===4&&L(n)>=5)options.push({kind:'minor-major',call:'X',major:m,minor:n,points:h.points});
 const single=maj.find(s=>L(s)>=6&&[...SUITS].every(t=>s===t||L(t)<=3));
 if(single)options.push({kind:'single-major',call:'2D',major:single,points:h.points});
 return options;
}
export function multiLandyShape(hand){
 const options=multiLandyOptions(hand),h=readHand(hand);if(!h)return null;
 return options[0]||{kind:'none',call:null,points:h.points};
}
export function multiLandyProposal({dealer,seat,history,hand,nativeCall,landyNoPreference,landyNativeStop}={}){
 const a=cleanAuction(dealer,seat,history,{allowOpponents:true}),h=readHand(hand);if(!a||!h)return null;
 // Only direct or balancing action over a natural 1NT. Same convention versus
 // strong and weak ranges; shape is not permission to intervene on insufficient values.
 if(a.bids.length===1&&a.bids[0].call==='1NT'&&SEATS.indexOf(a.bids[0].seat)%2!==SEATS.indexOf(seat)%2){
  const options=multiLandyOptions(hand);
  // A 5-4-4 hand can permit multiple interventions. Preserve the native
  // denomination when it is semantically valid under the target convention.
  // Never reinterpret a native penalty double as the artificial X by default.
  let f=options?.[0];
  if(nativeCall){
   const semantic=nativeCall==='2D'?'both-majors':nativeCall==='2C'?'single-major':/^[2][HS]$/.test(nativeCall)?'major-minor':null;
   const exact=options?.find(o=>o.kind===semantic&&(o.kind!=='major-minor'||o.call===nativeCall));
   if(exact)f=exact;
   else if(nativeCall==='X'||f?.kind==='minor-major')return null;
   // An artificial minor/major double is not semantically interchangeable
   // with a GIB penalty double or one-suit intervention. Classify it but do
   // not activate it in a partial policy before its continuation is complete.
   // Other shape-valid translations remain proposals requiring judgment.
  }
  return f?.call&&isCallLegal(a.history,f.call,seat)?{...f,judgmentRequired:true,continuation:'multi-landy'}:null;
 }
 // Respond to partner's conventional intervention. The only other non-pass
 // announcement is the opening 1NT; no doubles or further competing calls.
 const calls=a.calls.join(' '),own=b=>SEATS.indexOf(b.seat)%2===SEATS.indexOf(seat)%2,L=s=>h.cards[s].length;
 const direct=(call,kind)=>isCallLegal(a.history,call,seat)?{kind,call,points:h.points,judgmentRequired:false,continuation:'multi-landy'}:null;
 if(a.bids[0]?.call==='1NT'&&!own(a.bids[0])&&a.bids[1]&&own(a.bids[1])){
  // On equal short majors, the relay requests the intervenor's longer major;
  // the existing weak preference rule remains unchanged. A major fit is not
  // manufactured because the nominal point strength exceeds 8H.
  if(landyNoPreference&&calls==='1NT 2C'&&a.bids[1].seat!==seat&&h.points>=9&&h.points<=12&&L('H')===L('S')&&L('H')<=2)
   return direct('2D','landy-equal-no-fit-relay');
  if(landyNoPreference&&/^1NT 2C 2D 2[HS]$/.test(calls)&&a.bids[2]?.seat===seat&&h.points>=9&&h.points<=12&&L('H')===L('S')&&L('H')<=1)
   return direct('PASS','landy-equal-short-stop');
  if(landyNoPreference&&landyNativeStop&&/^1NT 2C 2D 2[HS]$/.test(calls)&&a.bids[2]?.seat===seat&&h.points>=9&&h.points<=12&&L('H')===2&&L('S')===2&&nativeCall==='PASS')
   return {call:'PASS',kind:'landy-equal-native-stop',points:h.points,judgmentRequired:false,continuation:null,terminal:true};
  if(calls==='1NT 2C'&&a.bids[1].seat!==seat&&h.points<=8)
   return direct(L('H')===L('S')?'2D':L('H')>L('S')?'2H':'2S','landy-preference');
  if(calls==='1NT 2C 2D'&&a.bids[1].seat===seat&&own(a.bids[2])&&multiLandyShape(hand)?.kind==='both-majors')
   return direct(L('S')>L('H')?'2S':'2H','landy-show-longer');
  if(calls==='1NT 2D'&&a.bids[1].seat!==seat&&h.points<=8)
   return direct('2H','multi-pass-or-correct');
  if(/^1NT 2C 2D 2[HS]$/.test(calls)&&a.bids[2]?.seat===seat&&h.points<=8)
   return direct('PASS','landy-weak-equal-stop');
  if(calls==='1NT 2D 2H 2S'&&a.bids[2]?.seat===seat&&h.points<=8)
   return direct('PASS','multi-corrected-weak-stop');
  if(calls==='1NT 2D 2H'&&a.bids[1].seat===seat&&own(a.bids[2])){
   const f=multiLandyShape(hand);if(f?.kind==='single-major')return direct(f.major==='H'?'PASS':'2S','multi-correct-major');
  }
 }
 return null;
}
export function agreedTrumpRKCB(calls){
 // Whitelist only the two exact documented sequences and their major mirrors.
 // 4NT after natural NT, intervention, ambiguous fit or other auctions is not guessed.
 if(calls.join(' ')==='1S 2H 3H 4NT')return 'H';
 // Direct splinters explicitly fix opener's major; subsequent 4NT is RKCB.
 const spl=/^1([HS]) (3S|4C|4D|4H) 4NT$/.exec(calls.join(' '));if(spl&&((spl[1]==='H'&&['3S','4C','4D'].includes(spl[2]))||(spl[1]==='S'&&['4C','4D','4H'].includes(spl[2]))))return spl[1];
 let m=/^1([HS]) 2NT 4NT$/.exec(calls.join(' '));
 if(m)return m[1];
 m=/^1([HS]) 2C 2D 2\1 4NT$/.exec(calls.join(' '));
 if(m)return m[1];
 // A confirmed target 2NT fit, followed by a natural/control bid and a
 // return to that major before 4NT, still specifies trump. The same holds
 // after a natural change then a delayed 3M/4M fit. No ambiguous new fit or NT.
 const opening=/^1([HS])$/.exec(calls[0]);
 if(!opening||calls.at(-1)!=='4NT')return null;
 const trump=opening[1],prefix=calls.slice(1,-1);
 if(prefix.some(x=>x.endsWith('NT')&&x!=='2NT'))return null;
 if(!new RegExp('^[34]'+trump+'$').test(prefix.at(-1)))return null;
 const limitFit=prefix[0]==='2NT';
 const delayedFit=/^[12][CDHS]$/.test(prefix[0]||'')&&prefix[0].slice(-1)!==trump&&prefix.slice(1).some(x=>new RegExp('^[34]'+trump+'$').test(x));
 if(!limitFit&&!delayedFit)return null;
 // Only one named side suit before the final agreed major; if two sides
 // have named the same alternative suit then trump agreement is ambiguous.
 const seen=new Set();for(const x of prefix){const suit=x.slice(-1);if(suit===trump||x.endsWith('NT'))continue;if(seen.has(suit))return null;seen.add(suit);}
 return trump;
}
export function countKeycards(hand,trump){
 const h=readHand(hand);
 if(!h||!SUITS.includes(trump)||trump.length!==1)return null;
 return {keycards:[...SUITS].filter(s=>h.cards[s].includes('A')).length+Number(h.cards[trump].includes('K')),queen:h.cards[trump].includes('Q')};
}
export function encodeRKCB3041(keycards,queen){
 if(!Number.isInteger(keycards)||keycards<0||keycards>5||typeof queen!=='boolean')return null;
 return keycards===0||keycards===3?'5C':keycards===1||keycards===4?'5D':keycards===2?(queen?'5S':'5H'):null;
 // Five keycards not represented by the agreed table: don't invent treatment.
}
export function decodeRKCB3041(call){
 return ({'5C':{counts:[0,3],queen:null},'5D':{counts:[1,4],queen:null},'5H':{counts:[2],queen:false},'5S':{counts:[2],queen:true}})[call]||null;
}
export function interpretRKCB3041(hand,trump,call){
 const own=countKeycards(hand,trump),reply=decodeRKCB3041(call);if(!own||!reply)return null;
 if(reply.queen===true&&own.queen)return null;
 const possible=reply.counts.filter(n=>n+own.keycards<=5).map(n=>n+own.keycards);
 if(!possible.length)return null;
 return {trump,possibleCombined:possible,queenKnown:own.queen||reply.queen===true,own,reply};
}
// Draft continuation after the explicitly forcing delayed fit 3M following
// a 2/1. This is intentionally not extended to a 1/1 sequence which may
// contain a nonforcing invitation. First/second-round controls are announced
// in ascending denomination; 3NT is left untouched (agreement not fixed).
// Approximate posterior for an ambiguous 30/41 response based on the
// bidder's own cards and explicit historical promises. No actual partner
// or opponent cards, no score/DD table, no extra model inference.
// A prior-free exact inference is impossible here; use a high threshold
// and minimum support, fail closed when constraints are inconsistent.
export function inferDelayedKeycardCount({hand,trump,reply,partnerOpener,partnerSide,partnerControls=[],samples=8192}={}){
 const own=readHand(hand),decoded=decodeRKCB3041(reply);
 if(!own||!decoded||decoded.counts.length!==2||!'HS'.includes(trump)||trump.length!==1)return null;
 const deck=[...SUITS].flatMap(s=>[...RANKS].filter(r=>!own.cards[s].includes(r)).map(r=>s+r));
 const ownKeys=countKeycards(hand,trump).keycards;
 let seed=2166136261;for(const x of (hand+'|'+trump+'|'+reply+'|'+partnerOpener+'|'+partnerSide+'|'+partnerControls.join(''))){seed=Math.imul(seed^x.charCodeAt(0),16777619)>>>0;}if(!seed)seed=1;
 const rng=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296;};
 let counts=Object.fromEntries(decoded.counts.map(k=>[k,0])),accepted=0;
 for(let n=0;n<Math.min(16384,samples);n++){
  const a=deck.slice(),cards={S:'',H:'',D:'',C:''};
  for(let i=0;i<13;i++){const j=i+Math.floor(rng()*(a.length-i));[a[i],a[j]]=[a[j],a[i]];cards[a[i][0]]+=a[i][1];}
  if(cards[trump].length<(partnerOpener?5:3))continue;
  const text=[...SUITS].map(s=>cards[s]).join('.');
  const candidate=readHand(text);
  if(!candidate)continue;
  if(partnerOpener){if(candidate.points<11||candidate.points>21)continue;}
  else {
   const f=fitEvaluation(text,trump,5);if(!f||f.hld<16)continue;
   if(partnerSide!=='C'&&partnerSide&&cards[partnerSide].length<4)continue;
   if(partnerSide==='C'&&cards.C.length<2)continue;
  }
  if(partnerOpener&&partnerSide&&partnerSide!==trump&&cards[partnerSide].length<4)continue;
  if(partnerControls.some(s=>!/[AK]/.test(cards[s])&&cards[s].length>1))continue;
  const k=countKeycards(text,trump).keycards;
  if(!decoded.counts.includes(k)||ownKeys+k>5)continue;
  counts[k]++;accepted++;
 }
 const best=decoded.counts.reduce((a,b)=>counts[a]>=counts[b]?a:b);
 const confidence=accepted?counts[best]/accepted:0;
 return {counts,accepted,best,confidence,selected:accepted>=24&&confidence>=0.97?best:null};
}
// Exact canonical view of public 2/1 delayed fit and Blackwood.
// Keep who opens, who fits, who asks, and every response. Collapse side
// controls in the model view ONLY, because native GIB tends to forget the
// agreed trump after them. No additional inference: caller selects this
// view before invoking the model. Never project an auction with competition.
export function delayedFitKeycardView({dealer,seat,history}={}){
 const a=cleanAuction(dealer,seat,history);if(!a)return null;
 const b=a.bids,c=a.calls;
 const f=/^1([HS]) 2([CDHS]) ([23][CDHS]|[23]NT) 3([HS])$/.exec(c.slice(0,4).join(' '));
 if(!f||f[1]!==f[4]||f[2]===f[1])return null;
 const m=f[1],idx=c.indexOf('4NT',4);if(idx<4)return null;
 if(!c.slice(4,idx).every(x=>/^[34][CDHS]$/.test(x)))return null;
 const fitIndex=a.history.findIndex((x,i)=>x===b[3]);
 // objects in bids and accepted history are shared by cleanAuction.
 if(fitIndex<0)return null;
 let v=a.history.slice(0,fitIndex+1).map(x=>({...x}));
 const append=(call,actor)=>{if(currentTurnSeat(dealer,v)!==actor||!isCallLegal(v,call,actor))return false;v.push({seat:actor,call});return true;};
 const pass=()=>append('PASS',currentTurnSeat(dealer,v));
 if(!pass())return null;
 if(currentTurnSeat(dealer,v)!==b[idx].seat){
  const opener=b[0].seat;
  if(b[idx].seat!==b[1].seat||!append('4'+m,opener)||!pass())return null;
 }
 for(let i=idx;i<b.length;i++){if(!append(b[i].call,b[i].seat)||!pass())return null;}
 if(currentTurnSeat(dealer,v)!==seat||isAuctionOver(v))return null;
 return {history:v,trump:m,afterAnswer:c.length>idx+1,asker:b[idx].seat,answerer:b[idx+1]?.seat};
}
function delayedFitProjectedGuard(q,h,a,result){
 const view=delayedFitKeycardView(q);if(!view)return null;
 const last=a.calls.at(-1),m=view.trump;
 if(last==='4NT'&&view.asker!==q.seat){
  const k=countKeycards(q.hand,m),call=encodeRKCB3041(k.keycards,k.queen);
  return call?result(call,'projected-delayed-rkcb-3041',{continuation:'projected-delayed-rkcb',trump:m}):null;
 }
 if(/^5[CDHS]$/.test(last)&&q.seat===view.asker&&a.calls.at(-2)==='4NT'){
  const info=interpretRKCB3041(q.hand,m,last);
  if(info&&Math.max(...info.possibleCombined)<=3)return result('5'+m,'projected-delayed-rkcb-two-missing',info);
  // Otherwise let the native model use the canonical agreed-trump history.
  // Never claim that queen/king asks are fully standardized at this point.
 }
 return null;
}
function delayedSlamControlDecision(q,h,a,result){
 const b=a.bids,c=a.calls,L=s=>h.cards[s].length,p=h.points;
 const fit=/^1([HS]) 2([CDHS]) ([23][CDHS]|[23]NT) 3([HS])$/.exec(c.slice(0,4).join(' '));
 if(!fit||fit[1]!==fit[4]||fit[2]===fit[1]||b.length<4||b[1].seat!==b[3].seat)return null;
 const m=fit[1],opener=b[0].seat===q.seat,f=fitEvaluation(q.hand,m,opener?3:5);
 if(!f||L(m)<(opener?5:3))return null;
 const tail=c.slice(4),ownControl=s=>/[AK]/.test(h.cards[s])||L(s)<=1;
 const order=['C','D','H','S'],isSide=x=>/^[34][CDHS]$/.test(x)&&x.at(-1)!==m;
 const key=countKeycards(q.hand,m);
 const canControl=s=>!opener||s!==fit[2] ? ownControl(s):/[AK]/.test(h.cards[s]);
 // In opener's partner's suit require honor control, not shortness.
 const known=new Set(tail.filter(isSide).map(x=>x.at(-1)));
 const allControlled=order.filter(s=>s!==m).every(s=>canControl(s)||known.has(s));
 const bestControl=()=>['3S','4C','4D','4H'].find(call=>call.at(-1)!==m&&!known.has(call.at(-1))&&canControl(call.at(-1))&&isCallLegal(a.history,call,q.seat));
 if(tail.includes('4NT')){
  const ix=tail.indexOf('4NT');
  if(!tail.slice(0,ix).every(isSide))return null;
  if(ix===tail.length-1){
   const call=encodeRKCB3041(key.keycards,key.queen);
   return call?result(call,'delayed-slam-keycards-3041',{continuation:'delayed-slam-keys',trump:m}):null;
  }
  if(ix===tail.length-2&&/^5[CDHS]$/.test(tail.at(-1))&&b.at(-2)?.seat===q.seat){
   const info=interpretRKCB3041(q.hand,m,tail.at(-1));
   if(!info)return null;
   let min=Math.min(...info.possibleCombined),max=Math.max(...info.possibleCombined);
   const answerer=b.at(-1)?.seat;
   let belief=null;
   if(q.delayedSlamInference&&min!==max){
    const partnerControls=b.slice(4,-2).filter(x=>x.seat===answerer&&isSide(x.call)).map(x=>x.call.at(-1));
    const replySide=opener?fit[2]:((/^[23][CDHS]$/.test(fit[3])&&fit[3].at(-1)!==m)?fit[3].at(-1):null);
    belief=inferDelayedKeycardCount({hand:q.hand,trump:m,reply:tail.at(-1),partnerOpener:!opener,partnerSide:replySide,partnerControls});
    if(belief?.selected!==null&&belief?.selected!==undefined)min=max=key.keycards+belief.selected;
   }
   if(max<=3)return result('5'+m,'delayed-slam-signoff-keys',{trump:m,belief});
   if(min>=4&&info.queenKnown&&allControlled)return result('6'+m,'delayed-slam-safe-six',{trump:m,belief});
   // No unsupported queen ask or ambiguous 0/3 / 1/4 conversion.
   if(nativeCallSafe(q.nativeCall,m,info,allControlled))return result(q.nativeCall,'delayed-slam-native-equivalent',{trump:m});
   return null;
  }
  if(tail.at(-1)==='5'+m||tail.at(-1)==='6'+m)return result('PASS','delayed-slam-terminal',{terminal:true,trump:m});
  return null;
 }
 if(tail.at(-1)==='4'+m){
  if(opener||f.hld<=18)return result('PASS','delayed-slam-game-stop',{terminal:true,trump:m});
  return null;
 }
 if(!tail.every(isSide))return null;
 const strength=opener?(f.hld>=16||p>=16):(q.delayedSlamInference&&tail.length>0?f.hld>=16:f.hld>=18);
 if(!strength)return result('4'+m,'delayed-slam-minimum-game',{terminal:true,trump:m});
 if(allControlled&&key.keycards>=2&&(f.hld>=18||p>=16))return result('4NT','delayed-slam-blackwood',{continuation:'delayed-slam-keys',trump:m});
 const control=bestControl();
 if(control)return result(control,'delayed-slam-control',{continuation:'delayed-slam-controls',trump:m});
 return result('4'+m,'delayed-slam-no-control-game',{terminal:true,trump:m});
}
function nativeCallSafe(call,m,info,controlled){
 if(call==='5'+m)return true;
 return call==='6'+m&&controlled&&Math.min(...info.possibleCombined)>=4&&info.queenKnown;
}
export function experimentalSefDecision({dealer,seat,history,hand,nativeCall,openingJudgment,userAgreementV13,completionStops,limitCalibration,vul,limitNaturalChoices,limitChoiceRefinement,limitSecondFitJudgment,limitNTPolicy,delayedSlamControls,twoHeartLimit,delayedSlamInference,delayedSlamProjection,minorGameNT,minorGameMissingPolicy}={}){
 const h=readHand(hand),a=cleanAuction(dealer,seat,history);if(!h||!a)return null;
 const c=a.calls.join(' '),p=h.points,L=s=>h.cards[s].length;
 const qualityMinor=['C','D'].find(m=>L(m)>=5&&(/[AK]/.test(h.cards[m])||(/Q/.test(h.cards[m])&&/J/.test(h.cards[m]))));
 const hl=p+(qualityMinor?Math.max(0,L(qualityMinor)-4):0);
 const upgradedMinorInvite=!!qualityMinor&&L(qualityMinor)>=6&&p<=7&&hl>=8&&hl<=9;
 const ntInvite=L('H')<4&&L('S')<4&&!(L('C')>=5&&L('D')>=5)&&((p>=8&&p<=9&&Math.max(L('C'),L('D'))<=5)||upgradedMinorInvite);
 const passedBeforeOpening=a.history.slice(0,a.history.findIndex(x=>x.call!=='PASS')).some(x=>x.seat===seat);
 const result=(call,rule,details={})=>isCallLegal(a.history,call,seat)?{call,rule,details}:null;
 if(delayedSlamProjection){const guard=delayedFitProjectedGuard({dealer,seat,history,hand,nativeCall},h,a,result);if(guard)return guard;}
 if(delayedSlamControls){const continuation=delayedSlamControlDecision({hand,seat,nativeCall,delayedSlamInference},h,a,result);if(continuation)return continuation;}

 // Finish only unambiguous French game sign-offs. Do not leave a raw
 // native continuation after a Double Stayman response that means
 // something else in GIB, and do not reopen weak delayed-fit games.
 if(completionStops){
  const ds=/^1NT 3C 3([HS]) (3NT|4[HS])$/.exec(c);
  if(ds&&p>=15&&p<=17&&L(ds[1])===5&&(ds[2]==='3NT'||ds[2]==='4'+ds[1]))
   return result('PASS','double-stayman-opener-stop',{terminal:true});
  const crossed=/^1NT 3C 3D 3([HS]) (3NT|4[HS])$/.exec(c);
  if(crossed&&p>=10&&p<=12&&L(crossed[1]==='H'?'S':'H')===4&&(crossed[2]==='3NT'||crossed[2]==='4'+(crossed[1]==='H'?'S':'H')))
   return result('PASS','double-stayman-responder-stop',{terminal:true});
  const delayedGame=/^1([HS]) ([12])([CDHS]) ([12][CDHS]|[123]NT) 4([HS])$/.exec(c);
  if(delayedGame&&delayedGame[1]===delayedGame[5]&&delayedGame[1]!==delayedGame[3]&&a.bids[0]?.seat===seat){
   const m=delayedGame[1],f=fitEvaluation(hand,m,3);
   // Normal 1NT rebid after 1/1 is 12–14 regular; a 4M delayed
   // fit indicates a game hand, not a continuation forcing to slam.
   const minRegular=delayedGame[2]==='1'&&delayedGame[4]==='1NT'&&p>=12&&p<=14&&['4333','4432','5332'].includes(h.shape);
   const clearMinimum=f&&f.hld<=15&&p<=14&&L(m)===5&&[...SUITS].every(s=>L(s)>0);
   if(minRegular||clearMinimum)return result('PASS','major-delayed-game-stop',{terminal:true,trump:m});
  }
 }
 const trump=agreedTrumpRKCB(a.calls);
 if(trump){
  const k=countKeycards(hand,trump),call=encodeRKCB3041(k.keycards,k.queen);
  return call?result(call,'rkcb-3041',{trump,...k,continuation:'rkcb-3041'}):null;
 }
 if(/^5[CDHS]$/.test(a.calls.at(-1)||'')){
  const agreed=agreedTrumpRKCB(a.calls.slice(0,-1));
  if(agreed&&a.bids.at(-2)?.seat===seat){
   const info=interpretRKCB3041(hand,agreed,a.calls.at(-1));
   // With two or more missing keys in every feasible interpretation, slam
   // cannot be justified through this Blackwood. Do not pass an artificial
   // response; sign off in the agreed trump if that call is still legal.
   if(info&&Math.max(...info.possibleCombined)<=3)return result('5'+agreed,'rkcb-insufficient-keys-signoff',info);
  }
 }
 // Confirmed minor Texas: separate initial weak hand, opener's positive/neutral
 // modulation, and weak responder's required return to the minor or pass.
 const weakMinor=['C','D'].find(m=>p<=7&&L(m)>=6&&L('H')<4&&L('S')<4&&L(m==='C'?'D':'C')<5);
 if(c==='1NT'&&weakMinor){
  // The natural 3NT game call has the same meaning in both profiles.
  // Don't downgrade a running, very long minor simply because HCP <= 7.
  if(nativeCall==='3NT'||(/^5[CD]$/.test(nativeCall||'')&&nativeCall.endsWith(weakMinor)))return null;
  if(upgradedMinorInvite&&nativeCall==='2C')return result('2C','stayman-length-adjusted-invitation',{trump:weakMinor,continuation:'stayman-invitation'});
  return result(weakMinor==='C'?'2S':'2NT','weak-minor-transfer',{trump:weakMinor,continuation:'minor-transfer'});
 }
 if(c==='1NT 2S'||c==='1NT 2NT'){
  const m=c.endsWith('2S')?'C':'D',positive=minorTransferPositive(hand,m);
  const call=m==='C'?(positive?'2NT':'3C'):(positive?'3C':'3D');
  return result(call,'minor-transfer-modulation',{trump:m,positive,continuation:'minor-transfer'});
 }
 if(weakMinor&&c===('1NT '+(weakMinor==='C'?'2S 2NT':'2NT 3C')))return result('3'+weakMinor,'minor-transfer-weak-rectify',{trump:weakMinor});
 if(weakMinor&&c===('1NT '+(weakMinor==='C'?'2S 3C':'2NT 3D')))return result('PASS','minor-transfer-weak-pass',{trump:weakMinor});
 // Responder's return to the minor after the positive intermediate step is
 // a sign-off. The opener must stop, not treat it as a new GIB natural suit.
 if(c==='1NT 2S 2NT 3C'||c==='1NT 2NT 3C 3D')return result('PASS','minor-transfer-opener-stop',{trump:c.at(-1)});

 if(c==='1NT 2C 2NT'&&(p===8||upgradedMinorInvite)&&ntInvite)return result('PASS','stayman-both-minimum-invitation-stop');
 if(c==='1NT 2C 3C'&&ntInvite)return result('3NT','stayman-both-maximum-invitation-game');
 if((c==='1NT 2C 2NT'||c==='1NT 2C 3C')&&p>=8&&p<=14){
  const majors=['H','S'].filter(m=>L(m)>=4).sort((a,b)=>L(b)-L(a)||[...h.cards[b]].reduce((n,r)=>n+({A:4,K:3,Q:2,J:1}[r]||0),0)-[...h.cards[a]].reduce((n,r)=>n+({A:4,K:3,Q:2,J:1}[r]||0),0));
  if(majors.length){const level=c.endsWith('2NT')&&p<=9?3:4;return result(level+majors[0],level===3?'stayman-both-fit-invite':'stayman-both-fit-game',{trump:majors[0],...(level===3?{continuation:'stayman-both-fit'}:{})});}
 }
 if(/^1NT 2C (2NT|3C) (4[HS]|3NT)$/.test(c)&&L('H')===4&&L('S')===4&&p>=15&&p<=17)
  return result('PASS','stayman-both-game-stop');

 if(/^1NT 2C 2[HSD]$/.test(c)&&ntInvite)return result('2NT','stayman-invitation-rebid',{continuation:'nt-invitation'});
 if(/^1NT 2C 2[HSD] 2NT$/.test(c)&&p===15&&nativeCall!=='3NT')return result('PASS','nt-invitation-decline');
 if(/^1NT 2C 2[HSD] 2NT$/.test(c)&&p===17)return result('3NT','nt-invitation-accept');
 // The two orientations of chassé-croisé use the opposite four-card major.
 if(c==='1NT 2C 2D'&&p>=10&&p<=15&&((L('S')===5&&L('H')===4)||(L('H')===5&&L('S')===4)))return result(L('S')===5?'3H':'3S','chasse-croise',{continuation:'chasse-croise'});
 if(/^1NT 2C 2D 3[HS]$/.test(c)&&p>=15&&p<=17&&L('H')<4&&L('S')<4){
  const major=c.endsWith('H')?'S':'H';return result(L(major)>=3?'4'+major:'3NT','chasse-croise-accept',{trump:major,fit:L(major)>=3});
 }
 // Select the inquiry only in clear game-going regular hands with a
 // potential fit opposite a five-card major, leaving 4-4 majors to ordinary Stayman.
 if(c==='1NT'&&p>=10&&p<=15&&['4333','4432'].includes(h.shape)&&L('H')>=3&&L('S')>=3&&!(L('H')===4&&L('S')===4)&&!(h.shape==='4333'&&L('H')===3&&L('S')===3&&nativeCall==='3NT'))
  return result('3C','double-stayman-start',{continuation:'double-stayman'});
 // Double Stayman: exact response to a 5-card-major inquiry, then crossed
 // four-card response after denial and fit/no-fit conclusion (game zone).
 if(c==='1NT 3C'&&p>=15&&p<=17){
  const major=['H','S'].filter(m=>L(m)===5);
  if(major.length<=1)return result(major.length?'3'+major[0]:'3D','double-stayman-response',{continuation:'double-stayman'});
 }
 if(c==='1NT 3C 3D'&&p>=10&&p<=15&&Math.max(L('H'),L('S'))<=4){
  if(L('S')===4&&L('H')<4)return result('3H','double-stayman-cross',{continuation:'double-stayman'});
  if(L('H')===4&&L('S')<4)return result('3S','double-stayman-cross',{continuation:'double-stayman'});
  if(L('H')<4&&L('S')<4&&['4333','4432'].includes(h.shape))return result('3NT','double-stayman-no-four');
 }
 if(/^1NT 3C 3D 3[HS]$/.test(c)&&p>=15&&p<=17&&Math.max(L('H'),L('S'))<5){
  const major=c.endsWith('H')?'S':'H';const keepNT=userAgreementV13&&nativeCall==='3NT'&&['4333','4432','5332'].includes(h.shape);return result(L(major)===4&&!keepNT?'4'+major:'3NT','double-stayman-fit',{trump:major,keepNT});
 }
 if(/^1NT 3C 3[HS]$/.test(c)&&p>=10&&p<=15&&['4333','4432','5332'].includes(h.shape)){
  const m=c.slice(-1);const keepNT=userAgreementV13&&nativeCall==='3NT'&&['4333','4432'].includes(h.shape);return result(L(m)>=3&&!keepNT?'4'+m:'3NT','double-stayman-five',{trump:m,keepNT});
 }
 // Only a natural game proposal after the confirmed 5-5 GF;
 // no invented control meanings or forced minor-suit game when a stopper is missing.
 // Research game selection only: known 5-5 minors, no major fit asserted.
 // Do not invent 3M stopper enquiries or 4m control agreements.
 if(minorGameMissingPolicy){
  const stop=t=>h.cards[t].includes('A')||(L(t)>=2&&h.cards[t].includes('K'))||(L(t)>=3&&h.cards[t].includes('Q'));
  if(c==='1NT 3D'&&a.bids[0]?.seat===seat&&p>=15&&p<=17&&['4333','4432','5332'].includes(h.shape)&&!(stop('H')&&stop('S'))&&Math.max(L('C'),L('D'))>=3){
   if(minorGameMissingPolicy==='project'&&nativeCall==='3NT')return result('3NT','minor-game-projected-nt',{continuation:'minor-game-nt'});
   const minor=['C','D'].sort((x,y)=>L(y)-L(x)||[...h.cards[y]].reduce((n,r)=>n+({A:4,K:3,Q:2,J:1}[r]||0),0)-[...h.cards[x]].reduce((n,r)=>n+({A:4,K:3,Q:2,J:1}[r]||0),0))[0];
   const m=minorGameMissingPolicy==='project'&&/^5[CD]$/.test(nativeCall||'')&&L(nativeCall.at(-1))>=3?nativeCall.at(-1):minor;
   return result('5'+m,'minor-game-natural-game',{trump:m,continuation:'minor-game-signoff'});
  }
  const game=/^1NT 3D 5([CD])$/.exec(c);
  if(game&&a.bids[1]?.seat===seat&&L('C')>=5&&L('D')>=5&&p>=10){
   if(p>=13&&nativeCall==='6'+game[1])return result(nativeCall,'minor-game-native-slam',{terminal:true,trump:game[1]});
   if(p<=12||nativeCall==='PASS'||/^[567][HS]$/.test(nativeCall||''))return result('PASS','minor-game-stop',{terminal:true,trump:game[1]});
  }
 }
 if(minorGameNT){
  const stopper=t=>h.cards[t].includes('A')||(L(t)>=2&&h.cards[t].includes('K'))||(L(t)>=3&&h.cards[t].includes('Q'));
  if(c==='1NT 3D'&&a.bids[0]?.seat===seat&&p>=15&&p<=17&&['4333','4432','5332'].includes(h.shape)&&stopper('H')&&stopper('S')&&Math.max(L('C'),L('D'))>=3)
   return result('3NT','minor-game-natural-nt-proposal',{continuation:'minor-game-nt'});
  if(c==='1NT 3D 3NT'&&a.bids[1]?.seat===seat&&p>=10&&p<=11&&L('C')===5&&L('D')===5&&nativeCall!=='4NT'&&!/^[56][CD]$/.test(nativeCall||''))
   return result('PASS','minor-game-accept-nt-minimum',{terminal:true});
 }
 // 3D is a game-forcing 5-5 minor hand, not a substitute for weak Texas.
 if(c==='1NT'&&p>=10&&L('C')>=5&&L('D')>=5)return result('3D','game-forcing-minors',{continuation:'game-forcing-minors'});
 const firstMajor=/^1([HS])$/.exec(c);
 if(firstMajor){
  const m=firstMajor[1],f=majorSupportClass(hand,m);
  // Preserve passed-hand Drury: distinguish the actual opening seat and our prior pass.
  if(f&&!passedBeforeOpening){
   // User confirmed direct SEF splinters: preserve the native equivalent
   // with four+ trumps, a singleton/void in the named side suit, 13–15 HLD.
   // No artificial conversion of an ambiguous native jump.
   if(userAgreementV13&&f.trumps>=4&&f.hld>=13&&f.hld<=15&&((m==='H'&&nativeCall==='3S')||/^4[CD]$/.test(nativeCall||'')||(m==='S'&&nativeCall==='4H'))&&L(nativeCall.at(-1))<=1)
    return result(nativeCall,'major-splinter-equivalent',{...f,trump:m,shortness:nativeCall.at(-1)});
   if(f.call)return result(f.call,'major-limit-support',{...f,trump:m,continuation:'major-limit-support'});
   // For game-forcing support use only an available natural new suit >=4.
   // Where a balanced hand has no such suit, mark the classification, not a fake bid.
   if(f.kind==='forcing-game'){
    const other=[...SUITS].filter(x=>x!==m&&L(x)>=4).sort((a,b)=>L(b)-L(a)||'SHDC'.indexOf(a)-'SHDC'.indexOf(b));
    if(other.length){const natural=/^[12][CDHS]$/.test(nativeCall||'')&&other.includes(nativeCall.slice(-1))&&isCallLegal(a.history,nativeCall,seat);const suit=natural?nativeCall.slice(-1):other[0],call=natural?nativeCall:(m==='H'&&suit==='S'?'1':'2')+suit;return result(call,'major-forcing-change',{...f,trump:m,continuation:'major-delayed-fit'});}
    // The target profile explicitly allows 2C d'attente, even on a doubleton,
    // with an adequate game-forcing hand and no genuine natural new suit.
    if(L('C')>=2)return result('2C','major-forcing-catchall',{...f,trump:m,continuation:'major-delayed-fit',catchall:true});
   }
  }
 }
 // Standard limited 2NT: known partner three trumps, not Jacoby.
 const limit=/^1([HS]) (2NT|3[HS])$/.exec(c);
 if(limit&&(limit[2]==='2NT'||limit[2]==='3'+limit[1])&&L(limit[1])>=5){
  const m=limit[1],f=fitEvaluation(hand,m,limit[2]==='2NT'?3:4);
  if(limitNaturalChoices&&limit[2]==='2NT'&&f){
   // GC explicitly confirmed 1S-2NT-3H = four+ hearts, forcing
   // game, not a short-suit slam try. Only enter with game values.
   const ownVul=vul==='All'||vul==='Both'||vul===('NS'.includes(seat)?'NS':'EW');
   const gameValues=f.hld>=16||(limitCalibration&&f.hld===15&&ownVul);
   if(m==='S'&&L('H')>=4&&gameValues&&(!limitSecondFitJudgment||L('S')===5)&&(!limitChoiceRefinement||(f.hld>=16&&(L('H')>=5||/[AKQ]/.test(h.cards.H)))))
    return result('3H','major-limit-natural-hearts',{...f,continuation:'limit-natural-hearts'});
   // GC confirmed natural 3NT proposition on 5332, typically 18–19.
   // Preserve the model's natural choice in that range and do not
   // convert a real 4NT slam enquiry into a notrump game.
   const stopper=s=>h.cards[s].includes('A')||(L(s)>=2&&h.cards[s].includes('K'))||(L(s)>=3&&h.cards[s].includes('Q'));
   const sideStopped=[...SUITS].filter(t=>t!==m).every(stopper);
   const weakTrump=[...h.cards[m]].filter(r=>'AKQ'.includes(r)).length<=1;
   // Separate the V20 heart-fit experiment from notrump selection. The
   // selective trial proposes NT only with a real natural native choice or
   // independent hand-based criteria: not simply all strong regular hands.
   const proposeNT=limitNTPolicy==='native-only'?nativeCall==='3NT':
     limitNTPolicy==='selective'?(nativeCall==='3NT'||(p===18&&sideStopped&&weakTrump)):
     (limitChoiceRefinement?p>=18||nativeCall==='3NT':nativeCall==='3NT'||(p>=18&&sideStopped&&weakTrump&&nativeCall!=='4NT'));
   if(h.shape==='5332'&&p>=17&&p<=19&&proposeNT){
    return result('3NT','major-limit-natural-nt-proposal',{...f,continuation:'limit-nt-proposal'});
   }
  }
  // Preregistered 15-HLD calibration: 300 boundary deals, independent
  // 300 boundary holdout; objective duplicate IMP of 4M vs 3M. Only use
  // public fit count, own nominal HLD and actual vulnerability. Restrict
  // to the opening distribution studied; don't overrule other judgments.
  if(limitCalibration&&f?.hld===15&&p>=11&&p<=19&&['H','S'].filter(t=>L(t)>=5).length===1&&!(p>=15&&p<=17&&['4333','4432','5332'].includes(h.shape))&&['None','NS','EW','All','Both'].includes(vul)){
   const ownVul=vul==='All'||vul==='Both'||vul===('NS'.includes(seat)?'NS':'EW'),fit=limit[2]==='2NT'?3:4;
   if(fit===3&&ownVul)return result('4'+m,'major-limit-borderline-calibrated-game',{...f,ownVul,fit});
   return result(fit===3?'3'+m:'PASS','major-limit-borderline-calibrated-stop',{...f,ownVul,fit});
  }
  if(f&&f.hld<=14)return result(limit[2]==='2NT'?'3'+m:'PASS','major-limit-decline',f);
  if(f&&f.hld>=16&&f.hld<=19)return result('4'+m,'major-limit-accept',f);
  if(f&&limit[2]==='2NT'&&f.hld>=20){
   const long=[...SUITS].filter(x=>x!==m&&L(x)>=4).sort((a,b)=>L(b)-L(a)||'CDHS'.indexOf(a)-'CDHS'.indexOf(b));
   if(long.length){
    const proposed=/^[34][CDHS]$/.test(nativeCall||'')&&long.includes(nativeCall.slice(-1))?nativeCall:'3'+long[0];
    if(isCallLegal(a.history,proposed,seat))return result(proposed,'major-limit-slam-natural',{...f,trump:m,continuation:'limit-slam-natural'});
   }
  }
  // 15 HLD and strong regular hands without a natural side suit need judgment.

 }
 if(limitNaturalChoices&&c==='1S 2NT 3H'&&majorSupportClass(hand,'S')?.kind==='limit-three'){
  // GC: opener already forces game. A genuine 4-4 heart fit is an
  // attractive second game; without it, return to agreed spades.
  const heartsValue=[...h.cards.H].reduce((n,r)=>n+({A:4,K:3,Q:2,J:1}[r]||0),0);
  const spadesValue=[...h.cards.S].reduce((n,r)=>n+({A:4,K:3,Q:2,J:1}[r]||0),0);
  const heartFit=limitSecondFitJudgment?(L('H')>=5||(L('H')===4&&heartsValue>=3&&spadesValue<=2)):L('H')>=4;
  return result(heartFit?'4H':'4S','major-limit-choose-major',{continuation:'limit-game'});
 }
 if(limitNaturalChoices&&/^1S 2NT 3H 4[HS]$/.test(c)&&a.bids[0]?.seat===seat){
  const f=fitEvaluation(hand,'S',3);if(f&&p<=17&&f.hld<=19)return result('PASS','major-limit-second-fit-game-stop');
 }
 const proposalNT=/^1([HS]) 2NT 3NT$/.exec(c);
 if(limitNaturalChoices&&proposalNT&&majorSupportClass(hand,proposalNT[1])?.kind==='limit-three'){
  const m=proposalNT[1],regular=['4333','4432','5332'].includes(h.shape);
  // A proposal, not a mandatory continuation: flat hands can accept
  // the notrump game while shortness is a reason to return to trump.
  if(regular)return result('PASS','major-limit-accept-nt-proposal');
  return result('4'+m,'major-limit-decline-nt-proposal',{continuation:'limit-game'});
 }
 if(limitNaturalChoices&&/^1([HS]) 2NT 3NT 4\1$/.test(c)&&a.bids[0]?.seat===seat&&p>=17&&p<=19&&h.shape==='5332')
  return result('PASS','major-limit-nt-proposal-game-stop');
 const limitExplore=/^1([HS]) 2NT ([34])([CDHS])$/.exec(c);
 if(limitExplore&&limitExplore[1]!==limitExplore[3]){
  const m=limitExplore[1],f=majorSupportClass(hand,m);
  // Retain known limit. In the clear case of no side fit, return to agreed
  // trump; side fits or control exploration remain explicitly uncovered.
  if(f?.kind==='limit-three'&&L(limitExplore[3])<=2){
   const call='3'+m;return result(isCallLegal(a.history,call,seat)?call:'4'+m,'major-limit-return-trump',{...f,trump:m,continuation:'limit-slam-natural'});
  }
 }
 const minRect=/^1([HS]) 2NT 3\1$/.exec(c);
 if(minRect&&majorSupportClass(hand,minRect[1])?.kind==='limit-three')return result('PASS','major-limit-stop');
 // GC 26/12 02h15: 1H-1S-2H-3H is a two-card limit invitation,
 // not a forcing delayed slam fit. Opening heart repetition shows six.
 if(twoHeartLimit&&c==='1H 1S 2H'&&a.bids[1]?.seat===seat&&L('H')===2){
  const f=fitEvaluation(hand,'H',6);
  if(f&&f.hld>=11&&f.hld<=12)return result('3H','two-heart-limit-invite',{...f,continuation:'two-heart-limit'});
  if(f&&f.hld>=13&&f.hld<=15)return result('4H','two-heart-limit-game',{...f,terminal:true});
 }
 if(twoHeartLimit&&c==='1H 1S 2H 3H'&&a.bids[0]?.seat===seat&&L('H')>=6){
  const f=fitEvaluation(hand,'H',2);
  if(f&&f.hld<=14)return result('PASS','two-heart-limit-decline',f);
  if(f&&f.hld>=16)return result('4H','two-heart-limit-accept',f);
  if(f&&f.hld===15&&['None','NS','EW','All','Both'].includes(vul)){
   const ownV=vul==='All'||vul==='Both'||vul===('NS'.includes(seat)?'NS':'EW');
   return result(ownV?'4H':'PASS','two-heart-limit-boundary',f);
  }
 }
 // Delayed fit follows the prior natural change by this responder. Exact
 // uncontested prefix only; do not turn an opener's natural rebid into a fit.
 const delayed=(completionStops?/^1([HS]) ([12])([CDHS]) ([123][CDHS]|[123]NT)$/:/^1([HS]) ([12])([CDHS]) ([12][CDHS]|[123]NT)$/).exec(c);
 if(delayed&&!passedBeforeOpening&&delayed[3]!==delayed[1]&&a.bids[1].seat===seat){
  const m=delayed[1],f=majorSupportClass(hand,m);
  const genuine=L(delayed[3])>=4,catchall=delayed[2]==='2'&&delayed[3]==='C'&&L('C')>=2&&[...SUITS].every(x=>x===m||L(x)<4);
  if(f?.kind==='forcing-game'&&(genuine||catchall)){
   // At the three level a real second suit fitted by opener is a
   // competing fit, not a forced return to the opening major. Catchall
   // clubs are not a competing fit. Preserve uncertainty in double fits.
   if(completionStops&&delayed[4][0]==='3'&&delayed[4].at(-1)===delayed[3]&&!catchall&&nativeCall!=='3'+m&&nativeCall!=='4'+m)return null;
   let level=f.delayedLevel;
   // 1M-1X-2NT is the documented 18–19 jump. With this additional
   // information, 14+ HLD can justify exploring slam; on a 13-HLD border,
   // keep the native model's 3M invitation when it chooses one.
   const knownStrong=delayed[2]==='1'&&delayed[4]==='2NT';
   if(knownStrong&&(f.hld>=14||(f.hld>=13&&nativeCall==='3'+m)))level=3;
   // Do not call 3H with a strong fit on the specific 1/1 exception.
   // Its strong route is deliberately pending GC's clarification.
   if(twoHeartLimit&&c==='1H 1S 2H'&&level===3)return null;
   return result(level+m,'major-delayed-fit',{...f,trump:m,catchall,knownStrong,continuation:level===3?'slam-interest':'game'});
  }
 }
 if(c==='1NT 2C'&&L('S')===4&&L('H')===4&&h.shape==='4432'&&p>=15&&p<=17)
  return result(p===17?'3C':'2NT','stayman-both-majors',{points:p,continuation:'stayman-both-majors'});
 if(c==='1NT'&&ntInvite&&nativeCall!=='3NT')
  return result('2C','stayman-invitation-without-major',{points:p,continuation:'stayman-invitation'});
 const n=/^1([HS]) 1NT$/.exec(c);
 if(n&&p>=12&&p<=14&&L(n[1])===5&&h.shape==='5332'){
  // Nonforcing permits pass; it does not compel a maximum 14H opener
  // to abandon a constructive rebid in a real side suit.
  if(!(openingJudgment&&p===14&&/^2[CD]$/.test(nativeCall||'')&&L(nativeCall.at(-1))>=3))
   return result('PASS','one-nt-nonforcing-minimum',{points:p});
 }
 const r=/^1[CD] 1([HS]) 1NT$/.exec(c);
 if(r&&p>=11&&p<=12&&L(r[1])===5&&['5422','5332'].includes(h.shape))
  return result('2C','roudi-constant',{points:p,continuation:'roudi'});
 return null;
}
