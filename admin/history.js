'use strict';
const endpoint = 'https://api-gen-beta.vercel.app/api/play-history';
const byId=id=>document.getElementById(id);
const fmt=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',dateStyle:'short',timeStyle:'short'});
const dayFmt=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'});
const number=new Intl.NumberFormat('fr-FR');
let rows=[],key='',generation=0,importDone=false,loading=false;
const REMEMBER_KEY='play.history.adminKey.v1';
function readRememberedKey() {
    try { return localStorage.getItem(REMEMBER_KEY)||''; } catch { return ''; }
}
function forgetHistoryKey() {
    try { localStorage.removeItem(REMEMBER_KEY); } catch { /* storage unavailable */ }
}
function rememberHistoryKey(value) {
    try { localStorage.setItem(REMEMBER_KEY,value); return true; } catch { return false; }
}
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
    byId('loaded-status').textContent=number.format(list.length)+' salle(s) affichée(s) sur '+number.format(rows.length)+' chargée(s).';
}
async function loadHistory() {
    if(!key||loading)return;
    const run=++generation;loading=true;byId('refresh-history').disabled=true;byId('unlock').disabled=true;
    byId('login-status').textContent='Chargement…';
    try {
        const found=new Map();let offset=0;
        do {
            const response=await fetch(endpoint+'?offset='+offset,{cache:'no-store',credentials:'omit',headers:{'X-Play-History-Key':key}});
            if(run!==generation)return;
            if(response.status===401){forgetHistoryKey();byId('remember-history').checked=false;throw new Error('Clé administrateur incorrecte.');}
            if(response.status===503){const body=await response.json().catch(()=>({}));throw new Error(body.error==='history-key-not-configured'?'La clé PLAY_HISTORY_ADMIN_KEY doit être configurée côté serveur.':'Historique temporairement indisponible.');}
            if(!response.ok)throw new Error('Impossible de charger l’historique.');
            const data=await response.json();
            for(const r of data.rooms||[])found.set(r.id,r);
            offset=data.nextOffset;
            if(offset!==null&&(!Number.isSafeInteger(offset)||offset>100000))throw new Error('Historique trop volumineux.');
        }while(offset!==null);
        if(run!==generation)return;
        rows=[...found.values()];byId('login').hidden=true;byId('dashboard').hidden=false;byId('history-key').value='';render();
        if(byId('remember-history').checked) {
            if(!rememberHistoryKey(key)) {
                byId('remember-history').checked=false;
                byId('loaded-status').textContent+=' · Mémorisation indisponible sur ce navigateur.';
            }
        } else forgetHistoryKey();
    }catch(error){
        if(run!==generation)return;
        key='';rows=[];byId('dashboard').hidden=true;byId('login').hidden=false;byId('history-key').value='';byId('login-status').textContent=error.message;
        for(const id of ['history-rows','player-rows','metrics','chart'])byId(id).replaceChildren();
    }finally{
        if(run===generation){loading=false;byId('refresh-history').disabled=false;byId('unlock').disabled=false;}
    }
}
async function bootstrap() {
    try {
        for(let i=0;i<80;i++){
            const response=await fetch(endpoint+'?bootstrap=1',{cache:'no-store',credentials:'omit'});
            if(!response.ok)throw new Error('import unavailable');
            const result=await response.json();
            if(result.done){
                importDone=true;byId('migration').textContent='Reprise des anciennes salles encore présentes dans Redis terminée.';
                if(key&&!loading)await loadHistory();
                return;
            }
            byId('migration').textContent='Reprise des anciennes salles en cours…';
            await new Promise(resolve=>setTimeout(resolve,result.busy?3000:250));
        }
        byId('migration').textContent='Import partiel : rouvre cette page pour reprendre le parcours.';
    }catch{
        byId('migration').textContent='Import non vérifié (serveur indisponible ou mise à jour en cours). Rouvre cette page pour réessayer.';
    }
}
byId('history-login').addEventListener('submit',e=>{e.preventDefault();key=byId('history-key').value;loadHistory();});
byId('refresh-history').addEventListener('click',loadHistory);
byId('remember-history').addEventListener('change',()=>{if(!byId('remember-history').checked)forgetHistoryKey();});
byId('logout').addEventListener('click',()=>{
    forgetHistoryKey();byId('remember-history').checked=false;
    generation++;loading=false;key='';rows=[];byId('dashboard').hidden=true;byId('login').hidden=false;
    byId('history-key').value='';byId('login-status').textContent='Historique verrouillé.';
    byId('unlock').disabled=false;byId('refresh-history').disabled=false;
    for(const id of ['history-rows','player-rows','metrics','chart'])byId(id).replaceChildren();
});
for(const id of ['from','to','search','mode','source'])byId(id).addEventListener('input',render);
function csv(value) {
    let v=String(value??'');
    if(/^[\s]*[=+\-@\t\r]/.test(v))v="'"+v;
    return '"'+v.replace(/"/g,'""')+'"';
}
byId('export').addEventListener('click',()=>{
    if(!key)return;
    const header=['Salle','Source','Mode','Première sauvegarde (Paris)','Dernière sauvegarde (Paris)','Dernière activité (Paris)','Pseudos assis','Autres pseudos','Donnes chargées','Donnes commencées','Donnes terminées','Annonces conservées','Durée estimée (min)'];
    const values=filtered().map(r=>[r.code,r.historical?'Reconstituée':'Suivie',r.mode,date(r.firstSavedAt),date(r.lastSavedAt),date(r.lastActivityAt),r.humanNames.join(', '),r.names.filter(n=>!r.humanNames.includes(n)).join(', '),r.loaded,r.everStarted,r.everCompleted,r.calls,r.durationSegments?Math.round(r.durationMs/60000):'']);
    const blob=new Blob(['\ufeff'+[header,...values].map(line=>line.map(csv).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download='PLAY-historique-'+day(Date.now())+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
const rememberedKey=readRememberedKey();
if(rememberedKey) {
    byId('remember-history').checked=true;
    key=rememberedKey;
    loadHistory();
}
bootstrap();
