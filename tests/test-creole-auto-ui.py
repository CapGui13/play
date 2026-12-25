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
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking'])
 remote=[];requested=[];state={'cloud':None,'version':0};c=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
 def route(r):
   req=r.request;u=req.url;requested.append(u)
   if u.startswith(url):return r.continue_()
   if u=='https://play-creole-public-production.up.railway.app/api/ask':
    heads={'Access-Control-Allow-Origin':url,'Access-Control-Expose-Headers':'Retry-After','Access-Control-Allow-Headers':'authorization,content-type,x-creole-request-id','Access-Control-Allow-Methods':'POST'}
    if req.method=='OPTIONS':return r.fulfill(status=204,headers=heads)
    b=req.post_data_json;remote.append(b);v='creole-onnx-1.31.1-e0ce3c26'
    if b['action']=='auth':return r.fulfill(status=200,headers=heads,json={'token':'a'*32,'expiresIn':3600,'version':v})
    if b['action']=='ready':return r.fulfill(status=200,headers=heads,json={'ready':True,'version':v})
    return r.fulfill(status=200,headers=heads,json={'call':'PASS','version':v})
   if 'vercel.app' in u:
    if req.method=='OPTIONS':return r.fulfill(status=204,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'})
    if req.method=='PUT':
     b=req.post_data_json or {};state['cloud']=b.get('state');state['version']+=1;return r.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*'},json={'version':state['version']})
    if req.method=='GET' and state['cloud'] and '/session' in u:return r.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*'},json={'version':state['version'],'state':state['cloud']})
    return r.fulfill(status=200,headers={'Access-Control-Allow-Origin':'*'},json={'ok':True,'files':[],'catalogue':[]})
   return r.abort()
 c.route('**/*',route)
 def openpage():
  p=c.new_page();p.set_default_timeout(25000);p.on('pageerror',lambda e:errors.append(str(e)));p.goto(url+'/',wait_until='domcontentloaded');p.locator('#createRoomBtn').wait_for()
  p.evaluate("""()=>{window.__messages=[];BridgePeerConnection=class FixturePeer{constructor(h){this.handlers=h;this.conns=[];this.signalingOpen=true;this.connected=true;}createRoom(){rememberSessionAccessKey('4242','x'.repeat(32));rememberSessionHostWriteKey('4242','y'.repeat(32));setTimeout(()=>this.handlers.onOpen('host','4242'),0);}isConnected(){return this.connected;}send(m){window.__messages.push(m);}sendExcept(m){this.send(m);}destroy(){this.connected=false;}manualReconnect(){this.connected=true;}};}""")
  return p
 def lobby(p):
  p.locator('#createRoomBtn').click();p.locator('#robotEngineSelect').wait_for();assert p.locator('#robotEngineSelect').input_value()=='creole-auto'
  p.locator('.seat-box[data-seat="S"]').click();p.locator('.seat-dropdown-option[data-seat="S"][data-participant-id="host"]').click();p.locator('#dealFileInput').set_input_files({'name':'test.pbn','mimeType':'text/plain','buffer':pbn()});p.locator('#startGameBtn').wait_for();assert not p.locator('#startGameBtn').is_disabled()
 def launch(p):
  p.locator('#startGameBtn').click();p.locator('#screen-game').wait_for();p.locator('#turnIndicator').filter(has_text='À vous').wait_for()
 p=openpage();assert p.evaluate('robotEngine')=='creole-auto';assert not p.locator('#creoleLandingCacheCheckbox').is_checked();p.wait_for_function("autoCacheState==='missing' || autoCacheState==='error'")
 assert not any('.onnx' in x or 'ort-wasm-simd-threaded.wasm' in x for x in requested)
 lobby(p);launch(p);assert len([x for x in remote if x['action']=='bid'])==2
 assert p.evaluate("autoBackendForDeal(deals[0])")== 'server'
 assert p.evaluate("buildCloudStatePayload().creoleAutoRoom===true")
 # Enable after first board began; use actual model to populate cache while server board remains pinned.
 p.evaluate("uiSetCreoleCacheEnabled(true)")
 p.wait_for_function("creoleEngine?.isReady()",timeout=90000)
 assert p.evaluate("autoBackendForDeal(deals[0])")== 'server'
 before=len(remote)
 assert p.evaluate("autoBackendForDeal(deals[1])")=='local'
 r=p.evaluate("async()=>{const d=deals[1];return await decideConfiguredRobotCall(d.dealer,d,[],autoPassSeats)}")
 assert r['engine']=='creole' and len(remote)==before
 assets=[x for x in requested if '.onnx?' in x or 'ort-wasm-simd-threaded.wasm?' in x];assert len(assets)==2,assets
 out.append({'mobileDefault':'auto/server without download','remoteFirstBoardPinned':True,'localNextBoard':r['call'],'realModelAssets':len(assets),'noRemoteCallForLocalDecision':True})
 p.close();state['cloud']=None;remote.clear();before=len(requested)
 p=openpage();p.wait_for_function("autoCacheState==='ready'",timeout=90000);lobby(p);p.wait_for_function("creoleEngine?.isReady()",timeout=90000);launch(p)
 assert not remote,remote
 assert not any('.onnx?' in x or 'ort-wasm-simd-threaded.wasm?' in x for x in requested[before:]),requested[before:]
 out.append({'reloadWarmCache':True,'noServerWake':True,'noAssetRedownload':True,'actualAuction':p.evaluate('deals[0].auctionHistory')})
 p.close();c.close();browser.close()
assert not errors,errors
print(json.dumps({'pass':True,'scenarios':out,'pageErrors':errors},ensure_ascii=False));Path('test-creole-auto-results.json').write_text(json.dumps({'pass':True,'scenarios':out,'pageErrors':errors},indent=2))
