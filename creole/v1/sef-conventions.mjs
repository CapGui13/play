// Experimental French profile. No runtime registration yet: do not feed a modified
// convention history to the GIB model without a coherent continuation policy.
import {isAuctionOver,isCallLegal,currentTurnSeat} from './play-rules.mjs';
const SEATS='NESW',SUITS='SHDC',RANKS='AKQJT98765432';
const normalize=c=>c==='P'?'PASS':c==='1N'?'1NT':c;
function readHand(hand){
 const fields=typeof hand==='string'?hand.split('.'):SUITS.split('').map(s=>Array.isArray(hand?.[s])?hand[s].join(''):hand?.[s]);
 if(fields.length!==4||fields.some(x=>typeof x!=='string'))return null;
 const h={},all=[];
 for(let i=0;i<4;i++){const cards=fields[i].toUpperCase().replace(/10/g,'T');if([...cards].some(r=>!RANKS.includes(r))||new Set(cards).size!==cards.length)return null;h[SUITS[i]]=cards;all.push(...cards);}
 if(all.length!==13)return null;
 const points=all.reduce((a,r)=>a+({A:4,K:3,Q:2,J:1}[r]||0),0);
 return {cards:h,points,shape:Object.values(h).map(x=>x.length).sort((a,b)=>b-a).join('')};
}
// Uncontested auctions only. Validate seat order and intrinsic legality, not partner hands.
function cleanAuction(dealer,seat,history){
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
 if(bids.some(x=>SEATS.indexOf(x.seat)%2!==SEATS.indexOf(seat)%2))return null;
 return {history:accepted,bids,calls:bids.map(x=>x.call)};
}
function agreedTrumpRKCB(calls){
 // Whitelist only the two exact documented sequences and their major mirrors.
 // 4NT after natural NT, intervention, ambiguous fit or other auctions is not guessed.
 let m=/^1([HS]) 2NT 4NT$/.exec(calls.join(' '));
 if(m)return m[1];
 m=/^1([HS]) 2C 2D 2\1 4NT$/.exec(calls.join(' '));
 return m?.[1]||null;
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
export function experimentalSefDecision({dealer,seat,history,hand}={}){
 const h=readHand(hand),a=cleanAuction(dealer,seat,history);if(!h||!a)return null;
 const c=a.calls.join(' '),p=h.points,L=s=>h.cards[s].length;
 const result=(call,rule,details={})=>isCallLegal(a.history,call,seat)?{call,rule,details}:null;
 const trump=agreedTrumpRKCB(a.calls);
 if(trump){
  const k=countKeycards(hand,trump),call=encodeRKCB3041(k.keycards,k.queen);
  return call?result(call,'rkcb-3041',{trump,...k,continuation:'rkcb-3041'}):null;
 }
 if(c==='1NT 2C'&&L('S')===4&&L('H')===4&&h.shape==='4432'&&p>=15&&p<=17)
  return result(p===17?'3C':'2NT','stayman-both-majors',{points:p,continuation:'stayman-both-majors'});
 if(c==='1NT'&&p>=8&&p<=9&&L('S')<4&&L('H')<4&&['4333','4432'].includes(h.shape))
  return result('2C','stayman-invitation-without-major',{points:p,continuation:'stayman-invitation'});
 const n=/^1([HS]) 1NT$/.exec(c);
 if(n&&p>=12&&p<=14&&L(n[1])===5&&h.shape==='5332')
  return result('PASS','one-nt-nonforcing-minimum',{points:p});
 const r=/^1[CD] 1([HS]) 1NT$/.exec(c);
 if(r&&p>=11&&p<=12&&L(r[1])===5&&['5422','5332'].includes(h.shape))
  return result('2C','roudi-constant',{points:p,continuation:'roudi'});
 return null;
}
