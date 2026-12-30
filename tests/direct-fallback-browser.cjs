'use strict';
// Browser regression with two tabs of the real app. A local broadcast bus
// emulates PeerJS transport only; no external service or Redis is called.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=process.env.PLAY_TEST_ROOT||path.resolve(__dirname,'..');
const legacyRoot=process.env.PLAY_TEST_OLD_ROOT||null,legacyEngine=process.env.PLAY_TEST_LEGACY_ENGINE||null;
let servingRoot=legacyRoot||root;
const ddsProof=process.env.PLAY_TEST_DDS_PROOF==='1';
const ddsLegacyWorker=process.env.PLAY_TEST_DDS_LEGACY_WORKER;
const ddsFallback=process.env.PLAY_TEST_DDS_FALLBACK==='1';
const ddsProfile=ddsProof&&process.env.PLAY_TEST_DDS_PROFILE==='1';
const ddsAssets=new Set();
const entryDiagProof=process.env.PLAY_TEST_ENTRY_DIAG==='1';
async function verifyEntryDiag(p, selector, name, mobile=false){
 const opener=p.locator(selector), modal=p.locator('#entryDiagnosticCopy');
 const area=modal.locator('textarea'), close=modal.getByRole('button',{name:'Fermer',exact:true});
 const cross=modal.getByRole('button',{name:'Fermer le diagnostic'}), copy=modal.getByRole('button',{name:'Copier le rapport'});
 await p.context().grantPermissions(['clipboard-read','clipboard-write'],{origin:'https://play.fixture'});
 if(mobile){
   // Verify the mobile native-share path remains intact and its error opens
   // the exact same compact fallback dialog; never actually share a report.
   await p.evaluate(()=>{window.__testShares=[];Object.defineProperty(navigator,'share',{configurable:true,value:async x=>{window.__testShares.push(x);}})});
   await opener.click();assert.equal(await modal.count(),0);
   const report=await p.evaluate(()=>window.__testShares[0]);assert.equal(report.title,'Diagnostic PLAY');assert(report.text.includes('Traces réseau récentes'));
   await p.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:async()=>{throw new DOMException('cancel','AbortError')}}));
   await opener.click();await p.waitForTimeout(100);assert.equal(await modal.count(),0);
   await p.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:async()=>{throw Error('share indisponible')}}));
 }
 const open=async()=>{await opener.click();await modal.waitFor({state:'visible'});assert.equal(await modal.count(),1);assert.equal(await cross.evaluate(b=>document.activeElement===b),true);};
 const closed=async()=>{await modal.waitFor({state:'detached'});assert.equal(await opener.evaluate(b=>document.activeElement===b),true);};
 await open();
 const box=await modal.evaluate(d=>{const r=d.getBoundingClientRect(),s=getComputedStyle(d),b=getComputedStyle(d,'::backdrop');return {x:r.x,y:r.y,w:r.width,h:r.height,vw:innerWidth,vh:innerHeight,bg:s.backgroundColor,backdrop:b.backgroundColor,overflow:document.documentElement.scrollWidth,modal:d.matches(':modal')}});
 assert(box.modal);assert(box.x>=10&&box.y>=10&&box.w<=560&&box.w<box.vw&&box.h<=box.vh*(box.vh<=450?.86:.70)+1,JSON.stringify(box));
 assert(box.overflow<=box.vw+1,JSON.stringify(box));assert.equal(box.bg,'rgb(11, 61, 46)');assert.equal(box.backdrop,'rgba(0, 0, 0, 0.44)');
 const report=await area.inputValue();for(const section of ['PLAY — diagnostic local de création / chargement','Navigateur :','Version PLAY','--- Tentative en cours ---','--- Dernier incident (7 jours maximum) ---','--- Traces réseau récentes ---'])assert(report.includes(section),section);
 assert(await area.evaluate(a=>a.readOnly&&a.scrollHeight>a.clientHeight));await area.evaluate(a=>{a.scrollTop=a.scrollHeight});assert(await area.evaluate(a=>a.scrollTop>0));
 await area.evaluate(a=>{a.scrollTop=0});
 for(const b of [copy,close,cross]){const r=await b.boundingBox();assert(r.height>=44&&r.x>=box.x&&r.y>=box.y&&r.y+r.height<=box.y+box.h+1);}
 if(process.env.PLAY_TEST_DIAG_SHOTS)await p.screenshot({path:path.join(process.env.PLAY_TEST_DIAG_SHOTS,name+'.png')});
 await modal.locator('summary').click();assert.equal(await modal.locator('details').evaluate(d=>d.open),true);assert(await modal.locator('#entryDiagnosticCreoleCache').isVisible());
 await modal.locator('summary').click();
 await copy.click();await modal.getByRole('button',{name:'Rapport copié'}).waitFor();
 assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),report);
 await p.keyboard.press('Tab');assert.equal(await cross.evaluate(b=>document.activeElement===b),true);
 await p.keyboard.press('Shift+Tab');assert.equal(await modal.getByRole('button',{name:'Rapport copié'}).evaluate(b=>document.activeElement===b),true);
 await close.click();await closed();
 await open();await p.keyboard.press('Escape');await closed();
 await open();await cross.click();await closed();
 await open();if(mobile)await p.touchscreen.tap(4,4);else await p.mouse.click(4,4);await closed();
 // Rejected clipboard: preserve a manual selection rather than claim success.
 await open();
 await p.evaluate(()=>{window.__testClipboardWrite=navigator.clipboard.writeText;window.__testExecCommand=document.execCommand;Object.defineProperty(navigator.clipboard,'writeText',{configurable:true,value:async()=>{throw Error('denied')}});document.execCommand=()=>false;});
 await copy.click();await modal.getByRole('status').getByText('Texte sélectionné. Copiez-le manuellement.').waitFor();
 assert(await area.evaluate(a=>a.selectionStart===0&&a.selectionEnd===a.value.length));
 await p.evaluate(()=>{Object.defineProperty(navigator.clipboard,'writeText',{configurable:true,value:window.__testClipboardWrite});document.execCommand=window.__testExecCommand;});
 await close.click();await closed();
 // Older browser fallback: no native top layer, but compact overlay and
 // keyboard dismissal/restoration remain available.
 await p.evaluate(()=>{window.__testShowModal=HTMLDialogElement.prototype.showModal;HTMLDialogElement.prototype.showModal=undefined;});
 await open();assert.equal(await modal.evaluate(d=>d.parentElement.classList.contains('entry-diagnostic-fallback')),true);
 await p.keyboard.press('Escape');await closed();
 await p.evaluate(()=>{HTMLDialogElement.prototype.showModal=window.__testShowModal;});
 console.log('PASS compact entry diagnostic',name,JSON.stringify(box),'full text clipboard; manual selection; internal scroll; cache retained; focus; 4 closures');
}

