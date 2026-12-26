// Research only: common pure selector for local worker and server.
// A mask restricts the result of a SINGLE native model evaluation, not its inputs.
import {legalCalls} from './feature-encoder.mjs';
const names=Array.from({length:38},(_,i)=>i===35?'PASS':i===36?'X':i===37?'XX':`${1+Math.floor(i/5)}${['C','D','H','S','NT'][i%5]}`);
const fail=code=>Object.assign(Error(code),{code});
export function selectMaskedBid(logits,history,allowedCalls){
 if(!logits||logits.length!==38)throw fail('invalid-logits');if(!Array.isArray(history))throw fail('invalid-history');
 const legal=legalCalls(history);let allowed=null;
 if(allowedCalls!==undefined){if(!Array.isArray(allowedCalls)||!allowedCalls.length||allowedCalls.length>38||new Set(allowedCalls).size!==allowedCalls.length||allowedCalls.some(c=>!names.includes(c)||!legal[names.indexOf(c)]))throw fail('invalid-allowed-calls');allowed=new Set(allowedCalls);}
 let best=-Infinity,index=-1;for(let i=0;i<38;i++)if(legal[i]&&(!allowed||allowed.has(names[i]))&&Number.isFinite(logits[i])&&logits[i]>best){best=logits[i];index=i;}
 if(index<0)throw fail('no-valid-model-decision');return {index,call:names[index]};
}
