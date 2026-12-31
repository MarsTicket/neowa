/* 너와 아케이드 — 원본 효과음 합성기. 녹음·외부 음원 없이 일회성 짧은 음향을 만든다.
   한 효과는 한 버퍼 소스, 게인, 선택적 스테레오 패너만 사용한다. */
(function (global) {
  'use strict';
  var TAU = Math.PI * 2, F = Object.create(null), alias = {error:'wrong',correct:'right',lose:'over',card:'flip',stone:'place'};
  function clamp(x,a,b){return Math.max(a,Math.min(b,x));}
  function finite(x,d){return typeof x==='number'&&isFinite(x)?x:d;}
  function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
  function rng(seed){return function(){seed|=0;seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296*2-1;};}
  // mode: tonal resonator (t), filtered rough surface (n), chirping FM (m). For each layer:
  // start frequency, end frequency, length, amplitude, delay, attack, decay, optional secondary ratio.
  function t(f,z,d,v,at,a,k,r){return ['t',f,z,d,v,at||0,a||.002,k||6,r||0];}
  function n(f,z,d,v,at,a,k){return ['n',f,z,d,v,at||0,a||.002,k||6,0];}
  function m(f,z,d,v,at,a,k,r){return ['m',f,z,d,v,at||0,a||.002,k||6,r||2.73];}
  function put(name,group,level,cd,layers){F[name]={group:group,level:level,cd:cd,layers:layers};}
  // Distinct impact materials, then gesture, electronic, liquid, mechanical and tonal cues.
  function impact(name,f,noise,d,level,group){put(name,group||'impact',level,27,[n(noise,noise*.35,d*.65,.65),t(f,f*.48,d,.83),m(f*2.85,f*2.72,d*.8,.22,.003,.002,7,2.17),n(f*4.6,f*2.2,d,.18,.007,.008,5)]);}
  function glass(name,f,level){put(name,'glass',level,45,[n(4600,1800,.035,.5),m(f,f,.16,.6,0,.002,7,2.41),t(f*1.56,f*1.54,.21,.29,.009,.002,5),t(f*2.38,f*2.36,.15,.14,.017,.003,8)]);}
  function air(name,f,z,d,level){put(name,'motion',level,45,[n(f,z,d,.88,0,d*.25,3),m(f*.31,z*.36,d*.8,.25,.015,d*.18,5,1.71)]);}
  function zap(name,f,z,d,level,cd){put(name,'energy',level,cd||35,[n(3900,450,d*.53,.43),m(f,z,d,.74,0,.003,5,1.91),t(f*.49,z*.43,d*.73,.64,.004,.003,6)]);}
  function liquid(name,f,d,level){put(name,'liquid',level,40,[n(f*3.4,f*.7,d,.78,0,.009,4),m(f*1.2,f*.62,d*.62,.43,0,.006,5,1.31),t(f*.9,f*2.3,d*.46,.3,.023,.004,7),n(3600,1000,d*.62,.23,.044,.008,6)]);}
  function blast(name,f,d,level){put(name,'heavy',level,80,[n(4200,140,d*.83,.78,0,.003,4.2),t(f,f*.38,d,.9,0,.008,4.6),m(f*2.3,f*.72,d*.78,.25,.01,.008,5,1.23),n(510,95,d,.41,.042,.017,4.3)]);}
  function cue(name,factors,d,level,group){var a=[];factors.forEach(function(f,i){var at=i*d*.25, len=d*(.60+i*.05);a.push(m(f,f*.997,len,.66/(1+i*.13),at,.008,5.4,2.19));a.push(t(f*.501,f*.501,len,.34,at,.011,5.8));});a.push(n(2300,950,Math.min(.12,d),.11,0,.002,7));put(name,group||'cue',level,85,a);}
  // Common actions.
  zap('shoot',1020,250,.075,.64,38);zap('laser',1620,310,.19,.73,47);impact('hit',235,2200,.095,.67);blast('boom',130,.42,.82);blast('bigboom',94,1.02,1);blast('hurt',173,.32,.78);
  cue('power',[566,949],.28,.85);air('charge',180,2100,.46,.64);air('whoosh',760,4200,.22,.64);
  zap('jump',278,660,.13,.55);impact('land',114,1030,.14,.68);impact('drop',92,820,.18,.79);impact('step',430,1250,.058,.38);
  liquid('splash',410,.29,.65);impact('puck',620,3400,.095,.79,'sport');cue('warn',[383,383],.25,.76,'alert');
  cue('coin',[982,1480],.15,.57);liquid('eat',640,.10,.48);cue('gold',[698,1138,1538],.34,.86);cue('combo',[825,1275],.22,.66);
  cue('match',[570,955],.25,.71);cue('line',[440,818,1235],.35,.83);glass('ding',1110,.68);
  cue('right',[612,1024],.23,.72);cue('wrong',[280,227],.24,.69,'alert');liquid('pop',743,.085,.58);
  impact('place',310,1740,.105,.57,'wood');air('flip',3500,1450,.09,.48);air('deal',1250,3800,.14,.5);
  glass('chip',1540,.46);air('slide',1600,420,.11,.52);cue('select',[832],.085,.44,'ui');impact('tap',590,1700,.065,.44,'ui');
  impact('bounce',435,2200,.09,.53,'sport');impact('wall',190,1150,.08,.49);impact('brick',390,3050,.115,.65);glass('steel',1250,.72);
  impact('turn',315,1300,.068,.4,'ui');cue('count',[530],.13,.65,'alert');cue('go',[760,1079],.23,.83,'alert');
  cue('start',[430,812],.27,.79);cue('level',[481,779,1162],.40,.87);cue('win',[453,751,1207],.48,.95);
  cue('over',[369,291,168],.42,.8,'alert');cue('record',[650,1097,1597],.46,1);impact('click',720,1880,.055,.38,'ui');impact('tick',1230,2600,.045,.32,'ui');
  // Previously unregistered hooks.
  blast('bossin',73,.82,.93);blast('burst',176,.29,.76);glass('ring',925,.76);
  // Each previously custom game map is authoritative, not replaced by old recipes.
  impact('snBite',380,2450,.105,.61);impact('snCrack',240,4000,.14,.69);air('snDig',850,300,.22,.62);zap('snFire',670,170,.26,.72);cue('snOpen',[458,820],.26,.69);
  impact('bkClay',185,1550,.13,.62);blast('bkFall',108,.31,.79);glass('bkGlass',1740,.72);zap('bkGun',1320,290,.09,.68);glass('bkIce',1830,.66);
  cue('bkReady',[493,792],.21,.64);blast('bkRoar',66,.75,.92);impact('bkStone',135,1200,.15,.76);
  glass('dgBell',885,.68);blast('dgCannon',105,.48,.85);liquid('dgFish',550,.19,.55);air('dgGraze',2600,620,.115,.58);liquid('dgSplash',330,.36,.72);cue('dgStar',[807,1441],.26,.75);blast('dgThunder',58,.72,.90);zap('dgWhale',112,310,.52,.8,120);
  glass('svBell',760,.68);zap('svBolt',1220,250,.13,.62);blast('svDown',100,.42,.82);zap('svFire',720,160,.25,.72);impact('svHit',210,1950,.09,.57);zap('svRay',1330,880,.24,.7,55);liquid('svSeed',620,.13,.55);zap('svShot',940,330,.06,.50,38);
  impact('crhit',278,1100,.13,.7,'wood');liquid('crpaint',464,.18,.57);
  // For generic events choose material by game, without losing call semantics. All other
  // events retain the common identity; palette affects only tactile events.
  var gameMaterial={tower:'wood',blocks:'wood',sudoku:'wood',slide:'wood',baduk:'stone',gomoku:'stone',reversi:'stone',dots:'wood',pipes:'metal',flow:'wood',pairs:'glass',fall:'wood',marble:'glass',pinball:'metal',hockey:'sport',keeper:'sport',racer:'sport',lanes:'metal',archery:'wood',cave:'stone',runner:'stone',snake:'wood',breakout:'stone',whack:'wood',colorroll:'wood',solitaire:'paper',baseball:'sport',flood:'liquid',bubbles:'liquid',shooting:'metal',orbit:'glass',dodge:'liquid',ring:'metal',rocks:'stone',survivor:'wood',artillery:'metal',sequence:'glass',reaction:'sport',math:'wood',stroop:'paper',aim:'sport',oddcolor:'glass',schulte:'stone'};
  var colors={wood:.83,stone:.69,metal:1.21,glass:1.23,sport:1.05,paper:1.12,liquid:.90};
  var materialNames={place:1,tap:1,hit:1,bounce:1,land:1,step:1,drop:1,wall:1,brick:1,turn:1,slide:1,flip:1};
  function recipe(notes){
    if(!Array.isArray(notes)||!notes.length)return null;
    return notes.slice(0,12).filter(function(o){return o&&typeof o==='object';}).map(function(o){
      var f=clamp(finite(o.f,450),35,6500), z=clamp(finite(o.f2,f),35,6500), dur=clamp(finite(o.d,.09),.025,1.1);
      return (o.n?n:o.fm?m:t)(f,z,dur,clamp(finite(o.v,.2),.03,.8),clamp(finite(o.at,0),0,.55),clamp(finite(o.a,.003),.001,dur*.6),5,clamp(finite(o.fm,2),1,5));
    });
  }
  function render(sr,layers,seed,colour){
    var duration=.04;
    layers.forEach(function(o){duration=Math.max(duration,o[5]+o[3]+.035);});
    duration=clamp(duration,.05,1.7);var length=Math.ceil(sr*duration), out=new Float32Array(length), random=rng(seed||1);
    layers.forEach(function(o){
      var mode=o[0],f=clamp(o[1]*colour,25,sr*.35),z=clamp(o[2]*colour,25,sr*.35), d=o[3], vol=o[4],off=Math.round(o[5]*sr),a=o[6],dec=o[7],ratio=o[8],count=Math.min(length-off,Math.ceil(d*sr));
      var phase=0, mod=0,low=0,slow=0,hz=f,hzStep=Math.pow(z/f,1/count),fall=1,fallStep=Math.exp(-dec/count),alpha=0,beta=0;
      for(var i=0;i<count;i++){
        var p=i/count,sec=i/sr,env=Math.min(1,sec/a)*fall*Math.min(1,(count-i)/Math.max(8,sr*.008)),v;
        if(mode==='n'){
          var raw=random();if((i&15)===0){alpha=1-Math.exp(-TAU*hz/sr);beta=1-Math.exp(-TAU*Math.max(25,hz*.30)/sr);}
          low+=alpha*(raw-low);slow+=beta*(low-slow);v=(low-slow)*2.2+low*.18;
        }else{
          phase+=TAU*hz/sr;
          if(mode==='m'){mod+=TAU*hz*ratio/sr;v=Math.sin(phase+.85*Math.exp(-5*p)*Math.sin(mod))*.88+Math.sin(phase*2.01)*.12;}
          else v=Math.sin(phase)*.84+Math.sin(phase*2.01)*.11+Math.sin(phase*3.013)*.05;
        }
        out[off+i]+=v*env*vol;hz*=hzStep;fall*=fallStep;
      }
    });
    // Small dark, irregular early reflections add body, not a long reverb wash.
    var dry=new Float32Array(out), delays=[.012,.023,.039], weights=[.10,-.05,.035];
    for(var j=0;j<delays.length;j++){var s=Math.round(sr*delays[j]);for(var k=s;k<out.length;k++)out[k]+=dry[k-s]*weights[j];}
    var peak=0, rms=0;for(var q=0;q<length;q++){var v=out[q];peak=Math.max(peak,Math.abs(v));rms+=v*v;}
    var scale=peak>0?.82/peak:0;for(q=0;q<length;q++)out[q]*=scale*Math.min(1,(length-1-q)/Math.max(1,sr*.007));
    return out;
  }
  function create(ctx,output,opts){
    opts=opts||{};var max=clamp(Math.floor(finite(opts.maxVoices,8)),2,12),budget=.94, sr=Math.min(32000,Math.max(16000,ctx.sampleRate||24000)), bank=Object.create(null), custom=Object.create(null), last=Object.create(null), keys=[], active=[], retiring=[], total=0, evicted=0, dropped=0, rendered=0, disposed=false;
    function remove(v,stop){
      if(v.dead)return;v.dead=true;var at=active.indexOf(v);if(at>=0)active.splice(at,1);at=retiring.indexOf(v);if(at>=0)retiring.splice(at,1);
      if(stop)try{v.source.stop();}catch(e){};try{v.source.disconnect();v.gain.disconnect();if(v.pan)v.pan.disconnect();}catch(e){}
    }
    function fadeOut(v,dt){
      var now=ctx.currentTime,a=v.gain.gain;
      if(retiring.length>=2)return false;
      if(!a.setValueAtTime||!a.linearRampToValueAtTime){remove(v,true);return true;}
      try{a.cancelScheduledValues(now);a.setValueAtTime(a.value,now);a.linearRampToValueAtTime(0,now+dt);
        active.splice(active.indexOf(v),1);retiring.push(v);v.end=now+dt;v.source.stop(v.end+.002);return true;
      }catch(e){remove(v,true);return true;}
    }
    function prepare(key,entry,colour){
      if(bank[key])return bank[key];var data=render(sr,entry.layers,hash(key),colour),b=ctx.createBuffer(1,data.length,sr);
      b.getChannelData(0).set(data);bank[key]=b;keys.push(key);rendered++;
      // retain at most 96 audio buffers even if extensions register many names.
      if(keys.length>96)delete bank[keys.shift()];return b;
    }
    function play(name,pitch,pan,gameId){
      if(disposed||typeof name!=='string')return false;
      name=alias[name]||name;var entry=F[name]||custom[name];if(!entry)return false;
      var now=ctx.currentTime, previous=last[name], priority=entry.group==='heavy'||entry.group==='alert'||name==='win'||name==='record'||name==='level'||name==='start'?2:entry.group==='cue'?1:0;
      if(previous!=null&&now-previous<entry.cd/1000){dropped++;return false;}
      // sources may not yet fire onended when a context jumps or is interrupted.
      active.concat(retiring).forEach(function(v){if(now>=v.end+.07)remove(v,true);});
      var gain=(priority===2?.235:priority===1?.155:.115)*entry.level;
      // 결과 징글은 한 번에 한 가지: 기록은 직전 승리보다 우선하고, 실패가
      // 성공과 겹치지 않게 합니다. 떨어진 시점의 독립 사건은 그대로 재생합니다.
      if(name==='win'||name==='over'||name==='record'){
        var result=active.find(function(v){return (v.name==='win'||v.name==='over'||v.name==='record')&&now-v.started<.45;});
        if(result){
          if(result.name==='record'&&name!=='record'||result.name===name){dropped++;return false;}
          if(!fadeOut(result,.018)){dropped++;return false;}evicted++;
        }
      }
      function sum(){var x=0;active.forEach(function(v){x+=v.level;});return x;}
      while(active.length>=max||sum()+gain>budget){
        var victim=null;active.forEach(function(v){if(v.priority<=priority&&(!victim||v.priority<victim.priority||v.priority===victim.priority&&v.started<victim.started))victim=v;});
        if(!victim||!fadeOut(victim,.010)){dropped++;return false;}evicted++;
      }
      var palette=materialNames[name]&&(gameMaterial[gameId]||'base')||'base',colour=colors[palette]||1, key=name+'|'+palette;
      var b=prepare(key,entry,colour),source=ctx.createBufferSource(),g=ctx.createGain(),p=null;
      source.buffer=b;var rate=clamp(finite(pitch,1),.66,1.62);source.playbackRate.value=rate;g.gain.value=gain;source.connect(g);
      if(ctx.createStereoPanner&&finite(pan,0)!==0){p=ctx.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p);p.connect(output);}else g.connect(output);
      var startAt=now+.001;retiring.forEach(function(v){startAt=Math.max(startAt,v.end+.004);});var v={source:source,gain:g,pan:p,name:name,level:gain,priority:priority,started:startAt,end:startAt+b.duration/rate,dead:false};
      active.push(v);source.onended=function(){remove(v,false);};
      try{source.start(startAt);}catch(e){remove(v,true);return false;} last[name]=now;total++;return true;
    }
    function register(name,notes){if(disposed||typeof name!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(name)||F[name]||alias[name]||custom[name])return false;if(Object.keys(custom).length>=32)return false;var r=recipe(notes);if(!r||!r.length)return false;custom[name]={group:'custom',level:.57,cd:35,layers:r};return true;}
    function list(){return Object.keys(F).concat(Object.keys(alias),Object.keys(custom)).sort();}
    function stopAll(fade){
      var dt=clamp(finite(fade,0),0,.08),now=ctx.currentTime;
      active.concat(retiring).forEach(function(v){
        if(dt>0&&v.gain.gain.setValueAtTime&&v.gain.gain.linearRampToValueAtTime){
          try{var a=v.gain.gain;a.cancelScheduledValues(now);a.setValueAtTime(a.value,now);a.linearRampToValueAtTime(0,now+dt);v.end=Math.min(v.end,now+dt);v.source.stop(now+dt+.002);return;}catch(e){}
        }
        remove(v,true);
      });last=Object.create(null);
    }
    function prime(gameId,names){
      if(disposed||!Array.isArray(names))return 0;var count=0;
      names.slice(0,12).forEach(function(name){name=alias[name]||name;var entry=F[name]||custom[name];if(!entry)return;
        var palette=materialNames[name]&&(gameMaterial[gameId]||'base')||'base',key=name+'|'+palette;if(!bank[key]){prepare(key,entry,colors[palette]||1);count++;}
      });return count;
    }
    function inspect(){return {events:list().length,active:active.length,fading:retiring.length,maxFading:2,maxVoices:max,bufferCount:keys.length,maxBuffers:96,played:total,dropped:dropped,evicted:evicted,rendered:rendered,peakBound:.82*budget,sampleRate:sr,destroyed:disposed};}
    return {play:play,register:register,list:list,inspect:inspect,prime:prime,stopAll:stopAll,destroy:function(){stopAll();bank=Object.create(null);keys.length=0;custom=Object.create(null);disposed=true;}};
  }
  global.NeowaEffects={create:create,names:Object.keys(F).concat(Object.keys(alias)).sort()};
})(window);
