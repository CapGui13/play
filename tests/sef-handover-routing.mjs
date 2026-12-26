import assert from 'node:assert/strict';import fs from 'node:fs';
import {createSefHandoverRouter} from '../creole/v1/sef-handover-router.mjs';
import {CREOLE_MODEL_VERSION,CREOLE_MASK_PROTOCOL} from '../creole/v1/sef-transport-prototype.mjs';
const ready={ready:true,version:CREOLE_MODEL_VERSION,capabilities:{protocol:CREOLE_MASK_PROTOCOL,maskedBid:true}};
const rows=JSON.parse(fs.readFileSync(new URL('./browser-mask-fixture/positions.json',import.meta.url)));
let local=0,remote=0,release,failRemote=false;
const want=new Map(rows.map(x=>[JSON.stringify(x.packet),x.expected]));
function reply(packet){return {call:want.get(JSON.stringify(packet))||'PASS',version:CREOLE_MODEL_VERSION};}
const router=createSefHandoverRouter({local:{bid:async p=>{local++;return reply(p)}},remote:{bid:async p=>{remote++;if(failRemote)throw Error('timeout');await new Promise(r=>release=r);return reply(p)}}});
const ask=(boardId,turnIndex,row)=>router.getDecision({boardId,turnIndex,profile:'v45',packet:row.packet});
router.beginBoard('board-1');assert.throws(()=>ask('board-1',0,rows[0]),{code:'no-compatible-transport'});
assert.equal(router.setReady('remote',ready),true);assert.equal(router.setReady('local',{...ready,version:'other'}),false);
const first=ask('board-1',0,rows[0]);assert.equal(first,ask('board-1',0,rows[0]));router.setReady('local',ready);await Promise.resolve();assert.equal(remote,1);assert.equal(local,0);release();assert.equal((await first).source,'remote');assert.equal((await first).call,rows[0].expected);assert.equal((await ask('board-1',2,rows[1])).source,'local');assert.equal((await ask('board-1',2,rows[1])).call,rows[1].expected);assert.equal(local,1);
assert.throws(()=>ask('board-1',2,rows[2]),{code:'turn-packet-conflict'});assert.throws(()=>ask('board-1',1,rows[0]),{code:'stale-turn'});
router.beginBoard('board-2');router.setReady('local',null);failRemote=true;const bad=ask('board-2',0,rows[0]);await assert.rejects(bad,/timeout/);router.setReady('local',ready);assert.equal(bad,ask('board-2',0,rows[0]));await assert.rejects(ask('board-2',0,rows[0]),/timeout/);assert.equal(local,1);assert.equal(remote,2);
router.beginBoard('board-3');failRemote=false;router.setReady('local',null);const stale=ask('board-3',0,rows[0]);await Promise.resolve();router.beginBoard('board-4');release();await assert.rejects(stale,{code:'stale-board'});assert.throws(()=>ask('board-3',0,rows[0]),{code:'stale-board'});
assert.equal(remote,3);assert.equal(local,1);console.log(JSON.stringify({passed:true,remoteAttempts:remote,localAttempts:local,pinned:true,duplicateTurnDedup:true,oldBoardReject:true,noFallbackOnFailure:true,mismatchRejected:true}));
