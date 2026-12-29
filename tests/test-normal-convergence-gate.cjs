'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'_site'),read=n=>fs.readFileSync(path.join(root,n),'utf8'),app=read('app.js'),index=read('index.html'),solo=read('solo.html'),sw=read('sw.js'),brl=read('brl/brl-engine.js');
function chunk(a,b){const s=app.indexOf(a),e=app.indexOf(b,s);assert(s>=0&&e>s);return app.slice(s,e);}
for(const html of [index,solo]){
 const menu=html.match(/<select id="robotEngineSelect"[\s\S]*?<\/select>/)[0];
 assert.deepEqual([...menu.matchAll(/<option value="([^"]*)"[^>]*>([^<]+)<\/option>/g)].map(m=>[m[1],m[2]]),[['pons','Pons'],['brl-sl','BRL-SL (WBridge5)']]);
 assert.match(menu,/<option value="brl-sl" selected>/);
 assert(!html.includes('src="beta-storage.js"'));
 assert(!html.match(/connect-src [^;]*railway/));
}
assert.match(solo,/data-play-solo-build="normal"/);assert.match(app,/const PLAY_NORMAL_CONVERGED_BUILD = true;/);assert.match(app,/const PLAY_BETA_SL_ONLY_MENU = false;/);assert.match(app,/const CREOLE_SEF_BETA_BUILD = false;/);assert.match(app,/const BRL_RL_BETA_BUILD = false;/);
for(const [prior,legacy] of [[null,'pons'],['pons','pons'],['brl-sl','brl-sl'],['brl-rl-fsp','brl-sl'],['creole-auto','pons']]){
 const s=new Map();if(prior)s.set('bridgeBidRobotEngine',prior);
 const ctx={PLAY_NORMAL_CONVERGED_BUILD:true,PLAY_BETA_SL_ONLY_MENU:false,BRL_RL_BETA_BUILD:false,URLSearchParams,window:{location:{search:'?direct-test=1'}},loadStringPref:(k,d)=>s.get(k)||d,saveStringPref:(k,v)=>s.set(k,v),readResumableHostState:()=>null};
 vm.runInNewContext(chunk('function normalizeRobotEngine(value)','function isServerCapableEngine')+'\n'+chunk('function isDirectPlayTestEntry()','function renderDirectPlayTestEntry()')+'\n;globalThis.selected=()=>robotEngine;',ctx);
 assert.equal(ctx.selected(),'brl-sl');assert.equal(ctx.isDirectPlayTestEntry(),false);assert.equal(s.get('bridgeBidRobotEngine')||null,prior);assert.equal(s.get('bridgeBidRobotEnginePreStableV1'),legacy);
 for(const e of ['creole-auto','brl-rl','brl-rl-fsp'])assert(!ctx.selectableRobotEngine(e));
 assert.equal(ctx.localRoomEngineMetadata().localRobotEngine,undefined);
 ctx.restoreLocalRoomEngine({},'1234');assert.equal(ctx.selected(),legacy);
 s.set('bridgeBidRobotEngine',legacy==='pons'?'brl-sl':'pons');ctx.restoreLocalRoomEngine({},null);assert.equal(ctx.selected(),legacy);
 for(const e of ['pons','brl-sl']){ctx.restoreLocalRoomEngine({localRobotEngine:e},null);assert.equal(ctx.selected(),e);assert.equal(ctx.localRoomEngineMetadata().localRobotEngine,e);}
 ctx.restoreLocalRoomEngine({deferredRoomMode:true},null);assert.equal(ctx.selected(),'pons');
}
const sha='96cc4c3c993d168657e216b8b3bf3ebb681493b965dd6c908ecdee14d45b375f',file='sl-'+sha+'.bin';
assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'brl',file))).digest('hex'),sha);
assert.match(brl,/const SL_LOCAL_ASSET_BUILD = true;/);assert.match(brl,/PLAY-normal:BRL-SL:weights:v1/);
assert.match(sw,/play-normal-shell-[0-9a-f]{8}/);assert(!sw.includes(file));assert(sw.includes("'./brl/brl-public-alerts.js'"));
assert(!fs.existsSync(path.join(root,'brl','brl-keycard-experiment.js')));assert(!fs.readdirSync(path.join(root,'brl')).some(x=>/^rl-.*\.bin$/.test(x)));assert(!fs.existsSync(path.join(root,'creole','v1','creole-bids-half-storage.onnx')));
const tag=s=>s.match(/name="play-shell-build" content="([^"]+)"/)[1],build=app.match(/const PLAY_APP_BUILD = '([0-9a-f]{8})';/)[1];
assert.equal(tag(index),build);assert.equal(tag(solo),build);
console.log('PASS promoted normal menu, legacy engine pin, beta/normal split, direct-test off, same-origin immutable SL, SW and three build labels.');
