'use strict';
const fs = require('fs');
const path = require('path');
const StatisticalPar = require('../statistical-par.js');

function fail(msg) { throw new Error(msg); }
function assert(cond, msg) { if (!cond) fail(msg); }
function stable(obj) { return JSON.stringify(obj); }

const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');

assert(app.includes("const RANDOM_DEAL_POOL_URL = 'https://api-gen-beta.vercel.app/api/deal-pool';"), 'endpoint deal-pool absent');
assert(app.includes('if (!generated) generated = generateRandomDeals(count, seatAssignment, constraints);'), 'fallback local absent');
assert(app.includes("dealsList.filter(deal => deal && !deal.par && !deal.ddTable).slice(0, 1)"), 'DDS exact précalculé non respecté');
assert(app.includes('contractChancePoolRawEntriesForCell'), 'réutilisation V2 absente');
assert(app.includes("action: 'enqueue-precompute'"), 'enqueue pré-calcul prioritaire absent');
assert(app.includes("action: 'precompute-status'"), 'poll pré-calcul prioritaire absent');
assert(app.includes('contractChanceHydratePoolPrecompute'), 'hydratation progressive distante absente');
assert(/bridge-encheres-brl-r14[45]-20260921-statpar-(?:consolidation|resilience)/.test(sw), 'cache service worker non versionné');

const hands = {
  N: { S: 'AKQJ', H: 'AKQ', D: 'AKQ', C: 'AKQ' },
  E: { S: 'T987', H: 'JT98', D: 'JT9', C: 'JT' },
  S: { S: '6543', H: '7654', D: '8765', C: '9' },
  W: { S: '2', H: '32', D: '432', C: '8765432' }
};
const config = {
  ok: true, mode: 'two-known-hands', knownSeats: ['N','S'], humanSeats: ['N','S'],
  randomizedSeats: ['E','W']
};
const a = { board: 1, dealer: 'N', vulnerable: 'None', statisticalSeedId: 'pool_test_seed', hands };
const b = { board: 14, dealer: 'E', vulnerable: 'Both', statisticalSeedId: 'pool_test_seed', hands };
for (let i = 0; i < 8; i++) {
  assert(stable(StatisticalPar.sampleHandsDeterministic(a, config, i)) === stable(StatisticalPar.sampleHandsDeterministic(b, config, i)),
    `seed pool non portable pour sample ${i}`);
}
const legacyA = { board: 1, dealer: 'N', vulnerable: 'None', hands };
const legacyB = { board: 14, dealer: 'E', vulnerable: 'Both', hands };
assert(StatisticalPar.deterministicSeedMaterial(legacyA, config, 0) !== StatisticalPar.deterministicSeedMaterial(legacyB, config, 0),
  'fallback legacy a changé de sémantique');

console.log('Deal pool gate: PASS');

// R146 — le stock brut et un plan PONS peuvent partager les mêmes redistributions.
// Tester le code de production lui-même, sans réseau ni calcul FFB.
const helperSource = app.slice(app.indexOf('function contractChancePoolRawEntriesForCell('),
  app.indexOf('function contractChanceHydratePoolPrecompute('));
const validatorSource = app.slice(app.indexOf('function contractChanceTableIsValid('),
  app.indexOf('function contractChanceLocalCapability('));
const matching = new Function('window', 'CONTRACT_CHANCE_ADAPTIVE_MAX_TARGET',
  validatorSource + '\n' + helperSource +
  '\nreturn {rows:contractChanceMatchingPoolRows, cell:contractChanceHydrateMatchingPoolCell, fast:contractChanceHydratePoolFastPrimary};'
)({ PlayStatisticalPar: StatisticalPar }, 72);
const table = n => Object.fromEntries(['N','S','H','D','C'].map(s =>
  [s, Object.fromEntries(['N','E','S','W'].map(p => [p, n]))]));
