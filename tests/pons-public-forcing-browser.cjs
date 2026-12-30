'use strict';
// Local Chromium against the application's own normal HTML and lazy-loader. All external traffic blocked.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),baseCritic=process.env.PLAY_TEST_BASE_CRITIC;
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.bin':'application/octet-stream','.wasm':'application/wasm'};
const seats='NESW', suits='SHDC';
const rawHands=['Q76.K8.AK754.T75','KT82.T963.QJT.84','A53.A542.6.AKQ62','J94.QJ7.9832.J93'];
function fixture(shift, swapHidden=false) {
 const hands=Object.fromEntries(rawHands.map((h,i)=>[seats[(i+shift)%4],Object.fromEntries(h.split('.').map((v,j)=>[suits[j],v]))]));
 if(swapHidden){const a=seats[(1+shift)%4],b=seats[(2+shift)%4];[hands[a],hands[b]]=[hands[b],hands[a]];}
 const dealer=seats[(3+shift)%4], history='P 1D P 1H P 1NT P 3C P'.split(' ').map((call,i)=>({seat:seats[(seats.indexOf(dealer)+i)%4],call:call==='P'?'PASS':call}));
 return {deal:{id:shift+1,boardNum:shift+1,board:shift+1,dealer,vulnerable:'None',hands,auctionHistory:history},history,opener:seats[shift]};
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.PW_EXECUTABLE,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 const ctx=await browser.newContext({serviceWorkers:'block'});let ext=[],errors=[];
 await ctx.route('**/*',r=>{const url=new URL(r.request().url());if(url.origin!=='https://play.fixture'){ext.push(url.origin);return r.abort();}
 let f=path.join(root,url.pathname.replace(/^\/play\//,'')); if(f===root||f===root+'/')f=path.join(root,'index.html');
 if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});
 const body=baseCritic&&f===path.join(root,'pons/pons-critic.js')?fs.readFileSync(baseCritic):fs.readFileSync(f);
 return r.fulfill({status:200,contentType:mime[path.extname(f)]||'application/octet-stream',body});});
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto('https://play.fixture/play/');
 await p.waitForFunction(()=>typeof uiSetRobotEngine==='function');
 assert.equal(await p.evaluate(()=>robotEngine),'brl-sl');
 const engines=await p.locator('#robotEngineSelect option').evaluateAll(a=>a.filter(o=>!o.disabled&&!o.hidden).map(o=>o.value));assert.deepEqual(engines.sort(),['brl-sl','pons']);
 await p.evaluate(()=>{myRole='host';robotBiddingMode='smart';uiSetRobotEngine('pons')});
 for(let shift=0;shift<4;shift++)for(const swap of [false,true]){
 const data=fixture(shift,swap);
 const outcome=await p.evaluate(async ({deal,history,opener})=>{await ensurePonsClientReady();window.PonsSemanticLedger.clear();return decideConfiguredRobotCall(opener,deal,history,[opener]);},data);
 assert.equal(outcome.call,baseCritic?'PASS':'3NT',JSON.stringify({shift,swap,outcome}));
 if(!baseCritic)assert.match(outcome.explanation,/forcing de manche/);
 console.log('PASS normal browser entry',shift,swap?'other hidden hand':'original',outcome.call);
 }
 assert.deepEqual(errors,[]);console.log('External attempts blocked, no external calls executed:',[...new Set(ext)]);
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
