// Research only. No runtime registration. Strict own-hand / public-auction policy;
// no access to opponents' or partner's cards. Explicitly bounded to known 1NT
// and no subsequent competing calls. Unknown branches are not certified.
import {isCallLegal,isAuctionOver,currentTurnSeat} from './play-rules.mjs';
import {multiLandyOptions} from './sef-conventions.mjs';
const S='SHDC',SEATS='NESW',H={A:4,K:3,Q:2,J:1};
function read(hand){
 if(typeof hand!=='string')return null;
 const h=hand.split('.');if(h.length!==4||h.join('').length!==13||h.some(x=>!/^[AKQJT98765432]*$/.test(x)||new Set(x).size!==x.length))return null;
 const cards=Object.fromEntries([...S].map((s,i)=>[s,h[i]]));
 const points=s=>[...cards[s]].reduce((n,r)=>n+(H[r]||0),0);
 return {cards,p:[...S].reduce((n,s)=>n+points(s),0),len:s=>cards[s].length,points};
}
const same=(a,b)=>SEATS.indexOf(a)%2===SEATS.indexOf(b)%2;
export function doubleShape(hand){
 const o=multiLandyOptions(hand)?.filter(x=>x.kind==='minor-major')||[];
 // Competing natural Multi-Landy classifications (e.g. 5-4-4) take precedence;
 // tie between two four-card majors is not unambiguously describable.
 const all=multiLandyOptions(hand)||[];
 return o.length===1&&!all.some(x=>x.kind!=='minor-major')?o[0]:null;
}
export function doubleIntervene(hand,seat,vul){
 const h=read(hand),f=doubleShape(hand);
 if(!h||!f||!['NS','EW','All','Both','None'].includes(vul))return false;
 const own=vul==='All'||vul==='Both'||vul===('NS'.includes(seat)?'NS':'EW');
 const opp=vul==='All'||vul==='Both'||vul===('NS'.includes(seat)?'EW':'NS');
 // Conservative trial thresholds, not SEF promises. Require some shortage,
 // useful honours in both suits, stricter unfavourable vulnerability.
 return Math.min(...[...S].map(h.len))<=1&&h.p>=((own&&!opp)?12:10)&&
  h.points(f.major)>=2&&h.points(f.minor)>=3&&h.points(f.major)+h.points(f.minor)>=h.p*0.7;
}
export function multiLandyDoubleDecision({dealer,seat,history,hand,vul,nativeCall,landyCompetition}={}){
 const h=read(hand);if(!h||!SEATS.includes(dealer)||!SEATS.includes(seat)||!Array.isArray(history))return null;
 const a=[];for(const x of history){if(!x||x.seat!==currentTurnSeat(dealer,a)||!isCallLegal(a,x.call,x.seat))return null;a.push(x);}
 if(isAuctionOver(a)||currentTurnSeat(dealer,a)!==seat)return null;
 const bids=a.filter(x=>x.call!=='PASS'),c=bids.map(x=>x.call).join(' ');
 if(bids[0]?.call!=='1NT'||same(bids[0].seat,seat))return null;
 const r=(call,rule,done=false)=>isCallLegal(a,call,seat)?{call,rule:'multi-landy-x-'+rule,details:done?{}:{continuation:'multi-landy-x'}}:null;
 if(c==='1NT'){
  // Don't convert a native penalty double on an incompatible hand. The
  // experimental policy may actively intervene on a previously passed hand.
  if(doubleIntervene(hand,seat,vul))return r('X','open');
  return null;
 }
 if(bids[1]?.call!=='X'||!same(bids[1].seat,seat))return null;
 const counter=bids[1].seat===seat,f=doubleShape(hand);
 if(landyCompetition&&bids[2]&&!same(bids[2].seat,seat)){
  // Draft based on published examples, pending GC's exact agreements. After
  // a punitive redouble, pass asks the doubler to name their long minor;
  // an immediate suit is natural. After a suit intervention, partner is
  // released; only explicitly natural long-suit escapes and a minor relay
  // are imposed, otherwise pass in the weak zone. Never infer the meaning
  // of the opponent's transfer from its denomination alone.
  const opp=bids[2].call;
  if(!counter&&bids.length===3&&h.p<=10){
   const natural=[...S].filter(s=>h.len(s)>=6).sort((a,b)=>h.len(b)-h.len(a));
   const escape=natural.map(s=>[2,3].map(n=>n+s).find(x=>isCallLegal(a,x,seat))).find(Boolean);
   if(escape&&((opp==='XX')||(/^[2][CDHS]$/.test(opp)&&escape.startsWith('2'))))return r(escape,'competitive-natural-escape',false);
   if(opp==='XX')return r('PASS','redouble-minor-request');
   if(/^2[CDHS]$/.test(opp)&&h.len('C')>=4&&h.len('D')>=4&&!natural.length&&h.p>=5)return r('2NT','competitive-minor-request');
   if(/^[234][CDHS]$/.test(opp))return r('PASS','competitive-pass');
  }
  if(counter&&f&&bids.length===3&&opp==='XX')return r('2'+f.minor,'redouble-name-minor');
  if(counter&&f&&bids.length===4&&same(bids[3].seat,seat)){
   if(bids[3].call==='2NT'&&/^2[CDHS]$/.test(opp))return r('3'+f.minor,'competitive-name-minor');
   if(/^2[CDHS]$/.test(bids[3].call))return r('PASS','competitive-natural-stop',true);
  }
  if(!counter&&bids.length===4&&opp==='XX'&&same(bids[3].seat,seat)&&/^2[CD]$/.test(bids[3].call)&&h.p<=10){
   if(h.len(bids[3].call[1])>=2||Math.max(h.len('H'),h.len('S'))<4)return r('PASS','redouble-minor-stop',true);
   return r('2H','redouble-major-correct');
  }
  if(counter&&f&&bids.length===5&&opp==='XX'&&/^2[CD]$/.test(bids[3].call)&&bids[4].call==='2H')return r(f.major==='H'?'PASS':'2S','redouble-show-major',f.major==='H');
  if(!counter&&bids.length===6&&opp==='XX'&&bids[4].call==='2H'&&bids[5].call==='2S'&&h.p<=10)return r('PASS','redouble-major-stop',true);
  if(!counter&&bids.length===5&&bids[3].call==='2NT'&&/^3[CD]$/.test(bids[4].call)&&h.p<=10)return r('PASS','competitive-minor-stop',true);
  return null;
 }
 if(bids.slice(2).some(x=>!same(x.seat,seat)))return null;
 if(c==='1NT X'&&!counter){
  // Strong balanced penalty conversion only; exact split remains judgment.
  if(h.p>=12&&Math.min(...[...S].map(h.len))>=2&&[...S].filter(s=>h.points(s)>=3).length>=2)return r('PASS','penalty',true);
  // A weak or moderate hand: search a playable major with 4-3+ or prefer minor.
  // Very long majors use natural nonforcing escape rather than artificial relay.
  if(h.p<=10){
   if(h.len('H')>=6||h.len('S')>=6)return r(h.len('H')>=6?'2H':'2S','natural-six');
   if(Math.max(h.len('H'),h.len('S'))>=4&&Math.min(h.len('H'),h.len('S'))>=3)return r('2D','ask-major');
   if(Math.max(h.len('H'),h.len('S'))>=4&&Math.min(h.len('C'),h.len('D'))<=1)return r('2D','ask-major');
   return r('2C','ask-minor');
  }
  return null;
 }
 if(!counter&&h.p>10)return null;
 if(counter&&!f)return null;
 if(c==='1NT X 2C'&&counter)return r(f.minor==='C'?'PASS':'2D','name-minor',f.minor==='C');
 if(c==='1NT X 2D'&&counter)return r('2'+f.major,'name-major');
 if(/^1NT X 2[HS]$/.test(c)&&counter)return r('PASS','natural-stop',true);
 if(c==='1NT X 2C 2D'&&!counter)return r('PASS','minor-stop',true);
 if(/^1NT X 2D 2[HS]$/.test(c)&&!counter){
  if(h.len(c.at(-1))>=3)return r('PASS','major-stop',true);
  return r('2NT','ask-minor-fallback');
 }
 if(/^1NT X 2D 2[HS] 2NT$/.test(c)&&counter)return r('3'+f.minor,'name-minor-fallback');
 if(/^1NT X 2D 2[HS] 2NT 3[CD]$/.test(c)&&!counter)return r('PASS','fallback-stop',true);
 return null;
}
