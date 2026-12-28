'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const s=fs.readFileSync(process.env.PLAY_STORAGE_FILE||path.join(__dirname,'../session-storage.js'),'utf8'),start=s.indexOf('async function pullDeferredSessionStateByCode('),end=s.indexOf('function readSessionAccessKeyMap',start);let checks=0;
function eq(a,b){assert.deepEqual(a,b);checks++}
const candidate={version:3,state:{roomCode:'3456'}};
function rig({status=200,pausedFetch=false,pausedJson=false,jsonFailure=false}={}){let savedKey='live-key',savedProof=0,fetches=0,active=true,fetchResolve,jsonResolve;const response={status,ok:status===200,json:()=>jsonFailure?Promise.reject(Error('invalid JSON')):pausedJson?new Promise(r=>jsonResolve=r):Promise.resolve(candidate)};const sandbox={isLocalFileSessionMode:()=>false,normalizeSessionRoomCode:x=>String(x),deferredCodeOnlyAccessKey:()=> 'deferred-key',sessionSaveContext:()=>({room:'3456'}),sessionTrace(){},sessionNetworkFetch:()=>{fetches++;return pausedFetch?new Promise(r=>fetchResolve=r):Promise.resolve(response)},sessionApiUrl:()=>'/simulated',rememberSessionAccessKey:(code,key)=>{savedKey=key},sessionSaveProof:()=>savedProof++};vm.createContext(sandbox);vm.runInContext(s.slice(s.indexOf('function isDirectSessionRoomCode('),s.indexOf('\n\nfunction makeLocalSessionRoomCode'))+'\n'+s.slice(start,end),sandbox);return{run:(withGuard=true)=>withGuard?sandbox.pullDeferredSessionStateByCode('3456',()=>active):sandbox.pullDeferredSessionStateByCode('3456'),stats:()=>({savedKey,savedProof,fetches}),invalidate:()=>{active=false;savedKey='new-live-key'},resolveFetch:()=>fetchResolve(response),resolveJson:()=>jsonResolve(candidate)}}
(async()=>{let r=rig({pausedFetch:true});let p=r.run();r.invalidate();r.resolveFetch();eq(await p,null);eq(r.stats(),{savedKey:'new-live-key',savedProof:0,fetches:1});
 r=rig({pausedJson:true});p=r.run();await new Promise(r=>setImmediate(r));r.invalidate();r.resolveJson();eq(await p,null);eq(r.stats(),{savedKey:'new-live-key',savedProof:0,fetches:1});
 r=rig();r.invalidate();eq(await r.run(),null);eq(r.stats(),{savedKey:'new-live-key',savedProof:0,fetches:0});
 r=rig();eq(await r.run(),candidate);eq(r.stats(),{savedKey:'deferred-key',savedProof:1,fetches:1});
 r=rig();eq(await r.run(false),candidate);eq(r.stats(),{savedKey:'deferred-key',savedProof:1,fetches:1});
 for(const status of [401,403,404]){r=rig({status});eq(await r.run(),null);eq(r.stats(),{savedKey:'live-key',savedProof:0,fetches:1});}
 r=rig({jsonFailure:true});eq(await r.run(),null);eq(r.stats(),{savedKey:'live-key',savedProof:0,fetches:1});
 console.log('Cold pull storage gate: '+checks+' assertions; stale HTTP/JSON cannot overwrite negotiated live access key, default compatibility and unauthorized refusal preserved.');
})().catch(err=>{console.error(err);process.exitCode=1});
