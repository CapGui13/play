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
   if(L(m)===3)return choice(q,p.points===14?'2S':'2H','roudi-three-fit',{continuation:'roudi'});
  }else{
   if(weakClubs)return choice(q,'3C','roudi-weak-club-stop');
   if(L(m)<5)return null;
   const reply=r[3],fit=fitEvaluation(q.hand,m,reply==='2D'?2:3);
   if(reply==='2D'){
    if(L(m)===6&&p.hl<=12)return choice(q,'3'+m,'roudi-six-invite',{continuation:'roudi-invite'});
    if(L(m)===5&&p.hl>=11&&p.hl<=12&&L(other)===4)return choice(q,'2'+other,'roudi-other-major-invite',{continuation:'roudi-invite'});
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
 }
 const six=/^1[CD] 1([HS]) 1NT 2C 2D 3([HS])$/.exec(seq);
 if(six&&six[1]===six[2]&&L(six[1])===2){
  if(p.points===12)return choice(q,'PASS','roudi-six-decline');
  if(p.points===14)return choice(q,'4'+six[1],'roudi-six-accept');
 }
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
  if(q.nativeCall==='2D'&&p.points<=10&&p.h.D.length===6&&Math.max(p.h.S.length,p.h.H.length)<4)return choice(q,'PASS','weak-2D-excluded');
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
