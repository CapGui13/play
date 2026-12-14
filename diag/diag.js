'use strict';
const tbody=document.getElementById('entries'),status=document.getElementById('status');
const labels={begin:'Sans réponse enregistrée',ok:'OK','http-error':'Erreur HTTP',error:'Erreur réseau',timeout:'Délai dépassé',aborted:'Annulé',milestone:'Étape'};
function refreshTrace(){
 const entries=getPlayNetworkTrace(),done=new Set(entries.filter(x=>x.phase!=='begin'&&x.id).map(x=>x.id));
 tbody.replaceChildren();
 for(const e of entries.slice().reverse()){
  if(e.phase==='begin'&&done.has(e.id))continue;
  const row=tbody.insertRow();
  for(const v of [new Date(e.at).toLocaleTimeString('fr-FR'),e.label,(labels[e.phase]||e.phase)+(e.status?' · '+e.status:''),Number.isFinite(e.ms)?(e.ms/1000).toFixed(2)+' s':'—'])row.insertCell().textContent=v;
  if(['timeout','error','http-error','aborted'].includes(e.phase))row.className='bad';
 }
 status.textContent=entries.length?entries.length+' événements conservés sur cet appareil.':'Aucune trace enregistrée. Utilise PLAY, puis reviens ici.';
}
document.getElementById('refresh').addEventListener('click',refreshTrace);
document.getElementById('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(JSON.stringify(getPlayNetworkTrace(),null,2));status.textContent='Diagnostic copié.';}catch(_){status.textContent='Copie impossible dans ce navigateur.';}});
document.getElementById('clear').addEventListener('click',()=>{if(confirm('Effacer les traces locales ?')){clearPlayNetworkTrace();refreshTrace();}});
window.addEventListener('storage',refreshTrace);refreshTrace();