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
const openingStress=process.env.SEF_OPENING_STRESS==='1';const f=randomOnly?[{name:'random',n:randomOnly}]:openingStress?['roudi-five','roudi-weak-club','strong-22-23','strong-24-plus','weak-6D','strong-20-21-control'].map(name=>({name,n:50})):['random','nt-invite','minor-texas','double-stayman','major-limit-or-gf','multi-landy','slam-fit'].map(name=>({name,n:name==='random'?150:50}));
const cond={
 random:()=>true,
 'nt-invite':(o,p)=>nt(o)&&hcp(p)>=8&&hcp(p)<=9&&Math.max(len(p,'H'),len(p,'S'))<4,
 'minor-texas':(o,p)=>nt(o)&&hcp(p)<=7&&Math.max(len(p,'C'),len(p,'D'))>=6&&Math.max(len(p,'H'),len(p,'S'))<4,
 'double-stayman':(o,p)=>nt(o)&&hcp(p)>=10&&hcp(p)<=15&&['4333','4432'].includes(shape(p))&&Math.min(len(p,'H'),len(p,'S'))>=3&&!(len(p,'H')===4&&len(p,'S')===4),
 'major-limit-or-gf':(o,p)=>major(o)&&['H','S'].some(s=>{const x=fitEvaluation(p,s,5);return len(o,s)>=5&&x&&x.trumps>=3&&x.trumps<=4&&x.hld>=11&&x.hld<=16;}),
 'multi-landy':(o,p,e)=>nt(o)&&hcp(e)>=8&&hcp(e)<=16&&!!multiLandyShape(e)?.call,
 'slam-fit':(o,p)=>hcp(o)+hcp(p)>=29&&['H','S'].some(s=>len(o,s)>=5&&len(p,s)>=3)&&hcp(o)>=12&&hcp(p)>=11,
 'roudi-five':(o,p)=>hcp(o)>=12&&hcp(o)<=14&&['4333','4432','5332'].includes(shape(o))&&Math.max(len(o,'H'),len(o,'S'))<5&&hcp(p)>=10&&hcp(p)<=14&&Math.max(len(p,'H'),len(p,'S'))===5,
 'roudi-weak-club':(o,p)=>hcp(o)>=12&&hcp(o)<=14&&['4333','4432','5332'].includes(shape(o))&&Math.max(len(o,'H'),len(o,'S'))<5&&hcp(p)>=5&&hcp(p)<=9&&Math.max(len(p,'H'),len(p,'S'))===4&&len(p,'C')>=6,
 'strong-22-23':o=>hcp(o)>=22&&hcp(o)<=23&&['4333','4432','5332'].includes(shape(o)),
 'strong-24-plus':o=>hcp(o)>=24,
 'weak-6D':o=>hcp(o)>=6&&hcp(o)<=10&&len(o,'D')===6&&Math.max(len(o,'H'),len(o,'S'))<4,
 'strong-20-21-control':o=>hcp(o)>=20&&hcp(o)<=21&&['4333','4432','5332'].includes(shape(o))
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
