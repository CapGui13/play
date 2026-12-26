import{isCallLegal,currentTurnSeat,isAuctionOver}from './play-rules.mjs';
import{fitEvaluation}from './sef-conventions.mjs';
const side=s=>'NS'.includes(s)?'NS':'EW',H={A:4,K:3,Q:2,J:1};
function checked(q){if(!q||typeof q.hand!=='string'||!Array.isArray(q.history))return null;const hh=q.hand.split('.');if(hh.length!==4||hh.join('').length!==13||hh.some(x=>!/^[AKQJT98765432]*$/.test(x)||new Set(x).size!==x.length))return null;const a=[];for(const x of q.history){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat)return null;return{hh,a,b:a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS')};}
export function prepareV100Limit(q,{requiresMask=false,profileBlocked=false}={}){
 if(requiresMask||profileBlocked)return null;const v=checked(q);if(!v)return null;const {hh,a,b}=v;if(b.length!==1||b[0].call!=='1S'||side(b[0].seat)!==side(q.seat)||b[0].seat===q.seat||a.some(x=>x.seat===q.seat)||!isCallLegal(a,'3S',q.seat))return null;
 const f=fitEvaluation(q.hand,'S',5);
 // GC case 235: 5422, four spades, no singleton, under 11HL despite
 // calculated 13HLD. An invitation, not a forcing 2/1. Keep this narrow.
 if(!f||hh[0].length!==4||hh.map(s=>s.length).sort((a,b)=>b-a).join('')!=='5422'||f.hld!==13||f.h+f.l>10||f.h<7||f.h>9)return null;
 return{kind:'v100-low-hl-four-spade-invitation',allowed:['3S']};
}
export function resolveV100Limit(q,base,view,out){if(view?.kind!=='v100-low-hl-four-spade-invitation'||base!=='3S'||out.base!==base||out.conflict||out.profileBlocked||!isCallLegal(q.history,base,q.seat))throw Error('v100-mask-inconsistent');return{...out,call:base,rule:'major-limit-support',coverage:'explicit',maskRule:view.kind,pending:true,profileBlocked:false};}
export function certifyV100Roudi(q,out,{priorRules=[],pendingBefore=false,requiresMask=false}={}){
 if(!out||requiresMask||!pendingBefore||!out.pending||out.coverage!=='unresolved-continuation'||out.base!==out.call||out.conflict||out.profileBlocked)return null;
 const v=checked(q);if(!v)return null;const{hh,a,b}=v;if(b.some(x=>side(x.seat)!==side(q.seat))||b.some((x,i)=>x.seat!==b[i%2]?.seat)||!isCallLegal(a,out.call,q.seat))return null;
 const direct=/^1[CD] 1([HS]) 1NT 2C 2D$/.exec(b.map(x=>x.call).join(' '));if(direct&&q.seat===b[1]?.seat&&out.call==='2'+direct[1]&&hh['SHDC'.indexOf(direct[1])].length>=5&&priorRules.some(x=>x.at===b[3].at&&x.rule==='roudi-start'))return{rule:'v100-roudi-natural-major-nonforcing',pending:false};
 if(q.seat!==b[0]?.seat)return null;
 const c=b.map(x=>x.call).join(' '),m=/^1[CD] 1([HS]) 1NT 2C 2D 2\1(?: 2NT 3NT)?$/.exec(c);if(!m||!priorRules.some(x=>x.at===b[4].at&&x.rule==='roudi-no-fit'))return null;
 const L=s=>hh['SHDC'.indexOf(s)].length,p=[...q.hand].reduce((n,c)=>n+(H[c]||0),0),shape=hh.map(x=>x.length).sort((a,b)=>b-a).join('');
 if(L(m[1])!==2||p<12||p>14||!['4333','4432','5332'].includes(shape))return null;
 const stop=s=>{const h=hh['SHDC'.indexOf(s)];return h.includes('A')||h.length>=2&&h.includes('K')||h.length>=3&&h.includes('Q')};
 // Exact user agreement: 2M is natural 5+ and non-forcing. Pass or
 // natural preference for NT remains the model's own choice.
 if(b.length===6&&out.call==='PASS')return{rule:'v100-roudi-natural-major-pass',pending:false};
 if(b.length===6&&out.call==='2NT'&&[...'SHDC'].filter(s=>s!==m[1]).every(stop))return{rule:'v100-roudi-natural-nt-preference',pending:true};
 if(b.length===8&&out.call==='PASS'&&priorRules.some(x=>x.at===b[6].at&&x.rule==='v100-roudi-natural-nt-preference'))return{rule:'v100-roudi-natural-nt-game-pass',pending:false};
 return null;
}
export function certifyV100LimitTerminal(q,out,{priorRules=[],pendingBefore=false,requiresMask=false}={}){
 if(!out||requiresMask||!pendingBefore||!out.pending||out.coverage!=='unresolved-continuation'||out.base!=='PASS'||out.call!=='PASS'||out.conflict||out.profileBlocked)return null;
 const v=checked(q);if(!v)return null;const{a,b}=v;
 if(b.map(x=>x.call).join(' ')!=='1S 3S 4S'||q.seat!==b[1].seat||b[0].seat!==b[2].seat||side(b[0].seat)!==side(q.seat)||!priorRules.some(x=>x.at===b[1].at&&x.rule==='major-limit-support'))return null;
 const original=prepareV100Limit({...q,history:a.slice(0,b[1].at)},{requiresMask:false,profileBlocked:false});
 if(!original||!isCallLegal(a,'PASS',q.seat))return null;return{rule:'v100-low-hl-invitation-game-pass',pending:false};
}
