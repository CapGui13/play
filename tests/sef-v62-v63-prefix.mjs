// Uniform prefix screening by deterministic first positive call. The added
// Drury/pass rules cannot fire before the first non-pass, and after the
// first call both require that very opening. No result-based selection.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {makeFixture} from './sef-transport-onnx-fixture.mjs';import {createSefResearchAdapter} from '../creole/v1/sef-single-call-adapter.mjs';import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
const dir=process.argv[2];const boards=JSON.parse(fs.readFileSync(path.join(dir,'parallel-plan.json'))).boards,out=path.join(dir,'prefixes.json'),checkpoint=out+'.checkpoint';let results=fs.existsSync(checkpoint)?JSON.parse(fs.readFileSync(checkpoint)):[];assert.deepEqual(results.map(x=>x.id),boards.slice(0,results.length).map(x=>x.id));
const f=await makeFixture();
try{
 for(let k=results.length;k<boards.length;k++){
  const b=boards[k],r={id:b.id};
  for(const side of ['ns','ew']){
   const history=[];for(let i=0;i<4;i++){const seat=currentTurnSeat(b.dealer,history);
    const packet=()=>({action:'bid',position:{hand:b.hands[seat],dealer:b.dealer,vul:b.vul,history:history.map(x=>x.call),system:'gib_bbo',theirSystem:'gib_bbo'}});
    let call;
    if(side.toUpperCase().includes(seat)){
     const a=createSefResearchAdapter({profile:'v60',strict:false,supportsMaskedBid:true,askBid:q=>f.transport.bid({action:'bid',...q})});
     call=(await a.decide({dealer:b.dealer,seat,hand:b.hands[seat],vul:b.vul,history})).call;
    }else call=(await f.transport.bid(packet())).call;
    history.push({seat,call});if(call!=='PASS')break;
   }r[side]={history};
  }results.push(r);if(results.length%50===0){fs.writeFileSync(checkpoint,JSON.stringify(results));console.log('prefix',results.length,'/',boards.length);}
 }
 fs.writeFileSync(out,JSON.stringify(results));console.log(JSON.stringify({boards:boards.length,prefixes:2*boards.length,actualInf:f.transport.count()}));
}finally{await f.close();}
