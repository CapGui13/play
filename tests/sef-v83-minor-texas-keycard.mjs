import assert from 'node:assert/strict';
import {gcStrongMinorTexasV83 as texas,gcSpecificKeycardContinuation as rkcb} from '../creole/v1/sef-confirmed-v38.mjs';
import {currentTurnSeat} from '../creole/v1/play-rules.mjs';
let n=0;
for(const dealer of 'NESW'){
 const q=(calls,hand,nativeCall)=>{const history=[];for(const call of calls)history.push({seat:currentTurnSeat(dealer,history),call});return {dealer,seat:currentTurnSeat(dealer,history),history,hand,nativeCall};};
 const eq=(f,c,h,b,w)=>{assert.equal(f(q(c,h,b))?.call,w);n++};
 for(const [t,pos,simple,m,hand,notshort] of [['2S','2NT','3C','C','AJ.K83.9.AQJ6432','AJ.95.A82.AQJ643'],['2NT','3C','3D','D','AJ.K83.AQJ6432.9','AJ.95.AQJ643.A82']]){
  for(const rect of [pos,simple]){
   const x=['1NT','PASS',t,'PASS',rect,'PASS'];
   eq(texas,x,hand,'3NT','3NT');eq(texas,x,notshort,'3NT',undefined);
   eq(texas,[...x,'3NT','PASS'],'KQ5.AJ4.K83.KT82','PASS','PASS');
   eq(texas,[...x,'3NT','PASS'],'KQ5.AJ4.K83.KT82','5'+m,'5'+m);
   eq(texas,[...x,'3NT','PASS'],'AKQ.AKJ.987.8765','PASS',undefined);
   eq(texas,[...x,'3NT','PASS','5'+m,'PASS'],hand,'PASS','PASS');
  }
 }
 const mt=['1NT','PASS','2NT','PASS','3D','PASS','4NT','PASS','5H','PASS','5NT','PASS'];
 const mp=q(mt,'AJ3.AQ542.987.K2','6D');
 assert.equal(rkcb(mp),null);n++;
 assert.equal(rkcb({...mp,strongMinorTexasKeycards:true})?.call,'6C');n++;
 const b=['1H','PASS','2NT','PASS','4NT','PASS','5C','PASS'];
 eq(rkcb,[...b,'5D','PASS'],'KJ3.AQ542.987.82','5H','5S'); // Q trump, K spades = specific side king
 eq(rkcb,[...b,'5D','PASS'],'AJ3.A9542.987.K2','6C','5H'); // no queen
 eq(rkcb,[...b,'5D','PASS'],'AJ3.AQ542.987.82','5H','6H');
 eq(rkcb,[...b,'5NT','PASS'],'AJ3.AQ542.K87.82','6H','6D');
 eq(rkcb,[...b,'5NT','PASS'],'AJ3.AQ542.987.82','6D','6H');
 eq(rkcb,[...b,'5NT','PASS'],'KJ3.AQ542.987.82','6H',undefined); // cannot show upper king below 6H
 eq(rkcb,[...b,'5NT','PASS','6D','PASS'],'AJ3.AQ542.987.82','6H','6H');
 eq(rkcb,[...b,'5NT','PASS','6D','PASS','6H','PASS'],'AJ3.AQ542.K87.82','PASS','PASS');
 eq(rkcb,[...b,'5D','PASS','5NT','PASS'],'AJ3.AQ542.987.82','6H',undefined);
 eq(rkcb,[...b,'5D','X'],'AJ3.AQ542.987.82','5H',undefined);
 eq(rkcb,['1NT','PASS','2NT','PASS','3NT','PASS','4NT','PASS','5C','PASS','5D','PASS'],'AJ3.AQ542.987.82','5H',undefined);
}
console.log(n+' V83 assertions pass');
