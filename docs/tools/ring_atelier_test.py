"""시계 수리 공방의 선택·실제 키/터치·완주·기록 분리 회귀 검수.
사용: CHROMIUM=/path/to/chrome python docs/tools/ring_atelier_test.py [phone-0 ...]
임시 프로필과 루프백 서버만 사용. 실제 서비스·랭킹·사용자 저장에 접근하지 않는다.
테스트 페이지에서만 게임 시간을 단계적으로 전진: 판정 폭·상태·점수를 덮어쓰지 않는다.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import json
import os
import re
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PROBE = """
  window.ringQA = {
    drawJob: function(){window.ringStill=false; render(S.ctx); window.ringStill=true;},
    snap: function(){return {job:job,part:part,jobs:finishedJobs,mode:workshop,hp:lives,score:score,held:heldBy,
      phase:phaseNext,op:nextMark() && nextMark().op,dr:nextMark() && nextMark().dr,bank:receipt,hits:hits};},
    step: function(what) {
      window.ringStep=true;
      try {
        for(var i=0;i<30000;i++){
          var z=nextMark();
          if (S.state!=='playing') break;
          if (what==='edge' && !phaseNext && z && z.op!=='X' && z.d>=z.w*.35 && z.d<=z.w*.39) break;
          if (what==='go' && !phaseNext && z && z.op!=='X' && Math.abs(z.d)<.015) break;
          if (what==='storm' && !phaseNext && z && z.op==='X' && Math.abs(z.d)<.015) break;
          if (what==='oneMiss' && (phaseNext==='part' && wait>1 || phaseNext==='lost')) break;
          update(1/120);
        }
      } finally {window.ringStep=false;}
      return this.snap();
    }
  };
