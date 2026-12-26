// Local loopback HTTP + Worker transport proof, no Railway/production access.
import fs from 'node:fs';
import {prepareSefRequest,resolveSefResponse} from '../creole/v1/sef-single-call-adapter.mjs';
const positions=[];
for(const [dir,file] of [['random-v45-holdout','random-v45-holdout-candidate.json'],['gc-double-v38-holdout','gc-double-v38-gcx.json'],['gc-minor-v38-holdout','gc-minor-v43-55.json']]){
 const boards=new Map(JSON.parse(fs.readFileSync(dir+'/tables-top16.json')).boards.map(b=>[b.id,b])),res=JSON.parse(fs.readFileSync(file)).results;
 for(const [bi,b] of res.entries())for(const team of ['ns','ew']){
  let pending=false,profileBlocked=false;const auction=b[team],acts=new Map(auction.activations.map(x=>[x.at,x])),board=boards.get(b.id);
  for(const [i,step] of auction.history.entries()){
   if(!team.toUpperCase().includes(step.seat))continue;
   const act=acts.get(i),expected=act?.base??step.call;
   const p=prepareSefRequest({profile:'v45',dealer:board.dealer,seat:step.seat,hand:board.hands[step.seat],vul:board.vul,history:auction.history.slice(0,i),pending,profileBlocked});
   if(bi<3||p.requiresMask||act?.rule?.startsWith('gc'))positions.push({prepared:p,expected,final:step.call,rule:act?.rule??null});
   const r=resolveSefResponse(p,{call:expected});pending=r.pending;profileBlocked=r.profileBlocked;
  }
 }
}
fs.writeFileSync("tests/browser-mask-fixture/positions.json",JSON.stringify(positions.map(({prepared,expected})=>({packet:{action:"bid",...prepared.request},expected}))))
console.log(positions.length)
