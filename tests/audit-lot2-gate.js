'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const app=fs.readFileSync('app.js','utf8'),peer=fs.readFileSync('peer-connection.js','utf8');
let a=app.indexOf('function buildGuestHandlers()'),b=app.indexOf('\nfunction ',a+10),hides=0;
const old=vm.runInNewContext('let guestJoinAttemptToken=1;'+app.slice(a,b)+'\nconst old=buildGuestHandlers();guestJoinAttemptToken=2;old',{hideConnectingOverlay:()=>hides++,handlePeerData(){}});
old.onTimeout();old.onError({type:'network'});assert.equal(hides,0);
(async()=>{a=peer.indexOf('const PEERJS_SCRIPT_URLS');b=peer.indexOf('// Voir échange',a);let timers=[],requests=[],duration=0,err;const document={createElement:()=>({dataset:{},addEventListener(){},remove(){}}),head:{appendChild:s=>requests.push(s.src)}};const ensure=vm.runInNewContext(peer.slice(a,b)+'\nensurePeerJsReady',{document,window:{},setTimeout:(f,ms)=>{timers.push({f,ms});return timers.length},clearTimeout(){}});const promise=ensure().catch(e=>err=e);for(let i=0;i<3;i++){const t=timers.shift();duration+=t.ms;t.f();for(let j=0;j<10;j++)await Promise.resolve()}await promise;assert.equal(requests[0],'./vendor/peerjs.min.js');assert.equal(requests.length,3);assert.equal(duration,32000);assert(err);console.log('Audit lot 2: OK')})().catch(e=>{console.error(e);process.exitCode=1});
