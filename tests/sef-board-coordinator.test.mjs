import assert from'node:assert/strict';import{createSefBoardCoordinator}from'../creole/v1/sef-board-coordinator.mjs';import{CREOLE_MODEL_VERSION,CREOLE_MASK_PROTOCOL}from'../creole/v1/sef-transport-prototype.mjs';
const cap={ready:true,version:CREOLE_MODEL_VERSION,capabilities:{protocol:CREOLE_MASK_PROTOCOL,maskedBid:true}},deal={board:1,dealer:'N',vulnerable:'None',hands:{N:{S:'AKQJ',H:'T987',D:'654',C:'32'},E:{S:'T987',H:'AKQJ',D:'32',C:'654'},S:{S:'654',H:'654',D:'AKQJ',C:'T98'},W:{S:'32',H:'32',D:'T987',C:'AKQJ7'}}},h=[],robots=['N','E','W'],storage=new Map();let calls=0,local=0,remote=0,lready=false;
const t=kind=>({ready:()=>kind==='local'&&!lready?null:cap,preload:async()=>cap,bid:async packet=>{calls++;kind==='local'?local++:remote++;assert.deepEqual(Object.keys(packet.position).sort(),['dealer','hand','history','system','theirSystem','vul']);return{call:'PASS',version:CREOLE_MODEL_VERSION}}});
const factory=()=>createSefBoardCoordinator({enabled:true,remote:t('remote'),local:t('local'),loadJournal:k=>storage.get(k),saveJournal:(k,v)=>storage.set(k,structuredClone(v)),maxBoards:2});
let m=factory();const context=seat=>({host:true,boardKey:'room:1',deal,history:h,seat,robotSeats:robots});
assert.throws(()=>m.decide({...context('N'),host:false}),/host-required/);assert.throws(()=>m.decide({...context('N'),isCurrent:()=>false}),/stale-board/);const p=m.decide(context('N'));assert.equal(m.decide(context('N')),p);const a=await p;assert.equal(a.call,'PASS');assert.equal(a.source,'remote');assert.equal(calls,1);
const dup=await m.decide(context('N'));assert.equal(dup.requests,0);assert.equal(calls,1);h.push({seat:'N',call:a.call});lready=true;
const b=await m.decide(context('E'));assert.equal(b.source,'local');assert.equal(calls,2);h.push({seat:'E',call:b.call});h.push({seat:'S',call:'PASS'});
m=factory();const c=await m.decide(context('W'));assert.equal(c.call,'PASS');assert.equal(c.source,'local');assert.equal(calls,3);assert.equal(m.inspect().replayCalls,2);
h.pop();h.pop();const rewind=await m.decide(context('E'));assert.equal(rewind.requests,0);assert.equal(calls,3);
for(let i=2;i<=5;i++){const out=await m.decide({host:true,boardKey:'room:'+i,deal,history:[],seat:'N',robotSeats:robots});assert.equal(out.call,'PASS');}assert.equal(m.inspect().boards,2);assert.equal(calls,7);
console.log('PASS host authority, one request, cached duplicate, handover, reload/replay, undo, bounded cache without limiting boards');
// Uncertified natural judgement may proceed only if legal; known convention
// conflicts remain blocked even in the permissive beta.
function fakeOutcome(coverage,conflict=false){return ({remote})=>({beginBoard(){},inspect:()=>({epoch:1}),setReady(){},async decide(){await remote.bid({action:'bid',position:{dealer:'N',hand:'AKQJ.T987.654.32',history:[],system:'x',theirSystem:'x',vul:'None'}});return {call:'PASS',source:'remote',requests:1,coverage,conflict,profileBlocked:false,pending:false};}});}
const permissive=coverage=>createSefBoardCoordinator({enabled:true,strict:false,remote:t('remote'),local:{...t('local'),ready:()=>null},sessionFactory:fakeOutcome(coverage)});
assert.equal((await permissive('unresolved-continuation').decide({...context('N'),history:[],boardKey:'natural'})).call,'PASS');
await assert.rejects(permissive('reserved-conflict').decide({...context('N'),history:[],boardKey:'reserved'}),/invalid-sef-output/);
await assert.rejects(permissive('profile-blocked').decide({...context('N'),history:[],boardKey:'blocked'}),/invalid-sef-output/);
