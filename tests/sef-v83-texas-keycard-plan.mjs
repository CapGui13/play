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
const reference=process.env.SEF_DDS_REFERENCE||'top16';const old=JSON.parse(fs.readFileSync(reference+'/tables-top16.json')).boards,oldDDS=JSON.parse(fs.readFileSync(reference+'/dds-top16.json'));
for(let i=0;i<5;i++)for(const suit of 'SHDCN')assert.deepEqual(solve(old[i])[suit],oldDDS[i][suit]);
const initialSeed=Number(process.env.SEF_CORPUS_SEED||2026122661);assert(Number.isInteger(initialSeed)&&initialSeed>0&&initialSeed<=0xffffffff);let seed=initialSeed;const rng=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/2**32;};
const suits='SHDC',seats='NESW',ranks='AKQJT98765432',deck=[...suits].flatMap(s=>[...ranks].map(r=>s+r));
const deckIndices=Array.from({length:52},(_,i)=>i);
// Same Fisher-Yates and xorshift states, identical canonical hands; avoid
// repeated slice/includes work (verified exact on 10,000 sequential draws).
function random(){
 const a=deckIndices.slice();for(let i=51;i>0;i--){const j=Math.floor(rng()*(i+1)),v=a[i];a[i]=a[j];a[j]=v;}
 const hands={};for(let i=0;i<4;i++){const masks=[0,0,0,0];for(let j=i*13;j<(i+1)*13;j++){const v=a[j];masks[Math.floor(v/13)]|=1<<(v%13);}const parts=[];for(const m of masks){let s='';for(let j=0;j<13;j++)if(m&(1<<j))s+=ranks[j];parts.push(s);}hands[seats[i]]=parts.join('.');}return hands;
}
const hcp=h=>[...h].reduce((n,r)=>n+({A:4,K:3,Q:2,J:1}[r]||0),0),len=(h,s)=>h.split('.')[suits.indexOf(s)].length;
const shape=h=>h.split('.').map(x=>x.length).sort((a,b)=>b-a).join('');
const nt=h=>hcp(h)>=15&&hcp(h)<=17&&['4333','4432','5332'].includes(shape(h));
const major=h=>hcp(h)>=12&&hcp(h)<=17&&Math.max(len(h,'H'),len(h,'S'))>=5;
const randomOnly=Number(process.env.SEF_RANDOM_ONLY||0);assert(Number.isInteger(randomOnly)&&randomOnly>=0&&randomOnly<=5000);
const f=[{name:'short-other-clubs',n:120},{name:'short-other-diamonds',n:120},{name:'major-fit-slam',n:160}];
const weak=(r,o,long)=>nt(o)&&hcp(r)>=3&&hcp(r)<=7&&Math.min(len(r,'C'),len(r,'D'))===5&&Math.max(len(r,'C'),len(r,'D'))===long;
const strong=(r,o,m)=>nt(o)&&hcp(r)>=8&&hcp(r)<=17&&len(r,m)>=6&&Math.max(len(r,'H'),len(r,'S'))<4&&len(r,m==='C'?'D':'C')<5;
const cond={
 'short-other-clubs':(o,r)=>strong(r,o,'C')&&len(r,'D')<=1,
 'short-other-diamonds':(o,r)=>strong(r,o,'D')&&len(r,'C')<=1,
 'major-fit-slam':(o,r)=>hcp(o)>=13&&hcp(o)<=21&&hcp(r)>=12&&hcp(o)+hcp(r)>=28&&['H','S'].some(s=>len(o,s)>=5&&len(r,s)>=3),
 'weak-minors-55':(o,r)=>weak(r,o,5),
 'weak-minors-65':(o,r)=>weak(r,o,6),
 'strong-clubs-texas':(o,r)=>strong(r,o,'C'),
 'strong-diamonds-texas':(o,r)=>strong(r,o,'D'),
 'quantitative-54':(o,r)=>nt(o)&&hcp(r)>=14&&hcp(r)<=17&&Math.min(len(r,'C'),len(r,'D'))===4&&Math.max(len(r,'C'),len(r,'D'))===5&&Math.min(len(r,'H'),len(r,'S'))===1&&Math.max(len(r,'H'),len(r,'S'))===3
};
const vulPattern=['None','NS','EW','All','NS','EW','All','None','EW','All','None','NS','All','None','NS','EW'];
const dest=process.argv[2]||'stress-corpus';fs.mkdirSync(dest,{recursive:true});const checkpoint=path.join(dest,'checkpoint.json');
const prior=fs.existsSync(checkpoint)?JSON.parse(fs.readFileSync(checkpoint)):null;
if(prior)assert.equal(prior.initialSeed,initialSeed);const out=prior?.out||[],tables=prior?.tables||[],used=new Set(out.map(b=>JSON.stringify(b.hands)));let attempts=prior?.attempts||0;if(prior)seed=prior.seed;
function save(){const temp=checkpoint+'.tmp';fs.writeFileSync(temp,JSON.stringify({initialSeed,seed,attempts,out,tables}));fs.renameSync(temp,checkpoint);}
for(const group of f){
 let got=out.filter(b=>b.family===group.name).length;
 while(got<group.n){
  if(++attempts>20000000)throw Error('generator exhausted');
  const hands=random(),id=out.length+1,dealer=seats[(id-1)%4],i=seats.indexOf(dealer);
  if(!cond[group.name](hands[dealer],hands[seats[(i+2)%4]],hands[seats[(i+1)%4]],hands[seats[(i+3)%4]]))continue;
  const key=JSON.stringify(hands);if(used.has(key))continue;used.add(key);
  const b={id,dealer,vul:vulPattern[(id-1)%16],hands,family:group.name};
  out.push(b);got++;if(got%25===0)save();if(randomOnly&&got%100===0)console.log(group.name,got,'of',group.n);
 }
 console.log(group.name,got,'cumulative',out.length,'attempts',attempts);
}
save();fs.writeFileSync(path.join(dest,'parallel-plan.json'),JSON.stringify({seed0:initialSeed,attempts,boards:out,prefix:[],parts:4}));module._free(ptr);
console.log(JSON.stringify({boards:out.length,attempts,seed:initialSeed,ddsVerified:5}));
