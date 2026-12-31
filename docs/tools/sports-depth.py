"""바람 궁수·하키 도전 회귀 검수. Python Playwright + CHROME 환경 변수(선택).
임시 localhost 서버와 격리 프로필만 사용. 화면 조작은 실제 DOM, 승패는 테스트 응답에만
가상 충돌 경계 입력을 주입해 실제 충돌·진행·종료를 검증한다. 실기기/플레이 난이도 시험은 별도."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import os,re,threading,sys,json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
hook={
'archery':"""window.sportQA={
 view:()=>({state:S.state,leg,relay,arrows,marks,hit:results.length,cleared,score,targetKind:target.kind,active:!!arrow}),
 step:()=>{for(let i=0;i<280&&S.state==='playing'&&(arrow||nextT>0||dyingT>0);i++) update(1/60);},
 contact:(v)=>{if(!arrow)shoot(-.4,.5);if(!arrow)return false;
 Object.assign(arrow,{x:v?target.x:W+90,y:v?target.y+(10-v)*target.r/10+.001:40,vx:0,vy:0,stuck:false,off:false,pred:0});update(.001);return true;},
 };""",
'hockey':"""window.sportQA={
 view:()=>({state:S.state,round,cup,two:duo(),sMe,sCpu,limit:win(),wins:cupWins,score,rival:rival().n,item:window.sportOpeningItem,x:me&&me.x,y:me&&me.y,ty:target&&target.y,px:pucks&&pucks.length}),
 tick:n=>{for(let i=0;i<n&&S.state==='playing';i++)update(1/60)},
 contact:mine=>{const p=pucks[0]; if(!p)return false;
 Object.assign(p,{x:W/2,y:mine?TOP-PR-3:BOT+PR+3,vx:0,vy:0,by:mine?1:2});update(.001);return true;},
 };"""}
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  parts=urlsplit(self.path).path.strip('/').split('/');game=parts[0]
  if game in hook and (len(parts)==1 or parts[1]=='index.html'):
   s=(ROOT/game/'index.html').read_text();needle='  installRelayMenu();' if game=='archery' else '  installCupMenu();'
   assert s.count(needle)==1
   s=s.replace(needle,hook[game]+needle)
   if game=='hockey':s=s.replace("ev.push({ t: 'round' });", "window.sportOpeningItem=items[0]&&items[0].k;ev.push({ t: 'round' });")
   s=re.sub(r'<link\b[^>]*href="https?://[^>]+>','',s);s=re.sub(r'<script\b[^>]*src="https?://[^>]*>\s*</script>','',s)
   b=s.encode();self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b);return
  if parts[-1]=='config.js':
   self.send_response(200);self.send_header('Content-Type','text/javascript');self.end_headers();return
  super().do_GET()
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(ROOT)))
th=threading.Thread(target=srv.serve_forever,daemon=True);th.start()
checks=0;fail=[];hcache={}
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking'])
  def ok(name,c):
   global checks
   if not c:raise AssertionError(name)
   if os.getenv('SPORT_TRACE'):print('PASS',tag,name,flush=True)
   checks+=1
  for dev,w,h,touch in [('small',320,640,True),('phone',390,844,True),('desktop',1280,800,False),('tesla',1180,720,True)]:
   for gfx in [0,1]:
    for g in ['archery','hockey']:
     tag='%s-%d-%s'%(dev,gfx,g)
     if len(sys.argv)>1 and tag not in sys.argv[1:]:continue
     ct=browser.new_context(viewport={'width':w,'height':h},is_mobile=dev in ('phone','small'),has_touch=touch,device_scale_factor=float(os.getenv('SPORT_DPR','.68')) if gfx else 1,service_workers='block',**({'user_agent':'Mozilla/5.0 Chrome/109.0 Safari/537.36 Tesla/2024.20'} if dev=='tesla' else {}))
     ct.route('**/*',lambda r:r.continue_() if urlsplit(r.request.url).hostname in ('127.0.0.1',None) else r.abort());pg=ct.new_page();pg.set_default_timeout(45000);err=[];pg.on('pageerror',lambda e:err.append(str(e)));start=checks
     try:
      key='neowa_hub_'+g+'_high';local='neowa_'+g+('_constellations_v1' if g=='archery' else '_comeback_v1');basePlays='neowa_plays_'+g;extraPlays=local.replace('_v1','_plays_v1')
      pg.add_init_script("localStorage.setItem('neowa_3d','%d');localStorage.setItem('neowa_mute','1');localStorage.setItem('neowa_gfx','low');if(!localStorage.getItem('%s'))localStorage.setItem('%s','9977');"%(gfx,key,key));pg.goto('http://127.0.0.1:%d/%s/'%(srv.server_port,g),wait_until='domcontentloaded')
      pg.wait_for_function('!!window.sportQA && !!Arcade.G3D',timeout=80000)
      if gfx:pg.wait_for_function('Arcade.G3D.on===true',timeout=90000)
      v=lambda:pg.evaluate('sportQA.view()')
      def post(sel):
       btn=pg.locator(sel)
       if touch:
        # 시작 버튼은 breathe로 계속 움직이므로 '안정' 판정 대신 실제 터치 지점을 확인합니다.
        btn.evaluate("b=>b.scrollIntoView({block:'nearest',inline:'nearest'})")
        pg.wait_for_function('s=>{let b=document.querySelector(s),r=b.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return e&&b.contains(e)&&!b.closest("[inert]")}',arg=sel)
        btn.tap(force=True)
       else:btn.focus();pg.keyboard.press('Enter')
       if '[data-act=start]' in sel or '[data-act=restart]' in sel:pg.wait_for_function("sportQA.view().state==='playing'")
      def store(k):return pg.evaluate('k=>localStorage.getItem(k)',k)
      def privateui(active,title,points):
       ui=pg.evaluate('() => ({classic:[...document.querySelectorAll(".sport-classic-best")].map(e=>getComputedStyle(e).display),local:[...document.querySelectorAll(".sport-private-best")].map(e=>[getComputedStyle(e).display,e.textContent]),share:getComputedStyle(document.querySelector("#ovOver .ov-share")).display,rank:getComputedStyle(document.querySelector("#rk")).display})')
       if active:ok(title,all(x=='none' for x in ui['classic']) and len(ui['local'])>=3 and all(x[0]!='none' and x[1].endswith(points) for x in ui['local']) and ui['share']=='none' and ui['rank']=='none')
       else:ok(title,all(x!='none' for x in ui['classic']) and all(x[0]=='none' for x in ui['local']) and ui['share']!='none')
      def rankfixture():pg.evaluate("()=>{window.rankSeen=[];if(!document.querySelector('#rk')){const d=document.createElement('div');d.id='rk';document.querySelector('#ovOver').appendChild(d);}Arcade.Rank.onOver=(g,sc)=>rankSeen.push([g,sc]);}")
      rankfixture();ok('render path',pg.evaluate('!!Arcade.G3D.on')==bool(gfx));ok('ready',v()['state']=='ready')
      post('[data-mode="1"]' if g=='archery' else '[data-cup]');ok('mode does not start',v()['state']=='ready');den='6' if g=='archery' else '4';privateui(True,'ready mode records','0/'+den);ok('mode buttons fit width',pg.evaluate("() => [...document.querySelectorAll('#ovStart .ov-mode button')].every(b=>{let r=b.getBoundingClientRect();return r.width>0&&r.left>=-.5&&r.right<=innerWidth+.5;})"));post('#ovStart [data-act=start]');ok('once',store(basePlays) is None and store(extraPlays)=='1' and pg.locator('[data-plays]').first.text_content()=='1');ok('playing',v()['state']=='playing');privateui(True,'playing sidebar records','0/'+den)
      pg.keyboard.press('p');ok('pause',v()['state']=='paused');pg.keyboard.press('p');ok('resume',v()['state']=='playing')
      box=pg.locator('#cv').bounding_box()
      if touch:
       x,y=box['x']+box['width']*.58,box['y']+box['height']*.65
       sess=ct.new_cdp_session(pg);sess.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});sess.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x-52,'y':y+32}]})
       if g=='hockey':ok('touch target',v()['ty'] is not None);pg.evaluate('sportQA.tick(5)')
       sess.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
      elif g=='archery':pg.keyboard.press('Space')
      else:
       before=v();pg.keyboard.down('ArrowRight');pg.evaluate('sportQA.tick(8)');pg.keyboard.up('ArrowRight');ok('keyboard moves',abs(v()['x']-before['x'])+abs(v()['y']-before['y'])>1)
      if g=='archery':
       ok('real release consumes shot',v()['arrows']==4);pg.evaluate('sportQA.step()')
      if os.getenv('SPORT_SHOTS') and dev=='phone' and gfx:
       out=Path(os.environ['SPORT_SHOTS']);out.mkdir(parents=True,exist_ok=True);pg.screenshot(path=str(out/(tag+'.png')),animations='disabled',timeout=85000)
      if g=='archery':
       seen=pg.evaluate("""()=>{const seen=[],kinds=[];for(let i=0;i<60&&sportQA.view().state==='playing';i++){let v=sportQA.view();if(!seen.includes(v.leg))seen.push(v.leg);kinds.push(v.targetKind);sportQA.contact(9);sportQA.step();}return [seen,kinds]}""")
       ok('six stages',seen[0]==list(range(6)));ok('different target types',set(seen[1])=={'rock','fly'});ok('win',v()['state']=='over' and '완성' in pg.locator('#ovScore').text_content());ok('complete local',store(local)=='6')
      else:
       seen=pg.evaluate("""()=>{const route=[];for(let j=0;j<4;j++){let v=sportQA.view();route.push([v.rival,v.sMe,v.sCpu,v.limit,v.item]);for(let i=v.sMe;i<v.limit;i++)sportQA.contact(true);sportQA.tick(145);}return route}""");ok('four match designs '+str(seen),seen==[['새싹',1,1,3,'big'],['벽치기',0,1,3,'guard'],['철벽',1,2,4,'big'],['회오리',1,3,5,'multi']]);ok('winner',v()['state']=='over' and '우승' in pg.locator('#ovScore').text_content());ok('cup local',store(local)=='4')
      privateui(True,'result no classic share / rank',den+'/'+den);ok('classic best unchanged',store(key)=='9977');ok('no upload',pg.evaluate('rankSeen.length')==0);post('#ovOver [data-act=restart]')
      privateui(True,'retry sidebar keeps best',den+'/'+den)
      if g=='archery':
       ok('fresh first stage',v()['leg']==0 and v()['arrows']==5)
       pg.evaluate("()=>{for(let i=0;i<5;i++){sportQA.contact(0);sportQA.step();}}")
      else:
       ok('fresh cup',v()['round']==1 and v()['sCpu']==1)
       pg.evaluate("()=>{sportQA.contact(false);sportQA.contact(false);sportQA.tick(145);}")
      ok('loss end',v()['state']=='over' and '종료' in pg.locator('#ovScore').text_content());ok('loss preserves best',store(local)==('6' if g=='archery' else '4'));ok('still no ranking',pg.evaluate('rankSeen.length')==0)
      pg.evaluate('window.sportSamePage=1');pg.get_by_text('모드 선택',exact=True).click();ok('no reload on mode return',pg.evaluate("window.sportSamePage===1 && sportQA.view().state==='ready'"));rankfixture();post('#ovStart [data-act=start]');
      if g=='archery':
       startclassic=v();ok('classic ten '+str(startclassic),not startclassic['relay'] and startclassic['arrows']==10);pg.evaluate('sportQA.contact(10);sportQA.step()');ok('classic center bonus',v()['arrows']==10);pg.evaluate('()=>{for(let i=0;i<10;i++){sportQA.contact(0);sportQA.step();}}')
      else:
       ok('solo five from nil',v()['limit']==5 and v()['sCpu']==0 and v()['sMe']==0)
       pg.evaluate('()=>{for(let i=0;i<5;i++)sportQA.contact(false);sportQA.tick(145)}')
      privateui(False,'classic result / share restored','');ok('classic result',v()['state']=='over');ok('classic ranking path',pg.evaluate('rankSeen.length')==1);ok('mode play counts isolated',store(basePlays)=='1' and store(extraPlays)=='2' and pg.locator('[data-plays]').first.text_content()=='1')
      if g=='hockey':
       pg.get_by_text('모드 선택',exact=True).click();pg.wait_for_function('!!window.sportQA');rankfixture();post('[data-mode="1"]');post('#ovStart [data-act=start]');ok('duo seven from nil',v()['two'] and v()['limit']==7 and v()['sCpu']==0);pg.evaluate('()=>{for(let i=0;i<7;i++)sportQA.contact(true);sportQA.tick(145)}');ok('duo winner',v()['state']=='over' and 'P1' in pg.locator('#ovScore').text_content());ok('duo no ranking',pg.evaluate('rankSeen.length')==0)
      ok('no JS errors',not err)
     except Exception as e:fail.append([tag,str(e),err]);print('FAIL',fail[-1],flush=True)
     print('RESULT',tag,checks-start,flush=True);ct.close()
  browser.close()
finally:srv.shutdown()
print('TOTAL',checks,'checks;',len(fail),'failed configurations',json.dumps(fail,ensure_ascii=False),flush=True)
sys.exit(bool(fail))
