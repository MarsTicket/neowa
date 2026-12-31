const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
// 런타임 없이 44게임/홈 × 4테마의 두 번 반복을 검증합니다.
const path=require('path');const catalog=require('./catalog.json');
const w={setInterval(fn){w.fn=fn;return 1},clearInterval(){w.fn=null}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../assets/arcade/studio-music.js'),'utf8'),{window:w,WeakMap,Math,isFinite,Number});
class Param{constructor(){this.value=1}setValueAtTime(v){this.value=v}exponentialRampToValueAtTime(v){assert(v>0);this.value=v}linearRampToValueAtTime(v){this.value=v}cancelScheduledValues(){}cancelAndHoldAtTime(){}setTargetAtTime(v){this.value=v}}
class Node{constructor(){for(const k of ['gain','pan','threshold','knee','ratio','attack','release','frequency','delayTime','playbackRate'])this[k]=new Param()}connect(){}disconnect(){}}
const ctx={currentTime:0,state:'running',sampleRate:48000,ends:[],createGain(){return new Node},createStereoPanner(){return new Node},createDynamicsCompressor(){return new Node},createDelay(){return new Node},createBiquadFilter(){return new Node},createBuffer(ch,len,sr){let d=new Float32Array(len);return{duration:len/sr,getChannelData(){return d}}},createBufferSource(){let n=new Node;n.start=t=>{n.st=t;n.et=n.loop?Infinity:t+n.buffer.duration;ctx.ends.push(n)};n.stop=t=>n.et=t;return n}};
function advance(dt){ctx.currentTime+=dt;for(const n of ctx.ends.slice())if(n.et<=ctx.currentTime){ctx.ends.splice(ctx.ends.indexOf(n),1);n.onended?.()}w.fn?.();}
const c=w.NeowaScore.create(ctx,new Node);
let peak=0,skipped=0,tracks=0;
for(const game of [{id:'hub'},...catalog])for(const theme of ['original','retro','modern','chill']){
 c.play(game.id,theme);assert.equal(c.inspect().bar,0);assert(c.playing());
 let wraps=0,last=-1,limit=10000,I;
 while(limit-- && wraps<2){advance(.04);I=c.inspect();if(last===31&&I.bar===0)wraps++;last=I.bar;
  if(limit===9500)c.setMood('boss');if(limit===9100)c.setIntensity(2);if(limit===8900)c.setTempo(1.17);
  assert(I.voices<=48);peak=Math.max(peak,I.peakVoices);
 }
 assert.equal(wraps,2,game.id+theme);c.stop(.05);advance(.5);assert.equal(c.inspect().voices,0);c.setMood(null);c.setIntensity(null);c.setTempo(1);tracks++;
}
skipped=c.inspect().skipped;
c.play('tower','original');advance(.5);c.pause(true);advance(1);let p=c.inspect();assert(p.paused);assert.equal(p.voices,0);c.pause(false);advance(1);assert(c.inspect().scheduled>p.scheduled);c.setStyle('space');for(let i=0;i<100;i++)advance(.04);assert.equal(c.inspect().style,'space');c.next();assert.equal(c.inspect().variation,1);c.prev();assert.equal(c.inspect().variation,0);c.prev();assert.equal(c.inspect().variation,3);c.play('tower','original',{restart:true});assert.equal(c.inspect().variation,0);assert.equal(c.inspect().mood,null);assert.equal(c.inspect().intensity,null);c.setMood('boss');c.setTempo(1.4);c.setIntensity(2);c.duck(.1,3);c.play('tower','original',{restart:true});assert.equal(c.inspect().mood,null);assert.equal(c.inspect().intensity,null);assert.equal(Math.round(c.inspect().bpm),103);c.destroy();advance(1);assert.equal(c.inspect().voices,0);
console.log(JSON.stringify({tracks,barsPerTrack:64,totalBars:tracks*64,peakVoices:peak,skipped,pauseStyleNextDestroy:'pass'}));
