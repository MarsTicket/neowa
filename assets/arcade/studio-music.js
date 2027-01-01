/* 너와 아케이드 오리지널 스코어. 로컬 CC0 악기 단음·자체 합성, 외부 곡 스트리밍 없음.
   8마디 화성 × A–B–A'–C(32마디), 게임별 조성과 모티프,
   기본은 유기적인 일렉트로닉 비트, 선택한 실내악에는 CC0 단음, 예약 재생·자원 정리 및 작게 들리는 반주를 위한 믹스. */
(function (global) {
  'use strict';
  var TAU = Math.PI * 2;
  function clamp(x, a, b) { return Math.min(b, Math.max(a, x)); }
  function hash(s) { var h = 2166136261; for (var i=0;i<s.length;i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; } return h; }
  function rnd(seed) { var n=seed>>>0; return function(){ n=(1664525*n+1013904223)>>>0; return n/4294967296; }; }
  var MAJOR=[0,2,4,5,7,9,11], MINOR=[0,2,3,5,7,8,10], HARMONIC_MINOR=[0,2,3,5,7,8,11];
  // 각 프로필: 속도, 조성, 8마디 화성, 리듬, 악기, 공간, 곡의 성격.
  var P = {
    space:  { bpm:120, minor:1, chords:[0,5,2,4,0,3,5,4], groove:'break', lead:'violin', comp:'piano', bass:'cello', room:.20, title:'먼 별의 파도' },
    drive:  { bpm:126, minor:1, chords:[0,3,5,4,0,2,3,4], groove:'drive', lead:'violin', comp:'piano', bass:'cello', room:.13, title:'달리는 수평선' },
    action: { bpm:115, minor:1, chords:[0,3,1,4,0,5,3,4], groove:'break', lead:'violin', comp:'piano', bass:'cello', room:.12, title:'도전의 불빛' },
    sunny:  { bpm:103, minor:0, chords:[0,4,5,2,3,0,1,4], groove:'pop', lead:'piano', comp:'piano', bass:'cello', room:.17, title:'맑은 바람' },
    puzzle: { bpm:100, minor:0, chords:[0,2,5,3,0,5,1,4], groove:'lift', lead:'piano', comp:'piano', bass:'cello', room:.22, title:'차분한 조각들' },
    zen:    { bpm:94, minor:0, chords:[0,3,5,2,3,0,1,4], groove:'light', lead:'piano', comp:'piano', bass:'cello', room:.33, title:'고요한 정원' },
    casino: { bpm:104, minor:0, chords:[1,4,0,5,1,4,2,0], groove:'swing', lead:'piano', comp:'piano', bass:'cello', room:.16, title:'느긋한 한 수' },
    brain:  { bpm:111, minor:0, chords:[0,5,3,4,0,2,1,4], groove:'pop', lead:'piano', comp:'piano', bass:'cello', room:.12, title:'반짝이는 아이디어' },
    sport:  { bpm:123, minor:0, chords:[0,3,5,4,0,2,3,4], groove:'drive', lead:'violin', comp:'piano', bass:'cello', room:.10, title:'경기의 열기' },
    fall:   { bpm:132, minor:0, chords:[0,3,1,4,5,1,3,4], groove:'chamber', lead:'piano', comp:'piano', bass:'cello', room:.13, title:'기중기의 경쾌한 춤' },
    retro:  { bpm:108, minor:0, chords:[0,5,3,4,0,2,3,4], groove:'break', lead:'pulse', comp:'keys', bass:'round', room:.13, title:'작은 픽셀 여행' },
    modern: { bpm:116, minor:1, chords:[0,6,5,4,0,3,1,4], groove:'drive', lead:'violin', comp:'piano', bass:'cello', room:.18, title:'도시의 잔광' },
    chill:  { bpm:80, minor:0, chords:[0,2,5,3,1,5,3,4], groove:'lazy', lead:'piano', comp:'piano', bass:'cello', room:.30, title:'저녁 산책' }
  };
  // 43게임과 홈. 같은 음악 장르라도 게임 ID로 키/모티프와 변주가 고정됩니다.
  var GAME = {
    hub:'chill', shooting:'space', snake:'sunny', breakout:'modern', runner:'drive', tower:'sunny',
    orbit:'space', dodge:'action', blocks:'puzzle', sudoku:'zen', cave:'space',
    ring:'brain', archery:'puzzle', lanes:'drive', rocks:'space', hockey:'sport',
    keeper:'sport', whack:'brain', racer:'drive', survivor:'action', artillery:'action',
    pinball:'sport', slide:'puzzle', sequence:'zen', pipes:'puzzle', bubbles:'sunny',
    flood:'puzzle', pairs:'puzzle', dots:'zen', gomoku:'zen', reversi:'casino',
    solitaire:'casino', baseball:'casino', reaction:'brain', math:'brain', stroop:'brain',
    aim:'action', oddcolor:'brain', schulte:'brain', baduk:'zen', fall:'fall',
    marble:'sport', flow:'puzzle', colorroll:'sunny'
  };
  var TITLES={hub:'저녁의 아케이드',shooting:'별빛 항로',snake:'비단길 산책',breakout:'빛나는 벽돌',runner:'옥상 너머',tower:'구름 위의 건축가',orbit:'작은 행성의 노래',dodge:'파도를 가르며',blocks:'나무 조각의 춤',sudoku:'생각의 여백',cave:'물방울 메아리',ring:'빛나는 순간',archery:'바람의 선율',lanes:'새벽 고속도로',rocks:'소행성 노을',hockey:'얼음 위의 질주',keeper:'골문 앞의 심장',whack:'정원 속 작은 발자국',racer:'장난감 서킷',survivor:'새벽을 기다리는 밤',artillery:'언덕 위의 긴장',pinball:'별사탕 기계',slide:'작은 숫자 여행',sequence:'반짝이는 연못',pipes:'분수의 흐름',bubbles:'물빛 거품',flood:'물감의 산책',pairs:'조각난 기억',dots:'꽃길의 모서리',gomoku:'검은 돌 흰 돌',reversi:'뒤집힌 오후',solitaire:'펠트 탁자의 밤',baseball:'숫자의 홈런',reaction:'순간의 반짝임',math:'계산의 발걸음',stroop:'색과 말의 춤',aim:'조준의 리듬',oddcolor:'작은 차이',schulte:'숫자 별자리',baduk:'한 수의 여백',fall:'낙하선',marble:'구슬이 구르는 길',flow:'실타래 산책',colorroll:'색칠 여행'};
  var ALIAS={synth:'action',chip:'retro',drive:'drive',space:'space',puzzle:'puzzle',zen:'zen',casino:'casino',brain:'brain',sport:'sport'};
  var MOTIFS=[
    [[0,0,1.6],[2,2,0.72],[3,1,1],[5,2,1.2],[7,0,0.8]],
    [[0,2,1.4],[3,1,.8],[4,0,1.2],[6,1,.8]],
    [[0,0,1.2],[2,1,.8],[4,2,1.4],[6,3,1.1]],
    [[1,2,1.2],[3,1,.8],[4,0,1.3],[7,1,.7]],
    [[0,1,1.7],[3,2,.8],[5,1,1.4],[7,0,.8]],
    [[0,2,2.4],[4,1,1.5],[7,0,.8]]
  ];
  function degree(scale,d){return scale[((d%7)+7)%7]+12*Math.floor(d/7);}
  // 실제 악기 샘플 없이, 주기 경계가 정확히 맞는 고조파 합성 테이블.
  function* bankSteps(ctx) {
    var out={}, sr=Math.min(ctx.sampleRate,16000);
    var harmonics={
      glass:[1,.10,.21,.015,.06,.008,.024],
      keys:[1,.29,.13,.065,.032,.017,.013],
      plucky:[1,.36,.20,.10,.05,.036,.022,.01],
      analog:[1,.27,.30,.10,.12,.045,.07,.023],
      pulse:[1,.04,.26,.02,.085,.012,.035,.008],
      soft:[1,.18,.12,.045,.022,.011],
      pad:[1,.30,.19,.06,.06,.028,.013],
      round:[1,.46,.15,.035,.015],
      wood:[1,.25,.13,.045,.018]
    };
    var type, i, j, data, v, peak, a, b;
    for(type in harmonics) if(Object.prototype.hasOwnProperty.call(harmonics,type)){
      var h=harmonics[type], N=Math.round(sr/261.625565*32), buf=ctx.createBuffer(1,N,sr);
      data=buf.getChannelData(0); peak=0;
      for(i=0;i<N;i++){a=TAU*32*i/N;v=0;for(j=0;j<h.length;j++)v+=h[j]*Math.sin(a*(j+1)+(j%2?-.28:.12)*j);data[i]=v;peak=Math.max(peak,Math.abs(v));if((i&511)===511)yield;}
      for(i=0;i<N;i++){data[i]*=.84/peak;if((i&511)===511)yield;}
      out[type]={buf:buf,base:sr*32/N};
    }
    // 저음역과 고음역에 서로 다른 배음이 실린, 직접 합성한 전기/펠트 피아노.
    // 3.6초 × 2개 저역 중심 16kHz 버퍼만 공유하고 pitchRate로 연주한다. 첫 0.1초의 해머·타인 성분은 자연스럽게 감쇠한다.
    var timbres=['rhodes','felt'];
    for(var ti=0;ti<timbres.length;ti++){
      type=timbres[ti];var base=261.625565,N2=Math.round(sr*3.6),sample=ctx.createBuffer(1,N2,sr),d2=sample.getChannelData(0);
      var noiseKey=rnd(1259+ti),pk=0;
      for(i=0;i<N2;i++){
        var sec=i/sr,pp=TAU*base*sec, attack=1-Math.exp(-sec*(type==='felt'?310:175)), fade=Math.min(1,(N2-i)/(sr*.085));
        if(type==='felt'){
          var fundamental=.73*Math.sin(pp)*Math.exp(-sec*.75);
          var strings=.16*Math.sin(pp*2.004)*Math.exp(-sec*1.8)+.11*Math.sin(pp*3.015)*Math.exp(-sec*2.7)+.045*Math.sin(pp*4.035)*Math.exp(-sec*4)+.022*Math.sin(pp*5.07)*Math.exp(-sec*6);
          v=fundamental+strings+.012*Math.sin(pp*.997)*Math.exp(-sec*.8)+.025*(noiseKey()*2-1)*Math.exp(-sec*105);
        }else{
          // FM 타인의 어택은 처음만 밝고, 뒤로 갈수록 둥근 기음과 부드러운 떨림이 남는다.
          var bend=(.50*Math.exp(-sec*4.3)+.095)*Math.sin(pp*2.005);
          v=.76*Math.sin(pp+bend)*Math.exp(-sec*.63)+.055*Math.sin(pp*3.01)*Math.exp(-sec*2.7)+.085*Math.sin(pp*.998)*Math.exp(-sec*.85);
          v*=.95+.05*Math.sin(TAU*3.5*sec);
        }
        d2[i]=v*attack*fade;pk=Math.max(pk,Math.abs(d2[i]));if((i&511)===511)yield;
      }
      for(i=0;i<N2;i++){d2[i]*=.83/Math.max(.1,pk);if((i&511)===511)yield;}
      out[type]={buf:sample,base:base,natural:true};
    }
    // 긴 루프 전체가 정수 주기: 스테레오 현·목관형 음색의 느린 비팅을 파형 위에 합성.
    // 결이 다른 좌우의 기음·근접 주파수를 혼합하되 상대 위상은 0에 가까워 모노 스피커에서도 유지된다.
    for(var pi=0;pi<3;pi++){
      type=['silk','air','reed'][pi];var cyc=192,N3=Math.round(sr/261.625565*cyc),stereo=ctx.createBuffer(2,N3,sr),base3=sr*cyc/N3;
      for(var side=0;side<2;side++){
        var d3=stereo.getChannelData(side), phaseSide=side?-.30:.30, pk3=0;
        for(i=0;i<N3;i++){
          var q=TAU*i/N3, ph=q*cyc;
          if(type==='silk'){
            v=.64*Math.sin(ph)+.19*Math.sin(q*(cyc-1)+phaseSide)+.19*Math.sin(q*(cyc+1)-phaseSide);
            v+=.105*Math.sin(ph*2)+.07*Math.sin(q*(cyc*2+(side?2:-2))+.2)+.046*Math.sin(ph*3);
            v*=.91+.07*Math.sin(q+phaseSide);
          }else if(type==='air'){
            v=.84*Math.sin(ph)+.09*Math.sin(ph*2)+.04*Math.sin(ph*3)+.055*Math.sin(q*(cyc+(side?1:-1))+phaseSide);
            v*=.96+.04*Math.sin(q*2+phaseSide);
          }else{
            v=.79*Math.sin(ph)+.20*Math.sin(ph*2+.2)+.19*Math.sin(ph*3-.12)+.055*Math.sin(ph*4)+.028*Math.sin(ph*5);
            v+=.085*Math.sin(q*(cyc+(side?1:-1))+phaseSide);
          }
          d3[i]=v;pk3=Math.max(pk3,Math.abs(v));if((i&511)===511)yield;
        }
        for(i=0;i<N3;i++){d3[i]*=.78/Math.max(.1,pk3);if((i&511)===511)yield;}
      }
      out[type]={buf:stereo,base:base3};
    }
    // New default patches are generated once, not per note. The bass has a short picked
    // transient, a moving low-pass-like overtone decay, and audible harmonics on a phone.
    // The palm-muted string's partials decay at different rates; no copyrighted samples.
    for(var ei=0;ei<2;ei++){
      type=ei?'mutedString':'fingerBass';
      var nativeHz=ei?261.625565:82.406889,secs=ei?1.7:2.2,en=Math.round(sr*secs),eb=ctx.createBuffer(1,en,sr),ed=eb.getChannelData(0),ep=0;
      var pickNoise=rnd(922+ei),lowNoise=0;
      for(i=0;i<en;i++){
        var et=i/sr,ea=TAU*nativeHz*et,tail=Math.min(1,(en-i)/(sr*.040));
        lowNoise+=.28*((pickNoise()*2-1)-lowNoise);
        if(ei){
          v=.70*Math.sin(ea+.24*Math.exp(-et*13)*Math.sin(ea*2.01))*Math.exp(-et*2.6)
            +.21*Math.sin(2.003*ea+.2)*Math.exp(-et*4.7)+.14*Math.sin(3.006*ea-.27)*Math.exp(-et*6.4)
            +.12*Math.sin(.998*ea)*Math.exp(-et*2.0)+.055*lowNoise*Math.exp(-et*45);
        }else{
          var neck=ea+.14*(1-Math.exp(-et*24));
          v=.65*Math.sin(neck)*Math.exp(-et*.74)+.34*Math.sin(neck*2+.21)*Math.exp(-et*1.9)
            +.19*Math.sin(neck*3-.43)*Math.exp(-et*3.2)+.065*Math.sin(neck*4+.33)*Math.exp(-et*5)
            +.052*lowNoise*Math.exp(-et*45);
        }
        ed[i]=v*tail*(1-Math.exp(-et*(ei?300:200)));ep=Math.max(ep,Math.abs(ed[i]));if((i&511)===511)yield;
      }
      for(i=0;i<en;i++){ed[i]*=.84/Math.max(.1,ep);if((i&511)===511)yield;}
      out[type]={buf:eb,base:nativeHz,natural:true};
    }
    var noise=rnd(150418), dur={kick:.31,snare:.23,hat:.12,brush:.24,rim:.10,palm:.23,seedShaker:.20}, prev,lp,phase,t,e;
    for(type in dur)if(Object.prototype.hasOwnProperty.call(dur,type)){
      var length=Math.round(sr*dur[type]);b=ctx.createBuffer(1,length,sr);data=b.getChannelData(0);prev=lp=phase=0;
      for(i=0;i<length;i++){t=i/sr;v=noise()*2-1;lp+=.25*(v-lp);
        if(type==='kick'){phase+=TAU*(52+130*Math.exp(-t*59))/sr; e=Math.exp(-t*17);a=Math.sin(phase)*.81*e+.11*(v-lp)*Math.exp(-t*120);}
        else if(type==='snare')a=(v*.46+lp*.26)*Math.exp(-t*28)+Math.sin(TAU*183*t)*.30*Math.exp(-t*42);
        else if(type==='hat')a=(v-prev)*.25*Math.exp(-t*51);
        else if(type==='brush')a=(v-lp)*.23*Math.exp(-t*24);
        else if(type==='palm'){
          // A close pair of handclaps, with three small noise fronts and dark room tail.
          var bursts=.82*Math.exp(-Math.abs(t-.010)*280)+.74*Math.exp(-Math.abs(t-.023)*230)+.62*Math.exp(-Math.abs(t-.039)*205);
          a=(.42*lp+.15*(v-prev))*(bursts+Math.exp(-t*23)*.82)+.12*Math.sin(TAU*183*t)*Math.exp(-t*42);
        }else if(type==='seedShaker'){
          // Smooth grain stroke, not a sustained metallic hat.
          var stroke=(1-Math.exp(-t*62))*Math.exp(-t*22);
          a=(.25*(v-lp)+.20*lp)*stroke*(.7+.3*Math.sin(TAU*30*t+.55));
        }else a=(Math.sin(TAU*940*t)*.48+Math.sin(TAU*1537*t)*.18+v*.13)*Math.exp(-t*48);
        data[i]=a*Math.min(1,t*1300)*Math.min(1,(length-i)/100);prev=v;if((i&511)===511)yield;
      }
      out[type]={buf:b,drum:true};
    }
    return out;
  }
  function bank(ctx){var iter=bankSteps(ctx),part;do{part=iter.next();}while(!part.done);return part.value;}
  // 동일 코드의 worker가 Float32 샘플만 전달. 음 생성 연산·순서는 오프라인 렌더와 완전히 같습니다.
  var doc=global.document, workerURL=doc&&doc.currentScript&&doc.currentScript.src;
  if(!doc&&typeof global.postMessage==='function'&&typeof global.addEventListener==='function'){
    global.addEventListener('message',function(e){
      if(!e.data||e.data.kind!=='neowa-score-bank')return;
      try{
        var fake={sampleRate:e.data.rate,createBuffer:function(ch,n,sr){var channels=[];for(var i=0;i<ch;i++)channels.push(new Float32Array(n));return {channels:channels,rate:sr,getChannelData:function(j){return channels[j];}};}};
        var ready=bank(fake), packed={}, transfer=[];
        for(var k in ready)if(Object.prototype.hasOwnProperty.call(ready,k)){var item=ready[k],chs=item.buf.channels;packed[k]={channels:chs,rate:item.buf.rate,base:item.base,natural:item.natural,drum:item.drum};for(var j=0;j<chs.length;j++)transfer.push(chs[j].buffer);}
        global.postMessage({kind:'neowa-score-bank-ready',items:packed},transfer);
      }catch(err){global.postMessage({kind:'neowa-score-bank-error'});}
    });
    return;
  }
  var banks=typeof WeakMap!=='undefined'?new WeakMap():null;
  function bankRecord(ctx){var b=banks&&banks.get(ctx);if(!b){b={value:null,subscribers:[],job:null};if(banks)banks.set(ctx,b);}return b;}
  function synchronous(ctx){return !doc||typeof ctx.startRendering==='function';}
  function requestBank(ctx,done,failed){
    var rec=bankRecord(ctx);
    if(rec.value){done(rec.value);return function(){};}
    if(synchronous(ctx)){try{rec.value=bank(ctx);done(rec.value);}catch(e){failed(e);}return function(){};}
    var sub={done:done,failed:failed};rec.subscribers.push(sub);
    function cancel(){
      var i=rec.subscribers.indexOf(sub);if(i>=0)rec.subscribers.splice(i,1);
      if(!rec.subscribers.length&&rec.job){rec.job.cancel();rec.job=null;}
    }
    if(rec.job)return cancel;
    var job={worker:null,task:null,timeout:null,dead:false,fallbackStarted:false,cancel:function(){
      this.dead=true;if(this.worker){try{this.worker.terminate();}catch(e){}this.worker=null;}
      if(this.task!=null)global.clearTimeout(this.task);if(this.timeout!=null)global.clearTimeout(this.timeout);
    }};rec.job=job;
    function finish(value,error){
      if(job.dead||rec.job!==job)return;
      job.cancel();rec.job=null;rec.value=value||null;
      var listeners=rec.subscribers.slice();rec.subscribers.length=0;
      listeners.forEach(function(s){if(value)s.done(value);else s.failed(error);});
    }
    function fallback(){
      if(job.dead||rec.job!==job||job.fallbackStarted)return;job.fallbackStarted=true;
      if(job.worker){try{job.worker.terminate();}catch(e){}job.worker=null;}
      if(job.timeout!=null){global.clearTimeout(job.timeout);job.timeout=null;}
      var iter=bankSteps(ctx);
      function slice(){
        if(job.dead)return;job.task=null;
        try{
          var start=global.performance&&global.performance.now?global.performance.now():Date.now(),p,n=0;
          do{p=iter.next();if(p.done){finish(p.value,null);return;}n++;}
          while(n<16&&(global.performance&&global.performance.now?global.performance.now():Date.now())-start<5);
          job.task=global.setTimeout(slice,0);
        }catch(e){finish(null,e);}
      }
      job.task=global.setTimeout(slice,0);
    }
    try{
      if(!workerURL||!global.Worker||new URL(workerURL,doc.baseURI).origin!==global.location.origin){fallback();return cancel;}
      job.worker=new global.Worker(workerURL);
      job.worker.onmessage=function(e){
        if(job.dead||!job.worker)return;
        if(!e.data||e.data.kind!=='neowa-score-bank-ready'){fallback();return;}
        try{
          var packed=e.data.items, value={}, kinds=['glass','keys','plucky','analog','pulse','soft','pad','round','wood','rhodes','felt','silk','air','reed','kick','snare','hat','brush','rim','palm','seedShaker','fingerBass','mutedString'];
          for(var i=0;i<kinds.length;i++){
            var k=kinds[i],item=packed[k],chs=item.channels;
            if(!chs.length||chs.length>2||!chs[0].length||chs[0].length>57600||item.rate!==Math.min(ctx.sampleRate,16000))throw Error('score sample bank');
            var buf=ctx.createBuffer(chs.length,chs[0].length,item.rate);
            for(var j=0;j<chs.length;j++){if(chs[j].length!==chs[0].length)throw Error('score sample channel');if(buf.copyToChannel)buf.copyToChannel(chs[j],j);else buf.getChannelData(j).set(chs[j]);}
            value[k]={buf:buf,base:item.base,natural:item.natural,drum:item.drum};
          }
          finish(value,null);
        }catch(err){fallback();}
      };
      job.worker.onerror=function(e){if(e&&e.preventDefault)e.preventDefault();fallback();};
      job.timeout=global.setTimeout(fallback,12000);
      job.worker.postMessage({kind:'neowa-score-bank',rate:ctx.sampleRate});
    }catch(e){fallback();}
    return cancel;
  }
  // 공식 CC0 독립 악기 단음 샘플. 음악 자체를 가져오는 것이 아니라 연주할 악기의 음색만 로드한다.
  // 악기별 mono AudioBuffer를 공유하고 offset/length/loop로 각 음을 읽는다.
  var acousticBanks=typeof WeakMap!=='undefined'?new WeakMap():null;
  function acousticRecord(ctx){var rec=acousticBanks&&acousticBanks.get(ctx);if(!rec){rec={value:null,job:null,subscribers:[],unavailable:false};if(acousticBanks)acousticBanks.set(ctx,rec);}return rec;}
  function installAcousticBank(ctx,decoded,manifest){
    if(!ctx||!decoded||!manifest||!Array.isArray(manifest.samples)||manifest.channels!==1||manifest.sampleRate!==24000)throw Error('acoustic bank format');
    var set={acoustic:true,instruments:{},sampleRate:manifest.sampleRate},rate=manifest.sampleRate;
    var known=['piano','violin','cello','violinPizz','celloPizz','wood'];
    for(var j=0;j<manifest.samples.length;j++){
      var e=manifest.samples[j],root=Number(e.root),start=Number(e.offsetFrames),frames=Number(e.frames);
      var source=e.file?decoded[e.file]:decoded;if(!source||source.numberOfChannels!==1)throw Error('acoustic source');var range=source.duration*rate;
      if(known.indexOf(e.instrument)<0||!isFinite(root)||root<0||root>127||start<0||frames<1||start+frames>range+2||!isFinite(start)||!isFinite(frames))throw Error('acoustic sample range');
      var loop=e.loopStart!=null&&e.loopEnd!=null,ls=Number(e.loopStart),le=Number(e.loopEnd);
      if(loop&&(!isFinite(ls)||!isFinite(le)||ls<0||le<=ls||le>frames))throw Error('acoustic loop range');
      var targets={piano:.19,violin:.16,cello:.14,violinPizz:.10,celloPizz:.10,wood:.075};
      var rms=Number(e.rms),peak=Number(e.peak),calibration=rms>0&&peak>0?Math.min(9,targets[e.instrument]/rms,.94/peak):1;
      var item={buf:source,root:root,offset:start/rate,duration:frames/rate,gain:calibration,loop:loop,ls:loop?(start+ls)/rate:0,le:loop?(start+le)/rate:0};
      (set.instruments[e.instrument]||(set.instruments[e.instrument]=[])).push(item);
    }
    for(var i=0;i<known.length;i++){var list=set.instruments[known[i]];if(!list||!list.length)throw Error('acoustic instrument missing: '+known[i]);list.sort(function(a,b){return a.root-b.root;});}
    var rec=acousticRecord(ctx);rec.value=set;rec.unavailable=false;return set;
  }
  function decodeBank(ctx,bytes){
    return new Promise(function(ok,fail){try{var p=ctx.decodeAudioData(bytes,ok,fail);if(p&&p.then)p.then(ok,fail);}catch(e){fail(e);}});
  }
  function requestAcoustic(ctx,done,failed){
    var rec=acousticRecord(ctx),cancelFallback=null,stopped=false;
    function fallback(){if(!stopped)cancelFallback=requestBank(ctx,done,failed);}
    if(rec.value){done(rec.value);return function(){};}
    // 정적 데모는 같은 실제 샘플 AudioBuffer를 먼저 installAcousticBank로 주입한다.
    // 오프라인/시험 mock에는 네트워크 요청을 추가하지 않는다. 미주입이면 자체 펠트 피아노만.
    if(synchronous(ctx)||rec.unavailable||!global.fetch||!workerURL){fallback();return function(){stopped=true;if(cancelFallback)cancelFallback();};}
    var sub={done:done,failed:fallback};rec.subscribers.push(sub);
    function cancel(){stopped=true;if(cancelFallback)cancelFallback();var i=rec.subscribers.indexOf(sub);if(i>=0)rec.subscribers.splice(i,1);if(!rec.subscribers.length&&rec.job){rec.job.cancel();rec.job=null;}}
    if(rec.job)return cancel;
    var ctrl=global.AbortController?new global.AbortController():null;
    var job={dead:false,timer:null,cancel:function(){this.dead=true;if(this.timer!=null)global.clearTimeout(this.timer);if(ctrl)try{ctrl.abort();}catch(e){}}};rec.job=job;
    function finish(set){if(job.dead||rec.job!==job)return;job.cancel();rec.job=null;if(!set)rec.unavailable=true;var listeners=rec.subscribers.slice();rec.subscribers.length=0;listeners.forEach(function(x){if(set)x.done(set);else x.failed();});}
    try{
      var json=new URL('acoustic-bank.json?v=1',workerURL);
      if(json.origin!==global.location.origin){finish(null);return cancel;}
      var params={credentials:'same-origin'};if(ctrl)params.signal=ctrl.signal;
      job.timer=global.setTimeout(function(){finish(null);},10000);
      global.fetch(json.href,params).then(function(r){if(!r.ok)throw Error('acoustic metadata');return r.json();}).then(function(manifest){
        if(job.dead||rec.job!==job)return;
        if(!Array.isArray(manifest.files)||manifest.files.length<1||manifest.files.length>12)throw Error('acoustic files');
        var decoded={};
        return Promise.all(manifest.files.map(function(item){
          if(typeof item.file!=='string'||!/^acoustic-[a-zA-Z0-9-]+\.wav$/.test(item.file))throw Error('acoustic file name');
          var url=new URL(item.file+'?v=1',workerURL);if(url.origin!==global.location.origin)throw Error('acoustic origin');
          return global.fetch(url.href,params).then(function(r){if(!r.ok)throw Error('acoustic samples');return r.arrayBuffer();}).then(function(bytes){if(job.dead)throw Error('acoustic cancelled');return decodeBank(ctx,bytes);}).then(function(buffer){decoded[item.file]=buffer;});
        })).then(function(){if(job.dead||rec.job!==job)return;finish(installAcousticBank(ctx,decoded,manifest));});
      }).catch(function(){finish(null);});
    }catch(e){finish(null);}
    return cancel;
  }
  function create(ctx,output){
    if(!ctx||!output)throw new Error('NeowaScore.create(ctx, output)');
    var samples=null, sampleMode=null, acousticVoices={}, preparing=false, cancelPreparation=null, enabled=false, paused=false, timer=null, dead=false, error=null, voices=[], organicUsage={}, maxVoices=48, maxUsed=0, scheduled=0, skipped=0;
    var root=ctx.createGain(), levelNode=ctx.createGain(), duckNode=ctx.createGain(), pauseNode=ctx.createGain(), comp=ctx.createDynamicsCompressor(), room=ctx.createGain(), wet=ctx.createGain(), delay=ctx.createDelay(.6), feedback=ctx.createGain(), roomTone=ctx.createBiquadFilter();
    var master=1, duck=1, mood=null, intensity=null, tempo=1, boosts=0, variation=0, gameId='hub', theme='original', chosenStyle=null, style='chill', profile=P.chill;
    var seed=0, scale=MAJOR, key=0, bar=0, nextTime=0, beat=60/80, late=0, generation=0, stylePending=false;
    var channels={};
    function makeChannel(name,pan,gain,send){
      var x=ctx.createGain(), panNode=ctx.createStereoPanner?ctx.createStereoPanner():null, wetSend=ctx.createGain();
      x.gain.value=gain;wetSend.gain.value=send;
      if(panNode){panNode.pan.value=pan;x.connect(panNode);panNode.connect(comp);panNode.connect(wetSend);}else{x.connect(comp);x.connect(wetSend);}
      wetSend.connect(room);channels[name]={input:x,pan:panNode,send:wetSend};
    }
    comp.threshold.value=-18;comp.knee.value=18;comp.ratio.value=2.6;comp.attack.value=.008;comp.release.value=.17;
    // 공통 dry/echo, 음마다 새 이펙트 노드를 만들지 않습니다.
    room.connect(roomTone);roomTone.type='lowpass';roomTone.frequency.value=1650;roomTone.connect(delay);delay.delayTime.value=.21;delay.connect(wet);wet.connect(comp);delay.connect(feedback);feedback.gain.value=.25;feedback.connect(roomTone);
    comp.connect(duckNode);duckNode.connect(pauseNode);pauseNode.connect(levelNode);levelNode.connect(root);root.connect(output);
    root.gain.value=0;levelNode.gain.value=1;duckNode.gain.value=1;pauseNode.gain.value=1;wet.gain.value=.2;
    makeChannel('lead',-.07,.60,.35);makeChannel('comp',.17,.49,.28);makeChannel('bass',0,.66,.025);makeChannel('drum',0,.56,.04);makeChannel('counter',-.22,.44,.35);makeChannel('bed',0,.48,.40);
    function ramp(param,to,sec){var t=ctx.currentTime;try{if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(t);else{param.cancelScheduledValues(t);param.setValueAtTime(param.value,t);}param.linearRampToValueAtTime(to,t+Math.max(.006,sec));}catch(e){param.value=to;}}
    function disposeVoice(v){if(v.finished)return;v.finished=true;try{v.source.disconnect();v.env.disconnect();}catch(e){}var i=voices.indexOf(v);if(i>=0)voices.splice(i,1);}
    function cancelVoices(at){voices.slice().forEach(function(v){try{if(v.start>at){v.source.stop(at);}else{v.env.gain.cancelScheduledValues(at);v.env.gain.setTargetAtTime(.0001,at,.020);v.source.stop(at+.10);}}catch(e){disposeVoice(v);}});}
    function voice(type,midi,t,len,amp,ch){
      if(voices.length>=maxVoices){skipped++;return;}
      if(!samples)return;var item=samples[type];if(!item)return;
      var x=ctx.createBufferSource(),env=ctx.createGain();x.buffer=item.buf;
      var now=ctx.currentTime;t=Math.max(t,now+.006);var v={source:x,env:env,start:t,finished:false};
      x.connect(env);env.connect(channels[ch].input);
      var g=env.gain, a=item.drum?.002:type==='silk'?.28:type==='air'?.10:type==='reed'?.055:type==='pad'?.10:item.natural?.012:type==='glass'?.025:.012, rel=item.drum?.02:type==='silk'?.65:type==='air'?.32:item.natural?.22:type==='reed'?.18:type==='pad'?.20:.09;
      if(theme==='original'&&sampleMode==='organic')organicUsage[type]=(organicUsage[type]||0)+1;
      var end=t+len; amp=Math.max(.0001,amp);
      g.setValueAtTime(.0001,t);g.exponentialRampToValueAtTime(amp,t+a);
      if(item.drum){g.setValueAtTime(amp,Math.max(t+a+.001,end));}
      else{
        var sustain=type==='silk'?.82:type==='air'?.70:type==='reed'?.69:item.natural?.78:type==='pad'?.75:type==='round'?.68:type==='analog'?.57:type==='pulse'?.55:type==='soft'?.42:type==='glass'?.22:.28;
        g.exponentialRampToValueAtTime(Math.max(.0001,amp*sustain),Math.max(t+a+.003,end));
        x.loop=!item.natural;x.playbackRate.value=(440*Math.pow(2,(midi-69)/12))/item.base;
      }
      g.exponentialRampToValueAtTime(.0001,Math.max(t+a+.005,end)+rel);
      voices.push(v);maxUsed=Math.max(maxUsed,voices.length);scheduled++;
      x.onended=function(){disposeVoice(v);};
      try{x.start(t);if(!item.drum)x.stop(Math.max(t+a+.008,end)+rel+.025);}catch(e){disposeVoice(v);}
    }
    function acousticVoice(kind,midi,t,len,amp,ch){
      if(!samples)return;
      if(!samples.acoustic){
        // 미지원·오프라인의 조용한 피아노 환원 편곡. 전자 패드/리드/베이스로 돌아가지 않는다.
        if(kind==='wood')return;
        voice('felt',midi,t,kind==='violin'||kind==='cello'?Math.min(len,1.1):len,amp*(kind==='piano'?.85:kind==='cello'?.80:.60),ch);
        acousticVoices.felt=(acousticVoices.felt||0)+1;return;
      }
      if(voices.length>=maxVoices){skipped++;return;}
      var options=samples.instruments[kind];if(!options||!options.length)return;
      var item=options[0];for(var i=1;i<options.length;i++)if(Math.abs(options[i].root-midi)<Math.abs(item.root-midi))item=options[i];
      var x=ctx.createBufferSource(),env=ctx.createGain(),now=ctx.currentTime;t=Math.max(t,now+.006);x.buffer=item.buf;
      var factor=kind==='wood'?1:Math.pow(2,(midi-item.root)/12);x.playbackRate.value=factor;
      amp*=item.gain*2.1; // 실제 악기 녹음의 낮은 평균 음량 보정. 공용 믹서/리미터는 그대로.
      var legato=kind==='violin'||kind==='cello',pizz=kind==='violinPizz'||kind==='celloPizz';
      x.loop=item.loop&&legato;if(x.loop){x.loopStart=item.ls;x.loopEnd=item.le;}
      var attack=legato?.060:kind==='wood'?.003:.008,rel=legato?.22:kind==='piano'?.24:pizz?.10:.04;
      var avail=item.duration/factor-.004,hold=Math.max(.022,len),end=t+hold;
      if(!x.loop){hold=Math.min(hold,Math.max(.02,avail-rel));end=t+hold;rel=Math.min(rel,Math.max(.008,avail-hold));}
      var v={source:x,env:env,start:t,finished:false};x.connect(env);env.connect(channels[ch].input);
      var g=env.gain;g.setValueAtTime(.0001,t);g.exponentialRampToValueAtTime(Math.max(.0001,amp),t+Math.min(attack,hold*.65));
      g.exponentialRampToValueAtTime(Math.max(.0001,amp*(legato?.94:kind==='piano'?.84:.70)),end);
      g.exponentialRampToValueAtTime(.0001,end+rel);
      voices.push(v);maxUsed=Math.max(maxUsed,voices.length);scheduled++;acousticVoices[kind]=(acousticVoices[kind]||0)+1;
      x.onended=function(){disposeVoice(v);};
      try{if(x.loop)x.start(t,item.offset);else x.start(t,item.offset,item.duration);x.stop(end+rel+.003);}catch(e){disposeVoice(v);}
    }
    function setup(){
      style=(theme==='original'?(chosenStyle||GAME[gameId]||'sunny'):theme);
      style=ALIAS[style]||style;if(!P[style])style=GAME[gameId]||'sunny';profile=P[style];
      seed=hash(gameId+'|'+style+'|'+variation);key=[0,2,3,5,7,9,10][seed%7];scale=profile.minor?MINOR:MAJOR;
      // 저역과 중역 공간을 분리하고 과한 잔향은 피합니다.
      ramp(wet.gain,profile.room,.25);ramp(delay.delayTime,Math.min(.5,60/profile.bpm*.75),.3);
    }
    function calcBeat(){return 60/(profile.bpm*clamp(tempo,.7,1.45));}
    function arrangeRetro(b,t,stepIndex){
      // 한 마디 8분음표 단위 예약: 긴 화음을 한꺼번에 생성하지 않아 탭 지연 시 복구가 쉽습니다.
      var section=Math.floor(b/8)%4, c=profile.chords[b%8], part=b%8, r=rnd(seed+b*67+section*379), i;
      var step=stepIndex, off=profile.groove==='swing'&&step%2?beat*.12:0, at=t+off;
      var target=(intensity==null?(section===1?2:1):clamp(intensity,0,2)), energy=clamp(target+(mood==='boss'?1:mood==='danger'?.5:0)+boosts*.16,0,3);
      var vol=section===3?.82:1, groove=profile.groove, rootMidi=36+key+degree(scale,c);
      if(rootMidi>48)rootMidi-=12;
      function note(deg,oct){return oct+key+degree(scale,deg);}
      if(step===0){
        var chord=[c,c+2,c+4];if(style==='casino'||style==='chill'||style==='zen')chord.push(c+6);
        for(i=0;i<chord.length;i++){
          var pitch=note(chord[i],48);while(pitch>65)pitch-=12;while(pitch<50)pitch+=12;
          voice(profile.comp,pitch,at+i*.015,beat*(profile.comp==='pad'?3.7:2.5),.077*vol*(energy===0?.8:1),'comp');
        }
      }
      var bassStep=(step===0||step===4||(energy>=1.5&&step===6)||(groove==='drive'&&step===2));
      if(bassStep){var bn=step===4?rootMidi+degree(scale,c+4)-degree(scale,c):step===6?rootMidi+12:rootMidi;voice(profile.bass,bn,at,beat*(step===0?1.25:.63),.16*(section===3?.78:1),'bass');}
      // 2마디 질문/응답. 강박은 코드 구성음, 약박은 짧은 인접 음; 끝마디는 다음 으뜸음으로 이어집니다.
      var motif=MOTIFS[(seed+(section===1?2:section===3?4:0)+(Math.floor(part/2)%2))%MOTIFS.length];
      if(section!==3||part%2===0||energy>=2){
        for(i=0;i<motif.length;i++)if(motif[i][0]===step){
          var md=motif[i][1], d=c+(md===0?0:md===1?2:md===2?4:6);
          if(step%2&&i>0&&part%2===0)d=c+(md===2?3:1);
          if(step===0&&part%2===1&&((seed>>>11)&1))d=c+(md===0?2:0);
          if(part===7&&step>=4)d=0;
          var leadPitch=note(d,60);while(leadPitch>79)leadPitch-=12;while(leadPitch<60)leadPitch+=12;
          voice(profile.lead,leadPitch,at,beat*motif[i][2]*.44,.112*vol*(energy===0?.76:1),'lead');
        }
      }
      if((section===1||section===2||energy>=2)&& (step===3||step===7)&&part%2===1){
        var cnt=note(c+(step===3?2:4),60);while(cnt>74)cnt-=12;
        voice('glass',cnt,at,beat*.34,.043,'counter');
      }
      if(groove==='brush'){
        if(energy>0&&(step===2||step===6))voice('brush',0,at,.19,.13,'drum');
        if(energy>=2&&step===0)voice('kick',0,at,.27,.14,'drum');
      }else{
        var kick=(groove==='drive'?(step%2===0):groove==='half'?(step===0||step===5):(step===0||step===4||((groove==='break'||groove==='pop')&&part%2&&step===5)));
        if(kick)voice('kick',0,at,.29,(groove==='lazy'||groove==='swing'?.18:.27)*(energy===0?.65:1),'drum');
        if(step===2||step===6)voice(groove==='lazy'||groove==='swing'?'rim':'snare',0,at,.15,(groove==='lazy'||groove==='swing'?.11:.17)*(.75+energy*.12),'drum');
        if(step%2===1||(energy>=2&&groove==='drive'))voice('hat',0,at,.09,.047*(step%2?1:.45)*(energy===0?.6:1),'drum');
      }
    }
    // 현대적인 2마디 멜로디. 긴 숨과 여백을 만들고, 화음 쪽으로 부드럽게 움직이는 음형.
    // 네 마디 문장: 질문의 상승, 숨을 고르는 길게 지속된 음, 응답, 여린 종지.
    // 세 가지 빠른 현악 동기와 세 가지 서정적인 피아노 동기를 따로 묶는다.
    var FLOW=[
      [
        [[0,0,2.9],[3,2,1.5],[5,4,2.7]],[[0,2,4.6],[6,0,1.8]],
        [[1,2,1.7],[3,4,1.8],[5,6,2.5]],[[0,4,3.6],[5,0,2.6]]
      ],
      [
        [[0,2,3.3],[4,4,2.65]],[[1,2,2.6],[4,0,3.5]],
        [[0,4,2.1],[3,6,1.4],[5,4,2.3]],[[0,2,5.7]]
      ],
      [
        [[1,2,2.7],[4,4,3.0]],[[0,0,5.6]],
        [[0,2,2.6],[3,4,1.8],[5,2,2.4]],[[0,0,5.2]]
      ],
      [
        [[0,2,2.15],[3,0,1.5],[5,4,2.4]],[[0,2,2.6],[3,4,2.6],[6,6,1.65]],
        [[0,4,2.8],[4,2,2.4],[7,4,.9]],[[0,2,2.5],[3,0,3.7]]
      ],
      [
        [[0,0,1.8],[2,2,1.7],[4,4,1.8],[6,6,1.4]],[[0,4,2.9],[3,2,1.8],[6,4,1.5]],
        [[0,2,1.75],[2,4,1.8],[5,6,2.5]],[[0,4,2.9],[4,0,3.0]]
      ],
      [
        [[0,4,2.35],[3,2,1.8],[5,0,2.4]],[[0,2,2.65],[4,4,3.15]],
        [[1,4,1.8],[3,6,2.3],[6,4,1.45]],[[0,2,3.1],[4,0,3.5]]
      ]
    ];
    // 3도와 7도를 중심으로 넓게 펼친 4음 화음; 단2도 9th는 피하고 루트를 베이스에 남긴다.
    function voicing(c){
      var ninth=degree(scale,c+8)-degree(scale,c+7), ds=[c+2,c+6,c+4,ninth>1?c+8:c+7], out=[];
      for(var i=0;i<ds.length;i++){
        var n=48+key+degree(scale,ds[i]);
        while(n<54)n+=12;while(n>68)n-=12;out.push(n);
      }
      out.sort(function(a,b){return a-b;});
      // 반음·전음으로 붙은 위 성부는 한 옥타브 벌려 뭉치지 않게 함.
      if(out[1]-out[0]<3)out[0]-=12;
      if(out[3]-out[2]<3)out[3]+=12;
      return out;
    }
    function contour(c,d,anchor){
      var midi=60+key+degree(scale,c+d);
      while(midi-anchor>6)midi-=12;while(anchor-midi>6)midi+=12;
      while(midi<57)midi+=12;while(midi>75)midi-=12;
      return midi;
    }
    // 떨어지는 블록 전용 오리지널 실내악: 4개의 네 마디 문장을 A–B–A'–C로 편곡.
    // [8분음표 위치, 화음에서의 온음계 도수, 길이(박)]. 길게 늘이는 기존 퍼즐 선율을 빠르게 돌리지 않고,
    // 악센트가 다른 짧은 피아노 주제와 바이올린 응답, 말끔한 피치카토 저음으로 새 리듬을 만듭니다.
    var FALL_PHRASES=[
      [ [[0,2,.40],[1,4,.32],[2,2,.88],[4,0,.43],[5,1,.33],[6,2,.86]],
        [[0,4,.38],[1,3,.32],[2,2,.82],[4,4,.33],[5,6,.34],[7,4,.42]],
        [[0,0,.41],[1,2,.34],[3,4,.46],[4,3,.40],[5,2,.34],[6,0,.83]],
        [[0,2,.82],[2,4,.36],[3,3,.32],[4,2,.40],[6,1,.33],[7,0,.44]] ],
      [ [[0,4,1.29],[3,6,.44],[4,4,.79],[6,2,.84]],
        [[0,2,.78],[2,3,.44],[3,4,.44],[4,6,1.22],[7,4,.42]],
        [[0,4,1.03],[2,2,.87],[4,1,.42],[5,2,.42],[6,3,.78]],
        [[0,6,.78],[2,4,.40],[3,2,.40],[4,4,1.60],[7,2,.45]] ],
      [ [[0,0,.40],[1,2,.36],[2,4,.92],[4,3,.39],[5,4,.36],[6,2,.88]],
        [[0,6,.38],[1,4,.34],[2,2,.82],[4,0,.40],[5,2,.34],[7,4,.43]],
        [[0,4,.39],[2,3,.36],[3,2,.38],[4,0,.42],[5,1,.34],[6,2,.86]],
        [[0,4,.82],[2,2,.36],[3,1,.34],[4,2,.42],[6,4,.35],[7,6,.42]] ],
      [ [[0,2,.76],[2,4,.34],[3,2,.36],[4,0,.88],[6,2,.75]],
        [[0,4,.80],[2,3,.38],[3,4,.40],[4,6,.81],[6,4,.76]],
        [[0,2,.70],[2,1,.36],[3,2,.42],[4,4,.78],[6,2,.78]],
        [[0,2,.40],[1,4,.34],[2,2,.76],[4,0,1.80]] ]
    ];
    function arrangeFall(b,t,st){
      var section=Math.floor(b/8)%4,part=b%8,rr=rnd(seed+b*113+st*19);
      var progression=section===1?[5,2,3,0,1,5,3,4]:section===3?[0,3,1,4,5,1,4,0]:profile.chords;
      var c=progression[part],root=36+key+degree(MAJOR,c);while(root<43)root+=12;while(root>53)root-=12;
      var fifth=degree(MAJOR,c+4)-degree(MAJOR,c),chord=voicing(c);
      var energy=clamp((intensity==null?(section===1?2:1):clamp(intensity,0,2))+(mood==='boss'?1:mood==='danger'?.5:0)+boosts*.16,0,3);
      var vol=(section===3?.92:1)*1.18,at=t+(st%2?beat*.015:0);
      function play(k,n,len,amp,ch,offset){acousticVoice(k,n,at+(offset||0),beat*len,amp*vol*(.92+rr()*.12),ch);}
      // 첼로 피치카토가 네 박을 명확하게 표시, 피아노 저음은 1·3박을 가볍게 강조합니다.
      if(st%2===0){
        var bn=st===0?root:st===2?root+fifth:st===4?root:root+(part%2===1?fifth:12);
        play('celloPizz',bn,.46,st===0?.123:st===4?.106:.086,'bass',0);
        if(st===0||st===4)play('piano',bn>50?bn-12:bn,.52,st===0?.095:.080,'bass',.014);
      }else{
        var seq=section===1?[1,3,2,1]:section===2?[2,0,3,1]:[0,2,1,3];
        var n=seq[(st-1)/2];play('piano',chord[n],.42,st===3||st===7?.078:.064,'comp',0);
        if(st===3||st===7)play('violinPizz',contour(c,st===3?2:4,70),.38,.049,'counter',.014);
        if(section===1&&st===5)play('piano',chord[(n+1)%4],.31,.047,'comp',.022);
      }
      // A 피아노 주제, B 현악 응답, A' 두 악기 교대. C는 쉼표 뒤 장조 으뜸화음으로 돌아옵니다.
      var phrase=FALL_PHRASES[section][(part%4+(part>=4&&section!==3?((seed>>>8)&1):0))%4];
      var anchor=70+((seed>>>12)%3)+(section===1?1:0),leadKind=section===1||(section===2&&part%2===1)?'violin':'piano';
      for(var j=0;j<phrase.length;j++)if(phrase[j][0]===st){
        var d=phrase[j][1];if(section===3&&part===7&&st>=4)d=0;
        var pitch=contour(c,d,anchor);play(leadKind,pitch,phrase[j][2],(leadKind==='piano'?.116:.110)*(st===0||st===4?1:.92),'lead',leadKind==='violin'?.012:0);
        if(section===2&&part%2===0&&st===6)play('violin',contour(c,0,66),.85,.044,'counter',.026);
      }
      if((st===2||st===6)&&(section!==3||part%2===0))play('wood',60,.23,.032,'drum',.010);
      if(energy>=2&&st===7&&part%2===1&&section!==3)play('celloPizz',root+fifth,.36,.045,'counter',.008);
    }
    // Eight-bar phrases with four contrasting sections. The default is an original
    // electronic score; manually selected chamber/chill/retro stations stay unchanged.
    // Entries are [eighth, relative scale degree, duration in beats]; negative degrees
    // are intentional passing tones. Melody rests leave holes for sound effects.
    var GESTURES=[
      [[[1,2,.80],[4,4,.54],[6,3,.53]],[[0,2,1.22],[5,0,.74]],[[1,1,.51],[3,2,.63],[6,4,.74]],[[0,3,.77],[3,2,1.28]]],
      [[[0,4,.71],[3,2,.84]],[[1,0,1.23],[6,1,.62]],[[0,2,.70],[4,4,.49],[5,5,.55]],[[2,4,1.48]]],
      [[[1,0,.66],[3,2,.47],[5,4,.76]],[[0,4,1.01],[4,3,.52],[7,1,.35]],[[1,2,1.31],[5,4,.73]],[[0,5,.85],[3,4,1.38]]],
      [[[0,2,1.33],[5,4,.66]],[[2,1,.88],[6,0,.53]],[[0,4,.85],[3,2,.92]],[[1,0,1.66]]],
      [[[2,4,.64],[4,2,.67],[7,0,.38]],[[1,1,.72],[3,2,1.13]],[[2,3,.62],[5,4,.80]],[[0,2,1.12],[5,0,.79]]]
    ];
    function organicScene(){
      if(gameId==='fall')return 'lift';
      if(gameId==='survivor')return 'nocturne';
      if(style==='zen'||style==='chill'||style==='casino')return 'pocket';
      if(style==='sport'||style==='drive'||style==='modern')return 'motor';
      if(style==='space'||style==='action')return 'broken';
      if(style==='puzzle')return 'lilt';
      return 'bounce';
    }
    function arrangeOrganic(b,t,st){
      var scene=organicScene(),busy=scene==='lift'||scene==='motor',deep=scene==='nocturne'||scene==='broken',calm=scene==='pocket'||scene==='lilt';
      var sec=Math.floor(b/8)%4,part=b%8,group=Math.floor(part/2),energy=clamp((intensity==null?1:intensity)+(mood==='boss'?.8:mood==='danger'?.4:0)+boosts*.15,0,3);
      var rr=rnd(seed+b*1301+st*199),r=rr(),odd=st%2===1,air=sec===3&&part<2,end=part===7&&st>=6;
      var pocket=calm?.062:deep?.035:busy?.019:.046,at=t+(odd?pocket*beat:0);
      var chordSet=sec===1?(profile.minor?[5,3,0,0,2,6,3,4]:[5,3,0,2,1,5,3,4]):sec===3?[0,3,5,2,1,3,4,0]:profile.chords;
      var c=chordSet[part],bright=[0,2,4,5,7,9,11],dorian=[0,2,3,5,7,9,10];
      scale=profile.minor?(scene==='nocturne'?MINOR:dorian):bright;
      var rootNote=36+key+degree(scale,c);while(rootNote>47)rootNote-=12;while(rootNote<35)rootNote+=12;
      var fifth=degree(scale,c+4)-degree(scale,c),chord=voicing(c);
      function n(type,pitch,len,amp,ch,offset){voice(type,pitch,at+(offset||0),beat*len,amp*(.965+rr()*.07),ch);}
      function drum(type,amp,delay,len){voice(type,0,at+(delay||0),len||.20,amp*(.95+.08*rr()),'drum');}
      // Organic pulse: fingered bass, hand-laid backbeat; shortened at phrase turnarounds.
      var kick=busy?(!odd&&!(air&&st===2)):(deep?(st===0||st===3&&part%2===1||st===5&&part%2===0):(st===0||st===4&&part%2===0||st===5&&part%2===1));
      if(kick&&!end)drum('kick',busy?.49:deep?.54:.40,0,.29);
      var back=scene==='nocturne'?st===4:st===2||st===6;
      if(back&&!air){
        drum('palm',calm?.29:.47,.009+rr()*.007,.21);
        if(!calm)drum('snare',deep?.15:.12,.004,.14);
        else if(part%2===1)drum('rim',.065,.010,.08);
      }
      if(!end&&(odd||(!calm&&sec===1&&!air)))drum('seedShaker',(odd?.20:.09)*(st===3?.63:1)*(air?.60:1),.004+rr()*.006,.16);
      if((sec===1||sec===2)&&!end&&(st===7&&part%2===1||st===3&&energy>1.8))drum('brush',.072,beat*.245,.09);
      if((part===3||part===7)&&st===6&&!air){drum('palm',.16,beat*.26,.13);if(part===7&&sec!==3)drum('seedShaker',.13,beat*.69,.12);}
      var bassNotes=busy?(part%2?[[0,0,.67],[3,0,.41],[4,4,.64],[7,7,.32]]:[[0,0,.69],[2,0,.40],[5,4,.65],[7,6,.34]]):
        deep?(part%2?[[0,0,1.13],[3,0,.52],[6,4,.55]]:[[0,0,1.38],[4,4,.92],[7,0,.33]]):
        part%2?[[0,0,1.02],[3,4,.60],[6,2,.69]]:[[0,0,1.36],[4,4,.79],[7,6,.38]];
      for(var z=0;z<bassNotes.length;z++)if(bassNotes[z][0]===st&&!(air&&st>4)){
        var bd=bassNotes[z][1],bp=rootNote+(bd===4?fifth:bd===7?12:degree(scale,c+bd)-degree(scale,c));
        if(bd===6&&st===7){var nx=36+key+degree(scale,chordSet[(part+1)%8]);while(nx>47)nx-=12;bp=nx+(nx>rootNote?-2:2);}
        n('fingerBass',bp,bassNotes[z][2],calm?.237:.285,'bass',kick?.017:.004);
      }
      // Expressive electric keys: soft, asymmetrically strummed voicings, sometimes only a dyad.
      var comp=busy?(st===1||st===5||st===7&&part%2===1):deep?(st===1||st===5&&part%2===1):(st===0||st===5||st===3&&part%2===1);
      if(comp&&!end){
        var len=air?1.60:busy?(st===1?.59:.36):deep?1.50:(st===0?1.48:.72);
        for(var j=0;j<(st===7?2:3);j++){var ci=st===5?[1,2,3][j]:[0,1,2][j];n('rhodes',chord[ci],len,.096*(j===2?.80:1),'comp',.009+j*.011+rr()*.004);}
      }
      // A slow two-note floor, not a continuous string section.
      if(st===0&&(part%2===0||sec===1)&&(!busy||sec!==0||part===0)){
        n('air',chord[0],Math.min(3.6,air?3.5:deep?3.1:2.6),deep?.098:.056,'bed',.054);
        if(sec===1||air)n('silk',chord[2],2.65,.055,'bed',.093);
      }
      // New lead: changing calls and answers. Dark games use lower register and
      // sparser openings; faster titles use muted-string accents, not square leads.
      var m=(seed%5+(part>=4?1:0)+[0,2,0,3][sec])%5, phrase=GESTURES[m][(part+(sec===2?2:0))%4];
      var anchor=(scene==='nocturne'?60:calm?67:busy?70:66)+((seed>>>13)%4);
      for(var k=0;k<phrase.length;k++)if(phrase[k][0]===st){
        if((air||scene==='nocturne'&&sec===0)&&part%2===1&&k>0)continue;
        var degreeNow=phrase[k][1];if(sec===3&&part===7&&st>=3)degreeNow=0;
        var pitch=contour(c,degreeNow,anchor),mel=sec===1&&deep?'reed':calm&&sec!==2?'rhodes':'mutedString';
        n(mel,pitch,phrase[k][2],(calm?.145:deep?.170:.188)*(k===0?1:.87),'lead',.008+rr()*.010);
      }
      if(!air&&(sec===1||sec===2)&&group%2===1&&st===7&&!end)
        n('mutedString',contour(c,2+(part%2)*2,anchor-4),.48,.067,'counter',beat*.17);
    }
    function wantedBank(){return theme==='original'?'organic':style==='retro'?'retro':'acoustic';}
    function arrange(b,t,stepIndex){
      if(theme==='original'){arrangeOrganic(b,t,stepIndex);return;}
      if(style==='retro'){arrangeRetro(b,t,stepIndex);return;}
      if(style==='fall'){arrangeFall(b,t,stepIndex);return;}
      var section=Math.floor(b/8)%4,part=b%8,st=stepIndex;
      // B로 넘어가면 장·단조의 가까운 조성에서 새로운 문장, C에서 딸림→으뜸 종지.
      var contrast=profile.minor?[2,6,3,0,5,3,1,4]:[5,2,3,0,5,2,1,4];
      var ending=profile.minor?[0,5,3,4,0,3,4,0]:[0,3,1,4,0,3,4,0];
      var c=(section===1?contrast:section===3?ending:profile.chords)[part];
      scale=profile.minor?(c===4?HARMONIC_MINOR:MINOR):MAJOR;
      var groove=profile.groove,busy=groove==='drive'||groove==='break'||style==='sport',gentle=style==='zen'||style==='chill'||style==='puzzle';
      var lift=groove==='lift',light=groove==='light';
      var energy=clamp((intensity==null?(section===1?2:1):clamp(intensity,0,2))+(mood==='boss'?1:mood==='danger'?.5:0)+boosts*.16,0,3);
      var rubato=(st%2?.035:0)+(groove==='swing'&&st%2?.08:0),at=t+beat*rubato,vol=section===3?.78:1;
      var chord=voicing(c),root=36+key+degree(scale,c);while(root<43)root+=12;while(root>53)root-=12;
      var fifth=degree(scale,c+4)-degree(scale,c), phrase=part%4, rr=rnd(seed+b*83+st*17);
      function play(k,n,len,a,ch,offset){acousticVoice(k,n,at+(offset||0),beat*len,a*vol*(.92+rr()*.13),ch);}
      // 피아노 왼손: 근음과 5도, 오른손은 펼친 3도/7도/9도. 강박의 미세한 아르페지오와 여린 끝음.
      if(st===0||st===4&&(!gentle||section!==3)){
        var bass=st===0?root:root+fifth;
        play('piano',bass-((bass>50)?12:0),st===0?1.8:1.35,gentle?.13:.11,'bass',0);
        if(st===0){
          play('piano',chord[0],1.55,.072,'comp',.018);
          if(!gentle||section===1)play('piano',chord[2],1.7,.061,'comp',.052);
        }
      }
      var seq=section===0?[0,1,2,3,1,2,3,1]:section===1?[1,3,2,1,3,2,1,2]:section===2?[0,2,1,3,2,3,1,2]:[0,2,1,2,0,1,2,1];
      if(st===1||st===3||st===5||st===7||(!gentle&&st===2)||(busy&&st===6)||(lift&&(st===2||st===6))){
        if(!(gentle&&section===3&&st===7&&part%2===1)){
          play('piano',chord[seq[st]],st===7?.9:.76,(st===3||st===5?.066:.053)+(busy?.009:0),'comp',.012);
          if(busy&&section!==3&&energy>=1.5&&(st===3||st===7))play('piano',chord[(seq[st]+1)%4]+12,.31,.039,'counter',beat*.23);
        }
      }
      // 첼로가 프레이즈의 저음을 낸다. 액션은 짧은 보잉/피치카토, 퍼즐은 길게 숨 쉬는 독주.
      if(st===0||(!gentle&&st===4)){
        var cell=root+(st===4?fifth:0),cKind=(busy&&section===1)||style==='brain'||style==='sport'?'celloPizz':'cello';
        play(cKind,cell,st===0?(gentle?3.70:1.72):1.55,gentle?.083:.10,'bass',.035);
      }
      if(busy&&energy>=2&&st===6)play('celloPizz',root+12,.56,.060,'bass',.008);
      // 정적 퍼즐에는 가볍게 움직이는 실내악 박자를 더하지만 기억·전략 게임은 조용한 음량을 유지.
      if((lift||light||groove==='swing')&&(st===2||st===6)&&(lift||st===6||part%2===0))
        play('celloPizz',root+(st===6?fifth:0),.46,lift?.050:light?.038:.048,'counter',.012);
      // 2마디 질문과 응답, 전반은 주선율을 피아노/바이올린이 번갈아 부르고 B는 실내악 합주.
      var phraseIndex=(seed%3+Math.floor(part/4)+section)%3+(busy?3:0),motif=FLOW[phraseIndex][phrase],leadKind=profile.lead;
      var phraseGain=[.82,.96,1.07,.76][phrase];
      if(section===1||section===2&&part%2===1)leadKind='violin';
      if(section===3&&gentle)leadKind='piano';
      var anchor=67+((seed>>>10)%4)+(section===1?2:0);
      if(section!==3||part%2===0||energy>=2){
        for(var m=0;m<motif.length;m++)if(motif[m][0]===st){
          var d=motif[m][1];
          var pitch=part===7&&st>=4?contour(0,0,anchor):contour(c,d,anchor);
          var len=motif[m][2]*.51;
          play(leadKind,pitch,len,(leadKind==='piano'?.106:busy?.108:.099)*phraseGain,'lead',leadKind==='violin'?.018:0);
        }
      }
      // 피치카토 음은 피아노와 겹치지 않는 사이사이에, 부드러운 대선율은 B/A'에서 한정.
      if((busy||style==='sunny'||style==='brain')&&(st===2||st===6)&&part%2===0&&section!==3){
        play('violinPizz',contour(c,st===2?2:4,69),.56,.050,'counter',.018);
        if(energy>=2&&st===6)play('celloPizz',root+fifth,.57,.046,'counter',.028);
      }else if((section===1||section===2)&&(st===2||st===6)&&part%2===1&&energy>=1){
        play('violin',contour(c,st===2?2:4,65),1.40,.040,'counter',.022);
      }
      // 나무 타악 한두 번으로 박자만 받쳐 준다. 전자 킥/스네어/하이햇은 명시적 retro 전용.
      if((busy||style==='brain'||style==='sunny')&&(st===2||st===6)&&(section!==3||part%2===0))play('wood',60,.37,busy?.044:.023,'drum',.012);
      if(busy&&energy>=2&&st===7&&part%2===1)play('wood',60,.20,.027,'drum',beat*.19);
    }
    var step=0;
    function tick(){
      if(!enabled||dead||paused||!samples||ctx.state==='suspended'||ctx.state==='closed')return;
      var now=ctx.currentTime;
      if(nextTime<now-.10){late++;nextTime=now+.05;}
      var guard=0;
      try{while(nextTime<now+.17&&guard++<8){
        if(step===0){if(stylePending){stylePending=false;setup();if(sampleMode!==wantedBank()){cancelVoices(ctx.currentTime);cancelPending();samples=null;sampleMode=null;stopTimer();activate();return;}}beat=calcBeat();}
        arrange(bar,nextTime,step);
        nextTime+=beat/2;step++;
        if(step===8){step=0;bar=(bar+1)%32;if(boosts>0)boosts=Math.max(0,boosts-.25);}
      }}catch(e){error=e;api.stop(.04);}
    }
    function resetClock(){bar=0;step=0;beat=calcBeat();nextTime=ctx.currentTime+.065;}
    function startTimer(){if(!timer)timer=global.setInterval(tick,30);}
    function stopTimer(){if(timer){global.clearInterval(timer);timer=null;}}
    function cancelPending(){if(cancelPreparation){cancelPreparation();cancelPreparation=null;}preparing=false;}
    function activate(){
      if(!enabled||dead||paused||master<=0)return;
      var wanted=wantedBank();
      if(sampleMode&&sampleMode!==wanted){cancelPending();samples=null;sampleMode=null;stopTimer();}
      if(samples){startTimer();tick();return;}
      if(preparing)return;preparing=true;sampleMode=wanted;
      var request=wanted==='acoustic'?requestAcoustic:requestBank;
      var cancel=request(ctx,function(value){
        preparing=false;cancelPreparation=null;samples=value;
        if(!enabled||dead||paused||master<=0)return;
        resetClock();startTimer();tick();
      },function(e){preparing=false;cancelPreparation=null;sampleMode=null;error=e;api.stop(.04);});
      if(preparing)cancelPreparation=cancel;
    }
    function hide(){if(enabled)api.pause(true);else cancelPending();}
    if(doc&&global.addEventListener)global.addEventListener('pagehide',hide);
    var api={
      play:function(id,themeKey,opts){
        if(dead)return false;error=null;
        id=id||'hub';themeKey=themeKey||'original';if(!/^(original|retro|modern|chill)$/.test(themeKey))themeKey='original';
        opts=opts||{};var newStyle=opts.style||null;
        if(enabled&&id===gameId&&themeKey===theme&&newStyle===chosenStyle&&!opts.restart){api.pause(false);return true;}
        if(opts.restart){mood=null;intensity=null;tempo=1;duck=1;boosts=0;ramp(duckNode.gain,1,.05);}
        generation++;cancelVoices(ctx.currentTime);gameId=id;theme=themeKey;chosenStyle=newStyle;stylePending=false;variation=0;boosts=0;enabled=true;paused=false;setup();resetClock();ramp(root.gain,.85,.18);ramp(pauseNode.gain,1,.15);activate();return true;
      },
      stop:function(fade){if(!enabled)return;enabled=false;paused=false;cancelPending();stopTimer();ramp(root.gain,0,fade==null?.18:Math.max(.04,fade));cancelVoices(ctx.currentTime+Math.min(.3,Math.max(.01,fade||.10)));},
      pause:function(p){p=!!p;if(!enabled||p===paused)return;paused=p;if(p){ramp(pauseNode.gain,0,.12);cancelVoices(ctx.currentTime+.03);cancelPending();stopTimer();}else{nextTime=ctx.currentTime+.055;step=0;ramp(pauseNode.gain,1,.18);activate();}},
      setLevel:function(v){master=clamp(isFinite(v)?v:0,0,1.5);ramp(levelNode.gain,master,.08);if(!samples){if(master<=0)cancelPending();else activate();}},
      setMood:function(m){mood=(m==='boss'||m==='danger')?m:null;},
      setIntensity:function(n){intensity=n==null?null:clamp(Number(n)||0,0,2);},
      setTempo:function(x){tempo=clamp(Number(x)||1,.7,1.45);},
      levelUp:function(){boosts=Math.min(3,boosts+1);},
      setStyle:function(s){chosenStyle=s||null;if(enabled&&theme==='original'){stylePending=true;}},
      next:function(){if(!enabled)return;variation=(variation+1)%4;stylePending=false;cancelVoices(ctx.currentTime);setup();resetClock();activate();},
      prev:function(){if(!enabled)return;variation=(variation+3)%4;stylePending=false;cancelVoices(ctx.currentTime);setup();resetClock();activate();},
      info:function(){return {title:(theme==='original'?(TITLES[gameId]||profile.title):profile.title+' / '+(TITLES[gameId]||gameId))+' · '+(variation+1)+'악장',style:style,description:theme==='original'?'너와 아케이드 오리지널 · 손타악과 일렉트릭 베이스의 32마디 그루브':style==='retro'?'너와 아케이드 · 레트로 합성 음악':'너와 아케이드 오리지널 · 피아노와 현악 32마디 편곡',credit:theme==='original'||style==='retro'||samples&&!samples.acoustic?'너와 아케이드 · 자체 합성':'너와 아케이드 · Versilian Studios CC0 단음 악기',theme:theme,gameId:gameId};},
      playing:function(){return enabled;},
      duck:function(to,dur){duck=clamp(Number(to)||0,0,1);var t=ctx.currentTime;ramp(duckNode.gain,duck,.025);if(dur>0){duckNode.gain.setTargetAtTime(1,t+dur,.09);duck=1;}},
      inspect:function(){return {playing:enabled,paused:paused,id:gameId,theme:theme,style:style,bpm:60/calcBeat(),bar:bar,step:step,voices:voices.length,maxVoices:maxVoices,peakVoices:maxUsed,preparing:preparing,bankReady:!!samples,bankKind:samples?(samples.acoustic?'acoustic':sampleMode==='organic'?'organic':sampleMode==='retro'?'retro':'felt-fallback'):null,acousticVoices:acousticVoices,organicVoices:organicUsage,scene:theme==='original'?organicScene():null,scheduled:scheduled,skipped:skipped,late:late,variation:variation,level:master,mood:mood,intensity:intensity,error:error?String(error.message||error):null};},
      destroy:function(){if(dead)return;api.stop(.04);dead=true;cancelPending();if(doc&&global.removeEventListener)global.removeEventListener('pagehide',hide);stopTimer();cancelVoices(ctx.currentTime);try{[root,room,delay,feedback,roomTone,wet,levelNode,duckNode,pauseNode,comp].forEach(function(n){n.disconnect();});for(var k in channels){if(Object.prototype.hasOwnProperty.call(channels,k)){var ch=channels[k];ch.input.disconnect();ch.send.disconnect();if(ch.pan)ch.pan.disconnect();}}}catch(e){}}
    };
    return api;
  }
  global.NeowaScore={create:create,profiles:P,games:GAME,installAcousticBank:installAcousticBank};
})(typeof window!=='undefined'?window:self);
