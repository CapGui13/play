/* Experimental, not loaded by PLAY. A public-auction 30–41 adapter for BRL-SL.
   Scope deliberately restricted to the already measured uncontested major fit:
   1M – 3M – 4NT. All decisions use only the actor's own hand and public calls.
   A room-level version must be pinned before any release to avoid changing
   the meaning of historical/ongoing auctions. */
(function(root){
  'use strict';
  const seats='NESW', suits='CDHS';
  const responseCalls=['5C','5D','5H','5S'];
  function facts(hand,trump){
    const cards=[...suits].map(s=>String(hand?.[s]||'').toUpperCase());
    if(!['H','S'].includes(trump)||cards.join('').length!==13||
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
  function context(dealer,history,actor){
    if(!seats.includes(dealer)||!seats.includes(actor)||dealer.length!==1||actor.length!==1||!Array.isArray(history))return null;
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
    const h=prefix.slice(first),s=h.map(e=>e.call).join(' ');
    const m=/^1([HS]) PASS 3\1 PASS(?: 4NT PASS(?: (5[CDHS]) PASS)?)?$/.exec(s);
    if(!m)return null;
    return {trump:m[1],stage:h.length===4?'ask':h.length===6?'answer':'continue',response:m[2]};
  }
  function decide({dealer,history,actor,hand,networkCall}){
    const c=context(dealer,history,actor);if(!c)return null;
    const f=facts(hand,c.trump);if(!f)return null;
    let call,reason;
    if(c.stage==='ask'){
      // In an uncontested heart fit 5S (2 keys + queen) obliges a six-level
      // contract. Do not initiate RKCB with fewer than two own keys, where
      // that answer could leave two keys missing. Here 4M is always legal.
      if(networkCall!=='4NT'||f.keys>=2)return null;
      call='4'+c.trump;reason='prevent-unsafe-ask';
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
      if(min>=4&&queen){call='6'+c.trump;reason='small-slam-minimum-keys-and-queen';}
      else {call=signoff;reason='conservative-signoff';}
      if(!root.isCallLegal(history,call,actor))return {blocked:true,reason:'no-safe-signoff'};
    }
    if(!root.isCallLegal(history,call,actor))return {blocked:true,reason:'illegal-adapter-call'};
    return {call,reason,trump:c.trump};
  }
  root.BrlKeycardExperiment=Object.freeze({facts,encode,decode,context,decide});
})(typeof window!=='undefined'?window:globalThis);
