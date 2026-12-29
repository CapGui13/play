'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8'),start=src.indexOf('function createPlayWakeLockController('),end=src.indexOf('function renderHandDisplayOptionButtons()',start);assert(start>=0&&end>start);
const cases=[
 ['Chrome Windows','Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/158','Win32',0,false],
 ['Windows touch','Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/158','Win32',10,false],
 ['Mac desktop','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari','MacIntel',0,false],
 ['Linux desktop','Mozilla/5.0 (X11; Linux x86_64) Chrome/158','Linux x86_64',0,false],
 ['iPhone','Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Mobile Safari','iPhone',5,true],
 ['iPad desktop mode','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari','MacIntel',5,true],
 ['Android phone','Mozilla/5.0 (Linux; Android 15) Mobile Chrome','Linux armv8',5,true],
 ['Android tablet','Mozilla/5.0 (Linux; Android 15; Tablet) Chrome','Linux armv8',10,true]
];
const flush=()=>new Promise(r=>setImmediate(r));
(async()=>{for(const [name,userAgent,platform,maxTouchPoints,mobile] of cases){
 for(const preference of [undefined,false,true]){
  let locks=0,releases=0,saved=undefined;
  const btn={hidden:true,disabled:false,classList:{toggle(){}},setAttribute(){},dataset:{}},status={textContent:''};
  const document={getElementById:id=>id==='playWakeLockBtn'?btn:status,visibilityState:'visible',body:{classList:{contains:()=>true}},addEventListener(){}};
  const ctx={navigator:{userAgent,platform,maxTouchPoints,wakeLock:{request:()=>{locks++;return Promise.resolve({released:false,addEventListener(){},release(){releases++;this.released=true;return Promise.resolve()}})}}},document,window:{addEventListener(){}},deals:[1],loadBoolPref:(_,d)=>preference===undefined?d:preference,saveBoolPref:(_,v)=>saved=v};
  vm.createContext(ctx);vm.runInContext(src.slice(start,end),ctx);ctx.syncPlayWakeLock();await flush();
  assert.equal(btn.hidden,!mobile,name);assert.equal(locks,mobile&&preference!==false?1:0,name);
  if(!mobile){ctx.uiTogglePlayWakeLock();await flush();assert.equal(locks,0);assert.equal(saved,undefined)}
  else{ctx.uiTogglePlayWakeLock();await flush();assert.equal(saved,preference===false);document.visibilityState='hidden';ctx.syncPlayWakeLock();await flush();assert.equal(btn.dataset.wakeState,preference===false?'paused':'off');}
 }
}console.log('PASS 24 device/preference combinations: desktop hidden, touch laptop hidden, mobile default on, off override, background release');})().catch(e=>{console.error(e);process.exitCode=1});
