"""우주 광부·스네이크 선택 도전 검수. 임시 브라우저와 로컬 파일만 사용합니다.
TRAIL_CHROMIUM=/usr/bin/chromium python3 docs/tools/trails-depth.py [phone-0-snake ...]
훅은 격리 서버 응답에만 삽입. snake 자연 경로/rock 이동 및 채굴을 시간 가속하며,
별도 목표 이벤트 격리 케이스는 물체 배치/목표별 타격을 명시적으로 주입합니다.
"""
from pathlib import Path
from urllib.parse import urlsplit
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from playwright.sync_api import sync_playwright
import os,sys,json,re,threading
root=Path(__file__).resolve().parents[2]
sn=r"""
function routeBot(){
  if(trans||dying||stopT>0||queue.length||acc+.034<interval)return;
  var l=LEGS[leg],h=snake[0],target=hole||((l.rock>broken&&power>0)?rocks.slice().sort((a,b)=>wrapDist(h,a)-wrapDist(h,b))[0]:null)||(l.rock>broken&&pepper?pepper:null)||(l.bug>caught&&bug?bug:null)||food;
  if(!target)return;
  var dirs=[[1,0],[-1,0],[0,1],[0,-1]],next=[],seen=new Set([h.x+':'+h.y]),first=null;
  for(var d of dirs){if(d[0]===-dir.x&&d[1]===-dir.y)continue;var x=wrapX(h.x+d[0]),y=wrapY(h.y+d[1]);if(blocked(x,y))continue;next.push({x,y,d});seen.add(x+':'+y);}
  var fallback=next[0];while(next.length){var q=next.shift();if(q.x===target.x&&q.y===target.y){first=q;break;}
    dirs.forEach(d=>{var x=wrapX(q.x+d[0]),y=wrapY(q.y+d[1]),k=x+':'+y;if(!seen.has(k)&&!blocked(x,y)){seen.add(k);next.push({x,y,d:q.d});}});
  }
  var q=first||fallback;if(q)turn(q.d[0],q.d[1]);
}
window.qa={snap:()=>({state:S.state,leg,expedition,head:snake[0],queue:queue.slice(),dir,clock:denTime,food:eaten,broken,caught,combo:legCombo,hole,trans:trans&&trans.k,len:snake.length+grow,spawnClear:!rocks.some(r=>snake.some(t=>r.x===t.x&&r.y===t.y)),three:G3.on}),
step:(n,bot=false,stop=-1)=>{var seen=[];for(var i=0;i<n&&S.state==='playing';i++){if(seen.indexOf(leg)<0)seen.push(leg);if(bot)routeBot();update(1/30);if(stop>=0&&leg>=stop)break;}return {seen,snap:qa.snap()}},
fixture:()=>{ // actual event functions: staged objects positioned adjacent before a legal step
 var l=LEGS[leg];trans=null;stopT=0;grace=0;queue=[];var present=snake.length+grow;
 function align(n){n=Math.max(n,5);snake=[];for(var i=0;i<n;i++)snake.push({x:7-i%6,y:5+Math.floor(i/6)});prev=snake.map(cell);grow=0;dir={x:1,y:0};queue=[];acc=0;grace=0;food=null;pepper=null;bug=null;hole=null;rocks=[];}
 // prove the gate doesn't open merely for food in a special stage.
 align(present);
 for(var k=0;k<Math.max(l.food,l.len?l.len-5:0);k++){align(snake.length+grow);comboT=10;food={x:8,y:5,born:0};step();}
 var blockedGate=!!hole;
 if(l.rock){align(snake.length+grow);pepper={x:8,y:5,t:10};step();for(var k=0;k<l.rock;k++){align(snake.length+grow);rocks=[{x:8,y:5,k:0}];step();}}
 if(l.bug){align(snake.length+grow);bug={x:8,y:5,t:8,px:8,py:5,mv:1,k:1,a:0};step();}
 denGate();hud();var done=denReady()&&!!hole;
 // Enter real den at adjacent square, and run full transitions.
 if(done){var n=snake.length+grow;align(n);hole={x:8,y:5,t:0};step();qa.step(180,false,leg+1);}
 return {beforeSpecial:blockedGate,done,snap:qa.snap()};
},lose:()=>{trans=null;stopT=0;die();qa.step(100)}};
"""
rk=r"""
function oreBot(){
 if(!P)return;var goal=LEGS[leg],target;
 var visible=rocks.filter(r=>!r.dead&&r.x>=0&&r.x<=W&&r.y>=TOP&&r.y<=H);
 function close(a){return a.slice().sort((a,b)=>Math.hypot(a.x-P.x,a.y-P.y)-Math.hypot(b.x-P.x,b.y-P.y))[0];}
 if(gauge>=100&&visible.length&&(goal.drill>contractStats.drill||visible.some(r=>Math.hypot(r.x-P.x,r.y-P.y)<100)))drill();
 var nearRock=close(visible),ore=close(ores),item=close(items);
 if(drillT>0&&goal.drill>contractStats.drill)target=nearRock;
 else target=goal.items>contractStats.items&&item?item:ore||item||{x:W*(.5+.28*Math.cos(clock*.8)),y:TOP+(H-TOP)*(.5+.28*Math.sin(clock*.8))};
 if(!target)return;
 var x=target.x-P.x,y=target.y-P.y;
 if(drillT<=0&&nearRock){var dx=P.x-nearRock.x,dy=P.y-nearRock.y,r=Math.hypot(dx,dy),k=Math.max(0,nearRock.r+122-r);if(r<nearRock.r+105&&P.inv<=0){x+=dx/Math.max(1,r)*k*4;y+=dy/Math.max(1,r)*k*4;}}
 keys={ArrowRight:x>15,ArrowLeft:x< -15,ArrowDown:y>15,ArrowUp:y< -15};
}
window.qa={snap:()=>({state:S.state,leg,expedition,clock,ore:oreN,counters:{...contractStats},zone,wave,lives,power,gauge,drillT,pos:{x:P&&P.x,y:P&&P.y},three:G3.on,goal:expedition&&contractMet(),kind:rocks.map(r=>r.k)}),
step:(n,bot=false,stop=-1)=>{var seen=[];for(var i=0;i<n&&S.state==='playing';i++){if(seen.indexOf(leg)<0)seen.push(leg);if(bot)oreBot();update(1/30);if(stop>=0&&leg>=stop)break;}return {seen,snap:qa.snap()}},
fixture:()=>{
 var l=LEGS[leg],n=leg;P.inv=100;keys={};P.vx=P.vy=0;rocks=[];shots=[];mis=[];ores=[];items=[];thief=null;comets=[];later=[];
 // test ore pickup through standard update and stage gate before special targets
 for(var i=0;i<l.ore;i++)dropOre(P.x,P.y,1);
 update(.01);var early=leg!==n||S.state==='over';
 if(early)return {early,snap:qa.snap()};
 if(l.ice){for(var i=0;i<l.ice;i++){var r=addRock(P.x+100,P.y,1,2,0);hitRock(r,r.hp);}}
 if(l.items){for(var i=0;i<l.items;i++)items.push({x:P.x,y:P.y,k:0,t:12});}
 if(l.drill){gauge=100;drill();for(var i=0;i<l.drill;i++){var r=addRock(P.x,P.y,1,0,0);r.vx=r.vy=0;}P.inv=10;}
 if(l.boss){var r=addRock(P.x+130,P.y,4,1,0);hitRock(r,r.hp);}
 update(.01);return {early,snap:qa.snap()};
},lose:()=>{clock=LEGS[leg].limit+.01;update(.01)}};
"""
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
 def do_GET(self):
  g=self.path.split('?')[0].strip('/')
  if g in ('snake','rocks'):
   s=(root/g/'index.html').read_text();needle='routeMenu();hud();' if g=='snake' else '  routeMenu();\n'
   s=s.replace(needle,(sn if g=='snake' else rk)+'\n'+needle,1)
   s=re.sub(r'<link\b[^>]*href="https?://[^>]+>','',s);s=re.sub(r'<script\b[^>]*src="https?://[^>]*>\s*</script>','',s)
   b=s.encode(); self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b);return
  super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start()
