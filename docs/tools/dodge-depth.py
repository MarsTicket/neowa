"""등대 구조 항해 검수: 로컬 게임, 독립 브라우저 저장소, 2D/소프트웨어 3D.
게임 중 사용자 입력은 DOM/키보드/터치. 승패 조건 검수는 이 테스트 응답에만
시간·위치·충돌 경계를 주입해 진행하며 실제 장시간 난이도 판정은 별도."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from functools import partial
from urllib.parse import urlsplit
import json, math, os, re, sys, threading
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
HOOK="""window.rescueQA={
 view:()=>({state:S.state,rescue,crew:rescueCrew,calls:rescueCalls,misses:rescueMissed,done:rescueDone.slice(),sea,seaT,mode,lap,hp:P.hp,stock,signal,stations:signal?rescueStations():[],pos:[P.x,P.y],W,H,TOP,boss:boss&&boss.tp,score,finT,dyingT}),
 safe:()=>{foes=[];shots=[];lanes=[];bolts=[];pend=[];stars=[];hearts=[];whale=null;dirT=999;keys={};drag=null;P.inv=30;},
 tick:n=>{for(var i=0;i<n&&S.state==='playing';i++)update(1/60)},
 seek:(slot)=>{rescueQA.safe();mode='go';seaT=signalTimes[slot]+.05;P.x=W*.5;P.y=H*.92;update(1/60)},
 set:(where)=>{var a=signal&&rescueStations()[where];P.x=a?a.x:W*.5;P.y=a?a.y:H*.92;},
 hold:(where,n)=>{for(var i=0;i<n&&signal&&S.state==='playing';i++){rescueQA.set(where);update(1/60)}},
 expire:()=>{P.x=W*.5;P.y=H*.92;seaT=signal.until-.01;update(.04);},
 injure:()=>{P.inv=0;shots.push({x:P.x,y:P.y,vx:0,vy:0,r:10,k:0,t:0,delay:0});collide(1/60);},
 next:()=>{rescueQA.safe();var old=sea;mode='go';seaT=SEA[sea].d+9.1;update(1/60);var kind=boss&&boss.tp;if(boss){boss.life=0;boss.y=TOP-231;update(1/60)}return [old,sea,kind];},
 sink:()=>{for(var i=0;i<3&&P.hp>0;i++){rescueQA.injure()}rescueQA.tick(280);},
 finish:()=>rescueQA.tick(380)
};"""
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  p=urlsplit(self.path).path
  if p in ('/dodge/','/dodge/index.html'):
   src=(ROOT/'dodge/index.html').read_text()
   assert src.count('  installRescueMenu();')==1
   src=src.replace('  installRescueMenu();',HOOK+'  installRescueMenu();')
   src=re.sub(r'<link\b[^>]*href="https?://[^>]+>','',src)
   src=re.sub(r'<script\b[^>]*src="https?://[^>]*>\s*</script>','',src)
   b=src.encode();self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b);return
  if p.endswith('/config.js'):
   self.send_response(200);self.send_header('Content-Type','text/javascript');self.end_headers();return
  super().do_GET()
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(ROOT)));threading.Thread(target=srv.serve_forever,daemon=True).start()
fails=[];total=0;count=0
def ck(name,c):
 global count,total
 if not c:raise AssertionError(name)
 count+=1;total+=1
 if os.getenv('DODGE_TRACE'): print('PASS',name,flush=True)
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking'])
  for view,w,h,touch in [('phone',390,844,True),('small',320,640,True),('desktop',1280,800,False),('tesla',1180,720,True)]:
   for gfx in [0,1]:
    tag=view+'-'+str(gfx)
    if sys.argv[1:] and tag not in sys.argv[1:]:continue
    count=0
    ct=browser.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=view in ('phone','small'),device_scale_factor=.32 if gfx else 1,service_workers='block',**({'user_agent':'Mozilla/5.0 Chrome/109.0 Safari/537.36 Tesla/2024.20'} if view=='tesla' else {}));ct.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).hostname in ('127.0.0.1',None) else r.abort())
    pg=ct.new_page();pg.set_default_timeout(45000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    try:
     pg.add_init_script("localStorage.setItem('neowa_3d','%d');localStorage.setItem('neowa_mute','1');localStorage.setItem('neowa_gfx','low');localStorage.setItem('neowa_hub_dodge_high','9977');localStorage.setItem('neowa_plays_dodge','7');"%gfx)
     pg.goto('http://127.0.0.1:%d/dodge/'%srv.server_port,wait_until='domcontentloaded');pg.wait_for_function('!!window.rescueQA && !!Arcade.G3D',timeout=90000)
     if gfx:pg.wait_for_function('Arcade.G3D.on===true',timeout=100000)
     def vs():return pg.evaluate('rescueQA.view()')
     def ev(s):return pg.evaluate(s)
     def key(k):return ev("localStorage.getItem('%s')"%k)
     def press(sel):
      a=pg.locator(sel)
      if touch:
       a.evaluate("b=>b.scrollIntoView({block:'nearest',inline:'nearest'})")
       pg.wait_for_function("s=>{let e=document.querySelector(s),r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))&&!e.closest('[inert]')}",arg=sel)
       a.tap(force=True)
      else:a.focus();pg.keyboard.press('Enter')
      if 'data-act' in sel:pg.wait_for_function("rescueQA.view().state==='playing'")
     ev("()=>{window.ranks=[];Arcade.Rank.onOver=(g,s)=>ranks.push([g,s]);const e=document.createElement('div');e.id='rk';document.querySelector('#ovOver').appendChild(e);}")
     ck('2D/3D 경로',ev('!!Arcade.G3D.on')==bool(gfx));ck('원본 시작 전',not vs()['rescue'] and vs()['state']=='ready')
     press('[data-mode="1"]');ck('도전 선택만',vs()['rescue'] and vs()['state']=='ready')
     ck('선택 폭 맞음',ev("()=>[...document.querySelectorAll('[data-mode]')].every(b=>{let r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+.5&&r.width>0})"))
     def separate(value):
      return ev("()=>[...document.querySelectorAll('.rescue-private-best b')].map(e=>e.textContent)")==[value]*4 and ev("()=>[...document.querySelectorAll('.rescue-classic-best')].every(e=>getComputedStyle(e).display==='none')") and ev("getComputedStyle(document.querySelector('#ovOver .ov-share')).display==='none'") and ev("getComputedStyle(document.querySelector('#rk')).display==='none'")
     if not separate('0/20'):print(ev("()=>({private:[...document.querySelectorAll('.rescue-private-best')].map(e=>e.outerHTML),classic:[...document.querySelectorAll('.rescue-classic-best')].map(e=>e.outerHTML),share:getComputedStyle(document.querySelector('#ovOver .ov-share')).display,rk:getComputedStyle(document.querySelector('#rk')).display,body:document.body.className})"),flush=True)
     ck('도전 기록/공유 숨김',separate('0/20'))
     press('#ovStart [data-act=start]');ck('도전 횟수만 증가',key('neowa_dodge_rescue_plays_v1')=='1' and key('neowa_plays_dodge')=='7')
     ck('도전 HUD와 가로 패널',pg.locator('.g-hud .h-lb').first.text_content()=='구조' and pg.locator('.gp-stats span').first.text_content()=='구조')
     ck('세 돛 고래 1개 기존',vs()['hp']==3 and vs()['stock']==1)
     old=vs()['pos']
     if touch:
      box=pg.locator('#cv').bounding_box();x=box['x']+box['width']*.5;y=box['y']+box['height']*.7; ss=ct.new_cdp_session(pg)
      ss.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});ss.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+box['width']*.11,'y':y-box['height']*.05}]});ev('rescueQA.tick(5)');ss.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});ss.detach()
     else:
      pg.keyboard.down('ArrowLeft');ev('rescueQA.tick(6)');pg.keyboard.up('ArrowLeft')
     ck('실제 기기형 입력',math.dist(vs()['pos'],old)>10)
     ev('rescueQA.seek(0)');st=vs()['stations'];ck('두 부표 각각 1/2명', [p['crew'] for p in st]==[1,2] and st[0]['y']>st[1]['y'])
     ev('rescueQA.hold(0,15)');ck('조금 머물러도 아직 구조 아님',vs()['crew']==0 and vs()['signal']['hold']>.1)
     pg.keyboard.press('p');before=vs()['signal']['hold'];ev('rescueQA.tick(80)');ck('일시정지 동안 진척 없음',vs()['state']=='paused' and abs(vs()['signal']['hold']-before)<.001);pg.keyboard.press('p')
     ev("()=>{rescueQA.set(-1);rescueQA.tick(1)}");ck('영역 벗어나면 초기화',vs()['signal']['hold']==0)
     ev("()=>{rescueQA.hold(0,16);rescueQA.injure()}");ck('충돌 시 구조 진행 초기화',vs()['hp']==2 and vs()['signal']['hold']==0)
     if os.getenv('DODGE_SHOTS') and view in ('small','phone'):
      p=Path(os.environ['DODGE_SHOTS']);p.mkdir(parents=True,exist_ok=True)
      pg.screenshot(path=str(p/(tag+'.png')),timeout=90000,animations='disabled')
     ev('rescueQA.hold(0,100)');ck('가까운 1명만 구조',vs()['crew']==1 and vs()['calls']==1 and not vs()['signal'])
     ev("()=>{rescueQA.seek(0)}");ck('같은 신호 반복 불가',vs()['crew']==1 and not vs()['signal'])
     ev("()=>{rescueQA.seek(1);rescueQA.expire()}");ck('시간 만료 별도 누락',vs()['crew']==1 and vs()['misses']==1 and not vs()['signal'])
     seas=ev("""()=>{let path=[];for(let i=0;i<5;i++){let b=rescueQA.view();if(i>0){for(let n=0;n<2;n++){rescueQA.seek(n);rescueQA.hold(1,195);}}path.push(rescueQA.next());}return path}""")
     ck('다섯 바다·기존 보스 둘',seas==[[0,1,None],[1,2,'galleon'],[2,3,None],[3,4,'kraken'],[4,0,None]])
     ck('17명 등대 도착 기록',key('neowa_dodge_rescue_v1')=='17' and key('neowa_dodge_rescue_voyages_v1')=='1')
     ev('rescueQA.finish()');ck('훈장 종료 및 공유/랭킹 없음',vs()['state']=='over' and '훈장' in pg.locator('#ovScore').text_content() and separate('17/20') and ev('ranks.length')==0)
     ck('원래 점수 보존',key('neowa_hub_dodge_high')=='9977')
     press('#ovOver [data-act=restart]');ck('도전 다시 시작 초기화',vs()['sea']==0 and vs()['crew']==0 and vs()['hp']==3 and key('neowa_dodge_rescue_plays_v1')=='2')
     ev("()=>{rescueQA.seek(0);rescueQA.hold(1,120);rescueQA.sink()}");ck('침몰 시 새 등대 기록 없음',vs()['state']=='over' and '종료' in pg.locator('#ovScore').text_content() and key('neowa_dodge_rescue_v1')=='17' and key('neowa_dodge_rescue_voyages_v1')=='1')
     ev('window.sameGame=1');pg.get_by_text('모드 선택',exact=True).click();ck('모드 복귀 재로드 없음',vs()['state']=='ready' and not vs()['rescue'] and ev('window.sameGame')==1)
     press('#ovStart [data-act=start]');ck('기본 기록/패널 복원',key('neowa_plays_dodge')=='8' and key('neowa_dodge_rescue_plays_v1')=='2' and pg.locator('.g-hud .h-lb').first.text_content()=='SCORE')
     ck('기존 고래 단축키',vs()['stock']==1);pg.keyboard.press('Space');ck('고래 소환',vs()['stock']==0)
     ev("()=>{for(let i=0;i<5;i++){rescueQA.next()}rescueQA.finish()}");ck('기본 항해 반복 유지',vs()['state']=='playing' and vs()['lap']==1 and vs()['sea']==0 and vs()['signal'] is None)
     ev('rescueQA.sink()');ck('기본 종료 순위 경로/공유 복원',vs()['state']=='over' and ev('ranks.length')==1 and ev("getComputedStyle(document.querySelector('#ovOver .ov-share')).display!=='none'"))
     ck('기본 플레이 및 도전 기록 유지',key('neowa_plays_dodge')=='8' and key('neowa_dodge_rescue_v1')=='17')
     ck('스크립트 오류 없음',not errs)
    except Exception as e:fails.append([tag,str(e),errs]);print('FAIL',fails[-1],flush=True)
    print('RESULT',tag,count,flush=True);ct.close()
  browser.close()
finally:srv.shutdown()
print('TOTAL',total,'checks;',len(fails),'failed configurations',json.dumps(fails,ensure_ascii=False),flush=True)
if fails:sys.exit(1)
