"""두 주행 게임의 선택 도전 브라우저 검사. 외부 요청/운영 기록 차단, 임시 프로필 사용.
ROAD_CHROMIUM=/path/to/chromium python3 docs/tools/road-depth.py [phone-0-lanes ...]
독립 브라우저에만 읽기·시간 가속용 훅을 삽입한다. 실제 update(dt), 목표·충돌·연료 계산은 바꾸지 않는다.
"""
from pathlib import Path
from urllib.parse import urlsplit
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from playwright.sync_api import sync_playwright
import json,os,re,sys,threading
root=Path(__file__).resolve().parents[2]
laneDriver="""
var rows=cars.filter(c=>!c.hit&&c.y>PY-490&&c.y<PY+114),rr=ramps.filter(c=>!c.used&&c.y>PY-490&&c.y<PY+20);
var ds=rows.map(c=>[Math.abs(PY-c.y),c.y]).concat(rr.map(c=>[Math.abs(PY-c.y),c.y])).sort((a,b)=>a[0]-b[0]);
if(ds.length){var y=ds[0][1],bad=rows.filter(c=>Math.abs(c.y-y)<15).map(c=>c.l),r=rr.find(c=>Math.abs(c.y-y)<90),cc=coins.filter(c=>!bad.includes(c.l)&&Math.abs(y-c.y)<105);
var l=r?r.l:cc.length?cc[0].l:!bad.includes(lane)?lane:[0,1,2].find(n=>!bad.includes(n));
if(l!=null&&l!==lane)move(Math.sign(l-lane));}
"""
rallyDriver="""
var q=obs.filter(o=>!o.gone&&!o.used&&o.d-dist>-30&&o.d-dist<440);
var want=0,goal=q.filter(o=>o.t==='p'||o.t==='f').sort((a,b)=>a.d-b.d)[0],risk=q.filter(o=>['r','w','b','l'].includes(o.t)).sort((a,b)=>a.d-b.d)[0];
if(goal)want=goal.off;else if(risk)want=risk.off>0?-75:75;
drag={tx:want};"""
def hook(g):
 return """window.qa={audio:[],snap:()=>({state:S.state,tour,leg,retryLeg,dist,clock:legClock,score,txt:statusText(),x:X,three:G3.on}),step:(frames,play,stop,edge)=>{var seen=[],i=0; for(;i<frames&&S.state==='playing';i++){
 if(edge && leg===0 && dist-legStart>STOPS[0][1]-100 && !window.qa.injected){window.qa.injected=true;var intensity=A.music.intensity;A.music.intensity=function(v){window.qa.audio.push(v);return intensity.call(A.music,v);};boost();}if(play===true){DRIVER}else if(play===false){FAILDRIVER}if(seen.indexOf(leg)<0)seen.push(leg);update(1/40);if(stop&&leg>=stop)break;}
 return {seen,frames:i,leg,state:S.state,dist,clock:legClock,txt:statusText()}}};""".replace('DRIVER}',(' '+laneDriver if g=='lanes' else rallyDriver)+'}',1).replace('FAILDRIVER',"if(lane!==0)move(-1);" if g=='lanes' else 'drag={tx:198};').replace('X,three',"lane,three" if g=='lanes' else 'relX(),three')
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
 def do_GET(self):
  g=self.path.split('?')[0].strip('/')
  if g in ('lanes','racer'):
   s=(root/g/'index.html').read_text().replace('  menu();',hook(g)+'\n  menu();')
   s=re.sub(r'<link\b[^>]*href="https?://[^>]+>','',s);s=re.sub(r'<script\b[^>]*src="https?://[^>]*>\s*</script>','',s)
   b=s.encode();self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b);return
  super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start()
