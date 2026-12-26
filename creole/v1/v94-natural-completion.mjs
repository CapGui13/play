import{isCallLegal,currentTurnSeat,isAuctionOver}from './play-rules.mjs';
const side=s=>'NS'.includes(s)?'NS':'EW',H={A:4,K:3,Q:2,J:1};
export function certifyV94(q,out,{pendingBefore=false,requiresMask=false}={}){
 if(!out||requiresMask||!pendingBefore||!out.pending||out.coverage!=='unresolved-continuation'||out.base!==out.call||out.conflict||out.profileBlocked)return null;
 const hh=q.hand?.split('.');if(!hh||hh.length!==4||hh.join('').length!==13||hh.some(x=>!/^[AKQJT98765432]*$/.test(x)||new Set(x).size!==x.length))return null;
 const cards=Object.fromEntries([...'SHDC'].map((s,i)=>[s,hh[i]])),L=s=>cards[s].length,p=[...q.hand].reduce((n,c)=>n+(H[c]||0),0),a=[];
 for(const x of q.history){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat||!isCallLegal(a,out.call,q.seat))return null;
 const b=a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS'),seq=b.map(x=>x.call).join(' '),own=x=>side(x.seat)===side(q.seat),stop=s=>cards[s].includes('A')||L(s)>=2&&cards[s].includes('K')||L(s)>=3&&cards[s].includes('Q');
 // A natural game bid is admissible without claiming an unconfirmed
 // meaning for 3D: both major stoppers and the club fit are actually held.
 if(seq==='1NT 2S 2NT 3D'&&b.every(own)&&q.seat===b[0].seat&&b[0].seat===b[2].seat&&b[1].seat===b[3].seat&&out.call==='3NT'&&p>=15&&p<=17&&L('C')>=4&&stop('H')&&stop('S'))return 'v94-natural-nt-with-stoppers';
 // Explicit competitive sequence; a weak intervenor may decline to
 // sacrifice at game level. Preserve the native judgment, not a rule forcing Pass.
 if(seq==='1NT 2H 3S 4S'&&q.seat===b[1].seat&&own(b[1])&&[b[0],b[2],b[3]].every(x=>!own(x))&&out.call==='PASS'&&p<=10&&L('H')>=5&&Math.max(L('C'),L('D'))>=5)return 'v94-competitive-game-pass';
 return null;
}
