'use strict';
// Fixed corpus and interleaved timing: compare every candidate result against
// the previous released DDS full table AND the previous all-leads calculation.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {performance}=require('node:perf_hooks');
const root=path.join(__dirname,'..');
function stem(s){return path.join(root,'dds',s)}
async function load(s) {
    const m=await require(stem(s+'.js'))({wasmBinary:fs.readFileSync(stem(s+'.wasm'))});
    return {m, ptr:m._malloc(160)};
}
function table(x,pbn){const {m,ptr}=x;assert.equal(m.ccall('dds_web_calc_table','number',['string','number'],[pbn,ptr]),1);return Array.from({length:20},(_,i)=>m.getValue(ptr+4*i,'i32'));}
function leads(x,pbn,trump,first){const {m,ptr}=x;assert.equal(m.ccall('dds_web_solve_leads','number',['string','number','number','number'],[pbn,trump,first,ptr]),1);const n=m.getValue(ptr,'i32');assert(n>=1&&n<=13);return 13-Math.max(...Array.from({length:n},(_,i)=>m.getValue(ptr+4*(3+3*i),'i32')));}
function contract(x,pbn,trump,first){const {m,ptr}=x;assert.equal(m.ccall('dds_web_solve_contract','number',['string','number','number','number'],[pbn,trump,first,ptr]),1);return 13-m.getValue(ptr,'i32');}
function randomDeals(n) {
    let seed=0x20261230;
    function next(max){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%max;}
    const ranks='AKQJT98765432';
    const result=[];
    for(let k=0;k<n;k++){
        const cards=Array.from({length:52},(_,i)=>i);
        for(let i=51;i>0;i--){const j=next(i+1);[cards[i],cards[j]]=[cards[j],cards[i]];}
        result.push('N:'+Array.from({length:4},(_,h)=>Array.from({length:4},(_,s)=>cards.slice(13*h,13*h+13).filter(c=>Math.floor(c/13)===s).sort((a,b)=>a-b).map(c=>ranks[c%13]).join('')).join('.')).join(' '));
    }
    return result;
}
(async()=>{
    const old=await load('dds_web_wasm'), fast=await load('dds_web_contract_v1');
    assert.equal(typeof fast.m._dds_web_solve_contract,'function');
    const real=[...fs.readFileSync(path.join(root,'donnes/RDM100.pbn'),'utf8').matchAll(/\[Deal "(N:[^"]+)"\]/g)].map(x=>x[1]).slice(0,8);
    assert.equal(real.length,8);
    const boards=[...real,...randomDeals(22)];
    // Warm both runtimes independently; setup/compilation not included in timing.
    assert.deepEqual(table(old,boards[0]),table(fast,boards[0]));
    assert.equal(leads(old,boards[0],4,1),contract(fast,boards[0],4,1));
    let before=0,after=0,oldTables=0,newTables=0,cells=0;
    for(const [b,pbn] of boards.entries()){
        let t=performance.now();const expected=table(old,pbn);oldTables+=performance.now()-t;
        t=performance.now();assert.deepEqual(table(fast,pbn),expected,'full table board '+b);newTables+=performance.now()-t;
        for(let strain=0;strain<5;strain++)for(let declarer=0;declarer<4;declarer++){
            const first=(declarer+1)%4;let a,c;
            const prev=()=>{const t=performance.now();a=leads(old,pbn,strain,first);before+=performance.now()-t;};
            const next=()=>{const t=performance.now();c=contract(fast,pbn,strain,first);after+=performance.now()-t;};
            if(cells%2){next();prev();}else{prev();next();}
            assert.equal(a,expected[4*strain+declarer],`old cell board=${b} strain=${strain} declarer=${declarer}`);
            assert.equal(c,a,`new cell board=${b} strain=${strain} declarer=${declarer}`);
            cells++;
        }
        if((b+1)%5===0)console.log('progress',b+1,cells,'old-ms',Math.round(before),'new-ms',Math.round(after));
    }
    // Four void-rich hands with one equivalent group per lead: mode 1
    // must produce a numerical exact score, including 0 and 13.
    const extreme='N:AKQJT98765432... .AKQJT98765432.. ..AKQJT98765432. ...AKQJT98765432';
    const extremeTable=table(old,extreme);
    assert.deepEqual(table(fast,extreme),extremeTable);
    assert(extremeTable.includes(0)&&extremeTable.includes(13));
    for(let i=0;i<20;i++)assert.equal(contract(fast,extreme,Math.floor(i/4),(i%4+1)%4),extremeTable[i]);
    assert.notEqual(fast.m.ccall('dds_web_solve_contract','number',['string','number','number','number'],['bad',4,1,fast.ptr]),1);
    assert.notEqual(fast.m.ccall('dds_web_solve_contract','number',['string','number','number','number'],[extreme,5,1,fast.ptr]),1);
    assert.notEqual(fast.m.ccall('dds_web_solve_contract','number',['string','number','number','number'],[extreme,4,4,fast.ptr]),1);
    console.log(JSON.stringify({boards:boards.length,cells,extremeCells:20,beforeMs:before,afterMs:after,gainPct:100*(before-after)/before,oldTablesMs:oldTables,newTablesMs:newTables},null,2));
})().catch(err=>{console.error(err);process.exitCode=1;});
