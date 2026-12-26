import {fitEvaluation} from './sef-conventions.mjs';
import {isCallLegal,currentTurnSeat,isAuctionOver} from './play-rules.mjs';
const S='SHDC',SEATS='NESW',H={A:4,K:3,Q:2,J:1};const same=(a,b)=>SEATS.indexOf(a)%2===SEATS.indexOf(b)%2;
export function certifyV87NonseriousStop(q,original,{priorRules=[],requiresMask=false,pendingBefore=false}={}){
 if(!original||requiresMask||original.profileBlocked||original.conflict||!pendingBefore||!original.pending||original.coverage!=='unresolved-continuation'||original.base!==original.call)return null;
 if(!q||!SEATS.includes(q.dealer)||q.dealer.length!==1||!SEATS.includes(q.seat)||q.seat.length!==1||typeof q.hand!=='string'||!Array.isArray(q.history)||!Array.isArray(priorRules))return null;
 const hh=q.hand.split('.');if(hh.length!==4||hh.join('').length!==13||hh.some(x=>!/^[AKQJT98765432]*$/.test(x)||new Set(x).size!==x.length))return null;
 const cards=Object.fromEntries([...S].map((s,i)=>[s,hh[i]])),L=s=>cards[s].length,p=[...q.hand].reduce((n,r)=>n+(H[r]||0),0),shape=hh.map(x=>x.length).sort((a,b)=>b-a).join(''),a=[];
 for(const x of q.history){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat||!isCallLegal(a,original.call,q.seat))return null;
 const b=a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS');
 if(b.length<5||b.some(x=>!same(x.seat,q.seat))||b.some((x,i)=>x.seat!==b[i%2].seat))return null;
 const c=b.map(x=>x.call).join(' '),proof=(slot,rule)=>priorRules.some(x=>x.at===b[slot]?.at&&x.rule===rule);
 if(!proof(1,'major-forcing-change')||!proof(3,'major-delayed-fit')||!proof(4,'v86-nonserious-3nt-agreed'))return null;
 if(c==='1H 1S 1NT 3H 3NT'&&q.seat===b[1].seat&&L('S')>=4&&L('H')>=3&&original.call==='4H'){
  const f=fitEvaluation(q.hand,'H',5);if(f&&f.hld>=16)return 'v87-nonserious-4h-conclusive';
 }
 if(c==='1H 1S 1NT 3H 3NT 4H'&&q.seat===b[0].seat&&proof(5,'v87-nonserious-4h-conclusive')&&shape==='5332'&&L('H')===5&&p>=12&&p<=14&&original.call==='PASS')return 'v87-nonserious-4h-final-pass';
 return null;
}
