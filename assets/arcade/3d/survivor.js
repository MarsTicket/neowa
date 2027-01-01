/* 나 홀로 서바이버 3D 장면 (게임 규칙은 docs/tools/games/survivor.js, 그림은 여기)
   - 땅(z=0)이 화면과 정확히 맞는 비스듬한 시점입니다. 눈이 화면 아래쪽에 있어 물건이 위로 서 보입니다. 월드: x - cam.x, -(y - cam.y), z(위로).
   - 적은 종류별로 한 덩어리 도형 + InstancedMesh 하나, 밤에 빛나는 눈은 따로 InstancedMesh 하나입니다. 몸은 앞이 +x입니다.
   - 시간(state.tod 0~1)에 따라 해 질 녘, 한밤, 새벽으로 빛이 바뀝니다. 조명 수는 바꾸지 않습니다.
   - 번개, 햇살, 반딧불, 먼지, 점수 글자는 게임이 위 2D 캔버스에 겹쳐 그립니다.
   - 2D로 돌아갔을 때 쓰는 art/atlas.webp 는 이 모델들을 찍어 만든 그림입니다(models). */
Arcade.G3D.define('survivor', function (X) {
  'use strict';
  var THREE = X.THREE, scene = X.scene, TAU = Math.PI * 2, SOFT = !!X.soft, LITE = X.lite && !SOFT, D = 1500;
  if (THREE.NeutralToneMapping) X.renderer.toneMapping = THREE.NeutralToneMapping;
  var cam = X.planeCam(265, 1750, D);
  var hemi = new THREE.HemisphereLight(0xffffff, 0x45525a, 1), sun = new THREE.DirectionalLight(0xffffff, 1.5), lamp = new THREE.PointLight(0xffa866, 0, 560, 1.2), fireL = new THREE.PointLight(0xff8a3a, 0, 560, 1.1), boomL = new THREE.PointLight(0xffe0a0, 0, 700, 1.0); scene.add(hemi, sun, sun.target, lamp, fireL, boomL);
  if (SOFT) { sun.castShadow = true; var ms = X.mobile ? 1024 : 2048; sun.shadow.mapSize.set(ms, ms); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 1.4; sun.shadow.radius = 3; sun.shadow.camera.near = 50; sun.shadow.camera.far = 2400; }

  /* ---------- 도형 도구 ---------- */
  var tc = new THREE.Color(), tc2 = new THREE.Color(), v3 = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(0, 0, 0, 'ZYX'), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
  function mat4(p, r, s) { return new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0)), s == null ? new THREE.Vector3(1, 1, 1) : typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(s[0], s[1], s[2])); }
  function Kit() { this.p = []; this.n = []; this.c = []; }
  Kit.prototype.add = function (g, col, p, r, s) { // col: 색 하나 또는 [아래, 위]
    g = g.index ? g.toNonIndexed() : g.clone(); g.applyMatrix4(mat4(p || [0, 0, 0], r, s)); var P = g.attributes.position, N = g.attributes.normal, i, two = Array.isArray(col), a = 1e9, b = -1e9; tc.set(two ? col[0] : col);
    if (two) { tc2.set(col[1]); for (i = 0; i < P.count; i++) { a = Math.min(a, P.getZ(i)); b = Math.max(b, P.getZ(i)); } }
    for (i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); var k = two ? (P.getZ(i) - a) / (b - a || 1) : 0; this.c.push(two ? tc.r + (tc2.r - tc.r) * k : tc.r, two ? tc.g + (tc2.g - tc.g) * k : tc.g, two ? tc.b + (tc2.b - tc.b) * k : tc.b); } return this;
  };
  Kit.prototype.geo = function () { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    // Local, face-projected UVs: scratches stay on moving instances and cost one shared sampler.
    var uv=[],i;for(i=0;i<this.p.length;i+=3){var nx=Math.abs(this.n[i]),ny=Math.abs(this.n[i+1]),nz=Math.abs(this.n[i+2]),
      a=nz>nx&&nz>ny?this.p[i]:nx>ny?this.p[i+1]:this.p[i], b=nz>nx&&nz>ny?this.p[i+1]:this.p[i+2];
      uv.push(a/37,b/37);}g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return g; };
  var q1 = LITE ? 0.7 : 1; function sph(r, a, b) { return new THREE.SphereGeometry(r, Math.max(6, Math.round((a || 14) * q1)), Math.max(5, Math.round((b || 10) * q1))); }
  function cyl(a, b, h, n) { var g = new THREE.CylinderGeometry(a, b, h, n || 10); g.rotateX(Math.PI / 2); return g; } // z로 세움
  function cone(r, h, n) { return cyl(0.01, r, h, n || 8); }
  function box(w, h, d, r) { return X.roundBox(w, h, d, r || 2, 1); }
  function hash(n) { var s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }
  function noise3(x, y, z) { return Math.sin(x * 1.7 + y * 2.3 + 1.1) * 0.5 + Math.sin(y * 3.1 - z * 2.7 + 4.2) * 0.3 + Math.sin(z * 4.3 + x * 3.7) * 0.2; }
  function bump(g, k, seed, f) { var P = g.attributes.position, i; for (i = 0; i < P.count; i++) { v3.fromBufferAttribute(P, i); var n = 1 + k * noise3(v3.x * f + seed, v3.y * f, v3.z * f); P.setXYZ(i, v3.x * n, v3.y * n, v3.z * n); } g.computeVertexNormals(); return g; }
  function blob(r, seed, k, a) { return bump(sph(r, a || 16, 12), k || 0.12, seed || 1, 2.4 / r * 1.2); }
  function limb(k, a, b, r0, r1, col) { var d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); k.add(g, col, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); }

  /* Field bestiary. Geometry is authored in game units, +X forward, +Z up.
     Creased lofts, tapered branches and folded cloth share baked vertex colours.
     The silhouettes, not added lights or draw calls, distinguish the eight roles. */
  var C = {
    soot:'#24292d', iron:'#37434a', slate:'#62727a', pewter:'#a7b4af',
    ash:'#d1ccaf', paper:'#e7dfc0', tar:'#262d32', bone:'#c0ad90',
    rust:'#935b44', ember:'#ff7141', brass:'#b3864b', gold:'#e8aa51',
    bark:'#433c3b', wood:'#796658', jade:'#376363', jadeLight:'#74958c',
    wine:'#573e51', plum:'#93738a', lilac:'#c5a7c1'
  };
  // Every triangle has a deliberately oriented face normal. Degenerate tips are skipped.
  function tri(k,a,b,c,col,ref,v) {
    var A=new THREE.Vector3().fromArray(a), B=new THREE.Vector3().fromArray(b), D=new THREE.Vector3().fromArray(c);
    var norm=B.clone().sub(A).cross(D.clone().sub(A));
    if(norm.lengthSq()<1e-7)return;
    if(ref && norm.dot(A.clone().add(B).add(D).multiplyScalar(1/3).sub(new THREE.Vector3().fromArray(ref)))<0){var tmp=b;b=c;c=tmp;norm.negate();}
    norm.normalize(); tc.set(col).multiplyScalar(v==null?1:v);
    [a,b,c].forEach(function(p){k.p.push(p[0],p[1],p[2]);k.n.push(norm.x,norm.y,norm.z);k.c.push(tc.r,tc.g,tc.b);});
  }
  function poly(k,edge,front,back,colour,lower) {
    var mid=front.map(function(a,i){return (a+back[i])/2;});
    for(var i=0;i<edge.length;i++){
      var j=(i+1)%edge.length;tri(k,edge[i],edge[j],front,colour,mid,0.9+(i%3)*0.06);
      tri(k,edge[j],edge[i],back,lower||colour,mid,0.74+(i%3)*0.07);
    }
  }
  // Slice [z, x, y, radiusX, radiusY] grows upward; small offsets suggest hand-hewn planes.
  function loft(k,rows,n,col,phase) {
    var rings=rows.map(function(r,l){var ring=[];for(var i=0;i<n;i++){var a=(i+(phase||0))*TAU/n;ring.push([r[1]+Math.cos(a)*r[3],r[2]+Math.sin(a)*r[4],r[0]]);}return ring;});
    var cols=Array.isArray(col)?col:[col];
    for(var l=0;l<rings.length-1;l++)for(var i=0;i<n;i++){
      var j=(i+1)%n,v=.88+((i*19+l*7)%13)*.016,ref=[(rows[l][1]+rows[l+1][1])/2,(rows[l][2]+rows[l+1][2])/2,(rows[l][0]+rows[l+1][0])/2];
      var c=cols[Math.min(l,cols.length-1)];
      tri(k,rings[l][i],rings[l][j],rings[l+1][j],c,ref,v);tri(k,rings[l][i],rings[l+1][j],rings[l+1][i],c,ref,v+.015);
    }
    [0,rows.length-1].forEach(function(l){var r=rows[l],m=[r[1],r[2],r[0]],ref=[r[1],r[2],r[0]+(l?-1:1)];for(var i=0;i<n;i++)tri(k,m,rings[l][i],rings[l][(i+1)%n],cols[l?cols.length-1:0],ref);});
  }
  // A single continuous tapered stroke. End caps are unnecessary: branches join the body or taper to points.
  function branch(k,pts,col,n) {
    n=n||5;var rings=[],cols=Array.isArray(col)?col:[col],base=new THREE.Vector3();
    pts.forEach(function(p,i){
      var prev=pts[Math.max(0,i-1)],next=pts[Math.min(pts.length-1,i+1)],d=new THREE.Vector3(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]).normalize();
      if(!i)base.set(Math.abs(d.z)>.85?1:0,0,Math.abs(d.z)>.85?0:1);
      var u=base.clone().addScaledVector(d,-base.dot(d)).normalize(),v=new THREE.Vector3().crossVectors(d,u).normalize();
      base.copy(u);var rr=[];for(var j=0;j<n;j++){var a=j*TAU/n;qP.set(p[0],p[1],p[2]).addScaledVector(u,Math.cos(a)*p[3]).addScaledVector(v,Math.sin(a)*p[3]);rr.push(qP.toArray());}rings.push(rr);
    });
    for(var i=1;i<rings.length;i++)for(var j=0;j<n;j++){var l=(j+1)%n,c=cols[Math.min(i-1,cols.length-1)],r=pts[i-1].map(function(v,x){return(v+pts[i][x])/2;});tri(k,rings[i-1][j],rings[i-1][l],rings[i][l],c,r,.91+(j%3)*.04);tri(k,rings[i-1][j],rings[i][l],rings[i][j],c,r,.94+(j%3)*.04);}
  }
  var qP=new THREE.Vector3();
  function thorn(k,a,b,r,c){branch(k,[[a[0],a[1],a[2],r],[b[0],b[1],b[2],.08]],c,5);}
  function shell(k,x,y,z,rx,ry,rz,col) {
    loft(k,[[z-rz,x+rx*.1,y,rx*.48,ry*.49],[z-rz*.12,x,y,rx,ry],[z+rz*.51,x-rx*.14,y,rx*.85,ry*.83],[z+rz,x-rx*.25,y,rx*.32,ry*.31]],7,col,.42);
  }
  function block(k,p,sz,col,r){k.add(new THREE.BoxGeometry(sz[0],sz[1],sz[2]),col,p,r);}
  function taperLeg(k,x,y,z,s,reach,base,tip){
    var knee=[x+reach*.43,y+s*5,z*.51,3.3],foot=[x+reach,y+s*4,2.1,2.4];
    branch(k,[[x,y,z,4.6],knee,foot,[foot[0]+5.4,foot[1]+s*.3,1.1,.3]],[base,tip,tip],5);
  }
  function eyeslot(k,x,y,z,s,size,c) {
    poly(k,[[x+1,y-s*size*.38,z+.25],[x-size*.6,y+s*size*.7,z+size*.43],[x-size*.75,y+s*size*1.2,z+size*.35],[x+.25,y-s*size*.16,z-size*.28]],
      [x+size*.29,y+s*size*.3,z+size*.12],[x-1,y,z],c);
  }
  function antler(k,x,y,z,s,scale,base,tip){
    function pp(arr){return arr.map(function(a){return [x+a[0]*scale,y+a[1]*s*scale,z+a[2]*scale,a[3]*scale];});}
    branch(k,pp([[0,0,0,4],[-9,10,13,3.4],[-17,21,25,2.9],[-13,31,39,1.9],[-3,34,50,.08]]),[base,base,tip,tip],5);
    branch(k,pp([[-8,10,13,2.7],[2,16,24,1.6],[8,13,31,.08]]),tip,5);
    branch(k,pp([[-17,21,25,2.3],[-23,31,35,1.5],[-22,39,40,.08]]),tip,5);
    branch(k,pp([[-13,31,39,1.4],[-20,37,48,1],[-16,42,55,.08]]),tip,5);
  }
  function spiritMask(k,e,x,z,sc) {
    function p(a){return [x+a[0]*sc,a[1]*sc,z+a[2]*sc];}
    poly(k,[[0,-8,4],[2,-7,10],[3,0,13],[2,7,10],[0,8,4],[5,4,-3],[6,0,-9],[5,-4,-3]].map(p),
      p([7,0,5]),p([-5,0,4]),C.bone,C.iron);
    [-1,1].forEach(function(s){eyeslot(e,x+5.8*sc,s*3.3*sc,z+5.3*sc,s,3.8*sc,'#ff7546');});
  }
  function pair(k,e){return [k.geo(),e.geo()];}
  var MOD = {
    grunt:function(){ // Shroud: folded wet cloth, ragged tails, a bleached split mask.
      var k=new Kit(),e=new Kit();
      loft(k,[[3,-5,0,8,10],[9,-2,0,10,11],[18,-2,0,8,7],[24,0,0,10,11],[29,1,0,6,6]],7,[C.iron,'#455456','#53625f',C.slate],.15);
      for(var i=0;i<7;i++){var a=i*TAU/7,x=Math.cos(a),y=Math.sin(a);poly(k,[[x*7-1,y*7,21],[x*10-y*3-2,y*9+x*3,14],[x*10-7,y*10,1+i%3],[x*10+y*3-2,y*9-x*3,14]],[x*12-4,y*11,12],[x*7-3,y*6,13],i%2?C.slate:'#556461',C.iron);}
      [-1,1].forEach(function(s){branch(k,[[1,s*8,23,3.3],[-3,s*14,15,2.6],[3,s*16,7,1.7],[6,s*16,5,.2]],[C.iron,C.bone,C.bone]);});
      shell(k,.5,0,30,8,8,9,[C.iron,C.slate,'#889188']);spiritMask(k,e,4.4,27,.76);
      thorn(k,[-4,-3,35],[-13,-2,42],3.1,C.slate);return pair(k,e);
    },
    fast:function(){ // Cinder hound: forward rake, visible rib bars, low angular head.
      var k=new Kit(),e=new Kit();
      shell(k,-3,0,16,14,6.4,5.7,[C.tar,'#774a40','#a56c50']);shell(k,7,0,18,6.8,7,7,[C.iron,C.rust,'#b58f72']);
      branch(k,[[-14,0,16,2.4],[-22,0,19,1.7],[-30,-2,18,.2]],C.rust);
      [-1,1].forEach(function(s){taperLeg(k,8,s*4.5,18,s,8,C.rust,C.iron);taperLeg(k,-11,s*4.4,15,s,-7,'#835542',C.iron);
        for(var i=0;i<3;i++)branch(k,[[-i*3,s*3,21-i*.15,1.5],[-i*3-1,s*6.3,18,1.15],[-i*3+1,s*6,15,.25]],C.bone,4);
        thorn(k,[7,s*4,22],[1,s*8,33],3.3,C.bone);
        eyeslot(e,16,s*4.3,19,s,3.5,'#ff7546');
      });
      poly(k,[[7,-5,21],[11,-5.5,17],[21,-2.3,13],[23,0,15],[21,2.3,13],[11,5.5,17],[7,5,21]],[14,0,23],[14,0,13],C.bone,C.soot);
      thorn(k,[3,0,21],[-4,0,32],3,C.bone);thorn(k,[-4,0,21],[-12,0,29],2.4,C.slate);return pair(k,e);
    },
    ranged:function(){ // Thorn cantor: a suspended violet crystal between three bone tuning forks.
      var k=new Kit(),e=new Kit();
      loft(k,[[1,0,0,8,10],[7,-2,0,8,8],[16,-3,0,3,3],[22,-1,0,4,4]],6,[C.wine,C.slate,C.iron]);
      for(var i=0;i<3;i++){var a=i*TAU/3+.5,x=Math.cos(a),y=Math.sin(a);
        branch(k,[[-1+x*4,y*4,14,3],[-2+x*11,y*11,21,3.3],[x*13,y*13,32,2.5],[x*8,y*9,43,0.13]],[C.plum,C.bone,C.bone]);
        branch(k,[[x*3,y*3,6,2],[x*13,y*12,4,2],[x*17,y*17,0,.2]],C.wine);
      }
      loft(k,[[19,0,0,.22,.22],[26,0,0,6.8,5.8],[30,0,0,6.1,5.2],[39,-1,0,.22,.22]],5,['#794b7e','#a885ad',C.lilac],.1);
      loft(e,[[27,0,0,6.95,5.9],[29,0,0,6.7,5.7]],5,'#ff98b3',.1);
      return pair(k,e);
    },
    tank:function(){ // A bastion on four knuckles, broken masonry rides a glowing furnace seam.
      var k=new Kit(),e=new Kit();
      shell(k,-1,0,17,21,18,12,[C.tar,C.iron,C.slate]);[-1,1].forEach(function(s){
        [-12,11].forEach(function(x){loft(k,[[1,x+3,s*15,7,6],[6,x,s*16,6,7],[14,x-1,s*12,7,6]],6,[C.iron,C.slate],.3);});
        for(var i=0;i<3;i++){var x=9-i*11; shell(k,x,s*9,26-i,8.2,9,8.5,['#484f52','#727c78','#9b9b8a']);thorn(k,[x-1,s*12,28],[x-8,s*17,38-i],3.5,'#979483');}
        eyeslot(e,24,s*5.5,18,s,4,'#ffa24c');
      });
      shell(k,17,0,16,9,11,7.2,[C.soot,C.iron,'#a1977d']);
      loft(e,[[26,-2,0,15,2],[28,-3,0,13,1]],5,'#ffa552');
      shell(k,-3,0,32,14,6,6.4,[C.slate,'#919084','#b6aa8a']);
      return pair(k,e);
    },
    elite:function(){ // Asymmetrical mantis executioner with long sickle forelimbs.
      var k=new Kit(),e=new Kit();shell(k,-14,0,20,25,13,12,[C.tar,'#5b5960','#967365']);
      branch(k,[[-1,0,21,9],[14,0,33,7],[26,0,41,5.8]],[C.iron,'#906451'],7);shell(k,25,0,40,9,8,6,[C.soot,C.rust,C.bone]);
      [-1,1].forEach(function(s){var v=s<0?0:5;
        for(var i=0;i<2;i++)branch(k,[[-5-i*18,s*8,19,3.6],[-12-i*17,s*(22+i*4),24,2.8],[-17-i*19,s*(30+i*5),2,.35]],[C.iron,C.bone]);
        branch(k,[[8,s*7,31,4.5],[12,s*22,37+v,3.8],[29,s*28,49+v,3.1]],[C.rust,C.bone]);
        poly(k,[[24,s*25,43+v],[29,s*28,52+v],[41,s*30,50+v],[55,s*25,37+v],[62,s*19,21+v],[48,s*24,35+v],[36,s*25,41+v]],[39,s*28,43+v],[38,s*25,42+v],'#cac2a5',C.rust);
        thorn(k,[21,s*4,44],[16,s*12,62],2.3,C.bone);eyeslot(e,30,s*3.7,43,s,6.3,'#ff6a3e');
        for(var j=0;j<3;j++)thorn(k,[-8-j*8,s*7,26-j*.7],[-17-j*8,s*(11+j*2),39-j*2],3.1,C.bone);
      });return pair(k,e);
    },
    boss1:function(){ // Ashbound patriarch: scarred hollow trunk, two enormous splinter hands, bare crown.
      var k=new Kit(),e=new Kit();loft(k,[[2,-8,0,30,25],[22,-8,0,27,24],[43,-4,0,19,18],[68,0,0,26,23],[83,-3,0,19,16],[94,-7,0,12,10]],9,[C.bark,'#68554e','#75665a','#71695c',C.wood],.4);
      for(var i=0;i<7;i++){var a=i*TAU/7+.1,x=Math.cos(a),y=Math.sin(a);branch(k,[[-6+x*18,y*17,35,7],[-8+x*29,y*25,9,6],[-12+x*48,y*42,1,.35]],[C.bark,C.wood]);}
      [-1,1].forEach(function(s){
        branch(k,[[0,s*18,73,11],[-8,s*39,70,9],[12,s*55,50,6],[35,s*53,43,5]],[C.bark,C.wood,'#887362'],7);
        for(var j=0;j<3;j++)branch(k,[[32,s*52,45,4],[45+j*3,s*(46+j*7),42+j*3,2.2],[53+j*2,s*(46+j*7),31+j*5,.25]],C.wood);
        antler(k,-6,s*8,82,s,1.15,'#65594f','#a18f77');
        branch(k,[[-10,s*9,82,5],[-24,s*19,99,3.7],[-36,s*21,105,2],[-42,s*15,113,.2]],C.wood);
      });spiritMask(k,e,17,63,2.0);
      branch(e,[[21,-11,54,1.9],[19,-8,44,1.5],[21,-12,35,1.4],[18,-13,26,.2]],'#e98647',4);
      return pair(k,e);
    },
    boss2:function(){ // Empty belfry: a suspended iron bell and copper halo over procession robes.
      var k=new Kit(),e=new Kit();
      loft(k,[[3,-4,0,30,29],[11,-1,0,34,31],[34,-1,0,25,23],[59,0,0,17,16],[76,-1,0,23,26],[81,-2,0,15,17]],9,[C.soot,'#45474e','#494652','#6b5d64',C.slate],.25);
      for(var i=0;i<9;i++){var a=i*TAU/9+.2,x=Math.cos(a),y=Math.sin(a);poly(k,[[x*15,y*15,62],[x*26-y*3,y*26+x*3,28],[x*34,y*32,4+i%3*2],[x*26+y*3,y*26-x*3,28]],[x*29,y*28,26],[x*24,y*23,25],i%3?C.plum:C.rust,C.wine);}
      [-1,1].forEach(function(s){
        branch(k,[[-2,s*18,69,8],[-9,s*41,63,6],[0,s*55,38,4.8],[9,s*54,29,3.8]],[C.iron,C.plum,C.bone],6);
        for(var j=0;j<3;j++)thorn(k,[7,s*(52+j*2),34],[15+j*3,s*(50+j*4),22+j],2.4,C.bone);
        branch(k,[[-4,s*17,76,3.6],[-4,s*22,91,2.5],[-4,s*17,108,2],[-4,s*6,119,1.1]],C.brass,6);
        for(var h=0;h<3;h++)thorn(k,[-4,s*(21-h*4),91+h*7],[-5,s*(34-h*4),103+h*8],2.4,C.brass);
      });
      loft(k,[[68,0,0,18,18],[72,0,0,19,19],[76,0,0,13,13],[91,0,0,10,10],[97,0,0,7,7],[102,0,0,4,4]],10,[C.brass,C.bone,'#66645d','#959083',C.brass],.3);
      loft(e,[[74,0,0,16.7,16.7],[75.5,0,0,15.8,15.8]],10,'#ff9b66',.3);
      for(var t=0;t<3;t++)thorn(e,[17,-5+t*5,70],[14,-5+t*5,56+t%2*4],1.8,'#ffa665');
      return pair(k,e);
    },
    boss3:function(){ // Carrion king: massive stag in a bone harness, crown of antlers and split ivory skull.
      var k=new Kit(),e=new Kit();
      shell(k,-20,0,48,45,26,22,[C.tar,'#515d5b','#7a8273']);
      branch(k,[[1,0,47,21],[20,0,66,18],[33,0,83,12]],[C.iron,C.slate],8);
      [-1,1].forEach(function(s){
        [[8,18,5],[-45,18,-7]].forEach(function(v){branch(k,[[v[0],s*v[1],48,8.5],[v[0]+v[2],s*23,29,6],[v[0]-5,s*24,12,3.6],[v[0]+2,s*25,2,4],[v[0]+9,s*25,.7,.3]],[C.iron,C.bone,C.bone,C.soot],6);});
        for(var i=0;i<6;i++){var x=1-i*8;branch(k,[[x,s*6,68-i*.65,3.5],[x-3,s*19,62-i*.65,2.6],[x-4,s*25,50-i*.55,2.2],[x+1,s*21,42-i*.55,.7]],[C.ash,C.bone,C.bone],5);}
        antler(k,30,s*9,83,s,1.4,C.bone,C.paper);thorn(k,[32,s*10,83],[17,s*30,93],5.4,C.slate);
        eyeslot(e,49,s*9,85,s,6.8,'#ff794e');
      });
      poly(k,[[24,-12,80],[29,-14,89],[36,-11,95],[42,0,95],[36,11,95],[29,14,89],[24,12,80],[52,10,70],[64,4,64],[65,0,67],[64,-4,64],[52,-10,70]],[51,0,88],[42,0,73],C.ash,C.bone);
      for(var i=0;i<6;i++)thorn(k,[-8-i*8,0,67-i*.7],[-17-i*8,0,79-i*.9],3.5,C.bone);
      return pair(k,e);
    }
  };
  var PROP = {
    tree:function(){ // Charred lightning oak: a broken hollow fork; mostly negative space above the roots.
      var k=new Kit();loft(k,[[0,0,0,11,9],[9,-2,1,9,8],[31,2,0,6,6],[52,-1,1,4.4,4]],7,[C.soot,'#4c4b46','#666056'],.23);
      branch(k,[[0,0,46,5],[-5,2,65,3.6],[-1,5,78,2.5],[-7,4,93,.3]],['#504d47','#70695f','#9c9380']);
      branch(k,[[0,0,32,5],[13,-4,45,3.5],[19,-2,64,2.2],[24,-5,76,.26]],['#4a4943','#69665b','#a09682']);
      branch(k,[[14,-3,48,2.6],[25,-4,52,2.1],[31,-6,63,.18]],C.wood);
      branch(k,[[-3,1,56,3.1],[-16,0,62,2.7],[-22,-6,78,1.4],[-32,-4,84,.18]],['#55574f','#6e6d60','#897e6d']);
      branch(k,[[-20,-4,72,1.6],[-16,-12,82,.9],[-19,-14,87,.1]],C.wood);
      branch(k,[[0,2,72,2],[-1,13,82,1.4],[5,19,89,.15]],'#857e6e');
      for(var i=0;i<5;i++){var a=i*TAU/5;branch(k,[[Math.cos(a)*4,Math.sin(a)*4,15,3.8],[Math.cos(a)*12,Math.sin(a)*11,3.4,3],[Math.cos(a)*20,Math.sin(a)*18,.8,.2]],'#514d43');}
      // Lightning scar and the one remaining rag of bark.
      poly(k,[[3,-6,19],[7,-3,32],[5,-3,40],[0,-5,31]],[5,-6,30],[1,-3,29],'#91816a',C.wood);
      return k.geo();
    },
    rock:function(){ // Broken oath stone, pale cut face and a shallow carved tally.
      var k=new Kit();loft(k,[[0,-1,0,24,16],[7,-1,0,21,16],[12,-3,0,16,13]],6,[C.iron,'#687172'],.4);
      loft(k,[[5,-1,0,13,10],[27,-4,1,11,9],[39,-7,2,10,6],[44,-11,2,6,4]],5,['#535f61','#79817d','#9b9c8a'],.25);
      for(var i=0;i<3;i++)block(k,[-1-i*.5,-6,20+i*4],[6.4,1.4,1.0],'#373e40',[0,-.2,-.19]);
      shell(k,17,4,6,11,8,6,['#424b4d','#717a75','#8f9183']);return k.geo();
    },
    stump:function(){ // Burnt split stump with a hollow centre.
      var k=new Kit();loft(k,[[0,0,0,16,14],[7,-1,0,12,11],[18,0,0,11,9]],7,[C.bark,'#5c564c'],.2);
      loft(k,[[18,0,0,10,8],[18.25,-1,0,6,4.5]],7,'#998a71',.2);
      loft(k,[[18.3,-1,0,6,4.7],[18.4,-1,0,5.7,4.5]],7,C.soot,.2);
      for(var i=0;i<6;i++){var a=i*TAU/6,x=Math.cos(a),y=Math.sin(a);thorn(k,[x*9,y*8,14],[x*10-1,y*9,22+hash(i+3)*11],2.8,'#82735d');branch(k,[[x*9,y*7,7,3.1],[x*19,y*16,1.3,1.6],[x*22,y*18,0,.2]],C.bark);}
      return k.geo();
    },
    bush:function(){ // Fans of dry silver bracken; broad but low, no berry dots.
      var k=new Kit();for(var i=0;i<9;i++){var a=i*2.399,x=Math.cos(a),y=Math.sin(a),r=13+hash(i+21)*9,h=9+hash(i+14)*8;
        branch(k,[[0,0,1,1.05],[x*r*.65,y*r*.65,h*.78,.85],[x*r,y*r,h,.08]],'#6f7464',4);
        for(var j=1;j<4;j++){var t=j*.19;[-1,1].forEach(function(s){var w=(1-t)*6.6*s;poly(k,[[r*x*t,r*y*t,h*t],[x*(r*t+4)-y*w,y*(r*t+4)+x*w,h*t+3],[r*x*(t+.19),r*y*(t+.19),h*(t+.19)]],[r*x*(t+.12)-y*w*.4,r*y*(t+.12)+x*w*.4,h*t+2.5],[r*x*(t+.12),r*y*(t+.12),h*t],i%3?'#788073':'#9b9882');});}
      }return k.geo();
    },
    pumpkin:function(){ // Legacy slot: a low group of leaning boundary markers, NOT fruit.
      var k=new Kit();[[-10,-1,23],[3,5,14],[13,-2,18]].forEach(function(q,i){var x=q[0],y=q[1],h=q[2];loft(k,[[0,x,y,6.5,5],[h*.62,x-1,y,5.6,4],[h,x-3,y,3,3]],5,[C.iron,'#737b73'],.2+i*.1);block(k,[x-1,y-3.8,h*.6],[4.8,.8,1.1],'#b2a284',[0,0,0]);});return k.geo();
    },
    fence:function(){ // Fallen wrought-iron grave railing, one side sheared away.
      var k=new Kit();[-1,1].forEach(function(s){loft(k,[[0,s*29,0,6,6],[3,s*29,0,6.5,6.5],[5,s*29,0,4.5,4.5],[20+(s+1)*3,s*29,0,4.3,4.3]],4,[C.iron,C.slate,'#63706d'],.5);});
      for(var i=0;i<6;i++){var x=-24+i*9.5,hh=27+Math.cos(i*.8)*4-(i>3?7:0);
        branch(k,[[x,0,2,1.5],[x,0,hh-5,1.3],[x+(i>3?4:0),0,hh,.1]],C.soot,4);}
      branch(k,[[-29,0,18,1.8],[6,0,17,1.8],[19,1,11,1.5],[29,0,10,.8]],C.iron,4);block(k,[0,0,7],[59,2.5,2.5],C.slate);return k.geo();
    },
    flower:function(){ // Legacy slot: frayed stalks / ashen grass off the main path.
      var k=new Kit();for(var i=0;i<14;i++){var a=i*2.399,x=Math.cos(a),y=Math.sin(a),r=4+hash(i*3+3)*17,h=5+hash(i+51)*11;
        poly(k,[[x*r-1.8,y*r,0],[x*r+1.8,y*r,0],[x*r+3+x*3,y*r+y*2,h*.63],[x*r+6+x*4,y*r+y*3,h]],[x*r+2,y*r-.6,h*.4],[x*r+1.8,y*r+.6,h*.35],i%3?'#737662':'#9b9479');}return k.geo();
    },
    ring:function(){ // Half-buried arc of chipped cairns; not a pickup.
      var k=new Kit();for(var i=0;i<7;i++){var a=i*TAU/7+.2,x=Math.cos(a)*22,y=Math.sin(a)*17,h=4+hash(i+5)*6;loft(k,[[0,x,y,5,4],[h*.6,x,y,4.7,3.7],[h,x-1,y,3.5,2]],5,['#505b57','#858878'],.3);}return k.geo();
    },
    gem: function () { var g = new THREE.OctahedronGeometry(1, 0); return new Kit().add(g, '#ffffff', [0, 0, 10], null, [6.4, 6.4, 9.6]).geo(); },
    chest:function(){ // A compact field reliquary, brass edges and bone diamond seal.
      var k=new Kit();block(k,[0,0,9],[27,33,17],[C.iron,'#53656a']);block(k,[0,0,19],[29,35,4],[C.slate,C.pewter]);[-12,12].forEach(function(y){block(k,[0,y,10],[28,3.6,20],C.brass);});
      poly(k,[[14,-4,13],[14,0,18],[14,4,13],[14,0,8]],[16,0,13],[13,0,13],C.gold);return k.geo();},
    axe: function () { var k = new Kit(); k.add(cyl(1.9, 2.2, 38, 7), ['#6a3f1c', '#b87a3e'], [0, 0, 0], [0, Math.PI / 2, 0]); var s = new THREE.Shape(); s.moveTo(6, 2); s.quadraticCurveTo(4, 12, -2, 17); s.quadraticCurveTo(14, 23, 25, 14); s.quadraticCurveTo(17, 10, 17, 2); s.lineTo(6, 2); var g = new THREE.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: true, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 1, curveSegments: 6 }); k.add(g, '#dfe7f0', [0, 0, -1.2]); return k.geo(); },
    camp: function () {
      var k=new Kit();loft(k,[[.2,0,0,28,26],[3,0,0,27,25],[5,0,0,21,19]],8,[C.iron,C.slate],.5);
      for(var i=0;i<8;i++){var a=i*TAU/8,x=Math.cos(a),y=Math.sin(a);
        loft(k,[[3,x*22,y*20,5.5,5.7],[8,x*22,y*20,5.3,5.1],[10+i%3,x*21,y*19,4.6,4.4]],5,['#505b59','#888678'],.2+i*.3);
      }
      for(var j=0;j<3;j++){var a=j*TAU/3+.2,x=Math.cos(a),y=Math.sin(a);
        branch(k,[[x*15,y*15,4,2.7],[x*9,y*9,15,2.1],[x*11,y*11,24,1.25]], [C.iron,C.brass]);
        branch(k,[[x*10,y*8,6,3.8],[-x*12,-y*11,10,3.1]],'#59473c');
      }
      loft(k,[[9,0,0,8,8],[13,0,0,12,12],[16,0,0,13,13]],8,[C.iron,'#9e7953']);return k.geo();
    },
    heart: function () { var s = new THREE.Shape(); s.moveTo(0, -9); s.bezierCurveTo(-14, 1, -9, 11, 0, 5); s.bezierCurveTo(9, 11, 14, 1, 0, -9); var g = new THREE.ExtrudeGeometry(s, { depth: 4, bevelEnabled: true, bevelSize: 1.6, bevelThickness: 1.6, bevelSegments: 2 }); g.rotateX(Math.PI / 2); return new Kit().add(g, ['#c8322e', '#ff8a7a'], [0, 2, 13]).geo(); }
  };
  var patina=X.canvasTex(192,192,function(ctx){ctx.fillStyle='#fafaf5';ctx.fillRect(0,0,192,192);
    for(var i=0;i<3500;i++){var x=hash(i*3+1)*192,y=hash(i*7+2)*192,k=hash(i*11+29);
      ctx.fillStyle=k<.16?'rgba(49,49,47,.23)':k<.52?'rgba(116,123,123,.19)':'rgba(255,255,255,.4)';ctx.fillRect(x,y,k<.05?3.4:1.0+hash(i+11),1);}
    ctx.lineCap='round';for(i=0;i<60;i++){var x=hash(i+197)*192,y=hash(i+471)*192;ctx.strokeStyle=i%4?'rgba(105,111,112,.18)':'rgba(243,236,202,.7)';ctx.lineWidth=.75;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2+hash(i+45)*12,y+1+hash(i+53)*3);ctx.stroke();}});
  patina.wrapS=patina.wrapT=THREE.RepeatWrapping;patina.anisotropy=LITE?1:2;
  var MATTE = new THREE.MeshStandardMaterial({ vertexColors: true, map:patina, roughness: 0.79 }), SHINY = new THREE.MeshStandardMaterial({ vertexColors: true, map:patina, roughness: 0.38, metalness: 0.08 }), GLOW = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  function inst(g, m, n, noCast) { var o = new THREE.InstancedMesh(g, m, n); o.castShadow = SOFT && !noCast; o.receiveShadow = SOFT && !noCast; o.frustumCulled = false; o.count = 0; o.setColorAt(0, tc.set('#fff')); scene.add(o); return o; }
  function mesh(g, m, noCast) { var o = new THREE.Mesh(g, m); o.castShadow = SOFT && !noCast; o.receiveShadow = SOFT; return o; }

  /* ---------- 땅 ---------- */
  var gM = new THREE.MeshStandardMaterial({ roughness: 0.96 }), ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), gM), gT = null; ground.receiveShadow = SOFT; scene.add(ground);
  var F = {}, E = {}, N = { grunt: 190, fast: 120, ranged: 90, tank: 90, elite: 4, boss1: 2, boss2: 2, boss3: 2 }, id; for (id in MOD) { var mm = MOD[id](); F[id] = inst(mm[0], id === 'elite' || id === 'boss2' ? SHINY : MATTE, N[id]); E[id] = inst(mm[1], GLOW, N[id], true); }
  var R = {}, PN = ['tree', 'rock', 'stump', 'bush', 'pumpkin', 'fence', 'flower', 'ring']; PN.forEach(function (n) { R[n] = inst(PROP[n](), MATTE, 26); });
  var gemM = new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.1, emissive: 0xffffff, emissiveIntensity: 0 }); var gems = inst(PROP.gem(), new THREE.MeshBasicMaterial({ toneMapped: false }), 260, true), gemT = inst(PROP.gem(), new THREE.MeshStandardMaterial({ roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.55 }), 260, true);
  var chests = inst(PROP.chest(), SHINY, 8), hearts = inst(PROP.heart(), SHINY, 12), axes = inst(PROP.axe(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.35 }), 16);
  var arrows = inst((function () { var k = new Kit(); k.add(cyl(1.1, 1.1, 24, 5), '#e8cf9a', [0, 0, 0], [0, Math.PI / 2, 0]).add(cone(3.4, 9, 5), '#f4f8ff', [15, 0, 0], [0, Math.PI / 2, 0]).add(box(8, 6, 0.8, 0.2), '#e85a3a', [-11, 0, 0]); return k.geo(); })(), GLOW, 60, true);
  var seeds = inst(sph(1, 12, 8), new THREE.MeshStandardMaterial({ roughness: 0.35, emissive: 0xffffff, emissiveIntensity: 0.0 }), 150), seedG = null;
  var camp = mesh(PROP.camp(), MATTE); scene.add(camp); var waveM = new THREE.MeshBasicMaterial({ map: X.canvasTex(256, 256, function (x) { var g = x.createRadialGradient(128, 128, 60, 128, 128, 128); g.addColorStop(0, 'rgba(255,214,130,0)'); g.addColorStop(0.72, 'rgba(255,206,110,.22)'); g.addColorStop(0.92, 'rgba(255,240,200,.95)'); g.addColorStop(1, 'rgba(255,214,130,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }), transparent: true, depthWrite: false, toneMapped: false }), waves = [0, 1, 2].map(function () { var o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), waveM.clone()); o.visible = false; o.renderOrder = 3; scene.add(o); return o; });
  var blobT = X.canvasTex(64, 64, function (x) { var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(6,10,20,.6)'); g.addColorStop(0.55, 'rgba(6,10,20,.34)'); g.addColorStop(1, 'rgba(6,10,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }), blobs = null, bn = 0; if (!SOFT) { blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false }), 260); blobs.frustumCulled = false; blobs.renderOrder = 1; scene.add(blobs); }
  function shade(x, y, r) { if (!blobs || bn >= 260) return; M.compose(P3.set(x + r * 0.3, y - r * 0.2, 0.7), Q.identity(), S3.set(r * 2.6, r * 2, 1)); blobs.setMatrixAt(bn++, M); }
  // 불꽃
  var flT = X.canvasTex(64, 128, function (x) { var g = x.createLinearGradient(0,0,0,128);g.addColorStop(0,'rgba(246,109,52,.18)');g.addColorStop(.32,'rgba(251,139,45,.77)');g.addColorStop(.68,'#ffb846');g.addColorStop(.90,'#ffdc76');g.addColorStop(1,'rgba(255,234,155,.65)');x.fillStyle=g; x.beginPath(); x.moveTo(32, 0); x.bezierCurveTo(44, 34, 64, 60, 60, 92); x.bezierCurveTo(56, 128, 8, 128, 4, 92); x.bezierCurveTo(0, 60, 24, 44, 32, 0); x.fill(); }), fl = [0, 1, 2, 3].map(function () { var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flT, transparent: true, depthWrite: false, toneMapped: false })); s.visible = false; scene.add(s); return s; });
  // 별빛 가루: 밤공기에 떠다니는 빛
  var motes = X.stars(LITE ? 24 : 56, [1, 1], [10, 130], 9, 0xc8d3d0); motes.material.toneMapped = false; motes.frustumCulled = false; scene.add(motes);

  /* ---------- 등불지기 ---------- */
  var hero = new THREE.Group(), hb = new THREE.Group(), bow = new THREE.Group(), lan, legs = []; scene.add(hero); hero.add(hb);
  (function () {
    // A lantern warden: no exposed face. The pale hood, gilded ridge and navy split cloak
    // stay identifiable above the glowing mask slits of the pursuing swarm.
    var k=new Kit(),e=new Kit();
    loft(k,[[5,-1,0,6.4,6.9],[15,-1,0,6,6.5],[24,0,0,7,8],[32,-1,0,7.8,10],[35,-1,0,5.7,6.8]],8,[C.iron,'#324e54','#527373','#788f89'],.5);
    // Fanned, split panels hang behind his shoulders, not around his feet; preserve the stride.
    var hems=[[-18,-11,4],[-22,-4,1],[-19,4,4],[-15,13,7]];
    hems.forEach(function(h,i){var y=-8+i*5.2,shade=['#497176','#3b6069','#365762','#61807e'][i];
      poly(k,[[-1,y-3,33],[-4,y+4,33],[h[0]+3,h[1]+3,h[2]+1],h,[h[0]-2,h[1]-3,h[2]+3]],[-13,y,18],[-10,y,19],shade,C.iron);
      branch(k,[[h[0]-1,h[1]-2,h[2]+4,.6],[h[0],h[1],h[2]+1,.65],[h[0]+3,h[1]+3,h[2]+1,.45]],C.brass,4);});
    loft(k,[[16.5,0,0,7.2,7.8],[19.4,0,0,7,7.8]],8,'#594638',.5);
    block(k,[6.2,-2,18],[2.7,4,3.4],C.gold,[0,0,-.18]);
    for(var i=0;i<3;i++)poly(k,[[7,-6+i*3,27],[8,-4+i*3,29],[8,-2+i*3,25],[7,-3+i*3,22]],[9,-4+i*3,25],[6,-4+i*3,25],i%2?C.slate:C.pewter);
    [-1,1].forEach(function(s){
      shell(k,-.5,s*8.5,29,6.7,5.6,4.1,[C.iron,C.slate,s<0?'#b8bca9':'#9baaa5']);
      branch(k,[[1,s*9,28,3.6],[0,s*12,22,2.9],[6,s*12.5,19,2.3]],[C.iron,C.slate]);
    });
    // Faceted hood swept backwards. A second dark pointed shell is the face opening;
    // the asymmetric faceplate and ochre seam read from both front and back.
    loft(k,[[31.5,-1,0,6.5,7.5],[35,-1.8,0,9,9],[43,-2.3,0,9.6,9],[48,-3.2,0,7.8,7.6],[52,-5.9,0,3,3]],8,['#818b84','#a4aa9b','#b5baab','#d1cbb5'],.5);
    poly(k,[[4,-7.8,42],[6,-6.8,47],[9,0,48.5],[6,6.8,47],[4,7.8,42],[6,5,36],[7,0,31],[6,-5,36]],[10.9,0,41],[3,0,41],C.soot,C.iron);
    [-1,1].forEach(function(s){branch(k,[[8.8,s*1,47.4,1],[6,s*6.9,46.5,.85],[4.2,s*7.9,41,.65]],C.brass,4);branch(k,[[10.5,s*.5,42.2,.45],[9.3,s*3.5,42.2,.5],[6.7,s*5.8,42.3,.35]],C.pewter,4);
      branch(e,[[10.8,s*.2,42.5,.38],[9.4,s*3.4,42.55,.40],[7.2,s*5.5,42.5,.18]],'#ffe2a2',4);
      for(var f=0;f<3;f++)branch(k,[[9.9-f*.25,s*(1.55+f*1.15),40.4-f*.45,.24],[8.85-f*.37,s*(1.5+f*.86),36.7-f*.37,.2]],'#8e9a92',4);});
    branch(k,[[8.1,0,48,1.4],[-2,0,52.3,1.6],[-6.8,0,52.5,1.3],[-11.1,0,48.6,.7]],C.gold,5);
    poly(k,[[-5,-4,51],[-4,4,50],[-16,3,43],[-19,0,39],[-15,-3,44]],[-12,0,47],[-10,0,45],C.ash,C.slate);
    // Seams on the hood, shoulder lames and cuffs remain visible in the close-up key art.
    [-1,1].forEach(function(s){
      branch(k,[[-7.7,s*3,50.8,.40],[-8.9,s*5.5,47.8,.49],[-9.3,s*5.7,43,.44],[-8.6,s*5.2,36,.30]],C.slate,4);
      for(var j=0;j<3;j++){var zz=29-j*1.35;branch(k,[[3.5,s*(10+j*.2),zz,.65],[-1,s*(13.4-j*.2),zz-.25,.52],[-5,s*10,zz-.6,.42]],[C.pewter,C.slate],4);}
      shell(k,5,s*12,19.7,3.4,2.5,2.5,[C.iron,C.slate,C.pewter]);
      for(var j=0;j<2;j++)block(k,[4-j*1.8,s*11.6,21+j],[1.0,4.4,2.2],C.brass,[s*.15,-.4,0]);
      for(var j=0;j<3;j++)branch(k,[[3.3-j*2,s*(6-j*.25),17,0.5],[.6-j*2,s*(7.3+j*.42),10-j,.4],[-2-j*2,s*(8+j*.49),6-j*.6,.22]],C.slate,4);
    });
    branch(k,[[10.9,0,42.5,.48],[10.4,0,39.4,.51],[8.4,0,34.2,.3]],C.brass,4);
    // Cross-body baldric, shoulder clasp, field satchel.
    branch(k,[[3,-8,31,1.3],[7,-5,27,1.3],[7.2,0,23,1.3],[5,6,18,1.2]],'#684d36',4);
    shell(k,3,-8,31,2.5,2.3,2,[C.brass,C.gold,C.paper]);block(k,[-1,7,16],[6,4,5.8],C.rust,[.1,-.13,0]);
    // Human rather than chibi proportions: lengthen the patrol coat and narrow the hood.
    // Apply to both the cloth and its inlaid lamp slit, before baking the stationary parts.
    [k,e].forEach(function(g){for(var q=0;q<g.p.length;q+=3){
      var z=g.p[q+2],hood=Math.min(1,Math.max(0,(z-31)/6)),a=1-hood*.15;
      g.p[q]*=a;g.p[q+1]*=a;g.p[q+2]=z<=31?z*1.13:35.03+(z-31)*.78;
    }});
    hb.add(mesh(k.geo(),MATTE));hb.add(mesh(e.geo(),GLOW,true));
    [-1,1].forEach(function(s){var kk=new Kit();loft(kk,[[.7,2,0,5,2.9],[3.9,1,0,5.1,3],[6.2,-1,0,3.2,2.6],[13,-1,0,2.9,2.8]],5,[C.soot,C.iron,'#626a65'],.17);
      poly(kk,[[4.2,-2.1,2],[6.4,-1.5,2],[6.8,0,1.6],[6.4,1.5,2],[4.2,2.1,2],[2.5,0,4.5]],[4.5,0,4.6],[4.7,0,1.2],C.slate,C.iron);
      branch(kk,[[2,s*1.8,5.1,.6],[2.4,s*2.1,8.8,.65],[2,s*2.1,11.2,.4]],C.slate,4);
      block(kk,[0,0,7.1],[5.5,5.5,1.05],C.brass);var o=mesh(kk.geo(),MATTE);o.position.set(0,s*4.2,0);hero.add(o);legs.push(o);});
    k=new Kit();
    branch(k,[[3,-15,2,.5],[9,-12,2,1.65],[14,-6,1,1.8],[15,0,1,2],[14,6,1,1.8],[9,12,2,1.65],[3,15,2,.5]],[C.pewter,C.brass,C.brass,C.brass,C.brass,C.pewter]);
    branch(k,[[3,-15,2,.35],[2,0,1,.4],[3,15,2,.35]],C.paper,4);
    block(k,[9,0,1],[18,2.6,2.6],C.iron);block(k,[4,0,0],[5,4.5,4.3],C.pewter);
    bow.add(mesh(k.geo(),MATTE));bow.position.set(6,-7,24);hb.add(bow);
    lan=new THREE.Group();k=new Kit();e=new Kit();
    loft(k,[[0,0,0,4.6,4.6],[2.9,0,0,5.4,5.4],[4.2,0,0,4.3,4.3]],5,[C.iron,C.brass]);
    loft(k,[[13,0,0,5.4,5.4],[15.2,0,0,5,5],[17.7,0,0,2.3,2.3]],5,[C.brass,C.slate]);
    for(i=0;i<5;i++){var a=i*TAU/5;branch(k,[[Math.cos(a)*4,Math.sin(a)*4,3,.65],[Math.cos(a)*4.7,Math.sin(a)*4.7,13,.65]],C.iron,4);}
    branch(k,[[0,-3,15,.7],[0,-3.7,19,.7],[0,0,21,.75],[0,3.7,19,.7],[0,3,15,.65]],C.brass,4);
    loft(e,[[3.8,0,0,3.4,3.4],[5,0,0,4,4],[11.7,0,0,4.3,4.3],[13.2,0,0,3.5,3.5]],5,['#ffb33d','#ffcf6c','#fff0bd']);
    lan.add(mesh(k.geo(),SHINY));lan.add(mesh(e.geo(),GLOW,true));lan.position.set(3,-15,8.7);hb.add(lan);
  })();
  var halo = X.glow('#ffbe6a', 150, 0.5); halo.material.toneMapped = false; scene.add(halo);

  /* ---------- 시간에 따른 빛 ---------- */
  var KEY = [ // [때, 해 색, 세기, 하늘 색, 땅 색, 세기, 등불 세기]
    [0, 0xffdbc1, 2.3, 0xe2e7eb, 0x7a8582, 1.52, 0.58, 0xe5e9e4],
    [0.13, 0xc2ccd4, 2.08, 0xb3c6d4, 0x71797b, 1.57, 0.82, 0xdce3e5],
    [0.24, 0xc5d8ec, 2.16, 0xadc8db, 0x687982, 1.56, 1, 0xc2d2d9],
    [0.73, 0xc5d8ec, 2.16, 0xadc8db, 0x687982, 1.56, 1, 0xc2d2d9],
    [0.87, 0xe3bfaf, 2.22, 0xbac8d4, 0x77827f, 1.54, 0.73, 0xdad9d8],
    [1, 0xffd8a6, 2.78, 0xf0e6d2, 0x8e9180, 1.72, 0.25, 0xfbf1d9]
  ], c1 = new THREE.Color(), c2 = new THREE.Color();
  function light(t) { var i = 0; while (i < KEY.length - 2 && t > KEY[i + 1][0]) i++; var a = KEY[i], b = KEY[i + 1], k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))); sun.color.set(a[1]).lerp(c1.set(b[1]), k); sun.intensity = a[2] + (b[2] - a[2]) * k; hemi.color.set(a[3]).lerp(c1.set(b[3]), k); hemi.groundColor.set(a[4]).lerp(c2.set(b[4]), k); hemi.intensity = a[5] + (b[5] - a[5]) * k; gM.color.set(a[7]).lerp(c1.set(b[7]), k); return a[6] + (b[6] - a[6]) * k; }

  function put(o, x, y, z, rz, sx, sy, sz, ry, rx) { if (o.count >= o.instanceMatrix.count) return -1; EU.set(rx || 0, ry || 0, rz || 0); M.compose(P3.set(x, y, z), Q.setFromEuler(EU), S3.set(sx, sy, sz)); o.setMatrixAt(o.count, M); return o.count++; }
  function done(o) { o.visible = o.count > 0; if (o.count) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; } }
  var TINT = { grunt: [[1, 1, 1], [1.25, 0.72, 0.86], [0.7, 1.12, 1.1]], fast: [[1, 1, 1], [0.86, 0.8, 0.78], [1.05, 0.95, 0.8]], ranged: [[1, 1, 1], [1.1, 1, 0.75], [0.9, 0.85, 1.3]], tank: [[1, 1, 1], [1.1, 0.95, 0.85], [0.85, 0.95, 1.1]] }, W1 = [1, 1, 1], ez = 0;
  var lx = 0, ly = 0, up = 0;
  function update(st, dt, shake, time) {
    var W = st.W, H = st.H, cx = st.cx, cy = st.cy, i, j, b, o, f, k, x, y, z, s, P = st.P; bn = 0; cam.setEye(W / 2, H / 2 + 1300, D); cam.fitPlane(W, H, shake ? shake[0] : 0, shake ? shake[1] : 0);
    if (!gT) { gT = new THREE.CanvasTexture(st.ground); gT.colorSpace = THREE.SRGBColorSpace; gT.wrapS = gT.wrapT = THREE.RepeatWrapping; gT.anisotropy = LITE ? 2 : 4; gM.map = gT; if (!LITE) { gM.bumpMap = gT; gM.bumpScale = 1.4; } gM.needsUpdate = true; }
    ground.scale.set(W + 8, H + 8, 1); ground.position.set(W / 2, -H / 2, 0); gT.repeat.set((W + 8) / 512, (H + 8) / 512); gT.offset.set((cx - 4) / 512, 1 - ((cy + H + 4) / 512) % 1);
    var lk = light(st.tod); if (st.choosing) sun.intensity *= 0.8; sun.position.set(W / 2 - 350, -H / 2 - 290, 730); sun.target.position.set(W / 2, -H / 2, 0); if (SOFT && up !== W + H) { up = W + H; var sc = sun.shadow.camera, r = Math.hypot(W, H) / 2 + 60; sc.left = sc.bottom = -r; sc.right = sc.top = r; sc.updateProjectionMatrix(); }
    for (i in F) { F[i].count = 0; E[i].count = 0; } for (i in R) R[i].count = 0; gems.count = gemT.count = chests.count = hearts.count = axes.count = arrows.count = seeds.count = 0;
    st.eachProp(130, function (p) { o = R[PN[p.k]]; x = p.x - cx; y = -(p.y - cy); s = p.s; var sw = p.k === 0 || p.k === 3 ? Math.sin(time * 1.3 + p.id) * 0.025 : 0; j = put(o, x, y, 0, p.k === 5 ? (p.a - 3) * 0.12 : p.a, s, s, s, sw, sw * 0.7); if (j >= 0) { k = 0.88 + hash(p.id) * 0.24; o.setColorAt(j, tc.setRGB(k, k, k * 0.96)); } if (p.r) shade(x, y, p.r * 1.3); });
    // 적
    for (i = 0; i < st.foes.length; i++) {
      f = st.foes[i]; x = f.x - cx; y = -(f.y - cy); if (x < -130 || x > W + 130 || y > 170 || y < -H - 230) continue; var nm = f.tp === 'boss' ? 'boss' + Math.max(1, Math.min(3, f.n)) : f.tp, big = f.tp === 'boss' || f.tp === 'elite'; o = F[nm]; if (!o) continue;
      var ph = f.t * (f.tp === 'fast' ? 9 : f.tp === 'tank' ? 4 : big ? 3.4 : 6), h = f.tp === 'fast' ? 3.3 : f.tp === 'grunt' ? 1.9 : f.tp === 'ranged' ? 2.5 : big ? 1.5 : 1.1, hop = Math.abs(Math.sin(ph)), slow = f.slow > 0 ? 0.6 : 1; z = hop * h * slow; var sq = 1 - (1 - hop) * (big ? 0.012 : 0.026), rl = Math.sin(ph) * (f.tp === 'tank' || big ? 0.035 : 0.055), pt = 0, sx = 1;
      if (f.tele > 0) { sq *= 0.86; x += Math.sin(time * 60) * 1.6; z = 0; } if (f.chg > 0) { pt = 0.22; sx = 1.14; z = 4; } if (f.aim > 0) { pt = -0.25 * (0.65 - f.aim) / 0.65; } if (f.slam > 0) z += Math.sin(f.slam / 0.5 * Math.PI) * 26; if (f.hit > 0) { pt -= 0.2; sq *= 0.92; } k = Math.min(1, f.born * 3.2); s = (0.3 + 0.7 * k) * (big ? 1.04 : 1.14);
      j = put(o, x, y, z, -f.a, s * sx * (2 - sq), s * (2 - sq), s * sq, pt, rl); if (j < 0) continue; var t = (TINT[f.tp] || [W1])[f.v] || W1, w = f.hit > 0.02 ? 1.6 + f.hit * 14 : 1; tc.setRGB(t[0] * w, t[1] * w, t[2] * w); if (f.slow > 0) tc.lerp(tc2.set('#8fb4ff'), 0.35); o.setColorAt(j, tc); E[nm].setMatrixAt(j, M); E[nm].count = o.count; k = f.tele > 0 ? 1.6 : 1; E[nm].setColorAt(j, tc.setRGB(k, k * (f.tele > 0 ? 0.6 : 1), k * (f.tele > 0 ? 0.5 : 1))); shade(x, y, f.r);
    }
    for (i = 0; i < st.bodies.length; i++) { b = st.bodies[i]; o = F[b.tp === 'boss' ? 'boss' + Math.max(1, Math.min(3, b.n)) : b.tp]; if (!o) continue; k = Math.min(1, (b.d - b.t) * 5); j = put(o, b.x - cx, -(b.y - cy), b.z + 4, -b.a, k, k, k, -b.r, 0); if (j >= 0) { t = (TINT[b.tp] || [W1])[b.v] || W1; w = b.t < 0.08 ? 3 : 0.9; o.setColorAt(j, tc.setRGB(t[0] * w, t[1] * w, t[2] * w)); } }
    for (i in F) { done(F[i]); done(E[i]); } for (i in R) done(R[i]);
    // 주울 것
    for (i = 0; i < st.gems.length; i++) { b = st.gems[i]; x = b.x - cx; y = -(b.y - cy); if (x < -20 || x > W + 20 || y > 20 || y < -H - 30) continue; s = b.v > 3 ? 1.5 : b.v > 1 ? 1.2 : 0.95; z = 3 + Math.abs(Math.sin(time * 3.4 + b.x)) * 6; tc.set(b.v > 3 ? '#ffb02e' : b.v > 1 ? '#8ae05a' : '#7ad2ff'); j = put(gems, x, y, z + 3, time * 2 + b.x, s * 0.66, s * 0.66, s * 0.66); if (j >= 0) gems.setColorAt(j, tc); j = put(gemT, x, y, z, time * 2 + b.x, s, s, s); if (j >= 0) gemT.setColorAt(j, tc); }
    for (i = 0; i < st.chests.length; i++) { b = st.chests[i]; k = Math.min(1, b.t * 3); put(chests, b.x - cx, -(b.y - cy), Math.abs(Math.sin(b.t * 4)) * 5, -Math.PI / 2 + Math.sin(b.t * 2) * 0.2, k * 1.15, k * 1.15, k * 1.15); shade(b.x - cx, -(b.y - cy), 20); }
    for (i = 0; i < st.hearts.length; i++) { b = st.hearts[i]; k = 1.2 + Math.sin(b.t * 7) * 0.12; put(hearts, b.x - cx, -(b.y - cy), 4 + Math.sin(b.t * 3) * 3, Math.sin(b.t * 2) * 0.5, k, k, k); }
    for (i = 0; i < st.blades.length; i++) { b = st.blades[i]; put(axes, b.x - cx, -(b.y - cy), 16, -time * 15 * (b.j ? -1 : 1) - i, 1.12, 1.12, 1.12); shade(b.x - cx, -(b.y - cy), 12); }
    for (i = 0; i < st.shots.length; i++) { b = st.shots[i]; put(arrows, b.x - cx, -(b.y - cy), 16, -b.a, 1, 1, 1); }
    for (i = 0; i < st.seeds.length; i++) { b = st.seeds[i]; s = b.b ? 9 : 7.4; j = put(seeds, b.x - cx, -(b.y - cy), 12, 0, s, s, s); if (j >= 0) seeds.setColorAt(j, tc.set(b.b ? '#ff8a34' : '#ff5a92').multiplyScalar(1.8)); shade(b.x - cx, -(b.y - cy), 7); }
    [gems, gemT, chests, hearts, axes, arrows, seeds].forEach(done);
    // 종소리
    for (i = 0; i < 3; i++) { o = waves[i]; b = st.rings[i]; o.visible = !!b; if (b) { o.position.set(b.x - cx, -(b.y - cy), 3); o.scale.set(b.r, b.r, 1); o.material.opacity = Math.max(0, 1 - b.t / 0.62); } }
    // 모닥불
    f = st.fire; camp.visible = !!f; for (i = 0; i < 4; i++) fl[i].visible = !!f && (f.lit > 0 || (f.k > 0.15 && i < 2)); fireL.intensity = 0; if (f) { x = f.x - cx; y = -(f.y - cy); camp.position.set(x, y, 0); s = f.lit > 0 ? Math.min(1, f.lit) : f.k * 0.55; for (i = 0; i < 4; i++) { fl[i].position.set(x + (i - 1.5) * 9 * s, y - 4 + (i % 2) * 6, 14 + 30 * s); fl[i].scale.set((34 + Math.sin(time * 15 + i * 2) * 6) * s, (82 + Math.sin(time * 12 + i * 3) * 16) * s, 1); } fireL.position.set(x, y, 60); fireL.intensity = s * (1000 + 160 * Math.sin(time * 13) * Math.sin(time * 7)); }
    // 등불지기
    hero.visible = halo.visible = !!P && !st.dead && !st.over; if (P) {
      x = P.x - cx; y = -(P.y - cy); var mv = P.mv > 0.05, wk = P.walk * 0.055, dash = P.dashT > 0; hero.position.set(x, y, dash ? 8 : 0); var ta = mv ? P.a : P.aim, da = ((ta - lx + Math.PI * 3) % TAU) - Math.PI; lx += da * Math.min(1, dt * 12); hero.rotation.set(0, 0, -lx); hb.position.z = mv ? Math.abs(Math.sin(wk)) * 3.4 : Math.sin(time * 2.4) * 0.8; hb.rotation.set(mv ? Math.sin(wk) * 0.07 : 0, dash ? (0.18 - P.dashT) / 0.18 * TAU : mv ? 0.14 : 0, 0); if (dash) hb.position.z += 10; legs.forEach(function (l, n) { l.position.x = mv ? Math.sin(wk + n * Math.PI) * 6 : 0; l.position.z = mv ? Math.max(0, Math.cos(wk + n * Math.PI)) * 4 : 0; });
      var ba = ((P.aim - lx + Math.PI * 3) % TAU) - Math.PI; bow.rotation.z = -Math.max(-1.7, Math.min(1.7, ba)); bow.position.x = 6 - P.rec * 4; lan.rotation.set(Math.sin(time * 3 + 1) * 0.16 + (mv ? Math.sin(wk) * 0.2 : 0), Math.sin(time * 2.6) * 0.14, 0); hero.scale.setScalar(1.34); if (P.inv > 0 && P.inv < 9 && Math.floor(P.inv * 14) % 2) hero.visible = false; shade(x, y, 14);
      lamp.position.set(x + 14, y - 30, 108); lamp.intensity = lk * (1700 + Math.sin(time * 9) * 40 + (st.fever ? 420 : 0)); halo.position.set(x, y, 20); halo.material.opacity = 0.25 * lk; halo.scale.setScalar((st.fever ? 230 : 160) + Math.sin(time * 8) * 6);
    } else lamp.intensity = 0;
    boomL.position.set(st.fx - cx, -(st.fy - cy), 90); boomL.intensity = st.fl * 1500;
    motes.visible = st.night > 0.3; motes.scale.set(W * 1.1, H * 1.1, 1); motes.position.set(W / 2 - ((cx * 0.6 + time * 9) % 60), -H / 2 + ((cy * 0.6) % 60), 0); motes.material.opacity = 0.28 * st.night * (0.75 + 0.25 * Math.sin(time * 1.7));
    if (blobs) { blobs.count = bn; blobs.instanceMatrix.needsUpdate = true; }
  }
  function warm(r, ok) {
    var st = Arcade.G3D.state(), hid = []; update(st, 0.016, [0, 0], 0); scene.traverse(function (o) { if (!o.visible) { hid.push(o); o.visible = true; } if (o.isInstancedMesh && !o.count) { o.count = 1; o.setMatrixAt(0, M.makeTranslation(-2000, 0, 0)); o.instanceMatrix.needsUpdate = true; } }); r.render(scene, cam); hid.forEach(function (o) { o.visible = false; }); ok();
  }
  return { camera: cam, update: update, warm: warm, models: { F: F, E: E, R: R, PROP: PROP, hero: hero, camp: camp, chests: chests, hearts: hearts, axes: axes, gems: gems, light: light, lamp: lamp, sun: sun, ground: ground, motes: motes, halo: halo, MATTE: MATTE, SHINY: SHINY, GLOW: GLOW } };
});
