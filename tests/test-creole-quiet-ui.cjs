const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),js=fs.readFileSync(path.join(root,'app.js'),'utf8');
const selector=html.match(/<select id="robotEngineSelect"[\s\S]*?<\/select>/)[0];
assert.deepEqual([...selector.matchAll(/<option value="(creole[^"]*)">([^<]+)<\/option>/g)].map(x=>[x[1],x[2]]),[['creole-auto','Creole']]);
assert.deepEqual([...selector.matchAll(/<option value="([^"]*)"[^>]*>([^<]+)<\/option>/g)].map(x=>[x[1],x[2]]),[['pons','Pons'],['brl-sl','BRL'],['creole-auto','Creole'],['brl-rl','BRL-RL']]);
assert.match(selector,/<option value="brl-rl" hidden disabled>/);assert.match(js,/const BRL_RL_BETA_BUILD = false;/);
for(const id of ['creoleLandingCacheSettings','creoleAutoCacheRow','creoleEngineStatus'])assert(!html.includes(id));
assert(!html.includes('Options de connexion'));
const norm=js.match(/function normalizeRobotEngine\(value\) \{[\s\S]*?\n\}/)[0];
const context={BRL_RL_BETA_BUILD:false};vm.runInNewContext(norm,context);
assert.equal(context.normalizeRobotEngine('brl-rl'),'pons');context.BRL_RL_BETA_BUILD=true;assert.equal(context.normalizeRobotEngine('brl-rl'),'brl-rl');assert.equal(context.normalizeRobotEngine('brl-rl-fsp'),'brl-sl');
for(const v of ['creole','creole-server','creole-auto'])assert.equal(context.normalizeRobotEngine(v),'creole-auto');
assert.equal(context.normalizeRobotEngine('pons'),'pons');assert.equal(context.normalizeRobotEngine('brl-sl'),'brl-sl');
const diag=js.slice(js.indexOf('function uiReportEntryBug()'),js.indexOf('async function uiReportBug()'));
assert.match(diag,/entryDiagnosticClose/);assert.match(diag,/Escape/);assert.match(diag,/cross\.addEventListener\('click',dismiss\)/);
assert.match(diag,/entryDiagnosticCreoleCache/);assert.match(diag,/close\.addEventListener\('click',dismiss\)/);
console.log('PASS quiet UI: single Creole, old preferences migrate, controls absent from lobby/landing, diagnostic close and Escape');

const menuOption={textContent:'Creole',title:''};
const menu={value:'creole-auto',disabled:false,querySelector:()=>menuOption,setAttribute(k,v){this[k]=v;}};
const preferences=new Map(),session=new Map();
const ui={
    BRL_RL_BETA_BUILD:true,CREOLE_SEF_BETA_BUILD:true,myRole:'host',robotBiddingMode:'smart',SEATS:['N','E','S','W'],SEAT_PENDING:'pending',
    seatAssignment:{N:null,E:null,S:'host',W:null},deals:null,autoPassSeats:[],deferredRoomMode:false,boardIndex:0,
    ROBOT_SHORT_NT_UI_ENABLED:false,robotShortNtMode:false,
    loadStringPref:(k,d)=>preferences.get(k)||d,saveStringPref:(k,v)=>preferences.set(k,v),
    sefRobotSeatsSupported:seats=>Array.isArray(seats)&&seats.length>=1&&seats.length<=4&&new Set(seats).size===seats.length&&seats.every(s=>'NESW'.includes(s)),
    document:{getElementById:id=>id==='robotEngineSelect'?menu:null},sessionStorage:{getItem:k=>session.get(k)||null},
    sefBoardKey:()=> 'room:0:key',sefLegacyBoards:new Set(),sefJournalStorageKey:k=>'journal:'+k,
    updateAutoCacheUi(){},rememberPlayRecentRoom(){},renderParticipantsList(){},renderSeatAssignmentGrid(){},renderHostTransferWidget(){},
    cancelCreoleBoot(){},cancelAutoCache(){},cancelServerCreole(){},creoleEngine:null,prepareAutoCache(){},
    schedulePonsClientPreload(){},setPonsClientLoadingStatus(){},scheduleCreoleLobbyPreload(){},updateCreoleLobbyStatus(){},window:{}
};
const readFunction=(a,b)=>{const start=js.indexOf(a),end=js.indexOf(b,start);assert(start>=0&&end>start);return js.slice(start,end);};
const labelProgram=readFunction('function normalizeRobotEngine(value)','async function ensureBrlClientReady')
    +'\n'+readFunction('function renderLobby()','// Vrai si ce participant occupe')
    +'\n'+readFunction('function uiSetRobotEngine(engine)','// Active/désactive la variante 1SA faible')
    +'\n;globalThis.selectedEngine=()=>robotEngine;';
vm.runInNewContext(labelProgram,ui);
ui.updateRobotEngineOptionUi();assert.equal(menu.value,'brl-rl');assert.equal(ui.robotEngineLabel(),'BRL-RL');assert.equal(preferences.has('bridgeBidRobotEngine'),false);assert.equal(preferences.get('bridgeBidRobotEnginePreBrlRl'),'pons');
ui.restoreLocalRoomEngine({},null);assert.equal(ui.selectedEngine(),'pons');assert.equal(preferences.has('bridgeBidRobotEngine'),false);assert.equal(ui.preferredRobotEngine(),'brl-rl');
ui.uiSetRobotEngine('creole-auto');assert.equal(menuOption.textContent,'Creole SEF');assert.equal(ui.robotEngineLabel(),'Creole SEF');assert.match(menu['aria-label'],/un à quatre robots/);
ui.seatAssignment.N='partner';ui.renderLobby();assert.equal(menuOption.textContent,'Creole SEF');assert.equal(ui.robotEngineLabel(),'Creole SEF');assert.match(menu.title,/un à quatre robots/);
ui.seatAssignment.N=null;ui.seatAssignment.S='pending';ui.renderLobby();assert.equal(menuOption.textContent,'Creole SEF');assert.match(menu.title,/différé/);
ui.seatAssignment.S='host';ui.robotBiddingMode='passOnly';ui.updateRobotEngineOptionUi();assert.equal(menuOption.textContent,'Creole SEF');assert.equal(menu.disabled,true);assert.match(menu.title,/Robots désactivés/);
ui.robotBiddingMode='smart';ui.updateRobotEngineOptionUi();assert.equal(menuOption.textContent,'Creole SEF');assert.equal(menu.disabled,false);
ui.uiSetRobotEngine('pons');assert.equal(menu.value,'pons');assert.equal(preferences.get('bridgeBidRobotEngine'),'pons');assert.equal(ui.robotEngineLabel(),'Pons');assert.equal(menuOption.textContent,'Creole SEF');
ui.uiSetRobotEngine('brl-sl');assert.equal(menu.value,'brl-sl');assert.equal(preferences.get('bridgeBidRobotEngine'),'brl-sl');assert.equal(ui.robotEngineLabel(),'BRL');
ui.uiSetRobotEngine('brl-rl');assert.equal(menu.value,'brl-rl');assert.equal(preferences.get('bridgeBidRobotEngine'),'brl-rl');assert.equal(ui.robotEngineLabel(),'BRL-RL');
ui.restoreLocalRoomEngine({localRobotEngine:'brl-sl'},null);assert.equal(ui.selectedEngine(),'brl-sl');assert.equal(ui.localRoomEngineMetadata().localRobotEngine,'brl-sl');assert.equal(preferences.get('bridgeBidRobotEngine'),'brl-rl');
ui.restoreLocalRoomEngine({localRobotEngine:'brl-rl'},null);assert.equal(ui.selectedEngine(),'brl-rl');
ui.uiSetRobotEngine('creole-auto');assert.equal(menu.value,'creole-auto');assert.equal(preferences.get('bridgeBidRobotEngine'),'creole-auto');assert.equal(ui.robotEngineLabel(),'Creole SEF');
ui.myRole='guest';ui.renderLobby();assert.equal(menuOption.textContent,'Creole SEF');assert.equal(ui.creoleSefDisplayEligible(),false);
ui.myRole='host';ui.CREOLE_SEF_BETA_BUILD=false;ui.renderLobby();assert.equal(menuOption.textContent,'Creole');
ui.CREOLE_SEF_BETA_BUILD=true;ui.deals=[{auctionHistory:[]}];ui.autoPassSeats=['N','E','W'];ui.deferredRoomMode=false;assert.equal(ui.robotEngineLabel(),'Creole SEF');
ui.sefLegacyBoards.add('room:0:key');assert.equal(ui.robotEngineLabel(),'Creole SEF');assert.equal(ui.creoleSefDisplayEligible(),false);ui.sefLegacyBoards.clear();
session.set('journal:room:0:key:legacy','1');assert.equal(ui.robotEngineLabel(),'Creole SEF');assert.equal(ui.creoleSefDisplayEligible(),false);session.clear();
ui.deals[0].auctionHistory=[{seat:'N',call:'1H'}];assert.equal(ui.robotEngineLabel(),'Creole SEF');assert.equal(ui.creoleSefDisplayEligible(),false);
session.set('journal:room:0:key',JSON.stringify([{at:0,seat:'N',call:'1H'}]));assert.equal(ui.robotEngineLabel(),'Creole SEF');
ui.deferredRoomMode=true;assert.equal(ui.robotEngineLabel(),'Creole SEF');assert.equal(ui.creoleSefDisplayEligible(),false);
console.log('PASS engine labels: menu IDs/storage unchanged, seat changes, actual eligible/legacy/deferred/pass-only dynamic label.');

const prefProgram=readFunction('function normalizeRobotEngine(value)','function isServerCapableEngine')+'\n;globalThis.selectedEngine=()=>robotEngine;';
for(const [flag,pref,legacy,expected,expectedOld] of [
 [true,null,null,'brl-rl','pons'],[true,'creole-auto',null,'creole-auto','pons'],[true,'creole',null,'creole-auto','pons'],[true,'creole-server',null,'creole-auto','pons'],[true,'pons',null,'pons','pons'],[true,'brl-sl',null,'brl-sl','brl-sl'],[true,'brl-rl',null,'brl-rl','brl-sl'],[true,null,'brl-sl','brl-rl','brl-sl'],[false,null,null,'creole-auto',null]]){
 const store=new Map();if(pref)store.set('bridgeBidRobotEngine',pref);if(legacy)store.set('bridgeBidRobotEnginePreBrlRl',legacy);
 const ctx={BRL_RL_BETA_BUILD:flag,loadStringPref:(k,d)=>store.get(k)||d,saveStringPref:(k,v)=>store.set(k,v)};vm.runInNewContext(prefProgram,ctx);
 assert.equal(ctx.selectedEngine(),expected);assert.equal(ctx.preferredRobotEngine(),expected);assert.equal(store.get('bridgeBidRobotEngine')||null,pref);
 if(flag){ctx.restoreLocalRoomEngine({},null);assert.equal(ctx.selectedEngine(),expectedOld);assert.equal(ctx.preferredRobotEngine(),expected);ctx.restoreLocalRoomEngine({localRobotEngine:'brl-rl'},null);assert.equal(ctx.selectedEngine(),'brl-rl');assert.equal(ctx.preferredRobotEngine(),expected);}
 else assert.equal(store.has('bridgeBidRobotEnginePreBrlRl'),false);
}
console.log('PASS default BRL-RL only in beta, explicit preferences retained, old untagged rooms keep legacy fallback, tagged RL resumes exactly.');
