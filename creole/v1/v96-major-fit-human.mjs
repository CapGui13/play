import{isCallLegal,currentTurnSeat,isAuctionOver}from './play-rules.mjs';
import{fitEvaluation}from './sef-conventions.mjs';
const side=s=>'NS'.includes(s)?'NS':'EW';
export function certifyV96HumanFit(q,out,{priorRules=[],pendingBefore=false,requiresMask=false}={}){
 if(!out||requiresMask||!pendingBefore||!out.pending||out.coverage!=='unresolved-continuation'||out.base!==out.call||out.conflict||out.profileBlocked||!Array.isArray(priorRules))return null;
 const hh=q.hand?.split('.');if(!hh||hh.length!==4||hh.join('').length!==13||hh.some(x=>!/^[AKQJT98765432]*$/.test(x)||new Set(x).size!==x.length))return null;
 const L=s=>hh['SHDC'.indexOf(s)].length,a=[];
 for(const x of q.history){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat||!isCallLegal(a,out.call,q.seat))return null;
 const b=a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS');if(b.some(x=>side(x.seat)!==side(q.seat))||b.some((x,i)=>x.seat!==b[i%2]?.seat)||q.seat!==b[1]?.seat)return null;
 const seq=b.map(x=>x.call).join(' '),m=/^1([HS]) (2NT|3[HS]) (4[HS]|3[CD])$/.exec(seq);if(!m||m[2]!=='2NT'&&m[2]!=='3'+m[1]||!priorRules.some(x=>x.at===b[1].at&&x.rule==='major-limit-support'))return null;
 const f=fitEvaluation(q.hand,m[1],5);if(!f||f.hld<11||f.hld>12||L(m[1])!==(m[2]==='2NT'?3:4))return null;
 if(m[3]==='4'+m[1]&&out.call==='PASS')return 'v96-human-opener-game-signoff';
 if(m[2]==='2NT'&&/^3[CD]$/.test(m[3])&&out.call==='4'+m[1])return 'v96-human-fit-game-accept';
 return null;
}
