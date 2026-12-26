import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gcSpecificKeycardContinuation as rule} from '../creole/v1/sef-confirmed-v38.mjs';
const [source,baseline,dest]=process.argv.slice(2);const boards=JSON.parse(fs.readFileSync(path.join(source,'tables-top16.json'))).boards,dds=JSON.parse(fs.readFileSync(path.join(source,'dds-top16.json'))),results=JSON.parse(fs.readFileSync(baseline)).results;assert.equal(boards.length,results.length);fs.mkdirSync(dest,{recursive:true});let selected=[],events=[];
for(let i=0;i<boards.length;i++){const b=boards[i],r=results[i];assert.equal(b.id,r.id);let affected=false;
 for(const side of ['ns','ew']){let h=[];const acts=new Map(r[side].activations.map(a=>[a.at,a]));for(const e of r[side].history){if(side.toUpperCase().includes(e.seat)){
 const p=rule({dealer:b.dealer,seat:e.seat,history:h,hand:b.hands[e.seat],nativeCall:acts.get(h.length)?.base??e.call,strongMinorTexasKeycards:process.env.SEF_GC_STRONG_MINOR_TEXAS==='1'});if(p){affected=true;events.push({id:b.id,side,seat:e.seat,history:h.map(x=>x.call),original:e.call,proposal:p.call,rule:p.rule});}
 }h.push(e);}}
 if(affected)selected.push(i);
}
fs.writeFileSync(path.join(dest,'tables-top16.json'),JSON.stringify({boards:selected.map(i=>boards[i])}));fs.writeFileSync(path.join(dest,'dds-top16.json'),JSON.stringify(selected.map(i=>dds[i])));fs.writeFileSync(path.join(dest,'eligibility.json'),JSON.stringify({total:boards.length,eligible:selected.map(i=>boards[i].id),events},null,2));console.log(JSON.stringify({total:boards.length,eligible:selected.length,events}));
