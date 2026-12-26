'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../peer-connection.js'),'utf8');let checks=0;
function eq(a,b){assert.deepEqual(a,b);checks++}function ok(a){assert.ok(a);checks++}
function rig({first='silent',subsequent='open',delay=100,iceMs=0,dcMs=100,dcSilent=false}={}){
 let clock=0,seq=0,timers=new Map(),peers=[],conns=[],iceRequests=0,opens=[],errors=[],timeouts=0,connected=0,data=[],disconnections=0,reservations=0;
 const schedule=(fn,ms=0)=>{timers.set(++seq,{fn,t:clock+ms});return seq};const cancel=id=>timers.delete(id);
 async function settle(){for(let i=0;i<16;i++)await Promise.resolve()}
 async function advance(end){await settle();for(;;){let next=[...timers].sort((a,b)=>a[1].t-b[1].t||a[0]-b[0])[0];if(!next||next[1].t>end)break;clock=next[1].t;timers.delete(next[0]);next[1].fn();await settle()}clock=end;await settle()}
 class Emitter{constructor(){this.events=new Map()}on(k,f){const l=this.events.get(k)||[];l.push(f);this.events.set(k,l)}emit(k,...args){for(const f of this.events.get(k)||[])f(...args)}}
 class MockConn extends Emitter{constructor(target,options){super();this.target=target;this.metadata=options.metadata;this.open=false;conns.push(this);if(!dcSilent)schedule(()=>{this.open=true;this.emit('open')},dcMs)}close(){this.open=false;this.emit('close')}}
 class MockPeer extends Emitter{constructor(options){super();this.options=options;this.destroyed=false;this.created=clock;this.index=peers.length;peers.push(this);const behavior=this.index===0?first:subsequent;if(behavior==='silent')return;schedule(()=>{if(behavior==='error'){this.emit('disconnected');this.emit('error',{type:'network'})}else if(behavior==='fatal')this.emit('error',{type:'peer-unavailable'});else this.emit('open')},delay)}connect(target,options){return new MockConn(target,options)}destroy(){this.destroyed=true;this.emit('disconnected');this.emit('error',{type:'network'})}reconnect(){schedule(()=>this.emit('open'),1)}}
 const sb={console:{log(){},warn(){},info(){}},Peer:MockPeer,setTimeout:schedule,clearTimeout:cancel,Date,Math,Promise,reserveFreshRoomCode:()=>{reservations++;return Promise.resolve('8765')},mockIce:()=>{iceRequests++;return new Promise(r=>schedule(()=>r({iceServers:[{urls:'turn:fixture.invalid'}]}),iceMs))}};
 vm.createContext(sb);vm.runInContext(src+'\n;globalThis.BridgePeerConnection=BridgePeerConnection;ensureFreshIceConfig=mockIce;',sb);
 const conn=new sb.BridgePeerConnection({onOpen:(r,c)=>opens.push({r,c,t:clock}),onTimeout:()=>timeouts++,onError:e=>errors.push(e.type),onGuestConnected:()=>connected++,onPeerDisconnected:()=>disconnections++,onData:x=>data.push(x)});
 const metadata={reconnectToken:'fixture'};conn.joinRoom('3456',metadata);
 return{conn,advance,peers,conns,opens,errors,data,metadata,stat:()=>({timeouts,connected,disconnections,iceRequests,reservations,clock})};
}
(async()=>{
 let r=rig();await r.advance(17999);eq(r.peers.length,1);eq(r.conns.length,0);await r.advance(18000);ok(r.peers[0].destroyed);r.peers[0].emit('open');eq(r.conns.length,0);await r.advance(19600);eq(r.peers.length,2);eq(r.opens,[{r:'guest',c:'3456',t:19600}]);eq(r.conns.length,1);eq(r.conns[0].target,'bridge-bid-v1-3456');eq(r.conns[0].metadata.reconnectToken,'fixture');eq(r.stat().iceRequests,1);eq(r.stat().reservations,0);eq(r.errors.length,0);await r.advance(19700);eq(r.stat().connected,1);r.peers[0].emit('error',{type:'network'});r.peers[1].emit('open');r.conns[0].emit('open');eq(r.conns.length,1);eq(r.stat().connected,1);await r.advance(60000);eq(r.stat().timeouts,0);
 r=rig({first:'open'});await r.advance(200);eq(r.peers.length,1);eq(r.conns.length,1);eq(r.stat().connected,1);await r.advance(45000);eq(r.stat().timeouts,0);
 r=rig({first:'error'});await r.advance(1600);eq(r.peers.length,2);eq(r.stat().iceRequests,1);await r.advance(1800);eq(r.stat().connected,1);eq(r.errors.length,0);eq(r.stat().reservations,0);
 r=rig({first:'silent',subsequent:'silent'});await r.advance(44999);eq(r.stat().timeouts,0);eq(r.peers.length,3);await r.advance(45000);eq(r.stat().timeouts,1);ok(r.peers.every(p=>p.destroyed));r.peers[2].emit('open');await r.advance(70000);eq(r.conns.length,0);eq(r.peers.length,3);eq(r.stat().iceRequests,1);eq(r.stat().timeouts,1);
 r=rig({first:'fatal'});await r.advance(100);eq(r.errors,['peer-unavailable']);eq(r.peers.length,1);await r.advance(60000);eq(r.stat().timeouts,0);
 r=rig();await r.advance(18000);r.conn.destroy();await r.advance(60000);eq(r.peers.length,1);eq(r.stat().timeouts,0);eq(r.opens.length,0);
 r=rig({iceMs:3000});await r.advance(1000);r.conn.destroy();await r.advance(60000);eq(r.peers.length,0);eq(r.stat().timeouts,0);
 r=rig({first:'open',dcSilent:true});await r.advance(44999);eq(r.conns.length,1);eq(r.peers.length,1);eq(r.stat().timeouts,0);await r.advance(45000);eq(r.stat().timeouts,1);r.conns[0].emit('open');r.conns[0].emit('data','stale');r.conns[0].emit('error',{type:'network'});eq(r.stat().connected,0);eq(r.data.length,0);eq(r.errors.length,0);
 r=rig({first:'open'});await r.advance(200);r.peers[0].emit('disconnected');await r.advance(201);eq(r.conns.length,1);eq(r.stat().connected,2);eq(r.opens.length,2);eq(r.stat().iceRequests,1);
 r=rig({first:'open'});await r.advance(200);r.conns[0].close();r.peers[0].emit('disconnected');await r.advance(201);eq(r.conns.length,2);const old=r.conns[0];old.emit('open');old.emit('error',{type:'network'});old.emit('data','stale');eq(r.stat().connected,1);eq(r.errors.length,0);eq(r.data.length,0);await r.advance(301);eq(r.stat().connected,2);
 r=rig({first:'open',dcSilent:true});await r.advance(20000);r.peers[0].emit('disconnected');await r.advance(20001);eq(r.conns.length,2);await r.advance(44999);eq(r.stat().timeouts,0);await r.advance(45000);eq(r.stat().timeouts,1);eq(r.stat().iceRequests,1);
 console.log('Guest startup gate: '+checks+' assertions; 18s silent retry, one shared ICE request, unchanged 45s budget, old peer/channel events ignored.');
})().catch(err=>{console.error(err);process.exitCode=1});
