const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({console});
vm.runInContext(fs.readFileSync(__dirname+'/../bidding-rules.js','utf8')+'\nthis.isCallLegal=isCallLegal;\n'+fs.readFileSync(__dirname+'/../brl/brl-keycard-experiment.js','utf8'),ctx);
const e=ctx.BrlKeycardExperiment,seats='NESW',suits='CDHS',deck=[...suits].flatMap(s=>[...'23456789TJQKA'].map(r=>s+r));
let seed=20261230,audits=0,queen=0,kings=0,grand=0,heartGuard=0;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;}
function random(a,k){let b=a.slice();for(let i=0;i<k;i++){let j=i+Math.floor(rnd()*(b.length-i));[b[i],b[j]]=[b[j],b[i]];}return b;}
function hand(a){return Object.fromEntries([...suits].map(s=>[s,a.filter(c=>c[0]===s).map(c=>c[1]).join('')]));}
function actual(trump,dealer,lead,calls){return [...Array(lead).fill('PASS'),...calls].map((call,j)=>({call,seat:seats[(seats.indexOf(dealer)+j)%4]}));}
const next=(d,h)=>seats[(seats.indexOf(d)+h.length)%4];
function play(d,h,c){assert(ctx.isCallLegal(h,c,next(d,h)));audits++;h.push({seat:next(d,h),call:c});h.push({seat:next(d,h),call:'PASS'});}
function ck(c){assert(c);audits++;}
for(const trump of 'HS')for(const dealer of seats)for(let lead=0;lead<4;lead++)for(let i=0;i<400;i++){
 const cards=random(deck,26),a=hand(cards.slice(0,13)),b=hand(cards.slice(13,26)),fa=e.facts(a,trump),fb=e.facts(b,trump);
 let h=actual(trump,dealer,lead,['1'+trump,'PASS','3'+trump,'PASS']);
 const ask=e.decide({dealer,history:h,actor:next(dealer,h),hand:a,networkCall:'4NT'});if(ask&&ask.call!=='4NT')continue;
 play(dealer,h,'4NT');play(dealer,h,e.encode(fb));
 const opt=e.extended({dealer,history:h,actor:next(dealer,h),hand:a,networkCall:'5NT',shadowNetwork:()=> '5NT'});
 if(trump==='H'&&e.kingCount(a,trump)===0&&fa.keys+fb.keys===5&&fa.queen){ck(opt?.call!=='5NT');heartGuard++;}
 if(!opt)continue;
 ck(!opt.blocked);const isKing=opt.call==='5NT';play(dealer,h,opt.call);
 const answer=e.extended({dealer,history:h,actor:next(dealer,h),hand:b,networkCall:'PASS'});ck(answer&&!answer.blocked);
 play(dealer,h,answer.call);
 const fin=e.extended({dealer,history:h,actor:next(dealer,h),hand:a,networkCall:'PASS',shadowNetwork:()=> '7'+trump});ck(fin&&!fin.blocked);
 ck(ctx.isCallLegal(h,fin.call,next(dealer,h)));
 if(isKing){kings++;ck(fa.keys+fb.keys===5);ck(fa.queen||fb.queen);ck(answer.call===['6C','6D','6H','6S'][e.kingCount(b,trump)]);if(fin.call==='7'+trump)grand++;}
 else {queen++;ck(answer.call===(fb.queen?'6':'5')+trump);ck(fin.call==='PASS');if(fb.queen)ck(fa.keys+fb.keys>=4);}
}
ck(queen>0&&kings>0&&grand>0&&heartGuard>0);
for(const calls of [['1H','PASS','2S','PASS','3S','PASS','4C','PASS'],['2C','PASS','3C','PASS','3S','PASS','4S','PASS'],['2C','PASS','2D','PASS','2S','PASS','3C','PASS','3H','PASS','3S','PASS']]){
 const h=actual('S','N',0,calls);ck(e.context('N',h,next('N',h))===null);
}
console.log(JSON.stringify({assertions:audits,queenQuestions:queen,kingQuestions:kings,grand,heartGuard}));
let terminal=0;
for(const trump of 'CDHS')for(const dealer of seats)for(const lead of [0,1,2,3]){
 let h=actual(trump,dealer,lead,['1'+trump,'PASS','3'+trump,'PASS','4NT','PASS','5C','PASS']);
 for(const level of ['5','6','7']){
  const call=level+trump;if(!ctx.isCallLegal(h,call,next(dealer,h)))continue;
  const tail=h.concat([{seat:next(dealer,h),call},{seat:seats[(seats.indexOf(dealer)+h.length+1)%4],call:'PASS'}]);
  assert.equal(e.finalSignoff(dealer,tail,next(dealer,tail))?.call,'PASS');terminal++;
  const damaged=tail.slice();damaged[damaged.length-1]={...damaged.at(-1),call:'X'};
  assert.equal(e.finalSignoff(dealer,damaged,next(dealer,damaged)),null);terminal++;
 }
 if('HS'.includes(trump)){
  const tail=h.slice();play(dealer,tail,'5NT');assert.equal(e.finalSignoff(dealer,tail,next(dealer,tail)),null);
  play(dealer,tail,'6C');play(dealer,tail,'6'+trump);
  assert.equal(e.finalSignoff(dealer,tail,next(dealer,tail))?.call,'PASS');terminal+=2;
 }
}
console.log(JSON.stringify({terminalSignoffAssertions:terminal}));
