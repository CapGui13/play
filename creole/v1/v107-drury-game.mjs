import{isCallLegal,currentTurnSeat,isAuctionOver}from './play-rules.mjs';
import{fitEvaluation}from './sef-conventions.mjs';
const side=s=>'NS'.includes(s)?'NS':'EW';
export function certifyV107(q,out,{priorRules=[],pendingBefore=false,requiresMask=false}={}){
 if(!out||requiresMask||!pendingBefore||!out.pending||out.coverage!=='unresolved-continuation'||out.base!==out.call||out.conflict||out.profileBlocked)return null;
 const a=[];for(const x of q.history||[]){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat||!isCallLegal(a,out.call,q.seat))return null;
 const b=a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS'),c=b.map(x=>x.call).join(' '),m=/^1([HS]) 2C(?: 4\1)?$/.exec(c);
 if(!m||b.some(x=>side(x.seat)!==side(q.seat))||!priorRules.some(x=>x.at===b[1].at&&x.rule==='v106-passed-hand-drury-four'))return null;
 const f=fitEvaluation(q.hand,m[1],b[0].seat===q.seat?4:5);if(!f)return null;
 if(b.length===2&&q.seat===b[0].seat&&out.call==='4'+m[1]&&f.trumps>=5&&f.hld>=15)return 'v107-drury-opener-game';
 if(b.length===3&&q.seat===b[1].seat&&out.call==='PASS'&&f.trumps>=4&&priorRules.some(x=>x.at===b[2].at&&x.rule==='v107-drury-opener-game'))return 'v107-drury-game-pass';
 return null;
}
