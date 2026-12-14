'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('network-guard.js','utf8');
(async()=>{
const m=new Map(),storage={getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
let seq=0,requests=[],timers=new Map(),fail=true,rand=0;
function tab(){const w={sessionStorage:storage,crypto:{getRandomValues:a=>a.fill(++rand)},navigator:{onLine:true},document:{addEventListener(){}},addEventListener(){},setTimeout:(fn,delay)=>{timers.set(++seq,{fn,delay});return seq},clearTimeout:id=>timers.delete(id),fetch:async(url,opts)=>{requests.push({url,body:opts.body});if(fail)throw Error('lost response');return{ok:true,status:200}}};vm.runInNewContext(source,{window:w,AbortController:class{constructor(){this.signal={}}abort(){}}});w.initPlayIncidents();return w}
async function tick(delay){const [id,t]=[...timers.entries()].find(([,x])=>x.delay===delay)||[];assert(t);timers.delete(id);t.fn();for(let i=0;i<20;i++)await Promise.resolve()}
let w=tab();w.recordPlayNetworkEvent('cloud.put-session','http-error',{status:409});assert.equal(storage.getItem('playIncidentQueueV1'),null);
w.reportPlayIncident('save','error');await tick(30000);assert.equal(requests.length,1);const saved=JSON.parse(m.get('playIncidentQueueV1'));assert(saved.batch.id);assert.equal(saved.batch.events.length,1);timers.clear();fail=false;w=tab();await tick(1000);assert.equal(requests.length,2);assert.equal(requests[0].url,requests[1].url);assert.equal(requests[0].body,requests[1].body);assert.equal(JSON.parse(m.get('playIncidentQueueV1')).batch,null);console.log('Audit lot 4: OK');
})().catch(e=>{console.error(e);process.exitCode=1});
