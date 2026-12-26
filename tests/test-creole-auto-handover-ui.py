"""Browser regression on locally built PLAY-beta with mocked workers/remote engine.
Execute as: CHROMIUM=/tmp/chromium python test-creole-auto-handover-ui.py http://127.0.0.1:19442
"""
import sys, os, json
from playwright.sync_api import sync_playwright
url=sys.argv[1]
init="""(() => {
 const NativeWorker=window.Worker; window.cacheWorkers=[];
 window.Worker=class extends NativeWorker {
   constructor(url,options){
    if (!String(url).includes('cache-preload-worker.mjs')) {super(url,options);return;}
    const fake={terminated:false,postMessage(m){this.sent=m;},terminate(){this.terminated=true;},emit(kind){this.onmessage({data:{kind}});}};
    window.cacheWorkers.push(fake); return fake;
   }
 };
})();"""
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking'])
 results=[]
 for width,height,mobile in [(320,568,True),(390,844,True),(768,1024,True),(1440,900,False)]:
  c=browser.new_context(viewport={'width':width,'height':height},is_mobile=mobile,has_touch=mobile,service_workers='block')
  c.add_init_script(init);requests=[]; errors=[]
  def route(r):
   requests.append(r.request.url)
   return r.continue_() if r.request.url.startswith(url) else r.abort()
  c.route('**/*',route);p=c.new_page();p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url+'/',wait_until='domcontentloaded');p.wait_for_function('window.cacheWorkers.length===1')
  box=p.locator('#creoleLandingCacheCheckbox');assert box.is_visible() and box.is_checked()
  assert p.evaluate('cacheWorkers.map(w=>w.sent.download)')==[True]
  assert p.locator('#screen-landing').is_visible()
  p.evaluate("""() => { Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'hidden'});document.dispatchEvent(new Event('visibilitychange')); }""")
  assert p.evaluate('cacheWorkers[0].terminated') is False
  p.evaluate("""() => { Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'visible'});document.dispatchEvent(new Event('visibilitychange')); }""")
  assert p.evaluate('cacheWorkers.length')==1
  p.evaluate("cacheWorkers[0].emit('ready')")
  assert p.evaluate("autoCacheState")=="ready"
  assert p.evaluate('cacheWorkers.length')==1
  assert p.locator('#screen-landing').is_visible()
  assert not any('railway.app' in x for x in requests)
  assert not errors,errors
  results.append({'width':width,'height':height,'automaticDownload':True,'backgroundContinues':True,'noRailway':True})
  c.close()
 browser.close()
print(json.dumps(results))
