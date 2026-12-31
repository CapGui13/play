'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),ctx=vm.createContext({});
for(const f of ['bidding-rules.js','brl/brl-keycard.js','brl/brl-public-alerts.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx);
const M=ctx.BrlSlKeycard,A=ctx.BrlSlPublicAlerts,S='NESW',suits='CDHS',deck=[...suits].flatMap(s=>[...'AKQJT98765432'].map(r=>s+r));
const keys=t=>[...suits].map(s=>s+'A').concat(t+'K');
const hand=cards=>Object.fromEntries([...suits].map(s=>[s,cards.filter(c=>c[0]===s).map(c=>c[1]).join('')]));
const seq=(d,lead,calls)=>[...Array(lead).fill('PASS'),...calls.flatMap(c=>[c,'PASS'])].map((call,i)=>({seat:S[(S.indexOf(d)+i)%4],call}));
const actor=(d,h)=>S[(S.indexOf(d)+h.length)%4],answer=(n,q)=>['5C','5D',q?'5S':'5H'][n%3];
let tests=0;const eq=(a,b,msg)=>{assert.equal(a,b,msg);tests++};const ok=(a,msg)=>{assert.ok(a,msg);tests++};
function makeHands(t,n,q,ownN){const kk=keys(t),qq=t+'Q',p=kk.slice(0,n).concat(q?[qq]:[]),a=kk.slice(n,n+ownN);const fillers=deck.filter(c=>!kk.includes(c)&&c!==qq);p.push(...fillers.slice(0,13-p.length));const rem=fillers.filter(c=>!p.includes(c));a.push(...rem.slice(0,13-a.length));return {p:hand(p),a:hand(a)};}
for(const t of suits)for(const d of S)for(let lead=0;lead<4;lead++)for(let n=0;n<=5;n++)for(const q of [false,true])for(let ownN=0;ownN<=5-n;ownN++){
 const hs=makeHands(t,n,q,ownN);const h=seq(d,lead,['1'+t,'3'+t,'4NT']);const r=M.decide({dealer:d,history:h,actor:actor(d,h),hand:hs.p,networkCall:'5C'});
 eq(r?.call,answer(n,q),`${t} ${d} ${lead} ${n} ${q}`);eq(M.facts(hs.p,t).keys,n);eq(M.facts(hs.p,t).queen,q);
 const res={seat:actor(d,h),call:r.call,explanation:r.explanation};h.push(res);const alert=A.publicAlert(d,h,h.length-1);ok(alert?.title.includes('5 clés'));ok(alert.text.includes('Roi d’atout'));ok(!alert.text.includes('choix réseau'));
 h.push({seat:actor(d,h),call:'PASS'});const c=M.decide({dealer:d,history:h,actor:actor(d,h),hand:hs.a,networkCall:'7'+t,shadowNetwork:()=> '7'+t});ok(c,'continuation');ok(ctx.isCallLegal(h,c.call,actor(d,h)));
 const before=h.slice(0,-4),fa=M.facts(hs.a,t),safe=M.askSafe(fa,t),ask=M.decide({dealer:d,history:before,actor:actor(d,before),hand:hs.a,networkCall:'4NT'});eq(ask?.call==='4NT',safe);
 if(safe&&n+ownN<4)ok(!/^[67]/.test(c.call),`unsafe ${t}/${n}+${ownN} ${c.call}`);
 if(c.reason==='question Dame'){h.push({seat:actor(d,h),call:c.call,explanation:c.explanation});h.push({seat:actor(d,h),call:'PASS'});const x=M.decide({dealer:d,history:h,actor:actor(d,h),hand:hs.p,networkCall:'7'+t});eq(x?.call,(q?'6':'5')+t)}
 if(c.reason==='question Rois'){h.push({seat:actor(d,h),call:c.call,explanation:c.explanation});h.push({seat:actor(d,h),call:'PASS'});const x=M.decide({dealer:d,history:h,actor:actor(d,h),hand:hs.p,networkCall:'7'+t});eq(x?.call,M.kingReply(t,M.facts(hs.p,t).sideKings))}
 if(c.reason==='arrêt'&&['5'+t,'6'+t,'7'+t,'6NT','7NT'].includes(c.call)){h.push({seat:actor(d,h),call:c.call,explanation:c.explanation});h.push({seat:actor(d,h),call:'PASS'});eq(M.decide({dealer:d,history:h,actor:actor(d,h),hand:hs.p,networkCall:'7'+t})?.call,'PASS')}
}
for(const [calls,expected] of [[['1S','4NT'],null],[['1NT','4NT'],null],[['2NT','4NT'],null],[['1NT','2D','2H','4NT'],null],[['1NT','2C','2H','3H','4NT'],'H'],[['1H','2H','4NT'],'H'],[['1D','3D','4NT'],'D']]){const h=seq('N',0,calls);eq(M.context('N',h,actor('N',h))?.trump||null,expected)}
const compete=seq('N',0,['1H','3H','4NT']);compete[1].call='1S';eq(M.context('N',compete,actor('N',compete)),null);
const legacy=seq('N',0,['1S','3S','4NT']);legacy.push({seat:'S',call:'5C',explanation:'BRL-SL · choix réseau 97%'});ok(/As/.test(A.publicAlert('N',legacy,6)?.text));
const askHistory=seq('N',0,['1S','3S','4NT']);askHistory[4].explanation='BRL-SL · Blackwood 30-41 v1 · question';askHistory.push({seat:'S',call:'5H'});ok(A.publicAlert('N',askHistory,6)?.text.includes('2 ou 5 clés'));askHistory[6].explanation='PONS';eq(M.publicAlert('N',askHistory,6),null);
console.log(`PASS ${tests} RKCB reconstructed assertions; all counts, 4 suits/seats, leading passes, safe continuation, alerts, native exclusions`);
