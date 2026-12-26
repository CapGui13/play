"""Local-only browser recipe: actual V12 WASM worker candidate with isolated opt-in mask."""
import os, json, pathlib, threading, functools, http.server
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).parent/'browser-mask-fixture'
handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root.absolute()))
class Quiet(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(root.absolute()),**kwargs)
 def log_message(self,*args):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=srv.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(srv.server_address[1])+'/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking']);c=b.new_context(service_workers='block');c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort());page=c.new_page();page.goto(url)
 result=page.evaluate('''async () => {
 const positions=await (await fetch('./positions.json')).json();let w,seq=0;
 function newWorker(){w=new Worker('./creole/v1/creole-worker-sef-candidate.mjs',{type:'module'});}
 function ask(kind,fields={}){return new Promise((resolve,reject)=>{let id=++seq;const t=setTimeout(()=>{w.removeEventListener('message',on);reject(Error('timeout '+kind));},60000);function on(e){if(e.data.id!==id||e.data.kind==='progress')return;clearTimeout(t);w.removeEventListener('message',on);resolve(e.data);}w.addEventListener('message',on);w.postMessage({id,kind,...fields});})}
 function check(x,msg){if(!x)throw Error(msg);}
 newWorker();let t=performance.now();const r=await ask('sef-ready');const cold=performance.now()-t;check(r.ok&&r.capabilities?.maskedBid&&r.capabilities?.protocol==='creole-sef-mask-v1','ready '+JSON.stringify(r));
 let bad=await ask('sef-bid',{packet:{...positions[0].packet,position:{...positions[0].packet.position,otherHands:['hidden']}}});check(!bad.ok&&bad.code==='invalid-position','private data guard');bad=await ask('sef-bid',{packet:{...positions[0].packet,allowedCalls:['PASS','PASS']}});check(!bad.ok&&bad.code==='invalid-mask','mask guard');check((await ask('sef-count')).count===0,'early rejection');let masks=0,native=0;
 for(const row of positions){const a=await ask('sef-bid',{packet:row.packet});check(a.ok&&a.call===row.expected,'masked candidate '+JSON.stringify({a,row}));if(row.packet.allowedCalls)masks++;else if(native<20){const n=await ask('bid',{position:row.packet.position});check(n.ok&&n.call.replace(/N$/,'NT')===a.call,'native parity');native++;}}
 check((await ask('sef-count')).count===positions.length,'one inference per bid');w.terminate();newWorker();t=performance.now();let hit=await ask('sef-ready',{cachedOnly:true});const warm=performance.now()-t;check(hit.ok&&hit.capabilities.maskedBid,'cache-only warm reload');const sample=await ask('sef-bid',{packet:positions.at(-1).packet});check(sample.ok&&sample.call===positions.at(-1).expected,'warm decision parity');w.terminate();return {positions:positions.length,masks,actualResearchInferences:positions.length+1,nativeComparisons:native,rejections:2,coldMs:Math.round(cold),warmMs:Math.round(warm),cacheOnly:true,externalNetwork:false};
 }''');print(json.dumps(result));c.close();b.close()
srv.shutdown()
