import assert from 'node:assert/strict';
import {gcWeakMinorPair} from '../creole/v1/sef-confirmed-v38.mjs';
import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let n=0;for(const dealer of 'NESW'){
 function q(calls,hand,nativeCall='PASS'){let history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});return {dealer,seat:currentTurnSeat(dealer,history),history,hand,nativeCall};}
 const c=['1NT','PASS'], clubs='85.7.J8765.KT942',dias='85.7.KT942.J8765',long='8.7.KT942.J98765';
 const equal=(calls,h,b)=>{assert.equal(gcWeakMinorPair(q(calls,h))?.call,b);n++;};
 equal(c,clubs,'2S');equal(c,dias,'2NT');equal(c,long,'2S');
 equal([...c,'2S','PASS','2NT','PASS'],clubs,'3C');
 equal([...c,'2S','PASS','3C','PASS'],clubs,'PASS');
 equal([...c,'2NT','PASS','3C','PASS'],dias,'3D');
 equal([...c,'2NT','PASS','3D','PASS'],dias,'PASS');
 equal(c,'85.7.AQ765.KT942',undefined);
 equal(c,'85.76.J876.KT942',undefined);
 equal(['1NT','PASS','2S','2H'],clubs,undefined); // illegal and competition
 equal(['1NT'],clubs,undefined); // opponent opened 1NT
 equal(c,'85.7.98765.T9432',undefined);
}console.log(n+' assertions pass');
