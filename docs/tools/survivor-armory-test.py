#!/usr/bin/env python3
# 강화 카드의 레이아웃과 실제 입력을 격리된 브라우저로 검사합니다.
# 사용: python3 docs/tools/survivor-armory-test.py (Python playwright와 Chromium 필요)
# 별도 바이너리: CHROMIUM_EXECUTABLE=/path/to/chromium. ARMORY_WEBGL=1 은 실제 WebGL 검사도 실행합니다.
# 테스트 계측은 배포 파일이 아닌 격리 서버의 시험용 응답에만 주입합니다.
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import threading, os, urllib.parse, re, json, time, hashlib
root=Path(__file__).resolve().parents[2];out=root/'docs/tools/shots/survivor-armory';out.mkdir(parents=True,exist_ok=True)
HOOK=r"""
  // 격리 시험 페이지에서만 주입하는 테스트용 계측. 배포 파일에는 없음.
  window.__armoryQA = {
    all:function() { var out=[]; CARDS.forEach(function(q){ for(var l=0;l<q.max;l++)out.push({id:q.id,l:l,evo:false}); if(q.ev)out.push({id:q.id,l:q.max,evo:true}); }); FILL.forEach(function(q){out.push({id:q.id,l:0,evo:false});});return out; },
    show:function(items,level,slot){P.lv={};P.evo={};P.hp=2;P.max=5;P.inv=0;time=61;score=777;xp=0;need=1000;lvl=level||2;choosing=true;chT=.7;sel=slot||0;joy=drag=null;keys={};
      choices=items.map(function(a){var q=CB[a.id];if(q){P.lv[a.id]=a.l||0;if(a.evo){P.lv[q.ev[0]]=1;}}return {id:a.id,evo:a.evo?1:0};});if(P.lv.hp)P.max=5+P.lv.hp;hud();
    },
    natural:function(){xp=0;need=5;gems.push({x:P.x,y:P.y,t:0,v:5});},
    state:function(){return {state:S.state,choosing:choosing,chT:chT,sel:sel,choices:choices,lv:Object.assign({},P.lv),evo:Object.assign({},P.evo),hp:P.hp,max:P.max,score:score,xp:xp,lvl:lvl,time:time,land:land,W:W,H:H,g3:!!G3.on,stage:[stage.getBoundingClientRect().width,stage.getBoundingClientRect().height],canvas:$('cv').getBoundingClientRect().toJSON()};},
    pos:function(i){var b=cardBox(i),r=$('cv').getBoundingClientRect();return {x:r.x+(b.x+b.w/2)*r.width/W,y:r.y+(b.y+b.h/2)*r.height/H,w:b.w*r.width/W,h:b.h*r.height/H,b:b};},
    layout:function(){if(typeof armWrap==='undefined')return [];var c=$('cv').getContext('2d'),out=[];c.save();var b=cardBox(0),art=land?Math.min(b.w-28,146):128,tw=land?b.w-27:b.w-art-34;this.all().forEach(function(a){var q=CB[a.id]||FILL[a.id==='core'?1:0],d=armWrap(c,a.evo?q.ev[2]:q.d(a.l),tw,land?18:19);out.push([a.id,a.l,a.evo,d.size,d.lines,tw]);});c.restore();return out;},
    chain:function(){this.show([{id:'core'},{id:'dmg'},{id:'rate'}],3);need=5;xp=0;}
  };
"""
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(root),**kwargs)
 def do_GET(self):
  u=urllib.parse.urlsplit(self.path)
  if 'qa=1' in u.query and u.path in ('/survivor/index.html',):
   data=(root/u.path.lstrip('/')).read_text().replace('  demo(); showArchive();',HOOK+'\n  demo(); showArchive();').encode()
   self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
  else:super().do_GET()
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)
result=[]; failures=[]
def check(b,label):
 if not b:raise AssertionError(label)
 result.append(label)
