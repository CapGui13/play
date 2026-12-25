import {isAuctionOver,isCallLegal,currentTurnSeat} from './play-rules.mjs';
import {nativeStrong3NTRouting} from './sef-opening-conventions.mjs';
const seats='NESW';
export function createCreoleEngine({workerFactory=()=>new Worker(new URL('./creole-worker.mjs',import.meta.url),{type:'module'}),timeout=20000,initTimeout=120000,onProgress=()=>{},freshAssets=false,cachedOnly=false}={}){
 let worker,sequence=0,waiters=new Map(),initial,ready=false;
 function destroy(reason='worker reset'){
  const old=worker;worker=undefined;initial=undefined;ready=false;
  if(old){old.onmessage=old.onerror=old.onmessageerror=null;try{old.terminate();}catch(_){}}
  for(const p of waiters.values()){clearTimeout(p.timer);p.reject(Object.assign(Error(reason),{code:reason}));}waiters.clear();
 }
 function start(){
  if(worker)return;
  const instance=workerFactory();worker=instance;
  instance.onmessage=({data})=>{
   if(worker!==instance||!data)return;
   const p=waiters.get(data.id);if(!p)return;
   if(data.kind==='progress'){
    if(p.kind==='init')try{onProgress(data);}catch(_){}
    return;
   }
   waiters.delete(data.id);clearTimeout(p.timer);
   data.ok?p.resolve(data):p.reject(Object.assign(Error(data.error||'Creole error'),{code:data.code||'worker-failed'}));
  };
  instance.onerror=()=>{if(worker===instance)destroy('worker-error');};
  instance.onmessageerror=()=>{if(worker===instance)destroy('worker-message-error');};
 }
 function ask(kind,position){
  return new Promise((resolve,reject)=>{
   try{start();}catch(error){reject(Object.assign(error,{code:'worker-start'}));return;}
   const instance=worker,id=++sequence;
   const timer=setTimeout(()=>{if(worker===instance&&waiters.has(id))destroy(kind==='init'?'worker-init-timeout':'worker-bid-timeout');},kind==='init'?initTimeout:timeout);
   waiters.set(id,{resolve,reject,timer,kind});
   try{instance.postMessage({id,kind,position,freshAssets:kind==='init'&&freshAssets,cachedOnly});}
   catch(error){destroy('worker-message-error');}
  });
 }
 function preload(){
  if(initial)return initial;
  const promise=ask('init').then(r=>{if(initial!==promise)throw Object.assign(Error('worker reset'),{code:'worker-reset'});ready=true;return r;}).catch(e=>{if(initial===promise){initial=undefined;ready=false;}throw e;});
  initial=promise;return promise;
 }
 return {isReady:()=>ready,preload,async decideRobotCallForApp(seat,deal,history,{system='gib_bbo',theirSystem=system,nativeStrongRoute=false}={}){
  if(!seats.includes(seat)||!seats.includes(deal.dealer)||currentTurnSeat(deal.dealer,history)!==seat||isAuctionOver(history))throw Error('wrong seat or closed auction');
  const h=deal.hands[seat];if(!h)throw Error('missing hand');
  // Deliberately never transfer the full deal to the worker.
  const hand=['S','H','D','C'].map(s=>Array.isArray(h[s])?h[s].join(''):String(h[s]||'')).join('.');
  const r=await ask('bid',{hand,dealer:deal.dealer,vul:deal.vulnerable,history:history.map(x=>x.call),system,theirSystem});
  const nativeCall=/^[1-7]N$/.test(r.call)?r.call+'T':r.call;if(!isCallLegal(history,nativeCall,seat))throw Error('illegal Creole call');
  const routed=nativeStrongRoute===true&&system==='gib_bbo'?nativeStrong3NTRouting({dealer:deal.dealer,seat,history,hand,nativeCall}):null;
  const call=routed?.call??nativeCall;if(!isCallLegal(history,call,seat))throw Error('illegal Creole call');
  return {call,explanation:routed?'Creole · 2♣ fort / SA fort':'Creole · modèle neuronal',engine:'creole',computeMs:r.ms};
 },destroy};
}
