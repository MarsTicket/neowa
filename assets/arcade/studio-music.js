/* 너와 아케이드 오리지널 스코어. 외부 음원·샘플 없음.
   8마디 화성 × A–B–A'–C(32마디), 게임별 조성과 모티프,
   직접 합성한 음색, 예약 재생·자원 정리 및 작게 들리는 반주를 위한 믹스. */
(function (global) {
  'use strict';
  var TAU = Math.PI * 2;
  function clamp(x, a, b) { return Math.min(b, Math.max(a, x)); }
  function hash(s) { var h = 2166136261; for (var i=0;i<s.length;i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; } return h; }
  function rnd(seed) { var n=seed>>>0; return function(){ n=(1664525*n+1013904223)>>>0; return n/4294967296; }; }
  var MAJOR=[0,2,4,5,7,9,11], MINOR=[0,2,3,5,7,8,10];
  // 각 프로필: 속도, 조성, 8마디 화성, 리듬, 악기, 공간, 곡의 성격.
  var P = {
    space:  { bpm:104, minor:1, chords:[0,5,2,6,0,3,5,6], groove:'half', lead:'glass', comp:'pad', bass:'round', room:.30, title:'먼 별의 파도' },
    drive:  { bpm:126, minor:1, chords:[0,5,2,6,0,5,3,6], groove:'drive', lead:'analog', comp:'soft', bass:'round', room:.13, title:'달리는 수평선' },
    action: { bpm:115, minor:1, chords:[0,3,5,6,0,2,5,4], groove:'break', lead:'pulse', comp:'soft', bass:'round', room:.12, title:'도전의 불빛' },
    sunny:  { bpm:103, minor:0, chords:[0,4,5,3,0,2,3,4], groove:'pop', lead:'plucky', comp:'soft', bass:'round', room:.17, title:'맑은 바람' },
    puzzle: { bpm:88, minor:0, chords:[0,2,5,3,0,5,1,4], groove:'lazy', lead:'keys', comp:'soft', bass:'round', room:.22, title:'차분한 조각들' },
    zen:    { bpm:72, minor:0, chords:[0,3,5,2,3,0,1,4], groove:'brush', lead:'glass', comp:'pad', bass:'round', room:.33, title:'고요한 정원' },
    casino: { bpm:96, minor:0, chords:[1,4,0,5,1,4,2,0], groove:'swing', lead:'keys', comp:'soft', bass:'wood', room:.16, title:'느긋한 한 수' },
    brain:  { bpm:111, minor:0, chords:[0,5,3,4,0,2,1,4], groove:'pop', lead:'plucky', comp:'soft', bass:'wood', room:.12, title:'반짝이는 아이디어' },
    sport:  { bpm:123, minor:0, chords:[0,3,5,4,0,2,3,4], groove:'drive', lead:'analog', comp:'soft', bass:'round', room:.10, title:'경기의 열기' },
    retro:  { bpm:108, minor:0, chords:[0,5,3,4,0,2,3,4], groove:'break', lead:'pulse', comp:'keys', bass:'round', room:.13, title:'작은 픽셀 여행' },
    modern: { bpm:116, minor:1, chords:[0,6,5,6,0,3,5,4], groove:'drive', lead:'analog', comp:'pad', bass:'round', room:.18, title:'도시의 잔광' },
    chill:  { bpm:80, minor:0, chords:[0,2,5,3,1,5,3,4], groove:'lazy', lead:'keys', comp:'soft', bass:'wood', room:.30, title:'저녁 산책' }
  };
  // 43게임과 홈. 같은 음악 장르라도 게임 ID로 키/모티프와 변주가 고정됩니다.
  var GAME = {
    hub:'chill', shooting:'space', snake:'sunny', breakout:'retro', runner:'drive', tower:'sunny',
    orbit:'space', dodge:'action', blocks:'puzzle', sudoku:'zen', cave:'space',
    ring:'brain', archery:'zen', lanes:'drive', rocks:'space', hockey:'sport',
    keeper:'sport', whack:'brain', racer:'drive', survivor:'action', artillery:'action',
    pinball:'retro', slide:'puzzle', sequence:'zen', pipes:'puzzle', bubbles:'sunny',
    flood:'puzzle', pairs:'chill', dots:'zen', gomoku:'zen', reversi:'casino',
    solitaire:'casino', baseball:'casino', reaction:'brain', math:'brain', stroop:'brain',
    aim:'action', oddcolor:'chill', schulte:'puzzle', baduk:'zen', fall:'retro',
    marble:'sunny', flow:'chill', colorroll:'sunny'
  };
  var TITLES={hub:'저녁의 아케이드',shooting:'별빛 항로',snake:'비단길 산책',breakout:'빛나는 벽돌',runner:'옥상 너머',tower:'구름 위의 건축가',orbit:'작은 행성의 노래',dodge:'파도를 가르며',blocks:'나무 조각의 춤',sudoku:'생각의 여백',cave:'물방울 메아리',ring:'빛나는 순간',archery:'바람의 선율',lanes:'새벽 고속도로',rocks:'소행성 노을',hockey:'얼음 위의 질주',keeper:'골문 앞의 심장',whack:'정원 속 작은 발자국',racer:'장난감 서킷',survivor:'새벽을 기다리는 밤',artillery:'언덕 위의 긴장',pinball:'별사탕 기계',slide:'작은 숫자 여행',sequence:'반짝이는 연못',pipes:'분수의 흐름',bubbles:'물빛 거품',flood:'물감의 산책',pairs:'조각난 기억',dots:'꽃길의 모서리',gomoku:'검은 돌 흰 돌',reversi:'뒤집힌 오후',solitaire:'펠트 탁자의 밤',baseball:'숫자의 홈런',reaction:'순간의 반짝임',math:'계산의 발걸음',stroop:'색과 말의 춤',aim:'조준의 리듬',oddcolor:'작은 차이',schulte:'숫자 별자리',baduk:'한 수의 여백',fall:'별빛 기중기',marble:'구슬이 구르는 길',flow:'실타래 산책',colorroll:'색칠 여행'};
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
  function bank(ctx) {
    var out={}, sr=ctx.sampleRate;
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
      for(i=0;i<N;i++){a=TAU*32*i/N;v=0;for(j=0;j<h.length;j++)v+=h[j]*Math.sin(a*(j+1)+(j%2?-.28:.12)*j);data[i]=v;peak=Math.max(peak,Math.abs(v));}
      for(i=0;i<N;i++)data[i]*=.84/peak;
      out[type]={buf:buf,base:sr*32/N};
    }
    var noise=rnd(150418), dur={kick:.31,snare:.23,hat:.12,brush:.24,rim:.10}, prev,lp,phase,t,e;
    for(type in dur)if(Object.prototype.hasOwnProperty.call(dur,type)){
      var length=Math.round(sr*dur[type]);b=ctx.createBuffer(1,length,sr);data=b.getChannelData(0);prev=lp=phase=0;
      for(i=0;i<length;i++){t=i/sr;v=noise()*2-1;lp+=.25*(v-lp);
        if(type==='kick'){phase+=TAU*(52+130*Math.exp(-t*59))/sr; e=Math.exp(-t*17);a=Math.sin(phase)*.81*e+.11*(v-lp)*Math.exp(-t*120);}
        else if(type==='snare')a=(v*.46+lp*.26)*Math.exp(-t*28)+Math.sin(TAU*183*t)*.30*Math.exp(-t*42);
        else if(type==='hat')a=(v-prev)*.25*Math.exp(-t*51);
        else if(type==='brush')a=(v-lp)*.23*Math.exp(-t*24);
        else a=(Math.sin(TAU*940*t)*.48+Math.sin(TAU*1537*t)*.18+v*.13)*Math.exp(-t*48);
        data[i]=a*Math.min(1,t*1300)*Math.min(1,(length-i)/100);prev=v;
      }
      out[type]={buf:b,drum:true};
    }
    return out;
  }
  var banks=typeof WeakMap!=='undefined'?new WeakMap():null;
  function cached(ctx){var b=banks&&banks.get(ctx);if(!b){b=bank(ctx);if(banks)banks.set(ctx,b);}return b;}
  function create(ctx,output){
    if(!ctx||!output)throw new Error('NeowaScore.create(ctx, output)');
    var samples=null, enabled=false, paused=false, timer=null, dead=false, error=null, voices=[], maxVoices=48, maxUsed=0, scheduled=0, skipped=0;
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
    room.connect(roomTone);roomTone.type='lowpass';roomTone.frequency.value=1900;roomTone.connect(delay);delay.delayTime.value=.21;delay.connect(wet);wet.connect(comp);delay.connect(feedback);feedback.gain.value=.20;feedback.connect(roomTone);
    comp.connect(duckNode);duckNode.connect(pauseNode);pauseNode.connect(levelNode);levelNode.connect(root);root.connect(output);
    root.gain.value=0;levelNode.gain.value=1;duckNode.gain.value=1;pauseNode.gain.value=1;wet.gain.value=.2;
    makeChannel('lead',-.11,.65,.26);makeChannel('comp',.18,.48,.30);makeChannel('bass',0,.65,.02);makeChannel('drum',0,.62,.05);makeChannel('counter',-.30,.46,.34);
    function ramp(param,to,sec){var t=ctx.currentTime;try{if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(t);else{param.cancelScheduledValues(t);param.setValueAtTime(param.value,t);}param.linearRampToValueAtTime(to,t+Math.max(.006,sec));}catch(e){param.value=to;}}
    function disposeVoice(v){if(v.finished)return;v.finished=true;try{v.source.disconnect();v.env.disconnect();}catch(e){}var i=voices.indexOf(v);if(i>=0)voices.splice(i,1);}
    function cancelVoices(at){voices.slice().forEach(function(v){try{if(v.start>at){v.source.stop(at);}else{v.env.gain.cancelScheduledValues(at);v.env.gain.setTargetAtTime(.0001,at,.020);v.source.stop(at+.10);}}catch(e){disposeVoice(v);}});}
    function voice(type,midi,t,len,amp,ch){
      if(voices.length>=maxVoices){skipped++;return;}
      if(!samples)samples=cached(ctx);var item=samples[type];if(!item)return;
      var x=ctx.createBufferSource(),env=ctx.createGain();x.buffer=item.buf;
      var now=ctx.currentTime;t=Math.max(t,now+.006);var v={source:x,env:env,start:t,finished:false};
      x.connect(env);env.connect(channels[ch].input);
      var g=env.gain, a=item.drum? .002:type==='pad'?.10:type==='glass'?.025:.012, rel=item.drum?.02:type==='pad'?.20:.09;
      var end=t+len; amp=Math.max(.0001,amp);
      g.setValueAtTime(.0001,t);g.exponentialRampToValueAtTime(amp,t+a);
      if(item.drum){g.setValueAtTime(amp,Math.max(t+a+.001,end));}
      else{
        var sustain=type==='pad'?.75:type==='round'?.68:type==='analog'?.57:type==='pulse'?.55:type==='soft'?.42:type==='glass'?.22:.28;
        g.exponentialRampToValueAtTime(Math.max(.0001,amp*sustain),Math.max(t+a+.003,end));
        x.loop=true;x.playbackRate.value=(440*Math.pow(2,(midi-69)/12))/item.base;
      }
      g.exponentialRampToValueAtTime(.0001,Math.max(t+a+.005,end)+rel);
      voices.push(v);maxUsed=Math.max(maxUsed,voices.length);scheduled++;
      x.onended=function(){disposeVoice(v);};
      try{x.start(t);if(!item.drum)x.stop(Math.max(t+a+.008,end)+rel+.025);}catch(e){disposeVoice(v);}
    }
    function setup(){
      style=(theme==='original'?(chosenStyle||GAME[gameId]||'sunny'):theme);
      style=ALIAS[style]||style;if(!P[style])style=GAME[gameId]||'sunny';profile=P[style];
      seed=hash(gameId+'|'+style+'|'+variation);key=[0,2,3,5,7,9,10][seed%7];scale=profile.minor?MINOR:MAJOR;
      // 저역과 중역 공간을 분리하고 과한 잔향은 피합니다.
      ramp(wet.gain,profile.room,.25);ramp(delay.delayTime,Math.min(.5,60/profile.bpm*.75),.3);
    }
    function calcBeat(){return 60/(profile.bpm*clamp(tempo,.7,1.45));}
    function arrange(b,t,stepIndex){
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
    var step=0;
    function tick(){
      if(!enabled||dead||paused||ctx.state==='suspended'||ctx.state==='closed')return;
      var now=ctx.currentTime;
      if(nextTime<now-.10){late++;nextTime=now+.05;}
      var guard=0;
      try{while(nextTime<now+.17&&guard++<8){
        if(step===0){if(stylePending){stylePending=false;setup();}beat=calcBeat();}
        arrange(bar,nextTime,step);
        nextTime+=beat/2;step++;
        if(step===8){step=0;bar=(bar+1)%32;if(boosts>0)boosts=Math.max(0,boosts-.25);}
      }}catch(e){error=e;api.stop(.04);}
    }
    function resetClock(){bar=0;step=0;beat=calcBeat();nextTime=ctx.currentTime+.065;}
    function startTimer(){if(!timer)timer=global.setInterval(tick,30);}
    function stopTimer(){if(timer){global.clearInterval(timer);timer=null;}}
    var api={
      play:function(id,themeKey,opts){
        if(dead)return false;error=null;
        id=id||'hub';themeKey=themeKey||'original';if(!/^(original|retro|modern|chill)$/.test(themeKey))themeKey='original';
        opts=opts||{};var newStyle=opts.style||null;
        if(enabled&&id===gameId&&themeKey===theme&&newStyle===chosenStyle&&!opts.restart){api.pause(false);return true;}
        if(opts.restart){mood=null;intensity=null;tempo=1;duck=1;boosts=0;ramp(duckNode.gain,1,.05);}
        generation++;cancelVoices(ctx.currentTime);gameId=id;theme=themeKey;chosenStyle=newStyle;stylePending=false;variation=0;boosts=0;enabled=true;paused=false;setup();resetClock();ramp(root.gain,.85,.18);ramp(pauseNode.gain,1,.15);startTimer();tick();return true;
      },
      stop:function(fade){if(!enabled)return;enabled=false;paused=false;stopTimer();ramp(root.gain,0,fade==null?.18:Math.max(.04,fade));cancelVoices(ctx.currentTime+Math.min(.3,Math.max(.01,fade||.10)));},
      pause:function(p){p=!!p;if(!enabled||p===paused)return;paused=p;if(p){ramp(pauseNode.gain,0,.12);cancelVoices(ctx.currentTime+.03);stopTimer();}else{nextTime=ctx.currentTime+.055;step=0;ramp(pauseNode.gain,1,.18);startTimer();tick();}},
      setLevel:function(v){master=clamp(isFinite(v)?v:0,0,1.5);ramp(levelNode.gain,master,.08);},
      setMood:function(m){mood=(m==='boss'||m==='danger')?m:null;},
      setIntensity:function(n){intensity=n==null?null:clamp(Number(n)||0,0,2);},
      setTempo:function(x){tempo=clamp(Number(x)||1,.7,1.45);},
      levelUp:function(){boosts=Math.min(3,boosts+1);},
      setStyle:function(s){chosenStyle=s||null;if(enabled&&theme==='original'){stylePending=true;}},
      next:function(){if(!enabled)return;variation=(variation+1)%4;stylePending=false;cancelVoices(ctx.currentTime);setup();resetClock();tick();},
      prev:function(){if(!enabled)return;variation=(variation+3)%4;stylePending=false;cancelVoices(ctx.currentTime);setup();resetClock();tick();},
      info:function(){return {title:(theme==='original'?(TITLES[gameId]||profile.title):profile.title+' / '+(TITLES[gameId]||gameId))+' · '+(variation+1)+'악장',style:style,description:'너와 아케이드 오리지널 · 32마디 실시간 편곡',credit:'너와 아케이드 · 자체 합성',theme:theme,gameId:gameId};},
      playing:function(){return enabled;},
      duck:function(to,dur){duck=clamp(Number(to)||0,0,1);var t=ctx.currentTime;ramp(duckNode.gain,duck,.025);if(dur>0){duckNode.gain.setTargetAtTime(1,t+dur,.09);duck=1;}},
      inspect:function(){return {playing:enabled,paused:paused,id:gameId,theme:theme,style:style,bpm:60/calcBeat(),bar:bar,step:step,voices:voices.length,maxVoices:maxVoices,peakVoices:maxUsed,scheduled:scheduled,skipped:skipped,late:late,variation:variation,level:master,mood:mood,intensity:intensity,error:error?String(error.message||error):null};},
      destroy:function(){if(dead)return;api.stop(.04);dead=true;stopTimer();cancelVoices(ctx.currentTime);try{[root,room,delay,feedback,roomTone,wet,levelNode,duckNode,pauseNode,comp].forEach(function(n){n.disconnect();});for(var k in channels){if(Object.prototype.hasOwnProperty.call(channels,k)){var ch=channels[k];ch.input.disconnect();ch.send.disconnect();if(ch.pan)ch.pan.disconnect();}}}catch(e){}}
    };
    return api;
  }
  global.NeowaScore={create:create,profiles:P,games:GAME};
})(window);
