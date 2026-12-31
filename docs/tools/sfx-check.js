/* 실제 소리 합성 모듈을 Node에서 검증 (외부 음원·네트워크 없음).
   저장소 최상위에서 node docs/tools/sfx-check.js */
'use strict';
const assert = require('node:assert/strict');
global.window = {};
require('../../assets/arcade/studio-sfx.js');
const sources = [];
const ctx = {
  currentTime: 0, sampleRate: 48000,
  createBuffer(ch, n, sr) {
    const data = new Float32Array(n);
    return {duration:n/sr, getChannelData(){return data;}};
  },
  createBufferSource() {
    const s = {playbackRate:{},connect(){},disconnect(){},start(at){s.startAt=at;},stop(at){s.stopAt=at==null?ctx.currentTime:at;}};
    sources.push(s); return s;
  },
  createGain(){return {gain:{value:1,cancelScheduledValues(){},setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v,t){this.ramp=[v,t];}},connect(){},disconnect(){}};},
  createStereoPanner(){return {pan:{},connect(){},disconnect(){}};}
};
const fx=window.NeowaEffects.create(ctx,{}), names=fx.list(), rms=[];
assert.equal(names.length,86);
for (const name of names) {
  ctx.currentTime+=2;
  assert.equal(fx.play(name,1,0,'tower'),true,name);
  const a=sources.at(-1).buffer.getChannelData(0);
  let peak=0,energy=0;
  for(const x of a){assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));energy+=x*x;}
  assert.ok(peak>.75&&peak<.821,name);
  assert.ok(Math.abs(a[0])<1e-8&&Math.abs(a.at(-1))<1e-8,name);
  rms.push(Math.sqrt(energy/a.length));
}
assert.equal(fx.register('snBite',[{f:20}]),false);
assert.equal(fx.register('studio-test',[{f:440,d:.08,v:.3}]),true);
ctx.currentTime+=2;assert.equal(fx.play('studio-test',99,100),true);
assert.equal(sources.at(-1).playbackRate.value,1.62);
assert.equal(fx.prime('hockey',['hit','tap','place','start']),3);
assert.equal(fx.prime('hockey',['hit','tap','place','start']),0);
fx.stopAll();
let maxActive=0,maxFade=0;
for(let i=0;i<500;i++){
  ctx.currentTime+=.004;
  for(const s of sources)if(s.stopAt!=null&&s.stopAt<=ctx.currentTime&&!s.ended){s.ended=true;s.onended?.();}
  fx.play(names[i%names.length],.9,0,i%2?'tower':'hockey');
  const q=fx.inspect();maxActive=Math.max(maxActive,q.active);maxFade=Math.max(maxFade,q.fading);
  assert.ok(q.active<=8&&q.fading<=2&&q.bufferCount<=96);
}
const stats=fx.inspect();fx.stopAll(.01);fx.destroy();
assert.equal(fx.inspect().active,0);assert.equal(fx.inspect().fading,0);
assert.equal(fx.inspect().bufferCount,0);assert.equal(fx.play('win'),false);
console.log('효과음',names.length,'종 정상; RMS',Math.min(...rms).toFixed(4),'~',Math.max(...rms).toFixed(4));
console.log('500번 연속 입력 최대 활성',maxActive,'페이드',maxFade,'버퍼',stats.bufferCount,'; 종료 후 모두 정리');
