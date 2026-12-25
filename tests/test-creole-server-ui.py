import json,sys,random,time,os
from pathlib import Path
from playwright.sync_api import sync_playwright
url=sys.argv[1]; out=[]; errors=[]
random.seed(12345)
def pbn():
 result=[]
 for i in range(2):
  cards=[(s,r) for s in 'SHDC' for r in 'AKQJT98765432'];random.shuffle(cards);hands=[]
  for n in range(4):
   h=cards[n*13:(n+1)*13];hands.append('.'.join(''.join(r for r in 'AKQJT98765432' if (s,r) in h) for s in 'SHDC'))
  result.append(f'[Event "Fixture"]\n[Board "{i+1}"]\n[Dealer "N"]\n[Vulnerable "None"]\n[Deal "N:{" ".join(hands)}"]\n[Scoring "IMP"]\n')
 return '\n'.join(result).encode()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking']);
 for width,height in [(390,844),(768,1024),(1440,900)]:
  remote=[]; blocked=[]; externally=[]; requested=[]; state={'mode':'rate-once','version':0,'cloud':None};c=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<900,service_workers='block');c.add_init_script("localStorage.setItem('bridgeBidRobotEngine','creole-server');")
  def route(r):
   req=r.request;u=req.url;requested.append(u)
   if u.startswith(url): return r.continue_()
   if u=='https://play-creole-public-production.up.railway.app/api/ask':
    if req.method=='OPTIONS':return r.fulfill(status=204,headers={'Access-Control-Allow-Origin':url,'Access-Control-Allow-Headers':'authorization,content-type,x-creole-request-id','Access-Control-Allow-Methods':'POST','Access-Control-Max-Age':'600','Access-Control-Expose-Headers':'Retry-After'})
    b=req.post_data_json;remote.append(b);v='creole-onnx-1.31.1-e0ce3c26';heads={'Access-Control-Allow-Origin':url,'Access-Control-Expose-Headers':'Retry-After'}
    if b['action']=='auth':return r.fulfill(status=200,headers=heads,json={'token':'a'*32,'expiresIn':3600,'version':v})
    if b['action']=='ready':return r.fulfill(status=200,headers=heads,json={'ready':True,'version':v})
    if state['mode']=='rate-once':state['mode']='ok';return r.fulfill(status=429,headers={**heads,'Retry-After':'1'},json={'error':'rate-limited'})
    return r.fulfill(status=200,headers=heads,json={'call':'PASS','version':v})
   if 'vercel.app' in u:
    externally.append({'method':req.method,'url':u.split('?')[0],'participant':bool(req.headers.get('x-bridge-participant-id'))})
    if req.method=='OPTIONS':return r.fulfill(status=204,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'})
    if req.method=='PUT':
     b=req.post_data_json or {};state['cloud']=b.get('state');state['version']+=1;return r.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*'},json={'version':state['version']})
    if req.method=='GET' and state['cloud'] and '/session' in u:return r.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*'},json={'version':state['version'],'state':state['cloud']})
    return r.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*'},json={'ok':True,'files':[],'catalogue':[]})
   blocked.append(u);return r.abort()
  c.route('**/*',route);p=c.new_page();p.set_default_timeout(12000);p.on('pageerror',lambda e:errors.append(str(e)));p.goto(url+'/',wait_until='domcontentloaded');p.locator('#createRoomBtn').wait_for()
  p.evaluate("""()=>{window.__messages=[];BridgePeerConnection=class FixturePeer{constructor(h){this.handlers=h;this.conns=[];this.signalingOpen=true;this.connected=true;}createRoom(){rememberSessionAccessKey('4242','x'.repeat(32));rememberSessionHostWriteKey('4242','y'.repeat(32));setTimeout(()=>this.handlers.onOpen('host','4242'),0);}isConnected(){return this.connected;}send(m){window.__messages.push(m);}sendExcept(m){this.send(m);}destroy(){this.connected=false;}manualReconnect(){this.connected=true;}};}""")
  p.locator('#createRoomBtn').click();p.locator('#robotEngineSelect').wait_for();p.locator('#robotEngineSelect').select_option('creole-server');assert 'serveur' in p.locator('#creoleEngineStatus').inner_text().lower();assert len(remote)==0
  p.locator('.seat-box[data-seat="S"]').click();p.locator('.seat-dropdown-option[data-seat="S"][data-participant-id="host"]').click();p.locator('#dealFileInput').set_input_files({'name':'test.pbn','mimeType':'text/plain','buffer':pbn()});p.locator('#startGameBtn').wait_for();deadline=time.time()+12
  while p.locator('#startGameBtn').is_disabled() and time.time()<deadline:time.sleep(.1)
  assert not p.locator('#startGameBtn').is_disabled(),p.locator('#hostSetupPanel').inner_text();p.locator('#startGameBtn').click();
  try:p.locator('#screen-game').wait_for()
  except Exception:
   print('DEBUG',json.dumps({'remote':remote,'errors':errors,'panel':p.locator('#hostSetupPanel').inner_text(),'blocked':blocked,'status':p.locator('#creoleEngineStatus').inner_text()},ensure_ascii=False),flush=True);raise
  p.locator('#remoteCreoleStatus').wait_for();assert 'Limitation temporaire' in p.locator('#remoteCreoleStatusText').inner_text();assert len([x for x in remote if x['action']=='bid'])==1
  deadline=time.time()+4
  while p.locator('#remoteCreoleRetry').is_disabled() and time.time()<deadline:time.sleep(.1)
  assert not p.locator('#remoteCreoleRetry').is_disabled();p.locator('#remoteCreoleRetry').click();p.locator('#turnIndicator').filter(has_text='À vous').wait_for();assert len([x for x in remote if x['action']=='bid'])==3;assert p.evaluate('deals[1].auctionHistory.length')==0
  assert all(set(x['position'])=={'hand','history','dealer','vul','system','theirSystem'} and len(x['position']['hand'].replace('.',''))==13 for x in remote if x['action']=='bid');assert not any('.onnx' in x or 'ort-wasm' in x for x in requested)
  # User-visible table retains existing bidding box, hands, navigation; screenshot proof.
  p.screenshot(path=f'play-creole-server-{width}.png');assert p.locator('#biddingBox').is_visible();before=len(remote)
  # Fixture guest path runs existing UI actions with actual live P2P send, never engine or participant PUT.
  p.evaluate("""()=>{myRole='guest';myParticipantId='gfixture';participants.push({id:'gfixture',name:'Fixture guest'});seatAssignment.S='gfixture';mySeats=['S'];peerConn.connected=true;renderBoard();}""")
  p.evaluate("()=>{document.getElementById('chatInput').value='fixture chat';uiSendChatMessage();}");assert p.evaluate("window.__messages.some(x=>x.type==='chat'&&x.text==='fixture chat')")
  p.locator('[data-ui-click="make-call"][data-call="PASS"]').click();assert p.evaluate("window.__messages.some(x=>x.type==='call'&&x.seat==='S'&&x.call==='PASS')");assert len(remote)==before
  # Direct participant PUT defense (real session-storage function) refuses before network, even if host key exists.
  n=len(externally);assert p.evaluate("async()=>await pushSessionState('4242',{creoleServerRoom:true},0,{participantCredential:{participantId:'gfixture',reconnectSecret:'fixture-proof'}})") is None;assert len(externally)==n
  p.evaluate("()=>{peerConn.connected=false;document.getElementById('chatInput').value='draft while disconnected';uiSendChatMessage();renderBoard();}");assert p.locator('#remoteCreoleStatusText').inner_text().find('l’hôte doit rester connecté')>=0;assert p.locator('#chatInput').input_value()=='draft while disconnected';assert len(remote)==before
  out.append({'width':width,'remoteBids':len([x for x in remote if x['action']=='bid']),'noOtherBoardPrecalc':True,'guestP2PCallAndChat':True,'guestParticipantPutBlocked':True,'noGuestModelCalls':True,'retryManual':True});c.close()
 browser.close()
assert not errors,errors
print(json.dumps({'pass':True,'scenarios':out,'pageErrors':errors},ensure_ascii=False));Path('test-creole-server-ui-results.json').write_text(json.dumps({'pass':True,'scenarios':out,'pageErrors':errors},indent=2))
