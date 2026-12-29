'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=process.env.PLAY_TEST_ROOT||path.join(__dirname,'..');
const storage=fs.readFileSync(path.join(root,'session-storage.js'),'utf8'),peer=fs.readFileSync(path.join(root,'peer-connection.js'),'utf8'),app=fs.readFileSync(path.join(root,'app.js'),'utf8');
const range=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
const predicate=range(storage,'function isDirectSessionRoomCode(','\n\nfunction makeLocalSessionRoomCode');
const v2=storage.includes('function makeReservationRequestId()');
const reserve=range(storage,v2?'function makeReservationRequestId()':'async function reserveFreshRoomCode()','// Promeut la réservation courte');
function rig(seq){
 const calls=[],keys=[];const sb={SESSION_API_BASE:'https://mock.invalid',isLocalFileSessionMode:()=>false,makeLocalSessionRoomCode:()=> '1000',
  sessionNetworkFetch:async(label,url,opts)=>{calls.push(url);const item=seq.shift();if(item instanceof Error)throw item;return item},
  sessionTrace(){},rememberSessionAccessKey:(...a)=>keys.push(a),rememberSessionHostWriteKey:(...a)=>keys.push(a),
  window:{},crypto:{getRandomValues:b=>{b.fill(23);return b}}};
 vm.createContext(sb);vm.runInContext(reserve,sb);return{reserve:sb.reserveFreshRoomCode,calls,keys};
}
const response=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
(async()=>{
 let r=rig([response(503,{error:'provider quota'}),response(503,{error:'provider quota'})]);
 await assert.rejects(r.reserve(),e=>e.directFallbackEligible===true&&e.status===503);
 const outage=()=>Object.assign(Error('mock timeout'),{name:'TimeoutError'});
 r=rig([outage(),outage()]);await assert.rejects(r.reserve(),e=>e.directFallbackEligible===true&&e.name==='TimeoutError');assert.equal(r.calls.length,v2?2:1);
 r=rig([Object.assign(Error('cancelled'),{name:'AbortError'})]);await assert.rejects(r.reserve(),e=>!e.directFallbackEligible);assert.equal(r.calls.length,1);
 for(const status of [429,403,400]){r=rig([response(status,{error:'refused'})]);await assert.rejects(r.reserve(),e=>!e.directFallbackEligible);assert.equal(r.calls.length,1);}
 const body={error:'Impossible de réserver un code de salle libre après plusieurs tentatives.'};
 r=rig([response(503,body),response(503,body)]);await assert.rejects(r.reserve(),e=>!e.directFallbackEligible);
 r=rig([response(201,{code:'4321',accessKey:'r',hostWriteKey:'w'})]);assert.equal(await r.reserve(),'4321');assert.equal(r.keys.length,2);
 r=rig([response(201,{code:'12345678',accessKey:'bad',hostWriteKey:'bad'})]);await assert.rejects(r.reserve());assert.equal(r.keys.length,0);
 const ctx={console,crypto:require('node:crypto').webcrypto,location:{pathname:'/play/'}};vm.createContext(ctx);
 vm.runInContext(range(peer,'const PEER_ID_PREFIX =','//'),ctx);
 const direct=vm.runInContext('makeDirectPlayRoomCode()',ctx);assert.match(direct,/^\d{8}$/);
 assert.equal(vm.runInContext('playRoomPeerId("1234")',ctx),'bridge-bid-v1-1234');
 assert.equal(vm.runInContext('playRoomPeerId("12345678")',ctx),'bridge-bid-direct-v1-normal-12345678');
 ctx.location.pathname='/PLAY-beta/';assert.equal(vm.runInContext('playRoomPeerId("12345678")',ctx),'bridge-bid-direct-v1-beta-12345678');
 for(const prefix of ['/play2/','/play2/solo.html','/PLAY-beta/solo.html']){ctx.location.pathname=prefix;assert.equal(vm.runInContext('playRoomPeerId("12345678")',ctx),'bridge-bid-direct-v1-beta-12345678'); assert.equal(vm.runInContext('playRoomPeerId("1234")',ctx),'bridge-bid-v1-1234');}
 // Evaluate actual cloud-facing functions with fail-fast mocks: eight-digit room must exit before any I/O.
 const directCtx={isLocalFileSessionMode:()=>false,sessionSaveContext:()=>({}),SESSION_PUSH_RETRIES:0,console,
 fetch(){throw Error('direct must not fetch')},sessionNetworkFetch(){throw Error('direct must not access API')},fetchWithSessionCapability(){throw Error('direct must not access session')}};
 vm.createContext(directCtx);vm.runInContext(predicate,directCtx);
 for(const [name,args,expected] of [
 ['enableDeferredCodeOnlyRoomAccess',['12345678'],false],['pullDeferredSessionStateByCode',['12345678'],null],['activateRoomAccess',['12345678'],false],
 ['rotateSessionCapabilities',['12345678'],false],['registerSessionParticipantCredential',['12345678','p','s'],false],
 ['exchangePlayNavigationPresence',['12345678',0,true,null,true],null],['pullSessionState',['12345678'],null],
 ['pushSessionState',['12345678',{},0],null],['pushSessionLogEntries',['12345678',[]],undefined],['pullSessionLog',['12345678'],[]]]){
    const from=storage.indexOf('async function '+name+'('),to=storage.indexOf('\n}',from)+2;assert(from>=0&&to>from);
    const fn=vm.runInContext(storage.slice(from,to)+';'+name,directCtx);
    const value=await fn(...args);assert.equal(JSON.stringify(value),JSON.stringify(expected),name);
 }
 assert(app.includes("if (isDirectGuestDisconnected()) { renderBiddingBox(); return; }"));
 console.log('Direct fallback gate: explicit 503, quota/capacity refusal, 429/403/400, cloud normal, 8-digit namespace/crypto, 10 no-I/O cloud guards.');
})().catch(err=>{console.error(err);process.exitCode=1});
