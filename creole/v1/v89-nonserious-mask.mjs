import{fitEvaluation}from './sef-conventions.mjs';import{isCallLegal,currentTurnSeat,isAuctionOver}from './play-rules.mjs';import{legalCalls}from './feature-encoder.mjs';
const S='SHDC',SEATS='NESW',KIND='v89-nonserious-no-pass',NAMES=Array.from({length:38},(_,i)=>i===35?'PASS':i===36?'X':i===37?'XX':`${1+Math.floor(i/5)}${['C','D','H','S','NT'][i%5]}`);
const same=(a,b)=>SEATS.indexOf(a)%2===SEATS.indexOf(b)%2,fail=code=>Object.assign(Error(code),{code});
function remainingLegal(q){const legal=legalCalls(q.history.map(x=>x.call));if(!legal[35]||!isCallLegal(q.history,'PASS',q.seat))return null;const allowed=NAMES.filter((c,i)=>c!=='PASS'&&legal[i]);if(!allowed.length||allowed.some(c=>!isCallLegal(q.history,c,q.seat)))return null;return allowed;}
export function prepareV89NonseriousView(q,{priorRules=[],pendingBefore=false,profileBlocked=false,requiresMask=false}={}){
 if(!q||requiresMask||profileBlocked||!pendingBefore||!Array.isArray(priorRules)||typeof q.hand!=='string'||!Array.isArray(q.history)||!SEATS.includes(q.dealer)||q.dealer.length!==1||!SEATS.includes(q.seat)||q.seat.length!==1)return null;
 const hh=q.hand.split('.');if(hh.length!==4||hh.join('').length!==13||hh.some(x=>!/^[AKQJT98765432]*$/.test(x)||new Set(x).size!==x.length))return null;
 const L=s=>hh[S.indexOf(s)].length,f=fitEvaluation(q.hand,'H',5);if(L('S')<4||L('H')<3||!f||f.hld<16)return null;
 const a=[];for(const x of q.history){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat)return null;
 const b=a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS');
 if(b.length!==5||b.map(x=>x.call).join(' ')!=='1H 1S 1NT 3H 3NT'||b.some(x=>!same(x.seat,q.seat))||b[1].seat!==q.seat||b[3].seat!==q.seat||b.some((x,i)=>x.seat!==b[i%2].seat)||b[0].seat===q.seat)return null;
 const proof=(slot,rule)=>priorRules.some(x=>x.at===b[slot].at&&x.rule===rule);
 if(!proof(1,'major-forcing-change')||!proof(3,'major-delayed-fit')||!proof(4,'v86-nonserious-3nt-agreed'))return null;
 const allowed=remainingLegal(q);return allowed?{kind:KIND,history:a.map(x=>({seat:x.seat,call:x.call})),allowed}:null;
}
export function assertV89NonseriousReply(q,base,view){
 if(!view||view.kind!==KIND||!Array.isArray(view.history)||!Array.isArray(q?.history)||view.history.length!==q.history.length||!view.history.every((x,i)=>x.seat===q.history[i]?.seat&&x.call===q.history[i]?.call)||JSON.stringify(view.allowed)!==JSON.stringify(remainingLegal(q))||!view.allowed.includes(base)||base==='PASS'||!isCallLegal(q.history,base,q.seat))throw fail('invalid-v89-masked-response');
}
export function resolveV89NonseriousOutcome(q,base,view,original){assertV89NonseriousReply(q,base,view);if(!original||original.base!==base||original.call!==base||original.conflict||original.profileBlocked)throw fail('v89-state-conflict');return {...original,maskRule:KIND};}
