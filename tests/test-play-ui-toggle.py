"""PLAY v11: switch classic/refonte without navigation or replacement of game elements.
Run on the isolated locally built wrapper, no Railway or real cloud access.
"""
import os,sys,json,time
from pathlib import Path
from playwright.sync_api import sync_playwright
url=sys.argv[1]
OUT=Path(os.environ.get('PLAY_UX_SCREENSHOTS','recette-toggle'));OUT.mkdir(exist_ok=True)
init="""(() => {window.cacheWorkers=[]; window.Worker=class{constructor(url){this.url=String(url);window.cacheWorkers.push(this)}postMessage(m){this.sent=m;}terminate(){}};window.__requestCount=0;window.__requestLog=[];const nativeFetch=window.fetch;window.fetch=(...args)=>{window.__requestCount++;window.__requestLog.push({url:String(args[0]),stack:new Error().stack});return nativeFetch(...args)};})();"""
host_init="""() => {myRole='host';currentRoomCode='4821';myParticipantId='host';roomCreatorName='Guizou';participants=[{id:'host',name:'Guizou',avatarColor:'#248cbc'},{id:'guest',name:'Partenaire',avatarColor:'#0b8075'},{id:'kib',name:'Spectateur',avatarColor:'#8a7032'}];seatAssignment={N:'guest',E:null,S:'host',W:null};rememberPlayRecentRoom=()=>{};markHostingPregame=()=>{};peerConn={isConnected:()=>true,send:()=>{},broadcast:()=>{},conns:[],disconnect:()=>{}};schedulePonsClientPreload=()=>{};preparePendingStatisticalParPrewarm=()=>{};resetContractChancePrewarmPipeline=()=>{};saveHostGameStateToStorage=()=>{};ensureLocalExactDdForDeal=()=>{};contractChanceQueueForDeal=()=>{};maybeRobotBid=()=>{};robotBiddingMode='smart';robotEngine='creole-auto';lobbyChatAutoOpened=true;enterLobbyScreen();document.getElementById('lobbyRoomCodeInline').textContent='4821';pendingOrderedDeals=generateRandomDeals(8,seatAssignment,{});setDealStatusReady('8 donnes prêtes',true);}"""
game_init="""() => {deals=generateRandomDeals(8,seatAssignment,{});boardIndex=0;auctionHistory=[{seat:'N',call:'1H'},{seat:'E',call:'PASS'}];deals[0].auctionHistory=auctionHistory;mySeats=['S'];autoPassSeats=['E','W'];hostSeeAllHands=false;showHandStrip=false;showHcp=false;showKr=false;showLedgerNames=false;useFrenchRanks=false;creoleServerRoom=false;enterGameScreen();}"""
SNAPSHOT="""() => JSON.stringify({myRole,myParticipantId,currentRoomCode,robotEngine,robotBiddingMode,boardIndex,auctionHistory,mySeats,seatAssignment,participants,selectedBiddingLevel,autoPassSeats,showHandStrip,showHcp,showKr,showLedgerNames,useFrenchRanks,hostSeeAllHands,chatMessages,chatPanelOpen,pendingOrderedDeals:pendingOrderedDeals?.length,roomCode:document.getElementById('joinCodeInput')?.value,nickname:document.getElementById('myNameInput')?.value,chatDraft:document.getElementById('chatInput')?.value})"""
def visible(p,sel):assert p.locator(sel).is_visible(),sel
def hidden(p,sel):assert not p.locator(sel).is_visible(),sel
def snap(p,name,w):p.screenshot(path=str(OUT/f'{name}-{w}.png'),full_page=False,animations='disabled')
def set_capture(p):
 p.evaluate("""() => {window.__uxRefs={ids:Object.fromEntries(['joinCodeInput','mobileRoomCodeKeypad','startGameBtn','hostSetupPanel','requestUndoBtn','boardOverviewBtn','hostSeeAllHandsBtn','handStripToggleBtn','seatReorgBtn','auctionLedgerBody','biddingBox','myHandsContainer','allHandsDiagram','contractResult','chatPanel','chatInput','playUiLayoutToggle'].map(id=>[id,document.getElementById(id)])),dealRef:deals,historyRef:auctionHistory,peer:peerConn,workerCount:window.cacheWorkers.length,timeOrigin:performance.timeOrigin};}""")
def assert_refs(p):
 assert p.evaluate("""() => Object.entries(window.__uxRefs.ids).every(([k,v])=>document.getElementById(k)===v)&&window.__uxRefs.dealRef===deals&&window.__uxRefs.historyRef===auctionHistory&&window.__uxRefs.peer===peerConn&&window.__uxRefs.workerCount===window.cacheWorkers.length&&window.__uxRefs.timeOrigin===performance.timeOrigin""")
