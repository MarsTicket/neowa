/* 홈의 배경음악: 동일한 오리지널 합성기와 저장 설정. 실제 사용자 동작 전에는 무음. */
(function () {
  'use strict';
  var R=window.NeowaRadio; if(!R)return;
  function init(){
    var nav=document.querySelector('header.top .nav')||document.querySelector('.nav');
    if(nav){
      var mq=window.matchMedia&&matchMedia('(max-width: 680px)'), chip=R.chip(nav,{solo:!!(mq&&mq.matches)});
      if(chip){chip.classList.add('nav-bgm');if(mq){var fit=function(e){chip.classList.toggle('solo',e.matches);};if(mq.addEventListener)mq.addEventListener('change',fit);else if(mq.addListener)mq.addListener(fit);}}
    }
    R.scene('hub','hub');
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
