'use strict';
const assert=require('node:assert/strict');
const {boundedFetch,read,clear}=require('../network-guard.js');
(async()=>{
 clear();
 global.fetch=async()=>new Response('{"ok":true}',{status:200});
 assert.deepEqual(await(await boundedFetch('test.success','/x',{},1000)).json(),{ok:true});
 assert.equal(read().at(-1).phase,'ok');
 global.fetch=(_, {signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(new Error('abort')),{once:true}));
 await assert.rejects(boundedFetch('test.timeout','/x',{},20),{name:'TimeoutError'});
 assert.equal(read().at(-1).phase,'timeout');
 global.fetch=async()=>({ok:true,status:200,clone:()=>({arrayBuffer:()=>new Promise(()=>{})})});
 await assert.rejects(boundedFetch('test.body-timeout','/x',{},20),{name:'TimeoutError'});
 global.fetch=async()=>new Response('error',{status:503});
 assert.equal((await boundedFetch('test.http','/x',{},1000)).status,503);
 assert.equal(read().at(-1).phase,'http-error');
 assert(!JSON.stringify(read()).includes('/x'));
 console.log('Network guard: OK');
})().catch(err=>{console.error(err);process.exitCode=1;});