tags=sys.argv[1:];out=root/'docs/tools/shots/road-depth';out.mkdir(parents=True,exist_ok=True);passed=0;fail=[];allow=('127.0.0.1',None)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('ROAD_CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking'])
 for dev,w,h,touch in [('phone',390,844,True),('desktop',1280,800,False),('tesla',1180,720,True)]:
  for gfx in ['0','1']:
   for g in ['lanes','racer']:
    tag=f'{dev}-{gfx}-{g}'
    if tags and tag not in tags: continue
    cx=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=dev=='phone',device_scale_factor=1,service_workers='block')
    cx.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).hostname in allow else r.abort());p=cx.new_page();p.set_default_timeout(20000);err=[];p.on('pageerror',lambda e:err.append(str(e)))
    high='neowa_hub_'+g+'_high';key='neowa_'+g+('_route_v1' if g=='lanes' else '_rally_v1');plays='neowa_plays_'+g
    url=f'http://127.0.0.1:{server.server_address[1]}/{g}/'
    def get(k):return p.evaluate('k=>localStorage.getItem(k)',k)
    def ck(name,t):
     global passed
     if not t:raise AssertionError(name)
     passed+=1
    def click(sel):
     loc=p.locator(sel)
     if touch:
      loc.evaluate("el=>el.scrollIntoView({block:'nearest'})")
      pt=loc.evaluate("el=>{const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return el.contains(document.elementFromPoint(x,y))?[x,y]:null}")
      assert pt, 'tap hit target missing: '+sel
      p.touchscreen.tap(*pt)
     else:loc.focus();p.keyboard.press('Enter')
    try:
     p.add_init_script("localStorage.setItem('neowa_3d','"+gfx+"');localStorage.setItem('neowa_mute','1');if(!localStorage['"+high+"']){localStorage.setItem('"+high+"','777');localStorage.setItem('"+plays+"','14');}")
     p.goto(url,wait_until='domcontentloaded');p.wait_for_function('!!window.qa && !!Arcade.G3D');p.wait_for_function('!!Arcade.Rank')
     if gfx=='1':p.wait_for_function('!!Arcade.G3D.on',timeout=60000)
     p.evaluate('()=>{window.calls=0;Arcade.Rank.onOver=()=>{window.calls++};}')
     ck('graphics',p.evaluate('!!Arcade.G3D.on')==(gfx=='1'));ck('default classic',p.locator('[data-mode="0"]').get_attribute('aria-pressed')=='true')
     click('[data-mode="1"]');ck('selector does not start', p.evaluate("qa.snap().tour && qa.snap().state==='ready'"));click('#ovStart [data-act=start]');ck('isolated starts',get(plays)=='14' and get(key+'_plays')=='1')
     if os.getenv('ROAD_SHOTS') and dev=='phone':p.screenshot(path=str(out/f'{g}-hud-{gfx}.png'),timeout=55000)
     x=p.evaluate('qa.snap().x')
     box=p.locator('#cv').bounding_box()
     if touch:
      if g=='lanes':p.touchscreen.tap(box['x']+box['width']*.78,box['y']+box['height']*.65)
      else:
       c=cx.new_cdp_session(p);x0=box['x']+box['width']*.45;y0=box['y']+box['height']*.6
       for ty,xx in [('touchStart',x0),('touchMove',x0+58)]:c.send('Input.dispatchTouchEvent',{'type':ty,'touchPoints':[{'x':xx,'y':y0}]})
       p.wait_for_timeout(220);c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
     else:p.keyboard.down('ArrowRight');p.evaluate('qa.step(12,null)');p.keyboard.up('ArrowRight')
     ck('direct input',p.evaluate('qa.snap().x')>x+(.1 if g=='lanes' else 3))
     if gfx=='1' and os.getenv('ROAD_3D_SMOKE'):
      sim=p.evaluate('qa.step(30000,true)');ck('3D real rules five legs',sim['seen']==[0,1,2,3,4] and sim['state']=='over');ck('3D finish, no ranking',p.locator('#ovScore').text_content()=='전 구간 완주' and get(high)=='777' and not p.evaluate('window.calls'));ck('3D no page errors',not err);print(tag,'3D 입장·입력·5구간 완주·기록 분리',flush=True);cx.close();continue
     p.keyboard.press('p');frozen=p.evaluate('qa.snap().dist');p.wait_for_timeout(100);ck('pause',p.evaluate("qa.snap().state==='paused'&&qa.snap().dist==="+str(frozen)));p.keyboard.press('p');ck('resume',p.evaluate("qa.snap().state==='playing'"))
     first=p.evaluate('qa.step(9000,true,1,'+('true' if g=='lanes' else 'false')+')');ck('first checkpoint',first['leg']==1)
     if g=='lanes':ck('boost mix released by stage change',p.evaluate("qa.injected && qa.audio.includes(2) && qa.audio.at(-1)===null"))
     crash=p.evaluate('qa.step(10000,false)');print(tag,'loss trace',crash,'title=',p.locator('#ovScore').text_content(),'save=',get(key),flush=True)
     ck('checkpoint loss',crash['state']=='over' and p.locator('#ovScore').text_content()=='구간 종료' and len(json.loads(get(key)))==1)
     p.wait_for_timeout(480);click('#ovOver [data-act=restart]');ck('retry same leg',p.evaluate("qa.snap().leg===1&&qa.snap().state==='playing'"))
     sim=p.evaluate('qa.step(30000,true)');print(tag,'full trace',sim,flush=True);ck('all remaining stages',sim['seen']==[1,2,3,4]);ck('finish',sim['state']=='over' and p.locator('#ovScore').text_content()=='전 구간 완주');saved=json.loads(get(key));ck('five real split times',len(saved)==5 and min(saved)>3000 and max(saved)<90000)
     print(tag,'isolation',get(high),get(plays),p.evaluate('window.calls'),flush=True);ck('classic remains untouched',get(high)=='777' and get(plays)=='14' and not p.evaluate('window.calls'))
     p.reload(wait_until='domcontentloaded');p.wait_for_function('!!window.qa');ck('reopen classic',not p.evaluate('qa.snap().tour'));click('[data-mode="1"]');ck('choose unlocked checkpoint',p.locator('.tour-select option').count()==5 and get(key)==json.dumps(saved,separators=(',',':')))
     p.locator('.tour-select select').select_option('4');click('#ovStart [data-act=start]');ck('selected final stage',p.evaluate('qa.snap().leg===4'))
     if dev=='phone':
      p.set_viewport_size({'width':320,'height':640});p.wait_for_timeout(500)
      ck('320px final HUD has no clipping',p.locator('.tour-line').evaluate("el=>{const r=el.getBoundingClientRect(),s=document.querySelector('#stage').getBoundingClientRect();return r.width>200&&el.scrollWidth<=Math.ceil(r.width)+1&&r.left>=s.left-1&&r.right<=s.right+1&&r.top>=s.top&&r.bottom<=s.bottom+1&&el.scrollHeight<=el.clientHeight+1}"))
      p.set_viewport_size({'width':w,'height':h})
     p.reload(wait_until='domcontentloaded');p.wait_for_function('!!window.qa');p.evaluate('()=>{window.calls=0;Arcade.Rank.onOver=()=>{window.calls++};}');click('#ovStart [data-act=start]');ck('original start counter',get(plays)=='15');p.evaluate('qa.step(24000,false)');ck('classic game ends normally',p.evaluate("qa.snap().state==='over'&&window.calls===1"));ck('no errors',not err)
    except Exception as e:fail.append([tag,str(e),err]);print('FAIL',fail[-1],flush=True)
    cx.close()
 b.close()
print('Passed',passed,'Checks; failures',fail,flush=True);server.shutdown();sys.exit(bool(fail))
