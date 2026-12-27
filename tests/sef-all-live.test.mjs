import assert from'node:assert/strict';import{createSefBoardCoordinator}from'../creole/v1/sef-board-coordinator.mjs';import{CREOLE_MODEL_VERSION,CREOLE_MASK_PROTOCOL}from'../creole/v1/sef-transport-prototype.mjs';
const cap={ready:true,version:CREOLE_MODEL_VERSION,capabilities:{protocol:CREOLE_MASK_PROTOCOL,maskedBid:true}},deal={board:1,dealer:'N',vulnerable:'None',hands:{N:{S:'AKQJ',H:'T987',D:'654',C:'32'},E:{S:'T987',H:'AKQJ',D:'32',C:'654'},S:{S:'654',H:'654',D:'AKQJ',C:'T98'},W:{S:'32',H:'32',D:'T987',C:'AKQJ7'}}};
let tests=0;for(let bits of [15,3,5,9,6,10,12,1,2,4,8,7,11,13,14]){
 const robots=[...'NESW'].filter((s,i)=>bits&(1<<i)),h=[],journal=new Map(),calls=[];let localReady=false;const transport=kind=>({ready:()=>kind==='local'&&!localReady?null:cap,preload:async()=>cap,bid:async packet=>{const seat='NESW'[h.length%4],expected=['S','H','D','C'].map(k=>deal.hands[seat][k]).join('.');assert.deepEqual(Object.keys(packet.position).sort(),['dealer','hand','history','system','theirSystem','vul']);assert.equal(packet.position.hand,expected);calls.push({kind,seat});return {call:'PASS',version:CREOLE_MODEL_VERSION};}});
 const factory=()=>createSefBoardCoordinator({enabled:true,strict:false,remote:transport('remote'),local:transport('local'),loadJournal:k=>journal.get(k),saveJournal:(k,v)=>journal.set(k,structuredClone(v))});let runtime=factory();let bot=0;
 for(let seat of 'NESW'){
  if(robots.includes(seat)){
    const input={host:true,boardKey:'room:'+bits,deal,history:h,seat,robotSeats:robots};
    assert.throws(()=>runtime.decide({...input,host:false}),/host-required/);
    const p=runtime.decide(input);assert.equal(runtime.decide(input),p);const a=await p;assert.equal(a.call,'PASS');assert.equal(a.requests,1);bot++;assert.equal(calls.length,bot);const replay=await runtime.decide(input);assert.equal(replay.requests,0);assert.equal(calls.length,bot);
    assert.equal(a.source,bot===1?'remote':'local');h.push({seat,call:a.call,explanation:'Creole SEF'});localReady=true;runtime=factory(); // reload journal after each robot, including two robots on opposing partnerships
  }else h.push({seat,call:'PASS'});
 }
 assert.equal(calls.length,robots.length);assert.equal(journal.get('room:'+bits).length,robots.length);tests++;
}
const bad=createSefBoardCoordinator({enabled:true,remote:{ready:()=>cap,bid:async()=>{throw Error('must not call')}},local:{ready:()=>null}});
for(let robots of [[],['N','N'],['N','E','S','W','X']])assert.throws(()=>bad.decide({host:true,boardKey:'bad',deal,history:[],seat:'N',robotSeats:robots}),/invalid-board-context/);
assert.throws(()=>bad.decide({host:true,boardKey:'legacy',deal,history:[{seat:'N',call:'PASS'}],seat:'E',robotSeats:['N','E','S','W']}),/resume-sef-history-unverified/);
console.log('PASS '+tests+' robot-seat subsets (1–4): one request per robot, hand privacy, host-only, server→local handover, duplicate/reload replay; invalid subsets and native-history recovery rejected.');