"""
class PageHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass
    def do_GET(self):
        path = self.path.partition('?')[0]
        if path in ('/ring/', '/ring/index.html'):
            content = (ROOT/'ring/index.html').read_text()
            content = content.replace('function update(dt) {', 'function update(dt) { if(!window.ringStep) return;')
            content = content.replace('function render(c) {', 'function render(c) { if(window.ringStill) return;')
            content = content.replace('  installWorkshop();', PROBE+'\n  installWorkshop();')
            # No font, analytics, online leaderboard or production traffic.
            content = re.sub(r'<(?:link\b[^>]*href="https?://[^>]+>|script\b[^>]*src="https?://[^>]*>\s*</script>)','',content)
            self.reply(content,'text/html; charset=utf-8')
        elif path.endswith('/arcade/config.js'):
            self.reply('/* isolated local test */','application/javascript')
        else:
            super().do_GET()
    def reply(self, text, mime):
        data = text.encode()
        self.send_response(200)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)

def run(browser, origin, dev, dims, touch, mode):
    label = dev+'-'+mode
    ua={'user_agent':'Mozilla/5.0 Chrome/109.0 Safari/537.36 Tesla/2024.20'} if dev=='tesla' else {}
    ctx = browser.new_context(**ua,viewport={'width':dims[0],'height':dims[1]},device_scale_factor=1,has_touch=touch,
                              is_mobile=dev=='phone',service_workers='block')
    ctx.route('**/*', lambda r:r.continue_() if urlsplit(r.request.url).hostname=='127.0.0.1' else r.abort())
    pg = ctx.new_page()
    errors, checks = [], []
    pg.set_default_timeout(25000)
    pg.on('pageerror', lambda e:errors.append(str(e)))
    pg.add_init_script("localStorage.setItem('neowa_3d',"+json.dumps(mode)+");localStorage.setItem('neowa_gfx','mid');if(localStorage.getItem('neowa_plays_ring')===null)localStorage.setItem('neowa_plays_ring','7');if(localStorage.getItem('neowa_hub_ring_high')===null)localStorage.setItem('neowa_hub_ring_high','37')")
    def ck(name,b):
        if not b: raise AssertionError(label+' '+name)
        checks.append(name)
    def get(k):return pg.evaluate('k=>localStorage.getItem(k)',k)
    def snap():return pg.evaluate('ringQA.snap()')
    def result_title():return pg.evaluate("document.getElementById('ovScore').textContent")
    def meta_rows():return pg.evaluate("()=>Array.from(document.getElementById('ovMeta').children,x=>x.textContent)")
    def step(s):return pg.evaluate('s=>ringQA.step(s)',s)
    def button(selector):
        obj=pg.locator(selector)
        if touch:
            obj.evaluate("e=>e.scrollIntoView({block:'nearest'})")
            pg.wait_for_function('''s=>{const b=document.querySelector(s),r=b.getBoundingClientRect();
              return r.width>0 && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}''',arg=selector)
            b=obj.bounding_box()
            pg.touchscreen.tap(b['x']+b['width']/2,b['y']+b['height']/2)
        else:
            obj.focus()
            pg.keyboard.press('Enter')
    def rank_probe():
        pg.evaluate('() => {window.rankCalls=0;Arcade.Rank.onOver=()=>{window.rankCalls++;};}')
    def no_mixing():
        return pg.evaluate("()=>[...document.querySelectorAll('.ov-share,[data-best],#rk')].every(x=>!x.getClientRects().length)")
    loc=origin+'/ring/'
    try:
        pg.goto(loc,wait_until='domcontentloaded')
        pg.wait_for_function('window.ringQA && window.Arcade && Arcade.G3D')
        if mode=='1': pg.wait_for_function('Arcade.G3D.on===true',timeout=90000)
        ck('2D/3D active',pg.evaluate('!!Arcade.G3D.on')==(mode=='1'))
        ck('classic selected by default',pg.locator('[data-mode="0"]').get_attribute('aria-pressed')=='true')
        rank_probe()
        button('[data-mode="1"]')
        ck('select without starting',snap()['mode'] and get('neowa_plays_ring')=='7' and get('neowa_ring_atelier_plays_v1') is None)
        ck('correct instructions',pg.locator('.ov-desc').text_content().find('태엽을 꾹')>=0)
        ck('classical comparison hidden',no_mixing())
        button('#ovStart [data-act=start]')
        ck('starts only once in its own record',get('neowa_plays_ring')=='7' and get('neowa_ring_atelier_plays_v1')=='1' and pg.locator('[data-plays]').first.text_content()=='1' and pg.locator('[data-plays]').first.locator('..').text_content().startswith('공방 영업 횟수'))
        ck('opening cue visible',pg.locator('#repairBench').is_visible() and '멈춘 손목시계' in pg.locator('#repairBench').text_content())
        pg.keyboard.press('p')
        ck('pause',pg.locator('body').get_attribute('data-state')=='paused')
        button('#ovPause [data-act=resume]')
        ck('resume',pg.locator('body').get_attribute('data-state')=='playing')
        b=pg.locator('#cv').bounding_box(); x=b['x']+b['width']*.52; y=b['y']+b['height']*.52
        cdp=ctx.new_cdp_session(pg)
        def down():
            if touch:
                cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]})
            else: pg.keyboard.down('Space')
        def up():
            if touch:
                cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            else: pg.keyboard.up('Space')
        def tap():
            down(); up()
        order=[]; seen=set(); last=set(); canceled=False; probedStorm=False; chainLoss=False; early=False; pause_test=False
        for _ in range(140):
            st=snap()
            if st['job']==1 and not probedStorm:
                s=step('storm'); ck('telegraphed lightning',s['op']=='X' and '번개 통과' in pg.locator('#repairBench').text_content())
                tap();ck('striking lightning costs one life',snap()['hp']==s['hp']-1 and snap()['part']==s['part']);probedStorm=True
            if st['jobs']==6 and st['phase']=='won':
                step('go'); break
            s=step('go')
            if pg.locator('body').get_attribute('data-state')=='over':break
            if s['job'] not in order:
                order.append(s['job']);print(label,'job',s['job']+1,flush=True)
                if len(order)>1:pg.evaluate('ringQA.drawJob()')
            op=s['op']; seen.add(op)
            if abs(s['dr'])>0:last.add(s['job'])
            if s['job']==2 and s['op']=='T' and not chainLoss:
                bank=s['score'];tap();a=snap()
                ck('chain reward held until complete',a['score']==bank and a['bank']>0)
                a=step('oneMiss');ck('partial chain not banked',a['score']==bank and a['bank']==0 and a['phase']=='part')
                chainLoss=True; continue
            if op=='T':
                tap()
                if len(order)==1 and not pg.evaluate('!!window.ringStill'):
                    ck('first real input + live render',snap()['hits']>0)
                    pg.evaluate('window.ringStill=true')
            elif op=='H':
                down()
                ck('hold attaches '+str(_),snap()['held'] is not None)
                if not early:
                    hp=snap()['hp'];up();ck('early release retries same part',snap()['hp']==hp-1 and snap()['phase']=='part');early=True
                elif not pause_test:
                    hp=snap()['hp'];pg.keyboard.press('p');pg.wait_for_function('ringQA.snap().held===null')
                    up();button('#ovPause [data-act=resume]')
                    ck('interrupted hold resumes fairly',snap()['hp']==hp and snap()['phase']=='part');pause_test=True
                elif touch and not canceled:
                    hp=snap()['hp']
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]})
                    ck('canceled touch resets without damage',snap()['hp']==hp and snap()['phase']=='part' and snap()['held'] is None);canceled=True
            elif op=='R':
                ck('release target has held input '+str(_),s['held'] is not None);up()
            else:raise AssertionError('Unexpected next action '+repr(s))
        s=snap();ck('six jobs, proper order',order==list(range(6)) and s['jobs']==6)
        ck('different mechanics',seen=={'T','H','R'} and last=={3,5} and all([probedStorm,chainLoss,early,pause_test]))
        ck('win',result_title()=='수리 완료')
        ck('actual result with stage count',s['score']>37 and meta_rows()[0]==f"{s['score']:,}점이번 점수" and sum(row.startswith('6/6') for row in meta_rows())==2)
        rec=json.loads(get('neowa_ring_atelier_v1'))
        ck('isolated best',rec=={'jobs':6,'score':s['score']} and get('neowa_hub_ring_high')=='37' and get('neowa_ring_tut') is None)
        ck('no online registration or mixed controls',pg.evaluate('window.rankCalls')==0 and no_mixing())
        # 완주했지만 정확도가 낮은 두 번째 고객: 최고 점수 대신 실제 이번 점수가 크게 나와야 합니다.
        button('#ovOver [data-act=restart]')
        poorer=pg.evaluate('''()=>{for(let i=0;i<120 && Arcade.current.state==='playing';i++){
            const a=ringQA.step('edge');if(Arcade.current.state!=='playing')break;
            const evt=k=>window.dispatchEvent(new KeyboardEvent(k,{key:' ',code:'Space',bubbles:true}));
            if(a.op==='H')evt('keydown');else if(a.op==='R')evt('keyup');else{evt('keydown');evt('keyup');}}
            return ringQA.snap();}''')
        ck('second lower-scoring win',poorer['jobs']==6 and 0<poorer['score']<rec['score'] and json.loads(get('neowa_ring_atelier_v1'))==rec)
        ck('lower current run and higher best both visible',meta_rows()[-1]==f"{rec['score']:,}점공방 최고" and meta_rows()[0]==f"{poorer['score']:,}점이번 점수")
        button('#ovOver [data-act=restart]')
        ck('retry restarts workshop cleanly',snap()['mode'] and snap()['score']==0 and snap()['job']==0 and snap()['hp']==3)
        s=step('idle');ck('no input terminates',pg.locator('body').get_attribute('data-state')=='over' and result_title()=='영업 종료')
        ck('loss preserves previous local records',json.loads(get('neowa_ring_atelier_v1'))==rec and pg.evaluate('window.rankCalls')==0)
        with pg.expect_navigation(wait_until='domcontentloaded'):
            button('#ovOver a[href="./"]')
        pg.wait_for_function('window.ringQA')
        ck('classic play counter restored',get('neowa_plays_ring')=='7' and get('neowa_ring_atelier_plays_v1')=='3' and pg.locator('[data-plays]').first.text_content()=='7')
        ck('back to classic',not snap()['mode'] and pg.locator('[data-mode="0"]').get_attribute('aria-pressed')=='true')
        rank_probe()
        button('#ovStart [data-act=start]')
        ck('classic session independently counted',get('neowa_plays_ring')=='8' and get('neowa_ring_atelier_plays_v1')=='3')
        step('idle')
        ck('classic loss path and leaderboard untouched',pg.locator('#ovOver .ov-kick').text_content()=='GAME OVER' and pg.evaluate('window.rankCalls')==1 and json.loads(get('neowa_ring_atelier_v1'))==rec)
        ck('no uncaught runtime errors',not errors)
        print(label,len(checks),'PASS',order,'workshop score',rec['score'],flush=True)
        return len(checks)
    except Exception:
        print(label,'failed after',checks[-3:], 'url',pg.url, 'runtime',errors,flush=True)
        try:print('current page',pg.evaluate("()=>({state:document.body.dataset.state,title:document.title,result:document.getElementById('ovScore')?.textContent})"),flush=True)
        except Exception:pass
        raise
    finally:
        ctx.close()

def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(PageHandler,directory=str(ROOT)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    counts=[]
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking'])
            for dev,dims,touch in [('phone',(390,844),True),('desktop',(1280,800),False),('tesla',(1180,720),True)]:
                for mode in ('0','1'):
                    if sys.argv[1:] and dev+'-'+mode not in sys.argv[1:]:continue
                    counts.append(run(browser,'http://127.0.0.1:'+str(server.server_port),dev,dims,touch,mode))
            browser.close()
        print(sum(counts),'checks in',len(counts),'configurations')
    finally:
        server.shutdown()
if __name__=='__main__':main()
