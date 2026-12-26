import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gamblingMinor,gambling3NTDecision} from '../creole/v1/sef-opening-conventions.mjs';
import {isAuctionOver,currentTurnSeat,isCallLegal,determineContract} from '../creole/v1/play-rules.mjs';
const dir=process.argv[2]||'gambling-holdout',a=JSON.parse(fs.readFileSync(path.join(dir,'tables-top16.json'))).boards,d=JSON.parse(fs.readFileSync(path.join(dir,'dds-top16.json')));assert.equal(a.length,d.length);
const seats='NESW',side=s=>'NS'.includes(s)?'NS':'EW';
function score(c,tricks,vul){const needed=c.level+6;if(tricks<needed)return -(vul?100:50)*(needed-tricks);const base=c.strain==='NT'?40+(c.level-1)*30:c.level*('HS'.includes(c.strain)?30:20);return base+(base>=100?(vul?500:300):50)+(c.level===6?(vul?750:500):c.level===7?(vul?1500:1000):0)+(tricks-needed)*('CD'.includes(c.strain)?20:30);}
const imp=x=>Math.sign(x)*[20,50,90,130,170,220,270,320,370,430,500,600,750,900,1100,1300,1500,1750,2000,2250,2500,3000,3500,4000].filter(t=>Math.abs(x)>=t).length;
const records=[],by={};let controls=0,uncovered=0,illegal=0,delta=0;
for(let i=0;i<a.length;i++){
 const b=a[i],m=gamblingMinor(b.hands[b.dealer]),responder=seats[(seats.indexOf(b.dealer)+2)%4],history=[];
 if(!m){assert.equal(b.family,'gambling-side-honour-control');assert.equal(gambling3NTDecision({dealer:b.dealer,seat:b.dealer,hand:b.hands[b.dealer],history}),null);controls++;continue;}
 assert.equal(b.family,'gambling-strict');
 let unresolved=false;
 while(!isAuctionOver(history)&&history.length<24){
  const seat=currentTurnSeat(b.dealer,history);
  const c=side(seat)===side(b.dealer)?gambling3NTDecision({dealer:b.dealer,seat,hand:b.hands[seat],history}):{call:'PASS'};
  if(!c){unresolved=true;break;}
  if(!isCallLegal(history,c.call,seat)){illegal++;unresolved=true;break;}
  history.push({seat,call:c.call});
 }
 if(unresolved){uncovered++;records.push({id:b.id,minor:m,uncovered:true,history});continue;}
 const c=determineContract(history);assert(c);
 const v=b.vul==='All'||b.vul===side(c.declarer);
 const tricks=d[i][c.strain==='NT'?'N':c.strain][c.declarer],s=score(c,tricks,v);
 // Fixed weak pass-or-correct alternative 4C: responder declares C;
 // opener declares D after correction. Use the same board/vulnerability.
 const ref={level:4,strain:m,declarer:m==='C'?responder:b.dealer};
 const rt=d[i][m][ref.declarer],r=score(ref,rt,v);
 delta+=imp(s-r);
 const z=by[c.contractString]??={n:0,made:0,impVsFixed4m:0};z.n++;z.made+=Number(tricks>=c.level+6);z.impVsFixed4m+=imp(s-r);
 records.push({id:b.id,minor:m,history,contract:c,tricks,score:s,reference4m:ref,referenceTricks:rt,impVsFixed4m:imp(s-r)});
}
const summary={boards:a.length,controls,uncovered,illegal,complete:records.length-uncovered,impVsFixed4m:delta,contracts:by,warning:'Opponent forced pass; no claim about competitive strength or native GIB matchup.'};
console.log(JSON.stringify(summary));fs.writeFileSync(process.argv[3]||'gambling-contract-choice-results.json',JSON.stringify({summary,records},null,2));
