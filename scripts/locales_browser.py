"""Offline language and CV privacy checks against the built static UI; APIs are local fixtures."""
import functools, json, os, threading, time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
DIST=ROOT/'apps/builder/dist'
OUT=ROOT/'.checks/locales'; OUT.mkdir(parents=True,exist_ok=True)
CSP=next(line.split(': ',1)[1].strip() for line in (ROOT/'apps/builder/public/_headers').read_text().splitlines() if 'Content-Security-Policy:' in line)
PREVIEWS=[]; LINKS=[]
AUDITS=[]
AXE=Path(os.environ['AXE_PATH']).read_text() if os.environ.get('AXE_PATH') else None
TEMPLATES=[dict(id='plain-cv',name='Plain CV',formula='Synthetic offline fixture',kind='static',fonts=[],slots=[]),dict(id='fixture-2',name='Second fixture',formula='Synthetic offline fixture',kind='still',fonts=[],slots=[])]
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def end_headers(self):
        if not self.path.startswith('/api/preview'):self.send_header('Content-Security-Policy',CSP)
        super().end_headers()
    def json(self,data,status=200):
        self.send_response(status);self.send_header('Content-Type','application/json');self.end_headers();self.wfile.write(json.dumps(data).encode())
    def do_GET(self):
        if self.path=='/api/templates':return self.json({'templates':TEMPLATES})
        if self.path=='/api/session':return self.json({'authenticated':False})
        if self.path.startswith('/api/'):return self.json({'error':'Blocked unexpected offline API'},400)
        if self.path in ['/download','/privacy','/terms']:self.path='/index.html'
        super().do_GET()
    def do_POST(self):
        raw=self.rfile.read(int(self.headers.get('Content-Length',0)))
        if self.path=='/api/preview':
            PREVIEWS.append(json.loads(parse_qs(raw.decode())['payload'][0]))
            self.send_response(200);self.send_header('Content-Type','text/html');self.send_header('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'self'");self.end_headers();self.wfile.write(b'<!doctype html><html lang="en"><title>Offline preview fixture</title><body>PREVIEW regularcv.com</body></html>');return
        if self.path=='/api/link':
            LINKS.append(json.loads(raw));time.sleep(.08);return self.json({'ok':True,'message':'Offline fixture: no email was sent.'},202)
        self.json({'error':'Blocked unexpected mutation'},400)

def ready(page,locale):
    page.wait_for_function('(locale)=>document.documentElement.lang===locale',arg=locale)
    page.locator('a[data-language="'+locale+'"][aria-current="page"]').wait_for()

def fit(page,width):
    scroll=page.evaluate('document.documentElement.scrollWidth')
    if scroll>width+1:
        page.screenshot(path=str(OUT/'overflow.png'),full_page=True)
        raise AssertionError((width,scroll,page.evaluate('navigator.userAgent'),page.locator('html').get_attribute('lang'),page.locator('body').evaluate('(body)=>Array.from(body.querySelectorAll("*")).filter(el=>el.getBoundingClientRect().right>innerWidth+1 && getComputedStyle(el).display!=="none").slice(0,10).map(el=>[el.tagName,el.className,el.getBoundingClientRect().right,el.textContent.slice(0,100)])')))
    assert page.locator('h1').count()==1

def audit(page,engine,width,locale,state):
    if not AXE or engine!='chromium' or width!=360:return
    page.evaluate(AXE)
    violations=page.evaluate('async()=>{const r=await axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21aa"]}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}))}')
    AUDITS.append(dict(locale=locale,state=state,violations=violations))
    assert not violations,(locale,state,violations)

server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(DIST)))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin='http://127.0.0.1:'+str(server.server_port)
locales={'en':'/','ru':'/ru/','zh-Hans':'/zh-hans/','hi':'/hi/'}
results=[]
try:
 with sync_playwright() as p:
  for engine in os.environ.get('LOCALE_ENGINES','chromium,firefox,webkit').split(','):
   browser=getattr(p,engine).launch(**({'channel':os.environ.get('CHROME_CHANNEL','chrome')} if engine=='chromium' else {}))
   for width in map(int,os.environ.get('LOCALE_WIDTHS','360,768,1024,1440').split(',')):
    for locale,path in locales.items():
     context=browser.new_context(viewport={'width':width,'height':900},reduced_motion='reduce')
     context.route('**/*',lambda route:route.continue_() if route.request.url.startswith(origin) or route.request.url.startswith(('data:','blob:')) else route.abort())
     page=context.new_page();errors=[]
     page.on('pageerror',lambda err:errors.append(str(err)))
     page.goto(origin+path);ready(page,locale);page.locator('#aj-paste').wait_for();fit(page,width)
     audit(page,engine,width,locale,'import')
     assert page.locator('link[rel="canonical"]').get_attribute('href')=='https://regularcv.com'+path
     assert page.locator('link[rel="alternate"][hreflang]').count()==5
     labels=json.loads((ROOT/('apps/builder/src/locales/'+locale+'.json')).read_text())
     valve=page.locator('[data-patefona-mount="valve"]');clean=page.locator('[data-patefona-mount="clean"]')
     assert valve.inner_text()==labels['Valve'] and clean.inner_text()==labels['Clean']
     assert labels['1926 Valve'] in page.locator('#aj-patefona-play').inner_text()
     clean.click();assert clean.get_attribute('aria-pressed')=='true'
     assert labels['Clean'] in page.locator('#aj-patefona-play').inner_text()
     valve.click();assert valve.get_attribute('aria-pressed')=='true'
     if locale!='en':assert page.locator('.language-notice').is_visible()
     page.locator('#aj-parse-text').click();assert page.locator('[role="alert"]').is_visible()
     sentinel='Choose layout {0} & 私密 / अपूर्ण черновик'
     page.locator('#aj-paste').fill(sentinel)
     before=len(PREVIEWS);before_links=len(LINKS)
     next_locale='ru' if locale!='ru' else 'hi'
     page.locator('[data-language="'+next_locale+'"]').click();ready(page,next_locale)
     assert page.locator('#aj-paste').input_value()==sentinel
     page.locator('[data-language="'+locale+'"]').click();ready(page,locale)
     assert page.locator('#aj-paste').input_value()==sentinel
     page.go_back();ready(page,next_locale);assert page.locator('#aj-paste').input_value()==sentinel
     page.go_forward();ready(page,locale);assert page.locator('#aj-paste').input_value()==sentinel
     assert len(PREVIEWS)==before and len(LINKS)==before_links
     assert page.evaluate('localStorage.length')==0
     page.locator('#aj-load-sample').click();page.locator('#aj-to-gallery').wait_for()
     audit(page,engine,width,locale,'edit')
     first=page.locator('.main input').first;first.fill(sentinel);first.dispatch_event('input');first.dispatch_event('change')
     page.locator('[data-language="'+next_locale+'"]').click();ready(page,next_locale)
     assert page.locator('.main input').first.input_value()==sentinel
     page.locator('[data-language="'+locale+'"]').click();ready(page,locale)
     assert page.locator('.main input').first.input_value()==sentinel
     assert page.evaluate('localStorage.length')==0
     page.locator('#aj-to-gallery').click();page.locator('#aj-go-download').wait_for();page.locator('iframe').wait_for();fit(page,width)
     audit(page,engine,width,locale,'gallery')
     page.wait_for_function('document.querySelector("iframe")?.getAttribute("sandbox")==="allow-scripts"')
     page.locator('#aj-go-download').click();page.locator('#aj-link-form').wait_for();fit(page,width)
     audit(page,engine,width,locale,'export')
     page.locator('#aj-send-link').click();assert page.locator('#aj-email-err').is_visible()
     page.locator('#aj-email').fill('fixture@example.invalid')
     page.locator('[data-language="'+next_locale+'"]').click();ready(page,next_locale)
     assert page.locator('#aj-email').input_value()=='fixture@example.invalid'
     page.locator('[data-language="'+locale+'"]').click();ready(page,locale)
     page.locator('#aj-send-link').click();page.get_by_text('Offline fixture: no email was sent.').wait_for()
     assert LINKS[-1]['email']=='fixture@example.invalid'
     assert LINKS[-1]['draft']['view']['name']==sentinel
     assert PREVIEWS[-1]['view']==LINKS[-1]['draft']['view']
     page.locator('.top-nav [data-route="/privacy"]').click()
     page.wait_for_function('document.documentElement.lang==="en"')
     assert page.locator('link[rel="canonical"]').get_attribute('href')=='https://regularcv.com/privacy'
     assert page.locator('link[rel="alternate"][hreflang]').count()==0
     page.go_back();ready(page,locale);page.locator('#aj-link-form').wait_for()
     assert page.locator('link[rel="alternate"][hreflang]').count()==5
     assert not errors,errors
     if width==360:page.screenshot(path=str(OUT/(engine+'-'+locale+'-export.png')),full_page=True)
     results.append(dict(engine=engine,width=width,locale=locale,status='PASS'));print(engine,width,locale,'PASS',flush=True);context.close()
   # Each static localized entry remains legible with JavaScript unavailable.
   context=browser.new_context(java_script_enabled=False)
   page=context.new_page()
   for locale,path in locales.items():
    page.goto(origin+path);assert page.locator('html').get_attribute('lang')==locale
    assert page.locator('noscript h1').is_visible()
   context.close();browser.close()
 (OUT/'results.json').write_text(json.dumps(results,indent=2)+'\n')
 if AXE:(OUT/'accessibility.json').write_text(json.dumps(AUDITS,indent=2)+'\n')
 print(f'PASS: {len(results)} locale/width/engine cases, no-JS entries, opaque CV, local fixtures only.',flush=True)
finally:server.shutdown();server.server_close()
