'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const source=fs.readFileSync(process.env.PLAY_APP_FILE||path.join(__dirname,'../app.js'),'utf8');const start=source.indexOf('let guestCloudResumeProbe = null;');const end=source.indexOf('// Reprend effectivement la partie',start);assert.ok(start>=0&&end>start,'missing join-specific probe ownership');const body=source.slice(source.indexOf('function isDirectPlayRoomCode('),source.indexOf('\nfunction isPlayableRoomCode('))+'\n'+source.slice(start,end);
let checks=0;function eq(a,b){assert.deepEqual(a,b);checks++}function ok(a){assert.ok(a);checks++}
const candidate={version:2,state:{roomCode:'3456',deals:[{}]}};
function rig({key=null,coldKey='key-deferred',normalResult=null,coldResult=null,normalError=null,pausedNormal=false,pausedCold=false}={}){
 let normal=0,cold=0,resumes=0,remembered=0,overlays=0,generation=1,queueNormal=[],queueCold=[];
 const sb={console,guestJoinAttemptToken:1,myRole:'guest',currentRoomCode:'3456',everConnectedAsGuest:false,deals:null,cloudResumeCandidate:null,
 captureCloudSyncContext:code=>({code,generation}),isCloudSyncContextActive:ctx=>ctx.code===sb.currentRoomCode&&ctx.generation===generation,
 getSessionAccessKey:()=>key,deferredCodeOnlyAccessKey:()=>coldKey,pullSessionState:()=>{normal++;return pausedNormal?new Promise((resolve,reject)=>queueNormal.push({resolve,reject})):normalError?Promise.reject(normalError):Promise.resolve(normalResult)},pullDeferredSessionStateByCode:(code,predicate)=>{assert.equal(typeof predicate,'function');assert.equal(predicate(),true);cold++;return pausedCold?new Promise((resolve,reject)=>queueCold.push({resolve,reject,predicate})):Promise.resolve(coldResult)},
 deferredCodeOnlyParticipantCredential:()=>({participantId:'fixture'}),rememberGuestRoomCredential:()=>remembered++,prepareCloudResumeCandidate:r=>r,showConnectingOverlay:()=>overlays++,updatePlayLoadingStage(){},pushDebugLog(){},uiResumeFromCloud:()=>{resumes++;sb.deals=[{}];sb.everConnectedAsGuest=true;sb.guestJoinAttemptToken++}};
 vm.createContext(sb);vm.runInContext(body,sb);const run=opts=>sb.offerCloudResume(sb.currentRoomCode,opts||{});const stats=()=>({normal,cold,resumes,remembered,overlays});return{sb,run,stats,queueNormal,queueCold,newRoom:()=>{generation++;sb.currentRoomCode='6789';sb.guestJoinAttemptToken++}};
}
(async()=>{
 let r=rig();eq(await r.run(),false);eq(await r.run(),false);eq(r.stats(),{normal:0,cold:1,resumes:0,remembered:0,overlays:0});
 r=rig({key:'key-deferred',normalError:Error('HTTP 403')});eq(await r.run(),false);eq(r.stats().normal,1);eq(r.stats().cold,0);
 r=rig({key:'legacy-random',normalError:Error('HTTP 403'),coldResult:candidate});eq(await r.run(),true);eq(r.stats(),{normal:1,cold:1,resumes:1,remembered:1,overlays:1});
 r=rig({coldResult:candidate});eq(await r.run(),true);eq(r.stats(),{normal:0,cold:1,resumes:1,remembered:1,overlays:1});
 r=rig({key:'valid-random',normalResult:candidate});eq(await r.run(),true);eq(r.stats(),{normal:1,cold:0,resumes:1,remembered:0,overlays:1});
 r=rig({pausedCold:true});let a=r.run(),b=r.run();eq(r.queueCold.length,1);r.queueCold[0].resolve(null);eq(await a,false);eq(await b,false);eq(r.stats().cold,1);
 r=rig({pausedCold:true});a=r.run();r.sb.guestJoinAttemptToken++;b=r.run({previousAttemptToken:1});eq(r.queueCold.length,1);r.queueCold[0].resolve(candidate);eq(await a,true);eq(await b,true);eq(r.stats().cold,1);eq(r.stats().resumes,1);
 r=rig({pausedCold:true});a=r.run();r.sb.everConnectedAsGuest=true;eq(r.queueCold[0].predicate(),false);r.queueCold[0].resolve(candidate);eq(await a,false);eq(r.stats().resumes,0);eq(r.stats().remembered,0);eq(r.stats().overlays,0);
 r=rig({key:'random',pausedNormal:true});a=r.run();r.sb.everConnectedAsGuest=true;r.queueNormal[0].reject(Error('timeout'));eq(await a,false);eq(r.stats().cold,0);eq(r.stats().resumes,0);
 r=rig({pausedCold:true});a=r.run();r.sb.guestJoinAttemptToken++;b=r.run();eq(r.queueCold.length,2);eq(r.queueCold[0].predicate(),false);eq(r.queueCold[1].predicate(),true);r.queueCold[0].resolve(candidate);eq(await a,false);eq(r.stats().remembered,0);r.queueCold[1].resolve(candidate);eq(await b,true);eq(r.stats().resumes,1);
 r=rig({pausedCold:true});a=r.run();r.newRoom();b=r.run();r.queueCold[0].resolve(candidate);eq(await a,false);eq(r.stats().resumes,0);r.queueCold[1].resolve(null);eq(await b,false);eq(r.stats().resumes,0);
 r=rig({pausedCold:true});a=r.run();r.sb.myRole='host';r.queueCold[0].resolve(candidate);eq(await a,false);eq(r.stats().resumes,0);
 r=rig();r.sb.deals=[{}];eq(await r.run(),false);eq(r.stats().normal,0);eq(r.stats().cold,0);
 console.log('Guest cloud resume gate: '+checks+' assertions; one probe per join token, known/unknown capabilities, timeout adoption and late-result guards.');
})().catch(err=>{console.error(err);process.exitCode=1});
