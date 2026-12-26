// Next-pass research: Roudi / strong openings, not registered in the live or V5 benchmark.
// Reference: FFB first-cycle course, séance 11 and 19; SEF 2024 changes.
// All decisions use only the player's hand and public uncontested history.
import {isCallLegal,isAuctionOver,currentTurnSeat} from './play-rules.mjs';
import {fitEvaluation} from './sef-conventions.mjs';
const suits='SHDC',seats='NESW',ranks='AKQJT98765432';
function parse(hand){
 if(typeof hand!=='string')return null;const arr=hand.split('.');if(arr.length!==4)return null;
 const h={},all=[];
 for(let i=0;i<4;i++){const cards=arr[i].toUpperCase().replace(/10/g,'T').replace(/^[-—]$/,'');if([...cards].some(r=>!ranks.includes(r))||new Set(cards).size!==cards.length)return null;h[suits[i]]=cards;all.push(...cards);}
 if(all.length!==13)return null;
 const points=all.reduce((a,r)=>a+({A:4,K:3,Q:2,J:1}[r]||0),0),shape=Object.values(h).map(x=>x.length).sort((a,b)=>b-a).join('');
 const length=Object.values(h).reduce((n,c)=>n+(/[AK]/.test(c)||(/Q/.test(c)&&/J/.test(c))?Math.max(0,c.length-4):0),0);
 return {h,points,hl:points+length,shape,aces:[...suits].filter(s=>h[s].includes('A')),kings:[...suits].filter(s=>h[s].includes('K'))};
}
function sequence(q){
 if(!q||!seats.includes(q.seat)||q.seat.length!==1||!seats.includes(q.dealer)||q.dealer.length!==1||!Array.isArray(q.history))return null;
 const hist=[];for(const x of q.history){if(!x||!x.call||!/^(PASS|[1-7](C|D|H|S|NT))$/.test(x.call)||currentTurnSeat(q.dealer,hist)!==x.seat||!isCallLegal(hist,x.call,x.seat))return null;if(x.call!=='PASS'&&('NS'.includes(x.seat)!=='NS'.includes(q.seat)))return null;hist.push(x);}
 if(isAuctionOver(hist)||currentTurnSeat(q.dealer,hist)!==q.seat)return null;
 return hist.filter(x=>x.call!=='PASS').map(x=>x.call).join(' ');
}
const choice=(q,call,rule,details={})=>isCallLegal(q.history,call,q.seat)?{call,rule,details}:null;
export function roudiDecision(q){
 const p=parse(q?.hand),seq=sequence(q);if(!p||seq===null)return null;
 const L=s=>p.h[s].length,regular=['4333','4432','5332'].includes(p.shape);
 const fit13=q.roudiRefinement||q.roudiPolicy==='fit13';
 const sixInvite=q.roudiRefinement||q.roudiPolicy==='six';
 const otherMajor=q.roudiRefinement||q.roudiPolicy==='other';
 const nt13=q.roudiRefinement||q.roudiPolicy==='nt13';
 // Natural weak return to diamonds: retain Creole's actual 2D decision
 // only when the hand fits the natural target meaning, then stop opposite.
 // Do not infer this equivalence in competition or upgrade a weak reply.
 if(q.roudiNaturalDiamond){
  const weak=/^1([CD]) 1([HS]) 1NT$/.exec(seq);
  if(weak&&L(weak[2])===4&&L('D')>=5&&p.hl>=5&&p.hl<=10&&q.nativeCall==='2D')return choice(q,'2D','roudi-natural-diamond-equivalent',{continuation:'natural-diamond-stop'});
  const stop=/^1[CD] 1[HS] 1NT 2D$/.exec(seq);
  if(stop&&regular&&p.points>=12&&p.points<=14)return choice(q,'PASS','roudi-natural-diamond-stop',{terminal:true});
 }
 const r=/^1[CD] 1([HS]) 1NT(?: (2C)(?: (2[HSD]))?)?$/.exec(seq);
 if(r){
  const m=r[1],other=m==='H'?'S':'H',weakClubs=L(m)===4&&L('C')>=6&&p.hl>=5&&p.hl<=10;
  if(!r[2]){
   if(weakClubs||(L(m)===5&&p.hl>=11)||(L(m)===6&&p.hl>=11&&p.hl<=12))
    return choice(q,'2C','roudi-start',{continuation:'roudi'});
  }else if(!r[3]){
   // 3 replies, irrespective of the opening minor, on a legitimate 12–14H rebid.
   if(p.points<12||p.points>14)return null;
   if(L(m)===2)return choice(q,'2D','roudi-no-fit',{continuation:'roudi'});
   if(L(m)===3){
    const beautiful13=p.points===13&&(q.roudiPolicy==='fit13cal'?fitEvaluation(q.hand,m,5)?.hld>=14:fit13&&[...p.h[m]].filter(r=>'AKQJ'.includes(r)).length>=2);
    return choice(q,p.points===14||beautiful13?'2S':'2H','roudi-three-fit',{continuation:'roudi'});
   }
  }else{
   if(weakClubs)return choice(q,'3C','roudi-weak-club-stop');
   if(L(m)<5)return null;
   const reply=r[3],fit=fitEvaluation(q.hand,m,reply==='2D'?2:3);
   if(reply==='2D'){
    if(L(m)===6&&p.hl<=12)return choice(q,(sixInvite?'2':'3')+m,'roudi-six-invite',{continuation:'roudi-invite'});
    if(L(m)===5&&p.hl>=11&&p.hl<=12&&L(other)===4&&(!otherMajor||m==='S'))return choice(q,'2'+other,'roudi-other-major-invite',{continuation:'roudi-invite'});
    if(otherMajor&&L(m)===5&&p.hl>=13&&p.hl<=15&&L(other)===4)return choice(q,(m==='H'?'2S':'3H'),'roudi-other-major-game-force',{continuation:'roudi-game'});
    if(L(m)===5&&p.hl>=11&&p.hl<=12&&regular)return choice(q,'2NT','roudi-nt-invite',{continuation:'roudi-invite'});
    if(L(m)===5&&p.hl>=13&&p.hl<=15&&regular)return choice(q,'3NT','roudi-nt-game');
    if(L(m)>=6&&fit&&fit.hld>=13&&fit.hld<=15)return choice(q,'4'+m,'roudi-six-game');
   }else if(fit){
    if(fit.hld>=13&&fit.hld<=15)return choice(q,'4'+m,'roudi-fit-game');
    if(reply==='2H'&&fit.hld<=12)return choice(q,m==='H'?'PASS':'2S','roudi-minimum-stop');
    if(reply==='2S'&&fit.hld>=11&&fit.hld<=12)return choice(q,'4'+m,'roudi-maximum-game');
   }
  }
 }
 if(/^1[CD] 1[HS] 1NT 2C 2[HSD] 3C$/.test(seq))return choice(q,'PASS','roudi-opener-obey-club-stop');
 if(/^1[CD] 1[HS] 1NT 2C 2[HSD] (3NT|4[HS])$/.test(seq)&&p.points>=12&&p.points<=14)return choice(q,'PASS','roudi-opener-game-stop');
 if(/^1[CD] 1[HS] 1NT 2C 2D 2NT$/.test(seq)){
  if(p.points===12)return choice(q,'PASS','roudi-nt-decline');
  if(p.points===14)return choice(q,'3NT','roudi-nt-accept');
  if(nt13&&p.points===13)return choice(q,p.hl>=14?'3NT':'PASS','roudi-nt-13-judgment');
 }
 const six=(sixInvite?/^1[CD] 1([HS]) 1NT 2C 2D 2([HS])$/:/^1[CD] 1([HS]) 1NT 2C 2D 3([HS])$/).exec(seq);
 if(six&&six[1]===six[2]&&L(six[1])===2){
  if(p.points===12)return choice(q,'PASS','roudi-six-decline');
  if(p.points===14)return choice(q,'4'+six[1],'roudi-six-accept');
  if(sixInvite&&p.points===13){const f=fitEvaluation(q.hand,six[1],6);return choice(q,f?.hld>=15?'4'+six[1]:'PASS','roudi-six-13-judgment');}
 }
 if(otherMajor&&/^1[CD] 1S 1NT 2C 2D 2H$/.test(seq)&&p.points>=12&&p.points<=14){
  // At the two level this is an invitation. Four hearts are possible
  // with some 1NT-rebid treatments; if actual fit, evaluate it explicitly.
  if(L('H')>=4)return choice(q,p.points===14?'4H':'PASS','roudi-other-major-invite-choice');
  return choice(q,p.points===14?'3NT':'2NT','roudi-other-major-invite-nt');
 }
 if(otherMajor&&/^1[CD] 1H 1NT 2C 2D 2S$/.test(seq)&&p.points>=12&&p.points<=14)return choice(q,'3NT','roudi-fm-other-major-nt');
 if(otherMajor&&/^1[CD] 1S 1NT 2C 2D 3H$/.test(seq)&&p.points>=12&&p.points<=14)return choice(q,L('H')>=4?'4H':'3NT','roudi-fm-other-major-choice');
 if(otherMajor&&/^1[CD] 1S 1NT 2C 2D 2H 2NT$/.test(seq)&&p.hl<=12)return choice(q,'PASS','roudi-other-major-invite-stop');
 
 return null;
}
export function strongOpeningClassification(hand){
 const p=parse(hand);if(!p)return null;
 const L=s=>p.h[s].length,balanced=['4333','4432','5332'].includes(p.shape);
 // Only unequivocal strength zones. Playing-trick-based opening judgments are
 // deliberately unclassified where the number/quality of tricks is uncertain.
 if(balanced&&p.points>=20&&p.points<=21)return {kind:'20-21-regular',call:'2NT'};
 if(balanced&&p.points>=22&&p.points<=23)return {kind:'22-23-regular',call:'2C'};
 if(p.points>=24||(!balanced&&p.hl>=24&&p.points>=22&&p.aces.length>=2))return {kind:'game-forcing',call:'2D'};
 if(!balanced&&p.points>=22&&p.hl<=23&&[...suits].some(s=>L(s)>=5&&/[AK]/.test(p.h[s])))return {kind:'strong-indeterminate',call:'2C'};
 return null;
}
// Both response schemes are made explicit. The caller must select one.
// No default based on a guess about the user's 2-ace convention.
export function strongAceResponse(hand,twoAcesScheme){
 const p=parse(hand);if(!p)return null;
 if(!p.aces.length)return p.points>=8||p.kings.length>=2?'2NT':'2H';
 if(p.aces.length===1)return 'HS'.includes(p.aces[0])?'2S':'3'+p.aces[0];
 if(p.aces.length===3)return '4NT';
 if(p.aces.length===2){
  if(twoAcesScheme==='simple-3NT')return '3NT';
  if(twoAcesScheme==='color-rank'){
   const a=p.aces.join('');
   if(['HD','SC'].includes(a))return '3H';
   if(['SH','DC'].includes(a))return '3S';
   return '3NT';
  }
 }
 return null; // four aces and an unset two-ace style remain explicit unsupported cases.
}
export function strongOpeningDecision(q,{twoAcesScheme}={}){
 const p=parse(q?.hand),seq=sequence(q);if(!p||seq===null)return null;
 if(seq===''){
  const f=strongOpeningClassification(q.hand);
  if(f)return choice(q,f.call,'strong-opening-'+f.kind,f.call==='2NT'?{}:{continuation:'strong-opening'});
  // Conservative candidate: a 6-card weak diamond cannot open natural 2D.
  if(q.nativeCall==='2D'&&p.points<=10&&p.h.D.length===6&&Math.max(p.h.S.length,p.h.H.length)<4){
   // Optional research judgment, never a new SEF agreement: a quality six
   // may support a 3D preempt in favorable vulnerability / third seat.
   // Requires vulnerability explicitly supplied to avoid guessing.
   const ownV=q.vul==='All'||q.vul==='Both'||q.vul===('NS'.includes(q.seat)?'NS':'EW');
   const oppV=q.vul==='All'||q.vul==='Both'||q.vul===('NS'.includes(q.seat)?'EW':'NS');
   const quality=p.h.D.split('').filter(r=>'AKQJ'.includes(r)).length>=2&&/[AK]/.test(p.h.D)&&/[JT]/.test(p.h.D);
   if(q.weakPreemptJudgment&&['None','NS','EW','All','Both'].includes(q.vul)&&!ownV&&(oppV||q.history.length===2)&&q.history.length<3&&quality&&p.points>=6)
    return choice(q,'3D','weak-2D-natural-preempt',{judgment:true});
   return choice(q,'PASS','weak-2D-excluded');
  }
 }
 if(seq==='2C')return choice(q,'2D','strong-indeterminate-relay',{continuation:'strong-opening'});
 if(seq==='2C 2D'&&strongOpeningClassification(q.hand)?.kind==='22-23-regular')return choice(q,'2NT','strong-indeterminate-22-23',{continuation:'strong-nt'});
 if(seq==='2D'){
  const call=strongAceResponse(q.hand,twoAcesScheme);
  return call?choice(q,call,'strong-game-force-ace-response',{continuation:'strong-game-force'}):null;
 }
 if(/^2D 2[HS]$/.test(seq)&&['4333','4432','5332'].includes(p.shape)&&p.points>=24)return choice(q,'2NT','strong-game-force-regular',{continuation:'strong-nt'});
 return null;
}

