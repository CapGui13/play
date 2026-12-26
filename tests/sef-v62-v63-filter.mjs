// Necessary opening-prefix and own-hand conditions; exact zero influence
// on excluded boards since both experimental rules return null for all turns.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {fitEvaluation} from '../creole/v1/sef-conventions.mjs';
const [mode,src,drDir,regDir]=process.argv.slice(2),read=x=>JSON.parse(fs.readFileSync(x)),save=(p,v)=>fs.writeFileSync(p,JSON.stringify(v));
let boards,ref,dds,plan;
if(mode==='old'){boards=read(path.join(src,'tables-top16.json')).boards;dds=read(path.join(src,'dds-top16.json'));ref=read('random-holdout-v37-v37.json').results;}
else{plan=read(path.join(src,'parallel-plan.json'));boards=plan.boards;ref=read(path.join(src,'prefixes.json'));}
assert.equal(boards.length,ref.length);
const prefix=h=>h.slice(0,h.findIndex(x=>x.call!=='PASS')<0?4:h.findIndex(x=>x.call!=='PASS')+1);
const regular=h=>['4333','4432','5332'].includes(h.split('.').map(x=>x.length).sort((a,b)=>b-a).join(''));
const D=[],R=[];
for(let i=0;i<boards.length;i++){
 const d=boards[i],r=ref[i];assert.equal(d.id,r.id);let dr=false,re=false;
 for(const side of ['ns','ew']){
  const h=prefix(r[side].history),last=h.at(-1),own=s=>side.toUpperCase().includes(s);
  if(last.call==='1NT'&&!own(last.seat)&&[...side.toUpperCase()].some(s=>regular(d.hands[s])))re=true;
  if(/^1[HS]$/.test(last.call)&&own(last.seat)&&h.length>=3){
   const p=[...side.toUpperCase()].find(s=>s!==last.seat),f=fitEvaluation(d.hands[p],last.call[1],5);
   if(f&&[3,4].includes(f.trumps)&&f.hld>=11&&f.hld<=12&&h.slice(0,-1).some(x=>x.seat===p&&x.call==='PASS'))dr=true;
  }
 }if(dr)D.push(i);if(re)R.push(i);
}
for(const [target,idx] of [[drDir,D],[regDir,R]]){
 fs.mkdirSync(target,{recursive:true});const chosen=idx.map(i=>boards[i]),eligible=new Set(idx);
 save(path.join(target,'filter-manifest.json'),{total:boards.length,eligible:idx.length,excluded:boards.length-idx.length,eligibleIds:chosen.map(b=>b.id),excludedIds:boards.filter((b,i)=>!eligible.has(i)).map(b=>b.id),necessary:'real first nonpass plus actual hand shape and same side'});
 if(mode==='old'){save(path.join(target,'tables-top16.json'),{boards:chosen});save(path.join(target,'dds-top16.json'),idx.map(i=>dds[i]));}
 else save(path.join(target,'parallel-plan.json'),{...plan,boards:chosen,prefix:[],parts:4});
 console.log(target,idx.length,'/',boards.length);
}
