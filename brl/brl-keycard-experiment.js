/* Experimental, not loaded by PLAY. A public-auction 30–41 adapter for BRL-SL.
   Scope deliberately restricted to publicly identifiable, uncontested fits.
   Candidate remains research-only; broader fit and continuation require evidence. All decisions use only the actor's own hand and public calls.
   A room-level version must be pinned before any release to avoid changing
   the meaning of historical/ongoing auctions. */
(function(root){
  'use strict';
  const seats='NESW', suits='CDHS';
  const responseCalls=['5C','5D','5H','5S'];
  const kingAnswers=['6C','6D','6H','6S'];
  const kingCount=(hand,trump)=>[...suits].filter(s=>s!==trump&&String(hand[s]||'').includes('K')).length;
  function facts(hand,trump){
    const cards=[...suits].map(s=>String(hand?.[s]||'').toUpperCase());
    if(!suits.includes(trump)||trump.length!==1||cards.join('').length!==13||
      cards.some(s=>!/^[2-9TJQKA]*$/.test(s)||new Set(s).size!==s.length))return null;
    const keys=cards.filter(s=>s.includes('A')).length+Number(cards[suits.indexOf(trump)].includes('K'));
    return {keys,queen:cards[suits.indexOf(trump)].includes('Q')};
  }
  function encode(f){
    if(f.keys===0||f.keys===3)return '5C';
    if(f.keys===1||f.keys===4)return '5D';
    return f.queen?'5S':'5H';
  }
  function decode(call,own){
    const choices={'5C':[0,3],'5D':[1,4],'5H':[2,5],'5S':[2,5]}[call];
    if(!choices||call==='5S'&&own.queen)return [];
    return choices.filter(n=>n+own.keys<=5);
  }
  // Recognise a public natural agreement, not merely the last named suit.
  // Only auctions without opposition action; no suit inference from actual hands.
  // An explicit natural raise promises a fit; subsequent four-level cues do not
  // create a new fit. Quantitative NT sequences and artificial openings stay out.
  function agreedTrump(our){
    if(our.length<2)return null;
    const opening=our[0].call,last=our.at(-1).call;
    if(!/^1[CDHS]$/.test(opening)&&!['1NT','2NT'].includes(opening))return null;
    if(/NT$/.test(last))return null;
    const seen={},claims=new Set();let lastFit=null;
    for(let i=0;i<our.length;i++){
      const e=our[i],m=/^([1-4])([CDHS])$/.exec(e.call);
      if(!m){
        if(/NT$/.test(e.call)){if(claims.size)return null; if(i>0)return null;}
        continue;
      }
      const [,lev,suit]=m,level=Number(lev);
      // A jump response to a minor can be artificial; do not infer a major fit.
      if(i===1&&/^1[CDHS]$/.test(opening)&&suit!==opening[1]&&level>Number(opening[0])+Number(suits.indexOf(suit)<=suits.indexOf(opening[1]))&&'HS'.includes(suit))return null;
      // Strong 2C and the 2D wait are not natural. Natural 2H/2S
      // responses can be raised explicitly. Stayman/transfer/artificial
      // responses below 3 after NT are likewise not fit promises.
      if(opening==='2C'&&i<2)continue;
      if(/NT$/.test(opening)&&i===1&&level<3)continue;
      const previous=our[i-1],prior=seen[suit],partnerNamed=prior&&prior.seat!==e.seat;
      if(partnerNamed&&level>=2){
        const direct=previous===prior;
        if(!claims.size&&(direct||level>=3)){
          if('HS'.includes(suit)||level>=3&&!/NT$/.test(opening)){claims.add(suit);lastFit={suit,i};}
        }else if(claims.size&&suit!==lastFit.suit){
          if(level===4){claims.add(suit);}
          else if(direct){claims.add(suit);lastFit={suit,i};}else return null;
        }else if(claims.has(suit)){lastFit={suit,i};}
      }
      seen[suit]=e;
    }
    if(claims.size){
      // A later unequivocal return to a named fit resolves two natural fits.
      // Otherwise do not guess which one the Blackwood targets.
      if(claims.size>1)return null;
      const f=lastFit;
      if(our.length-1>f.i&&last[1]!==f.suit&&Number(last[0])<4)return null;
      return f.suit;
    }
    // No implicit fit inferred from a single player's major game bid.
    return null;
  }
  function context(dealer,history,actor){
    if(typeof dealer!=='string'||typeof actor!=='string'||!seats.includes(dealer)||!seats.includes(actor)||dealer.length!==1||actor.length!==1||!Array.isArray(history))return null;
    if(actor!==seats[(seats.indexOf(dealer)+history.length)%4])return null;
    if(typeof root.isCallLegal!=='function')return null;
    const prefix=[];
    for(const e of history){
      if(!e||!(/^(PASS|X|XX|[1-7](C|D|H|S|NT))$/.test(e.call))||e.seat!==seats[(seats.indexOf(dealer)+prefix.length)%4]||
        !root.isCallLegal(prefix,e.call,e.seat))return null;
      prefix.push(e);
    }
    const first=prefix.findIndex(e=>e.call!=='PASS');
    if(first<0||first>3)return null;
    const h=prefix.slice(first);
    // Opponents must have passed throughout and neither partner passed before ask.
    if(h.length%2!==0||h.some((e,i)=>i%2===1&&e.call!=='PASS'))return null;
    const our=h.filter((_,i)=>i%2===0);
    if(our.some(e=>['PASS','X','XX'].includes(e.call)))return null;
    const ask=our.findIndex(e=>e.call==='4NT');
    const before=ask<0?our:our.slice(0,ask);
    if(before.some(e=>!/^([1-4])(C|D|H|S|NT)$/.test(e.call)||e.call==='4NT'))return null;
    const trump=agreedTrump(before);
    if(!trump)return null;
    if(ask<0)return {trump,stage:'ask',response:null};
    if(our.length===ask+1)return {trump,stage:'answer',response:null};
    if(our.length===ask+2&&responseCalls.includes(our.at(-1).call))return {trump,stage:'continue',response:our.at(-1).call};
    return null;
  }
  function decide({dealer,history,actor,hand,networkCall}){
    const c=context(dealer,history,actor);if(!c)return null;
    const f=facts(hand,c.trump);if(!f)return null;
    let call,reason;
    if(c.stage==='ask'){
      // In an uncontested heart fit 5S (2 keys + queen) obliges a six-level
      // contract. Do not initiate RKCB with fewer than two own keys, where
      // that answer could leave two keys missing. Here 4M is always legal.
      const required=c.trump==='C'?3:c.trump==='D'?2:c.trump==='H'&&!f.queen?2:0;
      if(networkCall!=='4NT'||f.keys>=required)return null;
      const game=('HS'.includes(c.trump)?'4':'5')+c.trump;
      const last=history.at(-2)?.call;
      call=last===game?'PASS':root.isCallLegal(history,game,actor)?game:'5'+c.trump;reason='prevent-unsafe-ask';
    }else if(c.stage==='answer'){
      call=encode(f);reason='keycard-answer';
    }else{
      const counts=decode(c.response,f);if(!counts.length)return {blocked:true,reason:'inconsistent-keycard-response'};
      const min=Math.min(...counts)+f.keys;
      const queen=f.queen||c.response==='5S';
      // A low interpretation is deliberately conservative; ambiguity never
      // grants extra keys. No artificial queen ask or grand slam in this pilot.
      const last=c.response;
      const signoff=last==='5'+c.trump?'PASS':'5'+c.trump;
      if(min>=4&&(queen||min===5||!root.isCallLegal(history,signoff,actor))){call='6'+c.trump;reason='small-slam-minimum-keys';}
      else {call=signoff;reason='conservative-signoff';}
      if(!root.isCallLegal(history,call,actor))return {blocked:true,reason:'no-safe-signoff'};
    }
    if(!root.isCallLegal(history,call,actor))return {blocked:true,reason:'illegal-adapter-call'};
    return {call,reason,trump:c.trump};
  }
  // Research continuation, only after the same certified public fit as the base.
  // Artificial queen request is restricted to a free step below five of trumps,
  // so a negative reply never forces the six level.
  function queenAsk(trump,response){
    const index=responseCalls.indexOf(response),n=responseCalls[index+1];
    return index>=0&&n&&suits.indexOf(n[1])<suits.indexOf(trump)?n:null;
  }
  function extendedContext(dealer,history,actor){
    const i=history.findIndex(x=>x.call==='4NT'),asker=history[i]?.seat;
    if(i<0||history.length<i+6||actor!==seats[(seats.indexOf(dealer)+history.length)%4])return null;
    const c=context(dealer,history.slice(0,i+4),asker);
    if(!c||c.stage!=='continue'||!('HS'.includes(c.trump)))return null;
    const tail=history.slice(i+4),request=tail[0]?.call;
    if(tail.length!==2&&tail.length!==4)return null;
    if(tail.some((e,j)=>e.seat!==seats[(seats.indexOf(dealer)+i+4+j)%4]||
      !root.isCallLegal(history.slice(0,i+4+j),e.call,e.seat)||j%2===1&&e.call!=='PASS'))return null;
    const mode=request==='5NT'?'kings':request===queenAsk(c.trump,c.response)?'queen':null;
    if(!mode)return null;
    if(tail.length===4){
      const reply=tail[2].call;
      if(mode==='kings'&&!kingAnswers.includes(reply)||mode==='queen'&&!['5'+c.trump,'6'+c.trump].includes(reply))return null;
      return {...c,stage:mode+'-continue',askIndex:i,reply};
    }
    return {...c,stage:mode+'-answer',askIndex:i};
  }
  function extended({dealer,history,actor,hand,networkCall,shadowNetwork}){
    const c=extendedContext(dealer,history,actor);
    if(c){
      const f=facts(hand,c.trump);if(!f)return null;
      let call,reason;
      if(c.stage==='queen-answer'){call=(f.queen?'6':'5')+c.trump;reason='queen-answer';}
      else if(c.stage==='queen-continue'){
        call='PASS';reason='queen-reply-final';
      }else if(c.stage==='kings-answer'){
        call=kingAnswers[kingCount(hand,c.trump)];reason='outside-kings-count';
      }else{
        const count=kingAnswers.indexOf(c.reply);
        const possible=decode(c.response,f),min=Math.min(...possible)+f.keys;
        const queen=f.queen||c.response==='5S';
        if(min!==5||!queen||count<0||count+kingCount(hand,c.trump)>3)return {blocked:true,reason:'invalid-grand-sequence'};
        const partnerHasTrumpKing=!hand[c.trump].includes('K');
        const aces=possible[0]-Number(partnerHasTrumpKing);
        const aceAnswer=['5C','5D','5H'][aces%3],classicKings=['6C','6D','6H','6S','6NT'][count+Number(partnerHasTrumpKing)];
        const projected=history.map((e,j)=>j===c.askIndex+2?{...e,call:aceAnswer}:j===c.askIndex+6?{...e,call:classicKings}:e);
        const legalProjection=projected.every((e,j)=>root.isCallLegal(projected.slice(0,j),e.call,e.seat));
        const judgement=typeof shadowNetwork==='function'&&legalProjection?shadowNetwork(projected):null;
        call=/^7/.test(judgement||'')?'7'+c.trump:c.reply==='6'+c.trump?'PASS':'6'+c.trump;
        reason=call[0]==='7'?'all-keys-queen-outside-kings-neural-grand':'kings-small-slam';
      }
      if(!root.isCallLegal(history,call,actor))return {blocked:true,reason:'illegal-extended-call'};
      return {call,reason,trump:c.trump};
    }
    const base=context(dealer,history,actor);
    if(!base||base.stage!=='continue'||!('HS'.includes(base.trump)))return null;
    const f=facts(hand,base.trump);if(!f)return null;
    const possible=decode(base.response,f),min=Math.min(...possible)+f.keys;
    if(!possible.length||min<4)return null;
    const queen=f.queen||base.response==='5S';
    const ask=queenAsk(base.trump,base.response);
    if(!queen&&ask&&root.isCallLegal(history,ask,actor))return {call:ask,reason:'safe-queen-question'};
    if(min!==5||!queen||base.trump==='H'&&kingCount(hand,base.trump)===0)return null;
    const aces=possible[0]-Number(!hand[base.trump].includes('K')),aceAnswer=['5C','5D','5H'][aces%3];
    const projected=history.map((e,j)=>j===history.length-2?{...e,call:aceAnswer}:e);
    const judgement=typeof shadowNetwork==='function'?shadowNetwork(projected):networkCall;
    if(judgement==='5NT'||/^7/.test(judgement||'')){
      if(root.isCallLegal(history,'5NT',actor))return {call:'5NT',reason:'all-five-queen-king-question'};
    }
    return null;
  }
  // The chosen signoff is terminal in this experimental convention. The native
  // model must not reinterpret a five-of-trump conclusion as another question.
  function finalSignoff(dealer,history,actor){
    const i=history.findIndex(x=>x.call==='4NT'),asker=history[i]?.seat;
    if(i<0||actor!==seats[(seats.indexOf(dealer)+history.length)%4])return null;
    const c=context(dealer,history.slice(0,i+4),asker);if(!c||c.stage!=='continue')return null;
    const tail=history.slice(i+4);
    if(tail.length!==2&&tail.length!==6)return null;
    if(tail.some((e,j)=>e.seat!==seats[(seats.indexOf(dealer)+i+4+j)%4]||
      !root.isCallLegal(history.slice(0,i+4+j),e.call,e.seat)||j%2===1&&e.call!=='PASS'))return null;
    const call=tail.at(-2).call;
    if(tail.length===6&&(tail[0].call!=='5NT'||!kingAnswers.includes(tail[2].call)))return null;
    if(tail.length===2&&!['5','6','7'].some(level=>call===level+c.trump))return null;
    if(tail.length===6&&!['6','7'].some(level=>call===level+c.trump))return null;
    return root.isCallLegal(history,'PASS',actor)?{call:'PASS',reason:'honor-terminal-signoff',trump:c.trump}:null;
  }
  root.BrlKeycardExperiment=Object.freeze({facts,encode,decode,context,decide,extendedContext,extended,queenAsk,kingCount,finalSignoff});
})(typeof window!=='undefined'?window:globalThis);
