"""Refonte v12 combined dock hit testing — actual PLAY, all external routes blocked."""
import os,sys,json
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).with_name('test-play-ui-toggle.py').read_text()
exec(base.split('with sync_playwright() as pw:')[0])
OUT=Path(os.environ.get('PLAY_UX_SCREENSHOTS','recette-docks'));OUT.mkdir(exist_ok=True)
def geometry(p):
 return p.evaluate("""() => {
 const sels=['.hands-panel','.auction-panel','#biddingBox','.ux-table-menu','#chatPanel'];
 const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
 const d=Object.fromEntries(sels.map(s=>[s,rect(document.querySelector(s))]));
 const shown=s=>d[s].w>0&&d[s].h>0;
 const overlap=(a,b)=>Math.max(0,Math.min(d[a].right,d[b].right)-Math.max(d[a].x,d[b].x))*Math.max(0,Math.min(d[a].bottom,d[b].bottom)-Math.max(d[a].y,d[b].y));
 const visibleKeys=[...document.querySelectorAll('#biddingBox button')].filter(e=>e.getClientRects().length);
 const hits=visibleKeys.map(e=>{e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect(),at=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {text:e.textContent,hit:at===e||e.contains(at)}});
 return {rects:d,overlaps:[['.hands-panel','.ux-table-menu'],['.auction-panel','.ux-table-menu'],['.auction-panel','#chatPanel'],['.ux-table-menu','#chatPanel']].filter(([a,b])=>shown(a)&&shown(b)&&overlap(a,b)>1),badKeys:hits.filter(x=>!x.hit),documentWidth:document.documentElement.scrollWidth,viewport:innerWidth};
 }""")
def assert_geometry(p):
 g=geometry(p)
 assert not g['overlaps'],g
 assert not g['badKeys'],g
 assert g['documentWidth']==g['viewport'],g
 return g
def click_menu(p,open):
 p.locator('.ux-menu-toggle').scroll_into_view_if_needed()
 if p.locator('.ux-table-menu').evaluate('(e)=>e.open')!=open:p.locator('.ux-menu-toggle').click()
 assert p.locator('.ux-table-menu').evaluate('(e)=>e.open')==open
def chat_toggle(p,open):
 if p.locator('#chatPanel').is_visible()!=open:p.locator('#chatToggleBtn').click()
 assert p.locator('#chatPanel').is_visible()==open
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking'])
 results=[]
 for w,h,mob in [(320,568,True),(375,667,True),(390,844,True),(568,320,True),(667,375,True),(844,390,True),(768,1024,True),(1024,768,True),(1280,720,False),(1440,900,False),(1920,1080,False)]:
  c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=mob,has_touch=mob,service_workers='block')
  c.add_init_script(init);p=c.new_page();errors=[];external=[];p.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if not u.startswith(url): external.append(u);return r.abort()
   if u.endswith('/donnes/catalogue.json'):return r.fulfill(json=['ui-fixture.pbn'])
   return r.continue_()
  c.route('**/*',route);p.goto(url+'/',wait_until='domcontentloaded');p.wait_for_function('!!document.querySelector("#playUiLayoutToggle")');p.evaluate('setPlayUiLayout(true,true)');p.evaluate(host_init);p.evaluate(game_init);p.wait_for_timeout(100)
  cases=[]
  try:
   p.evaluate('window.scrollTo(0,0)');before=assert_geometry(p)
   cases.append('table normale')
   for menu,chat in [(True,True),(True,False),(False,False),(False,True)]:
    click_menu(p,menu);chat_toggle(p,chat);p.evaluate('window.scrollTo(0,0)')
    g=assert_geometry(p)
    p.evaluate('window.scrollTo(0,0)')
    if menu and chat:snap(p,f'combined-{h}',w)
    cases.append(f'menu {menu} chat {chat}')
   # Long chat draft + focus and independent dismiss.
   click_menu(p,True);chat_toggle(p,True);p.locator('#chatInput').fill('Brouillon à préserver')
   p.locator('#chatInput').focus();p.keyboard.press('Escape');hidden(p,'#chatPanel');assert p.locator('.ux-table-menu').evaluate('(e)=>e.open')
   assert p.evaluate("document.activeElement.id")== 'chatToggleBtn'
   chat_toggle(p,True);assert p.locator('#chatInput').input_value()=='Brouillon à préserver'
   p.locator('.ux-menu-close').click();assert not p.locator('.ux-table-menu').evaluate('(e)=>e.open');visible(p,'#chatPanel')
   cases.append('fermetures indépendantes + brouillon + focus')
   # Actual bid while both docks open, without closing them first.
   click_menu(p,True);chat_toggle(p,True)
   p.locator('[data-ui-click="select-bid-level"][data-level="2"]').click()
   p.locator('[data-ui-click="select-bid-strain"][data-strain="S"]').click()
   assert p.evaluate("auctionHistory.at(-1).call")=='2S'
   cases.append('annonce réelle 2P avec deux docks ouverts')
   # Four hands and long/history + chat simultaneously.
   p.evaluate(game_init);click_menu(p,True);chat_toggle(p,True)
   for sel in ['#hcpToggleBtn','#krToggleBtn','#hostSeeAllHandsBtn']:p.locator(sel).click()
   visible(p,'#allHandsDiagram');assert p.locator('#allHandsDiagram .hand-card').count()==4
   g=assert_geometry(p);p.evaluate('window.scrollTo(0,0)');snap(p,f'four-hands-{h}',w)
   cases.append('quatre mains HCP K&R + menu + chat')
   # Switch in all states preserving input and app state. Classic chat stays visible.
   set_capture(p);p.locator('#chatInput').fill('Ne pas supprimer');p.locator('#chatInput').focus()
   toggle(p,False);visible(p,'#chatPanel');toggle(p,True);visible(p,'#chatPanel');assert p.locator('#chatInput').input_value()=='Ne pas supprimer';assert_refs(p)
   chat_toggle(p,False);toggle(p,False);visible(p,'#chatPanel');toggle(p,True);hidden(p,'#chatPanel')
   cases.append('double bascule classique, chat fermé/ouvert')
   assert not errors,errors;assert not any('railway.app' in x for x in external),external
   results.append({'size':[w,h],'cases':cases,'normal':before,'combined':g})
   print('PASS',w,h,len(cases),file=sys.stderr)
  except Exception:
   print('FAIL',w,h,cases,errors,file=sys.stderr);snap(p,f'FAIL-{h}',w);raise
  finally:c.close()
 b.close()
print(json.dumps(results,indent=2,ensure_ascii=False))
