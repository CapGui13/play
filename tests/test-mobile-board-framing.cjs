'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8'),start=src.indexOf('function positionNextBoardAfterParNavigation()'),end=src.indexOf('function uiNextBoard()',start);assert(start>=0&&end>start);
function setup(width=375,safe=0,hands=true){
 let frames=[],moves=[],queries=[],game=true;
 const anchor={isConnected:true,getClientRects:()=>hands?[{}]:[],getBoundingClientRect:()=>({top:250})};
 const fallback={isConnected:true,getBoundingClientRect:()=>({top:310})};
 const sandbox={boardIndex:0,deals:[{board:1},{board:2}],window:{innerWidth:width,scrollBy:o=>moves.push(o)},
 document:{body:{classList:{contains:()=>game}},documentElement:{},querySelector:s=>{queries.push(s);return s.endsWith('.hands-panel')?anchor:fallback}},
 getComputedStyle:()=>({getPropertyValue:()=>safe+'px'}),requestAnimationFrame:f=>frames.push(f)};
 vm.createContext(sandbox);vm.runInContext(src.slice(start,end),sandbox);
 const flush=()=>{while(frames.length)frames.shift()();};
 return{sandbox,frames,moves,queries,anchor,flush,hideGame:()=>game=false};
}
let t=setup();t.sandbox.positionNextBoardAfterParNavigation();assert.equal(t.moves.length,0);t.flush();assert.deepEqual(t.moves.map(x=>x.top),[246]);assert.deepEqual(t.queries,['#screen-game .hands-panel']);
t=setup(375,20);t.sandbox.positionNextBoardAfterParNavigation();t.flush();assert.equal(t.moves[0].top,226);
t=setup(1280);t.sandbox.positionNextBoardAfterParNavigation();t.flush();assert.equal(t.moves.length,0);
t=setup();t.sandbox.positionNextBoardAfterParNavigation();t.sandbox.boardIndex=1;t.flush();assert.equal(t.moves.length,0);
t=setup();t.sandbox.positionNextBoardAfterParNavigation();t.hideGame();t.flush();assert.equal(t.moves.length,0);
t=setup();t.sandbox.positionNextBoardAfterParNavigation();t.sandbox.window.innerWidth=1280;t.flush();assert.equal(t.moves.length,0);
t=setup();t.sandbox.positionNextBoardAfterParNavigation();t.sandbox.deals[0]={board:1};t.flush();assert.equal(t.moves.length,0);
t=setup(375,0,false);t.sandbox.positionNextBoardAfterParNavigation();t.flush();assert.equal(t.moves[0].top,306);
console.log('PASS mobile hands anchor + safe area, no desktop movement, stale board/screen/resize guards and fallback');
