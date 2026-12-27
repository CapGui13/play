import{prepareV110WeakJumpBrake,resolveV110WeakJumpBrake}from './v110-weak-jump-brake.mjs';
import{certifyV107}from './v107-drury-game.mjs';
import{certifyV105}from './v105-competitive-followthrough.mjs';
import{certifyV104}from './v104-natural-followthrough.mjs';
import{certifyV103}from './v103-natural-coverage.mjs';
import{resolveV102}from './v102-translated-continuations.mjs';
import{translateV101Reserved}from './v101-reserved-conflicts.mjs';
import{prepareV100Limit,resolveV100Limit,certifyV100Roudi,certifyV100LimitTerminal}from './v100-last-agreements.mjs';
import{certifyV99}from './v99-natural-game.mjs';
import{prepareV98Splinter,resolveV98Splinter}from './v98-low-hl-splinter.mjs';
import{prepareV97Signoff,resolveV97Signoff}from './v97-signoff.mjs';
import{certifyV96HumanFit}from './v96-major-fit-human.mjs';
import{certifyV95MultiLandyCompetition}from './v95-multilandy-competition.mjs';
import{certifyV94}from './v94-natural-completion.mjs';
import{prepareV93SlamMask,resolveV93SlamOutcome,certifyV93QueenAsk}from './v93-slam-mask.mjs';
import{certifyV92}from './v92-natural-coverage.mjs';
import{humanPublicEvidence}from './human-public-evidence.mjs';
import{certifyV90NonseriousControls}from './v90-nonserious-controls.mjs';
import {createSefHandoverRouter} from './sef-handover-router.mjs';
import {prepareSefRequest,resolveSefResponse} from './sef-single-call-adapter.mjs';
import {prepareV88MinimumView,resolveV88MinimumOutcome} from './v88-minimum-mask.mjs';
import {prepareV89NonseriousView,resolveV89NonseriousOutcome} from './v89-nonserious-mask.mjs';
import {certifyV87NonseriousStop} from './v87-nonserious-stop.mjs';
import {certifyV86Continuation} from './v86-semantic-coverage.mjs';
import {certifyNaturalContinuation} from './v84-semantic-coverage.mjs';
const fail=code=>Object.assign(Error(code),{code});
const side=s=>'NS'.includes(s)?'NS':'EW';
export function createV110ResearchSession({remote,local,strict=true,humanSeats=[]}={}) {
 const router=createSefHandoverRouter({profile:'v83',remote,local});
 let boardId=null,epoch=0,turns=new Map(),evidence=new Map(),lastTurn=-1,inFlight=null;
 function reset(id) {if(typeof id!=='string'||!id||id.length>100)throw fail('invalid-board');boardId=id;epoch++;turns=new Map();evidence=new Map();lastTurn=-1;inFlight=null;router.beginBoard('v84-'+epoch);return epoch;}
 function beginBoard(id){if(typeof id!=='string'||!id||id.length>100)throw fail('invalid-board');return boardId===id?epoch:reset(id);}
 function undo({boardId:id,epoch:at}) {if(boardId===null||boardId!==id||epoch!==at)throw fail('stale-board');return reset(id);}
 function decide(input) {
  if(boardId===null||input.boardId!==boardId||input.epoch!==epoch)throw fail('stale-board');
  const publicEvidence=humanPublicEvidence({dealer:input.dealer,seat:input.seat,history:input.history,humanSeats});
  const prepared=prepareSefRequest({...input,pending:!!input.pending||!!publicEvidence?.pending,profile:'v83'}),q=prepared.q,turn=q.history.length,camp=side(q.seat);
  const fingerprint=JSON.stringify([q.seat,q.hand,q.dealer,q.vul,q.history,prepared.pending,prepared.profileBlocked]);
  const duplicate=turns.get(turn);if(duplicate){if(duplicate.fingerprint!==fingerprint)throw fail('turn-packet-conflict');return duplicate.promise;}
  if(turn<=lastTurn)throw fail('stale-turn');if(inFlight)throw fail('concurrent-turn');
  const last=evidence.get(camp);
  const continuous=last&&last.dealer===q.dealer&&last.vul===q.vul&&(turn===last.prefix.length+1||turn===last.prefix.length+3&&q.history.slice(last.prefix.length).filter(x=>side(x.seat)===camp).every(x=>humanSeats.includes(x.seat)))&&last.prefix.every((x,i)=>x.seat===q.history[i]?.seat&&x.call===q.history[i]?.call)&&(last.pending===prepared.pending||publicEvidence?.pending===true)&&last.blocked===prepared.profileBlocked;
  const priorRules=continuous?[...last.rules]:[];for(const rule of publicEvidence?.rules||[])if(!priorRules.some(x=>x.at===rule.at&&x.rule===rule.rule))priorRules.push(rule);
  const myEpoch=epoch; 
  const v88View=prepareV88MinimumView(q,{priorRules,pendingBefore:prepared.pending,profileBlocked:prepared.profileBlocked,requiresMask:prepared.requiresMask});
  const v89View=prepareV89NonseriousView(q,{priorRules,pendingBefore:prepared.pending,profileBlocked:prepared.profileBlocked,requiresMask:prepared.requiresMask||!!v88View});
  const v93View=prepareV93SlamMask(q,{priorRules,pendingBefore:prepared.pending,profileBlocked:prepared.profileBlocked,requiresMask:prepared.requiresMask||!!v88View||!!v89View});
  const v97View=prepareV97Signoff(q,{priorRules,pendingBefore:prepared.pending,profileBlocked:prepared.profileBlocked,requiresMask:prepared.requiresMask||!!v88View||!!v89View||!!v93View});
  const v98View=prepareV98Splinter(q,{profileBlocked:prepared.profileBlocked,requiresMask:prepared.requiresMask||!!v88View||!!v89View||!!v93View||!!v97View});
  const v100View=prepareV100Limit(q,{profileBlocked:prepared.profileBlocked,requiresMask:prepared.requiresMask||!!v98View||!!v97View||!!v93View||!!v89View||!!v88View});
  const v110View=prepareV110WeakJumpBrake(q,{priorRules,pendingBefore:prepared.pending,profileBlocked:prepared.profileBlocked,requiresMask:prepared.requiresMask||!!v100View||!!v98View||!!v97View||!!v93View||!!v89View||!!v88View,humanSeats});
  const activeView=v110View||v100View||v98View||v97View||v93View||v89View||v88View;const request=activeView?{...prepared.request,allowedCalls:[...activeView.allowed]}:prepared.request;
  const transportPromise=router.getDecision({boardId:'v84-'+epoch,turnIndex:turn,profile:'v83',packet:{action:'bid',...request}});
  lastTurn=turn;
  const promise=transportPromise.then(reply=>{
   if(epoch!==myEpoch)throw fail('stale-board');
   const original=resolveSefResponse(prepared,reply.call);let outcome=v110View?resolveV110WeakJumpBrake(q,reply.call,v110View,original):v100View?resolveV100Limit(q,reply.call,v100View,original):v98View?resolveV98Splinter(q,reply.call,v98View,original):v97View?resolveV97Signoff(q,reply.call,v97View,original):v93View?resolveV93SlamOutcome(q,reply.call,v93View,original):v89View?resolveV89NonseriousOutcome(q,reply.call,v89View,original):v88View?resolveV88MinimumOutcome(q,reply.call,v88View,original):original;
   if(!v110View&&!v88View&&original.coverage==='unresolved-continuation'&&!original.conflict&&!original.profileBlocked){
    const semanticRule=certifyNaturalContinuation({...q,base:original.call,priorRules});
    if(semanticRule){outcome={...original,coverage:'explicit',semanticRule};priorRules.push({at:turn,rule:semanticRule});}
   }
   const v86=certifyV86Continuation(q,outcome,{priorRules,requiresMask:prepared.requiresMask,pendingBefore:prepared.pending});
   if(v86){outcome={...outcome,coverage:'explicit',semanticRule:v86};priorRules.push({at:turn,rule:v86});}
   const v87=certifyV87NonseriousStop(q,outcome,{priorRules,requiresMask:prepared.requiresMask,pendingBefore:prepared.pending});
   if(v87){outcome={...outcome,coverage:'explicit',semanticRule:v87};priorRules.push({at:turn,rule:v87});}
   const v90=certifyV90NonseriousControls(q,outcome,{priorRules,requiresMask:prepared.requiresMask,pendingBefore:prepared.pending});
   if(v90){outcome={...outcome,coverage:'explicit',semanticRule:v90};priorRules.push({at:turn,rule:v90});}
   const v92=certifyV92(q,outcome,{priorRules,requiresMask:prepared.requiresMask,pendingBefore:prepared.pending});if(v92){outcome={...outcome,coverage:'explicit',semanticRule:v92};priorRules.push({at:turn,rule:v92});}
   const v93=certifyV93QueenAsk(q,outcome,{priorRules,requiresMask:prepared.requiresMask,pendingBefore:prepared.pending});if(v93){outcome={...outcome,coverage:'explicit',semanticRule:v93};priorRules.push({at:turn,rule:v93});}
   const v94=certifyV94(q,outcome,{priorRules,requiresMask:prepared.requiresMask,pendingBefore:prepared.pending});if(v94){outcome={...outcome,coverage:'explicit',semanticRule:v94};priorRules.push({at:turn,rule:v94});}
   const v95=certifyV95MultiLandyCompetition(q,outcome,{priorRules,requiresMask:prepared.requiresMask,pendingBefore:prepared.pending});if(v95){outcome={...outcome,coverage:'explicit',semanticRule:v95.rule,pending:v95.pending};priorRules.push({at:turn,rule:v95.rule});}
   const v96=certifyV96HumanFit(q,outcome,{priorRules,requiresMask:prepared.requiresMask,pendingBefore:prepared.pending});if(v96){outcome={...outcome,coverage:'explicit',semanticRule:v96,pending:false};priorRules.push({at:turn,rule:v96});}
   const v99=certifyV99(q,outcome,{priorRules,requiresMask:prepared.requiresMask,pendingBefore:prepared.pending});if(v99){outcome={...outcome,coverage:'explicit',semanticRule:v99,pending:false};priorRules.push({at:turn,rule:v99});}
   const v100=certifyV100Roudi(q,outcome,{priorRules,requiresMask:prepared.requiresMask,pendingBefore:prepared.pending})||certifyV100LimitTerminal(q,outcome,{priorRules,requiresMask:prepared.requiresMask,pendingBefore:prepared.pending});if(v100){outcome={...outcome,coverage:'explicit',semanticRule:v100.rule,pending:v100.pending};priorRules.push({at:turn,rule:v100.rule});}
   const v101=translateV101Reserved(q,outcome,{requiresMask:!!activeView||prepared.requiresMask,profileBlockedBefore:prepared.profileBlocked});if(v101)outcome=v101;
   const v102=resolveV102(q,outcome,{priorRules,pendingBefore:prepared.pending,requiresMask:!!activeView||prepared.requiresMask,profileBlockedBefore:prepared.profileBlocked});if(v102)outcome=v102;
   const v103=certifyV103(q,outcome,{priorRules,requiresMask:!!activeView||prepared.requiresMask,pendingBefore:prepared.pending});if(v103){outcome={...outcome,coverage:'explicit',semanticRule:v103};priorRules.push({at:turn,rule:v103});}
   const v104=certifyV104(q,outcome,{priorRules,requiresMask:!!activeView||prepared.requiresMask,pendingBefore:prepared.pending});if(v104){outcome={...outcome,coverage:'explicit',semanticRule:v104};priorRules.push({at:turn,rule:v104});}
   const v105=certifyV105(q,outcome,{priorRules,requiresMask:!!activeView||prepared.requiresMask,pendingBefore:prepared.pending});if(v105){outcome={...outcome,coverage:'explicit',semanticRule:v105};priorRules.push({at:turn,rule:v105});}
   const v107=certifyV107(q,outcome,{priorRules,requiresMask:!!activeView||prepared.requiresMask,pendingBefore:prepared.pending});if(v107){outcome={...outcome,coverage:'explicit',semanticRule:v107};priorRules.push({at:turn,rule:v107});}
   if(outcome.rule)priorRules.push({at:turn,rule:outcome.rule});
   if(strict&&['reserved-conflict','profile-blocked','unresolved-continuation'].includes(outcome.coverage))throw Object.assign(fail('profile-incomplete'),{diagnostic:outcome});
   evidence.set(camp,{dealer:q.dealer,vul:q.vul,prefix:[...q.history,{seat:q.seat,call:outcome.call}],pending:outcome.pending,blocked:outcome.profileBlocked,rules:priorRules});
   return {...outcome,requests:1,source:reply.source,version:reply.version};
  }).finally(()=>{if(epoch===myEpoch&&inFlight===promise)inFlight=null;});
  inFlight=promise;turns.set(turn,{fingerprint,promise});return promise;
 }
 return {beginBoard,undo,decide,setReady:router.setReady,inspect:()=>({boardId,epoch,lastTurn,attempts:turns.size,inFlight:!!inFlight,router:router.inspect()})};
}
