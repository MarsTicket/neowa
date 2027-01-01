"""로컬 서버·일회용 Chromium에서 6개 별자리와 6개 등불 구역을 실제 게임 규칙으로 검증.
실행: CHROMIUM=/usr/bin/chromium python docs/tools/expedition-routes.py [phone-0-orbit ...]
브라우저 자동 구동·가속 입력이므로 실제 손맛이나 기기 성능을 대신하지 않습니다.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
import os,sys,json,threading,base64
root=Path(__file__).resolve().parents[2]
# 이 두 후크는 로컬 시험 응답에만 들어간다. 게임 상태/점수를 위조하지 않고 입력과 시간을 전달한다.
common="window.q={state:()=>S.state,mode:()=>expOn,where:()=>leg,book:()=>readChart(),g3:()=>!!Arcade.G3D.on,"
hooks={'orbit':common+"""snap:()=>({fly:ship&&ship.fly,fuel,at:ship&&ship.top||0,depots,d:dyingT}),step:(kind,n)=>{var dt=1/60,k;for(k=0;k<n&&S.state==='playing';k++){
 if(kind==='ok'&&!ship.fly&&!dyingT&&aim&&aim.up&&aim.q.n===ship.p.n+1){launch();}
 if(kind==='miss'&&!dyingT&&!ship.fly&&(!aim||!aim.up)){launch();}
 update(dt);}return [S.state,leg,k,ship.top||0,fuel]}};""",
'cave':common+"""gateX:()=>gates[gateId]?(gates[gateId].x-dist)/W:9,snap:()=>({hold,lights,gateId,y:P.y,brights,dist,started}),step:(kind,n)=>{var dt=1/60,k;for(k=0;k<n&&S.state==='playing';k++){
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
 br=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--disable-background-networking','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage',*(['--disable-gpu'] if sys.argv[1:] and not any('-1-' in t for t in sys.argv[1:]) else [])])
 for name,width,height,touch in [('phone',390,844,True),('small',320,700,True),('pc',1440,900,False),('tesla',1180,720,True)]:
  for gfx in ('0','1'):
   for game in hooks:
    tag=name+'-'+gfx+'-'+game
    if sys.argv[1:] and tag not in sys.argv[1:]:continue
    err=[];passed=[]
    ct=br.new_context(viewport={'width':width,'height':height},has_touch=touch,is_mobile=name in ('phone','small'),device_scale_factor=1,service_workers='block')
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
     pg.goto('http://127.0.0.1:%s/%s/'%(server.server_port,game),wait_until='domcontentloaded');boot()
     ck('classic default',not pg.evaluate('q.mode()'));mode=pg.locator('[data-mode="1"]');start=pg.locator('#ovStart [data-act="start"]')
     click(mode);ck('selector not start',pg.evaluate("q.mode()&&q.state()==='ready'"));click(start)
     pg.wait_for_function("q.state()==='playing'")
     if touch:
      b=pg.locator('#cv').bounding_box();cd=ct.new_cdp_session(pg);cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':b['x']+b['width']*.6,'y':b['y']+b['height']*.5}]})
     else:pg.keyboard.down('ArrowUp')
     ck('real input',pg.evaluate("q.snap().fuel===4" if game=='orbit' else "q.snap().hold"));ck('renderer',pg.evaluate('q.g3()')==(gfx=='1'))
     if touch:cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
     else:pg.keyboard.up('ArrowUp')
     pic=os.getenv('EXP_SHOTS')
     if pic:
      if game=='cave':pg.evaluate("()=>{for(let i=0;i<500&&q.gateX()>.64&&q.state()==='playing';i++)q.step('mixed',1);}")
      pg.wait_for_timeout(400)
      try:
       png=pg.evaluate("()=>new Promise(res=>requestAnimationFrame(()=>{const a=document.createElement('canvas'),g=Arcade.G3D.canvas,cv=document.querySelector('#cv');a.width=Math.min(cv.width,440);a.height=Math.round(cv.height*a.width/cv.width);const c=a.getContext('2d');if(g&&Arcade.G3D.on)c.drawImage(g,0,0,a.width,a.height);c.drawImage(cv,0,0,a.width,a.height);res(a.toDataURL('image/png').split(',')[1]);}))")
       folder=Path(pic);folder.mkdir(exist_ok=True,parents=True);(folder/(tag+'.png')).write_bytes(base64.b64decode(png))
      except Exception as e:print('gameboard capture pending',tag,str(e)[:80],flush=True)
     out=pg.evaluate('''(game)=>{const $=s=>document.querySelector(s),mem=k=>localStorage.getItem(k),checks=[],
      check=(key,val)=>{if(!val)throw Error(key+': '+JSON.stringify(q.snap()));checks.push(key);},
      again=()=>$('#ovOver [data-act="restart"]').click(),menu=()=>$('#ovOver .exp-return').click(),start=()=>$('#ovStart [data-act="start"]').click(),
      key='neowa_'+game+'_expedition_v1',play='neowa_plays_'+game,high='neowa_hub_'+game+'_high';
      const crash=game==='cave'?'crash':'miss',win=game==='cave'?'mixed':'ok';
      check('legacy count',mem(play)==='7');check('new count',mem(key+'_plays')==='1');Arcade.shell.pause();check('pause',q.state()==='paused');Arcade.shell.resume();
      q.step(crash,20000);check('loss',q.state()==='over'&&!mem(key)&&rc===0);
      Arcade.shell.overAt=performance.now()-1000;document.body.dispatchEvent(new KeyboardEvent('keydown',{key:' ',repeat:true,bubbles:true,cancelable:true}));
      check('held key does not advance',q.state()==='over');again();const times=[];
      for(let i=0;i<6;i++){check('start'+i,q.where()===i);const v=q.step(win,20000);times.push(v[2]);
       check('finish'+i,q.state()==='over'&&q.book().length===i+1);check('stage title'+i,/개척|완주/.test($('#ovScore').textContent));if(i<5)again();}
      check('no mixed record',rc===0&&mem(high)==='987'&&mem(play)==='7'&&mem('neowa_cave_dist')==='716');
      check('no share/rank',![...document.querySelectorAll('.ov-share,[data-best]')].some(e=>e.getClientRects().length));
      menu();check('back works',q.state()==='ready'&&!q.mode());$('[data-mode="1"]').click();const sel=$('.exp-route select');check('all accessible',sel.options.length===6);sel.value=2;sel.dispatchEvent(new Event('change'));start();check('select stage',q.where()===2);
      q.step(crash,20000);check('keep medals',q.book().length===6);menu();start();check('classic restored',!q.mode()&&mem(play)==='8');
      q.step(game==='orbit'?'miss':'classic',20000);check('classic rank',q.state()==='over'&&rc===1&&$('#ovOver .ov-share').getClientRects().length);
      return {checks,times};}''',game)
     ck('no page error',not err);passed+=out['checks'];print('DONE',tag,len(passed),out['times'],flush=True)
    except Exception as e:
     print('after',passed[-2:],'on',tag,flush=True);fails.append([tag,str(e),err]);print('FAIL',fails[-1],flush=True)
    total+=len(passed);ct.close()
 br.close()
server.shutdown();print('passed',total,'failed',fails,flush=True);sys.exit(bool(fails))
