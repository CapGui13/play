import{isCallLegal,currentTurnSeat,isAuctionOver}from './play-rules.mjs';
import{fitEvaluation,agreedTrumpRKCB}from './sef-conventions.mjs';
const side=s=>'NS'.includes(s)?'NS':'EW',H={A:4,K:3,Q:2,J:1};
export function certifyV103(q,out,{priorRules=[],pendingBefore=false,requiresMask=false}={}){
 if(!out||requiresMask||!pendingBefore||!out.pending||out.coverage!=='unresolved-continuation'||out.base!==out.call||out.conflict||out.profileBlocked||!Array.isArray(priorRules))return null;
 const hh=q.hand?.split('.');if(!hh||hh.length!==4||hh.join('').length!==13||hh.some(x=>!/^[AKQJT98765432]*$/.test(x)||new Set(x).size!==x.length))return null;
 const L=s=>hh['SHDC'.indexOf(s)].length,p=[...q.hand].reduce((n,c)=>n+(H[c]||0),0),shape=hh.map(s=>s.length).sort((a,b)=>b-a).join(''),a=[];
 for(const x of q.history){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat||!isCallLegal(a,out.call,q.seat))return null;
 const b=a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS'),c=b.map(x=>x.call).join(' '),own=x=>side(x.seat)===side(q.seat),allOwn=b.every(own),call=out.call,opener=b[0]?.seat===q.seat,proof=(slot,rule)=>priorRules.some(x=>x.at===b[slot]?.at&&x.rule===rule);
 // Recognized agreed-trump Blackwood enquiry; no forced enquiry or ace answer.
 if(allOwn&&call==='4NT'){const trump=agreedTrumpRKCB([...b.map(x=>x.call),'4NT']);if(trump&&L(trump)>=3&&fitEvaluation(q.hand,trump,5))return 'v103-agreed-fit-rkcb-ask';}
 // Natural competitive game preference, opener's actual long major and known fit.
 let m=/^1([HS]) 2NT (3[CD]|4[HS])$/.exec(c);
 if(m&&opener&&own(b[1])&&!own(b[2])&&proof(1,'major-limit-support')&&call==='4'+m[1]&&L(m[1])>=5)return 'v103-competitive-major-game-natural';
 // Natural rebids from opener, immediate new or repeated suit; verify real length.
 m=/^1([HS]) (1[HS]|2[CDH])$/.exec(c);
 if(m&&allOwn&&opener&&proof(1,'major-forcing-change')){
  const opened=m[1],second=m[2][1],suit=call[1];
  if(call==='2S'&&opened==='H'&&L('S')>=4&&L('H')>=5&&p>=15)return 'v103-natural-major-reverse';
  if(call==='3C'&&opened==='H'&&second==='S'&&L('H')>=5&&L('C')>=5&&p>=16)return 'v103-natural-jump-rebid';
  if(call==='3'+second&&'CD'.includes(second)&&L(second)>=4&&L(opened)>=5)return 'v103-natural-minor-support';
 }
 if(c==='1S 2H 3C'&&opener&&own(b[1])&&!own(b[2])&&call==='3S'&&L('S')>=6&&p>=12)return 'v103-competitive-spade-rebid';
 if(c==='1S 2D 2H'&&opener&&own(b[1])&&!own(b[2])&&call==='PASS'&&p<=14&&L('S')>=5)return 'v103-competitive-opener-pass';
 // The known four-trump limit responder may accept opener's competitive game.
 if(/^1([HS]) 3\1 X 4\1$/.test(c)&&q.seat===b[1].seat&&own(b[0])&&own(b[1])&&!own(b[2])&&own(b[3])&&call==='PASS'&&L(c[1])===4&&proof(1,'major-limit-support'))return 'v103-competitive-game-accept';
 // An intervenor declines a further competition against opponents'
 // natural contract. Actual active Multi-Landy route and own weak values.
 if(/^1NT (2C|2H) 3[CD] 3(D|NT)$/.test(c)&&q.seat===b[1].seat&&!own(b[0])&&own(b[1])&&!own(b[2])&&!own(b[3])&&call==='PASS'&&p<=14&&Math.max(L('H'),L('S'))>=5)return 'v103-opponents-contract-natural-pass';
 // Roudi denies major fit: responder's natural game/slam choices with a real
 // hand and the known public sequence; no new conventional meaning.
 m=/^1[CD] 1([HS]) 1NT 2C 2D$/.exec(c);
 if(m&&allOwn&&q.seat===b[1].seat&&proof(3,'roudi-start')&&proof(4,'roudi-no-fit')){
  const other=m[1]==='H'?'S':'H';
  if(call==='6NT'&&p>=19&&L(m[1])===5&&['5332','4432'].includes(shape))return 'v103-roudi-natural-slam';
  if(call==='2'+other&&L(other)>=5&&L(m[1])>=5)return 'v103-roudi-natural-other-major';
 }
 m=/^1[CD] 1([HS]) 1NT 2C (2NT|3NT)$/.exec(c);
 if(m&&allOwn&&q.seat===b[1].seat&&proof(3,'roudi-start')){
  if(m[2]==='3NT'&&call==='4'+m[1]&&L(m[1])>=6)return 'v103-roudi-long-major-game-preference';
  if(m[2]==='2NT'&&call==='3NT'&&p>=10&&L(m[1])>=5)return 'v103-roudi-natural-nt-game';
 }
 if(c==='1C 1S 1NT 2C 2D 2H'&&allOwn&&opener&&call==='2NT'&&L('H')===2&&L('S')===2&&p>=12&&p<=14&&proof(4,'roudi-no-fit'))return 'v103-roudi-other-major-nt-preference';
 return null;
}
