import assert from 'node:assert/strict';
import {strongOpeningDecision} from '../creole/v1/sef-opening-conventions.mjs';
import {experimentalSefDecision} from '../creole/v1/sef-conventions.mjs';
const weak={dealer:'N',seat:'N',history:[],hand:'83.72.KQJT83.852',nativeCall:'2D',vul:'EW',weakPreemptJudgment:true};
assert.equal(strongOpeningDecision(weak)?.call,'3D');
assert.equal(strongOpeningDecision({...weak,vul:'NS'})?.call,'PASS');
assert.equal(strongOpeningDecision({...weak,vul:'None'})?.call,'PASS');
assert.equal(strongOpeningDecision({...weak,weakPreemptJudgment:false})?.call,'PASS');
assert.equal(strongOpeningDecision({...weak,vul:undefined})?.call,'PASS');
assert.equal(strongOpeningDecision({...weak,hand:'83.72.KQT983.852'})?.call,'PASS'); // only 5 H
assert.equal(strongOpeningDecision({...weak,dealer:'S',history:[{seat:'S',call:'PASS'},{seat:'W',call:'PASS'}],vul:'None'})?.call,'3D');
assert.equal(strongOpeningDecision({...weak,dealer:'W',history:[{seat:'W',call:'PASS'}],vul:'None'})?.call,'PASS');
const nt={dealer:'N',seat:'N',history:[{seat:'N',call:'1S'},{seat:'E',call:'PASS'},{seat:'S',call:'1NT'},{seat:'W',call:'PASS'}],hand:'KJ753.KT.KQT.Q54',nativeCall:'2C',openingJudgment:true};
assert.equal(experimentalSefDecision(nt),null);
assert.equal(experimentalSefDecision({...nt,openingJudgment:false})?.call,'PASS');
assert.equal(experimentalSefDecision({...nt,nativeCall:'2D',hand:'KJ753.KT.QT.KQ54'}),null); // shape not 5332
assert.equal(experimentalSefDecision({...nt,hand:'KJ753.KT.KJT.Q54'})?.call,'PASS'); // 13H
assert.equal(experimentalSefDecision({...nt,hand:'KJ753.KT.KQ54.QT',nativeCall:'2C'}),null); // 5422 remains independent
console.log(JSON.stringify({pass:true,cases:13}));
