import{isCallLegal,currentTurnSeat,isAuctionOver}from './play-rules.mjs';
const side=s=>'NS'.includes(s)?'NS':'EW',H={A:4,K:3,Q:2,J:1};
// GC, 26 Dec 23:19: over 1NT-X-2D (heart transfer), our >=4H and
// opponents' minimum 2+5H imply partner cannot hold the 4-card H promised
// by the minor+major double. Hence S is the inferred major. Flat weak
// hands prefer Pass; the model retains judgment at favorable vulnerability.
export function certifyV95MultiLandyCompetition(q,out,{priorRules=[],pendingBefore=false,requiresMask=false}={}){
 if(!out||requiresMask||!pendingBefore||!out.pending||out.coverage!=='unresolved-continuation'||out.base!==out.call||out.conflict||out.profileBlocked||!Array.isArray(priorRules))return null;
 const hh=q.hand?.split('.');if(!hh||hh.length!==4||hh.join('').length!==13||hh.some(x=>!/^[AKQJT98765432]*$/.test(x)||new Set(x).size!==x.length))return null;
 const p=[...q.hand].reduce((n,c)=>n+(H[c]||0),0),a=[];
 for(const x of q.history){if(!x||currentTurnSeat(q.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(q.dealer,a)!==q.seat||!isCallLegal(a,out.call,q.seat))return null;
 const b=a.map((x,at)=>({...x,at})).filter(x=>x.call!=='PASS');
 if(b.map(x=>x.call).join(' ')!=='1NT X 2D'||side(b[0].seat)===side(q.seat)||side(b[1].seat)!==side(q.seat)||b[1].seat===q.seat||side(b[2].seat)===side(q.seat)||!priorRules.some(x=>x.at===b[1].at&&['gcx-open','multi-landy-x-open'].includes(x.rule)))return null;
 const remainingHeartsMax=13-2-5-hh[1].length,shape=hh.map(s=>s.length).sort((a,b)=>b-a).join('');if(remainingHeartsMax>=4||hh[0].length<4||hh[1].length<4||shape!=='4432'||p>6)return null;
 const ownV=q.vul==='Both'||q.vul==='All'||q.vul===side(q.seat),oppV=q.vul==='Both'||q.vul==='All'||q.vul===(side(q.seat)==='NS'?'EW':'NS');
 if(out.call==='PASS')return {rule:'v95-multilandy-inferred-spade-flat-pass',pending:false,trump:'S',remainingHeartsMax};
 if(out.call==='2S'&&!ownV&&oppV&&p>=4&&/[AKQ]/.test(hh[0]))return {rule:'v95-multilandy-inferred-spade-favorable-judgment',pending:false,trump:'S',remainingHeartsMax};
 return null;
}
