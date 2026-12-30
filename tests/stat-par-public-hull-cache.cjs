'use strict';
// Exercise the production functions in isolation; compare all output fields
// against the uncached reference and count only successful public hull reuse.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const app=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8');
const source=app.slice(app.indexOf('function statisticalParAuctionSignature'),app.indexOf('function contractChanceBuildCandidates'));
const stat=require('../statistical-par.js');
let calls=0,mode='ok';
const engine={loaded:true,infer(d,h){
    assert.deepEqual(Object.keys(d).sort(),['dealer','vulnerable']);
    assert(h.every(x=>Object.keys(x).length===1&&'call'in x));
    calls++;
    if(mode==='throw')throw Error('offline');
    if(mode==='null')return null;
    const min=(d.dealer==='E'?2:1)+(d.vulnerable==='Both'?1:0)+h.length;
    return {announced:Array.from({length:4},(_,i)=>({hcp:{min:i===0?min:0,max:37},lengths:[]}))};
}};
const window={PonsEngine:engine,PlayStatisticalPar:{...stat}};
const sand=vm.createContext({window});
vm.runInContext('let statisticalParPublicHullCache=new WeakMap();'+source,sand);
const f=(d,c)=>JSON.parse(JSON.stringify(sand.statisticalParPublicConditioning(d,c)));
const d={dealer:'N',vulnerable:'None',auctionHistory:[{call:'1NT',private:'ignored'}],hands:{N:{S:'AK'}}};
const ns={randomizedSeats:['E','W']},ew={randomizedSeats:['N','S']};
// Compare with independent un-cached reference for either side.
function expected(d,c){
    const signature=d.auctionHistory.map(x=>String(x.call||'').trim().toUpperCase()).join(' ');
    const inferred=engine.infer({dealer:d.dealer,vulnerable:d.vulnerable},d.auctionHistory.map(x=>({call:String(x.call||'')})));
    const constraints=stat.publicConstraintsFromPonsInference(inferred,d.dealer,d.auctionHistory.length);
    const informative=stat.constraintsAreInformative(c,constraints);
    return {key:informative?'pons-public-semantic:'+sand.statisticalParStableJson(constraints):'raw',informative,constraints:informative?constraints:null,signature,source:informative?'PONS public auction hulls':null};
}
for(const mutation of [
    ()=>{},()=>d.auctionHistory.push({call:'PASS'}),()=>d.auctionHistory[1].call='1H',
    ()=>d.auctionHistory.pop(),()=>d.dealer='E',()=>d.vulnerable='Both'
]){
    mutation();
    const ens=expected(d,ns),eew=expected(d,ew);
    const before=calls;
    for(let i=0;i<100;i++){assert.deepEqual(f(d,ns),ens);assert.deepEqual(f(d,ew),eew);}
    assert.equal(calls-before,1);
}
let n=calls;d.hands.N.S='Q';d.auctionHistory[0].private='other';f(d,ns);assert.equal(calls,n,'private data cannot affect the hull cache');
const previous=engine.infer;engine.infer=function(...args){return previous.apply(this,args);};f(d,ns);assert.equal(calls,++n,'new infer function invalidates cache');
const cv=window.PlayStatisticalPar.publicConstraintsFromPonsInference;window.PlayStatisticalPar.publicConstraintsFromPonsInference=(...args)=>cv(...args);f(d,ns);assert.equal(calls,++n,'new converter invalidates cache');
// No successful cache on transient errors, not-ready engines, or null inference.
const fresh={...d,auctionHistory:[{call:'1C'}]};
engine.loaded=false;mode='null';assert.equal(f(fresh,ns).key,'raw');assert.equal(f(fresh,ns).key,'raw');assert.equal(calls,n+2);
engine.loaded=true;mode='throw';assert.equal(f(fresh,ns).error,'offline');assert.equal(f(fresh,ns).error,'offline');assert.equal(calls,n+4);
mode='null';f(fresh,ns);f(fresh,ns);assert.equal(calls,n+6);
mode='ok';const a=f(fresh,ns);assert.deepEqual(f(fresh,ns),a);assert.equal(calls,n+7);
window.PonsEngine={...engine};f(fresh,ns);assert.equal(calls,n+8);
console.log('PASS 1200 equivalent conditions; per-side constraints, history backtracking, dealer/vul, hidden data, engine/converter identity, readiness + failures.');
