// Research only. Not imported by PLAY, workers or the production server.
// Transport contract: a projected position requires a backend that selects the
// maximum finite legal model logit within allowedCalls, in the SAME request.
import {isAuctionOver,isCallLegal,currentTurnSeat} from './play-rules.mjs';
import {projectFrenchToGib,acceptProjectedDecision} from './sef-semantic-projection.mjs';
import {experimentalSefDecision,multiLandyProposal} from './sef-conventions.mjs';
import {gcMinor55Refined,gcMultiLandyDouble,gcMinorOvercallView,gcMinorOvercallDecision,gcPassedDruryDecision,gcRegularDefensePass,gcNaturalNTCompletion,gcNaturalMajorCompletion,gcNaturalResolvedMulti,gcNaturalKeycardStop,gcNaturalDelayedFitCompletion,gcNaturalMajorMinorSupport,gcNaturalForcingRebid,gcNaturalNTJudgment,gcWeakMinorPair,gc4441Stayman,gcNaturalStaymanGame,gcSpecificKeycardContinuation} from './sef-confirmed-v38.mjs';
import {roudiDecision,nativeStrong3NTRouting,gambling3NTDecision} from './sef-opening-conventions.mjs';
const seats='NESW';const suitSide=s=>'NS'.includes(s)?'NS':'EW';
const errors=(code)=>Object.assign(Error(code),{code});const validSeat=s=>typeof s==='string'&&s.length===1&&seats.includes(s);const normalCall=c=>typeof c==='string'&&/^[1-7]N$/.test(c)?c+'T':c;
const flags=Object.freeze({openingJudgment:true,userAgreementV13:true,completionStops:true,limitCalibration:true,limitNaturalChoices:true,limitChoiceRefinement:true,limitSecondFitJudgment:true,limitNTPolicy:'native-only',twoHeartLimit:true,roudiNaturalDiamond:true,minorGameNT:true,minorGameMissingPolicy:'direct',landyNoPreference:true,landyNativeStop:true});
function validate({dealer,seat,hand,history,vul}){
 if(!validSeat(dealer)||!validSeat(seat)||!Array.isArray(history)||typeof hand!=='string'||!['None','NS','EW','All','Both'].includes(vul))throw errors('invalid-position');
 const suits=hand.split('.');if(suits.length!==4||suits.join('').length!==13||suits.some(s=>!/^[AKQJT98765432]*$/.test(s)||new Set(s).size!==s.length))throw errors('invalid-hand');
 const h=[];for(const e of history){if(!e||!validSeat(e.seat)||currentTurnSeat(dealer,h)!==e.seat||!isCallLegal(h,e.call,e.seat))throw errors('illegal-history');h.push({seat:e.seat,call:e.call});}
 if(isAuctionOver(h)||currentTurnSeat(dealer,h)!==seat)throw errors('wrong-position');return h;
}
function reservedConflict(history,seat,base,accurateRoudi=false){
 const bids=history.filter(x=>x.call!=='PASS'),c=bids.map(x=>x.call).join(' '),own=x=>suitSide(x)===suitSide(seat);
 if(!bids.length&&base==='3NT')return 'opening-3NT-reserved';
 if(/^1[CD] 1[HS] 1NT$/.test(c)&&own(bids[0].seat)&&['2C','2D'].includes(base)&&(!accurateRoudi||(bids.every(x=>own(x.seat))&&bids[1].seat===seat)))return 'roudi-ambiguous-native-relay';
 if(c==='1NT'&&own(bids[0].seat)&&['2S','2NT','3C','3D'].includes(base))return 'nt-response-reserved';
 if(c==='1NT'&&!own(bids[0].seat)&&['X','2C','2D','2H','2S'].includes(base))return 'multi-landy-reserved';
 if(/^1[HS]$/.test(c)&&own(bids[0].seat)&&['2NT','3'+c[1]].includes(base))return 'major-support-reserved';
 return null;
}
export function prepareSefRequest({dealer,seat,hand,history,vul,profileBlocked=false,pending=false,profile='v37'}={}){
 if(!['v37','v45','v60','v64','v66','v69','v70','v71','v73','v74','v75','v76','v80','v81','v82','v83'].includes(profile))throw errors('unknown-research-profile');
 const clean=validate({dealer,seat,hand,history,vul});const q={dealer,seat,hand,history:clean,vul,...flags};
 const projection=profileBlocked?null:((['v60','v64','v66','v69','v70','v71','v73','v74','v75','v76','v80','v81','v82','v83'].includes(profile)?gcMinorOvercallView(q):null)||projectFrenchToGib({...q,naturalNTChoice:true}));
 const virtual=projection?.history||clean;
 if(projection&&(!projection.allowed.length||projection.allowed.some(call=>!isCallLegal(virtual,call,seat)||!isCallLegal(clean,call,seat))))throw errors('invalid-projection-mask');
 const position={hand,dealer,vul,history:virtual.map(x=>x.call),system:'gib_bbo',theirSystem:'gib_bbo'};
 // Only these fields go to transport. Internal profile state and actual
 // history remain at the client. Never accept or serialise a whole deal.
 const request={position,...(projection?{allowedCalls:[...projection.allowed]}:{})};
 return {request,requiresMask:!!projection,projection,q,profile,profileBlocked:!!profileBlocked,pending:!!pending};
}
export function resolveSefResponse(prepared,answer){
 const {q,projection,profileBlocked}=prepared,{history,seat}=q;
 let base=normalCall(typeof answer==='string'?answer:answer?.call);
 if(!isCallLegal(projection?.history||history,base,seat)||projection&&!projection.allowed.includes(base))throw errors('illegal-model-response');
 let proposal=null,pending=prepared.pending,conflict=null,blocked=profileBlocked;
 if(!blocked){
  const withBase={...q,nativeCall:base};
  proposal=(prepared.profile==='v83'?gcSpecificKeycardContinuation(withBase):null)||(['v76','v82','v83'].includes(prepared.profile)?gcWeakMinorPair(withBase):null)||(['v80','v81','v82','v83'].includes(prepared.profile)?gc4441Stayman(withBase):null)||(['v64','v66','v69','v70','v71','v73','v74','v75','v76','v80','v81','v82','v83'].includes(prepared.profile)?(gcRegularDefensePass(withBase)||gcPassedDruryDecision(withBase)):null)||(['v60','v64','v66','v69','v70','v71','v73','v74','v75','v76','v80','v81','v82','v83'].includes(prepared.profile)?gcMinorOvercallDecision(withBase):null)||(['v45','v60','v64','v66','v69','v70','v71','v73','v74','v75','v76','v80','v81','v82','v83'].includes(prepared.profile)?(gcMinor55Refined(withBase)||gcMultiLandyDouble(withBase)):null)||gambling3NTDecision(withBase)||nativeStrong3NTRouting(withBase)||roudiDecision(withBase)||experimentalSefDecision(withBase)||(['v66','v69','v70','v71','v73','v74','v75','v76','v80','v81','v82','v83'].includes(prepared.profile)&&pending?gcNaturalNTCompletion(withBase):null)||(['v69','v70','v71','v73','v74','v75','v76','v80','v81','v82','v83'].includes(prepared.profile)&&pending?gcNaturalMajorCompletion(withBase):null)||(['v69','v70','v71','v73','v74','v75','v76','v80','v81','v82','v83'].includes(prepared.profile)&&pending?gcNaturalResolvedMulti(withBase):null)||(['v71','v73','v74','v75','v76','v80','v81','v82','v83'].includes(prepared.profile)&&pending?gcNaturalKeycardStop(withBase):null)||(['v73','v74','v75','v76','v80','v81','v82','v83'].includes(prepared.profile)&&pending?gcNaturalDelayedFitCompletion(withBase):null)||(['v73','v74','v75','v76','v80','v81','v82','v83'].includes(prepared.profile)&&pending?gcNaturalMajorMinorSupport(withBase):null)||(['v74','v75','v76','v80','v81','v82','v83'].includes(prepared.profile)&&pending?gcNaturalForcingRebid(withBase):null)||(['v75','v76','v80','v81','v82','v83'].includes(prepared.profile)&&pending?gcNaturalNTJudgment(withBase):null)||(['v81','v82','v83'].includes(prepared.profile)&&pending?gcNaturalStaymanGame(withBase):null);
  if(!proposal){const landy=multiLandyProposal(withBase);if(landy&&(!landy.judgmentRequired||/^(2[CDHS]|X)$/.test(base)))proposal={call:landy.call,rule:'multi-landy-'+landy.kind,details:{continuation:landy.continuation}};}
  if(!proposal&&projection){proposal=acceptProjectedDecision(projection,base,withBase);if(!proposal)throw errors('invalid-projected-response');}
  if(proposal&&!isCallLegal(history,proposal.call,seat))proposal=null;
  if(!proposal){conflict=reservedConflict(history,seat,base,['v70','v71','v73','v74','v75','v76','v80','v81','v82','v83'].includes(prepared.profile));if(conflict)blocked=true;}
 }
 const call=proposal?.call??base;if(!isCallLegal(history,call,seat))throw errors('illegal-actual-call');
 const unresolved=!proposal&&pending&&!profileBlocked;
 if(proposal){if(proposal.details?.continuation&&call!=='PASS')pending=true;if(/^([34567](H|S|C|D|NT)|PASS)$/.test(call)&&!proposal.details?.continuation)pending=false;}
 return {call,base,rule:proposal?.rule??null,coverage:conflict?'reserved-conflict':blocked?'profile-blocked':unresolved?'unresolved-continuation':proposal?'explicit':'native',conflict,profileBlocked:blocked,pending};
}
export function createSefResearchAdapter({askBid,supportsMaskedBid=false,strict=true,profile='v37'}={}){
 if(typeof askBid!=='function')throw errors('missing-transport');
 return {async decide(input){const p=prepareSefRequest({...input,profile});if(p.requiresMask&&supportsMaskedBid!==true)throw errors('masked-bid-not-supported');const answer=await askBid(p.request);const result=resolveSefResponse(p,answer);if(strict&&['reserved-conflict','profile-blocked','unresolved-continuation'].includes(result.coverage))throw Object.assign(errors('profile-incomplete'),{diagnostic:result});return {...result,requests:1};}};
}
