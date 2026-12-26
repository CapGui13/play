'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(process.argv[2]||path.join(__dirname,'..','app.js'),'utf8');
const prep=src.slice(src.indexOf('let autoCacheWorker=null'),src.indexOf('function scheduleCreoleLobbyPreload'));
const decide=src.slice(src.indexOf('async function ensureConfiguredRobotEngineReady()'),src.indexOf('async function decideConfiguredRobotCall'));
const call=src.slice(src.indexOf('async function decideConfiguredRobotCall'),src.indexOf("    if (robotEngine === 'creole') {",src.indexOf('async function decideConfiguredRobotCall')))+"throw Error('unexpected mode');}";
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
function make(saved){
 const workers=[],milestones=[],boot=[],serverCalls=[],localCalls=[],tasks=[],boxes={};
 const c={CREOLE_SEF_BETA_BUILD:false,URL,URLSearchParams,robotEngine:'creole-auto',robotBiddingMode:'smart',myRole:null,seatAssignment:null,SEATS:['N','E','S','W'],navigator:{onLine:true},document:{visibilityState:'visible',baseURI:'https://example.test/PLAY-beta/',body:{classList:{contains:()=>true}},getElementById(id){return boxes[id]??={checked:false,hidden:false}}},location:{search:''},currentRoomCode:null,deals:null,creoleEngine:null,creoleLoadState:'idle',loadBoolPref:(_,def)=>saved??def,isConstrainedNetworkForPreload:()=>!!c.constrained,saveBoolPref:()=>{},updateCreoleLobbyStatus:()=>{},cancelCreoleBoot:()=>{},ensureCreoleClientReady:()=>{boot.push('local');return Promise.resolve();},setTimeout:f=>{tasks.push(f);return tasks.length;},clearTimeout:()=>{},window:{requestIdleCallback:null},creoleStageLabel:()=>'',recordPlayPerfMilestone:m=>milestones.push(m),isServerCapableEngine:()=>true,ensureServerCreoleReady:async()=>({decideRobotCallForApp:(...args)=>{serverCalls.push(args);return c.serverResult??{call:'1C'};}}),
 Worker:class{constructor(){workers.push(this)}postMessage(m){this.sent=m}terminate(){this.terminated=true}emit(kind){this.onmessage({data:{kind}})}}};
 vm.createContext(c);vm.runInContext(prep+decide+call,c);
 const run=s=>vm.runInContext(s,c), downloads=()=>workers.map(w=>w.sent?.download);
 const local=(promise)=>({isReady:()=>true,decideRobotCallForApp:(...args)=>{localCalls.push(args);return promise??{call:'1D'}},destroy(){this.destroyed=true;}});
 return {c,workers,run,downloads,boot,serverCalls,localCalls,milestones,local,tasks,boxes};
}
(async()=>{
 // Default both desktop/mobile, cache hit and guest deep link.
 let h=make();h.run('scheduleAutoLandingPreload()');h.tasks[0]();assert.deepEqual(h.downloads(),[true]);h.c.myRole='host';h.run('prepareAutoCache()');assert.deepEqual(h.downloads(),[true]);h.workers[0].emit('ready');assert.deepEqual(h.boot,['local']);
 h=make();h.c.location.search='?room=1234';h.run('scheduleAutoLandingPreload()');assert.equal(h.workers.length,0);h.c.myRole='guest';h.run('prepareAutoCache()');assert.equal(h.workers.length,0);h.c.myRole='host';h.run('prepareAutoCache()');assert.deepEqual(h.downloads(),[true]);
 h=make(false);h.run('prepareAutoCache()');assert.deepEqual(h.downloads(),[false]);h.workers[0].emit('missing');assert.equal(h.workers.length,1);
 h=make();h.c.constrained=true;h.run('prepareAutoCache()');assert.deepEqual(h.downloads(),[false]);h.c.constrained=false;h.workers[0].emit('missing');assert.deepEqual(h.downloads(),[false,true]);
 // Hidden during active prefetch does not discard it; when ready host initializes.
 h=make();h.c.myRole='host';h.run('prepareAutoCache()');h.c.document.visibilityState='hidden';assert.equal(h.workers[0].terminated,undefined);h.workers[0].emit('ready');assert.deepEqual(h.boot,['local']);
 // Launch while worker still active, then local takes over same board.
 h=make();h.c.myRole='host';await h.run('ensureConfiguredRobotEngineReady()');assert.deepEqual(h.downloads(),[true]);assert.equal(h.boot.length,0);
 h.c.deal={};h.c.hist=[];h.c.serverResult=deferred().promise;const d=deferred();h.c.serverResult=d.promise;
 const p=h.run("decideConfiguredRobotCall('N',deal,hist,[])");await Promise.resolve();h.c.creoleEngine=h.local();d.resolve({call:'1C'});assert.equal((await p).call,'1C');assert.equal(h.serverCalls.length,1);assert.equal(h.localCalls.length,0);
 h.c.hist.push({seat:'N',call:'1C'});assert.equal((await h.run("decideConfiguredRobotCall('E',deal,hist,[])")).call,'1D');assert.equal(h.serverCalls.length,1);assert.equal(h.localCalls.length,1);assert.equal(h.serverCalls[0][3].system,h.localCalls[0][3].system);
 // Failed local retries server once; subsequent local state disabled, manual opt-in reattempts.
 h=make();h.c.myRole='host';h.c.deal={};h.c.hist=[];const bad=deferred(),engine=h.local(bad.promise);h.c.creoleEngine=engine;
 const failed=h.run("decideConfiguredRobotCall('N',deal,hist,[])");bad.reject(Error('test worker crash'));assert.equal((await failed).call,'1C');assert.equal(h.serverCalls.length,1);assert.equal(engine.destroyed,true);assert.equal(h.c.creoleEngine,null);assert.equal(h.c.creoleLoadState,'error');
 h.run('uiSetCreoleCacheEnabled(true)');assert.equal(h.c.creoleLoadState,'idle');
 // Stale local failure cannot destroy replacement engine.
 h=make();h.c.deal={};h.c.hist=[];const stale=deferred(),old=h.local(stale.promise);h.c.creoleEngine=old;const transition=h.run("decideConfiguredRobotCall('N',deal,hist,[])");h.c.creoleEngine=h.local();stale.reject(Error('stale'));assert.equal((await transition).call,'1C');assert.equal(h.c.creoleEngine.destroyed,undefined);assert.equal(h.serverCalls.length,1);
 // Download error server still available; explicit retry launches a fresh worker.
 h=make();h.c.myRole='host';h.run('prepareAutoCache()');h.workers[0].emit('error');await h.run('ensureConfiguredRobotEngineReady()');assert.equal(h.workers.length,1);h.run('uiSetCreoleCacheEnabled(true)');assert.equal(h.workers.length,2);
 console.log('PASS 10 mocked automatic preload, in-flight handover, cache and fallback scenarios');
})().catch(err=>{console.error(err);process.exitCode=1;});
