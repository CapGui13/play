'use strict';
const kinds={peerjs:'PeerJS / CDN',signaling:'Signalisation',webrtc:'WebRTC / ICE',turn:'TURN',pusher:'Pusher',save:'Sauvegardes',cloud:'Cloud / Redis',loading:'Chargements',javascript:'JavaScript','timer-gap':'Interruption du compteur',interrupted:'Création interrompue'};
const reasons={timeout:'Délai dépassé',error:'Erreur','http-error':'Erreur HTTP',unavailable:'Indisponible',interrupted:'Interruption',fallback:'Solution de secours'};
const el=id=>document.getElementById(id);
let rows=[],generation=0;
function node(tag,text){const e=document.createElement(tag);e.textContent=text;return e}
for(const [v,label] of Object.entries(kinds)){const o=node('option',label);o.value=v;el('kind').append(o)}
const fmt=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',dateStyle:'short',timeStyle:'short'});
function render(){
    const list=rows.filter(r=>!el('kind').value||el('kind').value===r.kind);
    const sum=list.reduce((n,r)=>n+r.count,0),totals=new Map();
    for(const r of list)totals.set(r.kind,(totals.get(r.kind)||0)+r.count);
    el('metrics').replaceChildren(...[['Signalements',sum],...[...totals].sort((a,b)=>b[1]-a[1]).map(([k,n])=>[kinds[k],n])].map(([label,n])=>{const d=node('div','');d.className='metric';d.append(node('small',label),node('strong',n));return d}));
    el('rows').replaceChildren(...list.map(r=>{const tr=node('tr','');for(const v of [fmt.format(new Date(r.hour)),kinds[r.kind],reasons[r.reason],r.count])tr.append(node('td',v));tr.lastChild.className='num';return tr}));
    if(!list.length){const tr=node('tr',''),td=node('td','Aucun signalement enregistré pour cette sélection.');td.colSpan=4;tr.append(td);el('rows').append(tr)}
}
async function load(){
    const run=++generation;el('refresh').disabled=true;el('status').textContent='Chargement…';
    try{const r=await fetch('https://api-gen-beta.vercel.app/api/play-incidents?days='+el('days').value,{cache:'no-store',credentials:'omit'});
    if(!r.ok)throw Error('Service indisponible ou pas encore déployé.');const data=await r.json();if(run!==generation)return;
    rows=data.rows.filter(r=>Object.hasOwn(kinds,r.kind)&&Object.hasOwn(reasons,r.reason)&&Number.isFinite(r.hour)&&Number.isSafeInteger(r.count)&&r.count>0);
    render();el('status').textContent='Dernière actualisation : '+fmt.format(new Date());
    }catch(e){if(run===generation)el('status').textContent=e.message;}finally{if(run===generation)el('refresh').disabled=false}
}
el('refresh').addEventListener('click',load);el('days').addEventListener('change',load);el('kind').addEventListener('change',render);load();
