'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
function between(start,end){const a=src.indexOf(start),b=src.indexOf(end,a+start.length);assert(a>=0&&b>a);return src.slice(a,b)}
let checks=0;function eq(a,b){assert.equal(a,b);checks++}function ok(a){assert.ok(a);checks++}
function rig(){let t=0,id=0,timers=new Map(),calls=0,sent=[],applied=[];const document={getElementById:()=>null};const queue=[];
 const sandbox={document,currentRoomCode:'1234',myRole:'host',robotEngine:'pons',robotShortNtMode:false,allPassInProgress:false,boardIndex:0,deals:[{dealer:'N',auctionHistory:[]},{dealer:'N',auctionHistory:[]}],autoPassSeats:['N'],robotBiddingMode:'ai',console:{error(){},warn(){}},robotEngineLabel:()=> 'fixture',isAuctionOver:()=>false,currentTurnSeat:(dealer,h)=>h.length>1?'S':'N',decideConfiguredRobotCall:(seat,deal,hist)=>{calls++;return new Promise((resolve,reject)=>queue.push({resolve,reject,deal,hist}));},updatePlayLoadingStage(){},setTimeout:(fn,ms)=>{timers.set(++id,{fn,t:t+ms});return id},clearTimeout:id=>timers.delete(id),Promise,isCallLegal:()=>true,participantCredentialForCloudWrite:()=>null,peerConn:{send:m=>sent.push(m)},applyCall:(seat,call,explanation)=>{const entry={seat,call,explanation};sandbox.auctionHistory.push(entry);applied.push(entry)},currentDeal:()=>sandbox.deals[sandbox.boardIndex],broadcastPrecalculatedBoard(){},renderBoard(){},saveHostGameStateToStorage(){}};
 sandbox.auctionHistory=sandbox.deals[0].auctionHistory; vm.createContext(sandbox);vm.runInContext(between('let robotBackgroundGeneration = 0;','// Prépare toutes les autres donnes')+'\n'+between('function maybeRobotBid()','// ===== Écran de jeu =====')+'\n;globalThis.failureAt=i=>robotRecoveryFailures.get(i); globalThis.clearFailure=i=>robotRecoveryFailures.delete(i);',sandbox);
 async function flush(){for(let i=0;i<20;i++)await Promise.resolve()}
 async function tick(ms){let target=t+ms;await flush();for(;;){let [key,timer]=[...timers].sort((a,b)=>a[1].t-b[1].t)[0]||[];if(!timer||timer.t>target)break;t=timer.t;timers.delete(key);timer.fn();await flush()}t=target;await flush()}
 function resolve(i=0,call='1C'){queue[i].resolve({call,explanation:'fixture'});}
 return {sandbox,queue,resolve,flush,tick,applied,sent,calls:()=>calls};
}
(async()=>{
 let r=rig(),s=r.sandbox,p=s.resolveAllOtherRobotBoards(0,{quiet:true});p.catch(()=>{});await r.flush();r.queue[0].reject(Error('timeout fixture'));await assert.rejects(p,/timeout fixture/);checks++;eq(s.deals[1].auctionHistory.length,0);
 r=rig();s=r.sandbox;p=s.resolveAllOtherRobotBoards(0,{quiet:true});p.catch(()=>{});await r.flush();let old=s.deals;s.deals=[{dealer:'N',auctionHistory:[]},{dealer:'N',auctionHistory:[]}];s.currentRoomCode='2345';let q=s.resolveAllOtherRobotBoards(0,{quiet:true});await r.flush();eq(r.queue.length,2);r.resolve(0);await assert.rejects(p,/interrompue/);checks++;eq(old[1].auctionHistory.length,0);r.resolve(1);await r.flush();r.resolve(2);await q;eq(s.deals[1].auctionHistory.length,2);
 r=rig();s=r.sandbox;s.maybeRobotBid();s.maybeRobotBid();await r.tick(300);eq(r.calls(),1);let previous=s.deals;s.deals=[{dealer:'N',auctionHistory:[]},{dealer:'N',auctionHistory:[]}];s.auctionHistory=s.deals[0].auctionHistory;s.currentRoomCode='5678';r.resolve(0);await r.flush();eq(r.applied.length,0);eq(r.sent.length,0);await r.tick(300);eq(r.calls(),2);r.resolve(1);await r.flush();eq(s.auctionHistory.length,1);eq(previous[0].auctionHistory.length,0);
 r=rig();s=r.sandbox;s.auctionHistory.push({seat:'S',call:'1H'});s.maybeRobotBid();await r.tick(300);s.auctionHistory.length=0;s.auctionHistory.push({seat:'S',call:'1S'});r.resolve(0,'2C');await r.flush();eq(r.applied.length,0);eq(r.sent.length,0);await r.tick(300);eq(r.calls(),2);r.resolve(1,'2S');await r.flush();eq(s.auctionHistory[1].call,'2S');
 r=rig();s=r.sandbox;s.maybeRobotBid();await r.tick(300);r.queue[0].reject(Error('network'));await r.flush();ok(s.failureAt(0));eq(r.applied.length,0);s.maybeRobotBid();await r.tick(1000);eq(r.calls(),1);s.clearFailure(0);s.maybeRobotBid();await r.tick(300);r.resolve(1);await r.flush();eq(r.applied.length,1);
 r=rig();s=r.sandbox;s.maybeRobotBid();await r.tick(60300);ok(s.failureAt(0));eq(r.applied.length,0);r.resolve(0);await r.flush();eq(r.applied.length,0);eq(r.sent.length,0);
 r=rig();s=r.sandbox;s.isCallLegal=()=>false;s.maybeRobotBid();await r.tick(300);r.resolve(0);await r.flush();ok(s.failureAt(0));eq(r.applied.length,0);eq(r.sent.length,0);
 // Scheduler/fast-forward must not repeat a failed visible or background decision.
 r=rig();s=r.sandbox;s.maybeRobotBid();await r.tick(60300);ok(s.failureAt(0));
 eq(await s.resolveRobotBoardInBackground(0),false);eq(r.calls(),1);
 await assert.rejects(s.resolveRobotBoardInBackground(0,undefined,{quiet:true}),/Délai/);checks++;eq(r.calls(),1);
 r.resolve(0);await r.flush();eq(r.sent.length,0);eq(r.applied.length,0);
 s.clearFailure(0);s.maybeRobotBid();s.maybeRobotBid();await r.tick(300);eq(r.calls(),2);r.resolve(1);await r.flush();eq(r.applied.length,1);eq(r.sent.length,1);
 r=rig();s=r.sandbox;p=s.resolveRobotBoardInBackground(1);await r.flush();r.queue[0].reject(Error('background failed'));eq(await p,false);ok(s.failureAt(1));eq(await s.resolveRobotBoardInBackground(1),false);eq(r.calls(),1);
 r=rig();s=r.sandbox;s.myRole='guest';eq(await s.resolveRobotBoardInBackground(0),false);s.maybeRobotBid();await r.tick(60000);eq(r.calls(),0);
 // PBN abort, silent read deadline and double callback guard.
 let reader,callbacks=[],errors=[],timers=new Map(),id=0;class MockFileReader{constructor(){reader=this;}readAsText(){}abort(){this.onabort?.();this.onloadend?.();}};
 const fc={FileReader:MockFileReader,randomDealPoolRequestGeneration:1,validateAndUseDealText:(text,name,done)=>done(text),clearHostSetupMessage(){},setDealStatusEmpty(){},setHostSetupMessage:t=>errors.push(t),setTimeout:fn=>{timers.set(++id,fn);return id},clearTimeout:i=>timers.delete(i)};vm.createContext(fc);vm.runInContext(between('function readAndValidateDealFile(file, onDone)','// Récupère une donne de la bibliothèque'),fc);fc.readAndValidateDealFile({name:'fixture.pbn'},x=>callbacks.push(x));reader.abort();reader.onload();eq(callbacks.length,1);eq(callbacks[0],null);eq(errors.length,1);eq(timers.size,0);
 fc.readAndValidateDealFile({name:'fixture.pbn'},x=>callbacks.push(x));[...timers.values()][0]();eq(callbacks.length,2);eq(errors.length,2);eq(timers.size,0);
 fc.readAndValidateDealFile({name:'fixture.pbn'},x=>callbacks.push(x));let obsolete=reader;fc.randomDealPoolRequestGeneration++;obsolete.abort();eq(callbacks.length,2);eq(timers.size,0);
 fc.readAndValidateDealFile({name:'fixture.pbn'},x=>callbacks.push(x));reader.result='fixture';reader.onload();eq(callbacks[2],'fixture');eq(timers.size,0);
 console.log('Robot resilience gate: '+checks+' assertions; timeout, error/retry, stale undo/session, stale locks, illegal call, PBN abort and deadline');
})().catch(err=>{console.error(err);process.exitCode=1});
