'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=process.argv[2];assert(root,'pass packaged site');
const src=fs.readFileSync(path.join(root,'app.js'),'utf8'),solo=fs.readFileSync(path.join(root,'solo-mode.js'),'utf8');
for(const f of ['index.html','solo.html']){
 const html=fs.readFileSync(path.join(root,f),'utf8'),menu=html.match(/<select id="robotEngineSelect"[\s\S]*?<\/select>/)[0];
 assert.deepEqual([...menu.matchAll(/<option value="([^"]*)"[^>]*>([^<]+)<\/option>/g)].map(m=>[m[1],m[2]]),[['pons','Pons'],['brl-sl','BRL-SL (WBridge5)']]);
 assert.match(menu,/<option value="brl-sl" selected>/);
}
assert.match(src,/const PLAY_BETA_SL_ONLY_MENU = true;/);
assert.match(src,/const BRL_RL_BETA_BUILD = true;/);assert.match(src,/const CREOLE_SEF_BETA_BUILD = true;/);
const slice=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j);};
const pref=slice('function normalizeRobotEngine(value)','function isServerCapableEngine');
for(const saved of [null,'pons','brl-sl','brl-rl','brl-rl-fsp','creole','creole-auto','creole-server','bad']){
 const store=new Map();if(saved)store.set('bridgeBidRobotEngine',saved);
 const ctx={PLAY_BETA_SL_ONLY_MENU:true,BRL_RL_BETA_BUILD:true,loadStringPref:(k,d)=>store.get(k)||d,saveStringPref:(k,v)=>store.set(k,v)};
 vm.runInNewContext(pref+'\n;globalThis.selected=()=>robotEngine;',ctx);
 assert.equal(ctx.selected(),'brl-sl');assert.equal(ctx.preferredRobotEngine(),'brl-sl');
 assert.equal(store.get('bridgeBidRobotEngine')||null,saved);
 for(const e of ['brl-rl','creole-auto','creole','creole-server','brl-rl-fsp'])assert(!ctx.selectableRobotEngine(e));
 for(const e of ['pons','brl-sl'])assert(ctx.selectableRobotEngine(e));
 for(const e of ['pons','brl-sl','brl-rl']){
   ctx.restoreLocalRoomEngine({localRobotEngine:e},null);
   assert.equal(ctx.selected(),e);assert.equal(ctx.localRoomEngineMetadata().localRobotEngine,e);
 }
}
assert.match(src,/if \(myRole !== 'host' \|\| !selectableRobotEngine\(engine\)\) return;/);
assert.match(src,/robotEngine = selectableRobotEngine\(setup.robotEngine\) \? normalizeRobotEngine\(setup.robotEngine\) : DEFAULT_ROBOT_ENGINE;/);
assert.match(solo,/const offeredEngines=stableMenu\?\['pons','brl-sl'\]:enabledEngines;/);
assert.match(solo,/!offeredEngines.includes\(engine\)\)return;selectEngine\(engine\)/);
assert.match(solo,/selectEngine\(x.engine\)/);
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');assert.match(sw,/play-beta-v26-sl-alerts-preload/);
for(const f of ['creole/v1/creole-bids-half-storage.onnx','brl/rl-2c470d9332c0a3949ff3dab5f5c658abc2caf3458e8a25129a124fbabfc55451.bin','brl/brl-engine.js'])assert(fs.statSync(path.join(root,f)).size>0);
console.log('PASS stable beta menu, exact label + BRL-SL startup for 9 previous preferences, no deleted engines, pinned old rooms/solo retained, versioned cache');
