"""두더지 탭·골키퍼의 도전 모드를 실제 게임 페이지에서 점검합니다.
Python Playwright와 Chromium 필요. CHROMIUM 환경변수는 직접 설치한 실행 파일 경로(선택).
예: python docs/tools/depth_challenge.py phone-0-keeper
기본 검수는 게임 2개 × 2D/3D × 화면 3가지입니다. 임시 브라우저·로컬 서버 전용이며
외부 네트워크·실제 랭킹·사용자 저장은 사용하지 않습니다. 게임 시간만 앞당겨 판 전체를 돕니다.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
import os,json,re,threading,sys
root=Path(__file__).resolve().parents[2]
# Local-only instrumentation: read state / accelerate the real equations; never change bounds or manufacture a win.
hooks={'whack':"""window.qa={snap:()=>({state:S.state,g:garden,hits:hits||0,challenge,c:Math.ceil(time||0),q:picked,h:holes&&holes.map(h=>h.kind),cx:CX,cy:CY,w:W,hgt:H}),step:(n,play)=>{let seen=[],xp=[],ticks=0;for(let t=0;t<n&&S.state==='playing';t++){ticks++;if(play&&introT<=0&&settleT<=0&&t%5===0){if(boss){whack(4);}else{holes.forEach((h,i)=>{if(h.kind&&h.kind!=='bomb'&&h.kind!=='chick'&&h.up>.55&&h.hit<=0)whack(i);});}}update(1/40);if(seen.indexOf(garden)<0)seen.push(garden);if(t%100===0)xp.push([garden,picked]);}return {seen,end:S.state,s:score,seconds:ticks/40,xp:xp.slice(-2)};},checkHold:()=>{let prev=[introT,settleT,picked],h=holes[4],old={...h},saved=[hits,score];h.kind='mole';h.up=1;h.hit=0;h.hp=1;introT=1;settleT=0;whack(4);introT=0;settleT=1;whack(4);settleT=0;picked=field()[3];whack(4);[introT,settleT,picked]=prev;Object.assign(h,old);return hits===saved[0] && score===saved[1];},fixInput:()=>{introT=0;spawnT=10;let h=holes[4];h.kind='mole';h.life=8;h.up=1;h.hit=0;h.hp=1;},pause:()=>S.pause(),resume:()=>S.resume()};""",
'keeper':"""window.qa={snap:()=>({state:S.state,g:round,challenge,saves,goals,k:kicks||0,x:glove&&glove.x,y:glove&&glove.y,w:W,hgt:H}),step:(n,play)=>{let seen=[],types=[],ticks=0;for(let t=0;t<n&&S.state==='playing';t++){ticks++;if(play&&balls.length){let q=balls.reduce((a,b)=>Math.max(0,a.wind)+(1-a.t)*a.dur<=Math.max(0,b.wind)+(1-b.t)*b.dur?a:b);clampG(q.tx,q.ty);if(types.indexOf(q.kind)<0)types.push(q.kind);}update(1/40);if(seen.indexOf(round)<0)seen.push(round);}return {seen,types,end:S.state,s:score,saves,goals,seconds:ticks/40};},pause:()=>S.pause(),resume:()=>S.resume()};"""}
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  q=self.path.split('?')[0]
  if q.split('/')[1] in hooks and q.rstrip('/').split('/')[-1] in hooks:
   game=q.split('/')[1];s=(root/game/'index.html').read_text();s=s.replace('  installModeMenu();',hooks[game]+'\n  installModeMenu();');s=re.sub(r'<link\b[^>]*href="https?://[^>]+>','',s);s=re.sub(r'<script\b[^>]*src="https?://[^>]*>\s*</script>','',s);b=s.encode();self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b);return
  if q.endswith('/config.js'):self.send_response(200);self.send_header('Content-Type','application/javascript');self.end_headers();self.wfile.write(b'/* no remote ranks */');return
  super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start()
results=[];fail=[];out=root/'docs/tools/shots/depth';out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking','--disable-dev-shm-usage'])
 for dev,w,h,touch in [('phone',390,844,True),('desktop',1280,800,False),('tesla',1180,720,True)]:
  for gfx in ('0','1'):
   for game in ('keeper','whack'):
    if len(sys.argv)>1 and (dev+'-'+gfx+'-'+game) not in sys.argv[1:]:continue
    ct=browser.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=(dev=='phone'),device_scale_factor=1,service_workers='block',**({'user_agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0 Safari/537.36 Tesla/2024.20'} if dev=='tesla' else {}))
    ct.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).hostname in ('127.0.0.1',None) else r.abort())
    pg=ct.new_page();pg.set_default_timeout(60000);errors=[];pg.on('pageerror',lambda e: errors.append(str(e)));tag=dev+'-'+gfx+'-'+game;checks={}
    def ck(name,ok):
     checks[name]=bool(ok)
     if not ok:raise AssertionError(name)
    try:
     high='neowa_hub_'+game+'_high'; k='neowa_'+game+'_'+('tour' if game=='keeper' else 'gardens')+'_v1'
     plays='neowa_plays_'+game; alt='neowa_'+game+'_'+('tour' if game=='keeper' else 'gardens')+'_plays_v1'
     pg.add_init_script("if(!localStorage.getItem('"+plays+"'))localStorage.setItem('"+plays+"','7');localStorage.setItem('neowa_3d','"+gfx+"');localStorage.setItem('neowa_gfx','mid');localStorage.setItem('neowa_mute','1');if(!localStorage.getItem('"+high+"'))localStorage.setItem('"+high+"','347');");pg.goto('http://127.0.0.1:%d/%s/'%(server.server_address[1],game),wait_until='domcontentloaded');pg.wait_for_function('!!window.qa && !!Arcade.G3D',timeout=60000)
     if gfx=='1': pg.wait_for_function('Arcade.G3D.on === true',timeout=85000)
     pg.evaluate('() => {window.rankCalls=0; Arcade.Rank.onOver=()=>{window.rankCalls++};}')
     ck('correct graphics path',pg.evaluate('!!Arcade.G3D.on')==(gfx=='1'))
     get=lambda x:pg.evaluate('k=>localStorage.getItem(k)',x)
     ck('starts in classic',pg.locator('[data-mode="0"]').get_attribute('aria-pressed')=='true')
     pick=pg.locator('[data-mode="1"]');start=pg.locator('#ovStart [data-act="start"]')
     if touch:pick.tap(force=True)
     else:pick.focus();pg.keyboard.press('Enter')
     ck('correct challenge badge',('8팀' if game=='keeper' else '6개') in pg.locator('#ovStart .ov-ctrl span').last.text_content());ck('mode choice does not start',pg.evaluate("qa.snap().state==='ready' && qa.snap().challenge"))
     if touch:start.tap(force=True)
     else:start.focus();pg.keyboard.press('Enter')
     ck('starts once without changing classic count',get(alt)=='1' and get(plays)=='7')
     pg.wait_for_timeout(100);pg.keyboard.press('p');ck('pause',pg.evaluate("qa.snap().state==='paused'"));pg.keyboard.press('p');ck('resume',pg.evaluate("qa.snap().state==='playing'"))
     # Real isolated browser UI input, followed by game-time simulation of all rounds.
     if game=='keeper':
      prev=pg.evaluate('qa.snap()')
      if touch:
       b=pg.locator('#cv').bounding_box();cx=b['x']+b['width']*.5;cy=b['y']+b['height']*.5;c=ct.new_cdp_session(pg);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':cx,'y':cy}]});c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':cx+30,'y':cy+20}]});c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
      else:pg.keyboard.down('ArrowRight');pg.evaluate('qa.step(6,false)');pg.keyboard.up('ArrowRight')
      ck('glove moved',abs(pg.evaluate('qa.snap().x')-prev['x'])>4)
     elif game=='whack':
      ck('no whack through transition',pg.evaluate('qa.checkHold()'));pg.evaluate('qa.fixInput()');v=pg.evaluate('qa.snap()');i=4
      if touch:
       b=pg.locator('#cv').bounding_box();pg.touchscreen.tap(b['x']+b['width']*v['cx'][i%3]/v['w'],b['y']+b['height']*(v['cy'][i//3]-40)/v['hgt'])
      else:pg.keyboard.press('789456123'[i])
      ck('hit via actual input',pg.evaluate('qa.snap().hits')>0)
     if dev=='phone' and gfx=='1':pg.screenshot(animations="disabled",path=str(out/(tag+'.png')),timeout=55000)
     # 실제 입력과 그림을 확인한 뒤, 빠른 가상시간 동안은 빈 렌더러를 써서 GPU와 점유 경쟁하지 않는다.
     if gfx=='1': pg.evaluate("() => {Arcade.shell.cfg.render=()=>{};}")
     sim=pg.evaluate('qa.step(22000,true)');expected=8 if game=='keeper' else 6;ck('all distinct rounds reached',len(sim['seen'])==expected);ck('challenge finish',sim['end']=='over' and ('우승' if game=='keeper' else '완주') in pg.locator('#ovScore').text_content());ck('result score shown',pg.evaluate("score=>document.querySelector('#ovMeta').textContent.includes(Arcade.fmt(score)+'점')",sim['s']));ck('no mixed sharing or best',pg.evaluate("()=>Array.from(document.querySelectorAll('.ov-share,[data-best]')).every(el=>!el.getClientRects().length)"));print('perfect run, simulated seconds',tag,sim['seconds'],flush=True);ck('local finish retained',get(k)==str(expected));ck('classic untouched',get(high)=='347');ck('no ranking after challenge',pg.evaluate('window.rankCalls')==0)
     pg.locator('#ovOver [data-act=restart]').click(force=True);ck('retry starts first round',pg.evaluate('qa.snap().g')==0);s=pg.evaluate('qa.step(16000,false)');ck('can lose',s['end']=='over' and '종료' in pg.locator('#ovScore').text_content());ck('loss keeps record',get(k)==str(expected))
     pg.locator('#ovOver a',has_text='모드 선택').click(force=True);pg.wait_for_function('!!window.qa');ck('can return to classic',not pg.evaluate('qa.snap().challenge'));pg.locator('#ovStart [data-act=start]').click(force=True);ck('classic starts',pg.evaluate("qa.snap().state==='playing'") and get(plays)=='8' and get(alt)=='2');ck('classical short mode',game=='keeper' or pg.evaluate('qa.snap().c') in (59,60));ck('clean runtime',not errors)
    except Exception as e:fail.append([tag,str(e),errors]);print('FAIL',fail[-1],flush=True)
    print(tag,sum(checks.values()),len(checks),flush=True);results.append([tag,checks]);ct.close()
 browser.close()
print('TOTAL',sum(sum(x[1].values()) for x in results),'of',sum(len(x[1]) for x in results),'in',len(results),'configurations. FAILURES',fail,flush=True);server.shutdown();sys.exit(bool(fail))