// Bounded 2NT continuation after a French strong opening. No raw GIB
// interpretation of the artificial 2D response is required for these cases.
// FFB first-cycle course 18/19, As de Trefle n°27 p.32.
// This remains experimental; slam, competition and exceptional shapes
// outside the explicitly covered range are deliberately unclassified.
export function strongNTDecision(q){
 const p=parse(q?.hand),seq=sequence(q);if(!p||seq===null)return null;
 const match=/^(2C 2D|2D 2[HS]) 2NT(?: (.+))?$/.exec(seq);if(!match)return null;
 const gf=match[1].startsWith('2D'),tail=match[2]||'',L=s=>p.h[s].length;
 const balanced=['4333','4432','5332'].includes(p.shape),major=['H','S'].filter(m=>L(m)>=4),five=major.find(m=>L(m)>=5);
 const twoMajors=major.length===2, opener=balanced&&(gf?p.points>=24:p.points>=22&&p.points<=23);
 const game=gf||p.hl>=3,weak=!gf&&p.hl<=2, ordinary=p.hl<=(gf?5:7);
 const act=(call,sub,next=true)=>choice(q,call,'strong-nt-'+sub,next?{continuation:'strong-nt'}:{});
 if(!tail){
  // Stayman/Texas even when responder is weak after a GF opening.
  // After FI, a very weak hand without a 5+ major can stop at 2NT.
  if(weak&&!five)return act('PASS','weak-stop',false);
  if(weak&&five)return act(five==='H'?'3D':'3H','major-transfer');
  if(!game&&!five)return null; // borderline 3 H/HL merits judgment
  if(twoMajors&&ordinary)return act('3C','stayman');
  if(five&&ordinary)return act(five==='H'?'3D':'3H','major-transfer');
  if(major.length===1&&ordinary)return act('3C','stayman');
  if(!major.length&&ordinary&&game&&(balanced||Math.max(L('C'),L('D'))<=6))return act('3NT','natural-game',false);
 }
 if(tail==='3C'&&opener){
  // 3SA shows both four-card majors; 3D denies both.
  return act(major.length===2?'3NT':major.length===1?'3'+major[0]:'3D','stayman-response');
 }
 if(/^3C 3[DHS]$/.test(tail)&&ordinary&&game){
  const ans=tail.at(-1);
  if(ans==='D'){
   if(twoMajors&&five&&L(five)===5)return act(five==='H'?'3S':'3H','crossed-major');
   if(!five)return act('3NT','stayman-no-fit',false);
  }else if(L(ans)>=4)return act('4'+ans,'stayman-fit',false);
  else if(!five)return act('3NT','stayman-misfit',false);
 }
 if(tail==='3C 3NT'&&ordinary&&game){
  const m=major.sort((a,b)=>L(b)-L(a)||[...p.h[b]].reduce((n,r)=>n+({A:4,K:3,Q:2,J:1}[r]||0),0)-[...p.h[a]].reduce((n,r)=>n+({A:4,K:3,Q:2,J:1}[r]||0),0))[0];
  if(m)return act(m==='H'?'4C':'4D','stayman-both-transfer');
 }
 if(/^3C 3NT 4[CD]$/.test(tail)&&opener&&twoMajors)return act(tail.endsWith('C')?'4H':'4S','stayman-both-rectify',false);
 if(/^3C 3D 3[HS]$/.test(tail)&&opener){
  const m=tail.endsWith('H')?'S':'H';
  return act(L(m)>=3?'4'+m:'3NT','crossed-conclusion',false);
 }
 if(['3D','3H'].includes(tail)&&opener){
  const m=tail==='3D'?'H':'S';
  // Standard simple Texas: ensure 3M remains available for weak FI responders.
  return act('3'+m,'major-rectification');
 }
 if(/^3D 3H$|^3H 3S$/.test(tail)&&ordinary){
  const m=tail.at(-1);
  if(L(m)>=5){
   if(weak)return act('PASS','transfer-weak-stop',false);
   if(game&&L(m)>=6)return act('4'+m,'transfer-six-game',false);
   if(game&&L(m)===5)return act('3NT','transfer-five-choice',false);
  }
 }
 if(/^3D 3H 3NT$|^3H 3S 3NT$/.test(tail)&&opener){
  const m=tail[4];
  return act(L(m)>=3?'4'+m:'PASS','transfer-five-conclusion',false);
 }
 if(opener&&/(?:3NT|4[HS])$/.test(tail)&&!/^3C 3NT$/.test(tail)&&!/^3C 3D 3[HS]$/.test(tail)){
  // Do not reopen an ordinary responder's game sign-off on 22–23.
  // For 24+ even slam-interest may remain: leave high-strength judgment open.
  if(!gf||p.points<=26)return act('PASS','game-stop',false);
 }
 return null;
}

