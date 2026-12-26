'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const text=fs.readFileSync(path.join(__dirname,'../session-storage.js'),'utf8');
const src=text.slice(text.indexOf('function makeReservationRequestId()'),text.indexOf('// Promeut la réservation courte'));
const result=(status,body={})=>({status,ok:status<300,json:async()=>body});
const good=()=>result(201,{code:'4321',accessKey:'r',hostWriteKey:'w'});
const timeout=()=>Object.assign(Error('late'),{name:'TimeoutError'});
function rig(sequence,{local=false,crypto=true}={}){
 let calls=[],keys=[],milestones=[];
 const sandbox={SESSION_API_BASE:'https://mock.invalid',isLocalFileSessionMode:()=>local,makeLocalSessionRoomCode:()=> '1000',
  sessionNetworkFetch:async(label,url,opts)=>{calls.push({label,url,opts});const v=sequence.shift();if(v instanceof Error)throw v;return v},
  sessionTrace(){},rememberSessionAccessKey:(...a)=>keys.push(a),rememberSessionHostWriteKey:(...a)=>keys.push(a),
  window:{recordPlayPerfMilestone:n=>milestones.push(n)},
  crypto:crypto?{getRandomValues:b=>{b.fill(23);return b}}:undefined};
 vm.createContext(sandbox);vm.runInContext(src,sandbox);return {reserve:sandbox.reserveFreshRoomCode,calls,keys,milestones};
}
(async()=>{
 let r=rig([good()]);assert.equal(await r.reserve(),'4321');assert.equal(r.calls.length,1);assert.match(r.calls[0].url,/reserve-code-v2\?requestId=[a-f0-9]{32}$/);assert.equal(r.keys.length,2);
 r=rig([timeout(),good()]);assert.equal(await r.reserve(),'4321');assert.equal(r.calls.length,2);assert.equal(r.calls[0].url,r.calls[1].url);assert.equal(r.keys.length,2);
 r=rig([result(503),good()]);assert.equal(await r.reserve(),'4321');assert.equal(r.calls.length,2);assert.equal(r.calls[0].url,r.calls[1].url);
 r=rig([result(429)]);await assert.rejects(r.reserve(),/429/);assert.equal(r.calls.length,1);
 r=rig([timeout(),result(503),good()]);await assert.rejects(r.reserve(),/503/);assert.equal(r.calls.length,2);
 r=rig([timeout(),good()]);await assert.rejects(r.reserve(()=>false),{name:'TimeoutError'});assert.equal(r.calls.length,1);
 r=rig([result(404),good()]);assert.equal(await r.reserve(),'4321');assert.match(r.calls[1].url,/\/reserve-code$/);
 r=rig([result(404),result(405),good()]);assert.equal(await r.reserve(),'4321');assert.match(r.calls[2].url,/\/api\/session$/);assert.match(r.calls[2].opts.body,/reserve-code/);
 r=rig([result(404),good()]);await assert.rejects(r.reserve(()=>false),/annulée/);assert.equal(r.calls.length,1);
 r=rig([good()],{crypto:false});assert.equal(await r.reserve(),'4321');assert.match(r.calls[0].url,/\/reserve-code$/);
 r=rig([],{local:true});assert.equal(await r.reserve(),'1000');assert.equal(r.calls.length,0);
 r=rig([result(201,null)]);await assert.rejects(r.reserve(),/réponse serveur invalide/);assert.equal(r.calls.length,1);
 console.log('Reserve V2 client: 12 scenarios, same token retry, legacy fallback, cancellation, no retry 429.');
})().catch(err=>{console.error(err);process.exitCode=1});
