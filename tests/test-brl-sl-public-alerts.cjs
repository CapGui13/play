'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const src=process.argv[2]||path.resolve(__dirname,'..'),ctx=vm.createContext({});
const read=f=>fs.readFileSync(path.join(src,f),'utf8');vm.runInContext(read('bidding-rules.js')+'\n'+read('brl/brl-public-alerts.js'),ctx);
const alert=ctx.BrlSlPublicAlerts.publicAlert,S='NESW',prefix='BRL-SL · choix réseau 97%',make=(d,calls)=>calls.map((call,i)=>({seat:S[(S.indexOf(d)+i)%4],call,explanation:prefix}));
const positives=[
 ['2C','2♣ fort'],['2C PASS 2D','2♦ d’attente probable'],
 ['1NT PASS 2C','Stayman probable'],['1NT PASS 2D','Texas cœur probable'],['1NT PASS 2H','Texas pique probable'],['1NT PASS 2S','Relais mineur probable'],
 ['1NT PASS 2C PASS 2D','Réponse Stayman probable'],['1NT PASS 2C PASS 2H','Réponse Stayman probable'],['1NT PASS 2C PASS 2S','Réponse Stayman probable'],['1NT PASS 2C PASS 2NT','Réponse Stayman probable'],
 ['1NT PASS 2D PASS 2H','Rectification Texas cœur probable'],['1NT PASS 2D PASS 3H','Rectification Texas cœur probable'],
 ['1NT PASS 2H PASS 2S','Rectification Texas pique probable'],['1NT PASS 2H PASS 3S','Rectification Texas pique probable'],
 ['1NT PASS 2S PASS 3C','Rectification du relais mineur probable'],
 ['1H PASS 3H PASS 4NT','Blackwood probable'],['1S PASS 3S PASS 4NT','Blackwood probable'],
 ...['H','S'].flatMap(m=>['C','D','H'].map(c=>['1'+m+' PASS 3'+m+' PASS 4NT PASS 5'+c,'Réponse Blackwood probable']))];
let n=0;
for(const d of S)for(let lead=0;lead<4;lead++){
 for(const [seq,title] of positives){
  const h=make(d,[...Array(lead).fill('PASS'),...seq.split(' ')]),i=h.length-1;
  Object.defineProperty(h[i],'hand',{get(){throw Error('private data access')}});
  assert(alert(d,h,i)?.title.startsWith(title),seq);assert.match(alert(d,h,i).text,/pas un accord de système garanti/);n+=2;
  for(const value of ['PONS','Creole SEF','BRL-RL · choix réseau 97%','BRL-RL-FSP · choix réseau 97%','BRL-SL','BRL-SL · choix réseau 101%',undefined]){
   h[i].explanation=value;assert.equal(alert(d,h,i),null);n++;
  }
  h[i].explanation=prefix+' · garde-fou cohérence';assert(alert(d,h,i)?.title.startsWith(title));n++;
 }
 for(const seq of ['1NT X 2D','1NT PASS PASS 2D','1NT PASS 2NT','1NT PASS 3C','1NT PASS 4NT','1NT PASS 2D X 2H','1S PASS 4NT','1H PASS 2H PASS 4NT','1H PASS 3H X 4NT','1S PASS 3S PASS 4NT PASS 5S','3NT','2D','1C PASS 2C']){
  const h=make(d,[...Array(lead).fill('PASS'),...seq.split(' ')]);assert.equal(alert(d,h,h.length-1),null,seq);n++;
 }
}
console.log('PASS '+n+' assertions SL alerts, separate provenance, four seats/leading passes, legal uninterrupted exact sequences; no hidden hands');
