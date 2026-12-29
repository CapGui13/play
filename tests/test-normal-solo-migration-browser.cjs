'use strict';
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const old=process.env.PLAY_TEST_OLD_ROOT,newRoot=process.env.PLAY_TEST_ROOT;assert(old&&newRoot,'old and candidate normal packaged sites required');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.bin':'application/octet-stream','.wasm':'application/wasm'};
(async()=>{const b=await chromium.launch({executablePath:process.env.PW_EXECUTABLE,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 for(const engine of ['pons','brl-sl']){
  const context=await b.newContext({serviceWorkers:'block'});let root=old,errors=[],external=[];
  await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!=='https://play.fixture'){external.push(u.origin);return r.abort();}
   let f=path.join(root,u.pathname.replace(/^\/play\//,''));if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});
   return r.fulfill({status:200,contentType:mime[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)});});
  const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto('https://play.fixture/play/solo.html');
  await p.locator('#createRoomBtn').click();await p.locator('#robotEngineSelect').selectOption(engine);
  await p.evaluate(()=>uiSetRobotBiddingMode(false));
  await p.locator('#randomDealCount').fill('1');await p.locator('#generateRandomDealsBtn').click();await p.waitForFunction(()=>pendingParsedDeals?.length||pendingOrderedDeals?.length);
  await p.locator('#startGameBtn').click();await p.waitForFunction(()=>deals?.length===1&&mySeats.includes(currentTurnSeat(currentDeal().dealer,auctionHistory)),null,{timeout:15000});
  await p.evaluate(()=>{const seat=currentTurnSeat(currentDeal().dealer,auctionHistory);uiMakeCall(isCallLegal(auctionHistory,'1C',seat)?'1C':'PASS')});
  await p.waitForFunction(()=>isAuctionOver(auctionHistory)&&localStorage.getItem('bridgeBidSoloV1:normal'));
  const snap=await p.evaluate(()=>{localStorage.setItem('PLAY-beta:v1:bridgeBidSoloV1:beta','beta-sentinel');return localStorage.getItem('bridgeBidSoloV1:normal')});
  const saved=JSON.parse(snap);assert.equal(saved.engine,engine);assert(saved.deals[0].auctionHistory.length>=1);
  root=newRoot;await p.reload();const afterHide=JSON.parse(await p.evaluate(()=>localStorage.getItem('bridgeBidSoloV1:normal')));
  const semantic=({rev,savedAt,...data})=>data;assert.deepEqual(semantic(afterHide),semantic(saved));
  assert.equal(await p.evaluate(()=>robotEngine),'brl-sl');
  await p.locator('#soloResumeBtn').click();await p.waitForFunction(()=>deals?.length===1&&myRole==='host');
  assert.equal(await p.evaluate(()=>robotEngine),engine);
  assert.equal(await p.evaluate(()=>localStorage.getItem('PLAY-beta:v1:bridgeBidSoloV1:beta')),'beta-sentinel');
  const current=await p.evaluate(()=>auctionHistory);assert.deepEqual(current,saved.deals[0].auctionHistory);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await context.close();console.log('PASS legacy normal solo',engine,'same history, no cloud, beta untouched');
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
