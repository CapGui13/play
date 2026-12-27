import{currentTurnSeat,isAuctionOver,isCallLegal}from './play-rules.mjs';
const S='SHDC',SEATS='NESW',H={A:4,K:3,Q:2,J:1},side=s=>'NS'.includes(s)?'NS':'EW';
// Exact agreement GC: 1C-2S is a weak jump; 3S after opener's 2NT is
// a brake. No other weak jump or response meaning inferred.
export function prepareV110WeakJumpBrake(q,{requiresMask=false,profileBlocked=false,humanSeats=[]}={}){
 if(!q||requiresMask||profileBlocked||!Array.isArray(humanSeats)||!SEATS.includes(q.dealer)||q.dealer.length!==1||!SEATS.includes(q.seat)||q.seat.length!==1||typeof q.hand!=='string'||!Array.isArray(q.history))return null;
 const hh=q.hand.split('.');if(hh.length!==4||hh.join('').length!==13||hh.some(x=>!/^[AKQJT98765432]*$/.test(x)||new Set(x).size!==x.length))return null;
 const a=[];for(const x of q.history){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat||!isCallLegal(a,'PASS',q.seat))return null;
 const b=a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS'),c=b.map(x=>x.call).join(' '),p=[...q.hand].reduce((n,c)=>n+(H[c]||0),0),shape=hh.map(x=>x.length).sort((a,b)=>b-a).join(''),L=s=>hh[S.indexOf(s)].length;
 if(c==='1C 2S 2NT 3S'&&b[0].seat===q.seat&&b[2].seat===q.seat&&b[1].seat===b[3].seat&&side(b[1].seat)===side(q.seat)&&humanSeats.includes(b[1].seat)&&p>=12&&p<=14&&L('S')===1&&!hh[0].includes('A')&&shape==='5431'&&L('C')===5&&!hh.some(x=>x.length>=5&&[...x].filter(r=>'AKQJ'.includes(r)).length>=3))return {kind:'v110-weak-jump-brake-pass',allowed:['PASS']};
 return null;
}
export function resolveV110WeakJumpBrake(q,base,view,out){if(view?.kind!=='v110-weak-jump-brake-pass'||base!=='PASS'||out.call!==base||out.base!==base||out.conflict||out.profileBlocked||!isCallLegal(q.history,base,q.seat))throw Error('v110-mask-inconsistent');return{...out,call:base,rule:view.kind,coverage:'explicit',maskRule:view.kind,pending:false,profileBlocked:false};}