out=root/'docs/tools/shots/trails-depth';out.mkdir(parents=True,exist_ok=True)
tags=sys.argv[1:];passed=0;fail=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('TRAIL_CHROMIUM') or None,args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking'])
 for dev,w,h,touch in [('phone',390,844,True),('desktop',1280,800,False),('tesla',1180,720,True)]:
  for gfx in ['0','1']:
   for g in ['snake','rocks']:
    tag=f'{dev}-{gfx}-{g}'
    if tags and tag not in tags:continue
    cx=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=dev=='phone',device_scale_factor=1,service_workers='block')
    cx.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).hostname=='127.0.0.1' else r.abort())
    p=cx.new_page();p.set_default_timeout(15000);err=[];p.on('pageerror',lambda e:err.append(str(e)))
    key='neowa_snake_den_v1' if g=='snake' else 'neowa_rocks_contract_v1';high='neowa_hub_'+g+'_high';plays='neowa_plays_'+g;total=6 if g=='snake' else 5
    def get(k):return p.evaluate('k=>localStorage.getItem(k)',k)
    def ck(name,t):
     global passed
     if not t:raise AssertionError(name)
     passed+=1
    def tap(sel):
     loc=p.locator(sel);loc.evaluate("el=>el.scrollIntoView({block:'nearest'})")
     if touch:
      pt=loc.evaluate("el=>{const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return el.contains(document.elementFromPoint(x,y))?[x,y]:null}");assert pt,'tap target: '+sel;p.touchscreen.tap(*pt)
     else:loc.focus();p.keyboard.press('Enter')
    try:
     p.add_init_script("localStorage.setItem('neowa_3d','"+gfx+"');localStorage.setItem('neowa_mute','1');if(!localStorage['"+high+"']){localStorage.setItem('"+high+"','777');localStorage.setItem('"+plays+"','14');}")
     p.goto(f'http://127.0.0.1:{server.server_address[1]}/{g}/',wait_until='domcontentloaded');p.wait_for_function('!!window.qa&&!!Arcade.G3D&&!!Arcade.Rank')
     if gfx=='1':p.wait_for_function('!!Arcade.G3D.on',timeout=35000)
     p.evaluate('()=>{window.calls=0;Arcade.Rank.onOver=()=>{window.calls++};}');ck('rank spy inert',p.evaluate('window.calls')==0)
     ck('graphics',p.evaluate('!!Arcade.G3D.on')==(gfx=='1'));ck('classic start mode',p.locator('[data-mode="0"]').get_attribute('aria-pressed')=='true')
     if g=='rocks':ck('default task capsule hidden',p.locator('.rk-task').evaluate("e=>getComputedStyle(e).display==='none'"))
     tap('[data-mode="1"]');ck('no start from mode selector',p.evaluate("qa.snap().expedition&&qa.snap().state==='ready'"))
     tap('#ovStart [data-act=start]');p.evaluate('qa.step(31)');ck('original plays untouched',get(plays)=='14' and get(key+'_plays')=='1')
     # physical input, not test-call driver
     before=p.evaluate('qa.snap()');box=p.locator('#cv').bounding_box()
     if touch:
      c=cx.new_cdp_session(p);x0=box['x']+box['width']*.45;y0=box['y']+box['height']*.5
      for ty,yy in [('touchStart',y0),('touchMove',y0+88)]:c.send('Input.dispatchTouchEvent',{'type':ty,'touchPoints':[{'x':x0,'y':yy}]})
      p.evaluate('qa.step(8)');c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
     else:p.keyboard.down('ArrowDown');p.evaluate('qa.step(8)');p.keyboard.up('ArrowDown')
     ck('direct control',p.evaluate("qa.snap().dir.y===1||qa.snap().queue.some(q=>q.y===1)" if g=='snake' else "qa.snap().pos.y>"+str(before['pos']['y']+.5)))
     if os.getenv('TRAIL_SHOTS') and gfx=='0':p.screenshot(path=str(out/(tag+'-hud.png')))
     p.keyboard.press('p');frozen=p.evaluate('qa.snap().clock');p.wait_for_timeout(120);ck('pause freezes time',p.evaluate('qa.snap().state===\'paused\'&&qa.snap().clock==='+str(frozen)));p.keyboard.press('p')
     if gfx=='1' and os.getenv('TRAIL_QUICK3D'):
      q=p.evaluate('qa.fixture()');ck('3D first objective',q['snap']['leg']==1);ck('3D no errors',not err);print(tag,'3D input & objective',q,flush=True);cx.close();continue
     # full natural model attempt without editing board fields: optional, separate from fixture results
     if os.getenv('TRAIL_NATURAL'):
      r=p.evaluate("qa.step(18000,true,1)");print(tag,'natural first',r,flush=True)
      if r['snap']['state']=='over':
       p.wait_for_timeout(600);tap('#ovOver [data-act=restart]')
     # first checkpoint fixture, if the natural attempt hasn't already advanced
     if p.evaluate('qa.snap().leg')==0:
      q=p.evaluate('qa.fixture()');print(tag,'first',q,flush=True)
     ck('first gate',p.evaluate('qa.snap().leg===1') and len(json.loads(get(key)))==1)
     p.evaluate('qa.lose()');ck('failure no new stamp',p.locator('#ovScore').text_content()=='도전 종료' and len(json.loads(get(key)))==1)
     p.wait_for_timeout(600);tap('#ovOver [data-act=restart]');ck('retry same stage',p.evaluate("qa.snap().leg===1&&qa.snap().state==='playing'"))
     for i in range(1,total):
      q=p.evaluate('qa.fixture()');print(tag,'stage',i+1,q,flush=True)
      ck('special gate before complete',q.get('beforeSpecial',q.get('early',False))==False if (g=='snake' and i in [2,3])or g=='rocks' else True)
      ck('goal transition',(q['snap']['state']=='playing' and q['snap']['leg']==i+1) if i<total-1 else q['snap']['state']=='over')
      if g=='snake' and i<total-1:ck('next spawn clear',q['snap']['spawnClear'])
     ck('all stamped and title',len(json.loads(get(key)))==total and p.locator('#ovScore').text_content()=='원정 완료')
     print(tag,'isolation',get(high),get(plays),p.evaluate('window.calls'),flush=True);ck('classic and rank unchanged',get(high)=='777' and get(plays)=='14' and p.evaluate('window.calls')==0)
     if os.getenv('TRAIL_SHOTS') and gfx=='0':p.wait_for_timeout(800);p.screenshot(path=str(out/(tag+'-finish.png')))
     p.reload(wait_until='domcontentloaded');p.wait_for_function('!!window.qa')
     ck('reload classic default',p.evaluate('!qa.snap().expedition'));tap('[data-mode="1"]');ck('all stages unlocked',p.locator('.depth-select option').count()==total)
     p.locator('.depth-select select').select_option(str(total-1));tap('#ovStart [data-act=start]');ck('choose last stage',p.evaluate('qa.snap().leg')==total-1)
     if dev=='phone':
      p.set_viewport_size({'width':320,'height':640});p.wait_for_timeout(350)
      selector='.rk-task' if g=='rocks' else '#hMul'
      ck('narrow HUD',p.locator(selector).evaluate("el=>{const r=el.getBoundingClientRect(),s=document.querySelector('#stage').getBoundingClientRect();return r.width>20&&el.scrollWidth<=Math.ceil(r.width)+1&&r.left>=s.left-1&&r.right<=s.right+1&&r.top>=s.top-1&&r.bottom<=s.bottom+1}"))
      p.set_viewport_size({'width':w,'height':h})
     p.reload(wait_until='domcontentloaded');p.wait_for_function('!!window.qa&&!!Arcade.Rank');p.evaluate('()=>{window.calls=0;Arcade.Rank.onOver=()=>{window.calls++};}');ck('rank spy inert',p.evaluate('window.calls')==0);tap('#ovStart [data-act=start]')
     ck('original start preserved',get(plays)=='15');ck('no page errors',not err)
    except Exception as e:fail.append([tag,str(e),err]);print('FAIL',fail[-1],flush=True)
    cx.close()
 b.close()
print('Passed',passed,'checks; failures',fail,flush=True);server.shutdown();sys.exit(bool(fail))
