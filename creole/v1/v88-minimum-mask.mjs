import {isCallLegal,currentTurnSeat,isAuctionOver} from './play-rules.mjs';
const S='SHDC',SEATS='NESW',H={A:4,K:3,Q:2,J:1},ALLOWED=['3NT','4H'],KIND='v88-minimum-fit-choice';const same=(a,b)=>SEATS.indexOf(a)%2===SEATS.indexOf(b)%2;const fail=code=>Object.assign(Error(code),{code});
export function prepareV88MinimumView(q,{priorRules=[],pendingBefore=false,profileBlocked=false,requiresMask=false}={}){
 if(!q||requiresMask||profileBlocked||!pendingBefore||!Array.isArray(priorRules)||typeof q.hand!=='string'||!Array.isArray(q.history)||!SEATS.includes(q.dealer)||q.dealer.length!==1||!SEATS.includes(q.seat)||q.seat.length!==1)return null;
 const hh=q.hand.split('.');if(hh.length!==4||hh.join('').length!==13||hh.some(x=>!/^[AKQJT98765432]*$/.test(x)||new Set(x).size!==x.length))return null;
 const L=s=>hh[S.indexOf(s)].length,p=[...q.hand].reduce((n,r)=>n+(H[r]||0),0),shape=hh.map(x=>x.length).sort((a,b)=>b-a).join('');
 if(p!==12||shape!=='5332'||L('H')!==5||![2,3].includes(L('S')))return null;
 const a=[];for(const x of q.history){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat)return null;
 const b=a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS');
 if(b.length!==4||b.map(x=>x.call).join(' ')!=='1H 1S 1NT 3H'||b.some(x=>!same(x.seat,q.seat))||b[0].seat!==q.seat||b[2].seat!==q.seat||b[1].seat!==b[3].seat||b[1].seat===q.seat)return null;
 const proof=(slot,rule)=>priorRules.some(x=>x.at===b[slot].at&&x.rule===rule);
 if(!proof(1,'major-forcing-change')||!proof(3,'major-delayed-fit')||ALLOWED.some(c=>!isCallLegal(a,c,q.seat)))return null;
 return {kind:KIND,history:a.map(x=>({seat:x.seat,call:x.call})),allowed:[...ALLOWED]};
}
export function resolveV88MinimumProposal(q,base,view){
 if(!view||view.kind!==KIND||JSON.stringify(view.allowed)!==JSON.stringify(ALLOWED)||!Array.isArray(view.history)||!Array.isArray(q?.history)||view.history.length!==q.history.length||!view.history.every((x,i)=>x.seat===q.history[i]?.seat&&x.call===q.history[i]?.call)||!ALLOWED.includes(base)||!isCallLegal(q.history,base,q.seat))throw fail('invalid-v88-masked-response');
 if(base==='3NT')return {call:base,rule:'v86-nonserious-3nt-agreed',details:{continuation:'v88-minimum-nonserious',mask:KIND}};
 return {call:base,rule:'v88-minimum-4h-conclusive',details:{terminal:true,mask:KIND}};
}
export function resolveV88MinimumOutcome(q,base,view,original){
 const proposal=resolveV88MinimumProposal(q,base,view);
 if(!original||original.base!==base||original.call!==base||original.conflict||original.profileBlocked)throw fail('v88-state-conflict');
 return {...original,call:proposal.call,rule:proposal.rule,coverage:'explicit',pending:!!proposal.details.continuation,maskRule:KIND};
}