first=[{'id':'blade','l':0},{'id':'bolt','l':2},{'id':'hp','l':1}]
evo=[{'id':'rail','l':5,'evo':True},{'id':'plasma','l':0},{'id':'emp','l':4}]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 def context(w,h,t,g):
  ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=t,is_mobile=t,device_scale_factor=1)
  ctx.add_init_script(f"localStorage.setItem('neowa_3d','{int(g)}');localStorage.setItem('neowa_mute','1');localStorage.setItem('neowa_survivor_tut','1');")
  ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort());return ctx
 def launch(ctx,file='index.html'):
  p=ctx.new_page();es=[];p.on('pageerror',lambda e:es.append(str(e)))
  p.goto(url+'/survivor/'+file+'?qa=1',wait_until='domcontentloaded',timeout=30000);p.wait_for_function("window.__armoryQA && Arcade.shell.state==='ready'",timeout=20000)
  bb=p.locator('#ovStart [data-act=start]').bounding_box();p.mouse.click(bb['x']+bb['width']/2,bb['y']+bb['height']/2)
  p.wait_for_function("Arcade.shell.state==='playing'",timeout=10000);return p,es
 def show(p,items,lvl=2,index=0):p.evaluate("([a,l,i])=>__armoryQA.show(a,l,i)",[items,lvl,index])
 def st(p):return p.evaluate('__armoryQA.state()')
 def select(p,i,t,mode='pointer'):
  z=p.evaluate("i=>__armoryQA.pos(i)",i)
  if mode=='numeric':p.keyboard.press(str(i+1))
  elif mode=='key':
   for _ in range(i):p.keyboard.press('ArrowRight')
   p.keyboard.press('Enter')
  elif t:p.touchscreen.tap(z['x'],z['y'])
  else:p.mouse.click(z['x'],z['y'])
 def photo(p,name):
  p.wait_for_timeout(140);p.screenshot(path=str(out/name),animations='disabled')
 print('layouts and interactions',flush=True)
 for w,h,t,alltypes in [(320,568,True,True),(390,844,True,False),(1280,800,False,True),(1180,720,True,False)]:
  ctx=context(w,h,t,False);p,errors=launch(ctx)
  if w==390:
   p.wait_for_timeout(850);show(p,evo,12);p.evaluate("document.getElementById('banner').style.display='none'");photo(p,'evolution-phone.png')
  if w==1280:
   p.wait_for_timeout(850);show(p,evo,12);p.evaluate("document.getElementById('banner').style.display='none'");photo(p,'evolution-landscape.png')
  lays=p.evaluate('__armoryQA.layout()');print(w,'layout',st(p)['W'],st(p)['H'], 'smallest font', min(x[3] for x in lays),'long lines',[x[:5] for x in lays if len(x[4])>2],flush=True)
  check(all(len(x[4])<=2 for x in lays),f'{w} all descriptions <= 2 rows')
  cases=p.evaluate('__armoryQA.all()')
  if not alltypes:
   cases=[e for i,e in enumerate(cases) if e['l']==0 or e['evo'] or i==0]
  p.wait_for_timeout(100)
  for j,case in enumerate(cases):
   i=j%3;items=[{'id':'dmg','l':0},{'id':'bolt','l':0},{'id':'hp','l':0}];items[i]=case
   ids={case['id']}
   for z in range(3):
    if z==i:continue
    if items[z]['id'] in ids:items[z]={'id':'speed' if 'speed' not in ids else 'magnet','l':0}
    ids.add(items[z]['id'])
   show(p,items,8);before=st(p);pos=p.evaluate("i=>__armoryQA.pos(i)",i);check(pos['h']>=44 and pos['w']>=44,f'{w} target {j} touch area')
   mode='pointer' if t else ('pointer' if j%3==0 else 'numeric' if j%3==1 else 'key')
   select(p,i,t,mode);after=st(p)
   check(not after['choosing'] and after['state']=='playing',f'{w} {j} {case["id"]} choice resumed')
   id=case['id']
   if case['evo']: check(after['evo'].get(id)==1,f'{w} {id} evolves')
   elif id=='supply':check(after['score']==1077 and after['hp']==3,f'{w} supply')
   elif id=='core':check(after['xp']==12,f'{w} core')
   else:check(after['lv'].get(id)==case['l']+1,f'{w} {id} lv={case["l"]+1}')
   if id=='hp':check(after['max']==6+case['l'] and after['hp']==after['max'],f'{w} hp effect')
  print(w,'actual selection variants',len(cases),flush=True)
  if w==320:
   show(p,first,6);photo(p,'narrow-phone.png');before=st(p);p.keyboard.press('Escape');p.wait_for_function("Arcade.shell.state==='paused'");select(p,1,True);paused=st(p);check(paused['choosing'] and paused['state']=='paused' and paused['lv']==before['lv'],'paused selection blocked')
   bb=p.locator('#ovPause [data-act=resume]').bounding_box();p.touchscreen.tap(bb['x']+bb['width']/2,bb['y']+bb['height']/2);p.wait_for_function("Arcade.shell.state==='playing'");after=st(p);check(after['choices']==before['choices'] and after['lv']==before['lv'],'resume preserves options');select(p,1,True);check(st(p)['lv']['bolt']==3,'selection after resume')
   p.evaluate('__armoryQA.chain()');select(p,0,True);a=st(p);check(a['choosing'] and a['lvl']==4 and a['chT']<.18,'repeat level triggers next without passing selection')
   p.wait_for_timeout(400);check(st(p)['choosing'],'later choice remains open')
  check(not errors,f'{w} no pageerrors');ctx.close()
 if os.environ.get('ARMORY_WEBGL')=='1':
  print('3D focused verification',flush=True)
  for w,h,t in [(1180,720,True),(390,844,True)]:
   ctx=context(w,h,t,True);p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto(url+'/survivor/index.html?qa=1',wait_until='domcontentloaded',timeout=45000)
   p.wait_for_function("window.__armoryQA && Arcade.shell.state==='ready'",timeout=30000);p.wait_for_function('__armoryQA.state().g3',timeout=60000)
   p.keyboard.press('Space')
   if st(p)['state']=='ready':
    bb=p.locator('#ovStart [data-act=start]').bounding_box()
    p.touchscreen.tap(bb['x']+bb['width']/2,bb['y']+bb['height']/2)
   p.wait_for_function("Arcade.shell.state==='playing'",timeout=30000)
   show(p,evo,12)
   before=st(p);check(before['g3'] and before['choosing'],f'{w} actual 3D and card layer')
   select(p,0,t);after=st(p);check(after['evo']['rail']==1 and not after['choosing'],f'{w} 3D upgrade selected');check(not errors,f'{w} 3D no pageerrors');print(w,'3D selection pass',flush=True);ctx.close()
 browser.close()
 print('all checks',len(result),flush=True)
(out/'checks.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
server.shutdown()
