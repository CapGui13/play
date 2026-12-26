'use strict';
const assert=require('node:assert/strict'), vm=require('vm'), fs=require('fs');
const source=fs.readFileSync(require('path').join(__dirname,'../network-guard.js'),'utf8');
let entries=[], calls=0, clock=100, receivedName;
const root={URL,AbortController,Response,Math,Date,JSON,Number,Array,String,Set,Map,Error,Promise,setTimeout,clearTimeout,location:{href:'https://capgui13.github.io/play/'},
 performance:{now:()=>clock,getEntriesByName(name,type){receivedName=name;assert.equal(type,'resource');return entries;}},
 fetch:async()=>{calls++;return new Response('{}',{status:201})}};
vm.createContext(root);vm.runInContext(source,root);
const url='https://api-gen-beta.vercel.app/api/reserve-code-v2?requestId=SECRET';
const full={initiatorType:'fetch',startTime:101,domainLookupStart:102,domainLookupEnd:112,connectStart:112,connectEnd:142,secureConnectionStart:120,requestStart:145,responseStart:245,responseEnd:250,serverTiming:[{name:'reserve',duration:70,description:'secret server text'}]};
async function request(e){entries=e;await root.playNetworkFetch('room.reserve',url);return JSON.parse(JSON.stringify(root.getPlayNetworkTrace().at(-1)));}
(async()=>{
 let a=await request([full]);assert.equal(a.status,201);assert.equal(a.dnsMs,10);assert.equal(a.connectMs,30);assert.equal(a.tlsMs,22);assert.equal(a.waitMs,100);assert.equal(a.bodyMs,5);assert.equal(a.reserveServerMs,70);assert.ok(a.headersMs>=0);assert.equal(receivedName,url);assert(!JSON.stringify(a).includes('SECRET'));assert(!JSON.stringify(a).includes('secret server text'));
 a=await request([{...full,domainLookupStart:0,domainLookupEnd:0,connectStart:0,connectEnd:0,secureConnectionStart:0,requestStart:0,responseStart:0,serverTiming:[]}]);for(const k of ['dnsMs','connectMs','tlsMs','waitMs','bodyMs','reserveServerMs'])assert.equal(a[k],undefined);
 a=await request([full,{...full,startTime:102}]);assert.equal(a.waitMs,undefined);assert.ok(a.headersMs>=0);
 a=await request([{...full,startTime:1}]);assert.equal(a.reserveServerMs,undefined);
 a=await request([{...full,initiatorType:'script'}]);assert.equal(a.reserveServerMs,undefined);
 a=await request([{...full,serverTiming:[{name:'other',duration:10}]}]);assert.equal(a.reserveServerMs,undefined);
 const original=root.performance.getEntriesByName;root.performance.getEntriesByName=()=>{throw Error('unsupported')};a=await request([full]);assert.equal(a.waitMs,undefined);root.performance.getEntriesByName=original;
 entries=[];root.fetch=async()=>{calls++;return {ok:true,status:200,clone(){return {arrayBuffer:()=>new Promise(()=>{})}}}};await assert.rejects(root.playNetworkFetch('room.reserve',url,{},10),{name:'TimeoutError'});a=root.getPlayNetworkTrace().at(-1);assert.equal(a.phase,'timeout');assert.ok(a.headersMs>=0);
 root.fetch=async()=>{calls++;return new Promise(()=>{})};await assert.rejects(root.playNetworkFetch('room.reserve',url,{},10),{name:'TimeoutError'});a=root.getPlayNetworkTrace().at(-1);assert.equal(a.phase,'timeout');assert.equal(a.headersMs,undefined);
 assert.equal(calls,9);assert(!JSON.stringify(root.getPlayNetworkTrace()).includes('SECRET'));
 console.log('Timing diagnostics: 9 scenarios, 9 original requests, no additional network or URL/secret persistence.');
})().catch(e=>{console.error(e);process.exitCode=1;});
const text=fs.readFileSync(require('path').join(__dirname,'../app.js'),'utf8');
const formatter=text.slice(text.indexOf('function formatBugNetworkTrace('),text.indexOf('\n}',text.indexOf('function formatBugNetworkTrace('))+2);
const fmt={};vm.createContext(fmt);vm.runInContext(formatter,fmt);
const line=fmt.formatBugNetworkTrace([{at:Date.now(),label:'room.reserve',phase:'ok',ms:123,status:201,headersMs:100,reserveServerMs:70,id:'id'}],1000);
assert.match(line,/en-têtes=100 ms/);assert.match(line,/réservation serveur=70 ms/);assert.doesNotMatch(line,/DNS=/);assert.match(line,/HTTP 201/);
