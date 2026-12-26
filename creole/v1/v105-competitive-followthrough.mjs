import{isCallLegal,currentTurnSeat,isAuctionOver}from './play-rules.mjs';
import{fitEvaluation}from './sef-conventions.mjs';
const side=s=>'NS'.includes(s)?'NS':'EW',H={A:4,K:3,Q:2,J:1};
export function certifyV105(q,out,{priorRules=[],pendingBefore=false,requiresMask=false}={}){
 if(!out||requiresMask||!pendingBefore||!out.pending||out.coverage!=='unresolved-continuation'||out.base!==out.call||out.conflict||out.profileBlocked||!Array.isArray(priorRules))return null;
 const hh=q.hand?.split('.');if(!hh||hh.length!==4||hh.join('').length!==13)return null;const p=[...q.hand].reduce((n,c)=>n+(H[c]||0),0),L=s=>hh['SHDC'.indexOf(s)].length,a=[];
 for(const x of q.history){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat||!isCallLegal(a,out.call,q.seat))return null;
 const b=a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS'),c=b.map(x=>x.call).join(' '),own=x=>side(x.seat)===side(q.seat),allOwn=b.every(own),call=out.call,opener=b[0]?.seat===q.seat,proof=(slot,rule)=>priorRules.some(x=>x.at===b[slot]?.at&&x.rule===rule);
 // After a publicly established game, opponent sacrifices: preserve the
 // native competitive double or repeat of the agreed trump, not a forced action.
 if(c==='1S 2NT 4H 4S 5H'&&opener&&own(b[1])&&!own(b[2])&&own(b[3])&&!own(b[4])&&proof(3,'v103-competitive-major-game-natural')&&call==='X')return 'v105-opponent-sacrifice-natural-double';
 if(c==='1H 2NT 3C 4H 5C'&&opener&&own(b[1])&&!own(b[2])&&own(b[3])&&!own(b[4])&&proof(3,'v103-competitive-major-game-natural')&&call==='5H'&&L('H')>=6)return 'v105-compete-in-long-agreed-major';
 if(c==='1S 2D 2H 3H 4S 5H'&&opener&&own(b[1])&&!own(b[2])&&!own(b[3])&&own(b[4])&&!own(b[5])&&priorRules.some(x=>x.at===b[2].at+1&&x.rule==='v103-competitive-opener-pass')&&call==='X'&&L('H')>=3)return 'v105-opponent-sacrifice-natural-double';
 if(c==='1D 1S 1NT 2C 2D 2H 3D'&&allOwn&&q.seat===b[1].seat&&proof(5,'v103-roudi-natural-other-major')&&call==='3H'&&L('H')>=5&&L('D')<=1)return 'v105-roudi-natural-heart-preference';
 if(c==='1S 2H 3C 3S 4S'&&opener&&own(b[1])&&!own(b[2])&&own(b[3])&&own(b[4])&&proof(3,'v103-competitive-spade-rebid')&&call==='PASS')return 'v105-competitive-game-pass';
 if(c==='1C 1S 1NT 2C 2D 2H 2NT 3NT X'&&opener&&b.slice(0,-1).every(own)&&!own(b[8])&&proof(6,'v103-roudi-other-major-nt-preference')&&call==='PASS'&&p>=12&&p<=14)return 'v105-doubled-nt-game-pass';
 if(c==='1S 2NT 4H 4S 5H X'&&q.seat===b[1].seat&&own(b[5])&&!own(b[4])&&proof(5,'v105-opponent-sacrifice-natural-double')&&call==='PASS')return 'v105-opponent-sacrifice-double-pass';
 if(c==='1H 2NT 3C 4H 5C 5H'&&q.seat===b[1].seat&&own(b[5])&&!own(b[4])&&proof(5,'v105-compete-in-long-agreed-major')&&call==='PASS'&&L('H')>=3)return 'v105-competitive-five-game-pass';
 if(c==='1S 2D 2H 3H 4S 5H X'&&q.seat===b[1].seat&&own(b[6])&&!own(b[5])&&proof(6,'v105-opponent-sacrifice-natural-double')){if(call==='PASS')return 'v105-opponent-sacrifice-double-pass';if(call==='5S'&&L('S')>=4&&L('H')===0&&L('D')>=6)return 'v105-natural-pull-double-to-long-fit';}
 if(c==='1S 2D 2H 3H 4S 5H X 5S'&&opener&&own(b[7])&&proof(7,'v105-natural-pull-double-to-long-fit')&&call==='PASS')return 'v105-competitive-five-game-pass';
 if(c==='1D 1S 1NT 2C 2D 2H 3D 3H'&&allOwn&&opener&&L('H')>=3&&p>=12&&p<=14&&proof(7,'v105-roudi-natural-heart-preference')&&call==='4H')return 'v105-roudi-heart-game-accept';
 if(c==='1D 1S 1NT 2C 2D 2H 3D 3H 4H'&&allOwn&&q.seat===b[1].seat&&L('H')>=5&&proof(8,'v105-roudi-heart-game-accept')&&call==='PASS')return 'v105-roudi-heart-game-pass';
 if(c==='1C 1S 1NT 2C 2D 2H 2NT 3NT X'&&q.seat===b[1].seat&&b.slice(0,-1).every(own)&&!own(b[8])&&priorRules.some(x=>x.at===b[8].at+1&&x.rule==='v105-doubled-nt-game-pass')&&call==='PASS')return 'v105-doubled-nt-final-pass';
 return null;
}
