import{createPrivateResearchWorker}from './private-worker-client.mjs';
import{currentTurnSeat,isAuctionOver,isCallLegal}from './play-rules.mjs';
export function createCreoleEngine(options={}){
 const worker=createPrivateResearchWorker({...options,enabled:true});
 return{...worker,isReady:()=>!!worker.ready(),async decideRobotCallForApp(seat,deal,history,{system='gib_bbo',theirSystem=system}={}){
  if(currentTurnSeat(deal.dealer,history)!==seat||isAuctionOver(history))throw Error('wrong seat or closed auction');
  const h=deal.hands[seat],hand=['S','H','D','C'].map(s=>Array.isArray(h[s])?h[s].join(''):String(h[s]||'')).join('.');
  const r=await worker.bid({action:'bid',position:{hand,dealer:deal.dealer,vul:deal.vulnerable,history:history.map(x=>x.call),system,theirSystem}});
  if(!isCallLegal(history,r.call,seat))throw Error('illegal Creole call');return{call:r.call,explanation:'Creole · modèle neuronal',engine:'creole'};
 }};
}
