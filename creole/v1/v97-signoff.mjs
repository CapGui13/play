import{isCallLegal,currentTurnSeat,isAuctionOver}from './play-rules.mjs';
import{agreedTrumpRKCB,countKeycards,encodeRKCB3041}from './sef-conventions.mjs';
const side=s=>'NS'.includes(s)?'NS':'EW';
export function prepareV97Signoff(q,{pendingBefore=false,requiresMask=false,profileBlocked=false,priorRules=[]}={}){
 if(!pendingBefore||requiresMask||profileBlocked||!Array.isArray(priorRules))return null;
 const a=[];for(const x of q.history||[]){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat||!isCallLegal(a,'PASS',q.seat))return null;
 const b=a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS');
 if(b.some(x=>side(x.seat)!==side(q.seat))||b.some((x,i)=>x.seat!==b[i%2]?.seat)||b.length!==7||q.seat!==b[5].seat)return null;
 const c=b.map(x=>x.call),trump=agreedTrumpRKCB(c.slice(0,5));if(!trump||!/^1[HS] 2NT 3[CD] 4[HS] 4NT 5[CD] 5[HS]$/.test(c.join(' '))||c[6]!=='5'+trump||c[3]!=='4'+trump||!priorRules.some(x=>x.at===b[5].at&&x.rule==='rkcb-3041'))return null;
 const k=countKeycards(q.hand,trump);if(!k||encodeRKCB3041(k.keycards,k.queen)!==c[5])return null;
 // 5 of agreed trump by the asker is a conclusion, not a queen ask.
 // Responder has already accurately answered and cannot introduce extra keys.
 return {kind:'v97-rkcb-signoff-respected',allowed:['PASS']};
}
export function resolveV97Signoff(q,base,view,out){if(view?.kind!=='v97-rkcb-signoff-respected'||base!=='PASS'||out.call!=='PASS'||out.conflict||out.profileBlocked||!isCallLegal(q.history,base,q.seat))throw Error('v97-mask-inconsistent');return{...out,coverage:'explicit',semanticRule:view.kind,maskRule:view.kind,pending:false};}
