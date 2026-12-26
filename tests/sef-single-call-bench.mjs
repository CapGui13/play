// Exploratory comparison only: partial French rules + raw native fallback vs native GIB.
// Deliberately reports uncovered continuation use; such results cannot certify a deployable profile.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {encode,legalCalls} from '../creole/v1/feature-encoder.mjs';
import {experimentalSefDecision,multiLandyProposal,delayedFitKeycardView} from '../creole/v1/sef-conventions.mjs';
import {roudiDecision,strongOpeningDecision,strongNTDecision,strongGameForceNaturalDecision,strongSelectiveDecision,nativeStrong3NTRouting,gambling3NTDecision} from '../creole/v1/sef-opening-conventions.mjs';
import {multiLandyDoubleDecision} from '../creole/v1/sef-multilandy-double.mjs';
import {gcMinor54,gcMinor55,gcDelayedHeartFit,gcMultiLandyDouble,gcMinor54Refined,gcMinor55Refined,gcDirectHeartBlackwood,gcHeartForcingContinuation,gcMinor54View,gcMinor54Projected,gcMinor54ViewRefined,gcMinor54ProjectedRefined,gcMinor54SlamView,gcMinor54SlamProjected,gcMinor54NaturalTry,gcMinor54QuantitativeView,gcMinor54QuantitativeDecision,gcDirectHeartBlackwoodSelective,gcHeartForcingMaskedView,gcHeartForcingMaskedDecision,gcMinorOvercallView,gcMinorOvercallDecision,gcPassedDruryDecision,gcRegularDefensePass,gcNaturalNTCompletion,gcNaturalMajorCompletion,gcNaturalResolvedMulti,gcNaturalKeycardStop,gcNaturalDelayedFitCompletion,gcNaturalMajorMinorSupport,gcNaturalForcingRebid,gcNaturalNTJudgment,gcWeakMinorPair,gcStrongMinorTexasView,gcStrongMinorTexasDecision,gcStrongMinorTexasV83,gcSpecificKeycardContinuation,gcQuantitativeMinorJudgment,gcMinor54NativeJudgment,gc4441Stayman,gcNaturalStaymanGame} from '../creole/v1/sef-confirmed-v38.mjs';
import {strongModelView} from '../creole/v1/sef-strong-model-view.mjs';
import {projectFrenchToGib,acceptProjectedDecision} from '../creole/v1/sef-semantic-projection.mjs';
import {isCallLegal,isAuctionOver,currentTurnSeat,determineContract} from '../creole/v1/play-rules.mjs';
const root=fileURLToPath(new URL('../creole/v1/',import.meta.url));
const ortDir=process.env.CREOLE_ORT_DIR||path.join(root,'node_modules/onnxruntime-web/dist');
const modelPath=process.env.CREOLE_MODEL||path.join(root,'creole-bids-half-storage.onnx');
const input=process.argv[2]||'top16',outfile=process.argv[3]||'full-auction-bench.json';
const minorGameNT=process.env.SEF_MINOR_GAME_NT==='1',minorGameMissingPolicy=process.env.SEF_MINOR_GAME_MISSING||'',landyNativeStop=process.env.SEF_LANDY_NATIVE_STOP==='1';
const landyNoPreference=process.env.SEF_LANDY_NO_PREFERENCE==='1';
const naturalNTChoice=process.env.SEF_STAYMAN_NATURAL_NT==='1';
const gc54=process.env.SEF_GC54==='1',gc55=process.env.SEF_GC55==='1',gc54refined=process.env.SEF_GC54_REFINED==='1',gc55refined=process.env.SEF_GC55_REFINED==='1',gcFit=process.env.SEF_GC_FIT==='1',gcX=process.env.SEF_GC_X==='1',gcBW=process.env.SEF_GC_BW==='1',gcForce=process.env.SEF_GC_FORCE==='1',gc54project=process.env.SEF_GC54_PROJECT==='1',gc54projectRefined=process.env.SEF_GC54_PROJECT_REFINED==='1',gc54slam=process.env.SEF_GC54_SLAM==='1',gc54prior=process.env.SEF_GC54_PRIOR==='1';
const gc54naturalTry=process.env.SEF_GC54_NATURAL_TRY==='1',naturalTrySelective=process.env.SEF_GC54_NATURAL_SELECTIVE==='1';
const gc54quantitative=process.env.SEF_GC54_QUANTITATIVE==='1';
const gcMinorOvercall=process.env.SEF_GC_MINOR_OVERCALL==='1',gcDrury=process.env.SEF_GC_DRURY==='1',gcRegularPass=process.env.SEF_GC_REGULAR_PASS==='1',gcNaturalNT=process.env.SEF_GC_NATURAL_NT_COMPLETION==='1',gcNaturalMajor=process.env.SEF_GC_NATURAL_MAJOR_COMPLETION==='1',gcNaturalMulti=process.env.SEF_GC_NATURAL_MULTI_COMPLETION==='1',gcAccurateRoudi=process.env.SEF_GC_ACCURATE_ROUDI==='1',gcNaturalRKCB=process.env.SEF_GC_NATURAL_RKCB==='1',gcNaturalDelayed=process.env.SEF_GC_NATURAL_DELAYED_COMPLETION==='1',gcNaturalMajorMinor=process.env.SEF_GC_NATURAL_MAJOR_MINOR_SUPPORT==='1',gcNaturalForcingRebidFlag=process.env.SEF_GC_NATURAL_FORCING_REBID==='1',gcNaturalNTJudgmentFlag=process.env.SEF_GC_NATURAL_NT_JUDGMENT==='1';
const gcStrongMinorTexasFlag=process.env.SEF_GC_STRONG_MINOR_TEXAS==='1',gcQuantitativeMinorFlag=process.env.SEF_GC_QUANTITATIVE_MINOR==='1';
const gcTexasV83=process.env.SEF_GC_TEXAS_V83==='1',gcSpecificKeycards=process.env.SEF_GC_SPECIFIC_KEYCARDS==='1';
const gcNaturalStaymanGameFlag=process.env.SEF_GC_NATURAL_STAYMAN_GAME==='1';
const gc4441StaymanFlag=process.env.SEF_GC_4441_STAYMAN==='1';
const gcWeakMinorPairFlag=process.env.SEF_GC_WEAK_MINOR_PAIR==='1',weakMinorNativeGame=process.env.SEF_GC_WEAK_MINOR_NATIVE_GAME==='1';
const gcBWselective=process.env.SEF_GC_BW_SELECTIVE==='1',gcForceMasked=process.env.SEF_GC_FORCE_MASKED==='1';
const gcPrior=gc54prior?await import('../creole/v1/sef-54-prior-policy.mjs'):null;
const oneRequestProjection=process.env.SEF_ONE_REQUEST_PROJECTION==='1';
const roudiNaturalDiamond=process.env.SEF_ROUDI_NATURAL_DIAMOND==='1';
const guardReserved=process.env.SEF_RAW_FALLBACK!=='1',extendedOpenings=process.env.SEF_EXTENDED==='1',extendedStrongNT=process.env.SEF_STRONG_NT==='1',extendedStrongGF=process.env.SEF_STRONG_GF==='1',openingJudgment=process.env.SEF_OPENING_JUDGMENT==='1',extendedStrongModel=process.env.SEF_STRONG_MODEL==='1',weakPreemptJudgment=process.env.SEF_WEAK_PREEMPT==='1',extendedStrongSelective=process.env.SEF_STRONG_SELECTIVE==='1',nativeStrong=process.env.SEF_NATIVE_STRONG==='1',userAgreementV13=process.env.SEF_USER_AGREEMENTS==='1',nativeStrong3NTRoute=process.env.SEF_NATIVE_3NT_ROUTE==='1',completionStops=process.env.SEF_COMPLETION_STOPS==='1',limitCalibration=process.env.SEF_LIMIT_CALIBRATION==='1',gambling=process.env.SEF_GAMBLING==='1',limitNaturalChoices=process.env.SEF_LIMIT_NATURAL_CHOICES==='1',limitChoiceRefinement=process.env.SEF_LIMIT_CHOICE_REFINEMENT==='1',landyDouble=process.env.SEF_LANDY_DOUBLE==='1',limitSecondFitJudgment=process.env.SEF_LIMIT_SECOND_FIT_JUDGMENT==='1',limitNTPolicy=process.env.SEF_LIMIT_NT_POLICY||'',roudiRefinement=process.env.SEF_ROUDI_REFINEMENT==='1',landyCompetition=process.env.SEF_LANDY_COMPETITION==='1',delayedSlamControls=process.env.SEF_DELAYED_SLAM_CONTROLS==='1',roudiPolicy=process.env.SEF_ROUDI_POLICY||'',twoHeartLimit=process.env.SEF_TWO_HEART_LIMIT==='1',delayedSlamInference=process.env.SEF_DELAYED_SLAM_INFERENCE==='1',delayedSlamProjection=process.env.SEF_DELAYED_SLAM_PROJECTION==='1';
const ort=await import(pathToFileURL(path.join(ortDir,'ort.wasm.min.mjs')).href);
const hash=b=>createHash('sha256').update(b).digest('hex');
const model=fs.readFileSync(modelPath),wasm=fs.readFileSync(path.join(ortDir,'ort-wasm-simd-threaded.wasm'));
assert.equal(hash(model),'e0ce3c26176e4002ecca261c8ea6747a6be81dcc0dc87c8a4a745218624b1b94');assert.equal(hash(wasm),'4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d');
ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=wasm;
const session=await ort.InferenceSession.create(model,{executionProviders:['wasm']});
const boards=JSON.parse(fs.readFileSync(path.join(input,'tables-top16.json'))).boards;
const dds=JSON.parse(fs.readFileSync(path.join(input,'dds-top16.json')));
assert.equal(boards.length,dds.length);
for(const b of boards){const deck=new Set();for(const seat of 'NESW'){const h=b.hands[seat].split('.');assert.equal(h.join('').length,13);for(let n=0;n<4;n++)for(const r of h[n]){const k='SHDC'[n]+r;assert(!deck.has(k));deck.add(k);}}assert.equal(deck.size,52);}
function score({level,strain,doubled,declarer},tricks,vul){
 const needed=level+6,side='NS'.includes(declarer)?'NS':'EW',v=vul==='All'||vul==='Both'||vul===side,m=doubled==='XX'?4:doubled==='X'?2:1;
 if(tricks<needed){const d=needed-tricks;if(m===1)return -(v?100:50)*d;const p=v?200+(d-1)*300:100+Math.min(2,d-1)*200+Math.max(0,d-3)*300;return -p*(m===4?2:1);}
 const base=(strain==='NT'?40+(level-1)*30:'HS'.includes(strain)?30*level:20*level)*m;
 const over=tricks-needed;
 return base+(base>=100?(v?500:300):50)+(level===6?(v?750:500):level===7?(v?1500:1000):0)+(m===2?50:m===4?100:0)+over*(m===1?('CD'.includes(strain)?20:30):(v?200:100)*(m/2));
}
assert.equal(score({level:4,strain:'H',doubled:'',declarer:'N'},10,'None'),420);
assert.equal(score({level:3,strain:'NT',doubled:'',declarer:'N'},9,'NS'),600);
assert.equal(score({level:6,strain:'NT',doubled:'',declarer:'E'},12,'None'),990);
assert.equal(score({level:2,strain:'H',doubled:'X',declarer:'N'},5,'None'),-500);
assert.equal(score({level:2,strain:'H',doubled:'X',declarer:'N'},5,'NS'),-800);
assert.equal(score({level:4,strain:'S',doubled:'X',declarer:'S'},11,'None'),690);
const thresholds=[20,50,90,130,170,220,270,320,370,430,500,600,750,900,1100,1300,1500,1750,2000,2250,2500,3000,3500,4000];
function imp(x){return Math.sign(x)*thresholds.filter(t=>Math.abs(x)>=t).length;}
assert.equal(imp(10),0);assert.equal(imp(620),12);assert.equal(imp(-420),-9);
const callName=i=>i===35?'PASS':i===36?'X':i===37?'XX':`${1+Math.floor(i/5)}${['C','D','H','S','NT'][i%5]}`;
let inference=0,requests=0,multiRequestTurns=0,maxTurnRequests=0,projectedTurns=0;const nativeCache=new Map();
async function native(b,history,seat,allowed=null){
 requests++;
 const q={hand:b.hands[seat],dealer:b.dealer,vul:b.vul,history:history.map(x=>x.call),system:'gib_bbo',theirSystem:'gib_bbo'};
 // Same position can be used by several variants. Cache exactly own hand, public history and conditions.
 const k=JSON.stringify(q);
 if(q.history.length>=47)return !allowed||allowed.includes('PASS')?'PASS':null;
 const mask=legalCalls(q.history);let logits=nativeCache.get(k);
 if(!logits){
  const f=encode(q);
  const v=await session.run({x:new ort.Tensor('float32',f.x,[f.T,1272]),events:new ort.Tensor('int64',f.events,[f.T]),rel:new ort.Tensor('int64',f.rel,[f.T]),systems:new ort.Tensor('int64',f.systems,[2])});inference++;
  logits=Array.from(v.logits.data);nativeCache.set(k,logits);
 }
 let best=-Infinity,idx=-1;for(let i=0;i<38;i++)if(mask[i]&&(!allowed||allowed.includes(callName(i)))&&Number.isFinite(logits[i])&&logits[i]>best){best=logits[i];idx=i;}
 if(allowed&&idx<0)return null;
 assert(idx>=0);return callName(idx);
}
// Diagnostic only: a native fallback can actively invoke an announcement with a
// different meaning in the target profile. Count it rather than claim conformance.
function reservedCallConflict(history,seat,base,hand){
 const bids=history.filter(x=>x.call!=='PASS');
 const c=bids.map(x=>x.call).join(' '),own=x=>'NS'.includes(x)=== 'NS'.includes(seat);
 if(gambling&&!bids.length&&base==='3NT')return 'opening-3NT-reserved';
 if(!nativeStrong&&!bids.length&&base==='2D')return 'opening-2D';
 if(extendedOpenings&&!nativeStrong&&!bids.length&&base==='2C')return 'opening-2C-uncertain';
 if(extendedOpenings&&/^1[CD] 1[HS] 1NT$/.test(c)&&own(bids[0].seat)&&['2C','2D'].includes(base)&&(!gcAccurateRoudi||(bids.every(x=>own(x.seat))&&bids[1].seat===seat)))return 'roudi-ambiguous-native-relay';
 if(c==='1NT'&&own(bids[0].seat)&&['2S','2NT','3C','3D',...((gcQuantitativeMinorFlag||gc54||gc54refined||gc54project||gc54projectRefined||gc54slam||gc54prior)?['3H','3S']:[])].includes(base))return 'nt-response-reserved';
 if(c==='1NT'&&!own(bids[0].seat)&&['X','2C','2D','2H','2S'].includes(base))return 'multi-landy-reserved';
 if(/^1[HS]$/.test(c)&&own(bids[0].seat)&&['2NT','3'+c[1]].includes(base))return 'major-support-reserved';
 return null;
}
async function auction(b,table,candidateSide){
 const history=[],overrides=[],uncovered=[],activations=[],reservedConflicts=[],ruleKinds=new Set();let pending=false,profileBlocked=false;
 while(!isAuctionOver(history)&&history.length<55){
  const seat=currentTurnSeat(b.dealer,history),side='NS'.includes(seat)?'NS':'EW';
  const view=delayedSlamProjection&&side===candidateSide&&!profileBlocked?delayedFitKeycardView({dealer:b.dealer,seat,history}):null;
  const before=requests,singleView=oneRequestProjection&&side===candidateSide&&!profileBlocked&&!view?((gcStrongMinorTexasFlag?gcStrongMinorTexasView({dealer:b.dealer,seat,history,hand:b.hands[seat]}):null)||(gcMinorOvercall?gcMinorOvercallView({dealer:b.dealer,seat,history,hand:b.hands[seat]}):null)||(gcForceMasked?gcHeartForcingMaskedView({dealer:b.dealer,seat,history,hand:b.hands[seat]}):null)||(gc54quantitative?gcMinor54QuantitativeView({dealer:b.dealer,seat,history,hand:b.hands[seat]}):null)||(gc54prior?gcPrior.gcMinor54PriorView({dealer:b.dealer,seat,history,hand:b.hands[seat]}):null)||(gc54slam?gcMinor54SlamView({dealer:b.dealer,seat,history,hand:b.hands[seat]}):null)||(gc54projectRefined?gcMinor54ViewRefined({dealer:b.dealer,seat,history,hand:b.hands[seat]}):null)||(gc54project?gcMinor54View({dealer:b.dealer,seat,history,hand:b.hands[seat]}):null)||projectFrenchToGib({dealer:b.dealer,seat,history,naturalNTChoice})):null;
  if(singleView)projectedTurns++;
  const base=await native(b,view?.history||singleView?.history||history,seat,singleView?.allowed||null);
  assert(base,'no legal constrained projection');
  let call=base,rule=null;
  if(side===candidateSide&&!profileBlocked){
   const q={dealer:b.dealer,seat,history,hand:b.hands[seat],nativeCall:base,vul:b.vul,weakMinorNativeGame,naturalTrySelective,openingJudgment,weakPreemptJudgment,userAgreementV13,completionStops,limitCalibration,limitNaturalChoices,limitChoiceRefinement,limitSecondFitJudgment,limitNTPolicy,roudiNaturalDiamond,roudiRefinement,landyNoPreference,landyNativeStop,minorGameNT,minorGameMissingPolicy,landyCompetition,delayedSlamControls,roudiPolicy,twoHeartLimit,delayedSlamInference,delayedSlamProjection};
   const direct=(gc4441StaymanFlag?gc4441Stayman(q):null)||(gcSpecificKeycards?gcSpecificKeycardContinuation({...q,strongMinorTexasKeycards:gcStrongMinorTexasFlag}):null)||(gcStrongMinorTexasFlag?(gcTexasV83?gcStrongMinorTexasV83(q):gcStrongMinorTexasDecision(q)):null)||(gcQuantitativeMinorFlag?gcMinor54NativeJudgment(q):null)||(gcWeakMinorPairFlag?gcWeakMinorPair(q):null)||(gcRegularPass?gcRegularDefensePass(q):null)||(gcDrury?gcPassedDruryDecision(q):null)||(gcMinorOvercall?gcMinorOvercallDecision(q):null)||(gc54quantitative?gcMinor54QuantitativeDecision(q):null)||(gc54naturalTry?gcMinor54NaturalTry(q):null)||(gc54prior?gcPrior.gcMinor54PriorDecision(q):null)||(gc54slam?gcMinor54SlamProjected(q):null)||(gc54projectRefined?gcMinor54ProjectedRefined(q):null)||(gc54project?gcMinor54Projected(q):null)||(gcForceMasked?gcHeartForcingMaskedDecision(q):null)||(gcForce?gcHeartForcingContinuation(q):null)||(gcBWselective?gcDirectHeartBlackwoodSelective(q):null)||(gcBW?gcDirectHeartBlackwood(q):null)||(gc54refined?gcMinor54Refined(q):null)||(gc55refined?gcMinor55Refined(q):null)||(gc54?gcMinor54(q):null)||(gc55?gcMinor55(q):null)||(gcFit?gcDelayedHeartFit(q):null)||(gcX?gcMultiLandyDouble(q):null)||(landyDouble?multiLandyDoubleDecision(q):null)||(gambling?gambling3NTDecision(q):null)||(nativeStrong&&nativeStrong3NTRoute?nativeStrong3NTRouting(q):null)||(!nativeStrong&&extendedStrongSelective?strongSelectiveDecision(q):null)||(!nativeStrong&&extendedStrongNT?strongNTDecision(q):null)||(!nativeStrong&&extendedStrongGF?strongGameForceNaturalDecision(q):null)||(extendedOpenings?((!nativeStrong?strongOpeningDecision(q,{twoAcesScheme:'color-rank'}):null)||roudiDecision(q)):null)||experimentalSefDecision(q)||(gcNaturalNT&&pending?gcNaturalNTCompletion(q):null)||(gcNaturalMajor&&pending?gcNaturalMajorCompletion(q):null)||(gcNaturalMulti&&pending?gcNaturalResolvedMulti(q):null)||(gcNaturalRKCB&&pending?gcNaturalKeycardStop(q):null)||(gcNaturalDelayed&&pending?gcNaturalDelayedFitCompletion(q):null)||(gcNaturalMajorMinor&&pending?gcNaturalMajorMinorSupport(q):null)||(gcNaturalForcingRebidFlag&&pending?gcNaturalForcingRebid(q):null)||(gcNaturalNTJudgmentFlag&&pending?gcNaturalNTJudgment(q):null)||(gcNaturalStaymanGameFlag&&pending?gcNaturalStaymanGame(q):null);
   const landy=direct?null:multiLandyProposal(q);
   // Multi-Landy initial intervention needs judgment: preserve a native pass;
   // only reinterpret an active conventional intervention at this palier.
   let proposal=direct||(landy&&(!landy.judgmentRequired||/^(2[CDHS]|X)$/.test(base))?{call:landy.call,rule:'multi-landy-'+landy.kind,details:{continuation:landy.continuation}}:null);
   if(!proposal&&extendedStrongModel&&!nativeStrong){const view=strongModelView(q);if(view){const call=await native(b,view.history,seat,view.allowed);if(call)proposal={call,rule:view.kind,details:{continuation:'strong-game-force',projection:view.history.map(x=>x.call),allowed:view.allowed}};}}
   if(!proposal&&singleView&&!singleView.requiresExplicit){proposal=acceptProjectedDecision(singleView,base,q);assert(proposal,'projected decision inconsistent');}
   if(!proposal&&!oneRequestProjection){const projection=projectFrenchToGib({...q,naturalNTChoice});if(projection){const virtualCall=await native(b,projection.history,seat);proposal=acceptProjectedDecision(projection,virtualCall,q);}}
   if(proposal&&isCallLegal(history,proposal.call,seat)){
    call=proposal.call;rule=proposal.rule;ruleKinds.add(rule);
    const step={at:history.length,seat,base,call,rule,history:history.map(x=>x.call)};
    activations.push(step);if(call!==base)overrides.push(step);
    if(proposal.details?.continuation&&call!=='PASS')pending=true;
    if(/^([34567](H|S|C|D|NT)|PASS)$/.test(call)&&!proposal.details?.continuation)pending=false;
   }else {
    if(pending)uncovered.push({at:history.length,seat,call,history:history.map(x=>x.call)});
    const conflict=reservedCallConflict(history,seat,base,q.hand);if(conflict){reservedConflicts.push({at:history.length,seat,call,conflict,history:history.map(x=>x.call)});if(guardReserved)profileBlocked=true;}
   }
  }
  assert(isCallLegal(history,call,seat),JSON.stringify({b:b.id,history,call,seat,rule}));
  const nRequests=requests-before;maxTurnRequests=Math.max(maxTurnRequests,nRequests);if(nRequests>1)multiRequestTurns++;if(oneRequestProjection)assert.equal(nRequests,1);
  history.push({seat,call});
 }
 assert(isAuctionOver(history),'undetermined auction');
 const contract=determineContract(history);let ns=0, tricks=null;
 if(contract){tricks=table[contract.strain==='NT'?'N':contract.strain][contract.declarer];assert(Number.isInteger(tricks));ns=score(contract,tricks,b.vul)*('NS'.includes(contract.declarer)?1:-1);}
 return {history,contract,ns,tricks,overrides,uncovered,activations,ruleKinds:[...ruleKinds],reservedConflicts,profileBlocked};
}
const checkpoint=outfile+'.checkpoint';const fingerprint=hash(JSON.stringify({boards,dds,flags:Object.fromEntries(Object.entries(process.env).filter(([k])=>k.startsWith('SEF_')).sort())}));
const saved=fs.existsSync(checkpoint)?JSON.parse(fs.readFileSync(checkpoint)):null;if(saved)assert.equal(saved.fingerprint,fingerprint);const results=saved?.results||[];inference=saved?.inference||0;requests=saved?.requests||0;multiRequestTurns=saved?.multiRequestTurns||0;maxTurnRequests=saved?.maxTurnRequests||0;projectedTurns=saved?.projectedTurns||0;
function save(){const temp=checkpoint+'.tmp';fs.writeFileSync(temp,JSON.stringify({fingerprint,inference,requests,multiRequestTurns,maxTurnRequests,projectedTurns,results}));fs.renameSync(temp,checkpoint);}
for(let i=results.length;i<boards.length;i++){
 const b=boards[i],table=dds[i];
 const baseline=await auction(b,table,null);
 const ns=await auction(b,table,'NS'),ew=await auction(b,table,'EW');
 const delta=ns.ns-ew.ns;
 results.push({id:b.id,family:b.family||'top16',baseline,ns,ew,delta,imp:imp(delta),nsVsBaseline:imp(ns.ns-baseline.ns),ewVsBaseline:imp(baseline.ns-ew.ns)});
 if((i+1)%12===0||i+1===boards.length)save();
 if((i+1)%12===0||i+1===boards.length)console.log(JSON.stringify({done:i+1,total:boards.length,inference,imp:results.reduce((a,x)=>a+x.imp,0)}));
}
await session.release();
const family={};for(const b of results){const x=family[b.family]??={boards:0,imp:0,changed:0,uncovered:0,reserved:0};x.boards++;x.imp+=b.imp;x.changed+=Number(b.ns.overrides.length||b.ew.overrides.length)>0?1:0;x.uncovered+=Number(!!(b.ns.uncovered.length||b.ew.uncovered.length));x.reserved+=Number(!!(b.ns.reservedConflicts.length||b.ew.reservedConflicts.length));}
const summary={gc54,gc55,gc54refined,gc55refined,gc54project,gc54projectRefined,gc54slam,gc54prior,gc54naturalTry,naturalTrySelective,gc54quantitative,gcFit,gcX,gcBW,gcBWselective,gcForce,gcForceMasked,gcMinorOvercall,gcDrury,gcRegularPass,gcNaturalNT,gcNaturalMajor,gcNaturalMulti,gcAccurateRoudi,gcNaturalRKCB,gcNaturalDelayed,gcNaturalMajorMinor,gcNaturalForcingRebidFlag,gcNaturalNTJudgmentFlag,gcWeakMinorPairFlag,weakMinorNativeGame,gcStrongMinorTexasFlag,gcTexasV83,gcSpecificKeycards,gcQuantitativeMinorFlag,gc4441StaymanFlag,gcNaturalStaymanGameFlag,oneRequestProjection,naturalNTChoice,landyNoPreference,landyNativeStop,minorGameNT,minorGameMissingPolicy,requests,multiRequestTurns,maxTurnRequests,projectedTurns,boards:results.length,guardReserved,extendedOpenings,extendedStrongNT,extendedStrongGF,openingJudgment,extendedStrongModel,weakPreemptJudgment,extendedStrongSelective,nativeStrong,userAgreementV13,nativeStrong3NTRoute,completionStops,limitCalibration,gambling,limitNaturalChoices,limitChoiceRefinement,limitSecondFitJudgment,limitNTPolicy,roudiNaturalDiamond,roudiRefinement,landyDouble,landyCompetition,delayedSlamControls,roudiPolicy,twoHeartLimit,delayedSlamInference,delayedSlamProjection,family,inferences:inference,imp:results.reduce((a,x)=>a+x.imp,0),wins:results.filter(x=>x.imp>0).length,losses:results.filter(x=>x.imp<0).length,ties:results.filter(x=>!x.imp).length,changedBoards:results.filter(x=>x.ns.overrides.length||x.ew.overrides.length).length,uncoveredBoards:results.filter(x=>x.ns.uncovered.length||x.ew.uncovered.length).length,reservedConflictsBoards:results.filter(x=>x.ns.reservedConflicts.length||x.ew.reservedConflicts.length).length};
fs.writeFileSync(outfile,JSON.stringify({summary,results},null,2));console.log(JSON.stringify(summary));
