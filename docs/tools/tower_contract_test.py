"""건축 계약을 격리된 실제 사이트에서 실행합니다. CHROMIUM으로 실행 파일을 지정할 수 있습니다.
기기 화면을 모사한 검사이며 실기 확인을 대체하지 않습니다. 외부 요청·실제 랭킹 호출은 차단합니다.
실제 입력 한 번을 검증하고, 빠른 완주·실패는 원래 물리와 충돌 판정에 가상 시간만 적용합니다.
"""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from functools import partial
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
import os,sys,re,threading
root=Path(__file__).resolve().parents[2]
initjs="""window.ct={
 snap:()=>({mode:contractMode,site,built,floors,score,charges,life:endT,store:medal(),state:S.state,rank:window.rankHit}),
 freezeGfx:()=>{window.oldDraw=S.cfg.render;S.cfg.render=()=>{};},
 align:(amount,repair)=>{for(let i=0;i<2000&&S.state==='playing';i++){if(cur && siteIntro<=0 && clock>=.3 && cur.reinforce===repair && Math.abs(Math.abs(cur.p)-amount)<2)return {ok:true,pass:cur.reinforce};update(1/120);}return {ok:false};},
 run:(win)=>{let seen=new Set(),feedback=new Set(),repairCount=0,posted=0,ticks=0;while(ticks++<110000&&S.state==='playing'){update(1/80);seen.add(site);if(!cur||endT||siteIntro>0)continue;if(!win){if(Math.abs(cur.p)>225&&clock>.3)drop();continue;}let want=site===2 && Math.min(stack.at(-1).w,stack.at(-1).d)<160, target=0; if(!!cur.reinforce===want&&Math.abs(cur.p-target)<5&&clock>.3){let old=floors,repair=cur.reinforce,id=site;drop();if(floors>old){posted++;if(repair)repairCount++;feedback.add(id);}}}return {seen:[...seen],feedback:[...feedback],minutes:ticks/80/60,repairCount,posted,state:S.state,score};},
 canWiden:()=>{let pre=stack.at(-1), axis=cur.ax,s0=axis==='x'?pre.w:pre.d,off=Math.abs(cur.p),wanted=cur.reinforce;drop();let after=stack.at(-1),width=axis==='x'?after.w:after.d;return wanted && width>=Math.min(MAXW,s0-off+20);}};"""
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path.split('?')[0] in ('/tower/','/tower/index.html'):
   s=(root/'tower/index.html').read_text().replace('  installContract();',initjs+'\n  installContract();')
   s=re.sub(r'<link\b[^>]*href="https?://[^>]+>','',s);s=re.sub(r'<script\b[^>]*src="https?://[^>]*>\s*</script>','',s);b=s.encode()
   self.send_response(200);self.send_header('Content-Type','text/html;charset=utf-8');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b);return
  if self.path.endswith('config.js'):self.send_response(200);self.end_headers();return
  super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root)));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking','--disable-dev-shm-usage'])
 stats={};bad=[]
 for dev,w,h,touch in [('phone',390,844,True),('desktop',1280,800,False),('parked',1180,720,True)]:
  for gfx in ('0','1'):
   tag=dev+'-'+gfx
   if len(sys.argv)>1 and tag not in sys.argv[1:]:continue
   c=b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=dev=='phone',device_scale_factor=1,service_workers='block',**({'user_agent':'Mozilla/5.0 (X11; Linux x86_64) Chrome/109.0 Safari/537.36 Tesla/2024.20'} if dev=='parked' else {}));c.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).hostname in ('127.0.0.1',None) else r.abort());pg=c.new_page();pg.set_default_timeout(90000);errs=[];cnt=0;pg.on('pageerror',lambda e:errs.append(str(e)))
   def ck(msg,condition):
    global cnt
    if not condition:raise AssertionError(msg)
    cnt+=1
   try:
    seed="if(!localStorage.getItem('neowa_plays_tower'))localStorage.setItem('neowa_plays_tower','7');localStorage.setItem('neowa_3d','"+gfx+"');localStorage.setItem('neowa_gfx','low');localStorage.setItem('neowa_mute','1');localStorage.setItem('neowa_tower_bestf','9');localStorage.setItem('neowa_hub_tower_high','397');"
    pg.add_init_script(seed);pg.goto(f'http://127.0.0.1:{server.server_address[1]}/tower/',wait_until='domcontentloaded');pg.wait_for_function('window.ct&&Arcade.G3D');pg.wait_for_function('!!Arcade.G3D.on==='+('true' if gfx=='1' else 'false'),timeout=115000)
    ck('classic initially selected',pg.locator('[data-mode="0"]').get_attribute('aria-pressed')=='true');sel=pg.locator('[data-mode="1"]')
    if touch:sel.tap(force=True)
    else:sel.focus();pg.keyboard.press('Enter')
    ck('choice is not also start',pg.evaluate("ct.snap().state==='ready' && ct.snap().mode"));ck('mode hint', '4개 현장' in pg.locator('#ovStart .ov-ctrl span').last.text_content());pg.locator('#ovStart [data-act="start"]').click(force=True);pg.wait_for_timeout(500)
    ck('one start',pg.evaluate("localStorage.getItem('neowa_tower_harbor_plays_v1')==='1' && localStorage.getItem('neowa_plays_tower')==='7'"))
    pg.evaluate("()=>{window.rankHit=0;Arcade.Rank.onOver=()=>{rankHit++};ct.freezeGfx()}");ck('site announcement first', '부두 창고' in pg.locator('#banner').text_content())
    pg.keyboard.press('p');ck('pause',pg.evaluate("ct.snap().state==='paused'"));pg.keyboard.press('p');ck('resume',pg.evaluate("ct.snap().state==='playing'"))
    ck('delivery is selectable',pg.evaluate("ct.align(14,false).ok"))
    if touch:
     area=pg.locator('#cv').bounding_box();pg.touchscreen.tap(area['x']+area['width']/2,area['y']+area['height']/2)
    else:pg.keyboard.press('Space')
    ck('actual input placed',pg.evaluate('ct.snap().floors===1 && ct.snap().charges===1'))
    ck('reinforce is selectable',pg.evaluate("ct.align(35,true).ok"));ck('reinforcement adds support',pg.evaluate('ct.canWiden()'));res=pg.evaluate('ct.run(true)')
    ck('four sites played',res['seen']==[0,1,2,3] and res['feedback']==[0,1,2,3]);ck('designed ending',res['state']=='over' and '등대 점등' in pg.locator('#ovScore').text_content());ck('score shown',pg.evaluate("s=>document.getElementById('ovMeta').textContent.includes(Arcade.fmt(s)+'점')",res['score']));ck('local record',pg.evaluate("ct.snap().store===4"));ck('no old share or best labels',pg.evaluate("Array.from(document.querySelectorAll('.ov-share,[data-best]')).every(el=>!el.getClientRects().length)"))
    pg.locator('#ovOver [data-act=restart]').click(force=True);ck('restart from site 1',pg.evaluate('ct.snap().site===0 && ct.snap().floors===0'));lost=pg.evaluate('ct.run(false)');ck('legitimate fail',lost['state']=='over' and '공사 종료' in pg.locator('#ovScore').text_content());ck('completion not erased by loss',pg.evaluate('ct.snap().store===4'));ck('classic records and rank untouched',pg.evaluate("ct.snap().rank===0 && localStorage.getItem('neowa_hub_tower_high')==='397' && localStorage.getItem('neowa_tower_bestf')==='9'"))
    pg.locator('#ovOver a',has_text='모드 선택').click(force=True);pg.wait_for_function('!!window.ct');ck('can return to classic',not pg.evaluate('ct.snap().mode'));ck('clean runtime',not errs)
    print(tag,cnt,'완주 가상 시간 %.2f분'%res['minutes'],flush=True)
   except Exception as e:bad.append((tag,str(e),errs));print('FAIL',tag,str(e),errs,flush=True)
   stats[tag]=cnt;c.close()
 b.close()
print('합계',sum(stats.values()),stats,'오류',bad,flush=True);server.shutdown();sys.exit(bool(bad))
