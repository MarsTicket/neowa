"""로컬 서버·일회용 Chromium에서 6개 별자리와 6개 등불 구역을 실제 게임 규칙으로 검증.
실행: CHROMIUM=/usr/bin/chromium python docs/tools/expedition-routes.py [phone-0-orbit ...]
브라우저 자동 구동·가속 입력이므로 실제 손맛이나 기기 성능을 대신하지 않습니다.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
import os,sys,json,threading
root=Path(__file__).resolve().parents[2]
# 이 두 후크는 로컬 시험 응답에만 들어간다. 게임 상태/점수를 위조하지 않고 입력과 시간을 전달한다.
common="window.q={state:()=>S.state,mode:()=>expOn,where:()=>leg,book:()=>readChart(),g3:()=>!!Arcade.G3D.on,"
hooks={'orbit':common+"""snap:()=>({fly:ship&&ship.fly,fuel,at:ship&&ship.top||0,depots,d:dyingT}),step:(kind,n)=>{var dt=1/60,k;for(k=0;k<n&&S.state==='playing';k++){
 if(kind==='ok'&&!ship.fly&&!dyingT&&aim&&aim.up&&aim.q.n===ship.p.n+1){launch();}
 if(kind==='miss'&&!dyingT&&!ship.fly&&(!aim||!aim.up)){launch();}
 update(dt);}return [S.state,leg,k,ship.top||0,fuel]}};""",
'cave':common+"""snap:()=>({hold,lights,gateId,y:P.y,brights,dist,started}),step:(kind,n)=>{var dt=1/60,k;for(k=0;k<n&&S.state==='playing';k++){
 if(kind==='classic')hold=false;
 else if(kind==='crash')hold=true;
 else {var g=gates[gateId],po=portal(g),w=wallAt(dist+P.x),target;
 if(g.x-dist-P.x>600)target=(w.top+w.bot)/2;
 else target=kind==='mixed'&&gateId%3===0?po.safe:po.rare;
 hold=P.y+P.vy*.165>target;}
 update(dt);}return [S.state,leg,k,gateId,lights,brights]}};"""}
class Local(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  path=self.path.split('?')[0].strip('/')
  if path in hooks:
   s=(root/path/'index.html').read_text().replace('  setupRoutes();',hooks[path]+'\n  setupRoutes();')
   b=s.encode();self.send_response(200);self.send_header('Content-type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
  else:super().do_GET()
class Server(ThreadingHTTPServer):
 daemon_threads=True
server=Server(('127.0.0.1',0),partial(Local,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start()
fails=[];total=0
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--disable-background-networking','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
 for name,width,height,touch in [('phone',390,844,True),('pc',1440,900,False),('tesla',1180,720,True)]:
  for gfx in ('0','1'):
   for game in hooks:
    tag=name+'-'+gfx+'-'+game
    if sys.argv[1:] and tag not in sys.argv[1:]:continue
    err=[];passed=[]
    ct=br.new_context(viewport={'width':width,'height':height},has_touch=touch,is_mobile=name=='phone',device_scale_factor=1,service_workers='block')
    ct.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).hostname=='127.0.0.1' else r.abort())
    pg=ct.new_page();pg.set_default_navigation_timeout(30000);pg.set_default_timeout(18000);pg.on('pageerror',lambda e:err.append(str(e)))
    high='neowa_hub_'+game+'_high'; plays='neowa_plays_'+game;book='neowa_'+game+'_expedition_v1'
    pg.add_init_script(f"""if(!sessionStorage.init){{localStorage.setItem('{high}','987');localStorage.setItem('{plays}','7');localStorage.setItem('neowa_cave_dist','716');sessionStorage.init='1';}}localStorage.setItem('neowa_3d','{gfx}');localStorage.setItem('neowa_mute','1');localStorage.setItem('neowa_gfx','mid');""")
    def ck(s,ok):
     assert ok,s;passed.append(s)
     if os.getenv('EXP_TRACE'):print(tag,s,flush=True)
    def click(loc):
     if touch:
      # 시작 버튼은 계속 맥동한다. 중앙에서 실제로 이 요소에 닿는지 확인한 뒤 터치한다.
      loc.scroll_into_view_if_needed(timeout=2000) if loc.is_hidden() else None
      assert loc.evaluate("(e)=>{const r=e.getBoundingClientRect();let x=r.left+r.width/2,y=r.top+r.height/2;return e.contains(document.elementFromPoint(x,y))}"),'covered touch target'
      loc.tap(force=True)
     else:loc.focus();pg.keyboard.press('Enter')
    def read(k):return pg.evaluate('(k)=>localStorage.getItem(k)',k)
    def boot():
     pg.wait_for_function("window.q&&window.Arcade&&Arcade.G3D",timeout=60000)
     if gfx=='1':pg.wait_for_function('q.g3()',timeout=90000)
     pg.evaluate('()=>{window.rc=0;Arcade.Rank.onOver=()=>{window.rc++;}}')
    try:
     pg.goto('http://127.0.0.1:%s/%s/'%(server.server_port,game),wait_until='domcontentloaded');boot();ck('render',pg.evaluate('q.g3()')==(gfx=='1'))
     ck('classic default',not pg.evaluate('q.mode()')); mode=pg.locator('[data-mode="1"]');start=pg.locator('#ovStart [data-act="start"]');again=pg.locator('#ovOver [data-act="restart"]')
     click(mode);ck('selector not start',pg.evaluate("q.mode()&&q.state()==='ready'"))
     click(start);ck('separate play count',read(plays)=='7' and read(book+'_plays')=='1')
     ck('no immediate flight',not pg.evaluate('q.snap().'+('fly' if game=='orbit' else 'hold')))
     pg.keyboard.press('p');ck('pause',pg.evaluate('q.state()')=='paused');pg.keyboard.press('p');ck('resume',pg.evaluate('q.state()')=='playing')
     if touch:
      box=pg.locator('#cv').bounding_box();x=box['x']+box['width']*.65;y=box['y']+box['height']*.55
      cd=ct.new_cdp_session(pg);cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
     else:pg.keyboard.down('ArrowUp')
     ck('real controls',pg.evaluate("q.snap().fuel===4" if game=='orbit' else 'q.snap().hold'))
     if touch:cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
     else:pg.keyboard.up('ArrowUp')
     pg.evaluate("q.step('"+('miss' if game=='orbit' else 'crash')+"',12000)")
     ck('loss',pg.evaluate('q.state()')=='over');ck('no completion on loss',not read(book));ck('loss rank blocked',pg.evaluate('rc')==0)
     pg.evaluate("()=>{Arcade.shell.overAt=performance.now()-1000;window.dispatchEvent(new KeyboardEvent('keydown',{key:' ',repeat:true,bubbles:true,cancelable:true}));}")
     ck('held key does not skip result',pg.evaluate("q.state()==='over'"));click(again);times=[]
     for i in range(6):
      ck('stage '+str(i),pg.evaluate('q.where()')==i)
      if i==1 and gfx=='1' and name=='phone' and os.getenv('EXP_SHOTS'):
       if game=='cave':pg.evaluate("q.step('mixed',210)")
       pg.screenshot(path='/tmp/expedition-'+game+'.png',timeout=60000)
      out=pg.evaluate("q.step('"+('ok' if game=='orbit' else 'mixed')+"',15000)");times.append(round(out[2]/60,1))
      ck(f'clear {i} {out}',pg.evaluate('q.state()')=='over' and ('개척' in pg.locator('#ovScore').inner_text() or '완주' in pg.locator('#ovScore').inner_text()))
      ck('stamp '+str(i),len(json.loads(read(book)))==i+1)
      if i<5:click(again)
     ck('no public score/rank',read(high)=='987' and pg.evaluate('rc')==0 and read(plays)=='7')
     ck('distance key unchanged',read('neowa_cave_dist')=='716')
     ck('old best/share hidden',not pg.evaluate("Array.from(document.querySelectorAll('[data-best],.ov-share')).some(e=>e.getClientRects().length)"))
     pg.locator('#ovOver .exp-return').click(force=True);boot();click(mode);ck('select all unlocked',pg.locator('.exp-route option').count()==6)
     pg.locator('.exp-route select').select_option('2');click(start);ck('replay chosen stage',pg.evaluate('q.where()')==2)
     pg.evaluate("q.step('"+('miss' if game=='orbit' else 'crash')+"',12000)")
     ck('loss preserves all',len(json.loads(read(book)))==6);pg.locator('#ovOver .exp-return').click(force=True);boot();click(start)
     ck('classic input/count restored',not pg.evaluate('q.mode()') and read(plays)=='8')
     pg.evaluate("q.step('"+('miss' if game=='orbit' else 'classic')+"',12000)")
     ck('classic rank unchanged',pg.evaluate("q.state()==='over' && rc===1"))
     ck('classic share visible',pg.locator('#ovOver .ov-share').is_visible());ck('no errors',not err)
     print(tag,'checks',len(passed),'stage seconds',times,flush=True)
    except Exception as e:
     print('after',passed[-2:],'on',tag,flush=True);fails.append([tag,str(e),err]);print('FAIL',fails[-1],flush=True)
    total+=len(passed);ct.close()
 br.close()
server.shutdown();print('passed',total,'failed',fails,flush=True);sys.exit(bool(fails))
