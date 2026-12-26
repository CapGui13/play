import{isCallLegal,currentTurnSeat,isAuctionOver}from './play-rules.mjs';
import{fitEvaluation}from './sef-conventions.mjs';
const side=s=>'NS'.includes(s)?'NS':'EW',H={A:4,K:3,Q:2,J:1};
// No bid replacement. Only certify natural rebids / explicit agreed fits,
// using the acting hand and public history, with prior proof when required.
export function certifyV92(q,out,{priorRules=[],requiresMask=false,pendingBefore=false}={}){
 if(!out||requiresMask||!pendingBefore||!out.pending||out.coverage!=='unresolved-continuation'||out.base!==out.call||out.conflict||out.profileBlocked||!Array.isArray(priorRules))return null;
 const hh=q.hand?.split('.');if(!hh||hh.length!==4||hh.join('').length!==13||hh.some(x=>!/^[AKQJT98765432]*$/.test(x)||new Set(x).size!==x.length))return null;
 const cards=Object.fromEntries([...'SHDC'].map((s,i)=>[s,hh[i]])),L=s=>cards[s].length,p=[...q.hand].reduce((n,c)=>n+(H[c]||0),0),a=[];
 for(const x of q.history){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat||!isCallLegal(a,out.call,q.seat))return null;
 const b=a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS');
 if(b.some(x=>side(x.seat)!==side(q.seat))||b.some((x,i)=>x.seat!==b[i%2]?.seat))return null;
 const seq=b.map(x=>x.call).join(' '),proof=(slot,rule)=>priorRules.some(x=>x.at===b[slot]?.at&&x.rule===rule);
 if(seq==='1H 1S'&&q.seat===b[0].seat&&proof(1,'major-forcing-change')&&out.call==='2D'&&L('H')>=5&&L('D')>=4&&L('S')<=3&&p>=11&&p<=17)return 'v92-natural-heart-diamond-rebid';
 if(seq==='1S 2H'&&q.seat===b[0].seat&&proof(1,'major-forcing-change')&&out.call==='3D'&&L('S')>=5&&L('D')>=4&&L('H')<=2&&p>=14&&p<=17)return 'v92-natural-spade-diamond-rebid';
 if(seq==='1H 2NT 3D'&&q.seat===b[1].seat&&proof(1,'major-limit-support')&&out.call==='4H'&&L('H')===3&&fitEvaluation(q.hand,'H',5)?.hld>=11&&fitEvaluation(q.hand,'H',5)?.hld<=12)return 'v92-limit-fit-game';
 if(seq==='1S 2H 3H'&&q.seat===b[1].seat&&out.call==='4NT'&&L('H')>=5&&p>=14&&L('S')>=3)return 'v92-agreed-heart-keycard';
 return null;
}
