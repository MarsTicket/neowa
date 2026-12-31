/* 독립 순찰 회귀 검사. 실제 생성기 소스의 '지도'와 '야간 순찰'을 임시 월드에
   올린다. 브라우저, 운영 랭킹, 사용자의 로컬 저장소는 사용하지 않는다. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const game=fs.readFileSync(path.join(__dirname,'games/survivor.js'),'utf8');
const between=(a,b)=>{const i=game.indexOf(a),j=game.indexOf(b,i);assert(i>=0&&j>i);return game.slice(i,j);};
const world=between('  var CELL =','  /* ---------- 상태'), mission=between('  var LOG_KEY','  /* ---------- 모닥불:');
let count=0;const ok=(v,msg)=>{assert.ok(v,msg);count++;};
function stage(storage={}){const writes=[];const ctx=vm.createContext({
  P:{x:0,y:0,a:0,mv:0,hp:4},W:450,H:900,cam:{x:0,y:0},score:707,time:6,TAU:2*Math.PI,
  A:{get:(k,d)=>storage[k]??d,set:(k,v)=>{writes.push(k);storage[k]=v;},sfx:()=>{}},
  fx:{ring:()=>{}},document:{querySelector:()=>null}
});vm.runInContext(world+mission,ctx);ctx.resetPatrol();return{c:ctx,writes,storage};}
function choose(c,index){let p=c.patrol.run.points[index];c.P.x=p.x;c.P.y=p.y;c.updPatrol(1/30,false);}
const key='neowa_survivor_ash_files_v1',legacy='neowa_hub_survivor_high';
for(const bad of ['','bad','null','{}','[99,-1,"2"]','true']){const {c,writes}=stage({[key]:bad});ok(c.patrol.grades.join()==='0,0,0','손상 기록 안전 처리');ok(!writes.length,'재설정 시 미기록');}
for(const order of [[0,0,0],[1,0,0],[0,1,1],[1,1,1]]){const {c,writes,storage}=stage({[legacy]:'9876'});c.time=5.99;c.updPatrol(.01,false);ok(!c.patrol.run,'예고 전 표시 안 함');
  c.time=6;c.updPatrol(.01,true);ok(!c.patrol.run,'보스 앞에서 시작 보류');c.updPatrol(.01,false);
  for(let i=0;i<3;i++){let r=c.patrol.run;ok(r.step===i,'단계');ok(Math.hypot(r.points[0].x-r.points[1].x,r.points[0].y-r.points[1].y)>65,'선택지가 겹치지 않음');choose(c,order[i]);}
  let deep=order.reduce((a,b)=>a+b),grade=deep===3?2:deep?1:0;ok(!c.patrol.run&&c.patrol.done===1,'완주');
  ok(c.patrol.grades[0]===grade&&c.patrol.found===(deep?1:0),'경로별 기록');ok(c.score===707&&c.P.hp===4&&storage[legacy]==='9876','기존 점수/체력/최고기록 보존');
  ok(writes.every(x=>x===key)&&writes.length===(deep?1:0),'새 키만 최소 기록');c.resetPatrol();ok(c.patrol.grades[0]===grade&&!c.patrol.found&&!c.patrol.run,'새 게임에 기록만 계승');
}
{const {c,writes}=stage({[key]:'[2,0,0]'});c.updPatrol(.01,false);choose(c,1);choose(c,0);choose(c,0);ok(!writes.length&&c.patrol.grades[0]===2,'원본을 단편으로 덮지 않음');
 c.time=78;c.updPatrol(.01,false);ok(c.patrol.run.id===1,'두 번째 초소');c.updPatrol(12.01,false);ok(!c.patrol.run&&c.patrol.done===1&&!writes.length,'방치해도 손실 없음');
 c.time=160;c.updPatrol(.01,false);ok(c.patrol.run.id===2,'마지막 초소');for(let i=0;i<3;i++)choose(c,1);ok(c.patrol.grades.join()==='2,0,2','초소별 기록');c.time=320;c.updPatrol(.1,false);ok(!c.patrol.run,'초소 무한 생성 없음');}
{const {c}=stage();for(let n=0;n<180;n++){c.P.x=Math.sin(3.98*n)*n*37;c.P.y=Math.cos(12.14*n)*n*43;
   const r={id:n%3,step:n%3,heading:n*1.82};c.placeLeg(r);for(const p of r.points){let o=c.near4(p.x,p.y);ok(!o||!o.r||Math.hypot(p.x-o.x,p.y-o.y)>o.r*o.s+20,'고체 내부가 아닌 표식');}}}
{const v=vm.createContext({P:{x:0,y:0,hp:3},score:54321,dyingT:0,winT:0,cam:{x:0,y:0},fx:{text(){},ring(){}},A:{clamp:(x,l,h)=>Math.max(l,Math.min(h,x)),sfx(){}}});
  vm.runInContext(between('  var precision=','  function pan('),v);const arm=()=>{v.evade={left:.15,x:10,y:0};v.P.x=70;v.P.y=0;};
  arm();v.crossEvade(-10,0,30,0,12);ok(v.precision===1&&!v.evade,'원위치를 지난 적탄 회피');v.crossEvade(-10,0,30,0,12);ok(v.precision===1,'구르기당 최대 한 번');
  arm();v.crossEvade(-10,44,30,44,12);ok(v.precision===1,'빗나가는 공격 제외');v.P.x=18;v.crossEvade(-10,0,30,0,12);ok(v.precision===1,'이동하지 않으면 회피 아님');
  arm();v.evade.left=0;v.crossEvade(-10,0,30,0,12);ok(v.precision===1,'늦게 지난 공격 제외');arm();v.crossEvade(10,0,10,0,30);ok(v.precision===1,'멈춘 적 제외');
  arm();v.dyingT=.5;v.crossEvade(-10,0,30,0,30);ok(v.precision===1,'종료 중 회피 없음');v.dyingT=0;v.crossEvade(-10,24,30,24,30);ok(v.precision===2,'돌진 실루엣 회피');ok(v.P.hp===3&&v.score===54321,'회피에 전투 보상 없음');
}
console.log('순찰·회피 회귀 검사 '+count+'/'+count+' 통과');
