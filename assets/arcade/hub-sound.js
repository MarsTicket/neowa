/* 홈 버튼과 게임 카드의 작은 촉감음. 게임과 같은 믹서/효과음과 저장 설정. */
(function () {
  'use strict';
  var M=window.NeowaAudio;if(!M)return;
  var fine=window.matchMedia&&matchMedia('(hover: hover) and (pointer: fine)').matches,last=null,lastT=0;
  document.addEventListener('pointerover',function(e){
    if(!fine||!e.target.closest)return;
    var c=e.target.closest('.gc,.btn,.filters button');if(!c||c===last)return;
    last=c;var t=performance.now();if(t-lastT<90)return;lastT=t;M.playEffect('tick',.82,0,'hub');
  });
  document.addEventListener('pointerout',function(e){if(last&&!last.contains(e.relatedTarget))last=null;});
  document.addEventListener('click',function(e){
    if(e.isTrusted===false||!e.target.closest)return;
    var a=e.target.closest('a[href]');
    if(a&&/^[a-z0-9_-]+\/(\?.*)?$/.test(a.getAttribute('href'))&&a.getAttribute('href')!=='ranking/'){M.playEffect('start',1,0,'hub');return;}
    if(e.target.closest('button,.filters button,a'))M.playEffect('click',.9,0,'hub');
  },true);
})();
