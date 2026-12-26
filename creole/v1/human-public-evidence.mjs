// Interpret public, agreed sequences only; never inspect a partner's hidden cards.
import {isCallLegal,currentTurnSeat,isAuctionOver} from './play-rules.mjs';
const side=s=>'NS'.includes(s)?'NS':'EW';
export function humanPublicEvidence({dealer,seat,history,humanSeats=[]}={}){
 if(!'NESW'.includes(dealer)||dealer?.length!==1||!'NESW'.includes(seat)||seat?.length!==1||!Array.isArray(history)||!Array.isArray(humanSeats)||humanSeats.some(x=>typeof x!=='string'||x.length!==1||!'NESW'.includes(x)))return null;
 const h=[];for(const x of history){if(!x||currentTurnSeat(dealer,h)!==x.seat||!isCallLegal(h,x.call,x.seat))return null;h.push(x);}
 if(isAuctionOver(h)||currentTurnSeat(dealer,h)!==seat)return null;
 const b=h.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS');
 if(b.some(x=>side(x.seat)!==side(seat))||b.some((x,i)=>x.seat!==b[i%2]?.seat))return null;
 const seq=b.map(x=>x.call).join(' '),rules=[];let pending=false;
 // A natural 1S over 1H does not reveal slam values. Only the subsequent
 // agreed forcing 3H fit establishes those semantics, retrospectively.
 if(/^1H 1S 1NT 3H(?: 3NT(?: 4H)?)?$/.test(seq)){
   if(humanSeats.includes(b[1].seat)&&b[1].seat!==seat){rules.push({at:b[1].at,rule:'major-forcing-change'},{at:b[3].at,rule:'major-delayed-fit'});pending=true;}
   if(b.length>=5&&humanSeats.includes(b[4].seat)&&b[4].seat!==seat){rules.push({at:b[4].at,rule:'v86-nonserious-3nt-agreed'});pending=true;}
   if(b.length===6&&humanSeats.includes(b[5].seat)&&b[5].seat!==seat){rules.push({at:b[5].at,rule:'v87-nonserious-4h-conclusive'});pending=true;}
 }
 // Never interpret 1H 1S 2H 3H as forcing: it is the user's explicit two-card limit.
 return {rules,pending};
}