def toggle(p,new):
 old=p.evaluate(SNAPSHOT);old_requests=p.evaluate('window.__requestCount');old_workers=p.evaluate('window.cacheWorkers.length')
 p.evaluate("""() => {window.__uxDynamicBefore=[...document.querySelectorAll('#myHandsContainer .hand-card,#allHandsDiagram .hand-card,#auctionLedgerBody tr,#biddingBox button,#contractResult .dd-table,#contractResult .dd-chance-value,#chatMessages > *')];if(!window.__layoutTimingWrapped){window.__layoutTimingWrapped=true;window.__layoutTimes=[];const actual=setPlayUiLayout;setPlayUiLayout=function(...args){const start=performance.now();try{return actual(...args)}finally{window.__layoutTimes.push(performance.now()-start)}};}}""")
 p.locator('#playUiLayoutToggle').click(timeout=5000)
 assert p.evaluate('isPlayResponsiveUi()')==new
 assert p.evaluate(SNAPSHOT)==old,'business state changed by switch'
 background=p.evaluate('window.__requestLog.slice('+str(old_requests)+')')
 assert all('flushIncidents' in x['stack'] and '/api/play-incidents' in x['url'] for x in background),background
 assert p.evaluate('window.cacheWorkers.length')==old_workers,'worker started by switch'
 assert_refs(p)
 assert p.evaluate("""() => {const after=[...document.querySelectorAll('#myHandsContainer .hand-card,#allHandsDiagram .hand-card,#auctionLedgerBody tr,#biddingBox button,#contractResult .dd-table,#contractResult .dd-chance-value,#chatMessages > *')];return after.length===window.__uxDynamicBefore.length&&after.every((e,i)=>e===window.__uxDynamicBefore[i]);}"""),'dynamic game nodes replaced'
 assert p.locator('#playUiLayoutToggle').get_attribute('aria-pressed')==str(new).lower()
 assert p.evaluate("localStorage.getItem('PLAY-beta:v1:bridgeBidResponsiveUiV1')")==str(new).lower()
 assert p.evaluate("localStorage.getItem('bridgeBidResponsiveUiV1')") is None
 assert p.evaluate("document.querySelectorAll('#playUiLayoutToggle').length")==1
def check_layout(p,mode,w,h):
 assert p.evaluate("document.documentElement.scrollWidth")==w
 assert p.evaluate("document.querySelectorAll('#playUiLayoutToggle').length")==1
 if mode:
  assert p.evaluate("!!document.querySelector('.ux-table-menu .hand-display-options')")
  assert p.evaluate("!!document.querySelector('.ux-auction-history .auction-ledger')")
  assert p.evaluate("document.getElementById('uxLobbyLaunch').parentElement.id==='screen-lobby'")
 else:
  assert p.evaluate("!document.querySelector('.ux-table-menu')")
  assert p.evaluate("!!document.querySelector('#screen-game > .hand-display-options')")
  assert p.evaluate("!!document.querySelector('.auction-scroll-area > .auction-ledger')")
  assert p.evaluate("document.getElementById('uxLobbyLaunch').parentElement.id==='hostSetupPanel'")