// Strong 2D: the CRM reply is artificial, but opener's rebid is natural.
// Source: FFB first-cycle course 19. Bounded game-only and natural rebid
// decisions; rare exceptional distributions and precise slam exploration
// intentionally remain unresolved instead of pretending all sequences work.
const crmCount={'2H':0,'2NT':0,'2S':1,'3C':1,'3D':1,'3H':2,'3S':2,'3NT':2,'4NT':3};
export function strongGameForceNaturalDecision(q){
 const p=parse(q?.hand),seq=sequence(q);if(!p||seq===null)return null;
 const m=/^2D (2H|2S|2NT|3C|3D|3H|3S|3NT|4NT)(?: (.+))?$/.exec(seq);if(!m)return null;
 const reply=m[1],tail=m[2]||'',n=crmCount[reply],L=s=>p.h[s].length,balanced=['4333','4432','5332'].includes(p.shape);
 const strength=strongOpeningClassification(q.hand)?.kind==='game-forcing';
 const act=(call,sub,next=true)=>choice(q,call,'strong-gf-'+sub,next?{continuation:'strong-game-force'}:{});
 if(!tail&&strength){
  const missing=4-p.aces.length-n;if(missing<0)return null;
  if(balanced){
   if(['2H','2S'].includes(reply))return act('2NT','natural-nt');
   // 3NT remains natural at the next available level, not a gratuitous
   // Blackwood. In the slam zone, retain uncertainty for separate policy.
   if(['2NT','3C','3D','3H','3S'].includes(reply)&&p.points<=26)
    return act('3NT','natural-high-nt');
  }else{
   const sorted=[...suits].sort((a,b)=>L(b)-L(a)||[...p.h[b]].reduce((k,r)=>k+({A:4,K:3,Q:2,J:1}[r]||0),0)-[...p.h[a]].reduce((k,r)=>k+({A:4,K:3,Q:2,J:1}[r]||0),0));
   const suit=sorted[0];
   if(L(suit)<5)return null;
   // A jump to game is a sign-off only with two missing aces and a
   // self-sufficient, long major. Do not equate 5-card length with a fit.
   if(missing>=2&&'HS'.includes(suit)&&L(suit)>=7&&/[AK]/.test(p.h[suit])&&/[QJ]/.test(p.h[suit]))
    return act('4'+suit,'major-game-two-aces-missing',false);
   for(let level=2;level<=4;level++){
    const call=level+suit;
    if(isCallLegal(q.history,call,q.seat))return act(call,'natural-suit');
   }
  }
 }
 if(/^2[HS]$|^3[CDHS]$/.test(tail)){
  const suit=tail.at(-1);
  // An unequivocally weak partner can select the game after a natural
  // major promise. Other suit/NT/slam choices need a complete state tree.
  if('HS'.includes(suit)&&L(suit)>=3&&p.points<=5&&p.hl<=6)return act('4'+suit,'weak-major-fit',false);
  if('HS'.includes(suit)&&balanced&&L(suit)<=2&&p.points<=5&&p.hl<=6&&[...suits].filter(s=>s!==suit).every(s=>/[AK]/.test(p.h[s])||(/Q/.test(p.h[s])&&L(s)>=3)))return act('3NT','weak-no-fit-stoppers',false);
 }
 if(/^3NT$/.test(tail)&&p.points<=5&&p.hl<=6&&L('H')<4&&L('S')<4&&balanced)
  return act('PASS','weak-nt-stop',false);
 if(/^4[HS]$/.test(tail)&&p.points<=7)return act('PASS','partner-game-stop',false);
 if(/^([23][CDHS]) 4[HS]$/.test(tail)&&strength&&tail[1]===tail.at(-1)){
  if(p.aces.length+n<=2||p.points<=25)return act('PASS','opener-game-stop',false);
 }
 return null;
}

