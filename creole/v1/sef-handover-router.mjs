// Research only. Select exactly one already-ready transport per public robot turn.
// A failed or timed-out decision cannot automatically be sent again elsewhere.
import {validateResearchBid,supportsMaskCapability,CREOLE_MODEL_VERSION} from './sef-transport-prototype.mjs';
import {isCallLegal,currentTurnSeat} from './play-rules.mjs';
const fail=code=>Object.assign(Error(code),{code});
export function createSefHandoverRouter({profile='v45',remote,local}={}){
 if(!['v45','v60','v64','v66','v69','v70','v71','v73','v74','v75','v76','v80','v81','v82','v83'].includes(profile)||typeof remote?.bid!=='function'||typeof local?.bid!=='function')throw fail('invalid-router');
 const ready={remote:false,local:false};let board=null,generation=0,lastTurn=-1,turns=new Map();
 function setReady(kind,capability){if(!Object.hasOwn(ready,kind))throw fail('unknown-transport');ready[kind]=supportsMaskCapability(capability);return ready[kind];}
 function beginBoard(id){if(typeof id!=='string'||!id||id.length>100)throw fail('invalid-board');if(board===id)return;generation++;board=id;lastTurn=-1;turns=new Map();}
 function getDecision({boardId,turnIndex,profile:requestProfile,packet}){
  if(boardId!==board||board===null)throw fail('stale-board');if(requestProfile!==profile||!Number.isInteger(turnIndex)||turnIndex<0||turnIndex>=47)throw fail('invalid-turn');
  const safe=validateResearchBid(packet),q=safe.position;
  const fingerprint=JSON.stringify([q.hand,q.dealer,q.vul,q.history,q.system,q.theirSystem,safe.allowedCalls||null]);
  const old=turns.get(turnIndex);if(old){if(old.fingerprint!==fingerprint)throw fail('turn-packet-conflict');return old.promise;}
  if(turnIndex<=lastTurn)throw fail('stale-turn');
  const source=ready.local?'local':ready.remote?'remote':null;if(!source)throw fail('no-compatible-transport');
  const mine=generation,transport=source==='local'?local:remote;lastTurn=turnIndex;
  // Pin immediately: an on-load callback may change ready.local before the Promise runs.
  const promise=Promise.resolve().then(()=>transport.bid({action:'bid',...safe})).then(r=>{
   if(mine!==generation||boardId!==board)throw fail('stale-board');if(r?.version!==CREOLE_MODEL_VERSION)throw fail('version-mismatch');
   const h=[];for(const c of q.history)h.push({seat:currentTurnSeat(q.dealer,h),call:c});
   if(typeof r.call!=='string'||!isCallLegal(h,r.call,currentTurnSeat(q.dealer,h))||(safe.allowedCalls&&!safe.allowedCalls.includes(r.call)))throw fail('invalid-decision');
   return {call:r.call,version:r.version,source,profile};
  });
  // Keep rejected promises too: the engine may have completed despite a network error.
  turns.set(turnIndex,{fingerprint,promise,source});return promise;
 }
 return {setReady,beginBoard,getDecision,inspect:()=>({board,profile,lastTurn,ready:{...ready},attempts:turns.size})};
}