if(legacyRoot)assert(['pons','brl-sl'].includes(legacyEngine));
const edition=process.env.PLAY_TEST_EDITION||'normal',mount=edition==='beta'?(process.env.PLAY_TEST_PLAY2==='1'?'/play2/':'/PLAY-beta/'):'/play/';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.wasm':'application/wasm','.pbn':'text/plain'};
async function run(){
 const browser=await chromium.launch({executablePath:process.env.PW_EXECUTABLE||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 let external=[],api=[],errors=[],logs=[];
 try{
 const sockets=new Set();
 async function context(mobile=false){const c=await browser.newContext({serviceWorkers:'block',viewport:mobile?{width:Number(process.env.PLAY_TEST_WIDTH||390),height:Number(process.env.PLAY_TEST_HEIGHT||844)}:{width:1280,height:800},...(mobile?{hasTouch:true,isMobile:true,...(process.env.PLAY_TEST_MOBILE_WAKE==='1'||entryDiagProof||process.env.PLAY_TEST_IPHONE_UA==='1'?{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1'}:{})}:{} )});
 await c.routeWebSocket('wss://0.peerjs.com/direct-fixture',ws=>{sockets.add(ws);ws.onMessage(m=>{for(const t of sockets)if(t!==ws)try{t.send(m)}catch{}});ws.onClose(()=>sockets.delete(ws))});
 if(process.env.PLAY_TEST_MOBILE_WAKE==='1')await c.addInitScript(()=>{
  window.testWakeRequests=0;Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:async()=>{window.testWakeRequests++;return{released:false,addEventListener(){},release(){this.released=true;return Promise.resolve()}}}}});
 });
 await c.addInitScript(()=>{
  const channel=new WebSocket('wss://0.peerjs.com/direct-fixture');
  const queued=[];channel.onopen=()=>{for(const m of queued)channel.send(JSON.stringify(m));queued.length=0;};
  const peers=new Map(),conns=new Map();
  class Emitter {constructor(){this.handlers={}} on(type,fn){(this.handlers[type]||=[]).push(fn);return this} emit(type,v){for(const f of this.handlers[type]||[])f(v)}}
  const msg=value=>{if(channel.readyState===1)channel.send(JSON.stringify(value));else queued.push(value)};
  let count=0;
  class LocalConn extends Emitter{
   constructor(owner,peer,connectionId,metadata){super();this.owner=owner;this.peer=peer;this.connectionId=connectionId;this.metadata=metadata;this.open=false;this.peerConnection=null;conns.set(connectionId,this);}
   start(){this.open=true;this.emit('open')}
   send(data){if(this.open)msg({type:'data',id:this.connectionId,to:this.peer,from:this.owner.id,data});}
   close(){if(this.open){this.open=false;msg({type:'close',id:this.connectionId,to:this.peer});this.emit('close')}}
  }
  window.Peer=class Peer extends Emitter{
   constructor(id,options){super();if(typeof id!=='string'){options=id||{};id='fixture-'+crypto.randomUUID()}this.id=id;this.options=options||{};this.destroyed=false;this.disconnected=false;this.open=false;peers.set(id,this);setTimeout(()=>{if(!this.destroyed){this.open=true;this.emit('open',id)}},20)}
   connect(to,opt){const id=this.id+'-'+(++count)+'-'+crypto.randomUUID(),c=new LocalConn(this,to,id,opt.metadata);msg({type:'connect',id,to,from:this.id,metadata:opt.metadata});return c}
   reconnect(){if(!this.destroyed){this.disconnected=false;this.open=true;this.emit('open',this.id)}}
   destroy(){this.destroyed=true;this.open=false;peers.delete(this.id);for(const cc of conns.values())if(cc.owner===this)cc.close();}
  };
  channel.onmessage=({data})=>{const m=JSON.parse(data);
   const peer=peers.get(m.to);if(!peer||peer.destroyed)return;
   if(m.type==='connect'){
    const cc=new LocalConn(peer,m.from,m.id,m.metadata);peer.emit('connection',cc);
    setTimeout(()=>{cc.start();msg({type:'ack',id:m.id,to:m.from})},10);
   }else if(m.type==='ack')conns.get(m.id)?.start();
   else if(m.type==='data')conns.get(m.id)?.emit('data',m.data);
   else if(m.type==='close'){let cc=conns.get(m.id);if(cc){cc.open=false;cc.emit('close')}}
  };
 });
 await c.route('**/*',async r=>{
  const u=new URL(r.request().url());
  if(u.origin==='https://play.fixture'){
    if(ddsProof&&u.pathname.includes('/dds/'))ddsAssets.add(u.pathname);
    if(ddsProof&&ddsLegacyWorker&&u.pathname.endsWith('/dds/local-dds-worker.js')){
      return r.fulfill({status:200,contentType:'text/javascript',body:fs.readFileSync(ddsLegacyWorker)});
    }
    if(ddsProof&&ddsFallback&&u.pathname.endsWith('/dds/dds_web_contract_v1.wasm')){
      return r.fulfill({status:404,body:''});
    }
    let f=path.join(servingRoot,decodeURIComponent(u.pathname).slice(mount.length));if(f===servingRoot||f===servingRoot+'/')f=path.join(servingRoot,'index.html');
    if(!f.startsWith(servingRoot+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});
    return r.fulfill({status:200,contentType:mime[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)});
  }
  if((process.env.PLAY_TEST_SL_MODEL||process.env.PLAY_TEST_LEGACY_SL_MODEL) && u.origin==='https://raw.githubusercontent.com' && u.pathname==='/brannondorsey/nickel-bridge/27c8e0ff8947c1635dfea4c1b1a9e80a791b2840/packages/ai/models/sl.bin'){
    return r.fulfill({status:200,headers:{'access-control-allow-origin':'*'},contentType:'application/octet-stream',body:fs.readFileSync(process.env.PLAY_TEST_SL_MODEL||process.env.PLAY_TEST_LEGACY_SL_MODEL)});
  }
  if(u.hostname.includes('api-gen-beta.vercel.app')){
    api.push({path:u.pathname,method:r.request().method()});
    const reserve=u.pathname.includes('reserve-code');
    if(reserve&&process.env.PLAY_TEST_TIMEOUT==='1')return r.abort('failed');
    return r.fulfill({status:503,headers:{'access-control-allow-origin':'*','content-type':'application/json'},body:JSON.stringify({error:reserve?'Stockage temporairement indisponible':'unexpected API call'})});
  }
  external.push(u.origin);return r.abort();
 });
 return c;}
 const hc=await context(process.env.PLAY_TEST_MOBILE_HOST==='1'),gc=await context(process.env.PLAY_TEST_MOBILE==='1');
 async function tab(c,url){const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(process.env.TRACE)console.log('[browser]',m.text());if(m.type()==='error')logs.push(m.text())});await p.goto(url);return p}
 const forceDirect=process.env.PLAY_TEST_FORCE_DIRECT==='1';
 const h=await tab(hc,'https://play.fixture'+mount+(forceDirect?'?direct-test=1':''));
 const expectedDirectTest=forceDirect&&edition==='beta';
 assert.equal(await h.locator('#directPlayTestNote').isVisible(),expectedDirectTest);
 assert.equal(await h.locator('#createRoomBtn').innerText(),expectedDirectTest?'Créer une partie directe (test)':'Créer une partie');
 if(entryDiagProof)await verifyEntryDiag(h,'#screen-landing [data-ui-click="report-entry-bug"]','desktop-landing');
 await h.locator('#createRoomBtn').click();
 await h.waitForFunction(()=>typeof currentRoomCode!=='undefined'&&/^\d{8}$/.test(currentRoomCode)&&document.querySelector('#screen-lobby').style.display!=='none',null,{timeout:15000}).catch(async e=>{console.log('host debug',errors,logs,external,api,await h.evaluate(()=>({code:typeof currentRoomCode==='undefined'?null:currentRoomCode,peer:typeof peerConn==='undefined'?null:peerConn?.peer?.id,screen:[...document.querySelectorAll('.screen')].map(e=>[e.id,e.className,e.style.display]),err:document.querySelector('#landingError')?.textContent})));throw e});
 if(legacyRoot){await h.locator('#robotEngineSelect').selectOption(legacyEngine);assert.equal(await h.evaluate(()=>robotEngine),legacyEngine);}
 if(process.env.PLAY_TEST_SL_MODEL){
  assert.deepEqual(await h.locator('#robotEngineSelect option').evaluateAll(o=>o.map(x=>[x.value,x.textContent])),[['pons','Pons'],['brl-sl','BRL-SL (WBridge5)']]);
  assert.equal(await h.locator('#robotEngineSelect').inputValue(),'brl-sl');
  await h.evaluate(()=>uiSetRobotEngine('brl-rl'));assert.equal(await h.evaluate(()=>robotEngine),'brl-sl');
  await h.evaluate(()=>uiSetRobotEngine('creole-auto'));assert.equal(await h.evaluate(()=>robotEngine),'brl-sl');
  await h.locator('#robotEngineSelect').selectOption('pons');assert.equal(await h.evaluate(()=>robotEngine),'pons');
  await h.locator('#robotEngineSelect').selectOption('brl-sl');
 }
 const boardCount=process.env.PLAY_TEST_BOARD_FRAMING==='1'?2:1;
 const room=await h.evaluate(()=>currentRoomCode);
 assert.match(room,/^\d{8}$/);
 const link=await h.locator('#shareLinkInput').inputValue();assert(link.includes('room='+room));assert(!new URL(link).searchParams.has('direct-test'));assert(!new URL(h.url()).searchParams.has('direct-test'));
 assert.equal(await h.evaluate(()=>peerConn.peer.id),'bridge-bid-direct-v1-'+edition+'-'+room);
 assert.equal(await h.evaluate(()=>getSessionAccessKey(currentRoomCode)),null);
 const g=await tab(gc,'https://play.fixture'+mount);
 if(process.env.PLAY_TEST_MOBILE==='1'){for(const digit of room)await g.locator('[data-ui-click="join-code-digit"][data-digit="'+digit+'"]').click();assert.equal(await g.locator('#joinCodeInput').inputValue(),room);assert(await g.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}else await g.locator('#joinCodeInput').fill(room);await g.locator('#joinRoomBtn').click();
 const name=g.locator('#nicknamePromptInput');if(await name.isVisible()){await name.fill('Joueur test');await g.evaluate(()=>uiConfirmNicknamePrompt());}
 await h.waitForFunction(()=>participants.length===2,null,{timeout:15000});
 await g.waitForFunction(()=>myRole==='guest'&&myParticipantId&&participants.length===2,null,{timeout:15000});
 assert.equal(await g.evaluate(()=>currentRoomCode),room);assert.equal(await g.evaluate(()=>peerConn.isConnected()),true);
 // assign two human hands, two robots (seat values from actual menu)
 const seats=await h.evaluate(()=>[...document.querySelectorAll('#seatAssignmentGrid select')].map(el=>[el.outerHTML.slice(0,200),Array.from(el.options).map(o=>[o.value,o.textContent])]));
 console.log('seats',JSON.stringify(seats));
 await h.evaluate(async robots=>{const guest=participants.find(p=>p.id!=='host').id;await uiAssignSeat('N','host');await uiAssignSeat('S',guest);await uiAssignSeat('E',robots?null:'host');await uiAssignSeat('W',robots?null:guest);if(robots)uiSetRobotBiddingMode(true)},process.env.PLAY_TEST_ROBOTS==='1');
 console.log('after assignment',await h.evaluate(()=>({seatAssignment,participants:participants.map(p=>({id:p.id,name:p.name}))})));
 // Deterministic corpus for this A/B measurement only. Same local generator,
 // conditions, UI, scheduler, and public auction; the fixture stabilizes the
 // random source and sample ID, not any result.
 if(ddsProof&&process.env.PLAY_TEST_DDS_PONS==='1'){
   await h.evaluate(()=>ensurePonsClientReady());
   assert(await h.evaluate(()=>!!window.PonsEngine?.loaded),'PONS conditioning was not ready');
 }
 if(ddsProof)await h.evaluate(seed=>{
   const original=generateRandomDeal;
   generateRandomDeal=(...args)=>{
     const previous=Math.random;let state=seed;
     Math.random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
     try{const d=original(...args);d.statisticalSeedId='live_00000000000000000000babe'+seed;return d}
     finally{Math.random=previous;}
   };
 },Number(process.env.PLAY_TEST_DDS_SEED||20261230));
 if(ddsProfile)await h.evaluate(()=>{
 window.__calcProfile={};
 const wrap=(name,get,set)=>{let f=get();if(typeof f!=='function')return;let rows=window.__calcProfile; rows[name]={calls:0,ms:0};set(function(...args){const t=performance.now();try{return f.apply(this,args)}finally{rows[name].calls++;rows[name].ms+=performance.now()-t}})};
 for(const name of ['actualDealParFromKnownDeal','statisticalParPublicConditioning','contractChanceBuildCandidates','contractChancePrimaryParTarget','contractChanceTargetsForDeal','contractChancePopulationPlan','contractChanceQueueForDeal']) wrap(name,()=>eval(name),f=>eval(name+'=f'));
 for(const name of ['sampleHandsDeterministic','profilesForSeats','publicConstraintsFromPonsInference'])wrap(name,()=>window.PlayStatisticalPar[name],f=>window.PlayStatisticalPar[name]=f);
 if(window.PonsEngine)wrap('Pons.infer',()=>window.PonsEngine.infer,f=>window.PonsEngine.infer=f);
 });
 // Generate through the production app with local generator, then start.
 await h.locator('#randomDealCount').fill(String(boardCount));await h.locator('#generateRandomDealsBtn').click();
 await h.waitForFunction(()=>!!pendingParsedDeals?.length||!!pendingOrderedDeals?.length,null,{timeout:20000}).catch(async e=>{console.log('dealsdebug',await h.evaluate(()=>({pendingParsedDeals:pendingParsedDeals?.length,pendingOrderedDeals:pendingOrderedDeals?.length,err:document.querySelector('#dealStatus')?.textContent})));throw e});
 console.log('start disabled',await h.locator('#startGameBtn').isDisabled());
 await h.locator('#startGameBtn').click();await h.waitForFunction(n=>deals?.length===n,boardCount,{timeout:20000});await g.waitForFunction(n=>deals?.length===n,boardCount,{timeout:20000});
 if(process.env.PLAY_TEST_MOBILE_WAKE==='1'){
   assert.equal(await h.locator('#playWakeLockBtn').evaluate(b=>b.hidden),true);
   assert.equal(await h.evaluate(()=>window.testWakeRequests),0);
   await g.waitForFunction(()=>window.testWakeRequests>0&&document.querySelector('#playWakeLockBtn').dataset.wakeState==='active');
   assert.equal(await g.locator('#playWakeLockBtn').evaluate(b=>b.hidden),false);
 }
 if(entryDiagProof){
  for(const [p,name,mobile] of [[h,'desktop-room',false],[g,'mobile-room',true]]){
   const snapshot=()=>p.evaluate(()=>JSON.stringify({room:currentRoomCode,role:myRole,board:boardIndex,history:auctionHistory,seats:mySeats,hands:currentDeal().hands,engine:robotEngine,peer:peerConn?.peer?.id}));
   const before=await snapshot();
   await p.evaluate(()=>{window.__diagTestLoading=showConnectingOverlay('Connexion en cours…',{kind:'connection',stage:'Liaison à l’hôte encore en attente',timeoutMs:0});});
   await verifyEntryDiag(p,'#connectingOverlay [data-ui-click="report-entry-bug"]',name,mobile);
   assert.equal(await snapshot(),before);
   assert(await p.evaluate(()=>activePlayLoading===window.__diagTestLoading));
   assert(await p.locator('#connectingOverlay').isVisible());
   await p.evaluate(()=>hideConnectingOverlay(window.__diagTestLoading));assert.equal(await snapshot(),before);
  }
  console.log('PASS diagnostic: active room, hands, auction, loading operation, engine and PeerJS unchanged');
 }
 console.log('game host',await h.evaluate(()=>({ro:myRole,board:boardIndex,seatAssignment,auctionHistory,robotEngine,save:document.querySelector('#playSaveIndicator')?.textContent})));
 // Both client views share the same history; send guest/host bid if their turn.
 if(process.env.PLAY_TEST_ROBOTS==='1'){
   assert.equal(await h.evaluate(()=>robotEngine),process.env.PLAY_TEST_SL_MODEL?'brl-sl':edition==='beta'?'brl-rl':'pons');
   // Robot may have bid before either human. Continue until completed, never
   // force robot decisions; this exercises the actual selected local engine.
   let recoveryChecked=false;
   for(let i=0;i<30;i++){
     if(await h.evaluate(()=>isAuctionOver(auctionHistory)))break;
     const st=await h.evaluate(()=>({seat:currentTurnSeat(currentDeal().dealer,auctionHistory),hist:auctionHistory.length,seatAssignment}));
     const owner=st.seatAssignment[st.seat];
     if(owner){
       const target=owner==='host'?h:g;
       await target.waitForFunction(n=>auctionHistory.length===n,st.hist,{timeout:10000});
       if(process.env.PLAY_TEST_ROBOT_RECOVERY==='1'&&!recoveryChecked&&!st.seatAssignment['NESW'[('NESW'.indexOf(st.seat)+1)%4]]){
         await h.evaluate(()=>{window.__realBrl=window.BrlEngine;window.__badRobotCalls=0;window.BrlEngine={...window.__realBrl,decideRobotCallForApp:async()=>{window.__badRobotCalls++;return{call:'BAD'}}};});
         const call=await target.evaluate(()=>{const seat=currentTurnSeat(currentDeal().dealer,auctionHistory);for(const n of [1,2,3,4,5,6,7])for(const suit of ['C','D','H','S','NT'])if(isCallLegal(auctionHistory,n+suit,seat))return n+suit;return 'PASS';});
         await target.evaluate(c=>uiMakeCall(c),call);
         await h.locator('#robotRecoveryPanel button').waitFor({state:'visible',timeout:10000});
         assert.equal(await h.evaluate(()=>auctionHistory.length),st.hist+1);
         await g.waitForFunction(n=>auctionHistory.length===n,st.hist+1);
         await h.evaluate(()=>{maybeRobotBid();maybeRobotBid();maybeRobotBid()});
         await h.waitForTimeout(500);assert.equal(await h.evaluate(()=>window.__badRobotCalls),1);
         await h.evaluate(()=>{window.BrlEngine=window.__realBrl;});
         await h.locator('#robotRecoveryPanel button').click();
         await h.waitForFunction(n=>auctionHistory.length>n,st.hist+1,{timeout:15000});
         await g.waitForFunction(n=>auctionHistory.length>n,st.hist+1,{timeout:10000});
         assert.equal(await h.locator('#robotRecoveryPanel').count(),0);
         recoveryChecked=true;console.log('PASS real recovery UI: malformed model result is not broadcast, no automatic retry, explicit retry resumes verified SL');
       }else await target.evaluate(()=>uiMakeCall('PASS'));
     }
     await h.waitForFunction(n=>auctionHistory.length>n,st.hist,{timeout:40000});
     assert(await h.evaluate(()=>{const over=isAuctionOver(auctionHistory),slots='NESW'.indexOf(currentDeal().dealer)+auctionHistory.length;return document.querySelector('#auctionLedgerBody').rows.length===(over?Math.max(1,Math.ceil(slots/4)):Math.floor(slots/4)+1);}));

   }
   assert(await h.evaluate(()=>isAuctionOver(auctionHistory)));
   if(process.env.PLAY_TEST_ROBOT_RECOVERY==='1')assert(recoveryChecked,'robot recovery scenario not exercised');
   assert(await h.evaluate(()=>document.querySelector('#auctionLedgerBody').rows.length===Math.max(1,Math.ceil(('NESW'.indexOf(currentDeal().dealer)+auctionHistory.length)/4))));

   await g.waitForFunction(n=>auctionHistory.length===n,await h.evaluate(()=>auctionHistory.length));
   assert.deepEqual(await h.evaluate(()=>auctionHistory),await g.evaluate(()=>auctionHistory));
   assert(await h.evaluate(()=>auctionHistory.some(x=>x.seat==='E'||x.seat==='W')));
   if(process.env.PLAY_TEST_SL_MODEL){assert.equal(await h.evaluate(()=>window.BrlEngine.isReady('sl')),true);assert.equal(await h.evaluate(()=>window.BrlEngine.isReady('rl')),false);assert.equal(await h.evaluate(()=>creoleEngine===null&&creoleServerRoom===false),true);}

 }else {
 let disconnectedChecked=false;
 let finalStart=0;
 for(let i=0;i<4;i++){
  const who=await h.evaluate(()=>({next:currentTurnSeat(currentDeal().dealer,auctionHistory),hist:auctionHistory.length,seatAssignment}));
  assert.equal(who.hist,i);
  const target=who.seatAssignment[who.next]==='host'?h:g;
  assert(await target.evaluate(()=>mySeats.includes(currentTurnSeat(currentDeal().dealer,auctionHistory))));
  if(target===g&&!disconnectedChecked&&!ddsProof){
    disconnectedChecked=true; const id=await g.evaluate(()=>myParticipantId);
    await g.evaluate(()=>peerConn.destroy());
    await g.evaluate(()=>uiMakeCall('PASS'));
    assert.equal(await g.evaluate(()=>auctionHistory.length),i);
    await g.reload();
    await g.waitForFunction(({id,i,n})=>myParticipantId===id&&deals?.length===n&&auctionHistory.length===i,{id,i,n:boardCount},{timeout:20000});
    assert(await g.evaluate(()=>peerConn.isConnected()));
  }
  if(ddsProof&&i===3)finalStart=Date.now();
  await target.evaluate(call=>uiMakeCall(call),i===0?(ddsProof?(process.env.PLAY_TEST_DDS_CONTRACT||'1C'):'1C'):'PASS');
  await Promise.all([h,g].map(p=>p.waitForFunction(n=>auctionHistory.length===n,i+1,{timeout:5000})));
  assert.deepEqual(await h.evaluate(()=>auctionHistory),await g.evaluate(()=>auctionHistory));
 }
 assert(await h.evaluate(()=>isAuctionOver(auctionHistory)));
 assert(await g.evaluate(()=>isAuctionOver(auctionHistory)));
 if(ddsProof){
   const evidence = await h.evaluate(()=>({deal:dealToPbnStringForDD(currentDeal()),seed:currentDeal().statisticalSeedId,history:auctionHistory.map(x=>x.call)}));
   await h.waitForFunction(()=>{
     const s=currentDeal()?.statisticalChanceSnapshot, values=Object.values(s?.values||{});
     return values.length>0&&values.every(v=>v.done)&&!!document.querySelector('.contract-final-chance.is-done');
   },null,{timeout:120000}).catch(async e=>{console.log('DDS diagnostic',JSON.stringify(await h.evaluate(()=>getStatParDiagnostic())));throw e;});
   const settledMs=Date.now()-finalStart;
   const host=await h.evaluate(()=>({table:currentDeal().ddTable,par:window.PlayDealerPar.dealerPar(currentDeal().ddTable,currentDeal().dealer,currentDeal().vulnerable),stats:currentDeal().statisticalChanceSnapshot,visible:document.querySelector('#contractResult')?.innerText,diag:getStatParDiagnostic()}));
   await g.waitForFunction(s=>JSON.stringify(currentDeal()?.statisticalChanceSnapshot)===s,JSON.stringify(host.stats),{timeout:10000});
   const guest=await g.evaluate(()=>({table:currentDeal().ddTable,par:window.PlayDealerPar.dealerPar(currentDeal().ddTable,currentDeal().dealer,currentDeal().vulnerable),stats:currentDeal().statisticalChanceSnapshot}));
   assert.deepEqual(guest.stats,host.stats);assert.deepEqual(guest.table,host.table);assert.deepEqual(guest.par,host.par);
   assert.deepEqual(errors,[]);
   if(!ddsLegacyWorker){
     assert([...ddsAssets].some(u=>u.endsWith('/dds_web_contract_v1.js')),'new DDS was not requested');
     assert([...ddsAssets].some(u=>u.endsWith('/dds_web_contract_v1.wasm')),'new WASM was not requested');
     if(ddsFallback)assert([...ddsAssets].some(u=>u.endsWith('/dds_web_wasm.wasm')),'old pair did not recover');
     else assert(![...ddsAssets].some(u=>u.endsWith('/dds_web_wasm.wasm')),'candidate silently fell back');
   }
   if(ddsProfile)console.log('PROFILE '+JSON.stringify(await h.evaluate(()=>window.__calcProfile)));
   console.log('DDS_PROOF '+JSON.stringify({evidence,settledMs,host,guest,assets:[...ddsAssets],errors}));
   return;
 }
 assert(disconnectedChecked);
 }
 if(process.env.PLAY_TEST_BOARD_FRAMING==='1'){
   // Real host navigation + remote goto-board, with the mobile guest at an arbitrary scroll.
   await g.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
   const hostBefore=await h.evaluate(()=>scrollY);
   await h.evaluate(()=>gotoBoard(1));
   await g.waitForFunction(()=>boardIndex===1&&document.querySelector('#turnIndicator').textContent.trim().length>0,null,{timeout:10000});
   await g.waitForFunction(()=>{const p=document.querySelector('#screen-game .hands-panel');const goal=(Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-top'))||0)+4;return Math.abs(p.getBoundingClientRect().top-goal)<=2},null,{timeout:3000}).catch(async e=>{console.log('Frame diagnostic',await g.evaluate(()=>({hand:document.querySelector('.hands-panel').getBoundingClientRect().toJSON(),options:document.querySelector('.hand-display-options').getBoundingClientRect().toJSON(),bar:document.querySelector('#connectionBar')?.getBoundingClientRect().toJSON(),view:visualViewport?.height,scrollY,docHeight:document.documentElement.scrollHeight,bodyClass:document.body.className,innerWidth,innerHeight,boardIndex,turn:document.querySelector('#turnIndicator').textContent})));throw e});
   const frame=await g.evaluate(()=>({hand:document.querySelector('#screen-game .hands-panel').getBoundingClientRect().top,options:document.querySelector('#screen-game .hand-display-options').getBoundingClientRect().bottom,indicator:document.querySelector('#turnIndicator').getBoundingClientRect().bottom,viewport:visualViewport?.height||innerHeight,bar:document.querySelector('#connectionBar')&&getComputedStyle(document.querySelector('#connectionBar')).display!=='none'?document.querySelector('#connectionBar').getBoundingClientRect().bottom:0,scrollY}));
   console.log('Mobile framing',JSON.stringify(frame));
   assert(frame.options<=1,'options remain visible');assert(frame.indicator<=frame.viewport+1,'waiting line outside viewport');
   assert.equal(await h.evaluate(()=>scrollY),hostBefore,'desktop auto-scroll unexpected');
 }
 // A reload of the host uses its own device's isolated local snapshot.
 const history=await h.evaluate(()=>auctionHistory);
 if(legacyRoot){
   assert.equal(await h.evaluate(()=>readResumableHostState(currentRoomCode).localRobotEngine),undefined);
   servingRoot=root;
 }
 await h.evaluate(()=>peerConn.destroy());
 await h.reload();
 await h.waitForFunction(n=>myRole==='host'&&deals?.length===n&&peerConn?.signalingOpen,boardCount,{timeout:20000});
 assert.deepEqual(await h.evaluate(()=>auctionHistory),history);
 assert.equal(await h.evaluate(()=>currentRoomCode),room);
 if(legacyRoot){assert.equal(await h.evaluate(()=>robotEngine),legacyEngine);assert.equal(await h.evaluate(()=>roomLocalRobotEngine),legacyEngine);assert.equal(await h.evaluate(()=>readResumableHostState(currentRoomCode).localRobotEngine),legacyEngine);}
 assert.equal(await h.evaluate(()=>deals.length),await g.evaluate(()=>deals.length));
 const reservationV2=fs.readFileSync(path.join(root,'session-storage.js'),'utf8').includes('function makeReservationRequestId()');
 assert.equal(api.filter(x=>x.path.includes('reserve-code')).length,expectedDirectTest?0:reservationV2?2:1);
 assert.deepEqual(api.filter(x=>!x.path.includes('reserve-code')),[]);
 assert.deepEqual(errors,[]);
 console.log('PASS DIRECT browser host/guest/generation/game',room,JSON.stringify(api),JSON.stringify(logs.slice(0,5)));
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
