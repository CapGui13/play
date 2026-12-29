const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const src=process.argv[2]||path.resolve(__dirname,'..'),ctx=vm.createContext({});
const read=f=>fs.readFileSync(path.join(src,f),'utf8');
vm.runInContext(read('bidding-rules.js')+'\n'+read('brl/brl-public-alerts.js'),ctx);
const alert=ctx.BrlRlPublicAlerts.publicAlert;
const S='NESW',prefix='BRL-RL · choix réseau 97%',make=(d,calls)=>calls.map((call,i)=>({seat:S[(S.indexOf(d)+i)%4],call,explanation:prefix}));
let n=0;
for(const d of S){
 for(const [call,title] of [['2C','Stayman probable'],['2D','Texas cœur probable'],['2H','Texas pique probable'],['2S','Relais mineur probable']]){
  const h=make(d,['1NT','PASS',call]);Object.defineProperty(h[2],'hand',{get(){throw Error('private data access')}});
  assert.equal(alert(d,h,2).title,title);assert.match(alert(d,h,2).text,/pas un accord de système garanti/);n+=2;
  for(const value of ['PONS','Creole · SEF','BRL-SL · choix réseau 97%','BRL-RL-FSP · choix réseau 97%','BRL-RL','BRL-RL · choix réseau 101%',undefined]){
   h[2].explanation=value;assert.equal(alert(d,h,2),null);n++;
  }
  h[2].explanation=prefix+' · garde-fou cohérence';assert.equal(alert(d,h,2).title,title);n++;
  h[2].seat=d;assert.equal(alert(d,h,2),null);n++;
 }
 for(const calls of [['PASS','PASS','PASS','2C'],['2C']]){const h=make(d,calls);assert.match(alert(d,h,h.length-1).text,/au moins 20 points H/);n++;}
 for(const calls of [['1NT','X','2D'],['1NT','PASS','PASS','2D'],['PASS','1NT','PASS','2D'],['1NT','PASS','2NT'],['1NT','PASS','3C'],['1NT','PASS','2D','PASS','2H'],['3NT'],['2D'],['1H','PASS','2NT'],['1S','PASS','4NT'],['1NT','PASS','1D'],['PASS','PASS','PASS','PASS','2C']]){
  const h=make(d,calls);assert.equal(alert(d,h,h.length-1),null);n++;
 }
}
console.log('PASS '+n+' assertions public-only BRL-RL alerts, four orientations, malformed/competitive/natural/ambiguous sequences suppressed');
