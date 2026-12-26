import assert from 'node:assert/strict';
import {gcMinor54,gcMinor55,gcDelayedHeartFit,gcMultiLandyDouble,gcMinor54Refined,gcMinor55Refined} from '../creole/v1/sef-confirmed-v38.mjs';
import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let n=0;
for(const dealer of 'NESW'){
 const q=(calls,hand,nativeCall='PASS',vul='None')=>{const history=calls.reduce((h,call)=>[...h,{call,seat:currentTurnSeat(dealer,h)}],[]);return {dealer,seat:currentTurnSeat(dealer,history),history,hand,nativeCall,vul};};
 const t=(fn,calls,hand,native,expected)=>{assert.equal(fn(q(calls,hand,native))?.call,expected,JSON.stringify({dealer,calls,hand,native,expected}));n++;};
 t(gcMinor54,['1NT','PASS'],'9.T52.AKT93.K862','2S','3S');
 t(gcMinor54,['1NT','PASS'],'T52.9.AKT93.K862','2S','3H');
 t(gcMinor54,['1NT','PASS'],'97.T5.AKT93.K862','2S',undefined);
 t(gcMinor54,['1NT','X'],'9.T52.AKT93.K862','2S',undefined);
 t(gcMinor54,['1NT','PASS','3S','PASS'],'AJ854.A83.Q5.A73','3NT','3NT');
 t(gcMinor54,['1NT','PASS','3S','PASS','3NT','PASS'],'9.T52.AKT93.K862','4H','PASS');
 t(gcMinor54Refined,['1NT','PASS','3S','PASS','3NT','PASS'],'A.T52.AKJ93.Q862','4NT','PASS');
 t(gcMinor54Refined,['1NT','PASS','3H','PASS'],'A74.Q5.AQ2.AJ965','3NT','5C');
 t(gcMinor55Refined,['1NT','PASS','3D','PASS'],'A74.Q5.AQ2.AJ965','3NT',undefined);
 t(gcMinor55Refined,['1NT','PASS','3D','PASS'],'AQJ8.974.AT4.A63','4H','3S');
 t(gcMinor55Refined,['1NT','PASS','3D','PASS','3S','PASS'],'7.A6.KQ953.QJ852','4S','3NT');
 t(gcMinor55,['1NT','PASS','3D','PASS'],'AQJ8.974.AT4.A63','4H','3S');
 t(gcMinor55,['1NT','PASS','3D','PASS','3S','PASS'],'7.A6.KQ953.QJ852','4S','3NT');
 t(gcMinor55,['1NT','PASS','3D','PASS','3S','PASS'],'7.Q6.KQ953.QJ852','5D','5D');
 t(gcMinor55,['1NT','PASS','3D','PASS','3S','PASS','5D','PASS'],'AQJ8.974.AT4.A63','6D','PASS');
 t(gcDelayedHeartFit,['1H','PASS','1S','PASS','2H','PASS'],'AKJ8.KQ7.AT94.62','3D','3D');
 t(gcDelayedHeartFit,['1H','PASS','1S','PASS','2H','PASS','3D','PASS','3C','PASS'],'AKJ8.KQ7.AT94.62','4H',undefined); // illegal history
 t(gcDelayedHeartFit,['1H','PASS','1S','PASS','2H','PASS','3C','PASS','3D','PASS'],'AKJ8.KQ7.62.AT94','4H','3H');
 t(gcMultiLandyDouble,['1NT'],'652.A987.9.AK754','PASS',undefined);
 t(gcMultiLandyDouble,['1NT'],'652.A987.9.AK754','2C','X');
 t(gcMultiLandyDouble,['1NT','X','PASS'],'QT84.KJ64.652.T9','2D','2D');
 t(gcMultiLandyDouble,['1NT','X','XX'],'QT84.KJ64.652.T9','PASS','2D');
 t(gcMultiLandyDouble,['1NT','X','XX'],'QT8.6.KT652.T632','PASS','2C');
 t(gcMultiLandyDouble,['1NT','X','XX'],'KJT984.6.965.876','PASS','2S');
 t(gcMultiLandyDouble,['1NT','X','XX','2C','PASS'],'652.A987.9.AK754','2D','PASS');
 t(gcMultiLandyDouble,['1NT','X','XX','2D','PASS'],'652.A987.9.AK754','2S','2H');
 t(gcMultiLandyDouble,['1NT','X','XX','2S','PASS'],'652.A987.9.AK754','3C','PASS');
}
console.log('PASS',n,'rotations and guards');
