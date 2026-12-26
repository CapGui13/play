import{isCallLegal,currentTurnSeat,isAuctionOver}from './play-rules.mjs';
import{fitEvaluation}from './sef-conventions.mjs';
const side=s=>'NS'.includes(s)?'NS':'EW',H={A:4,K:3,Q:2,J:1};
export function certifyV99(q,out,{priorRules=[],pendingBefore=false,requiresMask=false}={}){
 if(!out||requiresMask||!pendingBefore||!out.pending||out.coverage!=='unresolved-continuation'||out.base!==out.call||out.conflict||out.profileBlocked||!Array.isArray(priorRules))return null;
 const hh=q.hand?.split('.');if(!hh||hh.length!==4||hh.join('').length!==13||hh.some(x=>!/^[AKQJT98765432]*$/.test(x)||new Set(x).size!==x.length))return null;
 const p=[...q.hand].reduce((n,c)=>n+(H[c]||0),0),a=[];for(const x of q.history){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat||!isCallLegal(a,out.call,q.seat))return null;
 const b=a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS'),seq=b.map(x=>x.call).join(' '),own=x=>side(x.seat)===side(q.seat),proof=(slot,rule)=>priorRules.some(x=>x.at===b[slot]?.at&&x.rule===rule);
 // Competitive preference for a known 8+ card major fit, retain selected
 // natural game instead of classifying the alternative 3NT as forcing.
 if(seq==='1H 2C 3S 3NT'&&q.seat===b[1].seat&&own(b[0])&&own(b[1])&&!own(b[2])&&b[3].seat===b[0].seat&&proof(1,'major-forcing-change')&&out.call==='4H'&&hh[1].length>=3&&fitEvaluation(q.hand,'H',5)?.hld>=13)return 'v99-competitive-heart-game-preference';
 // Double Stayman, crossed answer, opener chooses 3NT: respondent with
 // 13–14 H regular may accept, without an invented obligation to bid slam.
 const m=/^1NT 3C 3D 3([HS]) 3NT$/.exec(seq);if(m&&b.every(own)&&q.seat===b[1].seat&&b[1].seat===b[3].seat&&b[0].seat===b[2].seat&&b[0].seat===b[4].seat&&proof(1,'double-stayman-start')&&proof(3,'double-stayman-cross')&&out.call==='PASS'&&p>=13&&p<=14&&['4333','4432'].includes(hh.map(x=>x.length).sort((a,b)=>b-a).join(''))&&hh[m[1]==='H'?0:1].length===4)return 'v99-double-stayman-natural-game-pass';
 return null;
}
