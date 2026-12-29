'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const root=__dirname+'/..',app=fs.readFileSync(root+'/app.js','utf8'),rules=fs.readFileSync(root+'/bidding-rules.js','utf8');
const chunk=(a,b)=>{let i=app.indexOf(a),j=app.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return app.slice(i,j)};
const d=()=>({dealer:'N',vulnerable:'None',hands:{N:{S:'AKQJ'},E:{H:'AKQJ'},S:{D:'AKQJ'},W:{C:'AKQJ'}},auctionHistory:[]});
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject};}
function fixture(){
 const timers=new Map(),nodes=new Map(),network=[],requests=[],saves=[],errors=[];let serial=0,mode=()=>({call:'1C',explanation:'test'});
 class El{constructor(){this.children=[];this.parentNode={}}setAttribute(){}addEventListener(k,f){this[k]=f;}append(...xs){this.children.push(...xs);}remove(){nodes.delete(this.id);}insertAdjacentElement(_,e){nodes.set(e.id,e);}}
 nodes.set('biddingBox',new El());
 const ctx={console:{warn(){},error(){}},document:{getElementById:id=>nodes.get(id)||null,createElement:()=>new El()},setTimeout:(fn,ms)=>{timers.set(++serial,{fn,ms});return serial;},clearTimeout:id=>timers.delete(id),
  CREOLE_SEF_BETA_BUILD:false,myRole:'host',robotBiddingMode:'smart',robotEngine:'brl-sl',robotShortNtMode:false,autoPassSeats:['N'],deals:[d(),d()],boardIndex:0,currentRoomCode:'1234',allPassInProgress:false,creoleServerRoom:false,remoteRobotScheduled:new Map(),localSefVisibleActive:null,
  renderRemoteCreoleStatus(){},isFourRobotSefLive:()=>false,localSefPrecalcReady:()=>false,scheduleLocalSefPrecalc(){},participantCredentialForCloudWrite:()=>null,pushDebugLog(){},currentRemoteFailure:()=>null,remoteRobotKey:()=>null,setRemoteRobotFailure(){throw Error('unexpected remote failure')},
  currentDeal:()=>ctx.deals[ctx.boardIndex],decideConfiguredRobotCall:(seat,deal,hist,seats,opts)=>{requests.push({seat,deal,hist,opts});return mode();},
  applyCall:(seat,call,explanation)=>{ctx.auctionHistory.push({seat,call,explanation});ctx.maybeRobotBid()},peerConn:{send:m=>network.push(m)},renderBoard(){ctx.maybeRobotBid()},broadcastPrecalculatedBoard:i=>network.push({type:'precalc-board',i}),saveHostGameStateToStorage:()=>saves.push(1),updatePlayLoadingStage(){},robotEngineLabel:()=> 'BRL-SL'};
 ctx.auctionHistory=ctx.deals[0].auctionHistory;vm.createContext(ctx);
 vm.runInContext(rules+'\n'+chunk('let robotBackgroundGeneration = 0;','// Prépare toutes les autres donnes')+'\n'+chunk('function maybeRobotBid()','// ===== Écran de jeu =====')+'\nthis.debug=()=>({work:robotBoardsResolving,fail:robotRecoveryFailures});',ctx);
 const run=async(ms)=>{const a=[...timers].find(([_,x])=>x.ms===ms);assert(a,'timer '+ms);timers.delete(a[0]);return a[1].fn();};
 const retry=()=>nodes.get('robotRecoveryPanel').children[1].click();
 return {ctx,timers,network,requests,saves,errors,nodes,mode:f=>mode=f,run,retry};
}
(async()=>{
 let f=fixture(),s=f.ctx;for(let i=0;i<10;i++)s.maybeRobotBid();assert.equal(f.timers.size,1);await f.run(300);assert.equal(f.requests.length,1);assert.equal(f.network.length,1);assert.equal(s.auctionHistory[0].call,'1C');
 // Illegal and malformed first bids must remain unplayed, explicit retry only.
 for(const illegal of ['XX','BAD',null]){f=fixture();s=f.ctx;f.mode(()=>({call:illegal}));s.maybeRobotBid();await f.run(300);assert.equal(s.auctionHistory.length,0);assert.equal(f.network.length,0);assert(f.nodes.has('robotRecoveryPanel'));s.maybeRobotBid();assert.equal(f.timers.size,0);f.mode(()=>({call:'1D'}));f.retry();await f.run(300);assert.equal(s.auctionHistory[0].call,'1D');assert.equal(f.network.length,1);assert(!f.nodes.has('robotRecoveryPanel'));}
 // Live decision whose same-length history prefix has changed must be discarded.
 f=fixture();s=f.ctx;s.autoPassSeats=['E'];s.auctionHistory.push({seat:'N',call:'1C'});let pending=deferred();f.mode(()=>pending.promise);s.maybeRobotBid();const running=f.run(300);await Promise.resolve();await Promise.resolve();s.auctionHistory[0]={seat:'N',call:'1D'};pending.resolve({call:'1H'});await running;assert.equal(s.auctionHistory.length,1);assert.equal(f.network.length,0);f.mode(()=>({call:'1S'}));await f.run(300);assert.equal(s.auctionHistory[1].call,'1S');
 // Timeout invalidates callback and rejects retry until explicit click; late result cannot apply.
 f=fixture();s=f.ctx;pending=deferred();f.mode(()=>pending.promise);s.maybeRobotBid();const slow=f.run(300);await Promise.resolve();await Promise.resolve();await f.run(60000);await slow;assert(f.nodes.has('robotRecoveryPanel'));assert.equal(f.requests[0].opts.isCurrent(),false);pending.resolve({call:'1C'});await Promise.resolve();assert.equal(s.auctionHistory.length,0);assert.equal(f.network.length,0);f.mode(()=>({call:'1D'}));f.retry();await f.run(300);assert.equal(s.auctionHistory[0].call,'1D');
 // Replaced board object same index/length, host change, or robot-engine change.
 for(const mut of [s=>{s.deals[0]=d();s.auctionHistory=s.deals[0].auctionHistory;},s=>s.myRole='guest',s=>s.robotEngine='pons']){
  f=fixture();s=f.ctx;pending=deferred();f.mode(()=>pending.promise);s.maybeRobotBid();const p=f.run(300);await Promise.resolve();await Promise.resolve();mut(s);pending.resolve({call:'1C'});await p;assert.equal(s.auctionHistory.length,0);assert.equal(f.network.length,0);
 }
 // Background failure on the first board does not produce a fake PASS or disable the other board.
 f=fixture();s=f.ctx;let n=0;f.mode(()=>++n===1?{call:'XX'}:{call:'1C'});await s.resolveAllOtherRobotBoards(-1,{quiet:true});assert.equal(s.deals[0].auctionHistory.length,0);assert.equal(s.deals[1].auctionHistory[0].call,'1C');assert.equal(f.network.length,0);s.maybeRobotBid();assert(f.nodes.has('robotRecoveryPanel'));
 // A background pass from an old room must never modify the new room or its old boards.
 f=fixture();s=f.ctx;pending=deferred();f.mode(()=>pending.promise);
 const old=s.deals;const oldWork=s.resolveAllOtherRobotBoards(0,{quiet:true});await Promise.resolve();await Promise.resolve();
 assert.equal(f.requests.length,1);s.deals=[d(),d()];s.auctionHistory=s.deals[0].auctionHistory;s.currentRoomCode='2345';
 f.mode(()=>({call:'1D'}));await s.resolveAllOtherRobotBoards(0,{quiet:true});
 assert.equal(s.deals[1].auctionHistory[0].call,'1D');pending.resolve({call:'1C'});await oldWork;
 assert.equal(old[1].auctionHistory.length,0);assert.equal(s.deals[1].auctionHistory.length,1);
 // A failed background board is not retried until the failed board is visible and
 // the host explicitly clicks Retry; quiet and non-quiet paths agree.
 f=fixture();s=f.ctx;f.mode(()=>Promise.reject(Error('background failed')));
 assert.equal(await s.resolveRobotBoardInBackground(1),false);assert(s.debug().fail.has(1));
 assert.equal(await s.resolveRobotBoardInBackground(1),false);assert.equal(await s.resolveRobotBoardInBackground(1,undefined,{quiet:true}),false);assert.equal(f.requests.length,1);
 s.boardIndex=1;s.auctionHistory=s.deals[1].auctionHistory;s.maybeRobotBid();assert(f.nodes.has('robotRecoveryPanel'));
 f.mode(()=>({call:'1D'}));f.retry();await f.run(300);assert.equal(s.auctionHistory[0].call,'1D');
 // Guest may not invoke either route.
 f=fixture();s=f.ctx;s.myRole='guest';s.maybeRobotBid();await s.resolveRobotBoardInBackground(0);assert.equal(f.requests.length,0);assert.equal(f.timers.size,0);
 console.log('PASS recovery: duplicate timers, malformed/illegal, explicit retry, same-length undo, timeout/late result, board replacement, role/engine change, background and guest guards');
})().catch(e=>{console.error(e);process.exitCode=1;})
