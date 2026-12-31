/* 시작 입력 회귀 점검. 저장소를 로컬 HTTP 서버로 열고 node docs/tools/start-input.js 실행.
   시작 전 저장 값/분석 콜백은 이 검사용 브라우저 프로필 안에서만 설정합니다. 외부 통신 없음. */
'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = new URL(process.env.BASE || 'http://127.0.0.1:8765/');
if (!['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) throw new Error('로컬 서버만 점검합니다.');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined });
  const fails = [];
  let pass = 0;
  async function trial(name, id, fn, touch = false) {
    const ctx = await browser.newContext({ serviceWorkers: 'block', reducedMotion: 'reduce', hasTouch: touch, isMobile: touch,
      viewport: touch ? { width:390, height:844 } : { width:1440, height:900 } });
    const errors = [];
    try {
      await ctx.route('**/*', route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
      await ctx.addInitScript(id => {
        localStorage.setItem('neowa_mute','1'); localStorage.setItem('neowa_3d','0');
        localStorage.setItem('neowa_hub_'+id+'_high','321'); localStorage.setItem('neowa_plays_'+id,'7');
      }, id);
      const p = await ctx.newPage(); p.setDefaultTimeout(4500);
      p.on('pageerror', e => errors.push(e.message));
      await p.goto(new URL(id+'/',base).href);
      await p.evaluate(() => {
        const cfg = Arcade.current.cfg, reset = cfg.reset;
        window.qa = { resets:0, starts:0 }; cfg.reset = function() { qa.resets++; return reset.apply(this, arguments); };
        window.gtag = (type,event) => { if(type === 'event' && event === 'game_start') qa.starts++; };
      });
      async function check(state, rounds) {
        const actual = await p.evaluate(() => {
          const S=Arcade.current;
          return [document.body.dataset.state, Number(localStorage.getItem(S.playsKey)), qa.resets, qa.starts, localStorage.getItem(S.bestKey)];
        });
        assert.deepEqual(actual, [state, 7+rounds, rounds, rounds, '321']);
      }
      const start = p.locator('#ovStart [data-act=start]'), bg=p.locator('#ovStart .ov-title');
      const click = async l => touch ? l.tap() : l.click();
      await check('ready',0); await fn({p,check,start,bg,click}); assert.deepEqual(errors,[]);
      console.log('✓',name); pass++;
    } catch(e) { console.error('✗', name, e.message); fails.push(name); }
    finally { await ctx.close(); }
  }
  try {
    for(const touch of [false,true]) for(const target of ['text','icon','background']) {
      await trial((touch?'터치 ':'마우스 ')+target,'tower',async({check,start,bg,click})=>{
        await click(target==='background'?bg:target==='icon'?start.locator('path'):start); await check('playing',1);
      },touch);
    }
    for(const key of ['Enter','Space']) for(const focused of [false,true]) {
      await trial('시작 단축키 '+key+(focused?' (버튼 초점)':' (배경 초점)'),'tower',async({p,check,start})=>{
        if(focused) await start.focus(); await p.keyboard.press(key); await check('playing',1);
      });
    }
    for(const control of ['rules','difficulty','mode']) for(const key of ['click','Enter','Space']) {
      const id=control==='difficulty'?'sudoku':control==='mode'?'hockey':'tower';
      await trial(control+' '+key,id,async({p,check,click})=>{
        const sel=control==='rules'?'summary':control==='difficulty'?'[data-diff="2"]':'[data-mode="1"]';
        const el=p.locator('#ovStart '+sel);
        if(key==='click') await click(el); else { await el.focus(); await p.keyboard.press(key); }
        await check('ready',0);
        if(control==='rules') assert(await el.evaluate(n=>n.parentElement.open));
        else assert(await el.evaluate(n=>n.classList.contains('on')));
      });
    }
    await trial('일시정지·계속·처음부터·게임 종료 뒤 다시 하기','tower',async({p,check,start,click})=>{
      await click(start); await check('playing',1);
      const pause=p.locator('[data-act=pause]:visible').first();
      await click(pause); await check('paused',1);
      await click(p.locator('#ovPause [data-act=resume]')); await check('playing',1);
      await click(pause); await click(p.locator('#ovPause [data-act=restart]')); await check('playing',2);
      // 실제 내려놓기 입력으로 종료. 플레이 횟수는 실수하거나 결과를 보는 것만으로는 늘지 않음.
      await p.waitForTimeout(340);
      for(let i=0;i<45 && await p.locator('body').getAttribute('data-state')==='playing';i++) {
        await p.keyboard.press('ArrowDown'); await p.waitForTimeout(130);
      }
      await check('over',2);
      await click(p.locator('#ovOver [data-act=restart]')); await check('playing',3);
    });
  } finally { await browser.close(); }
  console.log('통과 '+pass+' / 전체 '+(pass+fails.length));
  if(fails.length) process.exitCode=1;
})().catch(e => { console.error(e); process.exitCode=1; });
