'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const src=fs.readFileSync(process.argv[2]||path.join(__dirname,'..','app.js'),'utf8');
const code=src.slice(src.indexOf('let autoCacheWorker=null'),src.indexOf('function scheduleAutoLandingPreload()'));
assert(code.includes('function prepareAutoCache()'));
function make(){
 const workers=[],prefs={},boxes={};
 const ctx={URL,URLSearchParams,robotEngine:'creole-auto',robotBiddingMode:'smart',myRole:null,seatAssignment:null,SEATS:['N','E','S','W'],navigator:{onLine:true},document:{visibilityState:'visible',baseURI:'https://example.test/PLAY-beta/',getElementById(id){return boxes[id]??={checked:false,hidden:false}}},location:{search:''},currentRoomCode:null,deals:null,creoleEngine:null,creoleLoadState:'idle',loadBoolPref:()=>false,isLikelyMobileDevice:()=>true,isConstrainedNetworkForPreload:()=>!!ctx.constrained,saveBoolPref:(k,v)=>prefs[k]=v,updateCreoleLobbyStatus:()=>{},cancelCreoleBoot:()=>{},ensureCreoleClientReady:()=>Promise.resolve(),setTimeout:()=>1,clearTimeout:()=>{},creoleStageLabel:()=>'',Worker:class{constructor(){workers.push(this)}postMessage(m){this.sent=m}terminate(){this.terminated=true}emit(kind){this.onmessage({data:{kind}})}}};
 vm.createContext(ctx);vm.runInContext(code,ctx);
 const run=s=>vm.runInContext(s,ctx), downloads=()=>workers.map(w=>w.sent?.download);
 return {ctx,workers,run,downloads,prefs,boxes};
}
let h=make();h.run('prepareAutoCache()');h.run('uiSetCreoleCacheEnabled(true)');assert.deepEqual(h.downloads(),[false]);h.workers[0].emit('missing');assert.deepEqual(h.downloads(),[false,true],'early tap must start download before lobby');assert.equal(h.prefs.bridgeBidCreoleCacheEnabled,true);assert.equal(h.boxes.creoleLandingCacheCheckbox.checked,true);h.workers[1].emit('missing');assert.deepEqual(h.downloads(),[false,true],'no download retry loop');
h=make();h.run('prepareAutoCache()');h.workers[0].emit('missing');h.run('uiSetCreoleCacheEnabled(true)');assert.deepEqual(h.downloads(),[false,true],'late tap');
for(const condition of ['navigator.onLine=false','document.visibilityState="hidden"','constrained=true','myRole="guest"','robotEngine="pons"','robotBiddingMode="passOnly"','location.search="?room=1234"','myRole="host";seatAssignment={N:"host",E:"guest",S:"host",W:"guest"}']){
 h=make();h.run('prepareAutoCache()');h.run('uiSetCreoleCacheEnabled(true)');h.run(condition);h.workers[0].emit('missing');assert.deepEqual(h.downloads(),[false],condition);
}
h=make();h.run('prepareAutoCache()');h.run('uiSetCreoleCacheEnabled(true)');h.run('uiSetCreoleCacheEnabled(false)');h.workers[0].emit('missing');assert.deepEqual(h.downloads(),[false]);assert.equal(h.prefs.bridgeBidCreoleCacheEnabled,false);
h=make();h.run('prepareAutoCache()');h.workers[0].emit('missing');assert.deepEqual(h.downloads(),[false]);
h=make();h.run('prepareAutoCache()');h.run('uiSetCreoleCacheEnabled(true)');h.workers[0].emit('ready');assert.deepEqual(h.downloads(),[false],'already cached');
console.log('PASS 13 scenarios: early/late opt-in, no repeat, exclusion guards, opt-out, stale callback and cache hit');
