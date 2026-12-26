import{isCallLegal,currentTurnSeat,isAuctionOver}from './play-rules.mjs';
import{interpretRKCB3041}from './sef-conventions.mjs';
const side=s=>'NS'.includes(s)?'NS':'EW';
function exact(q){const a=[];for(const x of q.history||[]){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat)return null;const b=a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS');if(b.some(x=>side(x.seat)!==side(q.seat))||b.some((x,i)=>x.seat!==b[i%2]?.seat))return null;return b;}
export function prepareV93SlamMask(q,{pendingBefore=false,requiresMask=false,profileBlocked=false,priorRules=[]}={}){
 if(!pendingBefore||requiresMask||profileBlocked)return null;const b=exact(q);if(!b||b.map(x=>x.call).join(' ')!=='1S 2H 3H 4NT 5S'||q.seat!==b[1].seat||!priorRules.some(x=>x.at===b[3].at&&x.rule==='v92-agreed-heart-keycard'))return null;
 const h=q.hand.split('.'),info=interpretRKCB3041(q.hand,'H','5S');if(!info||!info.queenKnown||info.possibleCombined.length!==1||info.possibleCombined[0]!==4||h[0].length<3||h[1].length<5)return null;
 // At 5S it is too late to sign off in 5H. 5NT would claim all keys,
 // which we know are not held. Let the model choose the small slam in
 // either known fit; no grand slam and no fabricated control bid.
 const allowed=['6H','6S'].filter(x=>isCallLegal(q.history,x,q.seat));if(allowed.length!==2)return null;return{kind:'v93-one-key-missing-small-slam',allowed};
}
export function resolveV93SlamOutcome(q,base,view,out){if(!view||view.kind!=='v93-one-key-missing-small-slam'||!view.allowed.includes(base)||out.base!==base||out.call!==base||out.conflict||out.profileBlocked||!isCallLegal(q.history,base,q.seat))throw Error('v93-mask-inconsistent');return{...out,coverage:'explicit',semanticRule:'v93-one-key-missing-small-slam',maskRule:view.kind,pending:false};}
export function certifyV93QueenAsk(q,out,{priorRules=[],pendingBefore=false,requiresMask=false}={}){
 if(!pendingBefore||requiresMask||!out.pending||out.coverage!=='unresolved-continuation'||out.base!==out.call||out.conflict||out.profileBlocked)return null;
 const b=exact(q);if(!b||b.map(x=>x.call).join(' ')!=='1H 1S 2D 3H 4H 4NT 5D'||q.seat!==b[5].seat||out.call!=='5S'||!priorRules.some(x=>x.at===b[3].at&&x.rule==='major-delayed-fit')||!priorRules.some(x=>x.at===b[6].at&&x.rule==='rkcb-3041'))return null;
 const info=interpretRKCB3041(q.hand,'H','5D');if(!info||info.queenKnown||Math.max(...info.possibleCombined)!==4)return null;return 'v93-rkcb-queen-inquiry';
}
