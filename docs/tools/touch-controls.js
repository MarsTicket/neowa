/* 직접 터치 회귀 점검. 로컬 HTTP 서버를 켠 뒤 node docs/tools/touch-controls.js 실행.
   CHROME_BIN 선택, QA_3D=1로 소프트웨어 WebGL도 검사, QA_OUT은 선택 캡처/결과 폴더.
   QA_DEVICE=pc / QA_GAME=snake / QA_RENDER=3d 처럼 특정 조건만 재실행할 수 있습니다.
   게임 상태 확인은 로컬 테스트 브라우저에 읽기 함수만 덧붙입니다. 조작은 실제 브라우저 입력으로 합니다. */
const {chromium}=require('playwright'), assert=require('node:assert/strict'), fs=require('node:fs');
const u=new URL(process.env.BASE||'http://127.0.0.1:8765/'); if(!['localhost','127.0.0.1','[::1]'].includes(u.hostname)) throw Error('로컬 서버만 검사합니다.');
const base=u.href,out=process.env.QA_OUT; if(out)fs.mkdirSync(out,{recursive:true});
const devs=[
 ['small-phone',{viewport:{width:320,height:568},hasTouch:true,isMobile:true}],
 ['phone-land',{viewport:{width:844,height:390},hasTouch:true,isMobile:true}],
 ['pc',{viewport:{width:1440,height:900}}],
 ['tesla',{viewport:{width:1180,height:720},hasTouch:true,userAgent:'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/109.0.0.0 Safari/537.36 Tesla/2024.20'}]
];
const getState={fall:"() => ({cur:cur&&({...cur}),hold:holdT,can:canHold,score,lock:grid.flat().filter(Boolean).length,time:S.time,btn:holdBtn.getAttribute('aria-disabled'),ptrs:{...ptrs}})",
snake:"() => ({dir:{...dir},queue:queue.map(x=>({...x})),head:snake[0]&&({...snake[0]}),score,time:S.time,sw:sw&&({...sw})})"};
(async()=>{
 let failed=0;
 const variants=process.env.QA_RENDER ? [process.env.QA_RENDER] : process.env.QA_3D==='1'?['2d','3d']:['2d'];
 const devices=devs.filter(([n])=>!process.env.QA_DEVICE||n===process.env.QA_DEVICE);
 const games=['snake','fall'].filter(n=>!process.env.QA_GAME||n===process.env.QA_GAME);
 if(!devices.length||!games.length||variants.some(v=>!['2d','3d'].includes(v)))throw Error('검사 조건을 확인해 주세요.');
 for(const variant of variants)for(const [name,dev] of devices)for(const id of games){
 // 소프트웨어 GPU 이전 장면의 잔여 자원이 다음 게임 초기화 속도에 영향 주지 않도록 새 브라우저에서 시작합니다.
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:variant==='2d'?['--disable-gpu','--disable-webgl','--mute-audio']:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--disable-dev-shm-usage']});
 try{
   const r={id,name,variant,cases:[],err:[]};
   const ctx=await browser.newContext({...dev,reducedMotion:'reduce',serviceWorkers:'block'});
   await ctx.addInitScript(v=>{localStorage.setItem('neowa_mute','1');localStorage.setItem('neowa_3d',v==='3d'?'1':'0');localStorage.setItem('neowa_gfx','mid');Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>4});},variant);
   await ctx.route('**/*',async q=>{
      const req=q.request(),u=req.url();if(!u.startsWith(base)||req.resourceType()==='media')return q.abort();
      if(req.resourceType()==='document'&&u===base+id+'/'){
        const resp=await q.fetch(),body=await resp.text();
        const altered=body.replace(/(\}\)\(\);\s*<\/script>\s*<\/body>)/, "window.qaObserve="+getState[id]+";\n$1");
        assert.notEqual(body,altered);return q.fulfill({response:resp,body:altered});
      }
      return q.continue();
   });
   const p=await ctx.newPage();p.setDefaultTimeout(variant==='3d'?100000:20000);p.on('pageerror',e=>r.err.push(e.message));
   const obs=()=>p.evaluate(()=>qaObserve()),loc=async(x,y)=>p.evaluate(([x,y])=>{const S=Arcade.current,b=S.stage.getBoundingClientRect();return{x:b.left+x*b.width/S.W,y:b.top+y*b.height/S.H}},[x,y]);
   async function tap(x,y){const a=await loc(x,y);if(dev.hasTouch)await p.touchscreen.tap(a.x,a.y);else await p.mouse.click(a.x,a.y)}
   const choice=async(sel)=>{const l=p.locator(sel),b=await l.boundingBox();assert(b);const hit=await l.evaluate(el=>{const b=el.getBoundingClientRect();const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return el.contains(hit)});assert(hit,'button center covered: '+sel);if(dev.hasTouch)await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);else await p.mouse.click(b.x+b.width/2,b.y+b.height/2);};
   const cdp=dev.hasTouch?await ctx.newCDPSession(p):null;
   async function swipe(x0,y0,x1,y1,slow=false){let a=await loc(x0,y0),b=await loc(x1,y1);
      if(cdp){const stamp=Date.now()/1000; if(slow){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a],timestamp:stamp});await p.waitForTimeout(330);await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[b]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});} else { await Promise.all([cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a],timestamp:stamp}),cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[b],timestamp:stamp+.05}),cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[],timestamp:stamp+.06})]); }}
      else {await p.mouse.move(a.x,a.y);await p.mouse.down();if(slow)await p.waitForTimeout(330);await p.mouse.move(b.x,b.y);await p.mouse.up();}
   }
   const check=(name,cond,a)=>{r.cases.push({name,passed:!!cond,value:a});assert(cond,name+': '+JSON.stringify(a));};
   try{
    await p.goto(base+id+'/',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.qaObserve&&Arcade.current&&Arcade.current.time>0,null,{polling:100,timeout:variant==='3d'?100000:20000});
    if(variant==='3d')await p.waitForFunction(()=>Arcade.G3D?.on&&document.querySelector('canvas.g-3d'),null,{timeout:100000,polling:100});
    await choice('#ovStart [data-act=start]');
    await p.waitForFunction(()=>document.body.dataset.state==='playing'&&qaObserve().time>0);
    check('start1',await p.evaluate(id=>localStorage.getItem('neowa_plays_'+id)==='1',id),1);
    if(id==='snake'){
      check('no-pad',await p.locator('.g-pad').count()===0);
      let a=await obs(),dims=await p.evaluate(()=>[Arcade.current.W,Arcade.current.H]);let vert=!!a.dir.x;
      if(dev.hasTouch)await swipe(dims[0]*.5,dims[1]*.45,dims[0]*(vert?.5:.75),dims[1]*(vert?.70:.45));
      else await p.keyboard.press(vert?'ArrowDown':'ArrowRight');
      await p.waitForFunction(old=>{let z=qaObserve();return z.dir.x!==old.x||z.dir.y!==old.y||z.queue.some(q=>q.x!==old.x||q.y!==old.y)},a.dir,{timeout:variant==='3d'?25000:3500,polling:50});
      check('direction',true,await obs());
    }else{
      const b=await p.locator('.fall-hold').boundingBox(),field=await p.evaluate(()=>Arcade.current.stage.getBoundingClientRect().toJSON());
      check('hold reachable +44px',b&&b.width>=43.9&&b.height>=43.9&&b.x>=field.left&&b.x+b.width<=field.right+.2&&b.y>=field.top&&b.y+b.height<=field.bottom,[b,field]);
      check('hold no board overlap',b.x>=field.left+field.width*376/540-1,b);
      let a=await obs();await choice('.fall-hold');let z=await obs();check('hold direct',z.hold===a.cur.t&&z.can===false&&z.cur.t!==a.cur.t,[a,z]);
      a=z;await choice('.fall-hold');z=await obs();check('locked hold does not switch/rotate',z.hold===a.hold&&z.cur.t===a.cur.t&&z.cur.r===a.cur.r&&z.can===false,[a,z]);
      a=z;await tap(210,300);z=await obs();check('tap rotate',z.cur.r!==(a.cur.r),[a,z]);
      a=z;if(dev.hasTouch)await swipe(190,320,278,320);else await p.keyboard.press('ArrowRight');z=await obs();check('horizontal',z.cur.x>a.cur.x,[a,z]);
      a=z;await tap(60,890);z=await obs();check('former virtual key area inert',z.cur.x===a.cur.x&&z.cur.r===a.cur.r&&z.hold===a.hold&&z.lock===a.lock,[a,z]);
      a=z;if(dev.hasTouch)await swipe(200,180,200,260,true);else await p.keyboard.press('ArrowDown');z=await obs();check('slow descent preserves block',z.cur.t===a.cur.t&&z.cur.y>a.cur.y&&z.lock===a.lock,[a,z]);
      a=z;if(dev.hasTouch)await swipe(200,150,200,785);else await p.keyboard.press('Space');z=await obs();check('hard drop actual lock',z.lock===a.lock+4&&z.can&&z.score>a.score,[a,z]);
      // Focused preview button can be activated without the generic Space hard drop.
      if(!dev.hasTouch){a=z;await p.locator('.fall-hold').focus();await p.keyboard.press('Space');z=await obs();check('keyboard focused hold does not drop',z.hold===a.cur.t&&z.lock===a.lock&&z.can===false,[a,z]);}
      if(out&&(name==='small-phone'||name==='phone-land'||name==='tesla'))await p.screenshot({path:out+'/'+variant+'-'+name+'-fall.png',timeout:12000}).catch(e=>{r.screenshot=e.message.slice(0,150)})
    }
    if(cdp) {
      const dims=await p.evaluate(()=>[Arcade.current.W,Arcade.current.H]);
      const q=await loc(id==='fall'?160:dims[0]*.4,id==='fall'?320:dims[1]*.4);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[q]});
      await p.waitForFunction(id=>id==='fall'?Object.keys(qaObserve().ptrs).length===1:!!qaObserve().sw,id,{polling:50,timeout:variant==='3d'?25000:3500});
      await p.keyboard.press('p');await p.waitForFunction(()=>Arcade.current.state==='paused');
      check('pause clears held touch',await p.evaluate(id=>id==='fall'?Object.keys(qaObserve().ptrs).length===0:!qaObserve().sw,id));
      await p.keyboard.press('p');await p.waitForFunction(()=>Arcade.current.state==='playing');
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      check('resume/old finger release does not start another round',await p.evaluate(id=>localStorage.getItem('neowa_plays_'+id)==='1',id));
      // 취소된 손가락도 다음 제스처의 시작으로 남지 않습니다.
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[q]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
      check('cancel releases touch',await p.evaluate(id=>id==='fall'?Object.keys(qaObserve().ptrs).length===0:!qaObserve().sw,id));
      if(id==='snake'){
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[q]});
        await p.waitForFunction(()=>!!qaObserve().sw);
        // 이전 판이 끝난 순간 손가락이 아직 눌린 상태를 분리해 확인합니다.
        await p.evaluate(()=>Arcade.current.gameOver(0));
        await p.keyboard.press('r');await p.waitForFunction(()=>Arcade.current.state==='playing');
        check('restart clears old gesture',await p.evaluate(()=>!qaObserve().sw&&localStorage.getItem('neowa_plays_snake')==='2'));
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }
    }
    check('renderer',await p.evaluate(v=>v==='2d'?!Arcade.G3D?.on:Arcade.G3D?.on&&!!document.querySelector('canvas.g-3d')?.getBoundingClientRect().width,variant),variant);
    check('pageerror0',r.err.length===0,r.err);r.pass=true;
   }catch(e){r.pass=false;r.error=e.message.slice(0,350);try{r.final=await obs()}catch{}}
   await ctx.close();if(!r.pass)failed++;if(out)fs.appendFileSync(out+'/focus-final.jsonl',JSON.stringify(r)+'\n');console.log(r.pass?'PASS':'FAIL',variant,name,id,r.cases.length,r.error||'');
 }finally{await browser.close()}
 }
 if(failed)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1})
