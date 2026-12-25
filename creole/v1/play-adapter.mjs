import {isAuctionOver,isCallLegal,currentTurnSeat} from './play-rules.mjs';
const seats='NESW';
export function createCreoleEngine({workerFactory=()=>new Worker(new URL('./creole-worker.mjs',import.meta.url),{type:'module'}),timeout=20000,initTimeout=120000}={}){
 let worker,sequence=0,waiters=new Map(),initial,ready=false;
 function destroy(reason='worker reset'){if(worker)worker.terminate();worker=undefined;initial=undefined;ready=false;for(const p of waiters.values()){clearTimeout(p.timer);p.reject(Error(reason));}waiters.clear();}
 function start(){if(worker)return;worker=workerFactory();worker.onmessage=({data})=>{const p=waiters.get(data.id);if(!p)return;waiters.delete(data.id);clearTimeout(p.timer);data.ok?p.resolve(data):p.reject(Error(data.error));};worker.onerror=e=>destroy(e.message||'worker error');}
 function ask(kind,position){start();const id=++sequence;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>destroy('Creole timeout'),kind==='init'?initTimeout:timeout);waiters.set(id,{resolve,reject,timer});worker.postMessage({id,kind,position});});}
 return {isReady:()=>ready,preload:()=>initial??=(ask('init').then(r=>{ready=true;return r;}).catch(e=>{initial=undefined;ready=false;throw e;})),async decideRobotCallForApp(seat,deal,history,{system='gib_bbo',theirSystem=system}={}){
  if(!seats.includes(seat)||!seats.includes(deal.dealer)||currentTurnSeat(deal.dealer,history)!==seat||isAuctionOver(history))throw Error('wrong seat or closed auction');
  const h=deal.hands[seat];if(!h)throw Error('missing hand');
  // Deliberately never transfer the full deal to the worker.
  const hand=['S','H','D','C'].map(s=>Array.isArray(h[s])?h[s].join(''):String(h[s]||'')).join('.');
  const r=await ask('bid',{hand,dealer:deal.dealer,vul:deal.vulnerable,history:history.map(x=>x.call),system,theirSystem});
  const call=/^[1-7]N$/.test(r.call)?r.call+'T':r.call;if(!isCallLegal(history,call,seat))throw Error('illegal Creole call');
  return {call,explanation:'Creole · modèle neuronal',engine:'creole',computeMs:r.ms};
 },destroy};
}
