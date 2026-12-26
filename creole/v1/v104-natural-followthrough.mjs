import{isCallLegal,currentTurnSeat,isAuctionOver}from './play-rules.mjs';
import{agreedTrumpRKCB,interpretRKCB3041,fitEvaluation}from './sef-conventions.mjs';
const side=s=>'NS'.includes(s)?'NS':'EW',H={A:4,K:3,Q:2,J:1};
export function certifyV104(q,out,{priorRules=[],pendingBefore=false,requiresMask=false}={}){
 if(!out||requiresMask||!pendingBefore||!out.pending||out.coverage!=='unresolved-continuation'||out.base!==out.call||out.conflict||out.profileBlocked||!Array.isArray(priorRules))return null;
 const hh=q.hand?.split('.');if(!hh||hh.length!==4||hh.join('').length!==13)return null;const p=[...q.hand].reduce((n,c)=>n+(H[c]||0),0),L=s=>hh['SHDC'.indexOf(s)].length,a=[];
 for(const x of q.history){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat||!isCallLegal(a,out.call,q.seat))return null;
 const b=a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS'),c=b.map(x=>x.call).join(' '),own=x=>side(x.seat)===side(q.seat),allOwn=b.every(own),call=out.call,opener=b[0]?.seat===q.seat,proof=(slot,rule)=>priorRules.some(x=>x.at===b[slot]?.at&&x.rule===rule);
 // Natural NT slam conclusion after Roudi, opening hand has no reason to reopen.
 if(/^1[CD] 1[HS] 1NT 2C 2D 6NT$/.test(c)&&allOwn&&opener&&call==='PASS'&&p>=12&&p<=14&&proof(5,'v103-roudi-natural-slam'))return 'v104-roudi-slam-pass';
 // Fit invitation, opponent intervenes, opener accepts game, respondent passes.
 let m=/^1([HS]) 2NT (3[CD]|4[HS]) 4([HS])$/.exec(c);
 if(m&&m[1]===m[3]&&q.seat===b[1].seat&&own(b[0])&&own(b[1])&&!own(b[2])&&own(b[3])&&L(m[1])>=3&&call==='PASS'&&proof(1,'major-limit-support'))return 'v104-competitive-fit-game-pass';
 // Queen ask following 5C/30-41, fit S already explicit, not a control.
 if(allOwn&&/^1S 2NT 3D 3S 4NT 5C$/.test(c)&&q.seat===b[4].seat&&call==='5D'&&agreedTrumpRKCB(b.slice(0,5).map(x=>x.call))==='S'&&proof(4,'v103-agreed-fit-rkcb-ask')){
  const info=interpretRKCB3041(q.hand,'S','5C');if(info&&!info.queenKnown&&Math.max(...info.possibleCombined)>=4)return 'v104-agreed-rkcb-queen-ask';
 }
 // Roudi other major natural; no fit in either major and six-card opening minor.
 if(c==='1D 1S 1NT 2C 2D 2H'&&allOwn&&opener&&L('D')>=6&&L('S')<=2&&L('H')<=3&&call==='3D'&&proof(4,'roudi-no-fit'))return 'v104-roudi-long-minor-preference';
 // Competitive fit preference with known 8+ major cards.
 if(c==='1S 2H 3C 3S'&&q.seat===b[1].seat&&own(b[0])&&own(b[1])&&!own(b[2])&&own(b[3])&&call==='4S'&&L('S')>=3&&fitEvaluation(q.hand,'S',5)?.hld>=13)return 'v104-competitive-spade-game-accept';
 if(c==='1S 2D 2H 3H'&&q.seat===b[1].seat&&own(b[0])&&own(b[1])&&!own(b[2])&&!own(b[3])&&call==='4S'&&L('S')>=4&&L('H')<=1&&fitEvaluation(q.hand,'S',5)?.hld>=13)return 'v104-competitive-spade-fit-game';
 // Responder showed a second major naturally, opener prefers NT;
 // natural game acceptance remains a judgment with game-going values.
 if(c==='1C 1S 1NT 2C 2D 2H 2NT'&&allOwn&&q.seat===b[1].seat&&call==='3NT'&&p>=10&&L('S')>=5&&L('H')>=4&&proof(3,'roudi-start'))return 'v104-roudi-other-major-nt-game';
 if(c==='1C 1S 1NT 2C 2D 2H 2NT 3NT'&&allOwn&&opener&&call==='PASS'&&p>=12&&p<=14&&proof(4,'roudi-no-fit'))return 'v104-roudi-other-major-game-pass';
 return null;
}
