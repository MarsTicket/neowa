/* 실제 터치의 좌우 드리프트와 아래 던지기 회귀 검사.
 * 로컬 HTTP 서버에서만 동작. 읽기용 게임 상태를 테스트 브라우저 HTML에 추가하며
 * 모든 입력은 실제 CDP touchscreen/keyboard로 전달합니다.
 * CHROME_BIN=/path/chromium BASE=http://127.0.0.1:8765/ QA_RENDER=2d QA_DEVICE=phone node docs/tools/fall-gesture.js
 */
const { chromium }=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const server=new URL(process.env.BASE||'http://127.0.0.1:8765/');
if(!['localhost','127.0.0.1','[::1]'].includes(server.hostname))throw Error('로컬 전용 검사입니다.');
const out=process.env.QA_OUT;
if(out)fs.mkdirSync(out,{recursive:true});
const profile={
 phone:{viewport:{width:390,height:844},hasTouch:true,isMobile:true},
 small:{viewport:{width:320,height:568},hasTouch:true,isMobile:true},
 landscape:{viewport:{width:844,height:390},hasTouch:true,isMobile:true},
 tesla:{viewport:{width:1180,height:720},hasTouch:true,userAgent:'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/109.0.0.0 Safari/537.36 Tesla/2024.20'},
 pc:{viewport:{width:1440,height:900}}
};
const observe="() => ({cur:cur&&({...cur}), offsets:cur&&ROT[cur.t][cur.r].map(q=>q.slice()),grid:grid.map(r=>r.slice()),hold:holdT,can:canHold,score,time:S.time,ptrs:JSON.parse(JSON.stringify(ptrs)),g3:!!G3.on,state:S.state,plays:Number(localStorage.getItem('neowa_plays_fall')||0)})";
const colset=x=>[...new Set(x)].sort((a,b)=>a-b);
const cols=x=>colset(x.grid.flatMap(r=>r.flatMap((v,i)=>v?[i]:[])));
const pieceCols=(x,d=0)=>colset(x.offsets.map(o=>x.cur.x+o[0]+d));
function expectEqual(x,y,label){assert.deepEqual(x,y,label)}
async function setup(browser,mode,variant){
 const ctx=await browser.newContext({...profile[mode],reducedMotion:'reduce',serviceWorkers:'block'});
 await ctx.addInitScript(v=>{localStorage.setItem('neowa_mute','1');localStorage.setItem('neowa_3d',v==='3d'?'1':'0');localStorage.setItem('neowa_gfx','mid');Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>4});},variant);
 await ctx.route('**/*',async r=>{
  const req=r.request(),u=new URL(req.url());if(u.origin!==server.origin||req.method()!=='GET'||req.resourceType()==='media'||/\/ranking\/|\/config\.js$/.test(u.pathname)||/\.(wav|mp3|ogg|m4a)$/i.test(u.pathname))return r.abort();
  if(req.resourceType()==='document'&&u.pathname.endsWith('/fall/')){
   const resp=await r.fetch(),body=await resp.text(),altered=body.replace(/(\}\)\(\);\s*<\/script>\s*<\/body>)/,'window.qaObserve='+observe+';\n$1');assert.notEqual(body,altered);return r.fulfill({response:resp,body:altered});
  }return r.continue();
 });
 let p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(variant==='3d'?100000:20000);
 await p.addInitScript(()=>{window.qaEvents=[];for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])document.addEventListener(type,e=>{if(e.target.closest('#stage'))qaEvents.push([type,e.isTrusted,e.pointerId,e.timeStamp,window.Arcade?.current?window.Arcade.current.toLocal(e):null])},true)});
 await p.goto(new URL('fall/',server).href,{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.qaObserve&&Arcade.current&&Arcade.current.time>0);
 if(variant==='3d')await p.waitForFunction(()=>Arcade.G3D?.on&&document.querySelector('canvas.g-3d')?.getBoundingClientRect().width>0,null,{timeout:100000,polling:100});
 let cdp=profile[mode].hasTouch?await ctx.newCDPSession(p):null;
 const obs=()=>p.evaluate(()=>qaObserve()),loc=(x,y)=>p.evaluate(([x,y])=>{const S=Arcade.current,b=S.stage.getBoundingClientRect();return {x:b.left+x*b.width/S.W,y:b.top+y*b.height/S.H}},[x,y]);
 async function choose(sel){let l=p.locator(sel).first();if(cdp)await l.tap();else await l.click()}
 async function restart(){let old=await obs();if(old.state==='ready')await choose('#ovStart [data-act=start]');else await p.evaluate(()=>Arcade.current.start()); // 각 독립 제스처의 초기 판은 정상 공개 시작 함수로 준비 (상태 변수 조작 없음)
 await p.waitForFunction(old=>qaObserve().state==='playing'&&qaObserve().cur&&qaObserve().plays===old+1&&qaObserve().grid.flat().every(v=>v===0)&&getComputedStyle(document.getElementById('ovStart')).visibility==='hidden'&&getComputedStyle(document.getElementById('ovPause')).visibility==='hidden',old.plays);
 await p.evaluate(()=>{window.qaEvents=[]});
 return obs()}
 async function gesture(points,{cancel=false}={}){
  const coords=await Promise.all(points.map(async v=>({p:await loc(v[1],v[2]),t:v[0]})));const stamp=Date.now()/1000;
  if(cdp){const cmd=(type,point,t)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:point?[{...point,id:1}]:[],timestamp:stamp+t});await cmd('touchStart',coords[0].p,coords[0].t);
    await p.waitForFunction(()=>qaEvents.some(e=>e[0]==='pointerdown'),null,{polling:25});
    for(let i=1;i<coords.length;i++){
      await cmd('touchMove',coords[i].p,coords[i].t);
      // CDP가 한 프레임의 중간 이동을 합치지 않도록 실제 pointermove 도착 후 다음 점 전달.
      await p.waitForFunction(n=>qaEvents.filter(e=>e[0]==='pointermove').length>=n,i,{polling:25});
    }
    await cmd(cancel?'touchCancel':'touchEnd',null,coords.at(-1).t+.008);
    await p.waitForFunction(type=>qaEvents.some(e=>e[0]===type),cancel?'pointercancel':'pointerup',{polling:25});}
  else{await p.mouse.move(coords[0].p.x,coords[0].p.y);await p.mouse.down();for(let c of coords.slice(1))await p.mouse.move(c.p.x,c.p.y);await p.mouse.up()}
  return p.evaluate(()=>qaEvents.slice());
 }
 return {ctx,p,cdp,obs,loc,choose,restart,gesture,errors};
}
(async()=>{
 const mode=process.env.QA_DEVICE||'phone',variant=process.env.QA_RENDER||'2d';assert(profile[mode]);const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:variant==='3d'?['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']:['--disable-gpu','--disable-webgl','--mute-audio']});
 let r={mode,variant,cases:[]},q;
 try{
  q=await setup(browser,mode,variant);
  const baseline=process.env.QA_BASELINE==='1';
  // 소프트웨어 3D의 렌더 부하에서는 실제 대표 입력을 우선 검증합니다. QA_ALL=1로 3D 전 항목을 실행할 수 있습니다.
  const selected=process.env.QA_CASE?new RegExp(process.env.QA_CASE):variant==='3d'&&process.env.QA_ALL!=='1'?/rapid jitter|rapid drift (70|-70)|wobble right-left|horizontal with vertical jitter|move then drop 70|down-side-drop 70|one-cell side correction 36|brief side twitch 36|slow down|tap rotation|cancel no hard drop|one-hand hold|two finger hold|pause clears held pointer/:null;
  const countCells=o=>o.grid.flat().filter(Boolean).length;
  const result=(name,pre,after,events,checks)=>{
    let rec={case:name,pre:pre.cur,expectedCols:pieceCols(pre),actualCols:cols(after),events,post:after.cur,cells:countCells(after),g3:after.g3,hold:after.hold,can:after.can,ptrs:after.ptrs};
    r.cases.push(rec);console.log(JSON.stringify(rec));
    if(events)assert(events.every(e=>e[1]),'실제 입력이 아님: '+name);
    checks();
  };
  async function test(name,points,check,opts={}){
    if(selected&&!selected.test(name))return;
    let pre=await q.restart(),events=await q.gesture(points,opts),after=await q.obs();
    result(name,pre,after,events,()=>check(pre,after));
  }
  function locked(pre,after,dx=0){assert.equal(countCells(after),4,'실제 4칸 잠금');expectEqual(cols(after),pieceCols(pre,dx),'고정된 실제 열');assert.equal(Object.keys(after.ptrs).length,0)}
  function movable(pre,after,dx=0){assert.equal(countCells(after),0,'블록이 잠기면 안 됩니다');assert.equal(after.cur.x,pre.cur.x+dx,'가로 위치');assert.equal(after.cur.r,pre.cur.r,'회전');assert.equal(Object.keys(after.ptrs).length,0)}
  if(mode!=='pc'){
    for(let drift of [40,-40])await test('rapid jitter '+drift,[[0,180,240],[.04,180+drift,420]],(pre,after)=>locked(pre,after,baseline?Math.sign(drift):0));
    if(!baseline){
      for(let drift of [0,31,-31,70,-70])await test('rapid drift '+drift,[[0,180,240],[.05,180+drift,460]],(pre,after)=>locked(pre,after));
      await test('wobble right-left',[[0,180,220],[.025,215,285],[.05,145,345],[.09,220,435]],(pre,after)=>locked(pre,after));
      await test('wobble left-right',[[0,180,220],[.025,145,285],[.05,215,345],[.09,140,435]],(pre,after)=>locked(pre,after));
      for(let dx of [70,-70])await test('deliberate horizontal '+dx,[[0,180,240],[.05,180+dx,250]],(pre,after)=>movable(pre,after,Math.sign(dx)*2));
      for(let d of [1,-1])await test('horizontal with vertical jitter '+d,[[0,180,240],[.030,180+35*d,240],[.050,180+35*d,260],[.080,180+70*d,255]],(pre,after)=>movable(pre,after,d*2));
      await test('strong diagonal horizontal',[[0,180,240],[.055,280,265]],(pre,after)=>movable(pre,after,3));
      for(let dx of [70,-70])await test('move then drop '+dx,[[0,180,200],[.035,180+dx,204],[.09,180+dx,420]],(pre,after)=>locked(pre,after,Math.sign(dx)*2));
      for(let dx of [70,-70])await test('down-side-drop '+dx,[[0,180,200],[.04,180,275],[.08,180+dx,279],[.13,180+dx,460]],(pre,after)=>{assert.equal(countCells(after),4);assert.notDeepEqual(cols(after),pieceCols(pre),'의도적 측면 수정이 없었습니다');assert(cols(after).every(c=>pieceCols(pre,Math.sign(dx)*2).includes(c)),'옆으로 이동 후 낙하 열');assert.equal(Object.keys(after.ptrs).length,0)});
      for(let dx of [36,-36])await test('deliberate one-cell side correction '+dx,[[0,180,200],[.04,180,275],[.100,180+dx,277],[.155,180+dx,460]],(pre,after)=>locked(pre,after,Math.sign(dx)));
      for(let dx of [36,-36])await test('brief side twitch '+dx,[[0,180,200],[.04,180,275],[.050,180+dx,277],[.105,180+dx,460]],(pre,after)=>locked(pre,after));
      await test('fast but below drop distance',[[0,180,240],[.025,180,305]],(pre,after)=>{movable(pre,after);assert(after.cur.y>=pre.cur.y+1)});
      await test('distance but below drop speed',[[0,180,240],[.14,180,325]],(pre,after)=>{movable(pre,after);assert(after.cur.y>=pre.cur.y+2)});
      await test('above distance and speed',[[0,180,240],[.06,180,340]],(pre,after)=>locked(pre,after));
      await test('move hold then fast drop',[[0,180,200],[.035,250,204],[.20,250,224],[.26,250,424]],(pre,after)=>locked(pre,after,2));
      await test('slow down',[[0,180,240],[.38,190,348]],(pre,after)=>{movable(pre,after);assert(after.cur.y>=pre.cur.y+2,'천천히 내려야 합니다')});
      await test('tap rotation',[[0,180,240]],(pre,after)=>{assert.equal(countCells(after),0);assert.equal(after.cur.r,(pre.cur.r+1)%4);assert.equal(after.cur.x,pre.cur.x)});
      await test('cancel no hard drop',[[0,180,240],[.04,220,440]],(pre,after)=>movable(pre,after),{cancel:true});
      let pre,after,a,b,ts;
      if(!selected||selected.test('one-hand hold')){
      pre=await q.restart();await q.p.waitForFunction(()=>document.querySelector('.fall-hold')?.getAttribute('aria-disabled')==='false');await q.choose('.fall-hold');await q.p.waitForFunction(()=>qaObserve().can===false);after=await q.obs();result('one-hand hold',pre,after,null,()=>{assert.equal(after.hold,pre.cur.t);assert.equal(after.can,false);assert.equal(countCells(after),0)});}
      if(!selected||selected.test('two finger hold')){
      pre=await q.restart();a=await q.loc(180,240);b=await q.loc(220,290);ts=Date.now()/1000;
      await q.cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...a,id:1}],timestamp:ts});
      await q.cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...a,id:1},{...b,id:2}],timestamp:ts+.04});
      await q.cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[],timestamp:ts+.10});
      after=await q.obs();result('two finger hold',pre,after,await q.p.evaluate(()=>qaEvents.slice()),()=>{assert.equal(after.hold,pre.cur.t);assert.equal(after.can,false);assert.equal(countCells(after),0);assert.equal(Object.keys(after.ptrs).length,0)});}
      if(!selected||selected.test('pause clears held pointer')){
      pre=await q.restart();a=await q.loc(180,240);b=await q.loc(180,385);ts=Date.now()/1000;
      await q.cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...a,id:1}],timestamp:ts});
      await q.cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...b,id:1}],timestamp:ts+.04});
      await q.p.keyboard.press('Escape');assert.equal((await q.obs()).state,'paused');
      await q.cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[],timestamp:ts+.06});
      let paused=await q.obs();assert.equal(paused.state,'paused');assert.equal(Object.keys(paused.ptrs).length,0);assert.equal(countCells(paused),0);
      // 실제 Escape 및 터치 떼기로 입력 해제를 확인하고, 다음 상태는 정상 공개 재개 함수로 준비합니다.
      await q.p.evaluate(()=>Arcade.current.resume());await q.p.waitForFunction(()=>qaObserve().state==='playing');after=await q.obs();
      result('pause clears held pointer',pre,after,null,()=>{assert.equal(after.state,'playing');assert.equal(Object.keys(after.ptrs).length,0);assert.equal(countCells(after),0)});}
    }
  }else{
    let pre=await q.restart();await q.p.keyboard.press('ArrowRight');let moved=await q.obs();assert.equal(moved.cur.x,pre.cur.x+1);await q.p.keyboard.press('Space');let after=await q.obs();result('PC move then Space',pre,after,null,()=>locked(pre,after,1));
    pre=await q.restart();await q.p.keyboard.press('ArrowDown');after=await q.obs();result('PC soft down',pre,after,null,()=>{movable(pre,after);assert(after.cur.y>pre.cur.y)});
    pre=await q.restart();await q.p.keyboard.press('ArrowUp');after=await q.obs();result('PC rotate',pre,after,null,()=>{assert.equal(countCells(after),0);assert.equal(after.cur.r,(pre.cur.r+1)%4)});
    pre=await q.restart();await q.p.keyboard.press('c');after=await q.obs();result('PC hold',pre,after,null,()=>{assert.equal(after.hold,pre.cur.t);assert.equal(after.can,false);assert.equal(countCells(after),0)});
  }
  assert.equal((await q.obs()).g3,variant==='3d','렌더 모드');
  assert.deepEqual(q.errors,[]);r.pass=true;
 }catch(e){r.pass=false;r.error=e.message;console.error(e.message);process.exitCode=1}finally{if(out)fs.appendFileSync(out+'/fall-gesture.jsonl',JSON.stringify(r)+'\n');if(q)await q.ctx.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