// Minimal repairs to avoid weak-2D native semantics in unmistakable cases.
// Keep other native natural calls, not an all-purpose artificial rank mask.
// Quantitative 4NT is only accepted after a natural NT description and with
// no agreed trump. This branch is tested separately, never auto-deployed.
export function strongSelectiveDecision(q){
 const p=parse(q?.hand),seq=sequence(q);if(!p||seq===null)return null;
 const m=/^2D (2H|2S|2NT|3C|3D|3H|3S|3NT|4NT)(?: (.+))?$/.exec(seq);if(!m)return null;
 const n=crmCount[m[1]],tail=m[2]||'',L=s=>p.h[s].length,balanced=['4333','4432','5332'].includes(p.shape);
 const strength=strongOpeningClassification(q.hand)?.kind==='game-forcing',missing=4-p.aces.length-n;
 const act=(call,sub,next=true)=>choice(q,call,'strong-selective-'+sub,next?{continuation:'strong-game-force'}:{});
 if(strength&&missing>=0&&!tail){
  // If the native model treats 2D as weak and responds with a meaningless
  // direct 4NT/5NT, replace only that ambiguous rebid.
  if(/^(PASS|[4567]NT)$/.test(q.nativeCall||'')){
   if(balanced){
    if(['2H','2S'].includes(m[1]))return act('2NT','natural-nt');
    if(['2NT','3C','3D','3H','3S'].includes(m[1]))return act('3NT','natural-high-nt');
   }else{
    const ss=[...suits].sort((a,b)=>L(b)-L(a)||[...p.h[b]].reduce((k,r)=>k+({A:4,K:3,Q:2,J:1}[r]||0),0)-[...p.h[a]].reduce((k,r)=>k+({A:4,K:3,Q:2,J:1}[r]||0),0));
    if(L(ss[0])>=5)for(let level=2;level<=4;level++){const c=level+ss[0];if(isCallLegal(q.history,c,q.seat))return act(c,'natural-suit');}
   }
  }
 }
 // Game forcing does not mean slam forcing. Opener has exact ace count
 // from CRM. With two absent aces and no void, a game sign-off must stop.
 if(strength&&missing>=2&&[...suits].every(s=>L(s)>0)&&/(?:^| )(3NT|4[HS]|5[CD])$/.test(tail)&&!/^2NT 3C 3NT$/.test(tail))
  return act('PASS','two-aces-missing-stop',false);
 // Quantitative NT invitations with a balanced hand but no agreed fit:
 // 24+ regular opposite 8H makes the 33H target plausible.
 if(balanced&&p.points>=8&&L('H')<4&&L('S')<4&&(/^(2NT|3NT)$/.test(tail)||/^2NT 3C 3D$/.test(tail)))
  return act('4NT','quantitative-invite');
 if(strength&&balanced&&/^(2NT|3NT|2NT 3C 3D) 4NT$/.test(tail)){
  if(missing>=2||p.points===24)return act('PASS','quantitative-decline',false);
  if(p.points>=25&&missing<=1)return act('6NT','quantitative-accept',false);
 }
 return null;
}

