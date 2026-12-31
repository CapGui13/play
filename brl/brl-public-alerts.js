/* BRL-RL public-only explanatory hints. No hand, model logits, or private
   partner observation is ever consulted. The model is probabilistic, not a
   symbolic convention engine; empirical interpretations stay explicitly probable. */
(function(root){
  'use strict';
  const SEATS=['N','E','S','W'], CALL=/^(?:PASS|X|XX|[1-7](?:NT|[CDHS]))$/;
  function isBrlRlExplanation(value){
    return typeof value==='string' && /^BRL-RL · choix réseau (?:100|[1-9]?[0-9])%(?: · garde-fou cohérence)?$/.test(value);
  }
  function publicAlert(dealer, history, index){
    if (!Array.isArray(history)||!SEATS.includes(dealer)||!Number.isInteger(index)||index<0||index>=history.length||index>=47||typeof root.isCallLegal!=='function')return null;
    const target=history[index];
    if(!isBrlRlExplanation(target?.explanation)||!/^([1-7])(?:NT|[CDHS])$/.test(target.call||''))return null;
    const a=[];
    for(let i=0;i<=index;i++){
      const e=history[i];
      if(!e||typeof e.call!=='string'||!CALL.test(e.call)||e.seat!==SEATS[(SEATS.indexOf(dealer)+i)%4]||!root.isCallLegal(a,e.call,e.seat))return null;
      a.push({seat:e.seat,call:e.call});
    }
    const b=a.map((e,at)=>({...e,at})).filter(e=>e.call!=='PASS');
    if(b.length===1 && target.call==='2C'){
      return {title:'2♣ fort — BRL-RL',text:'Garde-fou public du moteur : ouverture forte, au moins 20 points H. Le modèle ne définit pas un accord fixe sur le caractère artificiel du trèfle ni les réponses.'};
    }
    // Only the directly uncontested 1NT opening and immediate partner response.
    // No balancing seat, passed-hand extrapolation, doubles, intervention,
    // reply to a transfer, or human explanation masquerading as a model hint.
    if(b.length!==2||b[0].at!==0||b[0].call!=='1NT'||index!==2||a[1].call!=='PASS')return null;
    const note='Lecture probable du BRL-RL, établie sur les réponses de ce modèle ; ce n’est pas un accord de système garanti.';
    const hints={
      '2C':['Stayman probable','Souvent une recherche de majeure quatrième, mais d’autres objectifs sont possibles.'],
      '2D':['Texas cœur probable','Demande vraisemblable de nommer les cœurs ; la longueur exacte n’est pas garantie.'],
      '2H':['Texas pique probable','Demande vraisemblable de nommer les piques ; la longueur exacte n’est pas garantie.'],
      '2S':['Relais mineur probable','Demande vraisemblable de nommer 3♣ ; la mineure recherchée n’est pas déterminée.']
    };
    const h=hints[target.call];return h?{title:h[0],text:h[1]+' '+note}:null;
  }
  root.BrlRlPublicAlerts=Object.freeze({isBrlRlExplanation,publicAlert});
})(typeof window!=='undefined'?window:globalThis);

/* BRL-SL (WBridge5) is a different policy. Its alert scope and descriptions
   below were measured separately on the immutable SL weights, not inherited
   from the RL models or Creole. Public call prefix + exact model provenance. */
