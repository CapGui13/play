'use strict';
// Run with PW_EXECUTABLE and PEERJS_BUNDLE pointing to pinned 1.5.4. No live network.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.PW_EXECUTABLE,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 let external=0;
 try{
  const c=await browser.newContext({serviceWorkers:'block'});await c.route('**/*',r=>{if(r.request().url()==='http://127.0.0.1:8787/')return r.fulfill({contentType:'text/html',body:'<!doctype html><title>PLAY local transport test</title>'});external++;return r.abort()});
  const p=await c.newPage();await p.goto('http://127.0.0.1:8787/');
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(process.env.TRACE)console.log('[browser]',m.text())});
  await p.evaluate(()=>{
   const registry=new Map();
   class LocalSocket {
    static CONNECTING=0;static OPEN=1;static CLOSING=2;static CLOSED=3;
    constructor(url){this.url=url;this.readyState=0;this.id=new URL(url).searchParams.get('id');setTimeout(()=>{if(this.readyState!==0)return;this.readyState=1;registry.set(this.id,this);this.onopen?.({});this.onmessage?.({data:JSON.stringify({type:'OPEN'})})},60);}
    send(s){const m=JSON.parse(s);window.messages.push({type:m.type,src:this.id,dst:m.dst});if(!m.dst)return;const target=registry.get(m.dst);if(target&&target.readyState===1)setTimeout(()=>target.onmessage?.({data:JSON.stringify({...m,src:this.id})}),0);}
    close(){if(this.readyState===3)return;this.readyState=3;if(registry.get(this.id)===this)registry.delete(this.id);this.onclose?.({});}
   }
   window.WebSocket=LocalSocket;window.messages=[];
   window.events=[];
   window.recordPlayPerfMilestone=(name,detail)=>events.push({name,t:performance.now(),detail});
   window.reserveCalls=0;window.reserveFreshRoomCode=async()=>{window.reserveCalls++;await new Promise(r=>setTimeout(r,25));throw Object.assign(Error('mock 503'),{status:503,directFallbackEligible:true})};
  });
  await p.addScriptTag({path:process.env.PEERJS_BUNDLE});
  await p.addScriptTag({path:path.resolve(__dirname,'../peer-connection.js')});
  const explicit=process.env.PLAY_TEST_FORCE_DIRECT==='1';
  const result=await p.evaluate(async(explicit)=>{
    // Real pinned PeerJS and actual RTCPeerConnection; local signaling only. Simulated
    // broker uses no ICE servers (same host); never contacts the cloud.
    ensureFreshIceConfig=async()=>{await new Promise(r=>setTimeout(r,280));return {iceServers:[]}};
    let received=[];const t=performance.now();
    const host=new BridgePeerConnection({onOpen:()=>received.push('host-open'),onGuestConnected:()=>received.push('guest-connected'),onData:(m,i)=>{received.push(m);host.send({pong:m.ping},i)},onError:e=>received.push('error:'+e.type)});
    host.createRoom(6,undefined,{directTest:explicit});
    await new Promise(r=>setTimeout(r,180));const hiddenBeforeIce=!host.signalingOpen&&received.length===0;
    for(let i=0;i<80&&!host.signalingOpen;i++)await new Promise(r=>setTimeout(r,25));
    if(!host.signalingOpen)throw new Error('host did not become ready '+JSON.stringify(received));
    const actualConfig=host.peer.options.config;
    const transport=events.find(e=>e.name==='peer-signaling-transport-open');
    const ready=events.find(e=>e.name==='peer-signaling-open');
    const guest=new Peer('local-test-guest',{config:{iceServers:[]},debug:0});
    // This cloud Chromium cannot gather local ICE candidates without a network
    // interface. Verify a real PeerJS offer/answer with actual browser RTC objects,
    // not DataChannel delivery (which remains a physical-network recipe).
    guest.on('open',()=>guest.connect(host.peer.id,{reliable:true,metadata:{local:true}}));
    for(let i=0;i<100&&!messages.some(m=>m.type==='ANSWER');i++)await new Promise(r=>setTimeout(r,25));
    const offer=messages.find(m=>m.type==='OFFER'),answer=messages.find(m=>m.type==='ANSWER');
    const hostPc=host.conns[0]?.peerConnection;
    const hostRtcIce=hostPc?.getConfiguration().iceServers;
    guest.destroy();host.destroy();
    return {hiddenBeforeIce,readyDelay:ready.t-transport.t,iceServers:actualConfig.iceServers,hostRtcIce,offer,answer,received,reserveCalls:window.reserveCalls,total:performance.now()-t};
  },explicit);
  assert.equal(result.reserveCalls,explicit?0:1);assert.equal(result.hiddenBeforeIce,true);assert(result.readyDelay>100);assert.deepEqual(result.iceServers,[]);assert.deepEqual(result.hostRtcIce,[]);assert.match(result.offer.dst,/^bridge-bid-direct-v1-normal-\d{8}$/);assert.equal(result.answer.dst,'local-test-guest');assert.equal(external,0);assert.deepEqual(errors,[]);
  console.log('Direct fallback with real PeerJS 1.5.4 / local SDP offer-answer (not DataChannel delivery) : '+JSON.stringify(result));
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
