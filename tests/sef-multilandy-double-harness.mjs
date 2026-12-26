// Fixed 1NT by dealer, opponents silent after intervention. Compare to
// 1NT undoubled all-pass, not to an actual full-auction match. No DDS used
// in any decision: only after the final auction.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {multiLandyDoubleDecision as decision,doubleIntervene} from '../creole/v1/sef-multilandy-double.mjs';
import {currentTurnSeat,isCallLegal,isAuctionOver,determineContract} from '../creole/v1/play-rules.mjs';
const S='NESW',side=s=>'NS'.includes(s)?'NS':'EW',same=(a,b)=>side(a)===side(b);
function score(c,tricks,vul){const v=['All','Both',side(c.declarer)].includes(vul),m=c.doubled==='XX'?4:c.doubled==='X'?2:1,needed=c.level+6;
 if(tricks<needed){const d=needed-tricks;return m===1?-(v?100:50)*d:-(v?200+(d-1)*300:100+Math.min(2,d-1)*200+Math.max(0,d-3)*300)*(m===4?2:1);}
 const base=(c.strain==='NT'?40+(c.level-1)*30:'HS'.includes(c.strain)?30*c.level:20*c.level)*m;
 return base+(base>=100?(v?500:300):50)+(c.level===6?(v?750:500):c.level===7?(v?1500:1000):0)+(m===2?50:m===4?100:0)+(tricks-needed)*(m===1?('CD'.includes(c.strain)?20:30):(v?200:100)*(m/2));
}
const t=[20,50,90,130,170,220,270,320,370,430,500,600,750,900,1100,1300,1500,1750,2000,2250,2500,3000,3500,4000];
function imp(x){return Math.sign(x)*t.filter(y=>Math.abs(x)>=y).length;}
const root=process.argv[2]||'landy-double-holdout',boards=JSON.parse(fs.readFileSync(root+'/tables-top16.json')).boards,dds=JSON.parse(fs.readFileSync(root+'/dds-top16.json'));
const results=[];
for(let i=0;i<boards.length;i++){
 const b=boards[i],interv=S[(S.indexOf(b.dealer)+1)%4],history=[{seat:b.dealer,call:'1NT'}],eligible=doubleIntervene(b.hands[interv],interv,b.vul);
 if(!eligible){results.push({id:b.id,family:b.family,eligible,complete:true,delta:0,imp:0});continue;}
 let unknown=false;
 while(!isAuctionOver(history)&&history.length<30){const seat=currentTurnSeat(b.dealer,history);
  const own=same(interv,seat);
  const q=own?decision({dealer:b.dealer,seat,history,hand:b.hands[seat],vul:b.vul}):{call:'PASS'};
  if(!q){unknown=true;break;}
  assert(isCallLegal(history,q.call,seat));history.push({seat,call:q.call});
 }
 if(unknown||!isAuctionOver(history)){results.push({id:b.id,family:b.family,eligible,complete:false,history});continue;}
 const c=determineContract(history),tricks=dds[i][c.strain==='NT'?'N':c.strain][c.declarer],base=score({level:1,strain:'NT',doubled:'',declarer:b.dealer},dds[i].N[b.dealer],b.vul),delta=base+score(c,tricks,b.vul)*(same(c.declarer,interv)?1:-1);
 results.push({id:b.id,family:b.family,eligible,complete:true,history,c,tricks,delta,imp:imp(delta)});
}
const summary={};for(const r of results){const x=summary[r.family]??={boards:0,eligible:0,uncovered:0,imp:0,wins:0,losses:0,ties:0,contracts:{}};x.boards++;x.eligible+=+r.eligible;if(!r.complete){x.uncovered++;continue;}x.imp+=r.imp;if(r.imp>0)x.wins++;else if(r.imp<0)x.losses++;else x.ties++;if(r.c){const k=r.c.level+r.c.strain+(r.c.doubled||'');x.contracts[k]=(x.contracts[k]||0)+1;}}
console.log(JSON.stringify(summary,null,2));fs.writeFileSync(process.argv[3]||'landy-double-harness.json',JSON.stringify({summary,results},null,2));
