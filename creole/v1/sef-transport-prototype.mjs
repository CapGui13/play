// Isolated local prototype only. No imports into PLAY/worker/Railway.
// Capability negotiation and bid selection for a future shared transport.
// Actual provider auth/quotas/cancellation remain outside this module.
import {isAuctionOver,isCallLegal,currentTurnSeat} from './play-rules.mjs';
import {legalCalls} from './feature-encoder.mjs';
import {selectMaskedBid} from './sef-masked-bid.mjs';
export const CREOLE_MASK_PROTOCOL='creole-sef-mask-v1';
export const CREOLE_MODEL_VERSION='creole-onnx-1.31.1-e0ce3c26';
const CAP=Object.freeze({maskedBid:true,protocol:CREOLE_MASK_PROTOCOL});
const seat=s=>typeof s==='string'&&s.length===1&&'NESW'.includes(s);
const error=code=>Object.assign(Error(code),{code});
const keys=(o,required,optional=[])=>o&&typeof o==='object'&&!Array.isArray(o)&&required.every(k=>Object.hasOwn(o,k))&&Object.keys(o).every(k=>required.includes(k)||optional.includes(k));
const NAMES=Array.from({length:38},(_,i)=>i===35?'PASS':i===36?'X':i===37?'XX':`${1+Math.floor(i/5)}${['C','D','H','S','NT'][i%5]}`);
export function validateResearchBid(envelope){
 if(!keys(envelope,['action','position'],['allowedCalls'])||envelope.action!=='bid')throw error('invalid-envelope');
 const q=envelope.position;
 if(!keys(q,['hand','dealer','vul','history','system','theirSystem'])||!seat(q.dealer)||!['None','NS','EW','All','Both'].includes(q.vul)||q.system!=='gib_bbo'||q.theirSystem!=='gib_bbo'||typeof q.hand!=='string'||!Array.isArray(q.history)||q.history.length>=47)throw error('invalid-position');
 const s=q.hand.split('.');if(s.length!==4||s.join('').length!==13||s.some(v=>!/^[AKQJT98765432]*$/.test(v)||new Set(v).size!==v.length))throw error('invalid-hand');
 const h=[];for(const call of q.history){const player=currentTurnSeat(q.dealer,h);if(!seat(player)||!NAMES.includes(call)||!isCallLegal(h,call,player))throw error('illegal-history');h.push({seat:player,call});}
 if(isAuctionOver(h))throw error('closed-auction');
 if(Object.hasOwn(envelope,'allowedCalls')){
  const a=envelope.allowedCalls,legal=legalCalls(q.history);
  if(!Array.isArray(a)||a.length===0||a.length>38||new Set(a).size!==a.length||a.some(c=>!NAMES.includes(c)||!legal[NAMES.indexOf(c)]))throw error('invalid-mask');
 }
 return {position:{...q,history:[...q.history]},...(Object.hasOwn(envelope,'allowedCalls')?{allowedCalls:[...envelope.allowedCalls]}:{})};
}
export function createResearchTransport({infer,version=CREOLE_MODEL_VERSION}={}){
 if(typeof infer!=='function')throw error('missing-inference');
 let evaluated=0;
 return {
  ready(){return {ready:true,version,capabilities:{...CAP}};},
  async bid(packet){
   const {position,allowedCalls}=validateResearchBid(packet);
   evaluated++;
   const logits=await infer(position);
   return {version,...selectMaskedBid(logits,position.history,allowedCalls)};
  },
  count(){return evaluated;}
 };
}
export function supportsMaskCapability(ready){
 return ready?.version===CREOLE_MODEL_VERSION&&ready?.ready===true&&ready?.capabilities?.protocol===CREOLE_MASK_PROTOCOL&&ready?.capabilities?.maskedBid===true;
}
