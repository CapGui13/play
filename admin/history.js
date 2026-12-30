'use strict';
const endpoint = 'https://api-gen-beta.vercel.app/api/play-history';
const byId=id=>document.getElementById(id);
const fmt=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',dateStyle:'short',timeStyle:'short'});
const dayFmt=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'});
const number=new Intl.NumberFormat('fr-FR');
let rows=[],loading=false,loaded=false,lastLoadedAt=null,loadState="loading";
// Remove any locally remembered credential from the previous private version.
try { localStorage.removeItem('play.history.adminKey.v1'); } catch { /* storage unavailable */ }
function node(tag,text,cls) {
    const e=document.createElement(tag); if (text!==undefined) e.textContent=String(text); if(cls)e.className=cls; return e;
}
const date=ts=>Number.isFinite(ts)&&ts>0?fmt.format(new Date(ts)):'Inconnue';
function day(ts) {
    if(!Number.isFinite(ts))return '';
    const p=Object.fromEntries(dayFmt.formatToParts(new Date(ts)).map(x=>[x.type,x.value]));
    return p.year+'-'+p.month+'-'+p.day;
}
const duration=r=>r.durationSegments?Math.round(r.durationMs/60000)+' min':'—';
const count=(r,k)=>Number(r[k])||0;
function filtered() {
    const q=byId('search').value.trim().toLocaleLowerCase('fr');
    const from=byId('from').value,to=byId('to').value,mode=byId('mode').value,source=byId('source').value;
    return rows.filter(r=>{
        const d=day(r.lastSavedAt);
        return (!q||[r.code,...r.names].some(v=>String(v).toLocaleLowerCase('fr').includes(q))) &&
            (!from||d>=from)&&(!to||d<=to)&&(!mode||r.mode===mode)&&(!source||(source==='historical')===r.historical);
    });
}
function cell(tr,text,sub,cls) {
    const td=node('td',text,cls);
    if(sub)td.append(node('span',sub,'sub'));tr.append(td);return td;
}
function render() {
    if(!loaded)return;
    const list=filtered();
    const names=new Set(list.flatMap(r=>r.humanNames));
    const sum=k=>list.reduce((a,r)=>a+count(r,k),0);
    const cards=[
        ['Salles archivées',number.format(list.length)],
        ['Donnes commencées',number.format(sum('everStarted'))],
        ['Donnes terminées',number.format(sum('everCompleted'))],
        ['Pseudos assis distincts',number.format(names.size)],
        ['Annonces conservées',number.format(sum('calls'))],
        ['Activité estimée',sum('durationSegments')?number.format(Math.round(sum('durationMs')/60000))+' min':'—']
    ];
    byId('metrics').replaceChildren(...cards.map(([label,value])=>{
        const div=node('div',undefined,'metric');div.append(node('small',label),node('strong',value));return div;
    }));
    const history=byId('history-rows');history.replaceChildren();
    for(const r of list) {
        const tr=node('tr');
        cell(tr,r.code,(r.mode==='deferred'?'Différé':'Direct')+' · '+(r.historical?'Reconstituée':'Suivie'));
        cell(tr,date(r.firstSavedAt));
        cell(tr,date(r.lastSavedAt),'Activité : '+date(r.lastActivityAt));
        cell(tr,r.humanNames.join(', ')||'—',r.names.filter(n=>!r.humanNames.includes(n)).length?'Autres : '+r.names.filter(n=>!r.humanNames.includes(n)).join(', '):'');
        cell(tr,count(r,'everStarted')+' / '+count(r,'everCompleted'),'Chargées : '+count(r,'loaded')+' · en cours/terminées au dernier état : '+count(r,'started')+' / '+count(r,'completed'));
        cell(tr,number.format(count(r,'calls')),null,'num');cell(tr,duration(r),null,'num');history.append(tr);
    }
    if(!list.length){const tr=node('tr');const td=cell(tr,'Aucune salle pour ces critères.');td.colSpan=7;history.append(tr);}
    const players=new Map();
    for(const r of list)for(const name of new Set(r.humanNames)){
        const p=players.get(name)||{rooms:0,boards:0};p.rooms++;p.boards+=count(r,'everStarted');players.set(name,p);
    }
    byId('player-rows').replaceChildren(...[...players].sort((a,b)=>b[1].boards-a[1].boards||a[0].localeCompare(b[0],'fr')).map(([name,p])=>{
        const tr=node('tr');cell(tr,name);cell(tr,number.format(p.rooms));cell(tr,number.format(p.boards));return tr;
    }));
    const now=Math.floor(Date.now()/86400000);
    const values=Array.from({length:14},(_,i)=>{const d=now-13+i;return [d,list.reduce((a,r)=>a+(Number(r.days?.[String(d)]?.started)||0),0)];});
    const max=Math.max(1,...values.map(x=>x[1]));
    byId('chart').replaceChildren(...values.map(([d,v])=>{
        const row=node('div',undefined,'barrow'),bar=node('div',undefined,'bar'),fill=node('span');
        fill.style.width=(100*v/max)+'%';bar.append(fill);
        row.append(node('span',new Intl.DateTimeFormat('fr-FR',{timeZone:'UTC',day:'2-digit',month:'2-digit'}).format(new Date(d*86400000))),bar,node('span',number.format(v)));return row;
    }));
    if(loadState==='ready') setStatus(number.format(list.length)+' salle(s) affichée(s) sur '+number.format(rows.length)+' chargée(s).','ready');
}
const RETRY_DELAY=[1200,3000];
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function setStatus(message,state) {
    loadState=state;
    const status=byId('loaded-status');
    status.textContent=message;
    status.dataset.state=state;
}
async function requestHistory(query,onRetry) {
    // Réessais bornés pour le seul historique. Pas de polling permanent, pas de
    // réessai sur 429/401/403 ou autre erreur définitive.
    for(let attempt=0;;attempt++){
        const controller=new AbortController();
        const timer=setTimeout(()=>controller.abort(),12000);
        let retry=false,error;
        try {
            const response=await fetch(endpoint+query,{cache:'no-store',credentials:'omit',signal:controller.signal});
            if(response.ok) {
                try { return await response.json(); }
                catch { retry=true; error=new Error('Réponse de l’historique incomplète.'); }
            } else {
                retry=[408,502,503,504].includes(response.status);
                error=new Error(response.status===429
                    ?'Limite temporaire du serveur atteinte. Réessaie plus tard.'
                    :response.status===401||response.status===403
                        ?'Accès à l’historique indisponible.'
                        :'Historique temporairement indisponible (HTTP '+response.status+').');
            }
        } catch {
            retry=true;error=new Error('Connexion à l’historique interrompue.');
        } finally { clearTimeout(timer); }
        if(!retry||attempt>=RETRY_DELAY.length||!navigator.onLine)throw error;
        onRetry?.(attempt+1);
        await sleep(RETRY_DELAY[attempt]);
    }
}
async function readAllPages() {
    const found=new Map();let offset=0,bootstrapDone=false;
    do{
        const data=await requestHistory('?offset='+offset,n=>setStatus('Connexion interrompue. Nouvelle tentative '+n+'/2…','loading'));
        if(!Array.isArray(data.rooms))throw new Error('Réponse de l’historique incomplète.');
        for(const r of data.rooms){
            if(!r||typeof r.id!=='string'||!Array.isArray(r.names)||!Array.isArray(r.humanNames))
                throw new Error('Réponse de l’historique incomplète.');
            found.set(r.id,r);
        }
        bootstrapDone=data.bootstrapDone===true;
        const next=data.nextOffset;
        if(next!==null&&(!Number.isSafeInteger(next)||next<=offset||next>100000))
            throw new Error('Pagination de l’historique invalide.');
        offset=next;
    }while(offset!==null);
    // Ne jamais remplacer les résultats par un lot partiel.
    return {rooms:[...found.values()],bootstrapDone};
}
function acceptHistory(result) {
    rows=result.rooms;loaded=true;lastLoadedAt=Date.now();
    byId('export').disabled=false;
    loadState='ready';render();
}
function showFailure(error) {
    const suffix=loaded?' Dernières données chargées à '+fmt.format(new Date(lastLoadedAt))+' (non actualisées).':' Clique sur Actualiser pour réessayer.';
    setStatus(error.message+suffix,loaded?'stale':'error');
    if(!loaded){
        const tr=node('tr'),td=cell(tr,'Historique indisponible pour le moment.');td.colSpan=7;
        byId('history-rows').replaceChildren(tr);
    }
}
async function bootstrap() {
    // Uniquement si la lecture a confirmé que la migration n’est pas finie.
    // Ne jamais faire concurrence à la lecture paginée.
    try{
        for(let i=0;i<80;i++){
            const result=await requestHistory('?bootstrap=1');
            if(result.done===true){
                byId('migration').textContent='Reprise des anciennes salles terminée.';
                return true;
            }
            byId('migration').textContent='Reprise des anciennes salles en cours…';
            await sleep(result.busy?3000:250);
        }
        byId('migration').textContent='Import partiel. Actualise pour reprendre.';
    }catch{
        byId('migration').textContent='Reprise des anciennes salles non vérifiée. Actualise pour réessayer.';
    }
    return false;
}
async function loadHistory() {
    if(loading)return;
    loading=true;byId('refresh-history').disabled=true;
    byId('dashboard').setAttribute('aria-busy','true');
    setStatus('Chargement de l’historique…','loading');
    try{
        const result=await readAllPages();
        acceptHistory(result);
        if(result.bootstrapDone){
            byId('migration').textContent='Reprise des anciennes salles terminée.';
        }else{
            byId('migration').textContent='Reprise des anciennes salles en cours…';
            if(await bootstrap()){
                setStatus('Actualisation des salles importées…','loading');
                acceptHistory(await readAllPages());
            }
        }
    }catch(error){
        if(!loaded)byId('migration').textContent='État de la reprise non vérifié.';
        showFailure(error);
    }finally{
        loading=false;byId('refresh-history').disabled=false;byId('export').disabled=!loaded;
        byId('dashboard').setAttribute('aria-busy','false');
    }
}
byId('refresh-history').addEventListener('click',loadHistory);
for(const id of ['from','to','search','mode','source'])byId(id).addEventListener('input',render);
function csv(value) {
    let v=String(value??'');
    if(/^[\s]*[=+\-@\t\r]/.test(v))v="'"+v;
    return '"'+v.replace(/"/g,'""')+'"';
}
byId('export').addEventListener('click',()=>{
    if(!loaded)return;
    const header=['Salle','Source','Mode','Première sauvegarde (Paris)','Dernière sauvegarde (Paris)','Dernière activité (Paris)','Pseudos assis','Autres pseudos','Donnes chargées','Donnes commencées','Donnes terminées','Annonces conservées','Durée estimée (min)'];
    const values=filtered().map(r=>[r.code,r.historical?'Reconstituée':'Suivie',r.mode,date(r.firstSavedAt),date(r.lastSavedAt),date(r.lastActivityAt),r.humanNames.join(', '),r.names.filter(n=>!r.humanNames.includes(n)).join(', '),r.loaded,r.everStarted,r.everCompleted,r.calls,r.durationSegments?Math.round(r.durationMs/60000):'']);
    const blob=new Blob(['\ufeff'+[header,...values].map(line=>line.map(csv).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download='PLAY-historique-'+day(Date.now())+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
byId('export').disabled=true;
loadHistory();
