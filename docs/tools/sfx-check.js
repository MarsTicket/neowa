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
// Whole-buffer energy spectrum (not a subjective listening score).
function spectrum(a,sr){
  let n=1;while(n<a.length)n*=2;
  const re=new Float64Array(n),im=new Float64Array(n);re.set(a);
  for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){const q=re[i];re[i]=re[j];re[j]=q;}}
  for(let len=2;len<=n;len*=2){
    const half=len>>1,angle=-2*Math.PI/len,c=Math.cos(angle),s=Math.sin(angle);
    for(let i=0;i<n;i+=len){
      let wr=1,wi=0;
      for(let j=0;j<half;j++){const u=i+j,v=u+half,tr=wr*re[v]-wi*im[v],ti=wr*im[v]+wi*re[v];
        re[v]=re[u]-tr;im[v]=im[u]-ti;re[u]+=tr;im[u]+=ti;const temp=wr*c-wi*s;wi=wr*s+wi*c;wr=temp;}
    }
  }
  let energy=0,weighted=0,body=0,bright=0;
  for(let k=1;k<n/2;k++){const f=k*sr/n,e=re[k]*re[k]+im[k]*im[k];energy+=e;weighted+=f*e;if(f>=80&&f<=1500)body+=e;if(f>=2500)bright+=e;}
  let squares=0,late=0;for(let i=0;i<a.length;i++){const v=a[i]*a[i];squares+=v;if(i>=sr*.08)late+=v;}
  return {centroid:weighted/energy,body:body/energy,bright:bright/energy,seconds:a.length/sr,rms:Math.sqrt(squares/a.length),late:late/squares};
}
function means(rows){let result={};for(const key of Object.keys(rows[0]))result[key]=rows.reduce((a,b)=>a+b[key],0)/rows.length;return result;}
const fx=window.NeowaEffects.create(ctx,{}), names=fx.list(), rms=[], spectral=[];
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
  spectral.push(spectrum(a,32000));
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

const summary=means(spectral);
console.log('현재 평균 스펙트럼:',JSON.stringify(summary));
if(process.env.SFX_BASELINE){
  // Supply a checked-out prior version locally for optional A/B regression.
  require(require('node:path').resolve(process.env.SFX_BASELINE));
  const baseline=window.NeowaEffects.create(ctx,{}),before=[];
  assert.deepEqual(baseline.list(),names);
  for(const name of names){ctx.currentTime+=2;assert.ok(baseline.play(name,1,0,'tower'));before.push(spectrum(sources.at(-1).buffer.getChannelData(0),32000));}
  baseline.destroy();
  const previous=means(before);
  console.log('기존 평균 스펙트럼:',JSON.stringify(previous));
  assert.ok(summary.centroid<previous.centroid&&summary.bright<previous.bright,'고역의 얇은 질감 감소');
  assert.ok(summary.body>previous.body&&summary.rms>=previous.rms,'저중역 몸통과 평균 에너지 유지');
  assert.ok(summary.late>previous.late,'짧은 잔향/몸통 유지');
}
