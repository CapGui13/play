import{fitEvaluation}from './sef-conventions.mjs';import{isCallLegal,currentTurnSeat,isAuctionOver}from './play-rules.mjs';const S='SHDC',SEATS='NESW';const same=(a,b)=>SEATS.indexOf(a)%2===SEATS.indexOf(b)%2;
export function certifyV90NonseriousControls(q,original,{priorRules=[],requiresMask=false,pendingBefore=false}={}){
if(!original||requiresMask||original.profileBlocked||original.conflict||!pendingBefore||!original.pending||original.coverage!=='unresolved-continuation'||original.base!==original.call)return null;
if(!q||!SEATS.includes(q.dealer)||q.dealer.length!==1||!SEATS.includes(q.seat)||q.seat.length!==1||typeof q.hand!=='string'||!Array.isArray(q.history)||!Array.isArray(priorRules))return null;
const hh=q.hand.split('.');if(hh.length!==4||hh.join('').length!==13||hh.some(x=>!/^[AKQJT98765432]*$/.test(x)||new Set(x).size!==x.length))return null;
const cards=Object.fromEntries([...S].map((s,i)=>[s,hh[i]])),L=s=>cards[s].length,f=fitEvaluation(q.hand,'H',5);if(L('S')<4||L('H')<3||!f||f.hld<16)return null;
const a=[];for(const x of q.history){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat||!isCallLegal(a,original.call,q.seat))return null;
const b=a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS');if(b.length!==5||b.map(x=>x.call).join(' ')!=='1H 1S 1NT 3H 3NT'||b.some(x=>!same(x.seat,q.seat))||b.some((x,i)=>x.seat!==b[i%2].seat)||q.seat!==b[1].seat)return null;
const proof=(slot,rule)=>priorRules.some(x=>x.at===b[slot]?.at&&x.rule===rule);if(!proof(1,'major-forcing-change')||!proof(3,'major-delayed-fit')||!proof(4,'v86-nonserious-3nt-agreed'))return null;
if(original.call==='4NT')return 'v90-nonserious-rkcb-h';if(['4C','4D','4S'].includes(original.call)){const suit=original.call[1];if(L(suit)<=1||/[AK]/.test(cards[suit]))return 'v90-nonserious-control-'+suit.toLowerCase();}return null;}
