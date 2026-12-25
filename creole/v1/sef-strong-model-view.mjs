// Experimental constrained model view of French strong 2D auctions.
// The GIB 2C opening is strong (BBO System Notes); the virtual waiting
// response loses CRM precision, so this is a ranking heuristic, NOT an
// equivalence. Actual legal calls are filtered using the target conventions,
// own hand, and announced ace count. Never inspect hidden hands.
import {isCallLegal,isAuctionOver,currentTurnSeat} from './play-rules.mjs';
const suitOrder='CDHS',seatSide=s=>'NS'.includes(s)?'NS':'EW';
const crm={'2H':0,'2S':1,'2NT':0,'3C':1,'3D':1,'3H':2,'3S':2,'3NT':2,'4NT':3};
const isGame=c=>c==='3NT'||/^[4-7][HS]$|^[5-7][CD]$/.test(c);
function clean(q,h){
 const a=[];for(const e of h){if(!e||currentTurnSeat(q.dealer,a)!==e.seat||!isCallLegal(a,e.call,e.seat))return false;a.push(e);}
 return !isAuctionOver(a)&&currentTurnSeat(q.dealer,a)===q.seat;
}
function hand(h){
 if(typeof h!=='string')return null;const a=h.toUpperCase().split('.');if(a.length!==4||a.join('').length!==13)return null;
 const v=Object.fromEntries([...('SHDC')].map((s,i)=>[s,a[i]]));
 if(a.some(c=>[...c].some(r=>!'AKQJT98765432'.includes(r))||new Set(c).size!==c.length))return null;
 const p=a.join('').split('').reduce((n,r)=>n+({A:4,K:3,Q:2,J:1}[r]||0),0);
 return {v,p,aces:a.filter(c=>c.includes('A')).length,balanced:['4333','4432','5332'].includes(a.map(c=>c.length).sort((a,b)=>b-a).join(''))};
}
export function strongModelView(q){
 const p=hand(q?.hand);if(!p||!Array.isArray(q.history)||!clean(q,q.history))return null;
 const b=q.history.map((v,i)=>({...v,i})).filter(v=>v.call!=='PASS');
 if(b.length<2||b[0].call!=='2D'||!(b[1].call in crm)||b.some(v=>seatSide(v.seat)!==seatSide(q.seat))||b[0].seat===b[1].seat)return null;
 const ownOpen=b[0].seat===q.seat,n=crm[b[1].call],rest=b.slice(2).map(v=>v.call);
 if(ownOpen&&p.p<22)return null; // don't treat an actual weak 2D as French strong
 if(!ownOpen&&p.aces!==n)return null; // response must be consistent with actual CRM
 const virtual=q.history.map(v=>({...v}));virtual[b[0].i].call='2C';virtual[b[1].i].call='2D';
 if(!clean(q,virtual))return null;
 const L=s=>p.v[s].length,last=rest.at(-1),first=rest[0],allowed=new Set();
 const offer=c=>{if(isCallLegal(q.history,c,q.seat)&&isCallLegal(virtual,c,q.seat))allowed.add(c);};
 if(!rest.length&&ownOpen){
  for(const s of suitOrder)if(L(s)>=5){
   for(let level=2;level<=3;level++)offer(level+s);
   if('HS'.includes(s)&&L(s)>=7&&p.aces+n<=2)offer('4'+s);
  }
  if(p.balanced){offer('2NT');offer('3NT');}
 }else if(rest.length===1&&!ownOpen&&/^[23][CDHS]$/.test(first)){
  const s=first.at(-1);
  // A natural first suit promises length. Preserve constructive and game
  // choices, but not a pass below game or an arbitrary weak jump to slam.
  if(L(s)>=3){offer('3'+s);if('HS'.includes(s))offer('4'+s);else if(L(s)>=4){offer('4'+s);offer('5'+s);}}
  for(const t of suitOrder)if(t!==s&&L(t)>=4)for(let level=2;level<=4;level++)offer(level+t);
  if(p.balanced||L(s)<=2){offer('2NT');offer('3NT');}
 }else if(rest.length===2&&ownOpen&&/^[23][CDHS]$/.test(first)&&/^[234][CDHS]$|^[23]NT$/.test(last)){
  const s=first.at(-1),fit=last.endsWith(s);
  if(fit&&L(s)>=5){
   if('HS'.includes(s))offer('4'+s);else offer('5'+s);
   if(isGame(last))offer('PASS');
   // No artificial 4NT until the complete RKCB continuation is covered.
  }else if(last.endsWith('NT')){
   if(p.balanced||L(s)<=5)offer('3NT');
   if('HS'.includes(s)&&L(s)>=6)offer('4'+s);
   if(isGame(last))offer('PASS');
  }else{
   const t=last.at(-1);
   if(L(t)>=4){if('HS'.includes(t))offer('4'+t);else offer('5'+t);}
   if(L(s)>=6){for(let z=3;z<=4;z++)offer(z+s);}
   if(p.balanced)offer('3NT');
   if(isGame(last))offer('PASS');
  }
 }else if(rest.length>=1&&rest.length<=3&&isGame(last)){
  // An explicit game sign-off may stop. No aggressive 6/7 bid in a
  // partially translated auction.
  offer('PASS');
 }
 return allowed.size?{kind:'strong-gf-constrained-view',history:virtual,allowed:[...allowed]}:null;
}
