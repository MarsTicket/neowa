const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
// 런타임 없이 44게임/홈 × 4테마의 두 번 반복을 검증합니다.
const path=require('path');const catalog=require('./catalog.json');
const w={setInterval(fn){w.fn=fn;return 1},clearInterval(){w.fn=null}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../assets/arcade/studio-music.js'),'utf8'),{window:w,WeakMap,Math,isFinite,Number});
class Param{constructor(){this.value=1}setValueAtTime(v){this.value=v}exponentialRampToValueAtTime(v){assert(v>0);this.value=v}linearRampToValueAtTime(v){this.value=v}cancelScheduledValues(){}cancelAndHoldAtTime(){}setTargetAtTime(v){this.value=v}}
class Node{constructor(){for(const k of ['gain','pan','threshold','knee','ratio','attack','release','frequency','delayTime','playbackRate'])this[k]=new Param()}connect(){}disconnect(){}}
const ctx={currentTime:0,state:'running',sampleRate:48000,ends:[],createGain(){return new Node},createStereoPanner(){return new Node},createDynamicsCompressor(){return new Node},createDelay(){return new Node},createBiquadFilter(){return new Node},createBuffer(ch,len,sr){let d=new Float32Array(len);return{duration:len/sr,getChannelData(){return d}}},createBufferSource(){let n=new Node;n.start=(t,offset,duration)=>{n.st=t;if(offset!=null){assert(offset>=0&&offset<n.buffer.duration);if(n.loop){assert(n.loopStart>=offset&&n.loopEnd>n.loopStart&&n.loopEnd<=n.buffer.duration+1e-6)}if(duration!=null)assert(offset+duration<=n.buffer.duration+1e-6)}n.et=n.loop?Infinity:t+(duration||n.buffer.duration)/n.playbackRate.value;ctx.ends.push(n)};n.stop=t=>n.et=t;return n}};
function advance(dt){ctx.currentTime+=dt;for(const n of ctx.ends.slice())if(n.et<=ctx.currentTime){ctx.ends.splice(ctx.ends.indexOf(n),1);n.onended?.()}w.fn?.();}
const c=w.NeowaScore.create(ctx,new Node);
let peak=0,skipped=0,tracks=0;
// bank 없이도 합성 펠트 피아노만으로 환원하고 신스·전자 드럼을 기본 테마에 넣지 않는다.
c.play('tower','original');for(let i=0;i<220;i++)advance(.04);
assert.equal(c.inspect().bankKind,'felt-fallback');assert(c.inspect().acousticVoices.felt>0);
c.stop(.05);advance(.5);assert.equal(c.inspect().voices,0);
const realManifest=require('../../assets/arcade/acoustic-bank.json');
const descriptors={};for(const f of realManifest.files)descriptors[f.file]={numberOfChannels:1,duration:f.frames/realManifest.sampleRate,sampleRate:realManifest.sampleRate,length:f.frames};
w.NeowaScore.installAcousticBank(ctx,descriptors,realManifest);
// 새 controller는 이미 설치된 동일 context의 실제 음원 메타데이터를 사용한다.
c.destroy();const actual=w.NeowaScore.create(ctx,new Node);

for(const game of [{id:'hub'},...catalog])for(const theme of ['original','retro','modern','chill']){
 actual.play(game.id,theme);assert.equal(actual.inspect().bar,0);assert(actual.playing());assert.equal(actual.inspect().bankKind,theme==='retro'?'retro':'acoustic');
 let wraps=0,last=-1,limit=10000,I;
 while(limit-- && wraps<2){advance(.04);I=actual.inspect();if(last===31&&I.bar===0)wraps++;last=I.bar;
  if(limit===9500)actual.setMood('boss');if(limit===9100)actual.setIntensity(2);if(limit===8900)actual.setTempo(1.17);
  assert(I.voices<=48);peak=Math.max(peak,I.peakVoices);
 }
 assert.equal(wraps,2,game.id+theme);assert.equal(actual.inspect().error,null);actual.stop(.05);advance(.5);assert.equal(actual.inspect().voices,0);actual.setMood(null);actual.setIntensity(null);actual.setTempo(1);tracks++;
}
skipped=actual.inspect().skipped;assert.equal(skipped,0);const usage=actual.inspect().acousticVoices;for(const k of ['piano','violin','cello','violinPizz','celloPizz','wood'])assert(usage[k]>0,k+' usage');
actual.play('tower','original');advance(.5);actual.pause(true);advance(1);let p=actual.inspect();assert(p.paused);assert.equal(p.voices,0);actual.pause(false);advance(1);assert(actual.inspect().scheduled>p.scheduled);actual.setStyle('space');for(let i=0;i<100;i++)advance(.04);assert.equal(actual.inspect().style,'space');actual.next();assert.equal(actual.inspect().variation,1);actual.prev();assert.equal(actual.inspect().variation,0);actual.prev();assert.equal(actual.inspect().variation,3);actual.play('tower','original',{restart:true});assert.equal(actual.inspect().variation,0);assert.equal(actual.inspect().mood,null);assert.equal(actual.inspect().intensity,null);actual.setMood('boss');actual.setTempo(1.4);actual.setIntensity(2);actual.duck(.1,3);actual.play('tower','original',{restart:true});assert.equal(actual.inspect().mood,null);assert.equal(actual.inspect().intensity,null);assert.equal(Math.round(actual.inspect().bpm),103);actual.destroy();advance(1);assert.equal(actual.inspect().voices,0);
console.log(JSON.stringify({tracks,barsPerTrack:64,totalBars:tracks*64,peakVoices:peak,skipped,acousticUsage:usage,fallback:'felt only',pauseStyleNextDestroy:'pass'}));
