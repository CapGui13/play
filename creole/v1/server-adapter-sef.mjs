import {isAuctionOver,isCallLegal,currentTurnSeat} from './play-rules.mjs';
import{validateResearchBid,supportsMaskCapability}from './sef-transport-prototype.mjs';
const VERSION='creole-onnx-1.31.1-e0ce3c26',ENDPOINT='https://play-creole-public-production.up.railway.app/api/ask',seats='NESW';
const error=(code,retryAfter=0)=>Object.assign(Error(code),{code,retryAfter});
const messages={offline:'Connexion indisponible.',network:'Connexion au serveur interrompue.',timeout:'Le serveur n’a pas répondu dans le délai prévu.',busy:'Le serveur est occupé.', 'rate-limited':'Limitation temporaire de fréquence du serveur.', 'login-required':'La session serveur a expiré ou le serveur a redémarré.', 'engine-unavailable':'Le moteur serveur est indisponible.', disabled:'Le moteur serveur n’est pas encore accessible.', origin:'Cette version de PLAY n’est pas encore autorisée par le serveur.', replay:'Cette tentative a déjà été reçue.', 'invalid-position':'Position refusée par le moteur.', 'illegal-call':'Annonce serveur invalide ; aucune annonce jouée.', 'bad-response':'Réponse serveur invalide.', cancelled:'Calcul annulé.', 'wrong-position':'Donne ou tour robot invalide.'};
export const remoteCreoleMessage=e=>messages[e?.code]||'Creole serveur indisponible.';
export function createRemoteCreoleEngine({sefResearch=false,fetchFn=fetch,endpoint=ENDPOINT,now=Date.now,uuid=()=>crypto.randomUUID(),online=()=>navigator.onLine!==false,onState=()=>{},startupTimeout=65000,bidTimeout=20000}={}){
 let token='',expiresAt=0,ready=false,capability=null,boot=null,epoch=0,cooldownUntil=0,tail=Promise.resolve();const controllers=new Set(),pending=new Map();
 const valid=()=>!!token&&now()<expiresAt;
 const waitTime=()=>Math.max(0,Math.ceil((cooldownUntil-now())/1000));
 const guard=mine=>{if(mine!==epoch)throw error('cancelled');if(!online())throw error('offline');if(waitTime())throw error('rate-limited',waitTime());};
 function retryDelay(res,fallback){const raw=res.headers?.get?.('Retry-After');if(raw!=null&&String(raw).trim()!==''){const s=String(raw).trim(),ms=/^\d+$/.test(s)?Number(s)*1000:Date.parse(s)-now();if(Number.isFinite(ms)&&ms>=0)return Math.max(1,Math.ceil(ms/1000));}return fallback;}
 function startStatus(s){try{onState(s);}catch{}}
 async function request(body,authed,mine,timeout){
  guard(mine);if(authed&&!valid())throw error('login-required');const controller=new AbortController();controllers.add(controller);let timedout=false;const timer=setTimeout(()=>{timedout=true;controller.abort();},timeout);
  try{
   const res=await fetchFn(endpoint,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json','X-Creole-Request-Id':uuid(),...(authed?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),signal:controller.signal});
   if(mine!==epoch)throw error('cancelled');let j=null;try{j=await res.json();}catch{}if(mine!==epoch)throw error('cancelled');
   if(!res.ok){
    let code=typeof j?.error==='string'&&Object.hasOwn(messages,j.error)?j.error:res.status===429?'rate-limited':res.status===401?'login-required':res.status===403?'origin':res.status===503?'engine-unavailable':res.status===504?'timeout':'bad-response';
    if(res.status===401&&authed){token='';expiresAt=0;ready=false;capability=null;code='login-required';}
    if(res.status===429){const seconds=retryDelay(res,code==='busy'?5:60);cooldownUntil=Math.max(cooldownUntil,now()+seconds*1000);throw error(code==='busy'?'busy':'rate-limited',seconds);}
    throw error(code);
   }
   if(j?.version!==VERSION)throw error('bad-response');return j;
  }catch(e){if(mine!==epoch)throw error('cancelled');if(timedout)throw error('timeout');if(e?.code)throw e;throw error(online()?'network':'offline');}finally{clearTimeout(timer);controllers.delete(controller);}
 }
 function preload(){
  if(ready&&valid())return Promise.resolve(true);if(boot)return boot;const mine=epoch;
  const p=(async()=>{guard(mine);if(!valid()){startStatus('Connexion au serveur Creole…');const a=await request({action:'auth'},false,mine,startupTimeout);if(typeof a.token!=='string'||!/^[A-Za-z0-9_-]{32}$/.test(a.token)||!Number.isInteger(a.expiresIn)||a.expiresIn<=0||a.expiresIn>3600)throw error('bad-response');token=a.token;expiresAt=now()+a.expiresIn*1000;}
   startStatus('Réveil / préparation du moteur Creole serveur…');const r=await request({action:sefResearch?'sef-ready':'ready'},true,mine,startupTimeout);if(r.ready!==true||(sefResearch&&!supportsMaskCapability(r)))throw error('bad-response');guard(mine);ready=true;capability=sefResearch?{ready:true,version:r.version,capabilities:{...r.capabilities}}:null;startStatus('Creole serveur prêt.');return true;
  })().catch(e=>{if(mine===epoch){ready=false;startStatus(remoteCreoleMessage(e));}throw e;}).finally(()=>{if(boot===p)boot=null;});boot=p;return p;
 }
 function destroy(){epoch++;for(const a of controllers)a.abort();controllers.clear();pending.clear();boot=null;tail=Promise.resolve();token='';expiresAt=0;ready=false;capability=null;}
 async function bid(packet){if(!sefResearch)throw error('disabled');const safe=validateResearchBid(packet),key=JSON.stringify(safe),mine=epoch;if(pending.has(key))return pending.get(key);const run=async()=>{guard(mine);if(!ready||!valid()||!supportsMaskCapability(capability))throw error('login-required');const r=await request({action:'sef-bid',...safe},true,mine,bidTimeout),q=safe.position;const h=[];for(const c of q.history)h.push({seat:currentTurnSeat(q.dealer,h),call:c});if(typeof r.call!=='string'||!isCallLegal(h,r.call,currentTurnSeat(q.dealer,h))||(safe.allowedCalls&&!safe.allowedCalls.includes(r.call)))throw error('illegal-call');return{call:r.call,version:r.version};};const p=tail.then(run);tail=p.catch(()=>{});pending.set(key,p);try{return await p;}finally{if(pending.get(key)===p)pending.delete(key);}}
 async function decideRobotCallForApp(seat,deal,history,{system='gib_bbo',theirSystem=system}={}){
  if(!seats.includes(seat)||!seats.includes(deal?.dealer)||currentTurnSeat(deal.dealer,history)!==seat||isAuctionOver(history))throw error('wrong-position');const h=deal.hands?.[seat];if(!h)throw error('wrong-position');
  // Whitelist only the robot at the current turn. No room ID, human/other robot hand, explanations or save state.
  const position={hand:['S','H','D','C'].map(s=>Array.isArray(h[s])?h[s].join(''):String(h[s]||'')).join('.'),dealer:deal.dealer,vul:deal.vulnerable,history:history.map(x=>x.call),system,theirSystem};
  const key=JSON.stringify(position);if(pending.has(key))return pending.get(key);const mine=epoch;const legalHistory=history.map(x=>({seat:x.seat,call:x.call}));
  const run=async()=>{guard(mine);await preload();guard(mine);const r=await request({action:'bid',position},true,mine,bidTimeout);const call=/^[1-7]N$/.test(r.call)?r.call+'T':r.call;if(typeof call!=='string'||!isCallLegal(legalHistory,call,seat))throw error('illegal-call');return {call,explanation:'Creole · modèle neuronal (serveur)',engine:'creole-server',computeMs:Number.isFinite(r.computeMs)?r.computeMs:undefined};};
  const p=tail.then(run);tail=p.catch(()=>{});pending.set(key,p);try{return await p;}finally{if(pending.get(key)===p)pending.delete(key);}
 }
 return {isReady:()=>ready&&valid(),ready:()=>sefResearch&&ready&&valid()?capability:null,preload,bid,decideRobotCallForApp,destroy,waitTime};
}