// GC: retain Creole's native strong 2C, but route a natural 3NT opening
// (25–26 balanced observed) through 2C. Native 2D remains weak. On the
// waiting response, keep the native natural rebid unless it would show
// the lower nonforcing notrump range; then prefer natural 3NT.
export function nativeStrong3NTRouting(q){
 const p=parse(q?.hand),seq=sequence(q);if(!p||seq===null)return null;
 const balanced=['4333','4432','5332'].includes(p.shape);
 if(!balanced||p.points<25)return null;
 if(!seq&&q.nativeCall==='3NT')return choice(q,'2C','native-strong-3nt-route');
 if(seq==='2C 2D'&&q.nativeCall==='2NT')return choice(q,'3NT','native-strong-3nt-rebid');
 return null;
}

// GC confirmed 3NT Gambling and 2D natural weak.
// Conservative subset of the SEF gambling opening: a seven+ minor headed
// by AKQJ, at most 2 outside HCP (no side A/K). No forcing marginal shape,
// no hidden cards, no claim of a fully closed competitive/slam tree.
export function gamblingMinor(hand){
 const p=parse(hand);if(!p)return null;
 for(const m of ['C','D']){
  const cards=p.h[m];if(cards.length<7||!['A','K','Q','J'].every(r=>cards.includes(r)))continue;
  const outside=[...suits].filter(s=>s!==m).map(s=>p.h[s]).join('');
  const points=[...outside].reduce((n,r)=>n+({A:4,K:3,Q:2,J:1}[r]||0),0);
  if(points<=2&&!/[AK]/.test(outside))return m;
 }
 return null;
}
export function gambling3NTDecision(q){
 const p=parse(q?.hand),seq=sequence(q);if(!p||seq===null)return null;
 const minor=gamblingMinor(q.hand),L=s=>p.h[s].length;
 const act=(call,sub,next=true)=>choice(q,call,'gambling-'+sub,next?{continuation:'gambling'}:{});
 if(!seq&&minor)return act('3NT','open');
 if(seq==='3NT'){
  // Infer *possible* opener minors from public promise and own cards only.
  const possible=['C','D'].filter(s=>L(s)<=6&&!/[AKQJ]/.test(p.h[s]));
  if(!possible.length)return null;
  const stopper=s=>p.h[s].includes('A')||(L(s)>=2&&p.h[s].includes('K'))||(L(s)>=3&&p.h[s].includes('Q'));
  const quick=s=>Number(p.h[s].includes('A'))+Number(p.h[s].includes('A')&&p.h[s].includes('K'));
  const side=m=>[...suits].filter(s=>s!==m);
  const twoWinners=possible.every(m=>side(m).reduce((n,s)=>n+quick(s),0)>=2);
  if(possible.every(m=>L(m)>0&&side(m).every(stopper))&&twoWinners)return act('PASS','safe-notrump',false);
  // A self-sufficient seven-card major is a natural game sign-off.
  for(const maj of ['H','S'])if(L(maj)>=7&&/[AK]/.test(p.h[maj])&&['A','K','Q','J'].filter(r=>p.h[maj].includes(r)).length>=3)return act('4'+maj,'natural-major-game',false);
  // Game in the unknown minor with four immediate outside winners and
  // an entry to either candidate. Stronger shape/slam asks remain open.
  if(possible.every(m=>L(m)>0&&side(m).reduce((n,s)=>n+quick(s),0)>=4))return act('5C','minor-game-pass-correct');
  if(p.points<=13)return act('4C','minor-partial-pass-correct');
  return null; // rare stronger hands: no fake conventional answer
 }
 if(seq==='3NT 4C'&&minor)return act(minor==='C'?'PASS':'4D','minor-four-correct',false);
 if(seq==='3NT 5C'&&minor)return act(minor==='C'?'PASS':'5D','minor-five-correct',false);
 if(/^3NT (4C 4D|5C 5D)$/.test(seq))return act('PASS','responder-corrected-stop',false);
 if(/^3NT 4[HS]$/.test(seq)&&minor)return act('PASS','natural-game-stop',false);
 if(seq==='3NT 4D'&&minor){
  const shortages=[...suits].filter(s=>s!==minor&&L(s)<=1);
  if(!shortages.length)return act('4NT','no-shortness');
  if(shortages.length===1)return act('HS'.includes(shortages[0])?'4'+shortages[0]:'5C','shortness-response');
  return null; // multiple shortnesses and slam exploration still require agreement
 }
 return null;
}
