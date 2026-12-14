'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const start=app.indexOf('function createPlayWakeLockController('),end=app.indexOf("const PLAY_WAKE_LOCK_PREF=",start);
assert(start>=0&&end>start);
const s={Promise};vm.createContext(s);vm.runInContext(app.slice(start,end),s);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function lock(){return {released:false,listener:null,addEventListener(name,fn){assert.equal(name,'release');this.listener=fn;},release(){this.released=true;if(this.listener)this.listener();return Promise.resolve();}};}
(async()=>{
    let requests=[],states=[];
    const c=s.createPlayWakeLockController(()=>new Promise(resolve=>requests.push(resolve)),v=>states.push(v));
    c.sync(true); c.sync(true);assert.equal(requests.length,1);assert.equal(c.getState(),'pending');
    const a=lock();requests[0](a);await flush();assert.equal(c.getState(),'active');
    c.sync(false);assert(a.released);assert.equal(c.getState(),'off');
    c.sync(true);assert.equal(requests.length,2);
    c.sync(false);c.sync(true);assert.equal(requests.length,2);
    const stale=lock();requests[1](stale);await flush();assert(stale.released);assert.equal(requests.length,3);
    const b=lock();requests[2](b);await flush();assert.equal(c.getState(),'active');
    await b.release();assert.equal(c.getState(),'paused');assert.equal(requests.length,3);
    c.sync(true,true);assert.equal(requests.length,4);c.sync(false);
    const late=lock();requests[3](late);await flush();assert(late.released);assert.equal(c.getState(),'off');
    let failures=0;const bad=s.createPlayWakeLockController(()=>{failures++;return Promise.reject(Error('denied'));},()=>{});
    bad.sync(true);await flush();assert.equal(bad.getState(),'paused');bad.sync(true);assert.equal(failures,1);
    const unsupported=s.createPlayWakeLockController(null,()=>{});unsupported.sync(true);assert.equal(unsupported.getState(),'off');
    console.log('Wake Lock: enable, release, stale request, suspension and denial OK');
})().catch(err=>{console.error(err);process.exitCode=1;});
