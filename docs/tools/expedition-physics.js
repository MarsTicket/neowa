// 렌더러 없이 실제 게임의 고정 60Hz 업데이트와 실제 발사/상승 입력을 구동한다.
// 생성기 스크립트의 닫힌 범위에 검수 어댑터만 삽입. 배포 페이지·사용자 저장은 이용하지 않는다.
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const d=path.join(__dirname,'games');
function load(id){
 const store=new Map(),events=[],names=new Set();
 function el(){return {addEventListener(){},appendChild(){},after(){},get firstChild(){return {className:''}},querySelector:()=>({style:{}}),style:{},classList:{contains:()=>false,add(){},toggle(){}},dataset:{},textContent:''};}
 const dim={getElementById:el,createElement:el,querySelector:el,querySelectorAll:()=>[],head:el(),body:el()};
 function FX(){this.texts=[];this.p=[];this.rings=[];}for(const name of ['update','burst','spark','shake','ring','flashIt','clear','text','draw','drawFlash'])FX.prototype[name]=()=>{};
 function Shell(c){return {cfg:c,state:'ready',banner(){},slow(){},gameOver(s,m,o){this.state='over';events.push({s,m,o});}}}
 const A={FX,Shell,get:(k,v)=>store.get(k)??v,set:(k,v)=>store.set(k,v),rand:(a,b)=>(a+b)/2,irand:(a,b)=>Math.floor((a+b)/2),clamp:(n,l,h)=>Math.max(l,Math.min(n,h)),lerp:(a,b,t)=>a+(b-a)*t,pick:a=>a[0],sfx(){},vibrate(){},music:{intensity(){}},fmt:String};
 const scope={document:dim,window:{addEventListener(){}},Arcade:A,setTimeout(){}};
 const marker='  setupRoutes();',src=fs.readFileSync(path.join(d,id+'.js'),'utf8').split(marker)[0];
 const input=id==='orbit'?`if(style==='safe'&&aim&&aim.up&&aim.q.n===ship.p.n+1&&!ship.fly)launch();
 if(style==='skip'&&aim&&aim.up&&!ship.fly&&(aim.q.n>ship.p.n+1||ship.turn>0.97))launch();
 if(style==='miss'&&!ship.fly&&(!aim||!aim.up))launch();`:`var g=gates[gateId],o=portal(g),w=wallAt(dist+P.x),t;
 if(g.x-dist-P.x>620)t=(w.top+w.bot)/2;else t=style==='wide'||style==='mixed'&&gateId%3===0?o.safe:o.rare;
 hold=style==='crash'?true:P.y+P.vy*.165>t;`;
 vm.runInNewContext(src+`retry={};window.test={reset:(i)=>{expOn=true;selected=i;S.state='playing';reset();},step:(style)=>{let frames=0;for(;frames<20000&&S.state==='playing';frames++){${input}update(1/60);}return {frames,book:readChart(),state:S.state,${id==='orbit'?'fuel,depots,skipN,planet:ship.top':'gateId,lights,brights'}};}};})();`,scope);
 return {q:scope.window.test,events,store};
}
let total=0;
for(const game of ['orbit','cave']){
 const {q,events,store}=load(game),modes=game==='orbit'?['safe','skip']:['mixed','narrow'];
 for(const input of modes){for(let i=0;i<6;i++){q.reset(i);const s=q.step(input),last=events.at(-1);
 assert.equal(s.state,'over',game+i+JSON.stringify(s));assert.ok(last.o.noRecord);assert.ok(last.o.win,game+i+JSON.stringify(s));if(last.o.win)assert.ok(s.book.length>=i+1);
 if(input==='safe')assert.equal(s.planet,[5,6,7,8,9,10][i]);if(input==='narrow')assert.equal(s.brights,[4,5,5,6,6,7][i]);
 total++;console.log(game,input,i+1,s.frames,s.fuel??s.lights,last.o.win);}}
 const good=store.get('neowa_'+game+'_expedition_v1');
 const key='neowa_'+game+'_expedition_v1';
 for(const value of ['{','{}','[null]','[1.2]','[100]',game==='orbit'?'[-1]':'[2]']){
   store.set(key,value);q.reset(0);assert.equal(q.step(game==='orbit'?'miss':'crash').book.length,0,value);total++;
 }
 store.set(key,good);
 const before=JSON.stringify([...store.entries()]);
 q.reset(0);const loss=q.step(game==='orbit'?'miss':'crash');assert.equal(loss.state,'over');assert.equal(events.at(-1).o.win,false);assert.equal(JSON.stringify([...store.entries()]),before);total++;
 if(game==='cave'){q.reset(4);q.step('wide');assert.equal(events.at(-1).o.win,false);assert.equal(JSON.stringify([...store.entries()]),before);total++;}
}
console.log('통과한 시나리오',total);
