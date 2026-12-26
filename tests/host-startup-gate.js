'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../peer-connection.js'),'utf8');
let checks=0;function eq(a,b){assert.deepEqual(a,b);checks++}function ok(a){assert.ok(a);checks++}
function rig({reserveMs=0,iceMs=0,signalMs=0,failFirst=null,neverFirst=false,force=null,failReservation=false}={}){
 let clock=0,seq=0,timers=new Map(),reserves=0,iceCalls=0,iceRequests=0,peers=[],opens=[],errors=[],timeouts=0,closed=0;
 const schedule=(fn,ms=0)=>{timers.set(++seq,{fn,t:clock+ms});return seq};
 const cancel=id=>timers.delete(id);
 async function settle(){for(let i=0;i<16;i++)await Promise.resolve()}
 async function advance(end){
  await settle();
  for(;;){let next=[...timers].sort((a,b)=>a[1].t-b[1].t||a[0]-b[0])[0];if(!next||next[1].t>end)break;
   clock=next[1].t;timers.delete(next[0]);next[1].fn();await settle();}
  clock=end;await settle();
 }
 class MockPeer {
   constructor(id,options){this.id=id;this.options=options;this.destroyed=false;this.events=new Map();this.created=clock;this.index=peers.length;peers.push(this);
    if(this.index===0&&neverFirst)return;
    schedule(()=>{if(this.index===0&&failFirst){if(failFirst==='unavailable-id'){this.emit('error',{type:failFirst});this.emit('disconnected');}else{this.emit('disconnected');this.emit('error',{type:failFirst});}}else this.emit('open');},signalMs);}
   on(k,f){const list=this.events.get(k)||[];list.push(f);this.events.set(k,list);}
   emit(k,...args){for(const f of this.events.get(k)||[])f(...args);}
   destroy(){this.destroyed=true;this.emit('disconnected');this.emit('error',{type:'network'});}
   reconnect(){schedule(()=>this.emit('open'),1)}
 }
 const iceByCode=new Map();
 const sandbox={console:{log(){},warn(){},info(){}},Peer:MockPeer,setTimeout:schedule,clearTimeout:cancel,Date,Math,Promise,
  reserveFreshRoomCode:()=>new Promise((resolve,reject)=>{let n=++reserves;schedule(()=>failReservation?reject(Error('timeout')):resolve(String(1000+n)),reserveMs)}),
  mockEnsureIce:(room)=>{iceCalls++;if(!iceByCode.has(room)){iceRequests++;iceByCode.set(room,new Promise(resolve=>schedule(()=>resolve({iceServers:[{urls:'turn:temporary.example'}]}),iceMs)))}return iceByCode.get(room)}};
 vm.createContext(sandbox);vm.runInContext(src+'\n;globalThis.BridgePeerConnection=BridgePeerConnection; ensureFreshIceConfig=mockEnsureIce;',sandbox);
 let conn=new sandbox.BridgePeerConnection({onOpen:(r,c)=>opens.push({role:r,code:c,t:clock}),onError:e=>errors.push(e.type),onHostOpenTimeout:()=>timeouts++});
 conn.createRoom(6,force);
 return {advance,conn,peers,opens,errors,earlyConn:()=>({close(){closed++}}),stat:()=>({reserves,iceCalls,iceRequests,timeouts,closed,clock})};
}
(async()=>{
 // Log observé GC : 5,2s réservation, 4s TURN, 9,6s websocket.
 let r=rig({reserveMs:5200,iceMs:4000,signalMs:9600});await r.advance(14800);
 eq(r.opens,[{role:'host',code:'1001',t:14800}]);eq(r.stat().reserves,1);eq(r.stat().iceRequests,1);eq(r.peers[0].options.config.iceServers[0].urls,'turn:temporary.example');ok(r.conn.signalingOpen);
 // Le signal ouvre avant TURN : pas de formulaire partagé ni d'invité accepté avant relais.
 r=rig({reserveMs:100,signalMs:100,iceMs:4000});await r.advance(200);
 eq(r.opens.length,0);eq(r.conn.signalingOpen,false);r.peers[0].emit('connection',r.earlyConn());eq(r.stat().closed,1);
 await r.advance(4100);eq(r.opens[0].t,4100);eq(r.stat().reserves,1);ok(r.conn.signalingOpen);
 // Erreur transitoire et callbacks obsolètes : même code, aucun deuxième appel Redis.
 r=rig({reserveMs:1,signalMs:50,iceMs:3000,failFirst:'network'});await r.advance(6000);
 eq(r.stat().reserves,1);eq(r.stat().iceRequests,1);eq(r.peers.length,2);eq(r.peers[0].id,r.peers[1].id);eq(r.opens.length,1);eq(r.errors.length,0);
 r.peers[0].emit('open');eq(r.opens.length,1);
 // Signal silencieux : reprise après 18s, en gardant la première réservation.
 r=rig({neverFirst:true,signalMs:200,iceMs:500});await r.advance(20000);
 eq(r.peers.length,2);eq(r.stat().reserves,1);eq(r.stat().iceRequests,1);eq(r.opens[0].t,19700);eq(r.stat().timeouts,0);
 // Collision attestée : seule cause d'un nouveau code.
 r=rig({reserveMs:20,signalMs:50,iceMs:100,failFirst:'unavailable-id'});await r.advance(3000);
 eq(r.stat().reserves,2);eq(r.peers.length,2);ok(r.peers[0].id!==r.peers[1].id);eq(r.opens[0].code,'1002');
 r=rig({force:'9876',iceMs:10,signalMs:10,failFirst:'unavailable-id'});await r.advance(45000);
 eq(r.stat().reserves,0);eq(r.peers.length,1);eq(r.errors,['unavailable-id']);eq(r.opens.length,0);
 // Réservation réellement échouée : aucun faux code, pas de signal ni de demande TURN.
 r=rig({reserveMs:12000,failReservation:true});await r.advance(45000);
 eq(r.errors,['room-code-reservation-failed']);eq(r.peers.length,0);eq(r.stat().iceRequests,0);eq(r.stat().timeouts,0);
 // Reprise d'un code partagé déjà connu conserve le démarrage séquentiel strict.
 r=rig({force:'9876',iceMs:4000,signalMs:100});await r.advance(3999);eq(r.peers.length,0);await r.advance(4100);
 eq(r.opens,[{role:'host',code:'9876',t:4100}]);eq(r.stat().reserves,0);
 // Destruction de la tentative pendant la réservation et pendant TURN.
 r=rig({reserveMs:1000,iceMs:2000,signalMs:200});await r.advance(100);r.conn.destroy();await r.advance(50000);
 eq(r.peers.length,0);eq(r.opens.length,0);eq(r.stat().timeouts,0);
 r=rig({reserveMs:10,iceMs:2000,signalMs:10});await r.advance(50);r.conn.destroy();await r.advance(50000);eq(r.opens.length,0);eq(r.errors.length,0);eq(r.stat().timeouts,0);
 // Une réouverture normale du même Peer après un vrai succès continue de notifier.
 r=rig({iceMs:10,signalMs:10});await r.advance(100);r.peers[0].emit('disconnected');await r.advance(102);
 eq(r.opens.length,2);eq(r.stat().reserves,1);eq(r.peers.length,1);
 console.log('Host startup gate : '+checks+' assertions, signalisation et TURN parallèles, 0 réserve supplémentaire lors des erreurs réseau.');
})().catch(err=>{console.error(err);process.exitCode=1});
