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
