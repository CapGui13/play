'use strict';
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=process.env.PLAY_TEST_ROOT;assert(root,'packaged site required');
const hash='96cc4c3c993d168657e216b8b3bf3ebb681493b965dd6c908ecdee14d45b375f',file='sl-'+hash+'.bin',asset=fs.readFileSync(path.join(root,'brl',file));
assert.equal(require('crypto').createHash('sha256').update(asset).digest('hex'),hash);
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.bin':'application/octet-stream','.wasm':'application/wasm'};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.PW_EXECUTABLE||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 let count=0;try{
 async function context({constrained=false,manualIdle=false}={}){
  const c=await b.newContext({serviceWorkers:'block'});const state={fetches:0,external:[],modelFailure:false,errors:[]};
  if(constrained)await c.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{saveData:true},configurable:true}));
  if(manualIdle)await c.addInitScript(()=>{window.requestIdleCallback=fn=>{window.__idle=fn;return 1;}});
  await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!=='https://play.fixture'){state.external.push(u.origin);return r.abort();}
   if(u.pathname.endsWith('/'+file)){state.fetches++;if(state.modelFailure)return r.fulfill({status:200,body:Buffer.alloc(asset.length),contentType:'application/octet-stream'});}
   let f=path.join(root,u.pathname.replace(/^\/play\//,''));if(f===root||f===root+'/')f=path.join(root,'index.html');
   if(!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});
   return r.fulfill({status:200,contentType:MIME[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)});
  });
  const p=await c.newPage();p.on('pageerror',e=>state.errors.push(e.message));return{c,p,state};
 }
 async function start(p){await p.goto('https://play.fixture/play/');await p.waitForFunction(()=>window.BrlEngine);}
 async function ready(p){await p.waitForFunction(()=>window.BrlEngine.isReady('sl'),{},{timeout:20000});}
 const {c,p,state}=await context();await start(p);await ready(p);assert.equal(state.fetches,1);count++;
 assert.equal(await p.evaluate(()=>robotEngine),'brl-sl');assert.equal(await p.evaluate(()=>window.BrlEngine.isReady('rl')),false);count+=2;
 const label=await p.evaluate(()=>playRunningBuildLabel());assert.match(label,/Version PLAY normal : code ([0-9a-f]{8}) · page \1$/);count++;
 assert.match(await p.evaluate(()=>{document.querySelector('meta[name=play-shell-build]').content='old';return playRunningBuildLabel();}),/versions différentes/);count++;
 await p.reload();await ready(p);assert.equal(state.fetches,1,'reload must read verified IDB without network');count++;
 await p.evaluate(async hash=>{const req=indexedDB.open('PLAY-normal:BRL-SL:weights:v1',1);await new Promise((ok,no)=>{req.onsuccess=ok;req.onerror=no;});const db=req.result;const tx=db.transaction('weights','readwrite');tx.objectStore('weights').put(new Uint8Array(14725276).buffer,hash);await new Promise((ok,no)=>{tx.oncomplete=ok;tx.onerror=no;});db.close();},hash);await p.reload();await ready(p);assert.equal(state.fetches,2,'corrupt cached model must be replaced');count++;
 assert.deepEqual(state.errors,[]);assert.deepEqual(state.external,[]);count+=2;await c.close();
 const limited=await context({constrained:true});await start(limited.p);await limited.p.waitForTimeout(3000);assert.equal(limited.state.fetches,0);count++;
 await limited.p.evaluate(()=>BrlEngine.ensureReady('sl'));assert.equal(limited.state.fetches,1,'explicit use allowed on constrained network');count++;await limited.c.close();
 const guest=await context({manualIdle:true});await start(guest.p);await guest.p.evaluate(()=>{myRole='guest';if(window.__idle)window.__idle();prepareBrlAutoPreload();});await guest.p.waitForTimeout(600);assert.equal(guest.state.fetches,0);count++;await guest.c.close();
 const switched=await context({manualIdle:true});await start(switched.p);await switched.p.evaluate(()=>{robotEngine='pons';if(window.__idle)window.__idle();prepareBrlAutoPreload();});await switched.p.waitForTimeout(600);assert.equal(switched.state.fetches,0);count++;await switched.c.close();
 const corrupt=await context({manualIdle:true});corrupt.state.modelFailure=true;await start(corrupt.p);await corrupt.p.evaluate(()=>prepareBrlAutoPreload());assert.equal(corrupt.state.fetches,1);assert.equal(await corrupt.p.evaluate(()=>BrlEngine.isReady('sl')),false);count+=2;
 await corrupt.p.evaluate(()=>prepareBrlAutoPreload());assert.equal(corrupt.state.fetches,1,'automatic retry must be throttled');count++;
 corrupt.state.modelFailure=false;await corrupt.p.evaluate(()=>BrlEngine.ensureReady('sl'));assert.equal(corrupt.state.fetches,2);assert.equal(await corrupt.p.evaluate(()=>BrlEngine.isReady('sl')),true);count+=2;await corrupt.c.close();
 console.log('PASS',count,'real Chromium: default quiet same-origin download; verified IDB reload, corrupt cache/response, no guest/Pons/constrained prefetch, retry, build identity');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
