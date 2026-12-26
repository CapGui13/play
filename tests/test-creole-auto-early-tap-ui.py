"""Regression through actual PLAY landing checkbox. Run against locally packaged PLAY-beta."""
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
 for width,height in [(320,568),(390,844),(768,1024)]:
  c=browser.new_context(viewport={'width':width,'height':height},is_mobile=True,has_touch=True,service_workers='block')
  c.add_init_script("localStorage.setItem('PLAY-beta:v1:bridgeBidCreoleCacheEnabled','false');"); c.add_init_script(init);requests=[]; errors=[]
  def route(r):
   requests.append(r.request.url)
   return r.continue_() if r.request.url.startswith(url) else r.abort()
  c.route('**/*',route);p=c.new_page();p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url+'/',wait_until='domcontentloaded');p.wait_for_function('window.cacheWorkers.length===1')
  box=p.locator('#creoleLandingCacheCheckbox');assert box.is_visible() and not box.is_checked()
  box.check();assert box.is_checked();assert p.evaluate('cacheWorkers.map(w=>w.sent.download)')==[False]
  p.evaluate("cacheWorkers[0].emit('missing')")
  p.wait_for_function('cacheWorkers.length===2',timeout=5000)
  assert p.evaluate('cacheWorkers.map(w=>w.sent.download)')==[False,True]
  assert p.locator('#screen-landing').is_visible()
  assert not any('railway.app' in x for x in requests)
  p.evaluate("cacheWorkers[1].emit('missing')")
  assert p.evaluate('cacheWorkers.length')==2
  assert not errors,errors
  results.append({'width':width,'height':height,'earlyOptInOnLanding':True,'oneDownloadEnabledWorker':True,'noRailway':True})
  c.close()
 browser.close()
print(json.dumps(results))
