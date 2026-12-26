// Fixed-seed conditional sampling, not conditioned on model outputs/DD.
// Uniform within each sampled 5431 orientation, then 15--17 balanced opener.
// Reuse DDS parallel workers on the generated plan; all hands are offline.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const dir=process.argv[2];assert(dir);
const seed0=Number(process.env.SEF_CORPUS_SEED),n=Number(process.env.SEF_RANDOM_ONLY);assert(Number.isInteger(seed0)&&seed0>0&&Number.isInteger(n)&&n>=1&&n<=5000);
fs.mkdirSync(dir,{recursive:true});const target=path.join(dir,'parallel-plan.json');
if(fs.existsSync(target)){const p=JSON.parse(fs.readFileSync(target));assert.equal(p.seed0,seed0);assert.equal(p.boards.length,n);console.log('existing plan',p.boards.length);process.exit(0);}
let seed=seed0;const rand=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/2**32;};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const seats='NESW',suits='SHDC',ranks='AKQJT98765432',H={A:4,K:3,Q:2,J:1},hcp=h=>[...h].reduce((n,r)=>n+(H[r]||0),0),shape=h=>h.split('.').map(s=>s.length).sort((a,b)=>b-a).join('');
const pack=x=>[0,1,2,3].map(s=>x.filter(v=>Math.floor(v/13)===s).sort((a,b)=>a-b).map(v=>ranks[v%13]).join('')).join('.');
const boards=[],used=new Set();let attempts=0;const vul=['None','NS','EW','All','NS','EW','All','None','EW','All','None','NS','All','None','NS','EW'];
while(boards.length<n){
 attempts++;const l=[1,3,4,5];if(rand()<.5)[l[0],l[1]]=[l[1],l[0]];if(rand()<.5)[l[2],l[3]]=[l[3],l[2]];
 const resp=[],remaining=[];
 for(let s=0;s<4;s++){const x=shuffle(Array.from({length:13},(_,i)=>13*s+i));resp.push(...x.slice(0,l[s]));remaining.push(...x.slice(l[s]));}
 const r=pack(resp);if(hcp(r)<10||hcp(r)>16)continue;
 shuffle(remaining);const open=pack(remaining.slice(0,13));if(hcp(open)<15||hcp(open)>17||!['4333','4432','5332'].includes(shape(open)))continue;
 const id=boards.length+1,i=(id-1)%4,dealer=seats[i],hands={};hands[dealer]=open;hands[seats[(i+2)%4]]=r;hands[seats[(i+1)%4]]=pack(remaining.slice(13,26));hands[seats[(i+3)%4]]=pack(remaining.slice(26));
 const key=JSON.stringify(hands);if(used.has(key))continue;used.add(key);boards.push({id,dealer,vul:vul[(id-1)%16],hands,family:'gc54-conditional'});
}
const plan={seed0,attempts,boards,prefix:[],parts:4};fs.writeFileSync(target+'.tmp',JSON.stringify(plan));fs.renameSync(target+'.tmp',target);console.log(JSON.stringify({boards:n,attempts,seed0}));
