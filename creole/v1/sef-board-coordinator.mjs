import {createV110ResearchSession} from './v110-research-session.mjs';
import {currentTurnSeat,isAuctionOver,isCallLegal} from './play-rules.mjs';
import {CREOLE_MASK_PROTOCOL,CREOLE_MODEL_VERSION,supportsMaskCapability} from './sef-transport-prototype.mjs';
const cap={ready:true,version:CREOLE_MODEL_VERSION,capabilities:{protocol:CREOLE_MASK_PROTOCOL,maskedBid:true}};
const side=s=>'NS'.includes(s)?'NS':'EW',same=(a,b)=>a===b,fail=code=>Object.assign(Error(code),{code});
const chain=h=>JSON.stringify(h.map(x=>[x.seat,x.call]));
const hand=(d,s)=>['S','H','D','C'].map(k=>Array.isArray(d.hands?.[s]?.[k])?d.hands[s][k].join(''):String(d.hands?.[s]?.[k]||'')).join('.');
const canon=p=>JSON.stringify([p.action,p.position?.dealer,p.position?.vul,p.position?.hand,p.position?.history,p.position?.system,p.position?.theirSystem,p.allowedCalls||null]);
function seatsOK(seats){return Array.isArray(seats)&&seats.length>=1&&seats.length<=4&&new Set(seats).size===seats.length&&seats.every(s=>typeof s==='string'&&s.length===1&&'NESW'.includes(s));}
function validate(d,h,seat,robots){if(!d||!seatsOK(robots)||!robots.includes(seat)||!Array.isArray(h)||h.length>=47||!['N','E','S','W'].includes(d.dealer))throw fail('invalid-board-context');const a=[];for(const x of h){if(!x||currentTurnSeat(d.dealer,a)!==x.seat||!isCallLegal(a,x.call,x.seat))throw fail('invalid-history');a.push(x);}if(isAuctionOver(a)||currentTurnSeat(d.dealer,a)!==seat||hand(d,seat).replaceAll('.','').length!==13)throw fail('invalid-turn');}
export function createSefBoardCoordinator({enabled=false,remote,local,strict=true,sessionFactory=createV110ResearchSession,maxBoards=120,loadJournal=()=>null,saveJournal=()=>{}}={}){
 const boards=new Map();let generation=0,liveCalls=0,replayCalls=0;
 function reset(){generation++;boards.clear();}
 function state(key){if(typeof key!=='string'||!key||key.length>160)throw fail('invalid-board-key');let b=boards.get(key);if(!b){if(boards.size>=maxBoards){const idle=[...boards].find(([,v])=>!v.active);if(!idle)throw fail('board-journal-busy');boards.delete(idle[0]);}let stored;try{stored=loadJournal(key);}catch{}const journal=Array.isArray(stored)&&stored.length<=47&&stored.every(r=>r&&Number.isInteger(r.at)&&r.at>=0&&r.at<47&&'NESW'.includes(r.seat)&&r.seat.length===1&&typeof r.hand==='string'&&typeof r.prefix==='string'&&typeof r.packet==='string'&&r.packet.length<2048&&typeof r.call==='string'&&r.raw?.version===CREOLE_MODEL_VERSION&&typeof r.raw.call==='string')?stored:[];b={journal,active:null,failure:null};boards.set(key,b);}else{boards.delete(key);boards.set(key,b);}return b;}
 function retry(key){const b=boards.get(key);if(b&&!b.active)b.failure=null;}
 function decide({host,boardKey,deal,history,seat,robotSeats,isCurrent=()=>true,localOnly=false}={}){
  if(!enabled)throw fail('sef-disabled');if(host!==true)throw fail('host-required');validate(deal,history,seat,robotSeats);if(!isCurrent())throw fail('stale-board');
  const h=history.map(x=>({seat:x.seat,call:x.call})),snapshot=chain(h),fingerprint=JSON.stringify([deal.dealer,deal.vulnerable,seat,hand(deal,seat),snapshot,[...robotSeats].sort()]),b=state(boardKey),mine=generation;
  if(b.active){if(b.active.fingerprint===fingerprint)return b.active.promise;throw fail('turn-in-progress');}
  if(b.failure?.fingerprint===fingerprint)throw b.failure.error;
  const guard=()=>{if(generation!==mine||!isCurrent()||chain(history)!==snapshot||hand(deal,seat)!==JSON.parse(fingerprint)[3])throw fail('stale-board');};
  // Keep only records that are provably present in the authoritative history.
  const committed=[];for(let i=0;i<h.length;i++){if(!robotSeats.includes(h[i].seat))continue;const r=b.journal.find(r=>r.at===i&&r.seat===h[i].seat&&r.prefix===chain(h.slice(0,i))&&r.call===h[i].call&&r.hand===hand(deal,r.seat));if(!r)throw fail('resume-sef-history-unverified');committed.push(r);}
  // Undo / divergent history discards abandoned evidence, never replays wrong history.
  const previous=b.journal.find(r=>r.at===h.length&&r.prefix===snapshot&&r.seat===seat&&r.hand===hand(deal,seat));
  const pendingByCamp={NS:{pending:false,profileBlocked:false},EW:{pending:false,profileBlocked:false}};let replay=null,capture=null,replaying=false;
  async function bid(kind,packet){guard();if(replaying){if(!replay||canon(packet)!==replay.packet)throw fail('journal-packet-mismatch');replayCalls++;return{...replay.raw};}
   if(localOnly&&kind!=='local')throw fail('local-precalc-unavailable');if(capture)throw fail('multiple-transport-requests');liveCalls++;const chosen=kind==='local'?local:remote;const raw=await chosen.bid(packet);guard();capture={packet:canon(packet),raw:{call:raw.call,version:raw.version}};return raw;}
  const session=sessionFactory({remote:{bid:p=>bid('remote',p)},local:{bid:p=>bid('local',p)},strict,humanSeats:[...'NESW'].filter(s=>!robotSeats.includes(s))});session.beginBoard('board');const ep=session.inspect().epoch;
  const callSession=(r,history)=>session.decide({boardId:'board',epoch:ep,seat:r.seat,hand:r.hand,dealer:deal.dealer,vul:deal.vulnerable,history,...pendingByCamp[side(r.seat)]});
  const apply=(s,o)=>{pendingByCamp[side(s)]={pending:o.pending,profileBlocked:o.profileBlocked};};
  const p=(async()=>{guard();session.setReady('remote',cap);session.setReady('local',null);replaying=true;
   for(const r of committed){replay=r;const o=await callSession(r,h.slice(0,r.at));if(o.call!==r.call)throw fail('journal-call-mismatch');apply(r.seat,o);}
   if(previous){replay=previous;const o=await callSession(previous,h);if(o.call!==previous.call)throw fail('journal-call-mismatch');guard();b.journal=[...committed,previous];try{saveJournal(boardKey,b.journal);}catch{}return {...o,source:'journal',requests:0};}
   replaying=false;replay=null;guard();
   // Local gets priority only after its verified cache is ready. Select once.
   let l=local.ready(),r=localOnly?null:remote.ready();if(localOnly&&!supportsMaskCapability(l))throw fail('local-precalc-unavailable');if(!supportsMaskCapability(l)&&!supportsMaskCapability(r)){await remote.preload();guard();r=remote.ready();l=local.ready();}
   if(!supportsMaskCapability(l)&&!supportsMaskCapability(r))throw fail('sef-transport-unavailable');
   session.setReady('remote',r);session.setReady('local',l);
   const o=await callSession({seat,hand:hand(deal,seat)},h);guard();if(!capture||o.requests!==1||!isCallLegal(h,o.call,seat)||o.profileBlocked||o.conflict||['reserved-conflict','profile-blocked'].includes(o.coverage))throw fail('invalid-sef-output');
   b.journal=[...committed,{at:h.length,seat,hand:hand(deal,seat),prefix:snapshot,call:o.call,...capture}];try{saveJournal(boardKey,b.journal);}catch{}b.failure=null;return o;
  })().catch(error=>{if(!localOnly&&generation===mine&&isCurrent())b.failure={fingerprint,error};throw error;}).finally(()=>{if(b.active?.promise===p)b.active=null;});
  b.active={fingerprint,promise:p};return p;
 }
 return {decide,retry,reset,inspect:()=>({generation,boards:boards.size,liveCalls,replayCalls})};
}
