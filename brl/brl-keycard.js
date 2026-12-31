/* RECONSTITUTION after cloud loss, 31/12. BRL-SL Blackwood 30–41.
 * Scope: publicly identifiable natural fits, no competition. No hidden hand.
 * This module is a research candidate; no production promotion without tests.
 */
(function(root){
'use strict';
const VERSION='rkcb30-41-v1', PREFIX='BRL-SL · Blackwood 30-41 v1 · ';
const seats='NESW', suits='CDHS', responses=['5C','5D','5H','5S'];
const names={C:'trèfle',D:'carreau',H:'cœur',S:'pique'},symbols={C:'♣',D:'♦',H:'♥',S:'♠'};
const side=s=>seats.indexOf(s)%2;
const rank=b=>/^[1-7](?:[CDHS]|NT)$/.test(b||'')?(Number(b[0])-1)*5+(b.endsWith('NT')?4:suits.indexOf(b[1])):-1;
const legal=(h,call,seat)=>typeof root.isCallLegal==='function'&&root.isCallLegal(h,call,seat);
function validHistory(dealer,history){
 if(typeof dealer!=='string'||dealer.length!==1||!seats.includes(dealer)||!Array.isArray(history)||history.length>60)return false;
 const h=[];for(const x of history){
  if(!x||!(/^(PASS|X|XX|[1-7](?:[CDHS]|NT))$/.test(x.call))||x.seat!==seats[(seats.indexOf(dealer)+h.length)%4]||!legal(h,x.call,x.seat))return false;
  h.push({seat:x.seat,call:x.call});
 }return true;
}
function facts(hand,trump){
 if(typeof trump!=='string'||trump.length!==1||!suits.includes(trump))return null;
 const cards=[...suits].map(s=>String(hand?.[s]||'').toUpperCase());
 if(cards.join('').length!==13||cards.some(s=>!/^[2-9TJQKA]*$/.test(s)||new Set(s).size!==s.length))return null;
 const t=cards[suits.indexOf(trump)],aces=cards.filter(s=>s.includes('A')).length;
 return {keys:aces+Number(t.includes('K')),queen:t.includes('Q'),aces,trumpKing:t.includes('K'),length:t.length,
 sideKings:[...suits].filter((s,i)=>s!==trump&&cards[i].includes('K'))};
}
function encode(f){return f.keys===0||f.keys===3?'5C':f.keys===1||f.keys===4?'5D':f.queen?'5S':'5H';}
function possibilities(call,own){
 const values={'5C':[0,3],'5D':[1,4],'5H':[2,5],'5S':[2,5]}[call];
 if(!values||call==='5S'&&own.queen)return [];
 return values.filter(n=>n+own.keys<=5);
}
const suitBid=x=>/^[1-4][CDHS]$/.test(x||'');
const directRaise=(a,b)=>suitBid(a)&&suitBid(b)&&a[1]===b[1]&&Number(b[0])>Number(a[0]);
function agreedTrump(own){
 const c=own.map(x=>typeof x==='string'?x:x.call);let trump=null,pos=-1;
 if(c.length<2)return null;const choose=(t,i)=>{trump=t;pos=i;};
 if(/^1[CDHS]$/.test(c[0])){
  if(directRaise(c[0],c[1]))choose(c[0][1],1);
  else if(c.length>=3&&suitBid(c[1])&&c[1][1]!==c[0][1]&&rank(c[1])-rank(c[0])<=5&&directRaise(c[1],c[2]))choose(c[1][1],2);
  else if(c.length>=4&&suitBid(c[2])&&(c[2][1]===c[0][1]||(c[2][1]!==c[1]?.[1]&&rank(c[2])-rank(c[1])<=5&&Number(c[2][0])<=2))&&directRaise(c[2],c[3])&&
   (c[1]==='1NT'||(suitBid(c[1])&&rank(c[1])-rank(c[0])<=5&&c[1][1]!==c[2][1])))choose(c[2][1],3);
  if(!trump&&c.length>=4){
   const natural=new Map([[c[0][1],0]]);
   if(suitBid(c[1])&&rank(c[1])-rank(c[0])<=5)natural.set(c[1][1],1);
   for(let i=2;i<c.length-1;i++){
    if(!suitBid(c[i])||!directRaise(c[i],c[i+1])||Number(c[i+1][0])<3)continue;
    const origin=natural.get(c[i][1]);if(origin!==undefined&&i%2===origin%2){choose(c[i][1],i+1);break;}
   }
  }
 }else if(/^[23][DHS]$/.test(c[0])&&directRaise(c[0],c[1]))choose(c[0][1],1);
 else if(c[0]==='2C'&&c[1]==='2D'&&/^2[HS]$/.test(c[2]||'')&&directRaise(c[2],c[3]))choose(c[2][1],3);
 else if(['1NT','2NT'].includes(c[0])){
  const n=Number(c[0][0])+1;
  if(c[1]===n+'C'&&new RegExp('^'+n+'[HS]$').test(c[2]||'')&&directRaise(c[2],c[3]))choose(c[2][1],3);
  else if(c[0]==='1NT'&&c[1]==='2C'&&c[2]==='2NT'&&/^[34][HS]$/.test(c[3]||''))choose(c[3][1],3);
  else if(c[1]===n+'D'||c[1]===n+'H'){
   const t=c[1].endsWith('D')?'H':'S';
   if(c[2]===(n+1)+t&&directRaise(c[2],c[3]))choose(t,3);
   else if(c[0]==='1NT'&&c[2]==='2'+t&&['3'+t,'4'+t].includes(c[3]))choose(t,3);
   else if(c[0]==='2NT'&&c[2]==='3'+t&&c[3]==='4'+t)choose(t,3);
  }
 }
 if(!trump)return null;
 const before=new Set(c.slice(0,pos).filter(suitBid).map(b=>b[1]).filter(x=>x!==trump));
 let prev=c[pos];for(let i=pos+1;i<c.length;i++){
  const x=c[i];if(!suitBid(x)||Number(x[0])<3||rank(x)<=rank(prev))return null;
  if(x[1]!==trump&&before.has(x[1]))return null;
  if(x[1]!==trump&&Number(x[0])===3&&Number(prev[0])===2&&i===c.length-1)return null;
  prev=x;
 }return trump;
}
/* Maximum HCP per suit length/key count over the 39 unknown cards. Filters
 * only when a hard guard independently proven by a preceding BRL robot call
 * excludes an alternative. Human claims and neural model votes are not proof.
 */
function provenPossibilities(call,own,trump,hand,history,asker){
 const values=possibilities(call,own);if(values.length<2)return values;
 const partner=seats[(seats.indexOf(asker)+2)%4],constraints={minHcp:0,lengths:{C:0,D:0,H:0,S:0},balanced:false};
 const first=history.findIndex(x=>rank(x.call)>=0);
 for(let i=0;i<history.length;i++){
  const e=history[i];if(e.seat!==partner||rank(e.call)<0||!/^BRL-SL · choix réseau (?:100|[1-9]?[0-9])%(?: · garde-fou cohérence)?$/.test(e.explanation||''))continue;
  const suit=e.call.endsWith('NT')?'NT':e.call[1],level=Number(e.call[0]);
  if(i===first){
   if(level===1&&suit!=='NT'){constraints.minHcp=Math.max(constraints.minHcp,10);constraints.lengths[suit]=Math.max(constraints.lengths[suit],'HS'.includes(suit)?5:3);}
   if(e.call==='1NT'||e.call==='2NT'){constraints.minHcp=Math.max(constraints.minHcp,e.call==='1NT'?15:20);constraints.balanced=true;}
   if(e.call==='2C')constraints.minHcp=Math.max(constraints.minHcp,20);
  }else{
   if(suit==='NT')constraints.minHcp=Math.max(constraints.minHcp,level===1?5:level===2?7:9);
   else if(level===1)constraints.minHcp=Math.max(constraints.minHcp,5);
   if(suit!=='NT'&&history.slice(0,i).some(x=>side(x.seat)===side(partner)&&rank(x.call)>=0&&x.call[1]===suit))constraints.lengths[suit]=Math.max(constraints.lengths[suit],2);
  }
 }
 if(!constraints.minHcp&&!constraints.balanced)return values;
 const maxima=[...suits].map(s=>{
  const ranks=[...'AKQJT98765432'].filter(r=>!String(hand[s]||'').includes(r));
  const a=Array.from({length:14},()=>Array(6).fill(-Infinity));a[0][0]=0;
  for(const r of ranks){const key=Number(r==='A'||(s===trump&&r==='K')),hcp={A:4,K:3,Q:2,J:1}[r]||0;
   for(let n=13;n>=1;n--)for(let k=5;k>=key;k--)a[n][k]=Math.max(a[n][k],a[n-1][k-key]+hcp);
  }return a;
 });
 const result=values.filter(target=>{
  let best=-Infinity;
  for(let c=constraints.lengths.C;c<=13;c++)for(let d=constraints.lengths.D;d<=13-c;d++)for(let h=constraints.lengths.H;h<=13-c-d;h++){
   const sp=13-c-d-h;if(sp<constraints.lengths.S)continue;const ns=[c,d,h,sp];
   if(constraints.balanced&&!['4,3,3,3','4,4,3,2','5,3,3,2'].includes(ns.slice().sort((x,y)=>y-x).join(',')))continue;
   for(let k0=0;k0<=target;k0++)for(let k1=0;k1<=target-k0;k1++)for(let k2=0;k2<=target-k0-k1;k2++){
    const ks=[k0,k1,k2,target-k0-k1-k2],score=ns.reduce((sum,n,i)=>sum+maxima[i][n][ks[i]],0);if(score>best)best=score;
   }
  }return best>=constraints.minHcp;
 });return result.length?result:values;
}
function classicProjections(call,own,counts,history,askIndex){
 const aceCounts=new Set();for(const n of counts){if(n<=4-own.aces)aceCounts.add(n);if(!own.trumpKing&&n>=1&&n-1<=4-own.aces)aceCounts.add(n-1);}
 return [...new Set([...aceCounts].map(n=>['5C','5D','5H'][n%3]))].map(classic=>history.map((e,i)=>i===askIndex+2?{seat:e.seat,call:classic}:e));
}
function queenAsk(trump,response){
 if(!['5C','5D'].includes(response))return null;const call=responses[responses.indexOf(response)+1];return rank(call)<rank('5'+trump)?call:null;
}
function kingReply(trump,sideKings){
 const s=[...suits].find(x=>x!==trump&&sideKings.includes(x)&&rank('6'+x)<rank('6'+trump));return '6'+(s||trump);
}
function context(dealer,history,actor){
 if(!validHistory(dealer,history)||actor!==seats[(seats.indexOf(dealer)+history.length)%4])return null;
 const first=history.findIndex(e=>e.call!=='PASS');if(first<0||first>3)return null;
 const h=history.slice(first);if(h.length%2!==0||h.some((e,i)=>i%2===1&&e.call!=='PASS'))return null;
 const own=h.filter((_,i)=>i%2===0),a=own.findIndex(e=>e.call==='4NT'),before=a<0?own:own.slice(0,a);
 if(before.some(e=>rank(e.call)<0))return null;const trump=agreedTrump(before);if(!trump)return null;
 if(a<0)return {stage:'ask',trump,own,first};
 const tail=own.slice(a+1),asker=own[a].seat,askIndex=first+2*a,common={trump,askIndex,asker};
 if(tail.length===0)return {...common,stage:'answer'};
 const response=tail[0].call;if(!responses.includes(response))return null;
 const b={...common,response},q=queenAsk(trump,response);
 if(tail.length===1)return {...b,stage:'continue'};
 const request=tail[1].call,terminal=r=>['5'+trump,'6'+trump,'7'+trump,'6NT','7NT'].includes(r);
 if(terminal(request))return tail.length===2?{...b,stage:'final'}:null;
 if(q&&request===q){
  if(tail.length===2)return {...b,stage:'queen-answer'};
  if(!['5'+trump,'6'+trump].includes(tail[2].call))return null;
  return tail.length===3?{...b,stage:'queen-continue'}:null;
 }
 if(request==='5NT'){
  if(tail.length===2)return {...b,stage:'kings-answer'};
  const reply=tail[2].call;if(!/^6[CDHS]$/.test(reply)||rank(reply)>rank('6'+trump))return null;
  if(tail.length===3)return {...b,stage:'kings-continue',reply};
  return tail.length===4&&terminal(tail[3].call)?{...b,stage:'final'}:null;
 }return null;
}
function signoff(trump,last,h,actor){if(last==='5'+trump||last==='6'+trump)return 'PASS';return legal(h,'5'+trump,actor)?'5'+trump:'6'+trump;}
function askSafe(f,trump){
 if(f.keys===0||f.length<('HS'.includes(trump)?3:4))return false;
 for(let n=0;n<=5-f.keys;n++)for(const q of f.queen?[false]:[false,true]){
  const call=encode({keys:n,queen:q}),min=Math.min(...possibilities(call,f))+f.keys;if(rank(call)>rank('5'+trump)&&min<4)return false;
 }return true;
}
const marker=s=>PREFIX+s;
const ret=(kind,call,c,h,a)=>legal(h,call,a)?{call,reason:kind,trump:c.trump,explanation:marker(kind)}:null;
function decide({dealer,history,actor,hand,networkCall,shadowNetwork}){
 const c=context(dealer,history,actor);if(!c)return null;const f=facts(hand,c.trump);if(!f)return null;
 const t=c.trump,last=history.at(-2)?.call;let call,kind;
 switch(c.stage){
 case 'ask':
  if(networkCall!=='4NT')return null;
  if(askSafe(f,t)){call='4NT';kind='question';}
  else {const game=('HS'.includes(t)?'4':'5')+t;call=last===game?'PASS':legal(history,game,actor)?game:legal(history,'5'+t,actor)?'5'+t:'PASS';kind='arrêt prudent';}
  break;
 case 'answer':call=encode(f);kind='réponse';break;
 case 'continue':{
  const possible=provenPossibilities(c.response,f,t,hand,history.slice(0,c.askIndex),actor),min=possible.length?Math.min(...possible)+f.keys:0;
  const queen=f.queen||c.response==='5S',stop=signoff(t,last,history,actor);
  if(min<4){call=stop;kind='arrêt';break;}
  if(!queen&&min<5){
   const q=queenAsk(t,c.response);if(q&&legal(history,q,actor)){call=q;kind='question Dame';break;}
   if(stop!=='6'+t){
    const votes=typeof shadowNetwork==='function'?classicProjections(c.response,f,possible,history,c.askIndex).filter(p=>validHistory(dealer,p)).map(p=>shadowNetwork(p)):[];
    if(!votes.length||!votes.every(v=>/^[67](?:NT|[CDHS])$/.test(v||'')||v==='5NT')){call=stop;kind='arrêt';break;}
   }
  }
  if(min===5&&queen&&possible.length===1&&typeof shadowNetwork==='function'){
   const a=possible[0]-Number(!f.trumpKing),classic=['5C','5D','5H'][a%3];
   if(a>=0&&a<=4){
    const projection=history.map((e,i)=>i===c.askIndex+2?{seat:e.seat,call:classic}:e);
    if(validHistory(dealer,projection)){
     const choice=shadowNetwork(projection);
     if(choice==='6NT'){call='6NT';kind='arrêt';break;}
     if(/^7/.test(choice||'')&&f.sideKings.length===3){call='7'+t;kind='arrêt';break;}
     if((choice==='5NT'||/^7/.test(choice||''))&&legal(history,'5NT',actor)){call='5NT';kind='question Rois';break;}
    }
   }
  }call='6'+t;kind='arrêt';break;
 }
 case 'queen-answer':call=(f.queen?'6':'5')+t;kind='réponse Dame';break;
 case 'queen-continue':call='PASS';kind='arrêt';break;
 case 'kings-answer':call=kingReply(t,f.sideKings);kind='réponse Rois';break;
 case 'kings-continue':{
  const possible=provenPossibilities(c.response,f,t,hand,history.slice(0,c.askIndex),actor),all=possible.length===1&&possible[0]+f.keys===5,queen=f.queen||c.response==='5S',kings=new Set(f.sideKings);
  if(c.reply!=='6'+t)kings.add(c.reply[1]);
  if(all&&queen&&kings.size===3&&typeof shadowNetwork==='function'){
   const a=possible[0]-Number(!f.trumpKing),classic=['5C','5D','5H'][a%3],classicKings=['6C','6D','6H','6S','6NT'][3-f.sideKings.length+Number(!f.trumpKing)];
   const projection=history.map((e,i)=>i===c.askIndex+2?{seat:e.seat,call:classic}:i===c.askIndex+6?{seat:e.seat,call:classicKings}:e);
   if(validHistory(dealer,projection)&&/^7/.test(shadowNetwork(projection)||'')){call='7'+t;kind='arrêt';break;}
  }call=last==='6'+t?'PASS':'6'+t;kind='arrêt';break;
 }
 case 'final':call='PASS';kind='arrêt';break;
 default:return null;
 }return ret(kind,call,c,history,actor);
}
function publicAlert(dealer,history,index){
 if(!Array.isArray(history)||!Number.isInteger(index)||index<0||index>=history.length)return null;
 const target=history[index];if(!validHistory(dealer,history.slice(0,index+1)))return null;const c=context(dealer,history.slice(0,index),target.seat);if(!c)return null;
 const expectedHuman=target.explanation==null&&c.stage==='answer'&&history[c.askIndex]?.explanation===marker('question');
 const kind=expectedHuman?'réponse':['question','réponse','question Dame','réponse Dame','question Rois','réponse Rois'].find(x=>target.explanation===marker(x));if(!kind)return null;
 const t=c.trump,s=symbols[t],description='Atout '+names[t]+' ('+s+'). ',a=(title,text)=>({title,text:description+text});
 if(kind==='question'&&c.stage==='ask'&&target.call==='4NT')return a('Blackwood 5 clés — 30-41','Interrogation sur les quatre As et le Roi d’atout. Sans intervention : 5♣ = 0 ou 3 clés ; 5♦ = 1 ou 4 ; 5♥ = 2 ou 5 sans la Dame d’atout ; 5♠ = 2 ou 5 avec la Dame d’atout.');
 if(kind==='réponse'&&c.stage==='answer'&&responses.includes(target.call)){
  const txt={'5C':'0 ou 3 clés.','5D':'1 ou 4 clés.','5H':'2 ou 5 clés, sans la Dame d’atout.','5S':'2 ou 5 clés, avec la Dame d’atout.'}[target.call];
  return a('Réponse Blackwood 5 clés — 30-41',(expectedHuman?'Sens convenu de l’enchère : ':'')+txt+' Le Roi d’atout compte comme une clé.');
 }
 if(kind==='question Dame'&&c.stage==='continue'&&target.call===queenAsk(t,c.response))return a('Question à la Dame d’atout','5'+s+' = sans la Dame ; 6'+s+' = avec la Dame.');
 if(kind==='réponse Dame'&&c.stage==='queen-answer'&&[5+t,6+t].includes(target.call))return a('Réponse à la question Dame',target.call[0]==='5'?'Sans la Dame d’atout.':'Avec la Dame d’atout.');
 if(kind==='question Rois'&&c.stage==='continue'&&target.call==='5NT')return a('5SA — question aux Rois latéraux','Toutes les clés et la Dame d’atout sont annoncées. Le répondant nomme son Roi latéral le moins cher au-dessous de six atouts, ou revient à six atouts.');
 if(kind==='réponse Rois'&&c.stage==='kings-answer'&&/^6[CDHS]$/.test(target.call)&&rank(target.call)<=rank('6'+t))return a('Réponse aux Rois latéraux',target.call==='6'+t?'Aucun Roi latéral annonçable économiquement au-dessous de six atouts.':'Roi de '+names[target.call[1]]+'.');
 return null;
}
root.BrlSlKeycard=Object.freeze({VERSION,agreedTrump,context,facts,encode,possibilities,provenPossibilities,classicProjections,askSafe,queenAsk,kingReply,decide,publicAlert});
})(typeof window!=='undefined'?window:globalThis);