def set_menu(p,val):
 d=p.locator('.ux-table-menu')
 if (d.get_attribute('open') is not None)!=val:p.locator('.ux-menu-toggle').click()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking'])
 results=[]
 for w,h,mob in [(320,568,True),(390,844,True),(768,1024,True),(1440,900,False),(1920,1080,False)]:
  c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=mob,has_touch=mob,service_workers='block',accept_downloads=True)
  c.add_init_script(init);p=c.new_page();errors=[];external=[];p.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if not u.startswith(url): external.append(u);return r.abort()
   if u.endswith('/donnes/catalogue.json'):return r.fulfill(json=['ui-fixture.pbn'])
   return r.continue_()
  c.route('**/*',route);p.goto(url+'/',wait_until='domcontentloaded');p.wait_for_function('!!document.querySelector("#playUiLayoutToggle")');p.wait_for_timeout(300)
  cases=[]
  try:
   assert not p.evaluate('isPlayResponsiveUi()')
   check_layout(p,False,w,h);visible(p,'#playUiLayoutToggle');set_capture(p)
   # Classic starts with original visible keypad, then partial code survives mode switches.
   if mob:
    visible(p,'#mobileRoomCodeKeypad')
    for digit in '48':p.locator(f'[data-ui-click="join-code-digit"][data-digit="{digit}"]').click()
   else:p.locator('#joinCodeInput').fill('48')
   toggle(p,True);check_layout(p,True,w,h)
   assert p.locator('#joinCodeInput').input_value()=='48'
   if mob:visible(p,'#mobileRoomCodeKeypad')
   toggle(p,False);check_layout(p,False,w,h);assert p.locator('#joinCodeInput').input_value()=='48'
   snap(p,'landing-classic',w)
   toggle(p,True);snap(p,'landing-refonte',w)
   cases.append('accueil + partial code')
   # Preference persists on ordinary reopen; no implicit change on first visit.
   p.reload(wait_until='domcontentloaded');p.wait_for_function('!!document.querySelector("#playUiLayoutToggle")')
   assert p.evaluate('isPlayResponsiveUi()')
   cases.append('préférence bêta persistante')
   p.evaluate(host_init);p.wait_for_timeout(200)
   set_capture(p);check_layout(p,True,w,h)
   assert p.locator('#playUiLayoutToggle').evaluate('(e)=>e.closest("#screen-lobby")!==null')
   p.locator('#myNameInput').fill('');p.wait_for_timeout(350)
   toggle(p,False);assert p.locator('#myNameInput').input_value()=='';assert p.evaluate("document.activeElement.id")=='myNameInput'
   toggle(p,True);assert p.locator('#myNameInput').input_value()==''
   p.locator('#myNameInput').fill('Pseudo en cours');p.wait_for_timeout(380)
   p.locator('#randomDealConstraintsToggle').click();visible(p,'#randomDealConstraintsPanel')
   p.locator('#rdc-N-hcpMin').fill('12')
   assert p.locator('#startGameBtn').is_enabled()
   toggle(p,False);check_layout(p,False,w,h);visible(p,'#randomDealConstraintsPanel');assert p.locator('#rdc-N-hcpMin').input_value()=='12';assert p.locator('#myNameInput').input_value()=='Pseudo en cours'
   snap(p,'lobby-classic',w);toggle(p,True);check_layout(p,True,w,h);snap(p,'lobby-refonte',w)
   assert p.locator('#startGameBtn').is_enabled();cases.append('salon + contraintes + pseudo + lancer')
   # Game: original nodes, auction and selected level survive both directions.
   p.evaluate(game_init);p.wait_for_timeout(100);p.evaluate('window.scrollTo(0,0)')
   set_capture(p);check_layout(p,True,w,h)
   p.locator('[data-ui-click="select-bid-level"][data-level="2"]').click()
   assert p.evaluate('selectedBiddingLevel')==2
   toggle(p,False);check_layout(p,False,w,h);assert p.evaluate('selectedBiddingLevel')==2
   snap(p,'table-classic',w);toggle(p,True);check_layout(p,True,w,h)
   assert p.evaluate('selectedBiddingLevel')==2
   p.evaluate('window.scrollTo(0,0)');snap(p,'table-refonte',w)
   bid=p.locator('#biddingBox').bounding_box();assert bid['y']+bid['height']<=h+2,(w,bid)
   p.locator('[data-ui-click="select-bid-strain"][data-strain="S"]').click()
   assert p.evaluate("auctionHistory.at(-1).call")=='2S'
   cases.append('annonce en cours + validation')
   # Host private options and the actual four-hands view stay active.
   p.evaluate(game_init);set_capture(p)
   set_menu(p,True)
   for sel in ['#frenchRanksToggleBtn','#hcpToggleBtn','#krToggleBtn','#ledgerNamesToggleBtn','#hostSeeAllHandsBtn']:p.locator(sel).click()
   set_menu(p,False);visible(p,'#allHandsDiagram')
   toggle(p,False);visible(p,'#allHandsDiagram');assert p.locator('#allHandsDiagram .hand-card').count()==4
   toggle(p,True);visible(p,'#allHandsDiagram');snap(p,'four-hands-refonte',w)
   assert p.evaluate('showHcp&&showKr&&hostSeeAllHands');cases.append('quatre mains et options')
   # Long auction retains the internal scroll when returning to the responsive view.
   p.evaluate("""() => {hostSeeAllHands=false;auctionHistory=['1C','1D','1H','1S','1NT','2C','2D','2H','2S','2NT','3C','3D','3H','3S','3NT','4C'].map((call,i)=>({seat:SEATS[i%4],call}));deals[0].auctionHistory=auctionHistory;renderBoard();}""")
   set_capture(p);p.evaluate("document.querySelector('.ux-auction-history').scrollTop=10")
   sc=p.evaluate("document.querySelector('.ux-auction-history').scrollTop")
   toggle(p,False);toggle(p,True);assert abs(p.evaluate("document.querySelector('.ux-auction-history').scrollTop")-sc)<2
   cases.append('historique long et scroll')
   # Current chat input and selection are the same nodes; a non-click switch restores focus.
   p.evaluate("uiEnsureChatVisible(false)");visible(p,'#chatPanel')
   p.locator('#chatInput').fill('Message non envoyé');p.locator('#chatInput').focus();p.evaluate("document.getElementById('chatInput').setSelectionRange(3,8)")
   before=p.evaluate(SNAPSHOT);n=p.evaluate('window.__requestCount')
   p.evaluate('setPlayUiLayout(false,true)')
   assert p.evaluate(SNAPSHOT)==before;assert p.evaluate('window.__requestCount')==n;assert_refs(p)
   assert p.evaluate("document.activeElement.id")== 'chatInput'
   assert p.evaluate("[document.activeElement.selectionStart,document.activeElement.selectionEnd]")==[3,8]
   p.evaluate('setPlayUiLayout(true,true)');assert p.evaluate("document.activeElement.id")=='chatInput';assert p.locator('#chatInput').input_value()=='Message non envoyé'
   cases.append('chat brouillon focus sélection')
   # End result and exact DDS/statistical DOM stay intact; switch does not recalculate.
   p.evaluate(game_init)
   p.evaluate("""() => {const d=deals[0];d.ddTable=Object.fromEntries(['N','S','H','D','C'].map((x,i)=>[x,{N:8+i%2,E:5,S:8+i%2,W:5}]));auctionHistory=[{seat:'N',call:'1H'},{seat:'E',call:'PASS'},{seat:'S',call:'2H'},{seat:'W',call:'PASS'},{seat:'N',call:'PASS'},{seat:'E',call:'PASS'}];d.auctionHistory=auctionHistory;renderBoard();}""")
   p.evaluate("""() => {const a=relevantContractChanceSidecarTargets,b=contractChanceTargetProgress;relevantContractChanceSidecarTargets=()=>[{kind:'optimal',side:'NS',strain:'H',rowStrain:'H',level:2,declarer:'N'}];contractChanceTargetProgress=()=>({n:24,goal:24,done:true,successPct:75,text:'75%'});try{renderContractChanceSidecar(document.querySelector('#contractResult'),currentDeal(),determineContract(auctionHistory))}finally{relevantContractChanceSidecarTargets=a;contractChanceTargetProgress=b;}}""")
   set_capture(p);p.evaluate("window.__statNode=document.querySelector('.dd-chance-value')")
   visible(p,'#contractResult');visible(p,'#contractResult .dd-table');toggle(p,False)
   assert p.evaluate("window.__statNode===document.querySelector('.dd-chance-value')")
   toggle(p,True);assert p.evaluate("window.__statNode===document.querySelector('.dd-chance-value')");assert p.locator('.dd-chance-value').first.text_content()=='75%'
   snap(p,'results-refonte',w);cases.append('résultat DDS et statistique conservée')
   # Dialog stays open and focus restoration remains valid even when toggled programmatically.
   p.locator('#boardOverviewBtn').click();visible(p,'#boardOverviewModal')
   p.evaluate('setPlayUiLayout(false,true)');visible(p,'#boardOverviewModal')
   p.keyboard.press('Escape');hidden(p,'#boardOverviewModal')
   toggle(p,True);cases.append('modale préservée')
   # Guest privacy, hide launch, then kibbitz. Neither switch grants privileged controls.
   p.evaluate("""() => {myRole='guest';myParticipantId='guest';mySeats=['N'];hostSeeAllHands=false;showHandStrip=false;deals=null;enterLobbyScreen()}""")
   set_capture(p);hidden(p,'#uxLobbyLaunch');toggle(p,False);hidden(p,'#uxLobbyLaunch');toggle(p,True);hidden(p,'#uxLobbyLaunch')
   p.evaluate("""() => {deals=generateRandomDeals(8,seatAssignment,{});boardIndex=0;auctionHistory=[];deals[0].auctionHistory=auctionHistory;mySeats=['N'];enterGameScreen()}""")
   set_capture(p);toggle(p,False);hidden(p,'#hostSeeAllHandsBtn');hidden(p,'#seatReorgBtn');hidden(p,'#resetAuctionBtn');toggle(p,True);set_menu(p,True);hidden(p,'#hostSeeAllHandsBtn');hidden(p,'#seatReorgBtn');hidden(p,'#resetAuctionBtn');set_menu(p,False)
   p.evaluate("""() => {mySeats=[];myParticipantId='kib';renderBoard()}""")
   set_capture(p);visible(p,'#allHandsDiagram');toggle(p,False);visible(p,'#allHandsDiagram');toggle(p,True);visible(p,'#allHandsDiagram')
   cases.append('droits invité et spectateur')
   assert not errors,errors;assert not any('railway.app' in x for x in external),external
   times=p.evaluate('window.__layoutTimes')
   results.append({'width':w,'height':h,'cases':cases,'bid':[round(bid['y']),round(bid['y']+bid['height'])],'externalBlocked':len(external),'switchesAfterReload':len(times),'medianMs':round(sorted(times)[len(times)//2],2),'maxMs':round(max(times),2)})
  except Exception:
   print('FAIL',w,cases,errors,file=sys.stderr);snap(p,'FAIL',w);raise
  finally:c.close()
 b.close()
print(json.dumps(results,indent=2,ensure_ascii=False))
