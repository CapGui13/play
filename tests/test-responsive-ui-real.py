"""PLAY responsive candidate: real renderers/actions, synthetic room and DDS values.
Run against the isolated locally built wrapper, not production. All external routes aborted.
"""
import os,sys,json,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
url=sys.argv[1]
OUT=Path(os.environ.get('PLAY_UX_SCREENSHOTS','recette'));OUT.mkdir(exist_ok=True)
PBN='''[Event "UI synthetic"]
[Board "1"]
[Dealer "N"]
[Vulnerable "None"]
[Deal "N:AKQJ.T98.765.432 T987.AKQ.JT9.876 654.J765.AKQ.AT9 32.432.8432.KQJ5"]
'''
# The fixture is synthetic; verify parser independently and use generated valid hands for game states.
init="""(() => {window.cacheWorkers=[]; window.Worker=class{constructor(url){this.url=String(url);window.cacheWorkers.push(this)}postMessage(m){this.sent=m;}terminate(){}};})();"""
# The network facade is deliberately mocked after page load. Real render/action logic is untouched.
host_init="""() => {myRole='host';currentRoomCode='4821';myParticipantId='host';roomCreatorName='Guizou';participants=[{id:'host',name:'Guizou',avatarColor:'#248cbc'},{id:'guest',name:'Partenaire',avatarColor:'#0b8075'},{id:'kib',name:'Spectateur',avatarColor:'#8a7032'}];seatAssignment={N:'guest',E:null,S:'host',W:null};rememberPlayRecentRoom=()=>{};markHostingPregame=()=>{};peerConn={isConnected:()=>true,send:()=>{},broadcast:()=>{},conns:[],disconnect:()=>{}};schedulePonsClientPreload=()=>{};preparePendingStatisticalParPrewarm=()=>{};resetContractChancePrewarmPipeline=()=>{};saveHostGameStateToStorage=()=>{};ensureLocalExactDdForDeal=()=>{};contractChanceQueueForDeal=()=>{};maybeRobotBid=()=>{};fetchRandomDealsFromPool=async()=>null;startRandomDealPriorityPrecompute=()=>{};kickOffBackgroundDD=()=>{};triggerRandomDealPoolReplenish=()=>{};robotBiddingMode='smart';robotEngine='creole-auto';lobbyChatAutoOpened=true;enterLobbyScreen();document.getElementById('lobbyRoomCodeInline').textContent='4821';}"""
game_init="""() => {deals=generateRandomDeals(8,seatAssignment,{});boardIndex=0;auctionHistory=[{seat:'N',call:'1H'},{seat:'E',call:'PASS'}];deals[0].auctionHistory=auctionHistory;mySeats=['S'];autoPassSeats=['E','W'];hostSeeAllHands=false;showHandStrip=false;showHcp=false;showKr=false;showLedgerNames=false;useFrenchRanks=false;creoleServerRoom=false;enterGameScreen();}"""
def click(p,sel):
 p.locator(sel).click(timeout=5000)
def view(p,sel):assert p.locator(sel).is_visible(),sel
def hidden(p,sel):assert not p.locator(sel).is_visible(),sel
def snap(p,name,w,full=True):
 p.screenshot(path=str(OUT/f'{name}-{w}.png'),full_page=full,animations='disabled')
def no_overflow(p,w,label):
 r=p.evaluate("""() => ({doc:document.documentElement.scrollWidth,w:innerWidth,visible:[...document.querySelectorAll('.screen *')].filter(e=>e.getClientRects().length&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden'&&e.getBoundingClientRect().right>innerWidth+2).map(e=>[e.id,e.className,Math.round(e.getBoundingClientRect().right)]).slice(0,20)})""")
 assert r['doc']==w,(label,r)
def menu(p,open=True):
 d=p.locator('.ux-table-menu')
 if (d.get_attribute('open') is not None)!=open:click(p,'.ux-menu-toggle')
