const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
// 런타임 없이 43게임+홈 × 4테마의 두 번 반복을 검증합니다.
const path=require('path');const catalog=require('./catalog.json');
const w={setInterval(fn){w.fn=fn;return 1},clearInterval(){w.fn=null}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../assets/arcade/studio-music.js'),'utf8'),{window:w,WeakMap,Math,isFinite,Number});
const defaults={"shooting":120,"snake":103,"breakout":116,"runner":126,"tower":103,"orbit":120,"dodge":115,"blocks":100,"sudoku":94,"cave":120,"ring":111,"archery":100,"lanes":126,"rocks":120,"hockey":123,"keeper":123,"whack":111,"racer":126,"survivor":115,"artillery":115,"pinball":123,"slide":100,"sequence":94,"pipes":100,"bubbles":103,"flood":100,"pairs":100,"dots":94,"gomoku":94,"reversi":104,"solitaire":104,"baseball":104,"reaction":111,"math":111,"stroop":111,"aim":115,"oddcolor":111,"schulte":111,"baduk":94,"fall":132,"marble":123,"flow":100,"colorroll":103};
const themes={retro:108,modern:116,chill:80};assert.equal(Object.keys(w.NeowaScore.games).length,44);assert.equal(w.NeowaScore.games.fall,'fall');assert.equal(w.NeowaScore.profiles.fall.groove,'chamber');assert.equal(w.NeowaScore.profiles.fall.minor,0);assert.equal(w.NeowaScore.profiles[w.NeowaScore.games.hub].bpm,80);
for(const g of catalog)assert.equal(w.NeowaScore.profiles[w.NeowaScore.games[g.id]].bpm,defaults[g.id],g.id+' 기본 박자');
for(const k in themes)assert.equal(w.NeowaScore.profiles[k].bpm,themes[k],k+' 선택형 박자');
// 새 원본과 공통 로더의 버전을 모든 생성기/수동 게임/홈/캐시에 반영했는지 확인.
const root=path.join(__dirname,'../..');for(const g of catalog)assert(fs.readFileSync(path.join(root,g.id,'index.html'),'utf8').includes('arcade.js?v=13'),g.id);
for(const f of ['assets/arcade/arcade.js','index.html','sw.js'])assert(fs.readFileSync(path.join(root,f),'utf8').includes('studio-music.js?v=3'),f);
class Param{constructor(){this.value=1}setValueAtTime(v){this.value=v}exponentialRampToValueAtTime(v){assert(v>0);this.value=v}linearRampToValueAtTime(v){this.value=v}cancelScheduledValues(){}cancelAndHoldAtTime(){}setTargetAtTime(v){this.value=v}}
class Node{constructor(){for(const k of ['gain','pan','threshold','knee','ratio','attack','release','frequency','delayTime','playbackRate'])this[k]=new Param()}connect(){}disconnect(){}}
const ctx={currentTime:0,state:'running',sampleRate:48000,ends:[],createGain(){return new Node},createStereoPanner(){return new Node},createDynamicsCompressor(){return new Node},createDelay(){return new Node},createBiquadFilter(){return new Node},createBuffer(ch,len,sr){let d=new Float32Array(len);return{duration:len/sr,getChannelData(){return d}}},createBufferSource(){let n=new Node;n.start=(t,offset,duration)=>{n.st=t;if(offset!=null){assert(offset>=0&&offset<n.buffer.duration);if(n.loop){assert(n.loopStart>=offset&&n.loopEnd>n.loopStart&&n.loopEnd<=n.buffer.duration+1e-6)}if(duration!=null)assert(offset+duration<=n.buffer.duration+1e-6)}n.et=n.loop?Infinity:t+(duration||n.buffer.duration)/n.playbackRate.value;ctx.ends.push(n)};n.stop=t=>n.et=t;return n}};
function advance(dt){ctx.currentTime+=dt;for(const n of ctx.ends.slice())if(n.et<=ctx.currentTime){ctx.ends.splice(ctx.ends.indexOf(n),1);n.onended?.()}w.fn?.();}
const c=w.NeowaScore.create(ctx,new Node);
let peak=0,skipped=0,tracks=0;
// bank 없이도 합성 펠트 피아노만으로 환원하고 신스·전자 드럼을 기본 테마에 넣지 않는다.
c.play('tower','modern');for(let i=0;i<220;i++)advance(.04);
assert.equal(c.inspect().bankKind,'felt-fallback');assert(c.inspect().acousticVoices.felt>0);
c.stop(.05);advance(.5);assert.equal(c.inspect().voices,0);
const realManifest=require('../../assets/arcade/acoustic-bank.json');
const descriptors={};for(const f of realManifest.files)descriptors[f.file]={numberOfChannels:1,duration:f.frames/realManifest.sampleRate,sampleRate:realManifest.sampleRate,length:f.frames};
w.NeowaScore.installAcousticBank(ctx,descriptors,realManifest);
// 새 controller는 이미 설치된 동일 context의 실제 음원 메타데이터를 사용한다.
c.destroy();const actual=w.NeowaScore.create(ctx,new Node);

for(const game of [{id:'hub'},...catalog])for(const theme of ['original','retro','modern','chill']){
 actual.play(game.id,theme);assert.equal(Math.round(actual.inspect().bpm),theme==='original'?(game.id==='hub'?80:defaults[game.id]):themes[theme],game.id+' '+theme);assert.equal(actual.inspect().bar,0);assert(actual.playing());assert.equal(actual.inspect().bankKind,theme==='original'?'organic':theme==='retro'?'retro':'acoustic');
 let wraps=0,last=-1,limit=10000,I;
 while(limit-- && wraps<2){advance(.04);I=actual.inspect();if(last===31&&I.bar===0)wraps++;last=I.bar;
  if(limit===9500)actual.setMood('boss');if(limit===9100)actual.setIntensity(2);if(limit===8900)actual.setTempo(1.17);
  assert(I.voices<=48);peak=Math.max(peak,I.peakVoices);
 }
 assert.equal(wraps,2,game.id+theme);assert.equal(actual.inspect().error,null);actual.stop(.05);advance(.5);assert.equal(actual.inspect().voices,0);actual.setMood(null);actual.setIntensity(null);actual.setTempo(1);tracks++;
}
// 떨어지는 블록 다음/이전 악장도 새 132 BPM 곡의 변주입니다. 기존 최고 배율에서 한 루프씩.
actual.play('fall','original',{restart:true});for(let v=0;v<4;v++){assert.equal(actual.inspect().variation,v);actual.setTempo(1.45);actual.setMood('boss');actual.setIntensity(2);let wraps=0,last=-1,guard=3000;while(guard--&&wraps<1){advance(.04);let I=actual.inspect();if(last===31&&I.bar===0)wraps++;last=I.bar;assert(I.voices<=48);}assert.equal(wraps,1);assert.equal(actual.inspect().error,null);if(v<3)actual.next();}actual.stop(.05);advance(.5);assert.equal(actual.inspect().voices,0);
actual.setMood(null);actual.setIntensity(null);actual.setTempo(1);
skipped=actual.inspect().skipped;assert.equal(skipped,0);const organic=actual.inspect().organicVoices;for(const k of ['fingerBass','mutedString','kick','palm','seedShaker','rhodes','air'])assert(organic[k]>0,k+' original instrumentation');const usage=actual.inspect().acousticVoices;for(const k of ['piano','violin','cello','violinPizz','celloPizz','wood'])assert(usage[k]>0,k+' usage');
actual.play('tower','original');advance(.5);actual.pause(true);advance(1);let p=actual.inspect();assert(p.paused);assert.equal(p.voices,0);actual.pause(false);advance(1);assert(actual.inspect().scheduled>p.scheduled);actual.setStyle('space');for(let i=0;i<100;i++)advance(.04);assert.equal(actual.inspect().style,'space');actual.next();assert.equal(actual.inspect().variation,1);actual.prev();assert.equal(actual.inspect().variation,0);actual.prev();assert.equal(actual.inspect().variation,3);actual.play('tower','original',{restart:true});assert.equal(actual.inspect().variation,0);assert.equal(actual.inspect().mood,null);assert.equal(actual.inspect().intensity,null);actual.setMood('boss');actual.setTempo(1.4);actual.setIntensity(2);actual.duck(.1,3);actual.play('tower','original',{restart:true});assert.equal(actual.inspect().mood,null);assert.equal(actual.inspect().intensity,null);assert.equal(Math.round(actual.inspect().bpm),103);actual.destroy();advance(1);assert.equal(actual.inspect().voices,0);
console.log(JSON.stringify({tracks,barsPerTrack:64,totalBars:tracks*64,fallVariants:4,fallStressBars:128,peakVoices:Math.max(peak,actual.inspect().peakVoices),skipped,organicUsage:organic,acousticUsage:usage,fallback:'felt only',pauseStyleNextDestroy:'pass'}));