const rows = Array.from({length:72}, (_, sampleIndex) => ({sampleIndex, table:table(sampleIndex%14)}));
const stock = { ...a, precomputedStatV1: {
  statisticalSeedId:a.statisticalSeedId, samplingSeedVersion:StatisticalPar.STATISTICAL_PAR_SAMPLING_SEED_VERSION,
  sides:{NS:rows, EW:rows.map(r=>({sampleIndex:r.sampleIndex,table:table((r.sampleIndex+1)%14)}))}
}};
const candidates = [0,2,7,23,71,72,100].map(sampleIndex=>({sampleIndex}));
const map = new Map([[2,12]]);
assert(matching.cell(stock,'NS','N','S',candidates,map) === 4,'only four missing overlapping indices');
assert(stable([...map.keys()].sort((x,y)=>x-y)) === stable([0,2,7,23,71]),'non-selected index was inserted');
assert(map.get(2)===12,'already-computed DDS was overwritten');
assert(map.get(71)===1,'wrong DDS selected');
assert(matching.cell(stock,'NS','N','S',candidates,map)===0,'duplicate hydration');
assert(matching.cell(stock,'EW','H','W',[{sampleIndex:7}],new Map())===1,'EW candidate missing');
assert(matching.cell(stock,'EW','H','S',candidates,new Map())===0,'wrong declarer accepted');
const fast={entries:new Map()};
assert(matching.fast(stock,fast,{side:'NS',strain:'NT'},'N','pons-test',candidates.slice(0,3))===3,'conditioned prefix not reused');
assert(fast.entries.size===3,'fast primary hydrated future samples');
assert(matching.fast(stock,{entries:new Map()},{side:'NS',strain:'NT'},'N','raw')===72,'RAW legacy behavior changed');
for (const bad of [{...stock,statisticalSeedId:'wrong'},{...stock,statisticalSeedId:''},
  {...stock,precomputedStatV1:{...stock.precomputedStatV1,samplingSeedVersion:'wrong'}}]) {
  assert(matching.rows(bad,'NS',candidates).length===0,'seed/version mismatch accepted');
}
const invalid={...stock,precomputedStatV1:{...stock.precomputedStatV1,sides:{NS:[
  {sampleIndex:0,table:table(null)},{sampleIndex:null,table:table(2)},
  {sampleIndex:2,table:table(4)},{sampleIndex:2,table:table(5)},{sampleIndex:2,table:table(4)},
  {sampleIndex:7,table:table(7)},{sampleIndex:7,table:table(7)},
  {sampleIndex:23,table:table(14)},{sampleIndex:72,table:table(8)}
]}}};
assert(stable(matching.rows(invalid,'NS',candidates).map(x=>x.sampleIndex))===stable([7]),'invalid or contradictory stock accepted');
for(const n of [24,48,72]){
  const selected=Array.from({length:n},(_,i)=>({sampleIndex:i*2}));
  const m=new Map();
  matching.cell(stock,'NS','S','N',selected,m);
  const known=selected.filter(x=>x.sampleIndex<72);
  assert(m.size===known.length,'wrong adaptive prefix');
  assert(known.every(x=>m.get(x.sampleIndex)===x.sampleIndex%14),'wrong adaptive DDS');
}
console.log('Deal pool conditioned overlap: PASS');

// Exercise the actual direct scheduler: a completely cached prefix must wake the
// adaptive stage without a DDS callback, a partially cached prefix solves only misses.
const directSource = app.slice(app.indexOf('function contractChanceQueueDirectCell('),
  app.indexOf('function contractChanceQueueDirectTargetsForSide('));
function directFixture(wanted, currentGoal) {
  const state={planKey:'pons-test',cell:{side:'NS',strain:'S',declarer:'N'},key:'key',groupKey:'group',
    entries:new Map(),pending:new Set(),retryCounts:new Map(),failures:0};
  const solved=[],wakes=[],refreshes=[];
  const tgt={side:'NS',strain:'S',declarer:'N',level:4};
  const fn=new Function('window','state','wanted','solved','wakes','refreshes','CONTRACT_CHANCE_TARGET',
      'CONTRACT_CHANCE_ADAPTIVE_MAX_TARGET','CONTRACT_CHANCE_DDS_RETRY_LIMIT','CONTRACT_CHANCE_EARLY_PCT_MIN_SAMPLES',
      'CONTRACT_CHANCE_ADAPTIVE_MID_TARGET','CONTRACT_CHANCE_DDS_RETRY_DELAY_MS',
      validatorSource+'\n'+helperSource+'\n'+
      `function contractChanceDirectStateForTarget(){return state;}
      function contractChancePopulationPlan(){return {planKey:'pons-test',candidates:wanted};}
      function dealToPbnStringForDD(x){return String(x.hands.sampleIndex);}
      function localDdsSolveContract(index){solved.push(Number(index));return Promise.resolve(Number(index)%14);}
      function scheduleContractChanceDisplayRefresh(_d,m){refreshes.push(m);}
      function setTimeout(fn){fn();}
      function contractChanceQueueForDeal(){wakes.push(true);}
      `+directSource+'\nreturn contractChanceQueueDirectCell;'
    )({PlayStatisticalPar: StatisticalPar},state,wanted,solved,wakes,refreshes,24,72,2,8,48,250);
  const ready=fn(stock,tgt,currentGoal,200);
  return {state,ready,solved,wakes,refreshes};
}
(async()=>{
  const all=Array.from({length:24},(_,i)=>({sampleIndex:2*i,hands:{sampleIndex:2*i}}));
  const complete=directFixture(all,24);
  assert(complete.ready && complete.solved.length===0 && complete.wakes.length===1 && complete.state.entries.size===24,
    'complete cached wave failed to advance exactly once');
  const partial=all.slice(0,20).concat([80,81,82,83].map(sampleIndex=>({sampleIndex,hands:{sampleIndex}})));
  const mixed=directFixture(partial,24);
  assert(!mixed.ready && stable(mixed.solved)===stable([80,81,82,83]),'a cached DDS was re-solved or a missing draw was skipped');
  await Promise.resolve();
  assert(mixed.state.entries.size===24 && mixed.wakes.length===1,'mixed wave did not finish normally');
  assert(partial.every(x=>mixed.state.entries.get(x.sampleIndex)===x.sampleIndex%14),'mixed wave changed results');
  const adaptive=directFixture(Array.from({length:48},(_,sampleIndex)=>({sampleIndex,hands:{sampleIndex}})),48);
  assert(adaptive.ready && adaptive.state.entries.size===48 && adaptive.solved.length===0 && adaptive.wakes.length===1,
    'adaptive stock wave failed');
  console.log('Deal pool conditioned scheduler: PASS');
})().catch(err=>{console.error(err);process.exitCode=1;});
