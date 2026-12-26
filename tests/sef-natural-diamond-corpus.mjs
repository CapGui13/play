// Fixed-seed independent synthetic stress corpus, actual DDS WASM. Run once before scoring.
// Families condition on distribution only (not model outputs/IMP), no rejection by result.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fitEvaluation,multiLandyShape} from '../creole/v1/sef-conventions.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url),ddsRoot=process.env.DDS_ROOT||path.resolve('dds');
const jsPath=path.join(ddsRoot,'dds_web_wasm.js'),wasm=fs.readFileSync(path.join(ddsRoot,'dds_web_wasm.wasm'));
const hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(hash(fs.readFileSync(jsPath)),'e9387e1c6fbde116199ca0d41bbdeff7e3ba35e927cca19da1c026ddfbd95066');
assert.equal(hash(wasm),'064b7f7b08a05b52e4f9afab3ab8d37d1969cb00ba5cffef48726652aea13061');
const factory=require(jsPath);
const module=await factory({wasmBinary:wasm});
const ptr=module._malloc(80);assert(ptr);
function solve(b){
 const pbn='N:'+[...'NESW'].map(s=>b.hands[s]).join(' ');
 const rc=module.ccall('dds_web_calc_table','number',['string','number'],[pbn,ptr]);assert.equal(rc,1);
 let n=0;const out={};for(const suit of 'SHDCN'){out[suit]={};for(const seat of 'NESW'){const v=module.getValue(ptr+4*n++,'i32');assert(Number.isInteger(v)&&v>=0&&v<=13);out[suit][seat]=v;}}
 return out;
}
const old=JSON.parse(fs.readFileSync('top16/tables-top16.json')).boards,oldDDS=JSON.parse(fs.readFileSync('top16/dds-top16.json'));
for(let i=0;i<5;i++)for(const suit of 'SHDCN')assert.deepEqual(solve(old[i])[suit],oldDDS[i][suit]);
const initialSeed=Number(process.env.SEF_CORPUS_SEED||2026122601);assert(Number.isInteger(initialSeed)&&initialSeed>0&&initialSeed<=0xffffffff);let seed=initialSeed;const rng=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/2**32;};
const suits='SHDC',seats='NESW',ranks='AKQJT98765432',deck=[...suits].flatMap(s=>[...ranks].map(r=>s+r));
function random(){
 const a=[...deck];for(let i=51;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
 return Object.fromEntries([...seats].map((s,i)=>[s,[...suits].map(su=>[...ranks].filter(r=>a.slice(i*13,i*13+13).includes(su+r)).join('')).join('.')]));
}
const hcp=h=>[...h].reduce((n,r)=>n+({A:4,K:3,Q:2,J:1}[r]||0),0),len=(h,s)=>h.split('.')[suits.indexOf(s)].length;
const shape=h=>h.split('.').map(x=>x.length).sort((a,b)=>b-a).join('');
const nt=h=>hcp(h)>=15&&hcp(h)<=17&&['4333','4432','5332'].includes(shape(h));
const major=h=>hcp(h)>=12&&hcp(h)<=17&&Math.max(len(h,'H'),len(h,'S'))>=5;
const randomOnly=Number(process.env.SEF_RANDOM_ONLY||0);assert(Number.isInteger(randomOnly)&&randomOnly>=0&&randomOnly<=5000);
const f=[{name:'diamond-weak-return',n:100},{name:'club-weak-canape',n:100},{name:'roudi-strong-control',n:100}];
const major4=p=>Math.max(len(p,'H'),len(p,'S'))===4;
const op=o=>hcp(o)>=12&&hcp(o)<=14&&['4333','4432','5332'].includes(shape(o))&&Math.max(len(o,'S'),len(o,'H'))<4;
const cond={
 'diamond-weak-return':(o,p)=>op(o)&&len(o,'D')>=4&&len(o,'D')>=len(o,'C')&&major4(p)&&len(p,'D')>=5&&hcp(p)>=5&&hcp(p)<=9,
 'club-weak-canape':(o,p)=>op(o)&&len(o,'C')>len(o,'D')&&major4(p)&&len(p,'D')>=5&&hcp(p)>=5&&hcp(p)<=9,
 'roudi-strong-control':(o,p)=>op(o)&&Math.max(len(p,'H'),len(p,'S'))===5&&hcp(p)>=11&&hcp(p)<=15
};
const vulPattern=['None','NS','EW','All','NS','EW','All','None','EW','All','None','NS','All','None','NS','EW'];
const dest=process.argv[2]||'stress-corpus';fs.mkdirSync(dest,{recursive:true});const checkpoint=path.join(dest,'checkpoint.json');
const prior=fs.existsSync(checkpoint)?JSON.parse(fs.readFileSync(checkpoint)):null;
if(prior)assert.equal(prior.initialSeed,initialSeed);const out=prior?.out||[],tables=prior?.tables||[],used=new Set(out.map(b=>JSON.stringify(b.hands)));let attempts=prior?.attempts||0;if(prior)seed=prior.seed;
function save(){const temp=checkpoint+'.tmp';fs.writeFileSync(temp,JSON.stringify({initialSeed,seed,attempts,out,tables}));fs.renameSync(temp,checkpoint);}
for(const group of f){
 let got=out.filter(b=>b.family===group.name).length;
 while(got<group.n){
  if(++attempts>2000000)throw Error('generator exhausted');
  const hands=random(),id=out.length+1,dealer=seats[(id-1)%4],i=seats.indexOf(dealer);
  if(!cond[group.name](hands[dealer],hands[seats[(i+2)%4]],hands[seats[(i+1)%4]]))continue;
  const key=JSON.stringify(hands);if(used.has(key))continue;used.add(key);
  const b={id,dealer,vul:vulPattern[(id-1)%16],hands,family:group.name};
  out.push(b);tables.push(solve(b));got++;if(got%25===0)save();if(randomOnly&&got%100===0)console.log(group.name,got,'of',group.n);
 }
 console.log(group.name,got,'cumulative',out.length,'attempts',attempts);
}
save();fs.writeFileSync(path.join(dest,'tables-top16.json'),JSON.stringify({boards:out}));fs.writeFileSync(path.join(dest,'dds-top16.json'),JSON.stringify(tables));module._free(ptr);
console.log(JSON.stringify({boards:out.length,attempts,seed:initialSeed,ddsVerified:5}));
