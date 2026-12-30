/* Chromium test, entirely mocked networking (no production/Redis requests).
   Run from repo: PLAY_ADMIN_TEST_URL=http://127.0.0.1:PORT \
   PLAY_CHROMIUM=/path/to/chromium node tests/test-admin-history-browser.cjs */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const base=process.env.PLAY_ADMIN_TEST_URL||'http://127.0.0.1:8765';
const now=Date.now();
const row=(id,code,names=['Test'])=>({id,code,names,humanNames:names,mode:'live',historical:false,firstSavedAt:now,lastSavedAt:now,lastActivityAt:now,loaded:4,started:3,completed:2,everStarted:3,everCompleted:2,calls:9,durationMs:60000,durationSegments:1,days:{}});
const A=row('a','1234'),B=row('b','5678',['Autre']);
const payload=(rooms,nextOffset=null,bootstrapDone=true)=>({rooms,nextOffset,bootstrapDone});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.PLAY_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 const ctx=await browser.newContext({viewport:{width:1366,height:900},acceptDownloads:true});
 const p=await ctx.newPage(); const errors=[];p.on('pageerror',e=>errors.push(e.message));
 let replies=[],calls=[],active=0,maxActive=0;
 await ctx.route('https://api-gen-beta.vercel.app/**',async route=>{
  const u=new URL(route.request().url());
  active++;maxActive=Math.max(maxActive,active);
  try{
   if(u.pathname.endsWith('/play-rooms'))return await route.fulfill({json:{rooms:[{code:'1234',detail:'Salle test'}],observedAt:now},headers:{'access-control-allow-origin':'*'}});
   if(u.pathname.endsWith('/play-incidents'))return await route.fulfill({json:{rows:[{kind:'cloud',reason:'http-error',count:3,hour:now}]},headers:{'access-control-allow-origin':'*'}});
   assert.equal(u.pathname,'/api/play-history');calls.push(u.search);
   const item=replies.shift();assert(item,'Unexpected additional history request');
   if(item.abort)return await route.abort('failed');
   return await route.fulfill({status:item.status||200,json:item.body||{error:'history-unavailable'},headers:{'access-control-allow-origin':'*'}});
  }finally{active--}
 });
 const reset=(r)=>{calls=[];replies=r;maxActive=0};
 const go=async()=>{await p.goto(base+'/admin/history.html');await p.locator('#dashboard[aria-busy=false]').waitFor({timeout:30000})};
 const refresh=async()=>{await p.locator('#refresh-history').click();await p.locator('#dashboard[aria-busy=false]').waitFor({timeout:30000})};
 const ok=(q)=>({body:q}), err=(status)=>({status});
 const status=()=>p.locator('#loaded-status').getAttribute('data-state');
 reset([ok(payload([A],100)),ok(payload([B]))]);await go();
 assert.deepEqual(calls,['?offset=0','?offset=100']);assert.equal(maxActive,1);
 assert.equal(await status(),'ready');assert.equal(await p.locator('#history-rows tr').count(),2);assert.equal(await p.locator('#metrics .metric').count(),6);
 assert.equal(await p.locator('#chart .barrow').count(),14);assert.equal(await p.locator('#player-rows tr').count(),2);
 await p.locator('#search').fill('Autre');assert.equal(await p.locator('#history-rows tr').count(),1);
 const dlPromise=p.waitForEvent('download');await p.locator('#export').click();const dl=await dlPromise;const exported=await fs.readFile(await dl.path(),'utf8');assert(exported.includes('5678'));assert(!exported.includes('1234'));
 await p.locator('#search').fill('');
 reset([err(503),ok(payload([A]))]);await refresh();assert.deepEqual(calls,['?offset=0','?offset=0']);assert.equal(await status(),'ready');
 reset([ok(payload([B],100)),err(503),err(503),err(503)]);await refresh();
 assert.equal(await status(),'stale');assert.match(await p.locator('#history-rows').innerText(),/1234/);assert.doesNotMatch(await p.locator('#history-rows').innerText(),/5678/);assert(await p.locator('#export').isEnabled());
 await p.locator('#search').fill('zzz');assert.equal(await status(),'stale');await p.locator('#search').fill('');
 reset([err(429)]);await refresh();assert.equal(calls.length,1);assert.equal(await status(),'stale');
 reset([ok(payload([A],0))]);await refresh();assert.equal(calls.length,1);assert.equal(await status(),'stale');
 reset([err(503),err(503),err(503)]);await go();assert.equal(calls.length,3);assert.equal(await status(),'error');assert(await p.locator('#export').isDisabled());
 reset([{abort:true},ok(payload([A]))]);await refresh();assert.equal(calls.length,2);assert.equal(await status(),'ready');
 reset([ok(payload([A],null,false)),ok({done:false,busy:false}),ok({done:true}),ok(payload([A,B]))]);await go();
 assert.deepEqual(calls,['?offset=0','?bootstrap=1','?bootstrap=1','?offset=0']);assert.equal(maxActive,1);assert.equal(await p.locator('#history-rows tr').count(),2);
 reset([ok(payload([A],null,false)),err(429)]);await go();assert.equal(await status(),'ready');assert.match(await p.locator('#migration').innerText(),/non vérifiée/);assert(await p.locator('#export').isEnabled());
 // Three pages at three sizes; verify shared theme, correct active nav, no page overflow.
 for(const width of [1366,768,375,320]){
  await p.setViewportSize({width,height:900});
  for(const [path,title] of [['','Salles connectées'],['history.html','Historique'],['incidents.html','Incidents']]){
   reset([ok(payload([A,B]))]);await p.goto(base+'/admin/'+path);
   if(path==='history.html')await p.locator('#dashboard[aria-busy=false]').waitFor();
   else await p.waitForFunction(()=>!document.querySelector('#refresh').disabled);
   assert.equal(await p.locator('nav [aria-current=page]').innerText(),title);
   const style=await p.evaluate(()=>({body:getComputedStyle(document.body).backgroundImage,h1:getComputedStyle(document.querySelector('h1')).fontFamily,w:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,nav:getComputedStyle(document.querySelector('nav [aria-current=page]')).backgroundImage}));
   assert(style.body.includes('rgb(20, 92, 67)'));assert(style.h1.includes('Georgia'));assert(style.nav.includes('rgb(224, 188, 74)'));assert(style.w<=style.client+1,JSON.stringify({width,path,style}));
   if(width===1366&&process.env.PLAY_ADMIN_SCREENSHOT)await p.screenshot({path:process.env.PLAY_ADMIN_SCREENSHOT+'/'+(path||'rooms')+'.png',fullPage:true});
  }
 }
 assert.deepEqual(errors,[]);
 console.log('PASS history retry, pagination, stale display, filter/CSV, quota, migration, sequential requests; 12 responsive layouts.');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