(function(root){
  'use strict';
  const SEATS=['N','E','S','W'], CALL=/^(?:PASS|X|XX|[1-7](?:NT|[CDHS]))$/;
  function isBrlSlExplanation(value){
    return typeof value==='string' && /^BRL-SL · choix réseau (?:100|[1-9]?[0-9])%(?: · garde-fou cohérence)?$/.test(value);
  }
  const qualifier='Comportement observé de BRL-SL (WBridge5) ; ce n’est pas un accord de système garanti.';
  const hint=(title,text)=>({title,text:text+' '+qualifier});
  function publicAlert(dealer,history,index){
    if(!Array.isArray(history)||!SEATS.includes(dealer)||!Number.isInteger(index)||index<0||index>=history.length||index>=47||typeof root.isCallLegal!=='function')return null;
    const convention=root.BrlSlKeycard?.publicAlert(dealer,history,index);
    if(convention)return convention;
    const target=history[index];
    if(!isBrlSlExplanation(target?.explanation)||!/^([1-7])(?:NT|[CDHS])$/.test(target.call||''))return null;
    const a=[];
    for(let i=0;i<=index;i++){
      const e=history[i];
      if(!e||typeof e.call!=='string'||!CALL.test(e.call)||e.seat!==SEATS[(SEATS.indexOf(dealer)+i)%4]||!root.isCallLegal(a,e.call,e.seat))return null;
      a.push({seat:e.seat,call:e.call});
    }
    const first=a.findIndex(e=>e.call!=='PASS');
    if(first<0||first>3)return null;
    const calls=a.slice(first).map(e=>e.call);
    const seq=calls.join(' ');
    if(seq==='2C')return hint('2♣ fort — BRL-SL','Le garde-fou exige au moins 20 points H ; ni la longueur à Trèfle ni le caractère forcing de manche ne sont garantis par le réseau.');
    if(seq==='2C PASS 2D')return hint('2♦ d’attente probable','Réponse souvent artificielle à l’ouverture forte ; aucune longueur Carreau fiable.');
    const replies={
      '2C':['Stayman probable','Recherche d’au moins une majeure quatrième.'],
      '2D':['Texas cœur probable','Demande de nommer les Cœurs ; cinq cartes ou plus observées.'],
      '2H':['Texas pique probable','Demande de nommer les Piques ; cinq cartes ou plus observées.'],
      '2S':['Relais mineur probable','Demande de nommer 3♣ ; la mineure recherchée n’est pas connue.']
    };
    if(calls.length===3&&calls[0]==='1NT'&&calls[1]==='PASS'&&replies[calls[2]])return hint(...replies[calls[2]]);
    if(calls.length===5&&calls[0]==='1NT'&&calls[1]==='PASS'&&calls[3]==='PASS'){
      const stay={
        '2D':['Réponse Stayman probable','Pas de majeure quatrième.'],
        '2H':['Réponse Stayman probable','Au moins quatre Cœurs, pas quatre Piques dans les tests.'],
        '2S':['Réponse Stayman probable','Au moins quatre Piques, pas quatre Cœurs dans les tests.'],
        '2NT':['Réponse Stayman probable','Quatre Cœurs et quatre Piques dans les tests.']
      };
      if(calls[2]==='2C'&&stay[calls[4]])return hint(...stay[calls[4]]);
      if(calls[2]==='2D'&&['2H','3H'].includes(calls[4]))return hint('Rectification Texas cœur probable','L’ouvreur nomme les Cœurs ; la force exacte du saut n’est pas garantie.');
      if(calls[2]==='2H'&&['2S','3S'].includes(calls[4]))return hint('Rectification Texas pique probable','L’ouvreur nomme les Piques ; la force exacte du saut n’est pas garantie.');
      if(calls[2]==='2S'&&calls[4]==='3C')return hint('Rectification du relais mineur probable','L’ouvreur nomme 3♣, sans promesse certaine de longueur naturelle.');
    }
    // Only the specific uncontested major fit tested for keycard semantics.
    // 4NT after 1NT, unclear fit, competition or other sequences stay silent.
    if(/^1([HS]) PASS 3\1 PASS 4NT$/.test(seq))return hint('Blackwood probable (aux As)','Dans cette séquence fittée, le modèle actuel compte les As, pas le Roi d’atout : 5♣ = 0 ou 3, 5♦ = 1 ou 4, 5♥ = 2 dans les tests.');
    if(/^1([HS]) PASS 3\1 PASS 4NT PASS 5[CDH]$/.test(seq)){
      const answer={'5C':'0 ou 3 As','5D':'1 ou 4 As','5H':'2 As'}[target.call];
      return hint('Réponse Blackwood probable',answer+' ; le Roi d’atout n’est pas compté dans le modèle actuel.');
    }
    return null;
  }
  root.BrlSlPublicAlerts=Object.freeze({isBrlSlExplanation,publicAlert});
})(typeof window!=='undefined'?window:globalThis);
