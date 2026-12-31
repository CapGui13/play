/* Independent page only: no room code, no P2P/cloud, no modifications to regular saves. */
(() => {
'use strict';
const variant=document.documentElement.dataset.playSoloBuild;
if(!['normal','beta'].includes(variant))throw Error('Version solo inconnue');
const key='bridgeBidSoloV1:'+variant;
const enabledEngines=variant==='beta'?['pons','brl-sl',...(typeof BRL_RL_BETA_BUILD!=='undefined'&&BRL_RL_BETA_BUILD?['brl-rl']:[])]:['pons','brl-sl'];
const stableMenu=(variant==='beta'&&typeof PLAY_BETA_SL_ONLY_MENU!=='undefined'&&PLAY_BETA_SL_ONLY_MENU)||(variant==='normal'&&typeof PLAY_NORMAL_CONVERGED_BUILD!=='undefined'&&PLAY_NORMAL_CONVERGED_BUILD);
const offeredEngines=stableMenu?['pons','brl-sl']:enabledEngines;
const defaultEngine=stableMenu?'brl-sl':'pons';
let revision=null,sessionId=null,savedProof=null,saveFailed=false,saveConflict=false;
const el=id=>document.getElementById(id);
const uuid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const raw=()=>{try{return localStorage.getItem(key);}catch(_){return null;}};
function read(){try{const x=JSON.parse(raw()||'null');return x&&x.format===1&&x.variant===variant&&typeof x.id==='string'&&typeof x.rev==='string'?x:null;}catch(_){return null;}}
function validated(x){
    if(!x||!Array.isArray(x.deals)||x.deals.length<1||x.deals.length>1000||!Number.isInteger(x.boardIndex)||x.boardIndex<0||x.boardIndex>=x.deals.length||!enabledEngines.includes(x.engine)||!['smart','passOnly'].includes(x.biddingMode))return null;
    if(!x.seats||SEATS.some(s=>![null,'host'].includes(x.seats[s])))return null;
    for(const d of x.deals){if(!d||!Number.isInteger(Number(d.board))||Number(d.board)<1)return null;validateDealSemantics(d);d.vulnerable=normalizeVulnerable(d.vulnerable,{strict:true});const h=normalizeCloudAuctionHistory(d);if(!h)return null;d.auctionHistory=h;}
    return x;
}
function signature(){return deals?JSON.stringify([boardIndex,seatAssignment,robotEngine,roomBrlSlKeycardSystem,robotBiddingMode,robotShortNtMode,playAuctionSaveSignature(deals)]):null;}
function updateSave(){const b=el('playSaveIndicator');if(!b||!deals)return;const ok=savedProof===signature()&&!saveConflict&&!saveFailed;b.textContent=saveConflict?'Autre onglet modifié · exportez votre partie':ok?'✓ Enchères sauvegardées sur cet appareil':saveFailed?'Sauvegarde locale impossible · Exporter le PBN ou réessayer':'Sauvegarde locale à confirmer';b.dataset.saveState=ok?'saved':saveFailed||saveConflict?'failed':'local';b.disabled=ok||saveConflict;b.title='Cette partie n’est jamais enregistrée dans le cloud.';}
function saveSolo(){
 if(myRole!=='host'||!deals||!sessionId||saveConflict)return;
 try{
  const old=read();if((old?.rev||null)!==revision){saveConflict=true;updateSave();return;}
  // Do not store cloud credentials, participant tokens, or the large mutable probability cache.
  const value={format:1,variant,id:sessionId,rev:uuid(),savedAt:Date.now(),engine:robotEngine,...(roomBrlSlKeycardSystem?{brlSlKeycardSystem:roomBrlSlKeycardSystem}:{}),biddingMode:robotBiddingMode,shortNt:!!robotShortNtMode,seats:{...seatAssignment},boardIndex,name:participants[0]?.name||'Vous',deals:deals.map(d=>({board:d.board,dealer:d.dealer,vulnerable:d.vulnerable,hands:d.hands,auctionHistory:d.auctionHistory||[],...(d.ddTable?{ddTable:d.ddTable}:{}),...(d.par?{par:d.par}:{}),...(d.statisticalSeedId?{statisticalSeedId:d.statisticalSeedId}:{})}))};
  localStorage.setItem(key,JSON.stringify(value));revision=value.rev;savedProof=signature();saveFailed=false;
 }catch(_){saveFailed=true;}
 updateSave();
}
function refreshResume(){const b=el('soloResumeBtn'),note=el('soloResumeNote'),old=read();if(b){b.hidden=!old;b.style.display=old?'':'none';}if(note)note.textContent=old?'Dernière partie solo : '+new Date(old.savedAt).toLocaleString('fr-FR')+' · '+old.deals?.length+' donne(s).':raw()?'Sauvegarde solo illisible. Elle n’a pas été supprimée.':'Aucune partie solo enregistrée.';return [];}
function localHost(name){
 stopDeferredPolling(); if(peerConn)peerConn.destroy();peerConn=new NullPeerConnection();currentRoomCode=null;resetCloudSyncContext(null);myRole='host';myParticipantId='host';
 participants=[{id:'host',name:String(name||'Vous').trim().slice(0,40)||'Vous'}];roomCreatorName=participants[0].name;roomCreatorToken=null;deferredRoomMode=false;guestIndexByToken={};hostPeerProtocolInfo=null;guestPeerProtocolInfoByParticipantId.clear();guestReconnectSecretsByParticipantId={};prevSeatAssignmentSnapshot=null;prevParticipantsDisconnectedSnapshot=null;chatMessages=[];chatUnreadCount=0;lobbyChatAutoOpened=true;hostPendingUndo=null;hostReconnectInFlight=false;resetPlayWake();
}
function selectEngine(engine){if(!enabledEngines.includes(engine))throw Error('Moteur non disponible en solo');robotEngine=engine;if(typeof roomLocalRobotEngine!=='undefined')roomLocalRobotEngine=engine;updateRobotEngineOptionUi();}
// There must never be a cloud room or a cloud credential on this independent page.
rememberRoomAccessFromUrl=()=>{};checkForResumableHostSession=refreshResume;uiResumeHostSession=()=>{};uiJoinRoom=()=>{};markHostingPregame=()=>{};clearHostingPregameMark=()=>{};rememberPlayRecentRoom=()=>{};pushCloudGameState=()=>{};startDeferredPolling=()=>{};shouldConsumeCloudUpdates=()=>false;pollCloudForUpdates=async()=>null;preserveLatestCloudStateBeforeSuspend=()=>saveSolo();grantSessionAccessToSeatedParticipants=async()=>[];updateShareLinkForRoom=()=>{};uiCopyShareLink=()=>{};uiToggleChat=()=>{};uiEnsureChatVisible=()=>{};initIosLockScreenWarning=()=>{};renderReconnectButton=()=>{};
// Native local DDS and generator remain in use. No server pool, priorities, or background refill.
fetchRandomDealsFromPool=async()=>null;startRandomDealPriorityPrecompute=()=>{};triggerRandomDealPoolReplenish=()=>{};
if(typeof prepareAutoCache==='function')prepareAutoCache=()=>{};if(typeof scheduleAutoLandingPreload==='function')scheduleAutoLandingPreload=()=>{};
if(typeof updateAutoCacheUi==='function')updateAutoCacheUi=()=>{};
// Independent engine selection, never rewrite the normal/beta room preferences.
uiSetRobotEngine=engine=>{if(myRole!=='host'||!offeredEngines.includes(engine))return;selectEngine(engine);};
uiSetRobotBiddingMode=active=>{if(myRole!=='host')return;robotBiddingMode=active?'smart':'passOnly';updateRobotEngineOptionUi();};
uiSetRobotShortNtMode=enabled=>{if(myRole==='host')robotShortNtMode=!!enabled;};
robotEngine=defaultEngine;robotBiddingMode='smart';robotShortNtMode=false;
const origAssign=uiAssignSeat,origStage=uiStageSeatAssignment;
uiAssignSeat=(seat,participant)=>participant==null||participant===''||participant==='host'?origAssign(seat,participant):undefined;
uiStageSeatAssignment=(seat,participant)=>participant==null||participant===''||participant==='host'?origStage(seat,participant):undefined;
const origGrid=renderSeatAssignmentGrid,origGrid2=renderSeatReorgModalGrid;
function stripPending(){for(const q of document.querySelectorAll('[data-seat-select][data-participant-id]'))if(q.dataset.participantId===SEAT_PENDING)q.remove();}
renderSeatAssignmentGrid=()=>{origGrid();stripPending();};renderSeatReorgModalGrid=()=>{origGrid2();stripPending();};
const origEnter=enterLobbyScreen;
enterLobbyScreen=()=>{origEnter();if(el('lobbyRoomCodeBlock'))el('lobbyRoomCodeBlock').style.display='none';if(el('lobbyRoomCodeInline'))el('lobbyRoomCodeInline').textContent='· solo local';hideChatPanelForLanding();};
const origHeader=renderGameHeader;
renderGameHeader=()=>{origHeader();if(el('gameHeaderCopyLinkBtn'))el('gameHeaderCopyLinkBtn').style.display='none';if(el('gameRoomCodeLabel'))el('gameRoomCodeLabel').textContent='Solo · sur cet appareil';};
renderPlayConnectionIndicator=()=>{for(const b of document.querySelectorAll('.play-connection-chip')){b.disabled=true;const l=b.querySelector('.play-connection-label');if(l)l.textContent='Local';}if(el('connectionStatus'))el('connectionStatus').textContent='Mode local · sans salle';};
renderPlaySaveIndicator=updateSave;uiRetryPlaySave=async()=>saveSolo();saveHostGameStateToStorage=saveSolo;
uiChooseExportGitHub=()=>{};openPbnExportChoice=kind=>kind==='deal'?exportCurrentDealPbnLocal():exportSessionPbnLocal();
updateOfflineUI=()=>{if(el('createRoomBtn'))el('createRoomBtn').disabled=playEntryBusy();if(el('joinRoomBtn'))el('joinRoomBtn').disabled=true;if(el('offlineBanner'))el('offlineBanner').style.display='none';};
// Explicitly separate new solo game from previous saved local game. The latter is not
// overwritten until the new session actually starts and the player has accepted replacement.
uiCreateRoom=()=>{
 if(raw()&&!confirm('Une partie solo est déjà sauvegardée. La nouvelle partie la remplacera uniquement au lancement. Continuer ?'))return;
 revision=read()?.rev||null;sessionId=uuid();savedProof=null;saveFailed=false;saveConflict=false;localHost(savedNickname||'Vous');deals=null;boardIndex=0;auctionHistory=[];mySeats=['S'];seatAssignment={N:null,E:null,S:'host',W:null};autoPassSeats=['N','E','W'];resetPregameDealPreparationState();selectEngine(defaultEngine);roomBrlSlKeycardSystem=defaultEngine==='brl-sl'?BRL_SL_KEYCARD_VERSION:null;enterLobbyScreen();
};
async function resume(){
 const button=el('soloResumeBtn');if(button?.disabled)return;const existing=read();let x;try{x=validated(existing);}catch(_){x=null;}if(!x){if(el('soloResumeNote'))el('soloResumeNote').textContent='Sauvegarde solo invalide. Elle est conservée.';return;}
 localHost(x.name);revision=x.rev;sessionId=x.id;saveFailed=false;saveConflict=false;deals=x.deals;boardIndex=x.boardIndex;auctionHistory=deals[boardIndex].auctionHistory;seatAssignment={...x.seats};mySeats=SEATS.filter(s=>seatAssignment[s]==='host');autoPassSeats=SEATS.filter(s=>!seatAssignment[s]);robotBiddingMode=x.biddingMode;robotShortNtMode=!!x.shortNt;selectEngine(x.engine);setRoomBrlSlKeycard(x);savedProof=signature();
 if(button)button.disabled=true;if(el('soloResumeNote'))el('soloResumeNote').textContent='Préparation du moteur local '+x.engine+'…';
 try{if(autoPassSeats.length&&robotBiddingMode!=='passOnly')await ensureConfiguredRobotEngineReady();contractChanceMarkSessionDeals(deals);kickOffBackgroundDD(deals.filter(d=>!d.ddTable));resetAuctionVisualModeForNewSession();enterGameScreen();updateSave();}
 catch(e){if(el('soloResumeNote'))el('soloResumeNote').textContent='Moteur local non disponible : '+String(e.message||e)+'. La partie reste sauvegardée.';deals=null;auctionHistory=[];}finally{if(button)button.disabled=false;}
}
window.addEventListener('DOMContentLoaded',()=>{
 const select=el('robotEngineSelect');if(select){for(const opt of [...select.options])if(!offeredEngines.includes(opt.value))opt.remove();select.value=defaultEngine;}
 el('soloResumeBtn')?.addEventListener('click',resume);refreshResume();
 for(const a of document.querySelectorAll('.app-home-btn'))a.href='solo.html';
 for(const b of document.querySelectorAll('[data-ui-click="report-bug"], [data-ui-click="report-entry-bug"], [data-ui-click="chat-toggle"], #chatToggleBtn,#chatPanel,#guestWaitingNote,.play-connection-chip,[data-ui-click="export-github"]'))b.style.display='none';
});
window.addEventListener('storage',e=>{if(e.key===key){if(deals&&(read()?.rev||null)!==revision){saveConflict=true;updateSave();}else refreshResume();}});
window.addEventListener('pagehide',saveSolo);
})();
