// Node worker emulating the message transport; uses actual local ONNX, not real browser deployment.
import {parentPort} from 'node:worker_threads';import {makeFixture} from './sef-transport-onnx-fixture.mjs';
const {transport,close}=await makeFixture();
let tail=Promise.resolve();parentPort.on('message',m=>{tail=tail.then(async()=>{try{let result;if(m.action==='ready')result=transport.ready();else if(m.action==='count')result=transport.count();else if(m.action==='close'){await close();result=true;}else result=await transport.bid(m.packet);parentPort.postMessage({id:m.id,result});}catch(e){parentPort.postMessage({id:m.id,error:e.code||String(e)});}});});
