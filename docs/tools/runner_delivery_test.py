"""로컬 실제 게임 페이지에서 기존 기록·실제 입력·완주·실패 경계를 확인합니다.
사용: CHROMIUM=/path/to/chrome python docs/tools/runner_delivery_test.py [phone-0 ...].
완주 동안에는 실제 충돌/수집·점프에 가상 시간만 적용하며 실제 기기 손맛을 대신하지 않습니다.
"""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
import os,sys,re,threading
ROOT=Path(__file__).resolve().parents[2]
PROBE="""
window.roofQA={
 snap:()=>({delivery,routeLeg,routeEvent,cargoLow,cargoHigh,holding,delivered,dist,score,routeTotal,routeFailure,dyingT,runT,ground:P&&P.ground,vy:P&&P.vy,y:P&&P.y,state:S.state}),
 plan:()=>EVENTS.map(e=>e.at+':'+e.kind+':'+e.leg),
 step:(mode)=>{
    let legLogs=[],steps=0, last=routeLeg,actions=0,sinceJump=50;
    while(S.state==='playing' && steps++<22000){
      if(mode!=='idle'&&!dyingT){
        // 앞 장애물의 위치를 보고 점프. 유리 전망대는 선반, 강변은 착지 화물을 노립니다.
        let b=obs.filter(o=>!o.dead&&(o.t==='block'||o.t==='pit')&&o.x+o.w>PX+5).sort((a,b)=>a.x-b.x)[0];
        if(mode==='skipCargo'){
          let parcel=coins.filter(o=>!o.highCargo&&o.x>PX+35&&o.x<PX+120).sort((a,b)=>a.x-b.x)[0];
          if(P.ground&&parcel){jump();actions++;sinceJump=0;}
          if(!P.ground&&b&&b.t==='block'&&P.jumps<2&&P.vy>70&&b.x-PX>0&&b.x-PX<speed*.38&&P.y>G-b.h-110){release();jump();actions++;sinceJump=0;}
        }
        if(P.ground&&sinceJump>.12&&b&&b.x>PX+8){
          let d=b.x-PX, want=b.t==='pit'?100:b.h>115?170:b.h>80?142:100;
          let factor=speed/365;
          let trigger=Math.max(80,want*factor);
          if(d<=trigger){jump();actions++;sinceJump=0;}
        }
        if(!P.ground&&b&&b.t==='pit'&&P.vy>100&&P.jumps<2&&overPit(PX)&&b.x+b.w-PX>speed*.18){release();jump();actions++;sinceJump=0;}
        if(P.ground&&holding)release();
      }
      let lc=cargoLow,hc=cargoHigh;update(1/120); sinceJump+=1/120;
      if(last!==routeLeg){legLogs.push({leg:last,time:runT,low:lc,high:hc});last=routeLeg;}
    }
    return {legs:legLogs,seconds:runT,dist,delivered,routeFailure,state:S.state,routeLeg,cargoLow,cargoHigh,routeTotal,dyingT,score,actions,steps,lastObstacle:obs.filter(o=>o.x<PX+200&&o.x+(o.w||60)>PX-60).map(o=>[o.t,Math.round(o.x),o.h,o.w]),py:P.y,v:P.vy};
 }
};
"""
class Local(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path.split('?')[0] in ('/runner/','/runner/index.html'):
   s=(ROOT/'runner/index.html').read_text().replace('  installDelivery();',PROBE+'\n  installDelivery();')
   s=re.sub(r'<link\b[^>]*href="https?://[^>]+>','',s);s=re.sub(r'<script\b[^>]*src="https?://[^>]*>\s*</script>','',s);b=s.encode()
   self.send_response(200);self.send_header('Content-Type','text/html;charset=utf-8');self.end_headers();self.wfile.write(b);return
  if self.path.endswith('/config.js'):self.send_response(200);self.end_headers();return
  super().do_GET()

def run(browser,url,tag,w,h,touch,gfx):
 ct=browser.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=tag.startswith('phone'),device_scale_factor=1,service_workers='block',**({'user_agent':'Mozilla/5.0 (X11; Linux x86_64) Chrome/109.0 Safari/537.36 Tesla/2024.20'} if tag.startswith('parked') else {}))
 ct.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).hostname in ('127.0.0.1',None) else r.abort())
 pg=ct.new_page();pg.set_default_timeout(75000);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));checks=[]
 def ck(name,ok):
  if not ok:raise AssertionError((name,pg.evaluate('roofQA.snap()'),errs))
  checks.append(name)
 def get(k):return pg.evaluate('k=>localStorage.getItem(k)',k)
 def snap():return pg.evaluate('roofQA.snap()')
 pg.add_init_script("if(!localStorage.getItem('neowa_plays_runner'))localStorage.setItem('neowa_plays_runner','7');for(let [k,v] of Object.entries({neowa_hub_runner_high:'397',neowa_runner_bestm:'567',neowa_runner_goal:'4',neowa_runner_tut:'1',neowa_gfx:'low',neowa_mute:'1',neowa_3d:'"+gfx+"'})){if(!localStorage.getItem(k))localStorage.setItem(k,v);}")
 try:
  pg.goto(url+'/runner/',wait_until='domcontentloaded');pg.wait_for_function('window.roofQA && Arcade.G3D');pg.wait_for_function('!!Arcade.G3D.on==='+('true' if gfx=='1' else 'false'),timeout=100000)
  ck('base selected',pg.locator('[data-mode="0"]').get_attribute('aria-pressed')=='true')
  pick=pg.locator('[data-mode="1"]');start=pg.locator('#ovStart [data-act=start]')
  if touch:pick.tap(force=True)
  else:pick.focus();pg.keyboard.press('Enter')
  ck('choose without starting',snap()['delivery'] and snap()['state']=='ready');ck('new key before start',get('neowa_runner_delivery_plays_v1') is None and get('neowa_plays_runner')=='7')
  pg.evaluate('()=>{window.rankCalls=0;Arcade.Rank.onOver=()=>{window.rankCalls++;};}')
  if touch:start.tap(force=True)
  else:start.focus();pg.keyboard.press('Enter')
  ck('start once',get('neowa_runner_delivery_plays_v1')=='1' and get('neowa_plays_runner')=='7');pg.keyboard.press('p');ck('pause',snap()['state']=='paused');d=snap()['dist'];pg.wait_for_timeout(80);ck('pause freezes',snap()['dist']==d);pg.keyboard.press('p')
  pg.wait_for_timeout(150);ck('playing',snap()['state']=='playing')
  if touch:
   bb=pg.locator('#cv').bounding_box();pg.touchscreen.tap(bb['x']+bb['width']*.4,bb['y']+bb['height']*.56)
  else:pg.keyboard.press('Space')
  ck('actual jump input',not snap()['ground'] or snap()['vy']<0)
  if gfx=='1':
   out=Path(os.environ.get('SHOT_DIR','/tmp/neowa-rooftop-shots'));out.mkdir(exist_ok=True);pg.screenshot(path=str(out/(tag+'.png')),timeout=100000);pg.evaluate('Arcade.shell.cfg.render=()=>{}')
  if os.environ.get('PILOT_ONLY'):
   answer=pg.evaluate("roofQA.step('"+os.environ.get('PILOT_ONLY')+"')");print(tag,answer,flush=True);return
  answer=pg.evaluate("roofQA.step('pilot')");print(tag,answer,flush=True)
  ck('all 4 stops',answer['delivered']==4 and answer['state']=='over' and [i['leg'] for i in answer['legs']]==[0,1,2])
  ck('completion score',pg.evaluate("()=>document.getElementById('ovScore').textContent")=='배송 완주' and pg.evaluate("s=>document.getElementById('ovMeta').textContent.includes(Arcade.fmt(s)+'점')",answer['score']))
  ck('completion saved',get('neowa_runner_delivery_v1')=='4')
  ck('no online or mixed results',pg.evaluate("rankCalls===0 && Array.from(document.querySelectorAll('.ov-share,[data-best]')).every(e=>!e.getClientRects().length)"))
  ck('classic saves unchanged',[get(x) for x in ['neowa_hub_runner_high','neowa_runner_bestm','neowa_runner_goal','neowa_runner_tut']]==['397','567','4','1'])
  pg.locator('#ovOver [data-act=restart]').click(force=True);ck('retry',snap()['routeLeg']==0 and snap()['delivered']==0 and get('neowa_runner_delivery_plays_v1')=='2');fail=pg.evaluate("roofQA.step('idle')");ck('idle fail genuine',fail['state']=='over' and fail['delivered']==0 and bool(fail['routeFailure']));ck('prior completion remains',get('neowa_runner_delivery_v1')=='4')
  pg.locator('#ovOver [data-act=restart]').click(force=True);miss=pg.evaluate("roofQA.step('skipCargo')");ck('safe arrival with too few low parcels fails',miss['state']=='over' and '소포 부족' in miss['routeFailure'] and miss['dist']>=6000);ck('shortage ending explains cause',pg.evaluate("document.querySelector('#ovOver .ov-kick').textContent.includes('소포 부족')"));ck('retry count isolated',get('neowa_runner_delivery_plays_v1')=='3' and get('neowa_plays_runner')=='7');ck('all failed runs keep completion',get('neowa_runner_delivery_v1')=='4')
  pg.locator('#ovOver a',has_text='모드 선택').click(force=True);pg.wait_for_function('window.roofQA');ck('go to original',not snap()['delivery']);pg.evaluate('()=>{window.rankCalls=0;Arcade.Rank.onOver=()=>{window.rankCalls++;};}');pg.locator('#ovStart [data-act=start]').click(force=True);ck('old counter independent',get('neowa_plays_runner')=='8' and get('neowa_runner_delivery_plays_v1')=='3');pg.evaluate("roofQA.step('idle')");ck('classic loses through original ranking path',pg.evaluate('rankCalls===1') and get('neowa_runner_delivery_v1')=='4');ck('no runtime error',not errs)
  print(tag,len(checks),'PASS',flush=True);return len(checks)
 finally:ct.close()
def main():
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Local,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as pw:
  with pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking','--disable-dev-shm-usage']) as b:
   total=0
   for name,w,h,touch in [('phone',390,844,True),('desktop',1280,800,False),('parked',1180,720,True)]:
    for gfx in ('0','1'):
     tag=name+'-'+gfx
     if len(sys.argv)>1 and tag not in sys.argv[1:]:continue
     total+=(run(b,'http://127.0.0.1:'+str(server.server_port),tag,w,h,touch,gfx) or 0)
   print(total,'검수 통과',flush=True)
 server.shutdown()
if __name__=='__main__':main()