def escape(p):p.keyboard.press('Escape')
def modal(p,id):
 view(p,id)
 p.keyboard.press('Escape')
 hidden(p,id)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking'])
 output=[]
 for w,h,mob in [(320,568,True),(390,844,True),(768,1024,True),(1440,900,False),(1920,1080,False)]:
  c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=mob,has_touch=mob,service_workers='block',accept_downloads=True)
  c.add_init_script("localStorage.setItem('PLAY-beta:v1:bridgeBidResponsiveUiV1','true');"+init);p=c.new_page();errors=[];external=[];p.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if not u.startswith(url): external.append(u);return r.abort()
   if u.endswith('/donnes/catalogue.json'):return r.fulfill(json=['ui-fixture.pbn'])
   if u.endswith('/donnes/ui-fixture.pbn'):return r.fulfill(body=PBN,content_type='text/plain')
   return r.continue_()
  c.route('**/*',route);p.goto(url+'/',wait_until='domcontentloaded');p.wait_for_timeout(300)
  cases=[]
  try:
   if mob:
    hidden(p,'#mobileRoomCodeKeypad')
    click(p,'#joinCodeInput');view(p,'#mobileRoomCodeKeypad')
    for digit in '4821':click(p,f'[data-ui-click="join-code-digit"][data-digit="{digit}"]')
    assert p.locator('#joinCodeInput').input_value()=='4821';hidden(p,'#mobileRoomCodeKeypad')
    click(p,'#uxRoomCodeKeypadDisclosure summary');click(p,'[data-ui-click="join-code-backspace"]')
    assert p.locator('#joinCodeInput').input_value()=='482'
    click(p,'#uxRoomCodeKeypadDisclosure summary')
   else:
    p.locator('#joinCodeInput').fill('4821');assert p.locator('#joinCodeInput').input_value()=='4821'
   cases.append('code clavier')
   click(p,'#screen-landing [data-ui-click="report-entry-bug"]');view(p,'#entryDiagnosticCopy');click(p,'#entryDiagnosticClose')
   cases.append('diagnostic fermer')
   snap(p,'landing',w)
   p.evaluate(host_init);p.wait_for_timeout(200)
   view(p,'#dealLibraryGroup');assert p.locator('#dealLibrarySelect option').count()==2
   hidden(p,'#hostShortNtModeGroup');view(p,'#robotEngineSelect')
   assert p.locator('#robotEngineSelect option').all_text_contents()==['PONS v2.61','BRL-SL','Creole']
   click(p,'#randomDealConstraintsToggle');view(p,'#randomDealConstraintsPanel')
   click(p,'#randomDealConstraintsToggle');hidden(p,'#randomDealConstraintsPanel')
   p.locator('#dealLibrarySelect').select_option('ui-fixture.pbn')
   p.wait_for_function("pendingParsedSource==='library:ui-fixture.pbn' && pendingOrderedDeals?.length===1",timeout=5000)
   p.locator('#dealFileInput').set_input_files({'name':'test-local.pbn','mimeType':'text/plain','buffer':PBN.encode()})
   p.wait_for_function("pendingParsedSource?.name==='test-local.pbn' && pendingOrderedDeals?.length===1",timeout=5000)
   assert p.locator('#dealLibrarySelect').input_value()==''
   cases.extend(['chargement bibliothèque réel local simulé','import PBN réel'])
   click(p,'#generateRandomDealsBtn')
   p.wait_for_function("pendingParsedSource==='random' && pendingOrderedDeals?.length===8",timeout=5000)
   p.wait_for_function("!document.getElementById('startGameBtn').disabled",timeout=5000)
   cases.append('génération locale réelle')
   p.evaluate("""() => {setDealStatusReady('8 donnes prêtes',true);}""")
   assert p.locator('#startGameBtn').is_enabled()
   start=p.locator('#startGameBtn').bounding_box();assert start['y']+start['height']<=h+1,(w,start)
   click(p,'#dealPreviewBtn');view(p,'#dealPreviewModal');snap(p,'preview',w)
   click(p,'[data-ui-click="close-deal-preview"]');hidden(p,'#dealPreviewModal')
   # actual seat select dropdown opens, without submitting any external mutation.
   sel=p.locator('#seatAssignmentGrid button.seat-occupant-chip').first
   if not sel.count():sel=p.locator('#seatAssignmentGrid button').first
   sel.click();view(p,'#seatAssignmentGrid .seat-dropdown-menu:visible');p.locator('#myNameInput').click()
   cases.extend(['bibliothèque visible','paramètres moteur/1SA','contraintes','aperçu donnes','sièges','lancer prêt visible'])
   snap(p,'lobby',w)
   p.evaluate(game_init);p.wait_for_timeout(150);p.evaluate('window.scrollTo(0,0)')
   no_overflow(p,w,'single hand')
   bid=p.locator('#biddingBox').bounding_box();assert bid['y']+bid['height']<=h+2,(w,bid)
   assert p.locator('#biddingBox .call-btn').count()>=15
   for btn in p.locator('#biddingBox .call-btn').all():
    r=btn.bounding_box();assert r['width']>=43.8 and r['height']>=43.8,(w,r)
   snap(p,'table',w);cases.append('main et 15 touches')
   # Complete one bid through original UI action dispatcher, no actual transport.
   click(p,'[data-ui-click="select-bid-level"][data-level="2"]')
   click(p,'[data-ui-click="select-bid-strain"][data-strain="S"]')
   assert p.evaluate("auctionHistory.at(-1).call")=='2S'
   cases.append('2♠ via deux clics')
   p.evaluate(game_init)
   click(p,'#boardOverviewBtn');view(p,'#boardOverviewModal');snap(p,'overview',w);escape(p);hidden(p,'#boardOverviewModal')
   cases.append('vue ensemble clavier')
   menu(p);view(p,'#hostSeeAllHandsBtn')
   for id in ['frenchRanksToggleBtn','hcpToggleBtn','krToggleBtn','ledgerNamesToggleBtn','handStripToggleBtn']:
    before=p.locator('#'+id).get_attribute('aria-pressed');click(p,'#'+id);assert p.locator('#'+id).get_attribute('aria-pressed')!=before
   menu(p,False);view(p,'#myHandsContainer.hand-strip-mode');assert p.locator('#myHandsContainer .mini-bridge-card').count()==13
   snap(p,'strip',w)
   menu(p);click(p,'#handStripToggleBtn');click(p,'#hostSeeAllHandsBtn');menu(p,False);view(p,'#allHandsDiagram');assert p.locator('#allHandsDiagram .hand-card').count()==4
   snap(p,'four-hands',w);no_overflow(p,w,'4 hands')
   menu(p);click(p,'#hostSeeAllHandsBtn');click(p,'#seatReorgBtn');view(p,'#seatReorgModal');snap(p,'reorg',w);click(p,'[data-ui-click="cancel-seat-reorg"]');hidden(p,'#seatReorgModal')
   menu(p,False);cases.extend(['FR/HCP/K&R/noms/bandeau','4 mains','réorganisation sièges'])
   p.evaluate("""() => {mySeats=['N','S'];seatAssignment.N='host';renderBoard();}""");assert p.locator('#myHandsContainer .hand-card').count()==2
   snap(p,'two-hands',w);no_overflow(p,w,'2 hands')
   p.evaluate(game_init)
   p.evaluate("""() => {auctionHistory=['1C','1D','1H','1S','1NT','2C','2D','2H','2S','2NT','3C','3D','3H','3S','3NT'].map((call,i)=>({seat:SEATS[i%4],call}));deals[0].auctionHistory=auctionHistory;renderBoard();}""")
   assert p.evaluate("""() => {const e=document.querySelector('.ux-auction-history');return e.scrollHeight-e.clientHeight-e.scrollTop<3;}""")
   snap(p,'long-auction',w);cases.extend(['2 mains','historique long scroll'])
   p.evaluate(game_init)
   p.evaluate("""() => {const d=deals[0];d.ddTable=Object.fromEntries(['N','S','H','D','C'].map((x,i)=>[x,{N:8+i%2,E:5,S:8+i%2,W:5}]));auctionHistory=[{seat:'N',call:'1H'},{seat:'E',call:'PASS'},{seat:'S',call:'2H'},{seat:'W',call:'PASS'},{seat:'N',call:'PASS'},{seat:'E',call:'PASS'}];d.auctionHistory=auctionHistory;renderBoard();}""")
   view(p,'#contractResult');view(p,'#allHandsDiagram');view(p,'#contractResult .dd-table');snap(p,'final',w);no_overflow(p,w,'final')
   # Render real sidecar with synthetic probability data (not a statistical calculation).
   p.evaluate("""() => {
      const origTargets=relevantContractChanceSidecarTargets,origProgress=contractChanceTargetProgress;
      relevantContractChanceSidecarTargets=()=>['N','S','H','D','C'].flatMap(strain=>SEATS.map(declarer=>({kind:'optimal',side:['N','S'].includes(declarer)?'NS':'EW',strain,rowStrain:strain,level:2,declarer})));
      contractChanceTargetProgress=(_d,_c,t)=>({n:24,goal:72,done:false,successPct:{N:98,S:48,E:87,W:26}[t.declarer],text:'98% - 24/72'});
      try{renderContractChanceSidecar(document.querySelector('#contractResult'),currentDeal(),determineContract(auctionHistory));}finally{relevantContractChanceSidecarTargets=origTargets;contractChanceTargetProgress=origProgress;}
   }""")
   view(p,'#contractResult .dd-chance-sidecar.is-visible')
   assert p.locator('#contractResult .dd-chance-value').count()>=10
   no_overflow(p,w,'statistical sidecar')
   assert p.evaluate("""() => {
      const rows=[...document.querySelectorAll('#contractResult .dd-chance-row')].map(e=>e.getBoundingClientRect());
      return rows.slice(1).every((r,i)=>r.top>=rows[i].bottom-1);
   }"""),'overlapping statistics'

   snap(p,'statistics',w);cases.append('statistiques multidéclarants (synthetiques)')

   click(p,'#dealExportBtn');view(p,'#exportChoiceModal');click(p,'[data-ui-click="close-export-choice"]')
   menu(p);view(p,'#exportSessionBtn');click(p,'#exportSessionBtn');view(p,'#exportChoiceModal')
   with p.expect_download(timeout=5000) as ev: click(p,'[data-ui-click="export-choice-local"]')
   assert ev.value.suggested_filename.endswith('.pbn')
   menu(p,False);cases.extend(['résultat/PAR/double mort','export donne','export session local'])
   click(p,'#screen-game .play-connection-chip');view(p,'#connectionDetailsModal');escape(p);hidden(p,'#connectionDetailsModal')
   if mob:
    if p.locator('#chatPanel').is_visible():click(p,'#chatToggleBtn')
    click(p,'#chatToggleBtn')
   else:menu(p);click(p,'.ux-chat-shortcut');menu(p,False)
   view(p,'#chatPanel');snap(p,'chat',w);cases.extend(['diagnostic réseau','chat'])
   # Role gates: guest cannot launch, reset, rotate or reveal all hands. Kibitz does see all.
   p.evaluate("""() => {myRole='guest';myParticipantId='guest';mySeats=['N'];hostSeeAllHands=false;showHandStrip=false;deals=null;enterLobbyScreen()}""")
   hidden(p,'#uxLobbyLaunch');hidden(p,'#hostSetupPanel')
   p.evaluate("""() => {deals=generateRandomDeals(8,seatAssignment,{});boardIndex=0;auctionHistory=[];deals[0].auctionHistory=auctionHistory;mySeats=['N'];enterGameScreen()}""")
   menu(p);hidden(p,'#hostSeeAllHandsBtn');hidden(p,'#seatReorgBtn');hidden(p,'#resetAuctionBtn');hidden(p,'#rotateSeatsBtn');menu(p,False)
   p.evaluate("""() => {mySeats=[];myParticipantId='kib';renderBoard()}""")
   view(p,'#allHandsDiagram');assert p.locator('#allHandsDiagram .hand-card').count()==4
   snap(p,'kibbitz',w);cases.extend(['invité droits','spectateur 4 mains'])
   assert not errors,errors;assert not any('railway.app' in x for x in external),external
   output.append({'width':w,'height':h,'cases':cases,'bid':[round(bid['y']),round(bid['y']+bid['height'])],'externalBlocked':len(external)})
  except Exception:
   print('FAIL',w,cases,errors,file=sys.stderr);snap(p,'FAIL',w);raise
  finally:c.close()
 b.close()
print(json.dumps(output,indent=2,ensure_ascii=False))
