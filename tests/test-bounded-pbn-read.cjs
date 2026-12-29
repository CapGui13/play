'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8');
const a=src.indexOf('function readAndValidateDealFile(file, onDone)'),b=src.indexOf('\n}',a)+2;assert(a>=0&&b>a);
let reader,callbacks=[],errors=[],timers=new Map(),id=0;
class MockFileReader{constructor(){reader=this;}readAsText(){}abort(){this.onabort?.();this.onloadend?.();}}
const fc={FileReader:MockFileReader,randomDealPoolRequestGeneration:1,validateAndUseDealText:(text,name,done)=>done(text),clearHostSetupMessage(){},setDealStatusEmpty(){},setHostSetupMessage:t=>errors.push(t),setTimeout:fn=>{timers.set(++id,fn);return id},clearTimeout:i=>timers.delete(i)};
vm.createContext(fc);vm.runInContext(src.slice(a,b),fc);
fc.readAndValidateDealFile({name:'fixture.pbn'},x=>callbacks.push(x));reader.abort();reader.onload();assert.deepEqual(callbacks,[null]);assert.equal(errors.length,1);assert.equal(timers.size,0);
fc.readAndValidateDealFile({name:'fixture.pbn'},x=>callbacks.push(x));[...timers.values()][0]();assert.deepEqual(callbacks,[null,null]);assert.equal(errors.length,2);assert.equal(timers.size,0);
fc.readAndValidateDealFile({name:'fixture.pbn'},x=>callbacks.push(x));let obsolete=reader;fc.randomDealPoolRequestGeneration++;obsolete.abort();assert.equal(callbacks.length,2);assert.equal(timers.size,0);
fc.readAndValidateDealFile({name:'fixture.pbn'},x=>callbacks.push(x));reader.result='fixture';reader.onload();assert.equal(callbacks[2],'fixture');assert.equal(timers.size,0);
console.log('PASS PBN: abort, deadline, stale read, success, no duplicate callback.');
