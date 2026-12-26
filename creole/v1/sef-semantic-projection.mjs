// Research prototype. A projection is admissible only for a documented
// equivalence, on a complete legal public history with no competition.
// The model receives the virtual auction, never opponent or partner cards.
import {isAuctionOver,isCallLegal,currentTurnSeat} from './play-rules.mjs';
function legalHistory(dealer,seat,history){
 if(!'NESW'.includes(dealer)||dealer.length!==1||!'NESW'.includes(seat)||seat.length!==1||!Array.isArray(history))return false;
 const prefix=[];
 for(const a of history){if(!a||!a.call||!/^(PASS|X|XX|[1-7](C|D|H|S|NT))$/.test(a.call)||a.seat!==currentTurnSeat(dealer,prefix)||!isCallLegal(prefix,a.call,a.seat))return false;prefix.push(a);}
 return !isAuctionOver(prefix)&&currentTurnSeat(dealer,prefix)===seat;
}
const side=s=>'NS'.includes(s)?'NS':'EW';
export function projectFrenchToGib({dealer,seat,history,naturalNTChoice=false}={}){
 if(!legalHistory(dealer,seat,history))return null;
 const bids=history.map((h,i)=>({...h,i})).filter(h=>h.call!=='PASS');
 const c=bids.map(x=>x.call).join(' ');
 // The paired major fit has already been selected. Model sees an equivalent
 // native Stayman response in the agreed major followed by the invitation.
 const both=/^1NT 2C 2NT 3([HS])$/.exec(c);
 if(both&&bids.every(x=>side(x.seat)===side(seat))&&bids[0].seat===seat){
  const m=both[1],virtual=history.map(x=>({...x}));virtual[bids[2].i].call='2'+m;
  if(legalHistory(dealer,seat,virtual))return {kind:'stayman-both-fit-invite',history:virtual,allowed:naturalNTChoice?['PASS','3NT','4'+m]:['PASS','4'+m]};
 }
 // Target Landy 2C = GIB 2D both majors. Only direct choice in a major and
 // subsequent natural raises. After relay 2D or competition, no virtual mapping.
 if(bids[0]?.call==='1NT'&&side(bids[0].seat)!==side(seat)&&bids[1]?.call==='2C'&&side(bids[1].seat)===side(seat)&&bids.slice(1).every(x=>side(x.seat)===side(seat))){
  const after=bids.slice(2);
  if(!after.length&&bids[1].seat!==seat){
   const virtual=history.map(x=>({...x}));virtual[bids[1].i].call='2D';
   if(legalHistory(dealer,seat,virtual))return {kind:'landy-direct-choice',history:virtual,allowed:['2H','2S','3H','3S','4H','4S']};
  }
  if(after.length&&after.every(x=>/^[2-4][HS]$/.test(x.call))&&after.every(x=>x.call.at(-1)===after[0].call.at(-1))){
   const m=after[0].call.at(-1),virtual=history.map(x=>({...x}));virtual[bids[1].i].call='2D';
   if(legalHistory(dealer,seat,virtual))return {kind:'landy-natural-raise',history:virtual,allowed:['PASS','3'+m,'4'+m].filter(x=>isCallLegal(history,x,seat))};
  }
 }
 return null;
}
export function acceptProjectedDecision(projection,call,{dealer,seat,history}={}){
 return projection&&projection.allowed.includes(call)&&legalHistory(dealer,seat,history)&&isCallLegal(history,call,seat)?{call,rule:'semantic-'+projection.kind,details:{projection:projection.history.map(x=>x.call)}}:null;
}
