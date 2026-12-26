import {isCallLegal,currentTurnSeat,isAuctionOver} from './play-rules.mjs';
const S='SHDC',SEATS='NESW',H={A:4,K:3,Q:2,J:1};const same=(a,b)=>SEATS.indexOf(a)%2===SEATS.indexOf(b)%2;
// Coverage only: returns a semantic label; never a decision or new state.
export function certifyV86Continuation(q,original,{priorRules=[],requiresMask=false,pendingBefore=false}={}){
 if(!original||requiresMask||original.profileBlocked||original.conflict||!pendingBefore||!original.pending||original.coverage!=='unresolved-continuation'||original.base!==original.call)return null;
 if(!q||!SEATS.includes(q.dealer)||q.dealer.length!==1||!SEATS.includes(q.seat)||q.seat.length!==1||typeof q.hand!=='string'||!Array.isArray(q.history)||!Array.isArray(priorRules))return null;
 const hh=q.hand.split('.');if(hh.length!==4||hh.join('').length!==13||hh.some(x=>!/^[AKQJT98765432]*$/.test(x)||new Set(x).size!==x.length))return null;
 const cards=Object.fromEntries([...S].map((s,i)=>[s,hh[i]])),L=s=>cards[s].length,p=[...q.hand].reduce((n,r)=>n+(H[r]||0),0),shape=hh.map(x=>x.length).sort((a,b)=>b-a).join(''),a=[];
 for(const x of q.history){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat||!isCallLegal(a,original.call,q.seat))return null;
 const b=a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS');
 if(!b.length||b.some(x=>!same(x.seat,q.seat))||b[0].seat!==q.seat||b.some((x,i)=>x.seat!==(i%2===0?q.seat:b[1]?.seat)))return null;
 const c=b.map(x=>x.call).join(' '),proof=(slot,rule)=>priorRules.some(x=>x.at===b[slot]?.at&&x.rule===rule);
 if(c==='1H 1S'&&proof(1,'major-forcing-change')&&shape==='5332'&&L('H')===5&&L('S')>=2&&L('S')<=3&&p>=12&&p<=14&&original.call==='1NT')return 'v86-natural-1nt-rebid';
 if(c==='1H 1S 1NT 3H'&&proof(1,'major-forcing-change')&&proof(3,'major-delayed-fit')&&shape==='5332'&&L('H')===5&&p>=12&&p<=14&&original.call==='3NT')return 'v86-nonserious-3nt-agreed';
 if(/^1[CD] 1S 1NT 2C 2H 2S$/.test(c)&&proof(3,'roudi-start')&&proof(4,'roudi-three-fit')&&proof(5,'roudi-minimum-stop')&&['4333','4432','5332'].includes(shape)&&L('S')===3&&p>=12&&p<=13&&original.call==='PASS')return 'v86-roudi-minimum-spade-stop';
 return null;
}
