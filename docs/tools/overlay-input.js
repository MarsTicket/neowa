/* 전환 중 이전 화면이 터치와 키보드 초점을 가로채지 않는지 점검.
   로컬 HTTP 서버를 켠 뒤 node docs/tools/overlay-input.js 실행. */
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=new URL(process.env.BASE||'http://127.0.0.1:8765/');
if(!['localhost','127.0.0.1','[::1]'].includes(base.hostname))throw Error('로컬 서버만 점검합니다.');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--disable-webgl','--disable-gpu','--mute-audio']});
 let failed=0,passed=0;
 try{for(const [device,options] of [
   ['휴대폰',{viewport:{width:390,height:844},hasTouch:true,isMobile:true}],
   ['PC',{viewport:{width:1440,height:900}}],
   ['테슬라',{viewport:{width:1180,height:720},hasTouch:true,userAgent:'Mozilla/5.0 Chrome/109.0.0.0 Tesla/2024.20'}]
 ])for(const motion of ['no-preference','reduce']){
   const ctx=await b.newContext({...options,reducedMotion:motion,serviceWorkers:'block'});
   try{
    await ctx.route('**/*',r=>new URL(r.request().url()).origin===base.origin&&r.request().resourceType()!=='media'?r.continue():r.abort());
    await ctx.addInitScript(()=>{localStorage.setItem('neowa_mute','1');localStorage.setItem('neowa_3d','0');localStorage.setItem('neowa_plays_tower','7');localStorage.setItem('neowa_hub_tower_high','321')});
    const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
    await p.goto(new URL('tower/',base).href);
    await p.evaluate(()=>{window.qa={resets:0,starts:0,down:null};let cfg=Arcade.current.cfg,original=cfg.reset;cfg.reset=function(){qa.resets++;return original.apply(this,arguments)};window.gtag=(t,e)=>{if(t==='event'&&e==='game_start')qa.starts++};document.addEventListener('pointerdown',e=>{qa.down={trusted:e.isTrusted,old:!!e.target.closest('.g-ov'),stage:!!e.target.closest('#stage')}},true)});
    const coord=async sel=>{const b=await p.locator(sel).first().boundingBox();assert(b,sel);return{x:b.x+b.width/2,y:b.y+b.height/2}};
    const tap=async a=>options.hasTouch?p.touchscreen.tap(a.x,a.y):p.mouse.click(a.x,a.y);
    let step=0;
    const check=async (state,rounds)=>assert.deepEqual(await p.evaluate(()=>{const s=Arcade.current;return[s.state,+localStorage.getItem(s.playsKey),qa.resets,qa.starts,+localStorage.getItem(s.bestKey)]}),[state,7+rounds,rounds,rounds,321], '전환 '+(++step)+' 상태/판수/초기화/이벤트/최고');
    const active=async s=>assert(await p.evaluate(state=>[['ready','#ovStart'],['paused','#ovPause'],['over','#ovOver']].every(([k,id])=>{let e=document.querySelector(id),now=k===state;return e.hasAttribute('inert')!==now&&(e.getAttribute('aria-hidden')==='true')!==now&&getComputedStyle(e).pointerEvents===(now?'auto':'none')}),s), 'overlay input state '+s);
    const clearHit=async (a,which)=>assert(await p.evaluate(({a,which})=>{const e=document.elementFromPoint(a.x,a.y);return !!e?.closest('#stage')&&!e.closest(which)}, {a,which}), 'inactive overlay intercepted '+which);
    const oldFocus=async id=>assert(await p.evaluate(id=>!document.querySelector(id).contains(document.activeElement),id), 'inactive focus '+id);
    let a=await coord('#ovStart [data-act=start]');
    await active('ready');
    if(!options.hasTouch){await p.locator('#ovStart [data-act=start]').focus();await p.keyboard.press('Enter')}else await tap(a);
    await check('playing',1);await active('playing');await oldFocus('#ovStart');await clearHit(a,'#ovStart');
    await tap(a);await check('playing',1);assert.deepEqual(await p.evaluate(()=>qa.down),{trusted:true,old:false,stage:true});
    let pause=await p.locator('[data-act=pause]:visible').first().boundingBox();
    await tap({x:pause.x+pause.width/2,y:pause.y+pause.height/2});await check('paused',1);await active('paused');
    a=await coord('#ovPause [data-act=resume]');await tap(a);await check('playing',1);await active('playing');await clearHit(a,'#ovPause');await tap(a);await check('playing',1);
    pause=await p.locator('[data-act=pause]:visible').first().boundingBox();await tap({x:pause.x+pause.width/2,y:pause.y+pause.height/2});
    a=await coord('#ovPause [data-act=restart]');await tap(a);await check('playing',2);await active('playing');await clearHit(a,'#ovPause');await tap(a);await check('playing',2);
    // 결과 화면만 분리해 검증하기 위한 종료 상태 준비. 아래 다시 하기는 실제 탭.
    await p.evaluate(()=>Arcade.current.gameOver(0));await check('over',2);await active('over');
    a=await coord('#ovOver [data-act=restart]');await tap(a);await check('playing',3);await active('playing');await clearHit(a,'#ovOver');await tap(a);await check('playing',3);
    await p.waitForTimeout(450);await oldFocus('#ovOver');assert.deepEqual(errs,[]);
    console.log('✓',device,motion);passed++;
   }catch(e){console.error('✗',device,motion,e.message);failed++;}finally{await ctx.close();}
 }
 }finally{await b.close();}
 console.log('통과',passed,'/',passed+failed);if(failed)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
