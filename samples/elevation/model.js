(function(){
  var vp=document.getElementById("vp"), loading=document.getElementById("loading");
  if(typeof THREE==="undefined"){ loading.textContent="3D library could not load."; return; }
  var NIGHT=/[?&]night\b/.test(location.search);
  var DUSK=NIGHT||!/[?&]day\b/.test(location.search);
  var QTIER=(function(){
    var f=(location.search.match(/[?&]q=(low|med|high)/)||[])[1]; if(f) return f;
    var cores=navigator.hardwareConcurrency||4,
        mem=navigator.deviceMemory||4,
        coarse=!!(window.matchMedia&&matchMedia("(pointer:coarse)").matches);
    if(coarse||cores<=4||mem<=4) return "low";
    if(cores<=8) return "med";
    return "high";
  })();
  var QP={ low :{dpr:1.0, msaa:0, sao:true,  sm:1024, pl:6,  popS:.46, popSeg:.22, disp:false},
           med :{dpr:1.25,msaa:2, sao:true,  sm:2048, pl:10, popS:.70, popSeg:.42, disp:true },
           high:{dpr:1.5, msaa:2, sao:true,  sm:2048, pl:16, popS:1,   popSeg:.70, disp:true } }[QTIER];
  (function(){ var o=(location.search.match(/[?&]pl=(\d+)/)||[])[1]; if(o!==undefined) QP.pl=+o; })();
  if(QTIER==="low"&&window.devicePixelRatio>2) QP.dpr=1.5;
  window.__q=QTIER;
  var CS_SRGB = THREE.SRGBColorSpace || null;
  function cs(t){ if(!t) return t;
    if(CS_SRGB) t.colorSpace=CS_SRGB; else if(THREE.sRGBEncoding) t.encoding=THREE.sRGBEncoding;
    return t; }
  var GF=10.25, F2F=11.6667;
  var TERR=57.1667;
  var BW=37, BD=76, BAL=5;
  var FRONT=BD/2, LEFTX=-BW/2;
  var L=[
    {y:0,h:GF,open:true},
    {y:GF,h:F2F},
    {y:GF+F2F,h:F2F},
    {y:GF+F2F*2,h:F2F},
    {y:GF+F2F*3,h:TERR-(GF+F2F*3)}
  ];
  var TOP=TERR;
  function cv(w,h,draw){ var c=document.createElement("canvas"); c.width=w; c.height=h; draw(c.getContext("2d"),w,h);
    var t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4; return t; }
  var texStone=cv(512,512,function(x,w,h){
    x.fillStyle="#f3ece0"; x.fillRect(0,0,w,h);
    for(var d=0;d<10;d++){ var dx=Math.random()*w, dy=Math.random()*h, dr=160+Math.random()*200;
      [-w,0,w].forEach(function(ox){ var g3=x.createRadialGradient(dx+ox,dy,0,dx+ox,dy,dr);
        g3.addColorStop(0,Math.random()<.5?"rgba(230,226,216,.20)":"rgba(255,255,252,.24)");
        g3.addColorStop(1,"rgba(255,255,255,0)"); x.fillStyle=g3; x.fillRect(dx+ox-dr,dy-dr,dr*2,dr*2); }); }
    for(var k=0;k<40000;k++){ var a=.022+Math.random()*.05;
      x.fillStyle="rgba("+(Math.random()<.5?"212,208,198":"255,255,253")+","+a.toFixed(3)+")";
      x.fillRect(Math.random()*w,Math.random()*h,1.3,1.3); }
  });
  var texMarble=cv(512,512,function(x,w,h){
    x.fillStyle="#f7f4ee"; x.fillRect(0,0,w,h);
    for(var b=0;b<9;b++){
      var cx=Math.random()*w, cy=Math.random()*h, r=120+Math.random()*190;
      var g=x.createRadialGradient(cx,cy,0,cx,cy,r);
      g.addColorStop(0,"rgba(214,210,201,.30)"); g.addColorStop(1,"rgba(214,210,201,0)");
      x.fillStyle=g; x.fillRect(cx-r,cy-r,r*2,r*2); }
    function vein(x0,y0,len,ang,wid,al){
      x.strokeStyle="rgba(150,148,142,"+al+")"; x.lineWidth=wid; x.beginPath(); x.moveTo(x0,y0);
      var px=x0, py=y0, a=ang;
      for(var i=0;i<len;i++){ a+=(Math.random()-.5)*.34; px+=Math.cos(a)*9; py+=Math.sin(a)*9; x.lineTo(px,py); }
      x.stroke();
      if(wid>1.5) for(var k=0;k<3;k++) vein(x0+Math.random()*len*6,y0+Math.random()*40-20,(len*.4)|0,ang+(Math.random()-.5),wid*.45,(parseFloat(al)*.7).toFixed(2));
    }
    for(var v=0;v<7;v++) vein(Math.random()*w,Math.random()*h,26+Math.random()*26,-.55+Math.random()*.5,1.1+Math.random()*2.0,(.18+Math.random()*.22).toFixed(2));
    for(var p=0;p<9000;p++){ x.fillStyle="rgba(176,172,164,"+(Math.random()*.035).toFixed(3)+")"; x.fillRect(Math.random()*w,Math.random()*h,1.2,1.2); }
  });
  var texFlute=cv(128,32,function(x,w,h){
    x.fillStyle="#f2efe6"; x.fillRect(0,0,w,h);
    for(var i=0;i<w;i+=5){ x.fillStyle="rgba(146,142,132,.50)"; x.fillRect(i,0,1.6,h);
      x.fillStyle="rgba(190,186,176,.26)"; x.fillRect(i+1.6,0,1.4,h);
      x.fillStyle="rgba(255,255,252,.60)"; x.fillRect(i+3.2,0,1.3,h); }
  });
  texFlute.repeat.set(26,1);
  var texHex=cv(128,110,function(x,w,h){
    x.fillStyle="#cfc8ba"; x.fillRect(0,0,w,h);
    x.strokeStyle="rgba(50,45,38,.55)"; x.lineWidth=2.5;
    function hex(cx,cy,r){ x.beginPath(); for(var i=0;i<6;i++){ var a=Math.PI/180*(60*i-30);
      var px=cx+r*Math.cos(a), py=cy+r*Math.sin(a); i?x.lineTo(px,py):x.moveTo(px,py);} x.closePath(); x.stroke(); }
    for(var r2=0;r2<4;r2++) for(var c2=0;c2<4;c2++) hex(c2*32+(r2%2?16:0),r2*28,17);
  });
  texHex.repeat.set(3,5);
  var texDia=cv(256,256,function(x,w,h){
    x.clearRect(0,0,w,h); x.lineCap="square";
    for(var pass=0;pass<2;pass++){
      x.strokeStyle = pass ? "rgba(146,141,129,.5)" : "#f6f2e8";
      x.lineWidth   = pass ? 8 : 34;
      var off       = pass ? 5 : 0;
      for(var c=-256;c<=512;c+=128){
        x.beginPath(); x.moveTo(-40,c-40+off);   x.lineTo(w+40,c+w+40+off); x.stroke();
        x.beginPath(); x.moveTo(-40,c+40+off);   x.lineTo(w+40,c-w-40+off); x.stroke();
      }
    }
  });
  var POPW=1024, POPH=2150;
  var POPRF=/[?&]popr=full\b/.test(location.search);
  var POPFANS=[
    [  90, 215,250,-0.30,0.78],[ 880, 150,238,-0.76,0.72],[ 500, 120,214,-0.52,0.68],
    [ 690, 400,286,-0.62,0.88],[ 215, 455,266,-0.40,0.84],[ 965, 520,248,-0.82,0.74],
    [ 470, 690,304,-0.54,0.94],[  90, 790,254,-0.28,0.80],[ 800, 830,270,-0.72,0.84],
    [ 300,1010,288,-0.44,0.90],[ 640,1120,314,-0.60,0.96],[ 980,1160,244,-0.84,0.72],
    [ 130,1320,268,-0.34,0.82],[ 480,1420,298,-0.50,0.92],[ 850,1480,274,-0.70,0.86],
    [ 250,1690,284,-0.42,0.88],[ 660,1790,318,-0.58,0.98],[ 975,1830,252,-0.80,0.74],
    [ 110,1980,260,-0.30,0.80],[ 520,2090,306,-0.52,0.94],[ 880,2120,278,-0.72,0.86]
  ];
  var texPOP=cv(Math.round(POPW*QP.popS),Math.round(POPH*QP.popS),function(x,cw,ch){
    x.scale(cw/POPW,ch/POPH);
    (function(w,h){
    x.fillStyle="#d2d0ca"; x.fillRect(0,0,w,h);
    for(var b=0;b<26;b++){ var bx2=Math.random()*w, by=Math.random()*h, br=170+Math.random()*340;
      var bg=x.createRadialGradient(bx2,by,0,bx2,by,br);
      bg.addColorStop(0,"rgba(176,174,168,"+(.05+Math.random()*.06).toFixed(3)+")"); bg.addColorStop(1,"rgba(176,174,168,0)");
      x.fillStyle=bg; x.fillRect(bx2-br,by-br,br*2,br*2); }
    function fan(cx,cy,R,mid,spread){
      var a0=mid-spread/2, a1=mid+spread/2, sw=a1-a0;
      var n=Math.max(8,Math.round(R/19));
      var step=sw/n;
      x.save(); if("filter" in x) x.filter="blur(16px)";
      x.beginPath(); x.moveTo(cx+6,cy+12); x.arc(cx+6,cy+12,R*1.03,a0,a1); x.closePath();
      x.fillStyle="rgba(44,46,54,.55)"; x.fill(); x.restore();
      for(var k=0;k<n;k++){
        var b0=a0+step*k, b1=b0+step, bm=(b0+b1)/2, rr=R*(k%2?.962:1);
        x.beginPath(); x.moveTo(cx,cy); x.arc(cx,cy,rr,b0,b1); x.closePath();
        var fg=x.createLinearGradient(cx+Math.cos(b0)*rr*.74,cy+Math.sin(b0)*rr*.74,
                                      cx+Math.cos(b1)*rr*.74,cy+Math.sin(b1)*rr*.74);
        fg.addColorStop(0,"#8d8d8a"); fg.addColorStop(.16,"#c6c4bd");
        fg.addColorStop(.50,"#fbfaf6"); fg.addColorStop(.84,"#d6d4cd"); fg.addColorStop(1,"#97968f");
        x.fillStyle=fg; x.fill();
        var lx=cx+Math.cos(bm)*rr, ly=cy+Math.sin(bm)*rr, lr=step*rr*.50;
        x.beginPath(); x.arc(lx,ly,lr,0,Math.PI*2);
        var tg=x.createLinearGradient(lx-lr,ly-lr,lx+lr,ly+lr);
        tg.addColorStop(0,"#fdfcf8"); tg.addColorStop(1,"#b3b1ab"); x.fillStyle=tg; x.fill();
        x.beginPath(); x.moveTo(cx,cy); x.lineTo(cx+Math.cos(b1)*rr*1.02,cy+Math.sin(b1)*rr*1.02);
        x.lineWidth=Math.max(1.8,step*rr*.085); x.strokeStyle="rgba(40,42,50,.58)"; x.stroke();
        for(var q=1;q<4;q++){ var qa=b0+step*q/4;
          x.beginPath(); x.moveTo(cx,cy); x.lineTo(cx+Math.cos(qa)*rr,cy+Math.sin(qa)*rr);
          x.lineWidth=.9; x.strokeStyle="rgba(72,74,82,.20)"; x.stroke(); }
      }
      x.save(); x.beginPath(); x.moveTo(cx,cy); x.arc(cx,cy,R*1.05,a0,a1); x.closePath(); x.clip();
      var hg=x.createRadialGradient(cx,cy,0,cx,cy,R*.34);
      hg.addColorStop(0,"rgba(38,40,48,.80)"); hg.addColorStop(1,"rgba(38,40,48,0)");
      x.fillStyle=hg; x.fillRect(cx-R,cy-R,R*2,R*2); x.restore();
      x.beginPath(); x.arc(cx,cy,R*1.004,a0,a1); x.lineWidth=3.4; x.strokeStyle="rgba(50,52,60,.40)"; x.stroke();
      x.beginPath(); x.arc(cx,cy,R*.055,0,Math.PI*2); x.fillStyle="#8b8a85"; x.fill();
    }
    var P=Math.PI;
    POPFANS.forEach(function(f){ fan(f[0],f[1],f[2],P*f[3],P*f[4]); });
    for(var t=0;t<Math.round(60000*QP.popS*QP.popS);t++){ x.fillStyle="rgba("+(Math.random()<.5?"104,106,106":"255,255,252")+","+(Math.random()*.07).toFixed(3)+")";
      x.fillRect(Math.random()*w,Math.random()*h,1.5,1.5); }
    })(POPW,POPH);
  });
  texPOP.wrapS=texPOP.wrapT=THREE.ClampToEdgeWrapping; texPOP.anisotropy=8;
  var texBalus=cv(64,64,function(x,w,h){
    x.clearRect(0,0,w,h);
    x.fillStyle="#f8f6f0"; x.fillRect(0,0,w,5); x.fillRect(0,h-6,w,6);
    for(var i=6;i<w;i+=14){ x.fillStyle="#efece4";
      x.beginPath(); x.ellipse(i,h/2,4.6,h/2-7,0,0,Math.PI*2); x.fill();
      x.fillStyle="rgba(120,116,106,.26)"; x.fillRect(i+5,6,1.6,h-12); }
  });
  texBalus.repeat.set(1,1);
  var texBalusL=texBalus.clone(); texBalusL.repeat.set(24,1); texBalusL.needsUpdate=true;
  var texWood=cv(128,128,function(x,w,h){
    x.fillStyle="#5a3a22"; x.fillRect(0,0,w,h);
    for(var i=0;i<w;i+=6){ x.fillStyle="rgba(24,12,6,.55)"; x.fillRect(i,0,1.6,h);
      x.fillStyle="rgba(255,196,130,"+(.05+Math.random()*.1).toFixed(2)+")"; x.fillRect(i+2,0,3,h); }
    for(var j=0;j<260;j++){ x.fillStyle="rgba(30,15,6,.18)"; x.fillRect(Math.random()*w,Math.random()*h,1,6+Math.random()*14); }
  });
  texWood.repeat.set(30,1);
  var texIron=cv(128,64,function(x,w,h){
    x.clearRect(0,0,w,h); x.strokeStyle="#1c1a18"; x.fillStyle="#1c1a18"; x.lineCap="round";
    x.lineWidth=2.4; x.beginPath(); x.moveTo(0,h-6); x.lineTo(w,h-6); x.moveTo(0,8); x.lineTo(w,8); x.stroke();
    for(var k=0;k<4;k++){ var cx=k*32+16;
      x.lineWidth=2.8; x.beginPath(); x.moveTo(cx,2); x.lineTo(cx,h-4); x.stroke();
      x.beginPath(); x.moveTo(cx,0); x.lineTo(cx-3.2,7); x.lineTo(cx+3.2,7); x.closePath(); x.fill();
      x.lineWidth=2.4; x.beginPath(); x.arc(cx-8,h/2+2,8,0,Math.PI*2); x.stroke();
      x.beginPath(); x.arc(cx+8,h/2+2,8,0,Math.PI*2); x.stroke();
      x.lineWidth=2; x.beginPath(); x.arc(cx,h/2+2,5,Math.PI,Math.PI*2); x.stroke();
      x.beginPath(); x.arc(cx,h-14,3.2,0,Math.PI*2); x.fill(); }
  });
  var texPier=cv(64,64,function(x,w,h){
    var gr=x.createLinearGradient(0,0,w,0);
    gr.addColorStop(0,"#cfcac0"); gr.addColorStop(.18,"#efece3"); gr.addColorStop(.5,"#f8f6ef"); gr.addColorStop(.82,"#eeeae1"); gr.addColorStop(1,"#cbc6bc");
    x.fillStyle=gr; x.fillRect(0,0,w,h);
    for(var i=0;i<2200;i++){ x.fillStyle="rgba("+(Math.random()<.5?"186,182,172":"255,255,252")+","+(Math.random()*.04).toFixed(3)+")"; x.fillRect(Math.random()*w,Math.random()*h,1,2); }
  });
  texPier.repeat.set(12,1);
  var texSlat=cv(128,128,function(x,w,h){
    var tones=["#8a5a34","#7d5030","#94643a","#85572f"];
    for(var i=0;i<4;i++){ var x0=i*32;
      var gr=x.createLinearGradient(x0,0,x0+32,0); gr.addColorStop(0,"#6e4527"); gr.addColorStop(.35,tones[i]); gr.addColorStop(.7,tones[(i+1)%4]); gr.addColorStop(1,"#6a4125");
      x.fillStyle=gr; x.fillRect(x0,0,32,h);
      for(var k=0;k<46;k++){ x.fillStyle="rgba("+(Math.random()<.5?"40,20,8":"255,200,140")+","+(.05+Math.random()*.09).toFixed(3)+")";
        x.fillRect(x0+3+Math.random()*26,Math.random()*h,1+Math.random()*1.5,8+Math.random()*34); }
      x.fillStyle="rgba(18,9,4,.92)"; x.fillRect(x0,0,4,h);
      x.fillStyle="rgba(255,205,150,.20)"; x.fillRect(x0+4,0,1.5,h); }
  });
  var scene=new THREE.Scene();
  var T0=performance.now(), TMARK=[];
  function mark(n){ TMARK.push([n, +(performance.now()-T0).toFixed(0)]); }
  window.__t=TMARK;
  var camera=new THREE.PerspectiveCamera(35,4/3,1,1800);
  var renderer=new THREE.WebGLRenderer({antialias:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,QP.dpr));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.autoUpdate=false;
  var shadowDirty=4;
  function markShadows(n){ if((n||2)>shadowDirty) shadowDirty=(n||2); }
  function setOp(mt,o,always){
    if(!mt) return;
    mt.opacity=o;
    var want=!!always||o<.999;
    if(mt.transparent!==want){ mt.transparent=want; mt.needsUpdate=true; }
  }
  function matSig(mt){
    var p=[mt.type,mt.color&&mt.color.getHexString(),mt.roughness,mt.metalness,
      mt.emissive&&mt.emissive.getHexString(),mt.emissiveIntensity,mt.side,mt.transparent,mt.opacity,
      mt.depthWrite,mt.depthTest,mt.alphaTest,mt.blending,mt.vertexColors,mt.flatShading,mt.colorWrite,
      mt.envMapIntensity,mt.clearcoat,mt.clearcoatRoughness,mt.normalScale&&mt.normalScale.x,
      mt.displacementScale,mt.displacementBias,mt.toneMapped,mt.wireframe,mt.fog,mt.dithering,
      mt.premultipliedAlpha,mt.polygonOffset,mt.polygonOffsetFactor,mt.polygonOffsetUnits,
      mt.alphaToCoverage,mt.shadowSide,mt.aoMapIntensity,mt.displacementScale];
    ["map","normalMap","roughnessMap","metalnessMap","aoMap","emissiveMap","alphaMap",
     "displacementMap","envMap","lightMap","bumpMap"].forEach(function(k){ p.push(mt[k]?mt[k].uuid:"-"); });
    return p.join("|");
  }
  function dedupeMaterials(list){
    var bySig={}, freed=0;
    for(var i=0;i<list.length;i++){
      var o=list[i];
      if(!o||!o.isMesh||!o.material||Array.isArray(o.material)) continue;
      if(o.material.isShaderMaterial||o.material.isRawShaderMaterial) continue;
      var k=matSig(o.material);
      if(bySig[k]){ if(bySig[k]!==o.material){ o.material=bySig[k]; freed++; } }
      else bySig[k]=o.material;
    }
    return freed;
  }
  function batchGroup(root,keep){
    var mg=THREE.mergeGeometries;
    if(!mg) return {merged:0,before:0,after:0,note:"mergeGeometries unavailable"};
    var buckets={}, before=0;
    root.traverse(function(o){
      if(!o.isMesh||!o.geometry||!o.material||Array.isArray(o.material)) return;
      if(keep&&keep.has(o)) return;
      if(o.userData&&(o.userData.lid||o.userData.noMerge)) return;
      before++;
      var g=o.geometry, sig=Object.keys(g.attributes).sort().join(",")+(g.index?"|i":"");
      var k=o.material.uuid+"|"+(o.castShadow?1:0)+"|"+(o.receiveShadow?1:0)+"|"+
            (o.renderOrder||0)+"|"+sig+"|"+(o.userData&&o.userData.tri!==undefined?(o.userData.tri?"t":"n"):"-")+
            "|"+(o.userData&&o.userData.ceil?"c":"-")+"|"+(o.userData&&o.userData.shell?"s":"-");
      (buckets[k]||(buckets[k]=[])).push(o);
    });
    var merged=0, after=0;
    Object.keys(buckets).forEach(function(k){
      var list=buckets[k];
      if(list.length<2){ after+=list.length; return; }
      var geos=[], ok=true;
      list.forEach(function(o){
        o.updateWorldMatrix(true,false);
        var mtx=new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(o.matrixWorld);
        var g=o.geometry.clone(); g.applyMatrix4(mtx);
        if(!g.index) g=g.toNonIndexed?g:g;
        geos.push(g);
      });
      var out=null;
      try{ out=mg(geos,false); }catch(e){ ok=false; }
      if(!ok||!out){ geos.forEach(function(g){ g.dispose(); }); after+=list.length; return; }
      var proto=list[0];
      var mesh=new THREE.Mesh(out,proto.material);
      mesh.castShadow=proto.castShadow; mesh.receiveShadow=proto.receiveShadow;
      mesh.renderOrder=proto.renderOrder;
      if(proto.userData&&proto.userData.tri!==undefined) mesh.userData.tri=proto.userData.tri;
      if(proto.userData&&proto.userData.ceil) mesh.userData.ceil=1;
      if(proto.userData&&proto.userData.shell) mesh.userData.shell=1;
      mesh.userData.batched=list.length;
      root.add(mesh);
      list.forEach(function(o){ if(o.parent) o.parent.remove(o); o.geometry.dispose(); });
      geos.forEach(function(g){ g.dispose(); });
      merged+=list.length; after+=1;
    });
    return {before:before, after:after, merged:merged};
  }
  function normaliseTransparency(root){
    var seen={}, cleared=0;
    root.traverse(function(o){
      if(!o.isMesh||!o.material) return;
      (Array.isArray(o.material)?o.material:[o.material]).forEach(function(mt){
        if(!mt||seen[mt.uuid]) return; seen[mt.uuid]=1;
        if(mt.transparent && mt.opacity>=.999 && mt.depthWrite!==false &&
           (mt.blending===undefined||mt.blending===THREE.NormalBlending)){
          mt.transparent=false; mt.needsUpdate=true; cleared++; }
      });
    });
    return cleared;
  }
  renderer.shadowMap.type=(THREE.VSMShadowMap!==undefined)?THREE.VSMShadowMap:THREE.PCFSoftShadowMap;
  var texLeaf=cv(256,256,function(x,w,h){
    x.clearRect(0,0,w,h);
    function leaf(cx,cy,ang,L,W,c0,c1){
      x.save(); x.translate(cx,cy); x.rotate(ang);
      var g=x.createLinearGradient(0,0,0,-L); g.addColorStop(0,c0); g.addColorStop(1,c1);
      x.fillStyle=g; x.beginPath(); x.moveTo(0,0);
      x.quadraticCurveTo(W,-L*.45,0,-L); x.quadraticCurveTo(-W,-L*.45,0,0); x.fill();
      x.strokeStyle="rgba(16,34,12,.45)"; x.lineWidth=1.1;
      x.beginPath(); x.moveTo(0,0); x.lineTo(0,-L*.9); x.stroke(); x.restore();
    }
    var C=[["#2f5120","#4d7d2c"],["#27471c","#43702a"],["#376024","#5d9134"],["#1f3d18","#3b6524"]];
    for(var i=0;i<160;i++){ var k=C[(Math.random()*C.length)|0], L=h*(.22+Math.random()*.30);
      leaf(w*(.10+Math.random()*.80), h*(.74+Math.random()*.28), (Math.random()-.5)*2.3,
           L, L*(.26+Math.random()*.20), k[0], k[1]); }
    for(var j=0;j<70;j++){ var L2=h*(.15+Math.random()*.20);
      leaf(w*(.16+Math.random()*.68), h*(.48+Math.random()*.36), (Math.random()-.5)*2.6,
           L2, L2*.3, "#4a7c30", "#78ad49"); }
  });
  function texRoom(sd){ return cv(256,320,function(x,w,h){
    var P=[["#fff4d4","#dcb886","#b08a56"],["#ffeec2","#d2b084","#a4815a"],["#fff1cc","#d9b78b","#ab8860"],
           ["#ffe9bb","#ccaa7f","#9d7a52"],["#fff7de","#e0bf92","#b4906a"]][sd];
    var N=[["#7a5c3c","#3c2f22","#2a2018"],["#64503c","#332c27","#241e1a"],["#755f44","#38322b","#28231d"],
           ["#6d5742","#352d26","#231d19"],["#7f6549","#3f352c","#2c251e"]][sd];
    var c=DUSK?P:N, warm=c[0], wall=c[1], acc=c[2];
    function a(col,al){ return "rgba("+parseInt(col.substr(1,2),16)+","+parseInt(col.substr(3,2),16)+
                               ","+parseInt(col.substr(5,2),16)+","+al+")"; }
    var g=x.createLinearGradient(0,0,0,h);
    g.addColorStop(0,    DUSK?"#9b7a4c":"#0d0a08");
    g.addColorStop(.115, DUSK?"#c2a070":"#141009");
    g.addColorStop(.145, wall); g.addColorStop(.70, wall);
    g.addColorStop(.74,  acc);  g.addColorStop(.78, DUSK?"#b8936a":"#1b1511");
    g.addColorStop(1,    DUSK?"#8d7049":"#110d0a");
    x.fillStyle=g; x.fillRect(0,0,w,h);
    x.fillStyle=DUSK?"#fffaea":a(warm,.16);
    x.fillRect(w*.06,h*.122,w*.88,h*.018);
    x.strokeStyle=DUSK?"rgba(255,235,200,.16)":"rgba(255,235,200,.05)"; x.lineWidth=1.4;
    x.beginPath(); x.moveTo(0,h*.455); x.lineTo(w,h*.455); x.stroke();
    [[.09,.40],[.60,.91]].forEach(function(q){ x.strokeRect(w*q[0],h*.20,w*(q[1]-q[0]),h*.22); });
    var ax=[.62,.14,.64,.16,.40][sd];
    x.fillStyle=DUSK?"rgba(60,40,22,.55)":"rgba(0,0,0,.45)"; x.fillRect(w*ax,h*.22,w*.24,h*.17);
    x.strokeStyle=DUSK?a(warm,.5):"rgba(180,160,130,.2)"; x.lineWidth=2;
    x.strokeRect(w*ax,h*.22,w*.24,h*.17);
    var px=[.48,.56,.44,.52,.50][sd]*w;
    x.fillStyle=DUSK?"rgba(255,228,180,.50)":"rgba(0,0,0,.35)";
    x.beginPath(); x.moveTo(px,h*.145); x.lineTo(px-w*.055,h*.265); x.lineTo(px+w*.055,h*.265);
    x.closePath(); x.fill();
    if(DUSK){ var pg=x.createRadialGradient(px,h*.27,1,px,h*.27,w*.42);
      pg.addColorStop(0,a(warm,.75)); pg.addColorStop(1,"rgba(0,0,0,0)");
      x.fillStyle=pg; x.fillRect(0,h*.14,w,h*.56); }
    var lx=[.26,.74,.46,.80,.20][sd]*w, ly=h*.50;
    var rg=x.createRadialGradient(lx,ly,2,lx,ly,w*.52);
    rg.addColorStop(0,DUSK?a(warm,.95):a(warm,.32)); rg.addColorStop(1,"rgba(0,0,0,0)");
    x.fillStyle=rg; x.fillRect(0,h*.16,w,h*.58);
    x.fillStyle=DUSK?a(warm,.90):"rgba(90,70,45,.6)";
    x.fillRect(lx-w*.052,ly-h*.055,w*.104,h*.075);
    var fx=[.06,.40,.20,.44,.30][sd]*w, fw=w*.46;
    x.fillStyle=DUSK?"rgba(42,27,14,.62)":"rgba(8,6,5,.72)";
    x.fillRect(fx,h*.545,fw,h*.055);
    x.fillRect(fx,h*.600,fw,h*.115);
    x.fillRect(fx-w*.03,h*.575,w*.05,h*.14);
    x.fillRect(fx+fw-w*.02,h*.575,w*.05,h*.14);
    x.fillStyle=DUSK?a(warm,.22):"rgba(255,235,200,.05)"; x.fillRect(fx,h*.545,fw,2);
    x.fillStyle="rgba(0,0,0,.45)"; x.fillRect(0,h*.735,w,2);
    x.fillStyle=DUSK?"rgba(255,228,190,.12)":"rgba(255,228,190,.03)"; x.fillRect(0,h*.78,w,h*.06);
    x.fillStyle=DUSK?"rgba(70,44,24,.45)":"rgba(0,0,0,.35)";
    x.fillRect(w*.10,h*.845,w*.80,h*.10);
    [0,1].forEach(function(side){
      var x0=side? w*.84 : 0, cw=w*.16;
      x.fillStyle=DUSK?"rgba(255,238,205,.55)":"rgba(10,8,6,.70)";
      x.fillRect(x0,h*.145,cw,h*.60);
      for(var f=0;f<4;f++){ x.fillStyle=DUSK?"rgba(120,86,46,.26)":"rgba(0,0,0,.35)";
        x.fillRect(x0+cw*(f+.5)/4.5,h*.145,1.6,h*.60); } });
    x.fillStyle=DUSK?"rgba(90,66,36,.55)":"rgba(0,0,0,.55)"; x.fillRect(0,h*.145,w,h*.028);
  }); }
  var texRooms=[texRoom(0),texRoom(1),texRoom(2),texRoom(3),texRoom(4)];
  var ROOMM=[];
  for(var ri=0;ri<texRooms.length;ri++){ cs(texRooms[ri]);
    ROOMM.push(new THREE.MeshBasicMaterial({map:texRooms[ri],
      color:new THREE.Color().setScalar(NIGHT?1.55:(DUSK?1.12:1)),toneMapped:true})); }
  if(CS_SRGB) renderer.outputColorSpace=CS_SRGB; else if(THREE.sRGBEncoding) renderer.outputEncoding=THREE.sRGBEncoding;
  [texLeaf,texStone,texFlute,texHex,texDia,texPOP,texBalus,texBalusL,texWood,texSlat,texPier,texIron].forEach(cs);
  var TMQ=((location.search.match(/[?&]tm=(agx|aces|neutral|none)/i)||[])[1]||"agx").toLowerCase();
  var TMS={agx:THREE.AgXToneMapping,aces:THREE.ACESFilmicToneMapping,
           neutral:THREE.NeutralToneMapping,none:THREE.NoToneMapping};
  var TMX=(TMQ==="agx")?(NIGHT?2.18:(DUSK?2.10:0.90)):1.70, exq=(location.search.match(/[?&]ex=([0-9.]+)/)||[])[1];
  if(exq!==undefined&&isFinite(parseFloat(exq))) TMX=parseFloat(exq);
  if(TMS[TMQ]!==undefined){ renderer.toneMapping=TMS[TMQ]; renderer.toneMappingExposure=TMX; }
  else if(THREE.ACESFilmicToneMapping){ renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=.98; }
  renderer.domElement.setAttribute("role","img");
  renderer.domElement.setAttribute("aria-label","Interactive 3D massing model of a residential building over stilt parking. Drag to orbit, scroll or pinch to zoom.");
  vp.appendChild(renderer.domElement);
  var FOGC=NIGHT?0x151b2b:(DUSK?0x6d5560:0xd8b389);
  var POOLO=NIGHT?.62:(DUSK?.30:0);
  scene.fog=new THREE.Fog(FOGC,300,950);
  renderer.setClearColor(FOGC);
  var SUNDIR=NIGHT?new THREE.Vector3(-.46,.60,.34).normalize()
            :DUSK?new THREE.Vector3(-.62,.055,.56).normalize()
                 :new THREE.Vector3(-.56,.275,.60).normalize();
  (function(){ var q=(location.search.match(/[?&]sun=(-?[0-9.]+)/)||[])[1];
    if(q===undefined) return; var a=parseFloat(q)*Math.PI/180;
    if(!isFinite(a)) return; var y=SUNDIR.y, r=Math.sqrt(1-y*y);
    SUNDIR.set(Math.cos(a)*r,y,Math.sin(a)*r); })();
  function qn(k,d){ var m=location.search.match(new RegExp("[?&]"+k+"=([0-9.]+)"));
    return (m&&isFinite(parseFloat(m[1])))?parseFloat(m[1]):d; }
  var SKYK=qn("skyk",.30), SKYG=qn("skyg",1.06), SKYS=qn("skys",1.55), SUNHDR=qn("sunhdr",3.2);
  var SKYKN=qn("skykn",1.45), STARHDR=qn("starhdr",2.6);
  var skyVS="varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }";
  var skyFS=[
    "varying vec3 vD; uniform float uGround,uLin,uInv,uExp,uDusk,uNight,uSkyK,uSkyKN,uSkyG,uSkyS,uSunHDR,uStarHDR; uniform vec3 uSun;",
    "vec3 srgbDec(vec3 c){ return mix(c/12.92,pow((c+0.055)/1.055,vec3(2.4)),step(vec3(0.04045),c)); }",
    "float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }",
    "float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);",
    "  return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y); }",
    "void main(){",
    "  vec3 d=normalize(vD); float h=d.y; vec3 starC=vec3(0.0);",
    "  vec3 sdir=normalize(uSun);",
    "  float az=max(dot(normalize(vec3(d.x,0.0001,d.z)),normalize(vec3(sdir.x,0.0001,sdir.z))),0.0);",
    "  az=pow(az,0.95);",
    "  vec3 zen=mix(vec3(.150,.300,.605),vec3(.045,.080,.235),uDusk);",
    "  vec3 mid=mix(vec3(.405,.560,.800),vec3(.165,.180,.400),uDusk);",
    "  vec3 low=mix(vec3(.760,.800,.880),mix(vec3(.230,.200,.330),vec3(.560,.330,.360),az),uDusk);",
    "  vec3 hzD=mix(vec3(.395,.285,.330),vec3(.900,.470,.230),az);",
    "  vec3 hz =mix(vec3(.880,.845,.775),hzD,uDusk);",
    "  zen=mix(zen,vec3(.0095,.0145,.0385),uNight);",
    "  mid=mix(mid,vec3(.0185,.0265,.0590),uNight);",
    "  low=mix(low,vec3(.0520,.0545,.0960),uNight);",
    "  hz =mix(hz ,mix(vec3(.118,.100,.098),vec3(.205,.150,.105),az),uNight);",
    "  vec3 c=mix(hz,low,smoothstep(0.0,mix(.022,.105,uDusk),h));",
    "  c=mix(c,mid,smoothstep(.015,mix(.115,.230,uDusk),h)); c=mix(c,zen,smoothstep(.085,.52,h));",
    "  if(h<0.0){ vec3 gnd=mix(mix(vec3(.330,.275,.215),vec3(.038,.036,.052),uDusk),vec3(.011,.012,.019),uNight);",
    "    c=mix(hz,gnd,smoothstep(0.0,mix(.075,.40,step(.5,uGround)),-h)); }",
    "  else { vec2 p=d.xz/(h+.10);",
    "    float n=vn(p*vec2(.55,1.7))*.52+vn(p*vec2(1.4,4.2)+7.3)*.30+vn(p*vec2(3.3,9.1)+2.1)*.18;",
    "    float cov=smoothstep(.46,.70,n)*smoothstep(.015,.10,h)*(1.0-smoothstep(.55,.95,h));",
    "    float top=smoothstep(.60,.76,n);",
    "    vec3 cBase=mix(mix(vec3(.62,.64,.72),vec3(.235,.175,.300),uDusk),mix(vec3(.55,.60,.72),vec3(.150,.135,.270),uDusk),smoothstep(.1,.5,h));",
    "    vec3 cLit =mix(mix(vec3(1.02,.97,.90),vec3(1.06,.560,.420),uDusk),mix(vec3(1.00,.99,.98),vec3(.760,.440,.520),uDusk),smoothstep(.1,.5,h));",
    "    cBase=mix(cBase,vec3(.028,.030,.047),uNight); cLit=mix(cLit,vec3(.115,.098,.090),uNight);",
    "    vec3 cc=mix(cBase,cLit,top);",
    "    c=mix(c,cc,cov*.80);",
    "    if(uNight>.001){ vec2 sg=d.xz/(h+.22)*118.0; vec2 si=floor(sg), sf2=fract(sg)-0.5;",
    "      float s1=hs(si);",
    "      vec2 so=vec2(hs(si+vec2(11.3,4.7)),hs(si+vec2(27.7,9.1)))-0.5;",
    "      float sr=length(sf2-so*0.66);",
    "      float star=smoothstep(.9900,1.0,s1)*smoothstep(.17,.015,sr);",
    "      starC=vec3(.86,.90,1.0)*star*(1.1+hs(si+vec2(5.1,3.3))*2.6)*smoothstep(.004,.075,h)*(1.0-cov*.92)*uNight; } }",
    "  float sd=max(dot(d,normalize(uSun)),0.0);",
    "  vec3 sunCol=mix(vec3(1.0,.80,.52),vec3(1.0,.50,.22),uDusk);",
    "  vec3 sunG=sunCol*(pow(sd,900.0)*2.2+pow(sd,70.0)*.38+pow(sd,9.0)*.14)*(1.0+uDusk*1.5)*(1.0-smoothstep(.15,.85,abs(h)));",
    "  vec3 moonG=vec3(.90,.94,1.0)*(pow(sd,5200.0)*7.5+pow(sd,260.0)*.17+pow(sd,26.0)*.045);",
    "  sunG=mix(sunG,moonG,uNight);",
    "  if(uLin>.5) c=pow(c,vec3(2.2));",
    "  if(uInv>.5){ c=srgbDec(c);",
    "    float lg=dot(c,vec3(0.2126,0.7152,0.0722)); c=mix(vec3(lg),c,mix(uSkyS,1.25,uNight));",
    "    c=mix(uSkyK,uSkyKN,uNight)*pow(max(c,vec3(0.0)),vec3(uSkyG));",
    "    c+=sunG*uSunHDR+starC*uStarHDR; }",
    "  else c+=sunG+starC;",
    "  gl_FragColor=vec4(c,1.0); }"].join("\n");
  function skyMat(ground,lin){ return new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
    uniforms:{uGround:{value:ground},uLin:{value:lin},uInv:{value:0},uExp:{value:.98},uDusk:{value:DUSK?1:0},
              uNight:{value:NIGHT?1:0},uSkyKN:{value:SKYKN},uStarHDR:{value:STARHDR},
              uSkyK:{value:SKYK},uSkyG:{value:SKYG},uSkyS:{value:SKYS},uSunHDR:{value:SUNHDR},
              uSun:{value:SUNDIR}},vertexShader:skyVS,fragmentShader:skyFS}); }
  var skyDome=new THREE.Mesh(new THREE.SphereGeometry(1500,32,20),skyMat(0,0)); skyDome.renderOrder=-1000; skyDome.frustumCulled=false; scene.add(skyDome);
  var envTex=null;
  try{ var envScene=new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,20),skyMat(1,1)));
    (function(){ var gd=new THREE.Mesh(new THREE.CircleGeometry(49,48),
        new THREE.MeshBasicMaterial({color:0x3d3630,side:THREE.DoubleSide}));
      gd.rotation.x=-Math.PI/2; gd.position.y=-.6; envScene.add(gd);
      var hz=new THREE.Mesh(new THREE.CylinderGeometry(49,49,7,48,1,true),
        new THREE.MeshBasicMaterial({color:0x6b6054,side:THREE.BackSide,transparent:true,opacity:.75}));
      hz.position.y=-3.6; envScene.add(hz); })();
    var cubeRT=new THREE.WebGLCubeRenderTarget(256,{format:THREE.RGBAFormat,generateMipmaps:false,minFilter:THREE.LinearFilter});
    new THREE.CubeCamera(1,100,cubeRT).update(renderer,envScene);
    var pmg=new THREE.PMREMGenerator(renderer); envTex=pmg.fromCubemap(cubeRT.texture).texture; pmg.dispose(); cubeRT.dispose(); }catch(err){ envTex=null; if(window.console) console.warn("env map failed",err); }
  scene.environment=envTex;
  (function(){
    if(!THREE.RGBELoader || DUSK) return;
    var src="env/sky.hdr", t0=performance.now();
    new (THREE.HDRLoader||THREE.RGBELoader)().load(asset(src),function(hdr){
      try{
        var pg=new THREE.PMREMGenerator(renderer); pg.compileEquirectangularShader();
        var env=pg.fromEquirectangular(hdr).texture; pg.dispose(); hdr.dispose();
        scene.environment=env; envTex=env;
        var n=0;
        scene.traverse(function(o){ var ms=o.material; if(!ms) return;
          (Array.isArray(ms)?ms:[ms]).forEach(function(mt){
            if(mt&&mt.envMap){ mt.envMap=env; mt.needsUpdate=true; n++; } }); });
        window.__hdri={ms:+(performance.now()-t0).toFixed(0),swapped:n};
      }catch(e){ if(window.console) console.warn("HDRI env failed",e); }
    },undefined,function(){ if(window.console) console.warn("HDRI not loaded: "+src); });
  })();
  var controls=new THREE.OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true; controls.dampingFactor=.08;
  window.__m={camera:camera,controls:controls,scene:scene,THREE:THREE};
  controls.minPolarAngle=.1; controls.maxPolarAngle=Math.PI/2-.03;
  controls.minDistance=50; controls.maxDistance=300; controls.enablePan=false;
  var hemi = NIGHT ? new THREE.HemisphereLight(0x44568a,0x15121c,.115)
           : DUSK  ? new THREE.HemisphereLight(0x5c74b4,0x7a4f32,.62)
                   : new THREE.HemisphereLight(0xaec9ec,0xb08a5e,.27);
  scene.add(hemi);
  var sun=new THREE.DirectionalLight(NIGHT?0xbed2ff:(DUSK?0xffb272:0xffd9a2),NIGHT?.17:(DUSK?.85:2.62));
  var SUNT=new THREE.Vector3(-4,26,0);
  sun.position.copy(SUNT).addScaledVector(SUNDIR,220); sun.target.position.copy(SUNT); scene.add(sun.target);
  sun.castShadow=true;
  var SM=QP.sm;
  sun.shadow.mapSize.set(SM,SM);
  if(renderer.shadowMap.type===THREE.VSMShadowMap){
    sun.shadow.bias=0; sun.shadow.normalBias=.5;
    sun.shadow.radius=3.2; sun.shadow.blurSamples=12;
  } else { sun.shadow.bias=-0.0003; sun.shadow.normalBias=.07; }
  (function(){
    sun.updateMatrixWorld(); var sc=sun.shadow.camera;
    var lm=new THREE.Matrix4().lookAt(sun.position,SUNT,new THREE.Vector3(0,1,0)); lm.setPosition(sun.position);
    var li=lm.clone().invert(), mn=new THREE.Vector3(1e9,1e9,1e9), mx=new THREE.Vector3(-1e9,-1e9,-1e9), cv3=new THREE.Vector3();
    [-62,66].forEach(function(bx_){ [0,66].forEach(function(by_){ [-72,58].forEach(function(bz_){
      cv3.set(bx_,by_,bz_).applyMatrix4(li); mn.min(cv3); mx.max(cv3); }); }); });
    sc.left=mn.x; sc.right=mx.x; sc.bottom=mn.y; sc.top=mx.y; sc.near=Math.max(1,-mx.z-6); sc.far=-mn.z+6; sc.updateProjectionMatrix();
  })();
  scene.add(sun);
  var rim=new THREE.DirectionalLight(NIGHT?0x5872b0:0x86a6d8,NIGHT?.075:(DUSK?.42:.16)); rim.position.set(96,48,-78); scene.add(rim);
  var bounce=new THREE.DirectionalLight(NIGHT?0xffcc80:0xffd9a6,NIGHT?.108:.26);
  var LK=qn("lk",2.4), LD=qn("ld",.30);
  var NGL=qn("ngl",NIGHT?1.75:1);
  function lcs(c){ var g=.2126*c.r+.7152*c.g+.0722*c.b;
    c.setRGB(c.r+(g-c.r)*LD, c.g+(g-c.g)*LD, c.b+(g-c.b)*LD); }
  bounce.position.set(-18,-40,46); bounce.target.position.set(-4,28,6);
  scene.add(bounce.target); scene.add(bounce);
  [hemi,sun,rim,bounce].forEach(function(l){
    l.intensity*=LK; lcs(l.color); if(l.groundColor) lcs(l.groundColor); });
  function M(g,m,fn){ var o=new THREE.Mesh(g,m); if(fn)fn(o); return o; }
  var G=new THREE.Group(); scene.add(G);
  function sRGB(t){ cs(t); t.anisotropy=MAXA; return t; }
  mark("procedural textures");
  var MAXA = 4; try{ MAXA = renderer.capabilities.getMaxAnisotropy() || 4; }catch(e){}
  var UVTILE=3.3;
  var TL=new THREE.TextureLoader();
  function asset(p){ return (window.__assets&&window.__assets[p])||p; }
  var TXWEBP={conc_c:1,conc_n:1,conc_r:1,dark_c:1,dark_n:1,dark_r:1,earth_c:1,grass_c:1,grass_r:1,marble_c:1,marble_n:1,marble_r:1,metal_c:1,metal_n:1,metal_r:1,pave_c:1,wall_c:1,wall_r:1,wood_c:1,wood_n:1,wood_r:1};
  function TX(n,srgb){ var t=TL.load(asset("tex/"+n+(TXWEBP[n]?".webp":".jpg")));
    t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=MAXA;
    if(srgb) cs(t);
    return t; }
  var TXW={c:TX("wall_c",1),   n:TX("wall_n",0),   r:TX("wall_r",0)};
  var TXM={c:TX("marble_c",1), n:TX("marble_n",0), r:TX("marble_r",0)};
  var TXD={c:TX("dark_c",1),   n:TX("dark_n",0),   r:TX("dark_r",0)};
  var TXT={c:TX("metal_c",1),  n:TX("metal_n",0),  r:TX("metal_r",0)};
  function uvBox(geo,W,H,D,tile){
    var uv=geo.attributes.uv, i;
    function sc(a,b,su,sv){ for(i=a;i<b;i++) uv.setXY(i,uv.getX(i)*su,uv.getY(i)*sv); }
    sc(0,8, D/tile,H/tile); sc(8,16, W/tile,D/tile); sc(16,24, W/tile,H/tile);
    uv.needsUpdate=true; return geo;
  }
  function lumOf(tex){
    var src=tex.image, W=src.width, H=src.height;
    var c=document.createElement("canvas"); c.width=W; c.height=H;
    var x=c.getContext("2d"); x.drawImage(src,0,0);
    var d=x.getImageData(0,0,W,H).data, L=new Float32Array(W*H);
    for(var i=0,p=0;i<L.length;i++,p+=4) L[i]=(d[p]*0.299+d[p+1]*0.587+d[p+2]*0.114)/255;
    return {L:L,W:W,H:H};
  }
  function normalOf(tex,strength,clampEdge){
    var o=lumOf(tex), L=o.L, W=o.W, H=o.H, S=strength*8;
    var c=document.createElement("canvas"); c.width=W; c.height=H;
    var x=c.getContext("2d"), id=x.createImageData(W,H), b=id.data;
    for(var y=0;y<H;y++){ var ym=(y-1+H)%H, yp=(y+1)%H, r0=ym*W, r1=y*W, r2=yp*W;
      for(var i=0;i<W;i++){ var xm=(i-1+W)%W, xp=(i+1)%W;
        var gx=(L[r0+xp]+2*L[r1+xp]+L[r2+xp])-(L[r0+xm]+2*L[r1+xm]+L[r2+xm]);
        var gy=(L[r2+xm]+2*L[r2+i]+L[r2+xp])-(L[r0+xm]+2*L[r0+i]+L[r0+xp]);
        var vx=-gx*S, vy=gy*S, inv=1/Math.sqrt(vx*vx+vy*vy+1), q=(r1+i)*4;
        b[q]=(vx*inv*0.5+0.5)*255; b[q+1]=(vy*inv*0.5+0.5)*255; b[q+2]=(inv*0.5+0.5)*255; b[q+3]=255; } }
    x.putImageData(id,0,0);
    var t=new THREE.CanvasTexture(c);
    t.wrapS=t.wrapT=clampEdge?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;
    t.anisotropy=MAXA; return t;
  }
  function roughOf(tex,lo,hi,clampEdge,full){
    var o=lumOf(tex), L=o.L;
    var HW=full?o.W:Math.max(1,o.W>>1), HH=full?o.H:Math.max(1,o.H>>1);
    if(full){
      var cf=document.createElement("canvas"); cf.width=o.W; cf.height=o.H;
      var xf=cf.getContext("2d"), idf=xf.createImageData(o.W,o.H), bf=idf.data;
      for(var k=0;k<L.length;k++){ var gf=(lo+(hi-lo)*(1-L[k]))*255, qf=k*4;
        bf[qf]=bf[qf+1]=bf[qf+2]=gf; bf[qf+3]=255; }
      xf.putImageData(idf,0,0);
      var tf=new THREE.CanvasTexture(cf);
      tf.wrapS=tf.wrapT=clampEdge?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;
      tf.anisotropy=MAXA; return tf;
    }
    var c=document.createElement("canvas"); c.width=HW; c.height=HH;
    var x=c.getContext("2d"), id=x.createImageData(HW,HH), b=id.data;
    for(var y=0;y<HH;y++){ var s0=(y*2)*o.W, s1=Math.min(y*2+1,o.H-1)*o.W;
      for(var i=0;i<HW;i++){ var a=i*2, a2=Math.min(a+1,o.W-1);
        var lm=(L[s0+a]+L[s0+a2]+L[s1+a]+L[s1+a2])*0.25;
        var g=(lo+(hi-lo)*(1-lm))*255, q=(y*HW+i)*4;
        b[q]=b[q+1]=b[q+2]=g; b[q+3]=255; } }
    x.putImageData(id,0,0);
    var t=new THREE.CanvasTexture(c);
    t.wrapS=t.wrapT=clampEdge?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;
    t.anisotropy=MAXA; return t;
  }
  var PBRC={};
  function nMap(tex,strength,clampEdge){ var k="n|"+tex.uuid+"|"+strength+"|"+(clampEdge?1:0);
    return PBRC[k] || (PBRC[k]=normalOf(tex,strength,clampEdge)); }
  function rMap(tex,lo,hi,clampEdge,full){ var k="r|"+tex.uuid+"|"+lo+"|"+hi+"|"+(clampEdge?1:0)+"|"+(full?"f":"h");
    return PBRC[k] || (PBRC[k]=roughOf(tex,lo,hi,clampEdge,full)); }
  function V2(s){ return new THREE.Vector2(s,s); }
  function pbr(mat,tex,nStr,nScale,lo,hi,clampEdge){
    if(hi===undefined) hi=1;
    mat.normalMap=nMap(tex,nStr,clampEdge); mat.normalScale=V2(nScale);
    mat.roughnessMap=rMap(tex,lo,hi,clampEdge);
    mat.roughness=Math.min(1,(mat.roughness===undefined?1:mat.roughness)*2/(lo+hi));
    if(mat.map) mat.map.anisotropy=MAXA;
    return mat;
  }
  var texGrain=cv(256,256,function(x,w,h){
    x.fillStyle="#808080"; x.fillRect(0,0,w,h);
    for(var i=0;i<30000;i++){ var v=(Math.random()<.5?118:150)+((Math.random()*22)|0);
      x.fillStyle="rgba("+v+","+v+","+v+",.5)"; x.fillRect(Math.random()*w,Math.random()*h,1,1); }
    for(var j=0;j<70;j++){ var cx=Math.random()*w, cy=Math.random()*h, r=10+Math.random()*44;
      var g=x.createRadialGradient(cx,cy,0,cx,cy,r); var d=Math.random()<.5;
      g.addColorStop(0,"rgba("+(d?96:168)+","+(d?96:168)+","+(d?96:168)+",.20)");
      g.addColorStop(1,"rgba(128,128,128,0)"); x.fillStyle=g; x.fillRect(cx-r,cy-r,r*2,r*2); }
  });
  var GRAIN={trim:.30,dark:.35,col:.26,tile:.18,oak:.34,paver:.55,bay:.55,conc:.5,plate:.2,
             cab:.26,metal:.14,mull:.16,fab:.6,fab2:.6,rug:.75,rug2:.75,greenBase:.5,soil:.7,
             kerb:.4,band:.35};
  function grainify(m){
    Object.keys(GRAIN).forEach(function(k){ var mt=m[k];
      if(!mt || !mt.isMeshStandardMaterial || mt.map || !GRAIN[k]) return;
      mt.normalMap=nMap(texGrain,.55,false); mt.normalScale=V2(GRAIN[k]);
      mt.roughnessMap=rMap(texGrain,.86,1.0,false);
      mt.roughness=Math.min(1,(mt.roughness===undefined?1:mt.roughness)*2/1.86); });
    ["stone","pwall","col","tile","trim","dark","metal"].forEach(function(k){ if(m[k]) m[k].userData.worldUV=true; });
    return m;
  }
  [texStone,texFlute,texHex,texDia,texPOP,texBalus,texBalusL,texWood,texSlat,texPier,texIron]
    .forEach(function(t){ if(t){ t.anisotropy=MAXA; t.needsUpdate=true; } });
  function speck(x,w,h,n,cols,a0,a1,sz){ for(var k=0;k<n;k++){ x.fillStyle="rgba("+cols[(Math.random()*cols.length)|0]+","+(a0+Math.random()*(a1-a0)).toFixed(3)+")"; x.fillRect(Math.random()*w,Math.random()*h,sz,sz); } }
  function blotch(x,w,h,n,cols,rmin,rmax,a){ for(var i=0;i<n;i++){ var cx=Math.random()*w, cy=Math.random()*h, r=rmin+Math.random()*(rmax-rmin), c=cols[(Math.random()*cols.length)|0];
    [-1,0,1].forEach(function(ox){ [-1,0,1].forEach(function(oy){ var gr=x.createRadialGradient(cx+ox*w,cy+oy*h,0,cx+ox*w,cy+oy*h,r);
      gr.addColorStop(0,"rgba("+c+","+a+")"); gr.addColorStop(1,"rgba("+c+",0)"); x.fillStyle=gr; x.fillRect(cx+ox*w-r,cy+oy*h-r,r*2,r*2); }); }); } }
  var texAsph=sRGB(cv(512,512,function(x,w,h){
    x.fillStyle="#3a3836"; x.fillRect(0,0,w,h);
    blotch(x,w,h,26,["72,69,65","28,27,26","58,55,52"],40,130,".16");
    speck(x,w,h,14000,["120,116,110","18,17,16","90,86,80"],.05,.22,1.3);
    x.fillStyle="rgba(24,23,22,.30)"; x.fillRect(300,120,120,70); x.strokeStyle="rgba(15,15,14,.5)"; x.lineWidth=1; x.strokeRect(300,120,120,70);
    x.strokeStyle="rgba(14,13,12,.45)"; x.lineWidth=1.1; for(var i=0;i<5;i++){ x.beginPath(); var px=Math.random()*w, py=Math.random()*h; x.moveTo(px,py);
      for(var s=0;s<7;s++){ px+=(Math.random()-.4)*26; py+=(Math.random()-.5)*20; x.lineTo(px,py); } x.stroke(); }
  }));
  var texPave=sRGB(cv(256,256,function(x,w,h){
    var t=64, tones=["150,142,128","140,132,118","160,152,138","134,127,114","154,146,132"];
    for(var r=0;r<4;r++) for(var c=0;c<4;c++){ x.fillStyle="rgb("+tones[(Math.random()*tones.length)|0]+")"; x.fillRect(c*t,r*t,t,t); }
    speck(x,w,h,2600,["120,112,100","240,232,220"],.04,.16,1.2);
    x.fillStyle="rgba(70,64,56,.85)"; for(var i=0;i<4;i++){ x.fillRect(i*t-1,0,3,h); x.fillRect(0,i*t-1,w,3); }
  }));
  var texKota=sRGB(cv(512,512,function(x,w,h){
    var t=128;
    for(var r=0;r<4;r++) for(var c=0;c<4;c++){ var v=((r+c)%2?102:92)+((Math.random()*10)|0); x.fillStyle="rgb("+v+","+(v-2)+","+(v-9)+")"; x.fillRect(c*t,r*t,t,t); }
    blotch(x,w,h,16,["70,68,62","124,120,110"],30,90,".10");
    speck(x,w,h,7000,["30,28,26","150,146,136"],.05,.15,1.3);
    x.fillStyle="rgba(26,24,21,.9)"; for(var i=0;i<4;i++){ x.fillRect(i*t-1.5,0,3,h); x.fillRect(0,i*t-1.5,w,3); }
  }));
  var texBay=sRGB(cv(256,256,function(x,w,h){
    var bw=42.67,bh=21.33; x.fillStyle="#2c2824"; x.fillRect(0,0,w,h);
    for(var r=0;r<12;r++){ var off=(r%2)*bw/2; for(var c=-1;c<7;c++){ var v=(Math.random()*22)|0; x.fillStyle="rgb("+(122+v)+","+(106+v)+","+(90+v)+")"; x.fillRect(c*bw+off+1,r*bh+1,bw-2,bh-2); } }
    speck(x,w,h,1800,["40,34,28","210,196,176"],.05,.14,1.2);
  }));
  var texConc=sRGB(cv(256,256,function(x,w,h){
    x.fillStyle="#9a958a"; x.fillRect(0,0,w,h); blotch(x,w,h,18,["120,115,105","80,76,70","170,164,152"],30,90,".16");
    speck(x,w,h,4500,["60,56,50","200,194,184"],.04,.14,1.2);
    x.fillStyle="rgba(50,47,42,.8)"; x.fillRect(0,0,3,h); x.fillRect(0,0,w,3);
  }));
  var texDeck=sRGB(cv(512,512,function(x,w,h){
    x.fillStyle="#5b564f"; x.fillRect(0,0,w,h); blotch(x,w,h,24,["78,73,66","40,37,33","96,90,80"],40,120,".18");
    speck(x,w,h,6000,["30,28,25","140,134,124"],.05,.15,1.3);
    for(var i=0;i<6;i++){ var ox=Math.random()*w, oy=Math.random()*h; x.fillStyle="rgba(15,13,11,.28)"; x.beginPath(); x.ellipse(ox,oy,10+Math.random()*14,6+Math.random()*8,Math.random()*3,0,6.3); x.fill(); }
    x.fillStyle="rgba(22,20,17,.85)"; x.fillRect(0,0,w,3); x.fillRect(0,0,3,h); x.fillRect(w/2,0,3,h); x.fillRect(0,h/2,w,3);
  }));
  var texEarth=sRGB(cv(512,512,function(x,w,h){
    x.fillStyle="#6a5f4c"; x.fillRect(0,0,w,h); blotch(x,w,h,60,["88,79,63","70,63,50","104,95,76","82,76,62"],30,120,".22");
    speck(x,w,h,16000,["60,52,40","170,158,134","100,90,72"],.05,.2,1.5);
  }));
  function clampTex(t){ t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping; return t; }
  var texEdge=clampTex(cv(8,64,function(x,w,h){ var g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,"rgba(0,0,0,.55)"); g.addColorStop(.35,"rgba(0,0,0,.22)"); g.addColorStop(1,"rgba(0,0,0,0)"); x.fillStyle=g; x.fillRect(0,0,w,h); }));
  var texBlob=clampTex(cv(64,64,function(x,w,h){ var g=x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,"rgba(0,0,0,.62)"); g.addColorStop(.55,"rgba(0,0,0,.28)"); g.addColorStop(1,"rgba(0,0,0,0)"); x.fillStyle=g; x.fillRect(0,0,w,h); }));
  var texPool=clampTex(cv(128,128,function(x,w,h){ var g=x.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,"rgba(255,176,92,.55)"); g.addColorStop(.4,"rgba(255,150,64,.22)"); g.addColorStop(1,"rgba(255,140,50,0)"); x.fillStyle=g; x.fillRect(0,0,w,h); }));
  var gm={
    earth:new THREE.MeshStandardMaterial({map:texEarth,roughness:1,metalness:0,envMapIntensity:.25}),
    asph :new THREE.MeshStandardMaterial({map:texAsph,roughness:.97,metalness:0,envMapIntensity:.18}),
    pave :new THREE.MeshStandardMaterial({map:texPave,roughness:.72,metalness:0,envMapIntensity:.5}),
    kota :new THREE.MeshStandardMaterial({map:texKota,roughness:.62,metalness:0,envMapIntensity:.55}),
    bay  :new THREE.MeshStandardMaterial({map:texBay,roughness:.86,metalness:0,envMapIntensity:.35}),
    conc :new THREE.MeshStandardMaterial({map:texConc,roughness:.9,metalness:0,envMapIntensity:.3}),
    kerb :new THREE.MeshStandardMaterial({color:0x8a857b,roughness:.8,envMapIntensity:.4}),
    band :new THREE.MeshStandardMaterial({color:0x4a443d,roughness:.7,envMapIntensity:.5}),
    edge :new THREE.MeshBasicMaterial({map:texEdge,transparent:true,depthWrite:false}),
    pool :new THREE.MeshBasicMaterial({map:texPool,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})
  };
  pbr(gm.asph ,texAsph ,0.9,.80,.94);
  pbr(gm.kota ,texKota ,0.9,.80,.58);
  pbr(gm.bay  ,texBay  ,1.1,1.00,.80);
  grainify(gm);
  (function(){
    function real(mat,name,nScale){
      mat.map=TX(name+"_c",1); mat.normalMap=TX(name+"_n",0); mat.roughnessMap=TX(name+"_r",0);
      mat.normalScale=V2(nScale); mat.roughness=1; mat.needsUpdate=true;
    }
    real(gm.earth,"grass",.9); real(gm.pave,"pave",.9); real(gm.conc,"conc",.7);
    gm.earth.color.setHex(0xffffff); gm.earth.envMapIntensity=.18;
    gm.earth.roughnessMap=null; gm.earth.roughness=.96;
    gm.earth.needsUpdate=true;
  })();
  gm.earth.userData.tile=9; gm.asph.userData.tile=24; gm.pave.userData.tile=6; gm.kota.userData.tile=12; gm.bay.userData.tile=6; gm.conc.userData.tile=10;
  function flat(w,d,cx,cz,y,mat){
    var g=new THREE.PlaneGeometry(w,d), t=mat.userData.tile;
    if(t){ var uv=g.attributes.uv; for(var i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*w/t,uv.getY(i)*d/t); }
    var o=M(g,mat,function(q){ q.rotation.x=-Math.PI/2; q.position.set(cx,y,cz); q.receiveShadow=true; });
    G.add(o); return o; }
  function slabBox(w,h,d,cx,cy,cz,mat){ var o=M(new THREE.BoxGeometry(w,h,d),mat,function(q){ q.position.set(cx,cy,cz); q.receiveShadow=true; }); G.add(o); return o; }
  function strip(len,wid,cx,cz,y,yaw){ var gp=new THREE.Group(); gp.position.set(cx,y,cz); gp.rotation.y=yaw;
    var o=M(new THREE.PlaneGeometry(len,wid),gm.edge,function(q){ q.rotation.x=-Math.PI/2; }); o.renderOrder=5; gp.add(o); G.add(gp); return gp; }
  var pools=[];
  function pool(cx,cz,sx,sz,y,op){ var o=M(new THREE.PlaneGeometry(sx,sz),gm.pool.clone(),function(q){ q.rotation.x=-Math.PI/2; q.position.set(cx,y,cz); });
    o.material.opacity=op; o.userData.o=op; o.renderOrder=6; G.add(o); pools.push(o); return o; }
  var LWX=(BW/2+.6)-47, RWX=BW/2+.6, RWZ=-47.55, FWZ=96/2-3;
  var FPY=.45;
  var GROUND=flat(2600,2600,0,0,-.02,gm.earth);
  flat(1700,40,0,72,.02,gm.asph);
  slabBox(1700,FPY,6.2,0,FPY/2,48.5,gm.kerb); flat(1700,6,0,48.6,FPY+.012,gm.pave);
  slabBox(1700,FPY,.6,0,FPY/2,51.9,gm.kerb);
  slabBox(1700,FPY,.6,0,FPY/2,92.1,gm.kerb); slabBox(1700,FPY,6.2,0,FPY/2,95.5,gm.kerb); flat(1700,6,0,95.5,FPY+.012,gm.pave);
  flat(1700,15,0,RWZ-.6-7.5,.03,gm.conc);
  slabBox(1700,.2,.4,0,.1,RWZ-.6-15.2,gm.kerb);
  flat(5.6,98,LWX-.5-2.8,-1.3,.12,gm.pave);
  var CY=.26, PW=RWX-LWX, PZ0=RWZ, PZ1=FWZ, PXC=(LWX+RWX)/2;
  flat(PW,PZ1-PZ0,PXC,(PZ0+PZ1)/2,CY,gm.bay);
  flat(PW,PZ1-38.4,PXC,(38.4+PZ1)/2,CY+.004,gm.kota);
  flat(PW,-38.4-PZ0,PXC,(PZ0-38.4)/2,CY+.004,gm.kota);
  flat(PW,1.3,PXC,PZ1-.9,CY+.008,gm.band); flat(PW,1.3,PXC,38.4+.65,CY+.008,gm.band);
  flat(1.3,PZ1-38.4,LWX+.9,(38.4+PZ1)/2,CY+.008,gm.band); flat(1.3,PZ1-38.4,RWX-.9,(38.4+PZ1)/2,CY+.008,gm.band);
  strip(PW,2.2,PXC,PZ1-.45-1.1,CY+.014,Math.PI); strip(PW+1.2,2.2,PXC,PZ1+.45+1.1,FPY+.03,0);
  strip(PZ1-PZ0,2.2,LWX+.5+1.1,(PZ0+PZ1)/2,CY+.014,Math.PI/2); strip(PZ1-PZ0,2.2,LWX-.5-1.1,(PZ0+PZ1)/2,.15,-Math.PI/2);
  strip(PZ1-PZ0,2.0,RWX-.6-1.0,(PZ0+PZ1)/2,CY+.014,-Math.PI/2);
  strip(PW,2.2,PXC,PZ0+.5+1.1,CY+.014,0); strip(PW,2.2,PXC,PZ0-.5-1.1,.06,Math.PI);
  [-18.5,-5.125,7.583,15.333].forEach(function(px){ pool(px,PZ1-4.2,13,9,CY+.02,.52); pool(px,PZ1+3.2,10,6,FPY+.04,.20); });
  pool(-3,41.8,46,10,CY+.018,.28);
  pool(-24,5,12,70,CY+.018,.18);
  mark("pbr maps");
  var building=new THREE.Group(); scene.add(building);
  var shell=[];
  var AO_SKIP={glass:1,glassRail:1,glow:1,glowS:1,led:1,slit:1,tail:1,tint:1,blob:1};
  var AO_GLSL=[
    "float ly=vWP.y-uY; float aoK=1.0; float dimK=1.0;",
    "aoK*=1.0-.55*(1.0-smoothstep(0.0,1.7,uH-ly))*step(ly,uH+.02);",
    "aoK*=mix(.78,1.0,smoothstep(0.0,1.1,ly));",
    "if(uSt>.5){",
    "  float ins=step(abs(vWP.x),19.2)*step(abs(vWP.z),38.6)*step(ly,uH+.1);",
    "  float dF=clamp((38.0-vWP.z)/16.0,0.0,1.0), dL=clamp((vWP.x+18.5)/8.0,0.0,1.0);",
    "  float opn=1.0-min(dF,dL);",
    "  aoK*=mix(1.0,mix(.07,.8,opn*opn),ins);",
    "  aoK*=mix(1.0,.55,ins*smoothstep(uH-.8,uH,ly));",
    "  dimK=1.0-.5*ins*smoothstep(.0,.8,min(dF,dL)*1.3);",
    "}",
    "reflectedLight.indirectDiffuse*=aoK; reflectedLight.indirectSpecular*=aoK; reflectedLight.directDiffuse*=dimK; reflectedLight.directSpecular*=dimK;"].join("\n");
  var RENDER_KEYS={stone:1,trim:1,col:1,pier:1,flute:1,pwall:1};
  var JOINT_KEYS ={stone:1,pwall:1};
  var RENDER_GLSL=[
    "{ float lyR=vWP.y-uY;",
    "  float reveal=smoothstep(uH-.26,uH-.02,lyR)*step(lyR,uH+.02);",
    "  float drift=.986+.020*sin(vWP.x*.11+vWP.y*.05+sin(vWP.z*.07)*2.0)*sin(vWP.z*.09+vWP.y*.08+1.3);",
    "  diffuseColor.rgb*=drift*(1.0-.24*reveal);",
    "  if(uJnt>0.5){",
    "    float jy=abs(fract(vWP.y/3.9+0.5)-0.5)*2.0;",
    "    float jx=abs(fract((vWP.x+vWP.z)/3.9+0.5)-0.5)*2.0;",
    "    float j=max(smoothstep(0.975,1.0,jy),smoothstep(0.975,1.0,jx));",
    "    diffuseColor.rgb*=1.0-0.11*j; }",
    "  float tn=sin(vWP.y*0.07+vWP.x*0.05)*sin(vWP.z*0.06+1.7);",
    "  diffuseColor.rgb*=vec3(1.0+0.014*tn,1.0+0.004*tn,1.0-0.012*tn); }"].join("\n");
  var GLASS_GLSL=[
    "{ vec3 pq=floor(vec3((vWP.x+vWP.z)/3.6,vWP.y/7.0,0.0));",
    "  float g1=fract(sin(dot(pq.xy,vec2(12.9898,78.233)))*43758.5453);",
    "  float lit=step(.62,fract(g1*7.31));",
    "  diffuseColor.rgb*=.78+.5*g1;",
    "  diffuseColor.rgb+=lit*vec3(.075,.045,.008)*(.6+.8*g1); }"].join("\n");
  function glassPatch(mt){
    mt.onBeforeCompile=function(sh){
      sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vWP;").replace("#include <project_vertex>","#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.0)).xyz;");
      sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vWP;").replace("#include <color_fragment>","#include <color_fragment>\n"+GLASS_GLSL);
    }; }
  function aoPatch(lv,m,stilt){
    lv.aoY={value:lv.y};
    if(m.glass) glassPatch(m.glass);
    Object.keys(m).forEach(function(k){ var mt=m[k]; if(AO_SKIP[k]||!mt.isMeshStandardMaterial) return;
      if(!mt.envMap) mt.envMapIntensity=.40;
      mt.onBeforeCompile=function(sh){
        sh.uniforms.uY=lv.aoY; sh.uniforms.uH={value:lv.h}; sh.uniforms.uSt={value:stilt?1:0};
        sh.uniforms.uJnt={value:JOINT_KEYS[k]?1:0};
        sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vWP;").replace("#include <project_vertex>","#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.0)).xyz;");
        sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vWP; uniform float uY,uH,uSt,uJnt;").replace("#include <aomap_fragment>","#include <aomap_fragment>\n"+AO_GLSL);
        if(RENDER_KEYS[k]) sh.fragmentShader=sh.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\n"+RENDER_GLSL);
      }; });
  }
  function carPaint(c){ var o={color:c,roughness:.32,metalness:.45,envMapIntensity:.62,transparent:true};
    if(THREE.MeshPhysicalMaterial){ o.clearcoat=1; o.clearcoatRoughness=.22; }
    return THREE.MeshPhysicalMaterial?new THREE.MeshPhysicalMaterial(o):new THREE.MeshStandardMaterial(o); }
  function GLASSMAT(col,rough,ei,op){
    var o={color:col,roughness:rough,metalness:0,envMap:envTex,envMapIntensity:ei,
           transparent:true,opacity:op};
    if(THREE.MeshPhysicalMaterial){ o.clearcoat=1; o.clearcoatRoughness=.02; o.reflectivity=1;
      return new THREE.MeshPhysicalMaterial(o); }
    o.metalness=.5; return new THREE.MeshStandardMaterial(o);
  }
  function mats(){
    return grainify({
      stone:new THREE.MeshStandardMaterial({map:TXW.c,normalMap:TXW.n,roughnessMap:TXW.r,
             normalScale:V2(.55),color:0xfaf1e2,roughness:1,transparent:true}),
      trim :new THREE.MeshStandardMaterial({map:TXW.c,normalMap:TXW.n,roughnessMap:TXW.r,
             normalScale:V2(.22),color:0xfffefc,roughness:.9,transparent:true}),
      dark :new THREE.MeshStandardMaterial({map:TXD.c,normalMap:TXD.n,roughnessMap:TXD.r,
             normalScale:V2(.3),color:0xffffff,roughness:.9,metalness:.05,transparent:true}),
      wood :pbr(new THREE.MeshStandardMaterial({map:texWood,roughness:.6,transparent:true}),texWood,.9,.6,.64),
      soffit:pbr(new THREE.MeshStandardMaterial({map:texSlat,roughness:.6,emissive:0x5a2c0e,emissiveIntensity:.22,transparent:true}),texSlat,1.2,.9,.66),
      pool :new THREE.MeshBasicMaterial({map:texPool,transparent:true,depthWrite:false,
             blending:THREE.AdditiveBlending,opacity:POOLO,fog:false}),
      flute:pbr(new THREE.MeshStandardMaterial({map:texFlute,color:0xfffaef,roughness:.72,transparent:true}),texFlute,1.3,1.0,.78),
      iron :new THREE.MeshStandardMaterial({map:texIron,color:0xffffff,roughness:.42,metalness:.3,envMap:envTex,envMapIntensity:1.0,alphaTest:.3,side:THREE.DoubleSide,transparent:true}),
      pier :pbr(new THREE.MeshStandardMaterial({map:texPier,color:0xfff6e6,roughness:.58,transparent:true}),texPier,1.0,.75,.74),
      glass:DUSK?GLASSMAT(0xaebfc9,.05,.85,.30):GLASSMAT(0x3b5268,.06,2.45,.80),
      mull :new THREE.MeshStandardMaterial({color:0x1b1b1d,roughness:.38,metalness:.45,envMap:envTex,envMapIntensity:.9,transparent:true}),
      glassRail:DUSK?GLASSMAT(0xc2d4da,.05,.8,.22):GLASSMAT(0xa8c4cb,.05,2.0,.40),
      balus:new THREE.MeshStandardMaterial({map:texBalus,transparent:true,roughness:.7,alphaTest:.25}),
      hex  :pbr(new THREE.MeshStandardMaterial({map:texHex,roughness:.85,transparent:true}),texHex,.8,.5,.86),
      dia  :new THREE.MeshStandardMaterial({map:texDia,color:0xfffdf6,roughness:.72,
             alphaTest:.45,side:THREE.DoubleSide,transparent:true}),
      pwall:new THREE.MeshStandardMaterial({map:TXW.c,normalMap:TXW.n,roughnessMap:TXW.r,
             normalScale:V2(.5),color:0xf6ecda,roughness:1,transparent:true}),
      pop  :new THREE.MeshStandardMaterial({map:texPOP,normalMap:nMap(texPOP,1.6,true),normalScale:V2(1.15),
             roughnessMap:rMap(texPOP,.88,1,true,POPRF),
             displacementMap:QP.disp?texPOP:null,displacementScale:QP.disp?.12:0,displacementBias:QP.disp?-.07:0,
             color:0xf4f1e8,roughness:.95,metalness:0,transparent:true}),
      led  :new THREE.MeshStandardMaterial({color:0x3a2408,emissive:0xff9a1e,emissiveIntensity:1.45,roughness:.4,transparent:true}),
      slit :new THREE.MeshStandardMaterial({color:0xffc04a,emissive:0xff9e21,emissiveIntensity:2.2,transparent:true}),
      green:new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.9,flatShading:true,side:THREE.DoubleSide,transparent:true}),
      greenBase:new THREE.MeshStandardMaterial({color:0x2a4222,roughness:1,transparent:true}),
      leaf :new THREE.MeshStandardMaterial({map:texLeaf,color:0xffffff,roughness:.94,metalness:0,
             alphaTest:.45,side:THREE.DoubleSide,transparent:true}),
      soil :new THREE.MeshStandardMaterial({color:0x2a1f16,roughness:1,transparent:true}),
      balusL:new THREE.MeshStandardMaterial({map:texBalusL,transparent:true,roughness:.7,alphaTest:.25}),
      col  :new THREE.MeshStandardMaterial({map:TXM.c,normalMap:TXM.n,roughnessMap:TXM.r,
             normalScale:V2(.25),color:0xfdfbf6,roughness:.85,metalness:.02,transparent:true}),
      glow :new THREE.MeshStandardMaterial({color:0xffcf8a,emissive:0xffa94a,emissiveIntensity:1.9,transparent:true}),
      glowS:new THREE.MeshStandardMaterial({color:0xf2cf9f,emissive:0xeea14a,emissiveIntensity:.62,transparent:true}),
      tile :new THREE.MeshStandardMaterial({map:TXM.c,normalMap:TXM.n,roughnessMap:TXM.r,
             normalScale:V2(.2),color:0xf4f1e9,roughness:.8,metalness:.04,transparent:true}),
      oak  :new THREE.MeshStandardMaterial({color:0x8a6a48,roughness:.5,transparent:true}),
      paver:new THREE.MeshStandardMaterial({color:0x3a352f,roughness:.95,transparent:true}),
      bay  :new THREE.MeshStandardMaterial({color:0x5d564c,roughness:.9,transparent:true}),
      conc :new THREE.MeshStandardMaterial({color:0x7a766d,roughness:.95,transparent:true}),
      metal:new THREE.MeshStandardMaterial({map:TXT.c,normalMap:TXT.n,roughnessMap:TXT.r,
             normalScale:V2(.28),color:0xffffff,roughness:.9,metalness:1,
             envMap:envTex,envMapIntensity:1.15,transparent:true}),
      cab  :new THREE.MeshStandardMaterial({color:0x34373b,roughness:.5,metalness:.4,transparent:true}),
      tyre :new THREE.MeshStandardMaterial({color:0x0b0b0c,roughness:.95,transparent:true}),
      tint :GLASSMAT(0x080d11,.10,1.2,1),
      paintA:carPaint(0x2a2d32),
      paintB:carPaint(0x777c82),
      paintC:carPaint(0x14254a),
      paintD:carPaint(0xcfcabd),
      pierGlow:new THREE.MeshBasicMaterial({map:texPool,color:0x7d552a,opacity:.5,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),
      plate:new THREE.MeshStandardMaterial({color:0xe9e4d0,roughness:.5,transparent:true}),
      hub  :new THREE.MeshStandardMaterial({color:0xc2c6ca,roughness:.3,metalness:1,envMap:envTex,envMapIntensity:1.1,transparent:true}),
      arch :new THREE.MeshStandardMaterial({color:0x07080a,roughness:.9,transparent:true}),
      blob :new THREE.MeshBasicMaterial({map:texBlob,transparent:true,depthWrite:false}),
      deck :pbr(new THREE.MeshStandardMaterial({map:texDeck,roughness:.78,metalness:0,envMapIntensity:.4,transparent:true}),texDeck,.9,.7,.70),
      tail :new THREE.MeshStandardMaterial({color:0x5a0d0d,emissive:0xd01818,emissiveIntensity:.55,transparent:true}),
      fab  :new THREE.MeshStandardMaterial({color:0x7d6d58,roughness:.95,transparent:true}),
      fab2 :new THREE.MeshStandardMaterial({color:0x3f5659,roughness:.95,transparent:true}),
      rug  :new THREE.MeshStandardMaterial({color:0xc4b291,roughness:1,transparent:true}),
      rug2 :new THREE.MeshStandardMaterial({color:0x6b4f38,roughness:1,transparent:true})
    });
  }
  function flatGlaze(g,m,w,hh,x,y,z,ry,panes){
    var grp=new THREE.Group(); grp.position.set(x,y,z); grp.rotation.y=ry||0;
    grp.add(M(new THREE.BoxGeometry(w,hh,.35),m.glass));
    for(var i=1;i<panes;i++) grp.add(M(new THREE.BoxGeometry(.3,hh,.5),m.mull,function(o){o.position.x=-w/2+i*(w/panes);}));
    grp.add(M(new THREE.BoxGeometry(w,.3,.5),m.mull,function(o){o.position.y=hh*.22;}));
    g.add(grp); return grp;
  }
  function lattice(grp,m,w,hh,panes){
    var sub=panes*3;
    for(var i=1;i<sub;i++){ if(i%3===0) continue;
      grp.add(M(new THREE.BoxGeometry(.07,hh-.4,.1),m.mull,function(o){o.position.set(-w/2+i*w/sub,0,.2);})); }
    var rows=Math.max(2,Math.round(hh/1.6));
    for(var j=1;j<rows;j++){
      grp.add(M(new THREE.BoxGeometry(w-.4,.07,.1),m.mull,function(o){o.position.set(0,-hh/2+j*hh/rows,.2);})); }
  }
  function glazing(g,m,w,hh,x,y,z,ry,panes,dark,tr){
    var grp=new THREE.Group(); grp.position.set(x,y,z); grp.rotation.y=ry||0;
    if(!tr) tr=[-hh*.12];
    var sm=m.trim;
    var rm=ROOMM[Math.abs(Math.round(x*3+y*7+z*11))%ROOMM.length];
    grp.add(M(new THREE.BoxGeometry(w-.2,hh-.2,.05),rm,function(o){o.position.z=-.33;}));
    function P(ww,hgt,dp,mat,px,py,pz,sh){
      return grp.add(M(new THREE.BoxGeometry(ww,hgt,dp),mat,function(o){
        o.position.set(px,py,pz); if(sh) o.castShadow=true; })); }
    var i,j, cols=[], rows=[-hh/2];
    for(i=0;i<=panes;i++) cols.push(-w/2+i*(w/panes));
    tr.slice().sort(function(a,b){return a-b;}).forEach(function(t){
      if(t>-hh/2+.4&&t<hh/2-.4) rows.push(t); });
    rows.push(hh/2);
    var isDoor = hh>=6.6, kick = isDoor?1.15:0;
    for(i=0;i<panes;i++) for(j=0;j<rows.length-1;j++){
      var bot = rows[j] + (j===0?kick:0);
      var pw=cols[i+1]-cols[i], ph=rows[j+1]-bot,
          px=(cols[i]+cols[i+1])/2, py=(bot+rows[j+1])/2;
      if(pw<=.1||ph<=.1) continue;
      var gp=M(new THREE.BoxGeometry(pw,ph,.07),m.glass,function(o){ o.position.set(px,py,0); });
      gp.rotation.x=(((i*7+j*13)%5)-2)*.0020;
      gp.rotation.y=(((i*11+j*5)%5)-2)*.0024;
      grp.add(gp);
      P(pw,.085,.17,m.mull,px,bot+.045,.05);  P(pw,.085,.17,m.mull,px,rows[j+1]-.045,.05);
      P(.085,ph,.17,m.mull,cols[i]+.045,py,.05); P(.085,ph,.17,m.mull,cols[i+1]-.045,py,.05);
      if(j===0&&isDoor){
        P(pw+.22,kick-.14,.11,m.mull,px,rows[0]+kick/2-.03,.05);
        P(pw-.30,kick-.52,.05,sm,px,rows[0]+kick/2-.03,.12); }
    }
    for(i=1;i<panes;i++){ var mx=-w/2+i*(w/panes);
      P(.24,hh,.34,m.mull,mx,0,.06); P(.13,hh,.12,m.mull,mx,0,.24); }
    tr.forEach(function(t){ P(w,.24,.34,m.mull,0,t,.06); P(w,.13,.12,m.mull,0,t,.24); });
    [-1,1].forEach(function(sx){ P(.40,hh,.60,m.mull,sx*(w/2-.20),0,.12);
                                 P(.17,hh,.14,m.mull,sx*(w/2-.20),0,.36); });
    [-1,1].forEach(function(sy){ P(w,.40,.60,m.mull,0,sy*(hh/2-.20),.12);
                                 P(w,.17,.14,m.mull,0,sy*(hh/2-.20),.36); });
    (function(){
      var li=(panes>1)?panes-1:0, lx0=cols[li], lx1=cols[li+1],
          ly0=rows[0]+kick, ly1=rows[1]!==undefined?rows[1]:hh/2, lcx=(lx0+lx1)/2;
      if(ly1-ly0<.8) return;
      var lcy=(ly0+ly1)/2, lw=lx1-lx0-.22, lh=ly1-ly0-.22;
      P(.15,lh,.17,m.mull,lx0+.16,lcy,.17); P(.15,lh,.17,m.mull,lx1-.16,lcy,.17);
      P(lw,.15,.17,m.mull,lcx,ly0+.16,.17);  P(lw,.15,.17,m.mull,lcx,ly1-.16,.17);
      var hx=lx0+.30;
      P(.10,.52,.10,m.mull,hx,lcy,.30); P(.09,.10,.42,m.mull,hx,lcy-.17,.46);
      if(isDoor) P(.11,1.35,.11,m.mull,hx,lcy+.1,.33);
    })();
    [-1,1].forEach(function(sx){ P(.6,hh+1.4,.28,sm,sx*(w/2+.3),0,.54,1); });
    P(w+1.2,.6,.30,sm,0,hh/2+.30,.55,1);
    P(w+1.6,.22,.46,sm,0,hh/2+.68,.63,1);
    P(w+1.3,.35,.70,sm,0,-hh/2-.18,.72,1);
    P(w+1.5,.14,.86,sm,0,-hh/2-.40,.80,1);
    P(w+1.2,.10,.12,m.mull,0,-hh/2-.50,1.17,false);
    g.add(grp); return grp;
  }
  var seed=11; function rnd(){ seed=(seed*16807)%2147483647; return (seed-1)/2147483646; }
  var geoBlob=new THREE.IcosahedronGeometry(1,0), geoLeaf=new THREE.ConeGeometry(1,1,4,1,true);
  var _mx=new THREE.Matrix4(), _q=new THREE.Quaternion(), _e=new THREE.Euler(), _v=new THREE.Vector3(), _sc=new THREE.Vector3(), _d=new THREE.Vector3(), _up=new THREE.Vector3(0,1,0);
  geoLeaf.translate(0,0,0);
  function planter(g,m,len,ax,cx,cz,y0){
    var p=new THREE.Group(); p.position.set(cx,y0,cz); p.rotation.y=(ax==="z")?Math.PI/2:(ax==="r"?Math.PI:0);
    function pc(geo,mat,fn){ var o=M(geo,mat,fn); p.add(o); return o; }
    pc(new THREE.BoxGeometry(len,.2,1.9),m.trim,function(o){o.position.y=.1;});
    [-1,1].forEach(function(sz){ pc(new THREE.BoxGeometry(len,1.15,.18),m.trim,function(o){o.position.set(0,.62,sz*.86);o.castShadow=true;}); });
    [-1,1].forEach(function(sx){ pc(new THREE.BoxGeometry(.18,1.15,1.9),m.trim,function(o){o.position.set(sx*(len/2-.09),.62,0);}); });
    pc(new THREE.BoxGeometry(len+.1,.12,2.1),m.trim,function(o){o.position.y=1.26;});
    pc(new THREE.BoxGeometry(len-.36,.1,1.55),m.soil,function(o){o.position.y=1.0;});
    var out=(ax==="z")?-1:1, acc={p:[],c:[]};
    pc(new THREE.BoxGeometry(len-.5,.5,1.3),m.greenBase,function(o){o.position.y=1.2;});
    (function(){
      var n=Math.max(2,Math.round(len/1.05)), PP=[], UU=[], NN=[];
      function card(cx,cy,cz,sw,sh,yaw){
        var ca=Math.cos(yaw), sa=Math.sin(yaw), hw=sw/2;
        function pt(ox,oy){ return [cx+ox*ca, cy+oy, cz-ox*sa]; }
        var a=pt(-hw,0), b=pt(hw,0), c=pt(hw,sh), d=pt(-hw,sh);
        [[a,0,0],[b,1,0],[c,1,1],[a,0,0],[c,1,1],[d,0,1]].forEach(function(t){
          PP.push(t[0][0],t[0][1],t[0][2]); UU.push(t[1],t[2]);
          NN.push(0,1,0); });
      }
      for(var i=0;i<n;i++){
        var fx=-len/2+.5+(len-1)*(i+.5)/n+(rnd()-.5)*.26;
        var sw=1.3+rnd()*.5, sh=1.05+rnd()*.5, cz=(rnd()-.5)*.5, yaw=rnd()*3.1416;
        card(fx,1.02,cz,sw,sh,yaw); card(fx,1.02,cz,sw,sh,yaw+1.5708);
      }
      var fg=new THREE.BufferGeometry();
      fg.setAttribute("position",new THREE.Float32BufferAttribute(PP,3));
      fg.setAttribute("uv",new THREE.Float32BufferAttribute(UU,2));
      fg.setAttribute("normal",new THREE.Float32BufferAttribute(NN,3));
      pc(fg,m.leaf,function(o){ o.castShadow=false; o.receiveShadow=false; });
    })();
    var pal=[[.035,.09,.03],[.055,.13,.04],[.08,.18,.05],[.12,.24,.065],[.04,.12,.07],[.15,.25,.07],[.03,.07,.03]];
    var tn=[.85+rnd()*.35,.85+rnd()*.4,.8+rnd()*.45];
    function put(base,mt,col){
      var gg=base.index?base.toNonIndexed():base.clone(); gg.applyMatrix4(mt);
      var ps=gg.attributes.position.array, j=0;
      for(var t=0;t<ps.length;t+=9){ var k=.8+rnd()*.38;
        for(var q=0;q<3;q++){ acc.p.push(ps[t+q*3],ps[t+q*3+1],ps[t+q*3+2]); acc.c.push(col[0]*k*tn[0],col[1]*k*tn[1],col[2]*k*tn[2]); } }
      gg.dispose();
    }
    function blob(x,y,z,r,sx,sy,sz,col){
      _q.setFromEuler(_e.set(rnd()*6,rnd()*6,rnd()*6));
      put(geoBlob,_mx.compose(_v.set(x,y,z),_q,_sc.set(r*sx,r*sy,r*sz)),col);
    }
    function frond(x,y,z,dx,dy,dz,L,w,col){
      _d.set(dx,dy,dz).normalize(); _q.setFromUnitVectors(_up,_d);
      put(geoLeaf,_mx.compose(_v.set(x+_d.x*L/2,y+_d.y*L/2,z+_d.z*L/2),_q,_sc.set(w,L,w*.35)),col);
    }
    function pick(){ return pal[Math.floor(rnd()*pal.length)]; }
    var x;
    for(x=-len/2+.35;x<len/2-.2;x+=.38+rnd()*.25){ var r=.55+rnd()*.6;
      blob(x,1.15+r*.7+rnd()*.5,(rnd()-.5)*.8*out,r,1.15,.85,1.0,pick()); }
    for(x=-len/2+.5;x<len/2-.4;x+=.45+rnd()*.5){
      var nf=4+Math.floor(rnd()*4);
      for(var f=0;f<nf;f++) frond(x,1.15,(rnd()-.5)*.6*out,(rnd()-.5)*.8,1.1+rnd()*.5,out*(.05+rnd()*.25),1.9+rnd()*1.3,.2+rnd()*.2,pick());
    }
    for(x=-len/2+.3;x<len/2-.2;x+=.5+rnd()*.3){ var rl=.4+rnd()*.2;
      blob(x,1.22+rnd()*.12,out*(.88+rnd()*.12),rl,1.55,.9,1.0,pick()); }
    var fg=new THREE.BufferGeometry();
    fg.setAttribute("position",new THREE.Float32BufferAttribute(acc.p,3));
    fg.setAttribute("color",new THREE.Float32BufferAttribute(acc.c,3));
    fg.computeVertexNormals();
    pc(fg,m.green,function(o){o.castShadow=false;o.receiveShadow=true;});
    g.add(p); return p;
  }
  var FX0=LEFTX-BAL, FX1=BW/2;
  var RZ=0;
  function bx(g,type,w,hh,dp,mat,u,y,v,shadow){
    var o, geo, wu=!!(mat&&mat.userData&&mat.userData.worldUV);
    if(type==="left"){ geo=new THREE.BoxGeometry(dp,hh,w); if(wu) uvBox(geo,dp,hh,w,UVTILE);
      o=M(geo,mat,function(q){q.position.set(LEFTX-v,y,u);}); }
    else { geo=new THREE.BoxGeometry(w,hh,dp); if(wu) uvBox(geo,w,hh,dp,UVTILE);
      o=M(geo,mat,function(q){q.position.set(u,y,type==="front"?FRONT+v:-BD/2+RZ-v);}); }
    if(shadow!==false){ o.castShadow=true; o.receiveShadow=true; } g.add(o); return o;
  }
  function a0p(c,len,k,n){ return c-len/2+k*len/n; }
  function poolPlane(g,m,type,u,v,w,dd,y){
    var geo=new THREE.PlaneGeometry(w,dd).rotateX(-Math.PI/2);
    var o=M(geo,m.pool,function(q){
      if(type==="left") q.position.set(LEFTX-v,y,u);
      else q.position.set(u,y,type==="front"?FRONT+v:-BD/2+RZ-v);
      if(type==="left"){ q.rotation.y=Math.PI/2; }
      q.castShadow=false; q.receiveShadow=false; q.renderOrder=6; });
    g.add(o); return o;
  }
  function balcLights(g,m,type,a0,a1,d,c,len){
    if(POOLO<=0) return;
    var n=Math.max(1,Math.round(len/6.2)), k;
    for(k=0;k<n;k++){
      var u=a0p(c,len,k+.5,n), vv=d-1.75;
      bx(g,type,.42,.07,.42,m.glow,u,-.96,vv,false);
      poolPlane(g,m,type,u,vv,5.6,5.6,.045);
    }
    poolPlane(g,m,type,c,d*.30,len*.86,d*1.05,.035);
  }
  function soffit(g,mat,type,len,d,c,y){
    var geo=new THREE.PlaneGeometry(len,d); geo.rotateX(Math.PI/2);
    var uv=geo.attributes.uv; for(var k=0;k<uv.count;k++){ uv.setX(k,uv.getX(k)*len/1.4); uv.setY(k,uv.getY(k)*d/3); }
    var o=M(geo,mat,function(q){ q.receiveShadow=true;
      if(type==="left"){ q.rotation.y=-Math.PI/2; q.position.set(LEFTX-d/2,y,c); }
      else if(type==="rear"){ q.rotation.y=Math.PI; q.position.set(c,y,-BD/2+RZ-d/2); }
      else q.position.set(c,y,FRONT+d/2); });
    g.add(o); return o;
  }
  function slab(g,m,type,a0,a1,d,mode,i,capA,capB){
    var len=a1-a0, c=(a0+a1)/2;
    bx(g,type,len,.9,d,m.trim,c,-.45,d/2);
    soffit(g,m.soffit,type,len-.1,d-.1,c,-.93);
    balcLights(g,m,type,a0,a1,d,c,len);
    [[-.14,.28,.18,.3],[-.42,.3,.44,.8],[-.68,.26,.2,.4],[-.95,.32,.58,1.1]].forEach(function(st){
      bx(g,type,len+st[3],st[1],st[2]+.55,m.trim,c,st[0],d-.55+(st[2]+.55)/2); });
    var lit=(mode==="terr"||i===1||i===3);
    if(lit) bx(g,type,len+.1,.08,.1,m.slit,c,.04,d+.3,false);
    if(mode==="terr"){
      bx(g,type,len,3.5,.4,m.flute,c,1.75,d-.2);
      bx(g,type,len+.2,.3,.75,m.trim,c,3.65,d-.2);
      return;
    }
    if(mode==="solid"){
      bx(g,type,len,1.90,.42,m.trim,c,.95,d-.2);
      [[2.05,.30,.56,.10],[2.35,.30,.72,.24],[2.63,.26,.88,.36],[2.87,.22,1.00,.46]]
        .forEach(function(st){ bx(g,type,len+st[3],st[1],st[2],m.trim,c,st[0],d-.2+(st[2]-.42)/2); });
      return;
    }
    bx(g,type,len,1.45,.4,lit?m.flute:m.trim,c,.725,d-.2);
    if(type==="front"&&i===2&&a0===-6.2){
      var A0=-6.2,A1=14.0;
      railingSeg(g,m,type,A0-a0,(a0+A0)/2,d-.2,true); railingSeg(g,m,type,A1-A0,(A0+A1)/2,d-.2,true,true); railingSeg(g,m,type,a1-A1,(A1+a1)/2,d-.2,true);
    } else railingSeg(g,m,type,len,c,d-.2,i<=2);
    [capA?a0+.23:null, capB?a1-.23:null].forEach(function(ex){
      if(ex===null) return;
      var PH=(mode==="solid")?2.98:3.50;
      bx(g,type,.46,PH,d-.25,m.trim,ex,PH/2,(d-.25)/2);
      bx(g,type,.60,.26,d-.11,m.trim,ex,PH-.13,(d-.11)/2);
      if(mode!=="solid") bx(g,type,.52,.20,d-.18,m.trim,ex,1.45,(d-.18)/2);
    });
  }
  function railingSeg(g,m,type,len,c,v,bal,iron){
    var y0=1.45, hgt=2.05;
    if(iron){
      var ig=new THREE.PlaneGeometry(len,hgt), iu=ig.attributes.uv;
      for(var q=0;q<iu.count;q++) iu.setX(q,iu.getX(q)*len/4.1);
      g.add(M(ig,m.iron,function(o){ o.position.set(c,y0+hgt/2,FRONT+v); o.castShadow=true; }));
      bx(g,type,len,.3,.42,m.mull,c,y0+.15,v); bx(g,type,len,.22,.4,m.mull,c,y0+hgt+.04,v);
      var ni=Math.max(1,Math.round(len/3.5));
      for(var k4=0;k4<=ni;k4++){ var px=a0p(c,len,k4,ni); bx(g,type,.34,hgt+.1,.34,m.mull,px,y0+hgt/2,v); bx(g,type,.3,.3,.3,m.mull,px,y0+hgt+.3,v); }
      return;
    }
    if(bal){
      var pg=new THREE.BoxGeometry(len,hgt,.12), uv=pg.attributes.uv;
      for(var k=0;k<uv.count;k++) uv.setX(k,uv.getX(k)*len/2.9);
      var o=M(pg,m.balus,function(q){ if(type==="left"){ q.rotation.y=Math.PI/2; q.position.set(LEFTX-v,y0+hgt/2,c);} else q.position.set(c,y0+hgt/2,type==="front"?FRONT+v:-BD/2-v); });
      g.add(o);
      bx(g,type,len,.28,.5,m.trim,c,y0+.14,v);
      bx(g,type,len,.26,.58,m.trim,c,3.37,v);
      var n=Math.max(1,Math.round(len/6));
      for(var k2=0;k2<=n;k2++) bx(g,type,.5,hgt+.1,.5,m.trim,a0p(c,len,k2,n),y0+hgt/2,v);
    } else {
      bx(g,type,len,hgt-.1,.1,m.glassRail,c,y0+hgt/2,v,false);
      bx(g,type,len,.28,.3,m.mull,c,y0+.14,v);
      bx(g,type,len,.14,.24,m.mull,c,3.43,v);
      var n2=Math.max(1,Math.round(len/7));
      for(var k3=0;k3<=n2;k3++) bx(g,type,.14,hgt,.14,m.mull,a0p(c,len,k3,n2),y0+hgt/2,v);
    }
  }
  function planterRun(g,m,type,a0,a1,d,cols){
    var pieces=[[a0+.6,a1-.6]];
    (cols||[]).forEach(function(cp){ var nx=[]; pieces.forEach(function(p){
      if(cp+1.6<p[0]||cp-1.6>p[1]){ nx.push(p); return; }
      if(cp-1.6-p[0]>=3) nx.push([p[0],cp-1.6]); if(p[1]-(cp+1.6)>=3) nx.push([cp+1.6,p[1]]); }); pieces=nx; });
    pieces.forEach(function(p){ var len=p[1]-p[0], c=(p[0]+p[1])/2;
      if(type==="rear") planter(g,m,len,"r",c,-BD/2+RZ-d+1.7,0);
      else if(type==="front") planter(g,m,len,"x",c,FRONT+d-1.7,0);
      else planter(g,m,len,"z",LEFTX-d+1.7,c,0); });
  }
  function colDress(add,m,x,z,r,y0,y1){
    function at(geo,y){ add(M(geo,m.trim,function(o){o.position.set(x,y,z);})); }
    at(new THREE.BoxGeometry(r*2.9,.38,r*2.9),y0+.19);
    at(new THREE.CylinderGeometry(r*1.3,r*1.42,.32,24),y0+.54);
    at(new THREE.CylinderGeometry(r*1.04,r*1.14,.12,24),y1-1.05);
    add(M(new THREE.CylinderGeometry(r*.93,r*.93,.14,24),m.dark,function(o){o.position.set(x,y1-1.17,z);}));
    at(new THREE.CylinderGeometry(r*1.2,r*1.2,.05,24),y1-.95);
    at(new THREE.CylinderGeometry(r*1.42,r*1.08,.55,24),y1-.7);
    at(new THREE.BoxGeometry(r*2.9,.34,r*2.9),y1-.17);
  }
  var carG=null;
  function carMerge(list){ var pos=[],nor=[];
    list.forEach(function(b){ var g=new THREE.BoxGeometry(b[0],b[1],b[2]).toNonIndexed();
      var mx=new THREE.Matrix4().compose(new THREE.Vector3(b[3],b[4],b[5]),new THREE.Quaternion().setFromEuler(new THREE.Euler(b[6],b[7],b[8])),new THREE.Vector3(1,1,1));
      g.applyMatrix4(mx); var p=g.attributes.position.array,n=g.attributes.normal.array;
      for(var i=0;i<p.length;i++){ pos.push(p[i]); nor.push(n[i]); } g.dispose(); });
    var o=new THREE.BufferGeometry(); o.setAttribute("position",new THREE.Float32BufferAttribute(pos,3)); o.setAttribute("normal",new THREE.Float32BufferAttribute(nor,3)); return o; }
  function carGeo(){
    if(carG) return carG;
    function side(pts,depth,bev){ var sh=new THREE.Shape(); pts.forEach(function(p,i){ if(i) sh.lineTo(p[0],p[1]); else sh.moveTo(p[0],p[1]); });
      var g=new THREE.ExtrudeGeometry(sh,{depth:depth,bevelEnabled:!!bev,bevelSize:bev||0,bevelThickness:bev||0,bevelSegments:1,curveSegments:1});
      g.translate(0,0,-depth/2); g.rotateY(-Math.PI/2); return g; }
    var cab=side([[2.9,2.8],[1.2,4.1],[-2.7,4.1],[-4.7,2.8]],5.0,0), cp=cab.attributes.position;
    for(var i=0;i<cp.count;i++) cp.setX(i,cp.getX(i)*(1-.2*(cp.getY(i)-2.8)/1.3));
    cab.computeVertexNormals();
    carG={
      body :side([[-6.7,.85],[6.7,.85],[6.7,1.7],[6.35,2.3],[3.2,2.72],[2.6,2.8],[-4.6,2.8],[-6.4,2.6],[-6.7,1.9]],5.6,.12),
      under:new THREE.BoxGeometry(5.1,.6,12.3),
      cabin:cab,
      pillars:carMerge([[.16,1.45,.32,2.27,3.45,-.55,0,0,.367],[.16,1.45,.32,-2.27,3.45,-.55,0,0,-.367],
        [.15,.15,2.15,2.2,3.45,2.05,.652,0,.367],[.15,.15,2.15,-2.2,3.45,2.05,.652,0,-.367],
        [.15,.15,2.4,2.2,3.45,-3.7,-.575,0,.367],[.15,.15,2.4,-2.2,3.45,-3.7,-.575,0,-.367],
        [.12,.1,3.9,1.99,4.1,-.75,0,0,0],[.12,.1,3.9,-1.99,4.1,-.75,0,0,0]]),
      chrome:carMerge([[.07,.09,7.7,2.52,2.84,-.9,0,0,0],[.07,.09,7.7,-2.52,2.84,-.9,0,0,0],
        [.5,.05,.05,2.65,3.0,2.3,0,0,0],[.5,.05,.05,-2.65,3.0,2.3,0,0,0],
        [4.0,.07,.07,0,2.84,3.0,0,0,0]]),
      mirror:carMerge([[.3,.26,.46,2.9,3.1,2.3,0,0,0],[.3,.26,.46,-2.9,3.1,2.3,0,0,0]]),
      shut:carMerge([[.05,1.45,.05,2.935,1.75,-.55,0,0,0],[.05,1.45,.05,-2.935,1.75,-.55,0,0,0],
        [.05,1.45,.05,2.935,1.75,2.35,0,0,0],[.05,1.45,.05,-2.935,1.75,2.35,0,0,0],
        [.05,1.45,.05,2.935,1.75,-3.3,0,0,0],[.05,1.45,.05,-2.935,1.75,-3.3,0,0,0],
        [.05,.06,5.9,2.935,1.15,-.5,0,0,0],[.05,.06,5.9,-2.935,1.15,-.5,0,0,0]]),
      plate:carMerge([[1.7,.5,.05,0,1.4,6.93,0,0,0],[1.7,.5,.05,0,1.7,-6.9,0,0,0]]),
      roof :new THREE.BoxGeometry(3.9,.14,4.05),
      wheel:new THREE.CylinderGeometry(.98,.98,.62,14).rotateZ(Math.PI/2),
      hub  :new THREE.CylinderGeometry(.56,.56,.7,10).rotateZ(Math.PI/2),
      arch :new THREE.CylinderGeometry(1.2,1.2,.1,14).rotateZ(Math.PI/2),
      lamp :new THREE.BoxGeometry(1.1,.26,.16),
      grille:new THREE.BoxGeometry(2.9,.38,.14),
      airdam:new THREE.BoxGeometry(4.6,.28,.1),
      strip:new THREE.BoxGeometry(4.5,.14,.12),
      blob :new THREE.PlaneGeometry(9,16).rotateX(-Math.PI/2)
    };
    return carG;
  }
  function putCar(g,m,paint,x,y,z,sx){
    var C=carGeo(), c=new THREE.Group(); c.position.set(x,y,z); c.rotation.y=Math.PI; if(sx) c.scale.x=sx;
    function P(geo,mat,px,py,pz,sh,rc){ var o=new THREE.Mesh(geo,mat); o.position.set(px,py,pz); if(sh!==false) o.castShadow=true; if(rc) o.receiveShadow=true; c.add(o); return o; }
    P(C.blob,m.blob,0,.04,0,false);
    P(C.body,paint,0,0,0,true,true); P(C.under,m.arch,0,.58,0,false);
    P(C.cabin,m.tint,0,0,0,true,true); P(C.roof,paint,0,4.12,-.75,true,true);
    P(C.pillars,m.arch,0,0,0,false); P(C.chrome,m.metal,0,0,0,false); P(C.mirror,paint,0,0,0,false);
    P(C.shut,m.arch,0,0,0,false); P(C.plate,m.plate,0,0,0,false);
    [-1,1].forEach(function(a){ [-1,1].forEach(function(b){
      P(C.arch,m.arch,a*2.9,.98,b*4.35,false); P(C.wheel,m.tyre,a*2.82,.98,b*4.35,true); P(C.hub,m.hub,a*2.82,.98,b*4.35,false); }); });
    P(C.grille,m.arch,0,1.55,6.84,false); P(C.airdam,m.arch,0,1.02,6.8,false);
    [-1,1].forEach(function(a){ P(C.lamp,m.glow,a*2.05,1.98,6.72,false); });
    P(C.strip,m.tail,0,2.35,-6.66,false); P(C.airdam,m.arch,0,1.35,-6.8,false);
    g.add(c); return c;
  }
  function buildPlan(g,m,lv,S){
    var H=lv.h, WT=.70, CLR=H-.90;
    function put(w,hh,d,mat,x,y,z,sh){
      var o=M(new THREE.BoxGeometry(w,hh,d),mat,function(q){ q.position.set(x,y,z);
        if(sh!==false){ q.castShadow=true; q.receiveShadow=true; } });
      g.add(o); return o; }
    function wall(a0,b0,a1,b1,o){
      o=o||{};
      var t=o.t||WT, h=(o.h===undefined?CLR:o.h), mat=o.mat||m.stone;
      var horiz=Math.abs(b1-b0)<.01;
      var u0=Math.min(horiz?a0:b0,horiz?a1:b1), u1=Math.max(horiz?a0:b0,horiz?a1:b1);
      var v =horiz?b0:a0, segs=[[u0,u1]];
      (o.gaps||[]).forEach(function(q){ var out=[];
        segs.forEach(function(sg){
          if(q[1]<=sg[0]||q[0]>=sg[1]){ out.push(sg); return; }
          if(q[0]>sg[0]) out.push([sg[0],q[0]]);
          if(q[1]<sg[1]) out.push([q[1],sg[1]]); });
        segs=out; });
      segs.forEach(function(sg){ var L=sg[1]-sg[0]; if(L<=.03) return;
        put(horiz?L:t, h, horiz?t:L, mat, horiz?(sg[0]+sg[1])/2:v, h/2, horiz?v:(sg[0]+sg[1])/2); });
      var dh=(o.dh===undefined?7.0:o.dh);
      if(dh<h) (o.gaps||[]).forEach(function(q){ var L=q[1]-q[0];
        put(horiz?L:t, h-dh, horiz?t:L, mat, horiz?(q[0]+q[1])/2:v, dh+(h-dh)/2, horiz?v:(q[0]+q[1])/2); });
    }
    function sub(rs,v){ var out=[];
      rs.forEach(function(r){
        var ix0=Math.max(r[0],v[0]), ix1=Math.min(r[2],v[2]),
            iz0=Math.max(r[1],v[1]), iz1=Math.min(r[3],v[3]);
        if(ix0>=ix1||iz0>=iz1){ out.push(r); return; }
        if(r[1]<iz0) out.push([r[0],r[1],r[2],iz0]);
        if(iz1<r[3]) out.push([r[0],iz1,r[2],r[3]]);
        if(r[0]<ix0) out.push([r[0],iz0,ix0,iz1]);
        if(ix1<r[2]) out.push([ix1,iz0,r[2],iz1]); });
      return out; }
    var VOID=S.voids;
    var plate=[[-17.10,-17.30,18.50,38.00],[-15.40,-38.90,18.50,-17.30]];
    VOID.forEach(function(v){ plate=sub(plate,v); });
    var mFloor=new THREE.MeshPhysicalMaterial({
      map:TXM.c,normalMap:TXM.n,roughnessMap:TXM.r,normalScale:V2(.30),
      color:0xf4efe6,roughness:.34,metalness:0,clearcoat:.55,clearcoatRoughness:.075,
      envMap:envTex||null,envMapIntensity:.55,transparent:true});
    var mCeil=new THREE.MeshStandardMaterial({color:0xf6f3ee,roughness:.95,transparent:true});
    m.gfFloor=mFloor; m.gfCeil=mCeil;
    plate.forEach(function(r){
      var w=r[2]-r[0], d=r[3]-r[1], cx=(r[0]+r[2])/2, cz=(r[1]+r[3])/2;
      if(w<=.05||d<=.05) return;
      var f=put(w,.50,d,mFloor,cx,-.25,cz,false); f.receiveShadow=true;
      uvBox(f.geometry,w,.50,d,UVTILE*1.9);
      put(w,.10,d,mCeil,cx,CLR+.05,cz,false).userData.ceil=1; });
    function flightZ(xc,w,zS,n,run,rise,yS,dir){
      var k, d=(dir===1?1:-1), ang=Math.atan2(rise,run)*(-d), Ln=Math.hypot(run*n,rise*n), o;
      for(k=0;k<n;k++){ var yy=yS+(k+1)*rise;
        put(w,.17,run+.14,m.stone,xc,yy-.085,zS+d*(k+.5)*run);
        put(w-.08,rise-.1,.1,m.trim,xc,yy-rise/2-.1,zS+d*(k*run+.05)); }
      [-1,1].forEach(function(sg){ o=put(.22,.58,Ln,m.trim,xc+sg*(w/2+.11),yS+rise*n/2-.2,zS+d*run*n/2); o.rotation.x=ang; });
      o=put(w,.30,Ln,m.trim,xc,yS+rise*n/2-.44,zS+d*run*n/2); o.rotation.x=ang;
      o=put(.09,.09,Ln,m.mull,xc-(w/2+.1),yS+rise*n/2+2.7,zS+d*run*n/2,false); o.rotation.x=ang;
      for(k=0;k<=n;k+=2) put(.06,2.7,.06,m.mull,xc-(w/2+.1),yS+(k+.5)*rise+1.35,zS+d*(k+.5)*run,false);
      return yS+n*rise;
    }
    function flightX(zc,w,xS,n,run,rise,yS,dir){
      var k, d=(dir===1?1:-1), ang=Math.atan2(rise,run)*d, Ln=Math.hypot(run*n,rise*n), o;
      for(k=0;k<n;k++){ var yy=yS+(k+1)*rise;
        put(run+.14,.17,w,m.stone,xS+d*(k+.5)*run,yy-.085,zc);
        put(.1,rise-.1,w-.08,m.trim,xS+d*(k*run+.05),yy-rise/2-.1,zc); }
      [-1,1].forEach(function(sg){ o=put(Ln,.58,.22,m.trim,xS+d*run*n/2,yS+rise*n/2-.2,zc+sg*(w/2+.11)); o.rotation.z=ang; });
      o=put(Ln,.30,w,m.trim,xS+d*run*n/2,yS+rise*n/2-.44,zc); o.rotation.z=ang;
      o=put(Ln,.09,.09,m.mull,xS+d*run*n/2,yS+rise*n/2+2.7,zc-(w/2+.1),false); o.rotation.z=ang;
      for(k=0;k<=n;k+=2) put(.06,2.7,.06,m.mull,xS+d*(k+.5)*run,yS+(k+.5)*rise+1.35,zc-(w/2+.1),false);
      return yS+n*rise;
    }
    function landing(x0,z0,x1,z1,y){ put(x1-x0,.32,z1-z0,m.trim,(x0+x1)/2,y-.16,(z0+z1)/2,false); }
    function commonStair(){
      var rise=H/17, y=flightZ(11.95,3.55,-2.00,8,.80,rise,0,-1);
      y+=rise; landing(10.00,-11.60,18.40,-8.40,y);
      flightZ(16.45,3.55,-11.60,8,.80,rise,y,1);
    }
    function liftCar(x0,z0,x1,z1,face){
      var cx=(x0+x1)/2, cz=(z0+z1)/2, ix=(x1-x0)-.55, iz=(z1-z0)-.55, t=.16, ch=7.3;
      put(ix,.14,iz,m.wood,cx,.07,cz,false);
      put(ix,.12,iz,m.trim,cx,ch-.06,cz,false);
      put(ix-1.1,.05,iz-1.1,m.glow,cx,ch-.15,cz,false);
      [["z-",cx,cz-iz/2+t/2,ix,t],["z+",cx,cz+iz/2-t/2,ix,t],
       ["x-",cx-ix/2+t/2,cz,t,iz],["x+",cx+ix/2-t/2,cz,t,iz]].forEach(function(q){
        if(q[0]===face) return;
        var hz=(q[0]==="z-"||q[0]==="z+"), nx=(q[0]==="x-")?1:(q[0]==="x+")?-1:0, nz=(q[0]==="z-")?1:(q[0]==="z+")?-1:0;
        put(q[3],ch-.14,q[4],m.cab,q[1],(ch-.14)/2+.07,q[2],false);
        put(hz?q[3]-1.0:.04,4.3,hz?.04:q[4]-1.0,m.metal,q[1]+nx*.09,3.9,q[2]+nz*.09,false); });
      var dw=(face==="x-"||face==="x+")?iz:ix, dnx=(face==="x-")?-1:(face==="x+")?1:0,
          dnz=(face==="z-")?-1:(face==="z+")?1:0, dx=cx+dnx*(ix/2), dz=cz+dnz*(iz/2), hz2=(dnz!==0);
      function leaf(off,wd){ put(hz2?wd:.12,6.9,hz2?.12:wd,m.metal,dx+(hz2?off:dnx*.06),3.45,dz+(hz2?dnz*.06:off),false); }
      leaf(-(dw-.9)/4,(dw-.9)/2); leaf((dw-.9)/4,(dw-.9)/2);
      put(hz2?.05:.14,6.9,hz2?.14:.05,m.mull,dx+(hz2?0:dnx*.07),3.45,dz+(hz2?dnz*.07:0),false);
      put(hz2?dw-.3:.16,.16,hz2?.16:dw-.3,m.mull,dx+dnx*.10,7.05,dz+dnz*.10,false);
      put(hz2?.9:.16,.14,hz2?.16:.9,m.glow,dx+dnx*.13,7.25,dz+dnz*.13,false);
    }
    S.walls.forEach(function(q){ wall(q[0],q[1],q[2],q[3],q[4]); });
    S.shafts.forEach(function(v){
      var f=v[4], gp;
      function side(key,a0,b0,a1,b1,along){
        gp=(f===key)?[[(along[0]+along[1])/2-2.1,(along[0]+along[1])/2+2.1]]:[];
        wall(a0,b0,a1,b1,{t:.45,mat:m.trim,gaps:gp,dh:7.0}); }
      side("z-",v[0],v[1],v[2],v[1],[v[0],v[2]]);
      side("z+",v[0],v[3],v[2],v[3],[v[0],v[2]]);
      side("x-",v[0],v[1],v[0],v[3],[v[1],v[3]]);
      side("x+",v[2],v[1],v[2],v[3],[v[1],v[3]]);
      if(f) liftCar(v[0],v[1],v[2],v[3],f); });
    if(S.commonStair) commonStair();
    if(S.extra) S.extra(flightZ,flightX,landing,put,wall);
    var lamps=[];
    (S.lamps||[]).forEach(function(p){
      g.add(M(new THREE.CylinderGeometry(.42,.42,.07,14),m.glow,function(o){ o.position.set(p[0],CLR-.06,p[1]); }));
      var l=new THREE.PointLight(0xffc48a,p[2]||1.25,p[3]||21,2);
      l.position.set(p[0],CLR-.9,p[1]); l.userData.i=l.intensity; g.add(l); lamps.push(l); });
    lv.lights=(lv.lights||[]).concat(lamps);
  }
  function furnMats(){
    function S(o){ o.transparent=true; return new THREE.MeshStandardMaterial(o); }
    return {
      wood :S({map:texWood,color:0xa98c6b,roughness:.55}),
      dwood:S({map:texWood,color:0x6d5641,roughness:.5}),
      uph  :S({color:0x8d8373,roughness:.95}),
      cush :S({color:0xa79c88,roughness:.97}),
      linen:S({color:0xeee8dc,roughness:.98}),
      acc  :S({color:0x9c6540,roughness:.9}),
      rug  :S({color:0x6b5a49,roughness:1}),
      leg  :S({color:0x3b3027,roughness:.45,metalness:.40}),
      mar  :S({color:0xece5d8,roughness:.22,metalness:.04}),
      metal:S({color:0x3a3b41,roughness:.38,metalness:.72}),
      cer  :S({color:0xf7f5f1,roughness:.18,metalness:.02}),
      green:S({color:0x35562c,roughness:1}),
      glass:S({color:0xcfe0e6,roughness:.08,transparent:true,opacity:.22,
               envMap:envTex||null,envMapIntensity:.5}),
      lamp :S({color:0xffe6bd,emissive:0xffc880,emissiveIntensity:1.6,roughness:1}),
      tv   :S({color:0x121316,roughness:.22,metalness:.35})
    };
  }
  function furnKit(G,fm){
    function b(x0,x1,y0,y1,z0,z1,mat){
      var o=M(new THREE.BoxGeometry(Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0)),mat,function(q){
        q.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2); q.castShadow=false; q.receiveShadow=true; });
      G.add(o); return o; }
    function cyl(r0,r1,h,mat,x,y,z,seg){
      var o=M(new THREE.CylinderGeometry(r0,r1,h,seg||16),mat,function(q){
        q.position.set(x,y,z); q.castShadow=false; q.receiveShadow=true; });
      G.add(o); return o; }
    function P4(cx,cz,f,u,v,du,dv,y0,y1,mat){
      if(f===0) b(cx+u-du/2,cx+u+du/2,y0,y1,cz-v-dv/2,cz-v+dv/2,mat);
      if(f===1) b(cx-u-du/2,cx-u+du/2,y0,y1,cz+v-dv/2,cz+v+dv/2,mat);
      if(f===2) b(cx-v-dv/2,cx-v+dv/2,y0,y1,cz-u-du/2,cz-u+du/2,mat);
      if(f===3) b(cx+v-dv/2,cx+v+dv/2,y0,y1,cz+u-du/2,cz+u+du/2,mat);
    }
    function rug(x0,x1,z0,z1){ b(x0,x1,.01,.09,z0,z1,fm.rug); }
    function bed(cx,cz,f,w,L){
      function Q(u,v,du,dv,y0,y1,m){ P4(cx,cz,f,u,v,du,dv,y0,y1,m); }
      Q(0,0,w,L,.55,1.05,fm.dwood);
      Q(0,0,w-.5,L-.5,.18,.55,fm.leg);
      Q(0,0,w-.12,L-.12,1.05,1.95,fm.linen);
      Q(0,-L/2+.10,w,.34,.55,3.50,fm.uph);
      Q(0,-L/2+.30,w,.22,.55,3.62,fm.dwood);
      var pw=Math.min(2.5,(w-.7)/2);
      [-1,1].forEach(function(s){
        Q(s*(pw/2+.16),-L/2+.80,pw,1.35,1.95,2.32,fm.linen); });
      Q(0,L/2-1.25,w-.3,2.1,1.95,2.08,fm.acc);
    }
    function sideTable(x,z){
      b(x-.78,x+.78,1.55,1.72,z-.72,z+.72,fm.wood);
      b(x-.62,x+.62,.62,1.55,z-.58,z+.58,fm.dwood);
      [[-.64,-.58],[.64,-.58],[-.64,.58],[.64,.58]].forEach(function(q){
        b(x+q[0]-.07,x+q[0]+.07,0,.62,z+q[1]-.07,z+q[1]+.07,fm.leg); });
    }
    function lampS(x,z){
      cyl(.09,.09,1.05,fm.metal,x,2.22,z);
      cyl(.40,.30,.72,fm.lamp,x,3.08,z,14);
    }
    function wardrobe(x0,x1,z0,z1,f,h){
      h=h||7.6;
      b(x0,x1,0,h,z0,z1,fm.dwood);
      b(x0,x1,h,h+.18,z0,z1,fm.wood);
      var alongX=Math.abs(x1-x0)>=Math.abs(z1-z0);
      var L=alongX?Math.abs(x1-x0):Math.abs(z1-z0), n=Math.max(2,Math.round(L/2.2));
      for(var i=1;i<n;i++){
        var t=(alongX?Math.min(x0,x1):Math.min(z0,z1))+L*i/n;
        if(alongX) b(t-.03,t+.03,.25,h-.25,(f===1?z1:z0)-(f===1?.03:-.03),(f===1?z1:z0)+(f===1?.03:-.03),fm.leg);
        else       b((f===3?x1:x0)-(f===3?.03:-.03),(f===3?x1:x0)+(f===3?.03:-.03),.25,h-.25,t-.03,t+.03,fm.leg);
      }
    }
    function tvUnit(cx,cz,f,w){
      function Q(u,v,du,dv,y0,y1,m){ P4(cx,cz,f,u,v,du,dv,y0,y1,m); }
      Q(0,0,w,1.25,.45,2.05,fm.dwood);
      Q(0,-.05,w-.6,1.05,.10,.45,fm.leg);
      Q(0,.18,w*.78,.16,3.30,7.05,fm.tv);
      Q(0,.30,w*.70,.05,3.42,6.92,fm.metal);
    }
    function armchair(cx,cz,f){
      function Q(u,v,du,dv,y0,y1,m){ P4(cx,cz,f,u,v,du,dv,y0,y1,m); }
      Q(0,0,2.75,2.60,.42,1.32,fm.uph);
      Q(0,.10,2.20,2.10,1.32,1.78,fm.cush);
      Q(0,-1.12,2.75,.36,.42,2.75,fm.uph);
      [-1.20,1.20].forEach(function(u){ Q(u,0,.42,2.60,.42,1.95,fm.uph); });
      [[-1.1,-1.0],[1.1,-1.0],[-1.1,1.0],[1.1,1.0]].forEach(function(q){
        Q(q[0],q[1],.13,.13,0,.42,fm.leg); });
    }
    function wc(cx,cz,f){
      function Q(u,v,du,dv,y0,y1,m){ P4(cx,cz,f,u,v,du,dv,y0,y1,m); }
      Q(0,0,1.30,2.05,.30,1.32,fm.cer);
      Q(0,-.10,1.05,1.65,1.32,1.46,fm.cer);
      Q(0,-.82,1.55,.55,.30,2.55,fm.cer);
    }
    function basin(cx,cz,f,w){
      w=w||3.4;
      function Q(u,v,du,dv,y0,y1,m){ P4(cx,cz,f,u,v,du,dv,y0,y1,m); }
      Q(0,0,w,1.85,2.45,2.68,fm.mar);
      Q(0,0,w-.5,1.60,1.05,2.45,fm.dwood);
      Q(0,.05,1.70,1.10,2.68,2.80,fm.cer);
      Q(0,-.62,.12,.12,2.68,3.58,fm.metal);
      Q(0,-.88,w*.8,.08,3.20,6.10,fm.glass);
    }
    function shower(x0,x1,z0,z1,openF){
      b(x0,x1,.02,.26,z0,z1,fm.mar);
      var h=7.2;
      if(openF===1||openF===undefined) b(x0,x1,.26,h,z1-.06,z1,fm.glass);
      if(openF===3) b(x1-.06,x1,.26,h,z0,z1,fm.glass);
      if(openF===2) b(x0,x0+.06,.26,h,z0,z1,fm.glass);
      if(openF===0) b(x0,x1,.26,h,z0,z0+.06,fm.glass);
      cyl(.10,.10,.9,fm.metal,(x0+x1)/2,6.3,z0+.45);
      b((x0+x1)/2-.55,(x0+x1)/2+.55,6.55,6.68,z0+.35,z0+1.35,fm.metal);
    }
    function sofa(cx,cz,f,w,d){
      function Q(u,v,du,dv,y0,y1,m){ P4(cx,cz,f,u,v,du,dv,y0,y1,m); }
      Q(0,0,w,d,.38,1.26,fm.uph);
      Q(0,0,w-.62,d-.52,.10,.38,fm.leg);
      var n=Math.max(2,Math.round(w/2.6)), sw=(w-1.5)/n;
      for(var i=0;i<n;i++){
        Q(-w/2+.75+sw*(i+.5), .18, sw-.14, d-1.05, 1.26,1.74,fm.cush);
        Q(-w/2+.75+sw*(i+.5),-d/2+.46, sw-.14,.58, 1.26,2.58,fm.cush); }
      Q(0,-d/2+.15,w,.30,.38,2.32,fm.uph);
      [-w/2+.37,w/2-.37].forEach(function(u){ Q(u,0,.74,d,.38,1.98,fm.uph); });
      [-w/2+1.55,w/2-1.55].forEach(function(u){ Q(u,-d/2+.96,.88,.26,1.74,2.54,fm.acc); });
    }
    function dchair(cx,cz,f){
      function Q(u,v,du,dv,y0,y1,m){ P4(cx,cz,f,u,v,du,dv,y0,y1,m); }
      Q(0,0,1.58,1.54,1.16,1.30,fm.dwood); Q(0,.04,1.40,1.36,1.30,1.52,fm.cush);
      [[-.64,-.64],[.64,-.64],[-.64,.64],[.64,.64]].forEach(function(q){
        Q(q[0],q[1],.13,.13,0,1.16,fm.leg); });
      Q(0,-.72,1.58,.15,1.30,3.02,fm.dwood); Q(0,-.68,1.22,.10,1.78,2.86,fm.cush);
    }
    function lowTable(x0,x1,z0,z1,h,mat){
      h=h||1.55;
      b(x0,x1,h-.16,h,z0,z1,mat||fm.wood);
      b(x0+.28,x1-.28,h-.50,h-.16,z0+.28,z1-.28,fm.dwood);
      [[x0+.34,z0+.34],[x1-.34,z0+.34],[x0+.34,z1-.34],[x1-.34,z1-.34]].forEach(function(q){
        b(q[0]-.12,q[0]+.12,0,h-.48,q[1]-.12,q[1]+.12,fm.leg); });
    }
    function diningTable(x0,x1,z0,z1,h){
      h=h||2.45;
      b(x0,x1,h-.20,h,z0,z1,fm.wood);
      b(x0+.40,x1-.40,h-.62,h-.20,z0+.40,z1-.40,fm.dwood);
      [[x0+.50,z0+.50],[x1-.50,z0+.50],[x0+.50,z1-.50],[x1-.50,z1-.50]].forEach(function(q){
        b(q[0]-.17,q[0]+.17,0,h-.58,q[1]-.17,q[1]+.17,fm.leg); });
      cyl((Math.min(x1-x0,z1-z0))*.17,(Math.min(x1-x0,z1-z0))*.17,.10,fm.mar,
          (x0+x1)/2,h+.05,(z0+z1)/2,20);
    }
    function roundTable(x,z,r,h){
      h=h||2.1; cyl(r,r*.94,.18,fm.wood,x,h,z,20);
      cyl(.16,.16,h-.18,fm.leg,x,(h-.18)/2,z,12);
      cyl(r*.62,r*.62,.09,fm.leg,x,.05,z,18);
    }
    return {b:b,cyl:cyl,P4:P4,rug:rug,bed:bed,sideTable:sideTable,lampS:lampS,
            wardrobe:wardrobe,tvUnit:tvUnit,armchair:armchair,wc:wc,basin:basin,shower:shower,
            sofa:sofa,dchair:dchair,lowTable:lowTable,diningTable:diningTable,roundTable:roundTable};
  }
  function furnishFF(g){
    var fm=furnMats(), K=furnKit(g,fm);
    K.rug(-14.90,-3.90,-38.20,-25.20);
    K.bed(-11.55,-32.70,3, 6.40, 6.90);
    K.sideTable(-14.25,-36.85); K.lampS(-14.25,-36.85);
    K.sideTable(-14.25,-28.55); K.lampS(-14.25,-28.55);
    K.tvUnit(-2.98,-32.70,2, 4.60);
    K.armchair(-13.30,-25.70,0);
    K.rug(6.00,17.60,-38.20,-25.20);
    K.bed(9.35,-32.70,3, 6.40, 6.90);
    K.sideTable(6.65,-36.85); K.lampS(6.65,-36.85);
    K.sideTable(6.65,-28.55); K.lampS(6.65,-28.55);
    K.armchair(16.40,-36.60,1);
    K.cyl(1.05,.95,.20,fm.wood,16.40,2.45,-33.60,18);
    K.cyl(.16,.16,2.35,fm.leg,16.40,1.18,-33.60,12);
    K.wc(-0.55,-37.30,1);
    K.shower(1.80,5.00,-38.30,-34.80,1);
    K.basin(4.38,-32.80,2, 3.20);
    K.wardrobe(-1.00,3.00,-29.50,-27.90,0);
    K.diningTable(-14.00,-7.00, 11.90,17.70, 2.45);
    [-12.80,-10.50,-8.20].forEach(function(x){ K.dchair(x,11.05,1); K.dchair(x,18.55,0); });
    [13.40,16.20].forEach(function(z){ K.dchair(-14.85,z,3); K.dchair(-6.15,z,2); });
    K.sofa(-15.70,24.80,3, 7.20,2.80);
    K.sofa(-15.70,31.85,3, 5.90,2.80);
    K.sofa(-11.00,36.60,0, 6.40,2.80);
    K.sofa( -3.10,36.60,0, 7.80,2.80);
    K.lowTable(-12.38,-8.76, 23.20,27.19);
    K.lowTable(-12.38,-8.76, 30.00,33.90);
    K.lowTable( -4.82,-0.88, 30.00,34.61);
    K.sideTable(-16.30,20.30); K.lampS(-16.30,20.30);
    K.sideTable(-16.30,36.30); K.lampS(-16.30,36.30);
    K.rug(4.70,14.20, 25.30,33.90);
    K.bed(8.04,29.81,3, 5.86, 6.80);
    K.sideTable(5.10,25.95); K.lampS(5.10,25.95);
    K.sideTable(5.10,33.65); K.lampS(5.10,33.65);
    K.tvUnit(17.52,30.00,2, 4.60);
    K.armchair(15.95,22.20,1); K.roundTable(17.55,24.00,.95,2.10);
    K.armchair( 6.95,36.35,0); K.roundTable( 9.35,36.95,.85,2.00);
    K.armchair(16.20,36.45,0);
    K.wardrobe( 8.95,10.05, 13.20,19.05, 3);
    K.wardrobe(16.45,18.40, 13.20,19.05, 2);
  }
  function furnishGF(g){
    var fm=furnMats(), K=furnKit(g,fm);
    K.rug(-14.90,-4.20,-38.20,-25.20);
    K.bed(-11.45,-32.70,3, 6.40,6.90);
    K.sideTable(-14.25,-36.85); K.lampS(-14.25,-36.85);
    K.sideTable(-14.25,-28.55); K.lampS(-14.25,-28.55);
    K.tvUnit(-3.28,-32.70,2, 4.60);
    K.armchair(-13.30,-25.70,0); K.roundTable(-10.20,-25.40,.85,2.00);
    K.rug(5.90,17.50,-38.20,-25.20);
    K.bed(9.35,-32.70,3, 6.40,6.90);
    K.sideTable(6.55,-36.85); K.lampS(6.55,-36.85);
    K.sideTable(6.55,-28.55); K.lampS(6.55,-28.55);
    K.tvUnit(17.80,-32.70,2, 4.60);
    K.wc(-0.85,-37.30,1);
    K.shower(1.55,4.85,-38.30,-34.80,1);
    K.basin(4.20,-32.80,2, 3.10);
    K.wardrobe(-1.30,2.70,-29.35,-27.80,0);
    K.rug(-14.90,-4.60,-22.70,-12.80);
    K.bed(-11.50,-17.70,3, 6.00,6.60);
    K.sideTable(-14.20,-21.35); K.lampS(-14.20,-21.35);
    K.sideTable(-14.20,-14.05); K.lampS(-14.20,-14.05);
    K.shower(-13.10,-9.70,-11.90,-8.60,1);
    K.wc(-15.95,-10.70,3);
    K.basin(-16.05,-6.70,3, 2.80);
    K.shower(14.70,18.10,-22.40,-19.30,1);
    K.wc(11.25,-21.50,3);
    K.basin(11.15,-17.30,3, 2.80);
    K.b(-16.55,-14.30, .30,2.88, -4.35, 5.40, fm.dwood);
    K.b(-16.60,-14.20, 2.88,3.05, -4.45, 5.50, fm.mar);
    K.b(-14.30,-7.20,  .30,2.88, -4.85,-2.65, fm.dwood);
    K.b(-14.40,-7.10,  2.88,3.05, -4.90,-2.55, fm.mar);
    K.b(-15.90,-14.60, 2.94,3.11,  0.60, 2.70, fm.metal);
    K.b(-12.60,-10.40, 2.94,3.06, -4.60,-3.00, fm.metal);
    K.b(-16.55,-15.10, 5.00,7.60, -4.30, 3.80, fm.wood);
    K.b(-16.55,-14.30, .30,7.60,  5.40, 8.60, fm.dwood);
    K.roundTable(-9.40,3.40,2.05,2.42);
    [[-9.40,0.90,1],[-9.40,5.90,0],[-11.90,3.40,3],[-6.90,3.40,2]].forEach(function(q){
      K.dchair(q[0],q[1],q[2]); });
    K.wardrobe(8.95,10.05,-4.90,1.15, 2);
    K.wc(8.10,2.65,1);
    K.basin(12.35,4.40,2, 2.40);
    K.shower(5.65,8.65,6.60,9.70,1);
    K.wc(10.10,7.45,1);
    K.basin(12.70,10.50,2, 3.00);
    K.wardrobe( 9.05,10.15, 13.20,19.00, 3);
    K.wardrobe(16.45,18.40, 13.20,19.00, 2);
    K.rug(4.80,14.30, 25.20,33.80);
    K.bed(8.15,29.70,3, 5.90,6.80);
    K.sideTable(5.20,25.85); K.lampS(5.20,25.85);
    K.sideTable(5.20,33.55); K.lampS(5.20,33.55);
    K.tvUnit(17.52,30.00,2, 4.60);
    K.armchair(15.95,22.10,1); K.roundTable(17.55,23.90,.95,2.10);
    K.armchair( 6.95,36.30,0); K.roundTable( 9.35,36.90,.85,2.00);
    K.diningTable(-14.00,-7.00, 11.80,17.60, 2.45);
    [-12.80,-10.50,-8.20].forEach(function(x){ K.dchair(x,10.95,1); K.dchair(x,18.45,0); });
    [13.30,16.10].forEach(function(z){ K.dchair(-14.85,z,3); K.dchair(-6.15,z,2); });
    K.sofa(-15.70,24.80,3, 7.20,2.80);
    K.sofa(-15.70,31.85,3, 5.90,2.80);
    K.sofa(-11.00,36.60,0, 6.40,2.80);
    K.sofa( -3.40,36.60,0, 7.20,2.80);
    K.lowTable(-12.38,-8.76, 23.20,27.19);
    K.lowTable(-12.38,-8.76, 30.00,33.90);
    K.lowTable( -4.90,-1.10, 30.00,34.61);
    K.sideTable(-16.30,20.30); K.lampS(-16.30,20.30);
    K.sideTable(-16.30,36.30); K.lampS(-16.30,36.30);
  }
  function buildGF(g,m,lv){ buildPlan(g,m,lv,{
    voids:[[-7.25,-11.60,-2.05,-6.50],
           [-10.35,-6.20,-5.15,-1.20],
           [ 4.50,-11.60, 10.00,-6.30],
           [ 3.85,-22.80, 10.15,-11.90],
           [10.25,-11.90, 18.50,  1.55],
           [10.25,-15.35, 18.50,-11.90],
           [13.55,  1.35, 18.50,  6.20]],
    shafts:[[-7.25,-11.60,-2.05,-6.50,"x+"],
            [-10.35,-6.20,-5.15,-1.20,"z+"],
            [ 4.50,-11.60,10.00,-6.30,"z+"]],
    commonStair:true,
    walls:[
    [-2.30,-38.90,-2.30,-27.50,{}],
    [ 5.20,-38.90, 5.20,-27.50,{}],
    [-2.30,-27.50, 5.20,-27.50,{gaps:[[2.30,4.60]]}],
    [-15.40,-23.35,-2.30,-23.35,{gaps:[[-6.60,-3.80]]}],
    [ 5.20,-23.35,18.50,-23.35,{gaps:[[6.10,8.90]]}],
    [-15.40,-12.10,-2.30,-12.10,{gaps:[[-5.40,-2.60]]}],
    [-7.70,-12.10,-7.70, -4.90,{}],
    [-17.10, -4.90,-7.70, -4.90,{gaps:[[-11.10,-8.30]]}],
    [-2.30,-27.50,-2.30, -6.50,{gaps:[[-21.80,-19.00]]}],
    [-2.30, -1.20,-2.30,  9.10,{gaps:[[2.60,5.40]]}],
    [ 4.15,-27.50, 4.15,-11.60,{}],
    [ 4.15, -6.30, 4.15,  9.10,{gaps:[[-4.60,-1.80]]}],
    [10.10,-22.80,10.10,-15.35,{}],
    [10.10,-15.35,18.50,-15.35,{}],
    [ 3.85,-22.80,10.15,-22.80,{}],
    [ 3.85, -5.30,10.15, -5.30,{gaps:[[5.10,7.90]]}],
    [ 3.85,  1.55,10.15,  1.55,{}],
    [10.15, -5.30,10.15,  1.55,{}],
    [-16.60, 9.10,-2.30,  9.10,{gaps:[[-7.60,-4.80]]}],
    [ 6.80,  1.35, 6.80,  6.20,{}],
    [ 6.80,  1.35,13.55,  1.35,{gaps:[[9.10,11.60]]}],
    [ 6.80,  6.20,13.55,  6.20,{}],
    [13.55,  1.35,13.55,  6.20,{}],
    [ 5.25,  6.20, 5.25, 12.80,{}],
    [ 5.25, 12.80,18.50, 12.80,{gaps:[[9.60,12.10]]}],
    [ 9.00, 12.80, 9.00, 19.30,{}],
    [ 4.30, 19.30, 4.30, 38.00,{}],
    [ 4.30, 19.30,18.50, 19.30,{gaps:[[5.60,8.60]]}],
    [ 3.60,  9.10, 3.60, 19.30,{gaps:[[12.40,15.20]]}]
    ],
    lamps:[[-8.80,-31.00],[1.50,-33.00,.9,15],[11.80,-31.00],[-8.80,-17.70],[-12.40,-8.50,.9,15],
           [0.90,-20.00,.8,14],[0.90,-3.00,.8,14],[-9.40,2.00],[7.00,-2.00,.8,14],[10.20,3.80,.8,13],
           [11.80,9.60,.9,15],[13.70,16.00,.9,15],[-6.50,16.00],[-6.50,30.00],[11.30,24.00],[11.30,33.00]]
    });
    furnishGF(g); }
  function buildFF(g,m,lv){ buildPlan(g,m,lv,{
    voids:[[-7.25,-11.60,-2.05,-6.50],
           [-10.35,-6.20,-5.15,-1.20],
           [ 4.50,-11.60,10.00,-6.30],
           [10.00,-11.90,18.40,-6.20],
           [15.00,-15.80,18.50,-12.10],
           [13.55,  1.35,18.50,  6.20]],
    shafts:[[-7.25,-11.60,-2.05,-6.50,"x+"],
            [-10.35,-6.20,-5.15,-1.20,"z+"],
            [ 4.50,-11.60,10.00,-6.30,"z+"]],
    commonStair:true,
    walls:[
    [-2.00,-38.90,-2.00,-27.65,{}],
    [ 5.30,-38.90, 5.30,-27.65,{}],
    [-2.00,-27.65, 5.30,-27.65,{gaps:[[2.40,4.70]]}],
    [-15.40,-23.35,-2.00,-23.35,{gaps:[[-6.60,-3.80]]}],
    [ 5.30,-23.35,18.50,-23.35,{gaps:[[6.20,9.00]]}],
    [-15.40,-12.10,-2.00,-12.10,{gaps:[[-5.40,-2.60]]}],
    [11.00,-23.35,11.00,-12.10,{gaps:[[-19.80,-17.20]]}],
    [-2.00,-12.10,11.00,-12.10,{gaps:[[-0.40,2.30]]}],
    [15.00,-15.80,18.50,-15.80,{}],
    [-2.00,-27.65,-2.00, -6.50,{gaps:[[-21.90,-19.10]]}],
    [-2.00, -1.20,-2.00,  9.20,{gaps:[[2.70,5.50]]}],
    [ 4.00,-27.65, 4.00,-11.60,{}],
    [ 4.00, -6.20, 4.00,  1.05,{gaps:[[-4.20,-1.60]]}],
    [ 4.00,  1.05, 4.00,  9.40,{}],
    [-17.10, -4.60,-8.00, -4.60,{gaps:[[-11.30,-8.50]]}],
    [-8.00,-12.10,-8.00, -4.60,{}],
    [ 4.00,  1.05,13.85,  1.05,{gaps:[[5.60,8.10]]}],
    [14.20, -8.70,14.20, -1.90,{t:.80}],
    [10.00,-11.90,10.00, -6.20,{}],
    [-17.10,  9.20,-2.00,  9.20,{gaps:[[-7.60,-4.80]]}],
    [13.55,  1.35,13.55,  6.20,{}],
    [ 5.00,  6.45, 5.00, 12.80,{}],
    [ 5.00,  6.45,13.55,  6.45,{gaps:[[9.40,11.90]]}],
    [ 5.00, 12.80,18.50, 12.80,{}],
    [ 8.90, 12.80, 8.90, 19.40,{}],
    [ 4.20, 19.40, 4.20, 38.00,{}],
    [ 4.20, 19.40,18.50, 19.40,{gaps:[[5.50,8.50]]}],
    [ 4.00,  9.40, 4.00, 19.40,{gaps:[[12.40,15.20]]}]
    ],
    lamps:[[-8.70,-31.00],[1.60,-33.00,.9,15],[11.90,-31.00],[-8.70,-17.70],[4.50,-17.70],
           [14.70,-17.70,.9,15],[-12.50,-8.30,.9,15],[1.00,-20.00,.8,14],[1.00,4.00,.8,14],
           [-9.50,2.50],[8.90,-2.50],[11.80,9.60,.9,15],[13.70,16.00,.9,15],
           [-6.50,16.00],[-6.50,30.00],[11.30,24.00],[11.30,33.00]]
    });
    furnishFF(g); }
  function buildSF(g,m,lv){ buildPlan(g,m,lv,{
    voids:[[-10.35,-6.20,-5.15,-1.20],
           [  4.50,-11.60,10.00,-6.30],
           [ 10.00,-11.90,18.40,-6.20],
           [ 14.00,-15.90,18.50,-12.20],
           [ 13.55,  1.35,18.50,  6.20]],
    shafts:[[-10.35,-6.20,-5.15,-1.20,"z+"],
            [  4.50,-11.60,10.00,-6.30,"z+"]],
    commonStair:true,
    walls:[
    [ 9.00,-38.90, 9.00,-25.60,{}],
    [-15.40,-25.60, 9.00,-25.60,{gaps:[[-3.00,-0.20]]}],
    [10.10,-25.60,10.10,-24.50,{}],
    [10.10,-24.50,18.50,-24.50,{gaps:[[11.40,13.90]]}],
    [-1.70,-25.60,-1.70, -6.20,{gaps:[[-19.40,-16.80]]}],
    [ 4.80,-25.60, 4.80,-12.40,{gaps:[[-22.00,-19.40]]}],
    [ 4.80,-12.40,18.50,-12.40,{}],
    [-15.40,-12.50,-1.70,-12.50,{gaps:[[-11.00,-8.20]]}],
    [14.00,-15.90,18.50,-15.90,{}],
    [-11.10,-12.50,-11.10, -1.60,{}],
    [-16.80, -1.60,-11.10, -1.60,{gaps:[[-15.60,-13.40]]}],
    [-11.10, -6.20,-1.70, -6.20,{gaps:[[-4.60,-2.20]]}],
    [ 4.00,-12.40, 4.00, -6.20,{}],
    [ 6.40,  0.90,18.50,  0.90,{gaps:[[8.40,10.90]]}],
    [ 6.40,  0.90, 6.40,  6.30,{}],
    [ 6.40,  6.30,13.55,  6.30,{}],
    [13.55,  1.35,13.55,  6.20,{}],
    [14.20, -8.70,14.20, -1.90,{t:.80}],
    [10.00,-11.90,10.00, -6.20,{}],
    [-17.10,  8.50,-1.90,  8.50,{gaps:[[-10.60,-7.80]]}],
    [-1.90,  8.50,-1.90, 26.30,{gaps:[[11.60,14.10]]}],
    [-17.10, 18.70,-1.90, 18.70,{gaps:[[-6.80,-4.00]]}],
    [ 4.95,  6.45, 4.95, 19.30,{gaps:[[9.30,11.80]]}],
    [ 4.95,  6.45,17.40,  6.45,{}],
    [ 4.95, 12.80,17.40, 12.80,{}],
    [17.40,  6.45,17.40, 19.30,{}],
    [-8.60, 19.30,-8.60, 26.30,{}],
    [-17.10, 26.30,-1.90, 26.30,{gaps:[[-13.00,-10.40]]}],
    [ 4.30, 19.30, 4.30, 38.00,{}],
    [ 4.30, 19.30,18.50, 19.30,{gaps:[[5.50,8.30]]}]
    ],
    lamps:[[-3.00,-32.00],[-11.00,-29.50],[14.30,-31.50,.9,15],[11.60,-18.50],[-8.50,-19.00],
           [-14.00,-7.00,.9,14],[-6.50,-9.30,.8,13],[-3.00,2.00],[10.00,3.60,.8,14],
           [-9.50,13.60],[1.50,14.00,.8,14],[11.00,9.60,.9,15],[11.00,16.00,.9,15],
           [-12.80,22.80,.9,14],[-5.20,22.80,.8,13],[-6.40,32.00],[11.40,24.00],[11.40,33.00]],
    extra:function(flightZ,flightX,landing,put,wall){
      var rise=lv.h/20, y=flightX(6.25,2.90,-5.50,13,.85,rise,0,-1);
      y+=rise; landing(-16.60,1.90,-12.90,7.70,y);
      flightX(3.35,2.90,-12.90,6,.85,rise,y,1);
      wall(-16.60,4.78,-5.50,4.78,{h:3.2,t:.14,mat:m.glass});
    }
    }); }
  function buildStilt(g,m,lv,wb){
    var FL=.31, H=lv.h, WH=H-FL-.03, T=.6, lights=[];
    function X(p){ return 18.5-(1100-p)/20.3; }  function Z(p){ return 48-(2150-p)/21; }
    function cX(a,b){ return (X(a)+X(b))/2; }   function cZ(a,b){ return (Z(a)+Z(b))/2; }
    function dX(a,b){ return Math.abs(b-a)/20.3; } function dZ(a,b){ return Math.abs(b-a)/21; }
    function slab(x0,y0,x1,y1,mat,yc,th){ var o=M(new THREE.BoxGeometry(dX(x0,x1),th,dZ(y0,y1)),mat,function(q){q.position.set(cX(x0,x1),yc,cZ(y0,y1));}); o.receiveShadow=true; g.add(o); return o; }
    function GRP(x,y,z,yaw){ var G=new THREE.Group(); G.position.set(x,y,z); G.rotation.y=yaw||0; g.add(G);
      G.b=function(w,h,d,mat,px,py,pz,sh){ var o=M(new THREE.BoxGeometry(w,h,d),mat,function(q){q.position.set(px,py,pz);}); if(sh!==false){o.castShadow=true;o.receiveShadow=true;} G.add(o); return o; };
      G.c=function(geo,mat,px,py,pz,sh){ var o=M(geo,mat,function(q){q.position.set(px,py,pz);}); if(sh!==false){o.castShadow=true;} G.add(o); return o; };
      return G; }
    function PL(x,y,z,col,i,d){ var l=new THREE.PointLight(col,i,d,2); l.position.set(x,y,z); l.userData.i=i; g.add(l); lights.push(l); return l; }
    function disc(x,z,r){ g.add(M(new THREE.CylinderGeometry(r||.4,r||.4,.06,14),m.glow,function(o){o.position.set(x,H-.09,z);})); }
    function W(x0,y0,x1,y1,o){
      o=o||{}; var t=o.t||T, hh=o.h||WH, mat=o.mat||m.stone, dr=o.door||7.2, hz=(y0===y1);
      var a=hz?X(Math.min(x0,x1)):Z(Math.min(y0,y1)), b=hz?X(Math.max(x0,x1)):Z(Math.max(y0,y1)), c=hz?Z(y0):X(x0);
      a-=t/2; b+=t/2;
      var gs=(o.gaps||[]).map(function(q){ var u=hz?X(q[0]):Z(q[0]), v=hz?X(q[1]):Z(q[1]); return u<v?[u,v]:[v,u]; }).sort(function(p,q){return p[0]-q[0];});
      function solid(p,q,y,h){ if(q-p<.04||h<.04) return; var l=q-p, md=(p+q)/2;
        if(hz) wb(l,h,t,mat,md,y+h/2,c); else wb(t,h,l,mat,c,y+h/2,md); }
      function glassP(p,q,y,h){ if(q-p<.04||h<.04) return; var l=q-p, md=(p+q)/2, n=Math.max(1,Math.round(l/4.5)), k;
        if(hz) wb(l,h,.14,m.glass,md,y+h/2,c,false); else wb(.14,h,l,m.glass,c,y+h/2,md,false);
        for(k=0;k<=n;k++){ var u=p+l*k/n; if(hz) wb(.24,h,.3,m.mull,u,y+h/2,c,false); else wb(.3,h,.24,m.mull,c,y+h/2,u,false); }
        if(hz){ wb(l,.22,.3,m.mull,md,y+h-.11,c,false); wb(l,.22,.3,m.mull,md,y+.11,c,false); }
        else  { wb(.3,.22,l,m.mull,c,y+h-.11,md,false); wb(.3,.22,l,m.mull,c,y+.11,md,false); } }
      function seg(p,q){ if(o.glass){ var s=o.sill||0; if(s>0) solid(p,q,FL,s); glassP(p,q,FL+s,hh-s); } else solid(p,q,FL,hh); }
      var cur=a;
      gs.forEach(function(q){ seg(cur,q[0]); if(hh>dr){ if(o.glass) glassP(q[0],q[1],FL+dr,hh-dr); else solid(q[0],q[1],FL+dr,hh-dr); } cur=q[1]; });
      seg(cur,b);
    }
    function lift(xa,ya,xb,yb,face){
      var t=.5, ex=Math.abs(X(xb)-X(xa)), ez=Math.abs(Z(yb)-Z(ya)), w=face==="x+"?ez:ex, d=face==="x+"?ex:ez;
      var G=GRP(cX(xa,xb),FL,cZ(ya,yb),face==="x+"?Math.PI/2:0), ow=w-.5, jw=(w+2*t-ow)/2;
      G.b(w+2*t,WH,t,m.stone,0,WH/2,-d/2-t/2);
      G.b(t,WH,d+t,m.stone,-w/2-t/2,WH/2,-t/2); G.b(t,WH,d+t,m.stone,w/2+t/2,WH/2,-t/2);
      G.b(jw,WH,t,m.stone,-(ow/2+jw/2),WH/2,d/2+t/2); G.b(jw,WH,t,m.stone,ow/2+jw/2,WH/2,d/2+t/2);
      G.b(ow,WH-7.4,t,m.stone,0,7.4+(WH-7.4)/2,d/2+t/2);
      G.b(w,WH,.05,m.mull,0,WH/2,-d/2+.03,false); G.b(.05,WH,d,m.mull,-w/2+.03,WH/2,0,false); G.b(.05,WH,d,m.mull,w/2-.03,WH/2,0,false);
      G.b(w,.05,d,m.mull,0,.04,0,false);
      G.b(ow+.34,.26,.22,m.mull,0,7.32,d/2+t-.1,false); G.b(.17,7.3,.22,m.mull,-ow/2-.08,3.65,d/2+t-.1,false); G.b(.17,7.3,.22,m.mull,ow/2+.08,3.65,d/2+t-.1,false);
      G.b(ow/2-.03,7.1,.14,m.metal,-ow/4-.015,3.6,d/2+.15); G.b(ow/2-.03,7.1,.14,m.metal,ow/4+.015,3.6,d/2+.15);
      G.b(.05,7.1,.18,m.mull,0,3.6,d/2+.15,false);
      G.b(ow-.5,.14,.08,m.glow,0,8.25,d/2+t+.02,false);
      G.b(.2,.4,.06,m.glow,ow/2+.42,3.8,d/2+t+.02,false);
    }
    function flight(xc,w,zS,n,run,rise,yS,rail,dir){
      var k, d=(dir===1?1:-1), ang=Math.atan2(rise,run)*(-d), Ln=Math.hypot(run*n,rise*n);
      for(k=0;k<n;k++){ var yy=yS+(k+1)*rise;
        wb(w,.16,run+.14,m.wood,xc,yy-.08,zS+d*(k+.5)*run);
        wb(w-.1,rise-.1,.1,m.trim,xc,yy-rise/2-.1,zS+d*(k*run+.05)); }
      [-1,1].forEach(function(s){ var o=wb(.22,.55,Ln,m.stone,xc+s*(w/2+.11),yS+rise*n/2-.2,zS+d*run*n/2); o.rotation.x=ang; });
      var u=wb(w,.28,Ln,m.stone,xc,yS+rise*n/2-.42,zS+d*run*n/2); u.rotation.x=ang;
      if(rail){ var r=wb(.1,.1,Ln,m.mull,xc+rail*(w/2+.1),yS+rise*n/2+2.6,zS+d*run*n/2,false); r.rotation.x=ang;
        for(k=0;k<=n;k+=2) wb(.07,2.6,.07,m.mull,xc+rail*(w/2+.1),yS+(k+.5)*rise+1.3,zS+d*(k+.5)*run,false); }
      return yS+n*rise;
    }
    function sofa(x,z,yaw,w,mat){ var G=GRP(x,FL+.1,z,yaw), n=Math.max(1,Math.round(w/2.7));
      G.b(w,.92,2.60,mat,0,.84,0);
      G.b(w-.60,.38,2.10,m.dark,0,.26,0);
      var sw=(w-1.30)/n, k;
      for(k=0;k<n;k++){
        G.b(sw-.14,.46,1.70,mat,-w/2+.65+sw*(k+.5),1.53,.26);
        G.b(sw-.14,1.26,.58,mat,-w/2+.65+sw*(k+.5),1.68,-.92); }
      G.b(w,1.52,.34,mat,0,1.46,-1.13);
      [-1,1].forEach(function(sx){ G.b(.62,1.42,2.60,mat,sx*(w/2-.31),1.01,0);
                                   G.b(.72,.16,2.70,m.wood,sx*(w/2-.31),1.80,0); });
      [-1,1].forEach(function(sx){ G.b(.82,.82,.26,m.fab,sx*(w/2-1.25),1.95,-.72,false); });
    }
    function chairS(x,z,yaw){ var G=GRP(x,FL+.1,z,yaw);
      G.b(2.70,.92,2.50,m.fab2,0,.84,0); G.b(2.20,.38,2.00,m.dark,0,.26,0);
      G.b(1.55,.46,1.65,m.fab2,0,1.53,.22); G.b(1.55,1.26,.55,m.fab2,0,1.68,-.88);
      G.b(2.70,1.50,.32,m.fab2,0,1.45,-1.09);
      [-1,1].forEach(function(sx){ G.b(.58,1.40,2.50,m.fab2,sx*1.06,1.00,0);
                                   G.b(.68,.15,2.60,m.wood,sx*1.06,1.78,0); }); }
    function console2(x,z,yaw,w){ var G=GRP(x,FL+.1,z,yaw);
      G.b(w,.18,1.50,m.wood,0,2.44,0); G.b(w-.5,.62,1.20,m.cab,0,2.04,0);
      [-1,1].forEach(function(sx){ G.b(.16,2.35,.16,m.mull,sx*(w/2-.3),1.17,.50);
                                   G.b(.16,2.35,.16,m.mull,sx*(w/2-.3),1.17,-.50); });
      G.c(new THREE.CylinderGeometry(.42,.56,.85,12),m.glow,-w/2+.9,3.10,0,false);
      G.b(.10,.52,.10,m.mull,-w/2+.9,2.70,0,false);
      G.b(1.30,.09,.95,m.metal,w/2-1.0,2.58,0,false); }
    function coffee(x,z){ var G=GRP(x,FL+.1,z,0);
      G.b(3.60,.16,2.60,m.wood,0,1.45,0);
      G.b(3.10,.10,2.15,m.wood,0,.72,0);
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){
        G.b(.16,1.38,.16,m.mull,q[0]*1.62,.69,q[1]*1.12); });
      G.b(1.10,.22,.80,m.metal,-.4,1.64,0,false); }
    function sidetab(x,z){ var G=GRP(x,FL+.1,z,0); G.b(1.4,2.0,1.4,m.wood,0,1.0,0);
      G.c(new THREE.CylinderGeometry(.12,.16,.8,8),m.mull,0,2.4,0); G.c(new THREE.CylinderGeometry(.42,.58,.8,12),m.glow,0,3.2,0,false); }
    function planter(x,z,r){ var G=GRP(x,FL,z,0); G.c(new THREE.CylinderGeometry(r,r*.8,1.4,14),m.trim,0,.7,0);
      G.c(new THREE.SphereGeometry(r*1.05,10,8),m.greenBase,0,1.9,0); }
    function washroom(x0,y0,x1,y1,yaw){
      var w=dX(x0,x1), d=dZ(y0,y1), G=GRP(cX(x0,x1),FL,cZ(y0,y1),yaw||0);
      G.b(w-.15,.07,d-.15,m.tile,0,.045,0,false);
      [-1,1].forEach(function(sx){ G.b(.06,4.0,d-.15,m.trim,sx*(w/2-.05),2.0,0,false); });
      G.b(w-.15,4.0,.06,m.trim,0,2.0,d/2-.05,false);
      var px=-w/2+1.02;
      G.b(1.50,3.10,.50,m.stone,px,1.55,d/2-.26,false);
      G.b(1.25,1.22,1.90,m.trim,px,.61,d/2-1.45,false);
      G.b(1.18,.14,1.62,m.mull,px,1.30,d/2-1.45,false);
      G.b(.55,.34,.05,m.mull,px,2.58,d/2-.49,false);
      var bz=-d/2+1.35, bx=w/2-.84;
      G.b(1.60,.16,1.60,m.stone,bx,2.72,bz,false);
      G.b(1.46,.76,1.46,m.stone,bx,2.32,bz,false);
      G.b(1.12,.42,1.12,m.trim,bx,2.62,bz,false);
      G.b(.10,.95,.10,m.mull,w/2-.28,3.30,bz,false);
      G.b(.50,.10,.10,m.mull,w/2-.52,3.72,bz,false);
      G.b(.06,2.80,1.50,m.glass,w/2-.06,5.20,bz,false);
      G.b(.20,.10,1.20,m.glow,w/2-.22,6.74,bz,false);
      G.b(.09,.09,.95,m.mull,-w/2+.12,3.55,-d/2+1.5,false);
      G.c(new THREE.CylinderGeometry(.20,.20,.04,12),m.mull,0,.085,0,false);
      G.b(w-1.3,.10,.13,m.glow,0,7.5,d/2-.10,false);
    }
    slab(552,335,1100,1170,m.tile,FL+.03,.06);
    slab(394,1135,608,1465,m.tile,FL+.03,.06);
    slab(397,897,570,1128,m.tile,FL+.03,.06);
    slab(556,342,910,648,m.oak,FL+.08,.04);
    slab(1010,1170,1088,2090,m.tile,FL+.02,.04);
    slab(392,1470,620,2078,m.tile,FL+.02,.04);
    wb(4.7,.27,62,m.paver,-20.3,.175,15.5,false);
    wb(41.3,.27,8,m.paver,-2.05,.175,41,false);
    [[627,790],[822,985]].forEach(function(c){ [[1175,1500],[1505,1830],[1835,2146]].forEach(function(r){
      slab(c[0]+3,r[0]+3,c[1]-3,r[1]-3,m.bay,FL+.025,.05); }); });
    slab(805,1175,811,2146,m.dark,FL+.18,.4);
    slab(405,435,552,705,m.conc,FL+.03,.06);
    W(405,435,552,435,{h:3.2,t:.3}); W(405,435,405,705,{h:3.2,t:.3});
    var iv=GRP(X(478),FL,Z(560),0);
    iv.b(2.2,5.2,1.7,m.cab,-3.5,2.6,-3.4); iv.b(2.2,5.2,1.7,m.cab,-1.0,2.6,-3.4); iv.b(5.8,.25,.9,m.mull,-2.2,.7,3.4); iv.b(5.8,2.5,.9,m.cab,-2.2,1.5,3.8);
    iv.b(.5,.5,.12,m.glow,-3.5,4.2,-2.5,false);
    [[-17.6,36.6],[4.2,37.6],[17.9,36.6],[-17.6,9.9],[-14.8,-24.2],[-14.8,-37.4]].forEach(function(c){
      wb(1.7,lv.h-.95,1.7,m.pier,c[0],(lv.h-.95)/2,c[1]).geometry=new THREE.CylinderGeometry(.85,.95,lv.h-.95,24);
      colDress(function(o){ o.castShadow=true; o.receiveShadow=true; g.add(o); return o; },m,c[0],c[1],.88,0,lv.h-.95);
      g.add(M(new THREE.PlaneGeometry(4.8,4.8).rotateX(-Math.PI/2),m.blob,function(o){ o.position.set(c[0],FL+.025,c[1]); o.renderOrder=4; })); });
    wb(.5,WH,74.8,m.stone,18.25,FL+WH/2,0);
    W(552,335,552,890);
    W(552,335,825,335,{glass:1,sill:1.1,t:.3});
    W(825,335,834,335); W(864,335,915,335);
    W(912,335,912,648);
    W(780,650,820,650); W(820,650,912,650,{glass:1,sill:1.1,t:.3});
    W(556,640,668,640,{gaps:[[598,650]]}); W(664,640,664,780); W(552,780,668,780);
    W(664,780,664,890,{gaps:[[825,885]]}); W(552,890,688,890);
    W(405,705,552,705,{h:7.4}); W(405,815,552,815,{h:7.4,gaps:[[494,534]]});
    W(405,705,405,815,{h:7.4});
    W(832,215,912,215,{h:7.6}); W(832,215,832,335,{h:7.6}); W(912,215,912,335,{h:7.6});
    W(990,225,1096,225,{h:7.6}); W(990,225,990,305,{h:7.6});
    W(985,305,985,820,{gaps:[[416,458],[488,527],[659,698]]});
    W(985,305,1096,305,{gaps:[[1003,1046]]});
    W(985,470,1096,470); W(985,643,1096,643); W(985,818,1096,818);
    W(552,220,832,220,{h:3.5,t:.5}); W(552,220,552,335,{h:3.5,t:.5});
    slab(560,228,825,328,m.mull,FL+.025,.05); slab(575,238,810,252,m.led,FL+.06,.02);
    wb(dX(552,832)+.5,.14,.8,m.trim,cX(552,832),FL+3.57,Z(220));
    W(922,655,922,888);
    W(808,654,808,888,{t:.5,gaps:[[660,723]]});
    W(808,654,922,654,{t:.5});
    W(808,888,922,888,{t:.5});
    W(808,1015,808,1168,{t:.7});
    W(1085,1165,1100,1165,{t:.7}); W(812,1165,1085,1165,{glass:1,sill:1.0,t:.3,gaps:[[1015,1085]]});
    W(586,1130,700,1130,{t:.7}); W(700,1130,800,1130,{gaps:[[706,794]],t:.5});
    W(392,893,572,893,{t:.7,gaps:[[440,490]]}); W(392,893,392,1130,{t:.7});
    W(392,1131,537,1131,{t:.7});
    W(608,1133,608,1465,{t:.8});
    W(394,1135,394,1462,{glass:1,sill:.9,t:.3}); W(394,1462,608,1462,{glass:1,sill:.9,t:.3});
    lift(578,900,682,1003,"x+");
    lift(515,1018,612,1125,"z+");
    lift(818,902,920,1015,"z+");
    var con=GRP(cX(630,655),FL,cZ(1030,1115),0); con.b(1.2,2.7,4.3,m.wood,0,1.35,0); con.b(.9,.12,3.9,m.led,.05,2.74,0,false);
    var CR=9.66/14;
    var ty=flight(X(968),3.45,Z(1084),7,.85,CR,FL,1);
    slab(928,892,1096,959,m.stone,ty-.15,.3);
    flight(X(1060),3.55,Z(959),7,.85,CR,ty,-1,1);
    W(1014,959,1014,1102,{h:3.4,t:.25});
    wb(.5,ty-.3-FL,.5,m.stone,X(934),(ty-.3+FL)/2,Z(900));
    wb(.5,ty-.3-FL,.5,m.stone,X(1090),(ty-.3+FL)/2,Z(900));
    W(926,892,1032,892,{t:.5}); W(1032,892,1084,892,{glass:1,sill:3,t:.3});
    function flightX(zc,w,xS,n,run,rise,yS,dir){
      var k, d=(dir===1?1:-1), ang=Math.atan2(rise,run)*d, Ln=Math.hypot(run*n,rise*n);
      for(k=0;k<n;k++){ var yy=yS+(k+1)*rise;
        wb(run+.14,.16,w,m.wood,xS+d*(k+.5)*run,yy-.08,zc);
        wb(.1,rise-.1,w-.1,m.trim,xS+d*(k*run+.05),yy-rise/2-.1,zc); }
      [-1,1].forEach(function(sg){ var o=wb(Ln,.55,.22,m.stone,xS+d*run*n/2,yS+rise*n/2-.2,zc+sg*(w/2+.11)); o.rotation.z=ang; });
      var u=wb(Ln,.28,w,m.stone,xS+d*run*n/2,yS+rise*n/2-.42,zc); u.rotation.z=ang;
      return yS+n*rise;
    }
    var pgo=dX(803,854)/3, pbo=dZ(723,825)/6;
    var py=flightX(cZ(654,723),dZ(654,723)-.2,X(803),3,pgo,CR,FL,1);
    py+=CR; slab(854,654,920,723,m.stone,py-.15,.3);
    py=flight(cX(854,920),dX(854,920)-.2,Z(723),6,pbo,CR,py,0,1);
    py+=CR; slab(854,825,920,888,m.stone,py-.15,.3);
    flightX(cZ(825,888),dZ(825,888)-.2,X(854),3,pgo,CR,py,-1);
    [[803,723,854,723],[803,825,854,825]].forEach(function(q){
      W(q[0],q[1],q[2],q[3],{h:3.2,t:.1,mat:m.glass}); });
    W(854,723,854,825,{h:3.2,t:.1,mat:m.glass});
    W(505,1946,598,1946,{h:8.6,t:.5}); W(505,2077,598,2077,{h:8.6,t:.5,glass:1,sill:3});
    W(505,1946,505,2077,{h:8.6,t:.5,gaps:[[1985,2050]]}); W(598,1946,598,2077,{h:8.6,t:.5});
    wb(dX(505,598)+.5,.4,dZ(1946,2077)+.5,m.trim,cX(505,598),FL+8.8,cZ(1946,2077));
    wb(.9,.1,.7,m.wood,cX(505,598),FL+3.0,cZ(2010,2060)+.5); wb(1,3,.9,m.wood,cX(505,598),FL+1.5,Z(2030));
    wb(2.6,.18,.9,m.wood,cX(525,560),FL+4.6,Z(1935)); wb(.12,.5,.7,m.mull,X(528),FL+4.3,Z(1935),false); wb(.12,.5,.7,m.mull,X(557),FL+4.3,Z(1935),false);
    var lt=GRP(cX(587,611),FL,cZ(1745,1950),0); lt.b(dX(587,611),7.2,dZ(1745,1950),m.cab,0,3.6,0);
    for(var q=1;q<6;q++) lt.b(dX(587,611)+.05,.08,.1,m.mull,0,q*1.15,dZ(1745,1950)/2,false);
    for(q=0;q<4;q++) lt.b(.1,2.2,.06,m.glow,.1,5.5-q*1.2,dZ(1745,1950)/2+.02,false);
    var con2=GRP(cX(428,510),FL,Z(1150),0); con2.b(dX(428,510),2.6,1.1,m.wood,0,1.3,0); con2.b(dX(428,510)-.3,.12,.7,m.led,0,2.66,0,false);
    sofa(X(574),Z(1375),-Math.PI/2,2.9,m.fab2); planter(X(582),Z(1315),.8);
    sofa(X(835),Z(1135),Math.PI*.75,2.9,m.fab2); planter(X(825),Z(1088),.75);
    var bd=GRP(X(445),FL,Z(1090),0); bd.b(3.2,1.1,6.6,m.wood,0,.6,0); bd.b(2.9,.5,6.2,m.rug,0,1.35,0); bd.b(1.6,.5,1,m.trim,0,1.7,-2.5);
    GRP(X(500),FL,Z(1095),0).c(new THREE.CylinderGeometry(.9,.9,1.8,14),m.wood,0,.9,0);
    var cb=GRP(X(538),FL,Z(953),0); cb.b(1.2,7,5.0,m.wood,0,3.5,0);
    slab(626,410,838,572,m.rug2,FL+.115,.03); slab(641,425,823,557,m.rug,FL+.145,.03);
    sofa(X(588),Z(472),Math.PI/2,6.9,m.fab); sofa(X(882),Z(472),-Math.PI/2,6.9,m.fab);
    [640,698,775,833].forEach(function(px){ chairS(X(px),Z(372),0); });
    coffee(X(682),Z(473)); coffee(X(788),Z(497));
    [[580,365],[878,365],[580,578],[878,578]].forEach(function(p){ sidetab(X(p[0]),Z(p[1])); });
    slab(655,430,716,520,m.rug2,FL+.175,.02);
    console2(X(733),Z(344),0,7.2);
    planter(X(566),Z(350),.85); planter(X(900),Z(350),.85);
    washroom(405,705,552,815,Math.PI);
    washroom(832,215,912,335,Math.PI);
    washroom(990,225,1096,305,Math.PI);
    console2(X(598),Z(1300),Math.PI/2,5.4);
    slab(420,1180,590,1420,m.rug2,FL+.10,.03); slab(432,1192,578,1408,m.rug,FL+.13,.03);
    chairS(X(700),Z(760),Math.PI/2); chairS(X(700),Z(840),Math.PI/2);
    planter(X(788),Z(700),.75);
    var A=m.paintA,B=m.paintB,C=m.paintC,D=m.paintD;
    [[A,9.2],[B,23.6],[C,37.8]].forEach(function(v){ putCar(g,m,v[0],-.84,FL,v[1]); });
    [[C,9.2],[A,23.6],[D,37.8]].forEach(function(v){ putCar(g,m,v[0],8.8,FL,v[1]); });
    [[A,-5.5],[C,9.2],[B,23.6],[A,37.8]].forEach(function(v){ putCar(g,m,v[0],-22.6,FL,v[1],1); });
    [[500,1260],[500,1380],[960,1090],[890,1090],[734,430],[734,560],[620,500],[850,500],[734,720],[745,1000],[745,880],[745,780],[1050,1020]].forEach(function(p){ disc(X(p[0]),Z(p[1]),.45); });
    [[708,1380],[708,1700],[903,1380],[903,1700],[490,1800],[960,1500]].forEach(function(p){ disc(X(p[0]),Z(p[1]),.4); });
    PL(X(500),H-1.8,Z(1300),0xffb866,1.7,22);
    PL(X(734),H-1.8,Z(490),0xffb866,1.7,24);
    PL(X(960),H-1.8,Z(1090),0xffb866,1.2,18);
    PL(X(800),H-1.8,Z(1750),0xffa850,1.4,22);
    lv.lights=lights;
  }
  L.forEach(function(lv,i){
    var g=new THREE.Group(); g.position.y=lv.y;
    var m=mats(); lv.mats=m; aoPatch(lv,m,!!lv.open); if(lv.open){ lv.pools=pools; m.glass.envMapIntensity=.4; }
    function add(o){ o.castShadow=true; o.receiveShadow=true; g.add(o); return o; }
    (function(){ var segH=((i+1<L.length)?L[i+1].y:TOP)-lv.y;
      g.add(M(new THREE.BoxGeometry(1.2,segH,BD),m.pwall,function(o){
        o.position.set(BW/2+.6,segH/2,0); o.castShadow=true; o.receiveShadow=true; })); })();
    if(lv.open){
      add(M(new THREE.BoxGeometry(BW-1,.3,BD-2),m.dark,function(o){o.position.set(0,.16,0);}));
      add(M(new THREE.PlaneGeometry(BW-1,BD-2).rotateX(-Math.PI/2),m.deck,function(o){ var uv=o.geometry.attributes.uv; for(var q=0;q<uv.count;q++) uv.setXY(q,uv.getX(q)*(BW-1)/12,uv.getY(q)*(BD-2)/12); o.position.set(0,.312,0); o.castShadow=false; }));
      add(M(new THREE.PlaneGeometry(BW-1,BD-2).rotateX(Math.PI/2),m.dark,function(o){o.position.set(0,lv.h-.03,0);}));
      [-12,-4,4,12].forEach(function(dx){ [30,14,-2,-18].forEach(function(dz){
        add(M(new THREE.CylinderGeometry(.34,.34,.06,14),m.glow,function(o){o.position.set(dx,lv.h-.08,dz);})); }); });
      var WZ=96/2-3;
      function wb(w,hh,dp,mat,x,y,z,sh){ var o=M(new THREE.BoxGeometry(w,hh,dp),mat,function(q){q.position.set(x,y,z);}); if(sh!==false) add(o); else g.add(o); return o; }
      function wallRun(x0,x1){ var w=x1-x0, cx=(x0+x1)/2;
        wb(w,4.5,.9,m.stone,cx,2.25,WZ); wb(w+.1,.7,1.15,m.trim,cx,.35,WZ);
        wb(w+.3,.3,1.3,m.trim,cx,4.65,WZ); wb(w+.1,.22,1.05,m.trim,cx,4.9,WZ);
        if(w>3) wb(w-1,2.2,.12,m.trim,cx,2.6,WZ+.5); }
      function gpier(x,wd){ var dp=Math.min(wd,2.4);
        wb(wd+.6,1.0,dp+.6,m.trim,x,.5,WZ); wb(wd,5.8,dp,m.stone,x,3.9,WZ);
        wb(wd+.2,.5,dp+.2,m.trim,x,1.25,WZ);
        wb(wd+.04,.12,dp+.04,m.dark,x,6.78,WZ,false);
        wb(wd+.6,.45,dp+.6,m.trim,x,6.95,WZ); wb(wd+.8,.12,dp+.8,m.trim,x,6.66,WZ); wb(wd+.45,.14,dp+.45,m.trim,x,7.2,WZ); wb(wd+.3,.3,dp+.3,m.trim,x,7.4,WZ);
        wb(Math.min(wd*1.3,4.2),4.6,.03,m.pierGlow,x,5.6,WZ+dp/2+.03,false);
        wb(Math.min(wd*.5,1.1),.95,.9,m.glowS,x,8.0,WZ,false);
        wb(Math.min(wd*.75,1.7),.22,1.3,m.trim,x,8.58,WZ); wb(.6,.3,.6,m.trim,x,8.82,WZ);
        wb(Math.min(wd*.5,1.3),.28,.14,m.glowS,x,.62,WZ+dp/2+.4,false);
        wb(.16,3.4,.06,m.glowS,x,2.7,WZ+dp/2+.04,false);
      }
      function leaf(x0,x1,ring){ var w=x1-x0, cx=(x0+x1)/2, nb=Math.round(w/.4);
        wb(w,.3,.26,m.mull,cx,.7,WZ); wb(w,.3,.26,m.mull,cx,5.6,WZ); wb(w,.2,.22,m.mull,cx,3.2,WZ);
        wb(.24,5.2,.26,m.mull,x0+.12,3.15,WZ); wb(.24,5.2,.26,m.mull,x1-.12,3.15,WZ);
        for(var k=1;k<nb;k++){ var bxx=x0+k*w/nb; wb(.12,4.9,.12,m.mull,bxx,3.15,WZ,false); wb(.18,.22,.18,m.mull,bxx,5.85,WZ,false); }
        if(ring) g.add(M(new THREE.TorusGeometry(.5,.07,8,20),m.mull,function(o){o.position.set(ring,3.2,WZ+.2);}));
      }
      function pleaf(x0,x1){ leaf(x0,x1); var w=x1-x0, cx=(x0+x1)/2;
        wb(w-.34,1.25,.1,m.mull,cx,1.5,WZ+.09,false);
        wb(.13,1.45,.13,m.mull,x1-.5,3.05,WZ+.24,false);
        wb(.1,.14,.36,m.mull,x1-.5,3.66,WZ+.15,false);
        wb(.1,.14,.36,m.mull,x1-.5,2.44,WZ+.15,false);
      }
      function frontWall(x0,x1){ var w=x1-x0, cx=(x0+x1)/2;
        wb(w,6,.9,m.stone,cx,3,WZ); wb(w,.6,1.15,m.trim,cx,.3,WZ);
        wb(w,.3,1.35,m.trim,cx,6.15,WZ); wb(w,.14,1.1,m.trim,cx,6.4,WZ);
        if(w>3) wb(w-1.4,2.3,.12,m.trim,cx,3.05,WZ+.48,false);
      }
      var LW=(BW/2+.6)-47, RW=-47.55;
      var RX=BW/2+.6;
      gpier(-27.3,1.2);
      leaf(-26.7,-18.5,-19.4);
      gpier(-17.7,1.6);
      pleaf(-16.9,-11.5);
      wb(.42,6.1,.46,m.mull,-11.25,3.05,WZ);
      wb(.62,.2,.66,m.mull,-11.25,6.2,WZ,false);
      leaf(-11.0,-5.9,-6.8);
      gpier(-5.1,1.6);
      leaf(-4.3,3.6,2.7);
      gpier(4.4,1.6);
      leaf(5.2,12.4,11.5);
      gpier(13.2,1.6);
      frontWall(13.9,18.4);
      gpier(RX,1.6);
      var zc=(RW+WZ)/2, zl=WZ-RW;
      wb(.9,6,zl,m.stone,LW,3,zc); wb(1.15,.6,zl,m.trim,LW,.3,zc); wb(1.35,.3,zl+.2,m.trim,LW,6.15,zc); wb(1.1,.14,zl,m.trim,LW,6.4,zc);
      var rww=RX-LW, rwc=(LW+RX)/2;
      wb(rww,6,.9,m.stone,rwc,3,RW); wb(rww,.6,1.15,m.trim,rwc,.3,RW); wb(rww+.2,.3,1.35,m.trim,rwc,6.15,RW); wb(rww,.14,1.1,m.trim,rwc,6.4,RW);
      function rightRun(z0,z1){ var zz=(z0+z1)/2, dl=Math.abs(z1-z0);
        wb(1.2,6,dl,m.stone,RX,3,zz); wb(1.45,.6,dl,m.trim,RX,.3,zz);
        wb(1.65,.3,dl+.2,m.trim,RX,6.15,zz); wb(1.4,.14,dl,m.trim,RX,6.4,zz); }
      rightRun(FRONT-.6,WZ);
      rightRun(RW,-BD/2+.6);
      buildStilt(g,m,lv,wb);
    } else {
      var REC=.8, h=lv.h;
      function D(c,w,n){ return {c:c,w:w,n:n,y0:.2,y1:9.0}; }
      function W(c,w,n){ return {c:c,w:w,n:n,y0:3.6,y1:8.8,win:1}; }
      var STAIR={c:4.5,w:6.9,n:3,y0:.3,y1:h-.4,dark:1,stair:1};
      var FR={1:[D(-13.2,8,2),D(-1.6,7.6,2),D(9.7,7.2,2)],
              2:[D(-13.2,8,2),D(-1.6,7.6,2),D(9.7,7.2,2)],
              3:[D(-12.9,8,2),D(11,8.4,3)],
              4:[D(-13.2,7.8,2),D(12,10.2,3)]}[i];
      var LF={1:[D(-25.35,2.2,1),D(-19.2,5.2,2),W(-5.8,2.3,1),D(-.3,2.3,1),W(7.2,2.3,1),W(16.3,5.4,2),D(27.85,13.5,4)],
              3:[D(-31.5,5,2),D(-27.0,3.6,1),D(-18.2,4.8,2),W(-2.3,2.4,1),STAIR,D(14.65,5,2),W(22.65,2.3,1)],
              4:[D(-15.65,5.7,2),STAIR,D(34.1,4.7,2)]}; LF[2]=LF[1];
      var lh=LF[i];
      function skin(u0,len,holes){
        var sh=new THREE.Shape(); sh.moveTo(u0,0); sh.lineTo(u0+len,0); sh.lineTo(u0+len,h); sh.lineTo(u0,h); sh.lineTo(u0,0);
        holes.forEach(function(q){ var p=new THREE.Path(); var l=q.c-q.w/2,r=q.c+q.w/2;
          p.moveTo(l,q.y0); p.lineTo(l,q.y1); p.lineTo(r,q.y1); p.lineTo(r,q.y0); p.lineTo(l,q.y0); sh.holes.push(p); });
        var eg=new THREE.ExtrudeGeometry(sh,{depth:REC,bevelEnabled:false}), eu=eg.attributes.uv;
        for(var ui=0;ui<eu.count;ui++) eu.setXY(ui,eu.getX(ui)/14,eu.getY(ui)/14);
        return eg;
      }
      if(i!==1&&i!==2&&i!==3){
        add(M(new THREE.BoxGeometry(10-(LEFTX+REC),h,BD-2*REC),m.stone,function(o){o.position.set((LEFTX+REC+10)/2,h/2,(-BD/2+REC+FRONT-REC)/2);}));
        add(M(new THREE.BoxGeometry(BW/2-10,h,BD-3-REC),m.stone,function(o){o.position.set((10+BW/2)/2,h/2,(-BD/2+3+FRONT-REC)/2);}));
      }
      var RR={1:[D(6.6,7.2,2),D(-7.85,3.5,1)],
              2:[D(7.6,7.2,2),D(-8.15,2.9,1)],
              3:[],
              4:[W(9.075,3.85,1),W(-8.55,2.1,1)]}[i] || [];
      add(M(skin(-10,28.5,RR),m.stone,function(o){o.position.set(0,0,-BD/2+REC);o.rotation.y=Math.PI;}));
      add(M(skin(-BW/2,BW,FR),m.stone,function(o){o.position.set(0,0,FRONT-REC);}));
      add(M(skin(-BD/2,BD-REC,lh),m.stone,function(o){o.position.set(LEFTX+REC,0,0);o.rotation.y=-Math.PI/2;}));
      function bay(q,front){
        var hh=q.y1-q.y0, cy=q.y0+hh/2, tr=q.win?[]:(q.stair?[0]:undefined);
        if(front) glazing(g,m,q.w,hh,q.c,cy,FRONT-REC+.4,0,q.n,0,tr);
        else { var gz=glazing(g,m,q.w,hh,LEFTX+REC-.4,cy,q.c,-Math.PI/2,q.n,q.dark,tr); if(q.stair) lattice(gz,m,q.w,hh,q.n); }
      }
      FR.forEach(function(q){ bay(q,true); });
      lh.forEach(function(q){ bay(q,false); });
      RR.forEach(function(q){ glazing(g,m,q.w,q.y1-q.y0,-q.c,(q.y0+q.y1)/2,-BD/2+REC-.4,Math.PI,q.n,0); });
      if(i>=3){
        var PX=-1.25, PZ=FRONT+.25, PW=13.8, IW=10.2, IH=h-.95,
            PCY=(i===3)?(.95+IH/2):(IH/2);
        add(M(new THREE.BoxGeometry(PW,h,.5),m.trim,function(o){o.position.set(PX,h/2,PZ);}));
        if(i===4){
          add(M(new THREE.BoxGeometry(PW+.3,.40,.92),m.trim,function(o){o.position.set(PX,h-.42,PZ+.2);}));
          add(M(new THREE.BoxGeometry(PW+.18,.22,.74),m.trim,function(o){o.position.set(PX,h-.72,PZ+.14);}));
        }
        if(i===3){
          add(M(new THREE.BoxGeometry(PW+.3,.40,.92),m.trim,function(o){o.position.set(PX,.42,PZ+.2);}));
          add(M(new THREE.BoxGeometry(PW+.18,.22,.74),m.trim,function(o){o.position.set(PX,.72,PZ+.14);}));
        }
        [-1,1].forEach(function(sg){
          add(M(new THREE.BoxGeometry(.62,h,.92),m.trim,function(o){o.position.set(PX+sg*(PW/2-.31),h/2,PZ+.2);}));
          add(M(new THREE.BoxGeometry(.3,h,.74),m.trim,function(o){o.position.set(PX+sg*(PW/2-.72),h/2,PZ+.14);}));
        });
        add(M(new THREE.BoxGeometry(IW+.46,IH+.46,.22),m.dark,function(o){o.position.set(PX,PCY,PZ+.3);}));
        var v0=(i===3)?0:.5, v1=(i===3)?.5:1;
        var pseg=function(n){ return Math.max(8,Math.round(n*QP.popSeg)); };
        var pg=new THREE.PlaneGeometry(IW,IH,pseg(150),pseg(190)), puv=pg.attributes.uv;
        for(var pi=0;pi<puv.count;pi++) puv.setY(pi, v0+puv.getY(pi)*(v1-v0));
        puv.needsUpdate=true;
        add(M(pg,m.pop,function(o){o.position.set(PX,PCY,PZ+.42);}));
        var LIT=(i===3)?[11,13,15,17,19,20]:[1,3,5,6,8,9];
        LIT.forEach(function(fi){
          var f=POPFANS[fi]; if(!f) return;
          var vv=1-f[1]/POPH; if(i===3 ? vv>=.5 : vv<.5) return;
          var lx=(f[0]/POPW-.5)*IW;
          var ly=(((vv-(i===3?0:.5))/.5)-.5)*IH;
          var lr=f[2]/POPW*IW*1.015;
          var a0=Math.PI*f[3]-Math.PI*f[4]/2, sw=Math.PI*f[4];
          var base=-(a0+sw);
          var N=72, best=null, run=null;
          for(var si=0;si<=N;si++){
            var t=sw*si/N, an=base+t;
            var inside=Math.abs(lx+lr*Math.cos(an))<=IW/2-.15 && Math.abs(ly+lr*Math.sin(an))<=IH/2-.15;
            if(inside){ if(!run) run={s:t,e:t}; else run.e=t;
              if(!best || run.e-run.s>best.e-best.s) best={s:run.s,e:run.e}; }
            else run=null;
          }
          if(!best || best.e-best.s<.38) return;
          g.add(M(new THREE.TorusGeometry(lr,.105,8,80,best.e-best.s),m.led,function(o){
            o.position.set(PX+lx,PCY+ly,PZ+.60); o.rotation.z=base+best.s; }));
        });
        var pl=new THREE.PointLight(0xffb45a,.55,16,2); pl.position.set(PX,h/2,PZ+2.4); g.add(pl);
        function lantern(lx,ly){
          g.add(M(new THREE.BoxGeometry(.12,.5,.14),m.mull,function(o){o.position.set(lx,ly+.70,PZ+.52);}));
          g.add(M(new THREE.BoxGeometry(.10,.10,.46),m.mull,function(o){o.position.set(lx,ly+.86,PZ+.74);}));
          g.add(M(new THREE.BoxGeometry(.52,.11,.52),m.mull,function(o){o.position.set(lx,ly+.50,PZ+.95);}));
          g.add(M(new THREE.CylinderGeometry(.13,.26,.60,6),m.led,function(o){o.position.set(lx,ly+.16,PZ+.95);}));
          g.add(M(new THREE.CylinderGeometry(.27,.27,.07,6),m.mull,function(o){o.position.set(lx,ly-.17,PZ+.95);}));
          g.add(M(new THREE.CylinderGeometry(.05,.05,.16,6),m.mull,function(o){o.position.set(lx,ly-.28,PZ+.95);}));
        }
        lantern(PX-PW/2+.31, h*.62); lantern(PX+PW/2-.31, h*.62);
        var SZ0=8.9, SZ1=15.9, SZW=SZ1-SZ0, SZC=(SZ0+SZ1)/2, SX=LEFTX-BAL+.30, PITCH=1.25;
        (function(){
          var y0=(i===3)?3.50:0, hh=h-y0;
          var jg=new THREE.PlaneGeometry(SZW,hh), ju=jg.attributes.uv;
          for(var ji=0;ji<ju.count;ji++) ju.setXY(ji,ju.getX(ji)*SZW/PITCH,ju.getY(ji)*hh/PITCH);
          ju.needsUpdate=true;
          g.add(M(jg,m.dia,function(o){ o.position.set(SX,y0+hh/2,SZC); o.rotation.y=-Math.PI/2; o.castShadow=true; }));
          (function(){
            var RW=Math.abs(SX-LEFTX);
            var rg=new THREE.PlaneGeometry(RW,hh), ru=rg.attributes.uv;
            for(var ri=0;ri<ru.count;ri++) ru.setXY(ri,ru.getX(ri)*RW/PITCH,ru.getY(ri)*hh/PITCH);
            ru.needsUpdate=true;
            g.add(M(rg,m.dia,function(o){ o.position.set((SX+LEFTX)/2,y0+hh/2,SZ0); o.castShadow=true; }));
            g.add(M(new THREE.BoxGeometry(RW+.3,.42,.54),m.trim,function(o){o.position.set((SX+LEFTX)/2,y0+hh-.21,SZ0);}));
          })();
          [SZ0-.24,SZ1+.24].forEach(function(jz){
            g.add(M(new THREE.BoxGeometry(.48,hh,.46),m.trim,function(o){o.position.set(SX,y0+hh/2,jz);})); });
          g.add(M(new THREE.BoxGeometry(.54,.42,SZW+1.4),m.trim,function(o){o.position.set(SX,y0+hh-.21,SZC);}));
          if(i===3) g.add(M(new THREE.BoxGeometry(.54,.34,SZW+1.4),m.trim,function(o){o.position.set(SX,y0+.17,SZC);}));
        })();
      }
      if(i===4){
        add(M(new THREE.BoxGeometry(8,7.6,11),m.stone,function(o){o.position.set(LEFTX+REC+4,h+3.8,4.5);}));
        lattice(glazing(g,m,6.9,7.6,LEFTX+REC-.4,h+3.8,4.5,-Math.PI/2,3,1,[]),m,6.9,7.6,3);
        add(M(new THREE.BoxGeometry(9,.7,12.4),m.dark,function(o){o.position.set(LEFTX+REC+4.2,h+7.9,4.5);}));
      }
      var FS={1:[[FX0,18.2,5]],
              2:[[FX0,-8.5,5],[-6.2,14.0,3.5]],
              3:[[FX0,-8.3,5],[-8.7,17.6,5,"solid"]],
              4:[[FX0,-8.3,5],[4.7,18.4,5]]}[i];
      var LS={1:[[-38.0,-15.6],[-12.7,9.9],[10.4,43]],
              2:[[-38.0,-15.7],[-12.6,9.8],[19.9,42.7]],
              3:[[-38.0,-11.1],[8.9,43]],
              4:[[-38.0,-11.1],[19.5,42.5]]}[i];
      var pCols=(i<=2)?[13.2,19.4,39.9]:[];
      FS.forEach(function(q,qi){
        function joined(v){ return FS.some(function(r,ri){ return ri!==qi &&
          (Math.abs(r[0]-v)<1.2 || Math.abs(r[1]-v)<1.2); }); }
        var st=q[3]||"level";
        slab(g,m,"front",q[0],q[1],q[2],st,i,q[0]>FX0+.5&&!joined(q[0]),q[1]<17.5&&!joined(q[1]));
        if(st!=="solid") planterRun(g,m,"front",q[0],q[1],q[2],(i<=2)?[-7.65,15.25]:[]); });
      LS.forEach(function(q){ slab(g,m,"left",q[0],q[1],5,"level",i,q[0]>-42.4,q[1]<42.0);
        planterRun(g,m,"left",q[0],q[1],5,pCols); });
      slab(g,m,"rear",-BW/2,BW/2,5,"level",3,true,false); planterRun(g,m,"rear",-BW/2,BW/2,5,[]);
      if(i===3) add(M(new THREE.BoxGeometry(11,h,1.6),m.stone,function(o){o.position.set(-6.5,h/2,-BD/2-.8);}));
      var AW=10.25, AT=9.0, R=3, ox=3.8, PZ=FRONT+2.4;
      if(i===2){
        var ash=new THREE.Shape(), ahh=h-.95; ash.moveTo(-AW-1.2,0); ash.lineTo(AW+1.2,0); ash.lineTo(AW+1.2,ahh); ash.lineTo(-AW-1.2,ahh); ash.lineTo(-AW-1.2,0);
        var ah=new THREE.Path(); ah.moveTo(-AW,0); ah.lineTo(-AW,AT-R); ah.quadraticCurveTo(-AW,AT,-AW+R,AT); ah.lineTo(AW-R,AT); ah.quadraticCurveTo(AW,AT,AW,AT-R); ah.lineTo(AW,0); ah.lineTo(-AW,0);
        ash.holes.push(ah);
        add(M(new THREE.ExtrudeGeometry(ash,{depth:.8,bevelEnabled:false}),m.trim,function(o){o.position.set(ox,0,PZ+.5);}));
      }
      if(i===1||i===2){
        var ph=(i===1)?h:h-.9;
        [-1,1].forEach(function(sx){ add(M(new THREE.CylinderGeometry(1.2,1.25,ph,24),m.pier,function(o){o.position.set(ox+sx*(AW+1.2),ph/2,PZ);}));
          colDress(add,m,ox+sx*(AW+1.2),PZ,1.2,0,ph); });
        [13.2,19.4,39.9].forEach(function(zc){ add(M(new THREE.CylinderGeometry(.72,.8,h,24),m.pier,function(o){o.position.set(LEFTX-BAL+.9,h/2,zc);}));
          colDress(add,m,LEFTX-BAL+.9,zc,.72,0,h-.95); });
      }
    }
    var _pt=performance.now();
    if(i===1)      buildGF(g,m,lv);
    else if(i===2) buildFF(g,m,lv);
    else if(i===3) buildSF(g,m,lv);
    if(i>=1&&i<=3) window.__plan=(window.__plan||0)+(performance.now()-_pt);
    lv.group=g; building.add(g);
  });
  var paraFlute=new THREE.MeshStandardMaterial({map:texFlute,roughness:.72,transparent:true});
  var paraTrim =new THREE.MeshStandardMaterial({color:0xe6dcc6,roughness:.6,transparent:true});
  var paraDark =new THREE.MeshStandardMaterial({color:0x4a3f37,roughness:.7,transparent:true});
  var paraSlit =new THREE.MeshStandardMaterial({color:0xffc04a,emissive:0xff9e21,emissiveIntensity:2.0,transparent:true});
  var roofWood=new THREE.MeshStandardMaterial({map:texWood,roughness:.6,transparent:true});
  var para=new THREE.Group(); para.position.y=TOP; building.add(para);
  var roofSoffit=new THREE.MeshStandardMaterial({map:texSlat,roughness:.6,emissive:0x5a2c0e,emissiveIntensity:.22,transparent:true});
  var pm={trim:paraTrim,dark:paraDark,wood:roofWood,flute:paraFlute,slit:paraSlit,soffit:roofSoffit};
  slab(para,pm,"front",FX0,FX1,5,"terr");
  slab(para,pm,"left",-42.9,43,5,"terr");
  slab(para,pm,"rear",-BW/2,BW/2,5.5,"terr");
  para.children.forEach(function(o){ shell.push(o); });
  building.add(M(new THREE.BoxGeometry(1.2,3.5,BD),paraTrim,function(o){o.position.set(BW/2+.6,TOP+1.75,0);o.castShadow=true;}));
  var terr=new THREE.Group(); terr.position.y=TOP; building.add(terr);
  (function(){
    function texGran(joint){ return cv(256,256,function(x,w,h){
      x.fillStyle="#cfc3a7"; x.fillRect(0,0,w,h);
      for(var i=0;i<2000;i++){ var g=Math.random(),
          c=g<.52?"rgba(150,137,110,":g<.88?"rgba(216,207,186,":"rgba(246,241,229,";
        x.fillStyle=c+(.05+Math.random()*.17).toFixed(2)+")";
        x.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2.2,1+Math.random()*2.2); }
      for(var j=0;j<16;j++){ var cx=Math.random()*w, cz=Math.random()*h, r=24+Math.random()*64,
          rg=x.createRadialGradient(cx,cz,1,cx,cz,r);
        rg.addColorStop(0,"rgba(176,162,131,.20)"); rg.addColorStop(1,"rgba(0,0,0,0)");
        x.fillStyle=rg; x.fillRect(0,0,w,h); }
      if(joint){ x.strokeStyle="rgba(126,114,92,.34)"; x.lineWidth=2.2; x.strokeRect(0,0,w,h); }
    }); }
    var tGran=texGran(false), tGranD=texGran(true);
    tGran.repeat.set(2,2); tGranD.repeat.set(14.2,34.1);
    tGran.anisotropy=tGranD.anisotropy=MAXA;
    cs(tGran); cs(tGranD);
    var mR=new THREE.MeshStandardMaterial({map:texStone,color:0xf7f0e2,roughness:.9,transparent:true}),
        mC=new THREE.MeshStandardMaterial({color:0xeee5d0,roughness:.6,transparent:true}),
        mT=new THREE.MeshStandardMaterial({map:tGran,color:0xb8ab8e,roughness:.56,metalness:.02,
             envMap:envTex||null,envMapIntensity:.20,transparent:true}),
        mTD=new THREE.MeshStandardMaterial({map:tGranD,roughness:.60,metalness:.02,
             envMap:envTex||null,envMapIntensity:.20,transparent:true}),
        mF=new THREE.MeshStandardMaterial({map:texWood,color:0xd8c3a0,roughness:.55,transparent:true}),
        mG=new THREE.MeshStandardMaterial({color:0x4c7a36,roughness:1,transparent:true}),
        mM=new THREE.MeshStandardMaterial({color:0x2c2c30,roughness:.45,metalness:.65,transparent:true}),
        mW=new THREE.MeshStandardMaterial({map:texWood,roughness:.65,transparent:true}),
        mP=new THREE.MeshStandardMaterial({color:0x2e4a26,roughness:1,transparent:true});
    function bx(w,hh,d,mat,x,y,z,cast){
      var o=M(new THREE.BoxGeometry(w,hh,d),mat,function(q){q.position.set(x,y,z);});
      if(cast!==false) o.castShadow=true; o.receiveShadow=true; terr.add(o); shell.push(o); return o; }
    function cy(geo,mat,x,y,z){ var o=M(geo,mat,function(q){q.position.set(x,y,z);});
      o.castShadow=true; o.receiveShadow=true; terr.add(o); shell.push(o); return o; }
    function block(x0,x1,z0,z1,hh){
      var w=x1-x0, d=z1-z0, cx=(x0+x1)/2, cz=(z0+z1)/2;
      bx(w,hh,d,mR,cx,hh/2,cz); bx(w+.55,.45,d+.55,mC,cx,hh+.22,cz);
      bx(w+.25,.22,d+.25,mC,cx,.11,cz,false);
    }
    bx(35.4,.22,85.3,mTD,0,.11,.35,false);
    bx(13.2,.06,10.6,mF,11.4,.25,13.1,false);
    block(4.6,18.5,-11.1,  7.8,8.4);
    (function(){
      var H=9.0, T=.6;
      var gl=new THREE.MeshStandardMaterial({color:0xc3d5db,roughness:.07,metalness:0,transparent:true,
              opacity:.30,envMap:envTex||null,envMapIntensity:.6}),
          san=new THREE.MeshStandardMaterial({color:0xf7f7f4,roughness:.22,metalness:.02,transparent:true});
      function w(x0,x1,z0,z1,h,y0){ var hh=h||H;
        bx(x1-x0,hh,z1-z0,mR,(x0+x1)/2,(y0||0)+hh/2,(z0+z1)/2); }
      function fl(x0,x1,z0,z1,mat){ bx(x1-x0,.18,z1-z0,mat||mF,(x0+x1)/2,.12,(z0+z1)/2,false); }
      function cap(x0,x1,z0,z1){ bx(x1-x0+1.1,.5,z1-z0+1.1,mC,(x0+x1)/2,H+.25,(z0+z1)/2);
        bx(x1-x0+.5,.24,z1-z0+.5,mC,(x0+x1)/2,.12,(z0+z1)/2,false); }
      var AX0=-15.6, AX1=-9.4, AZ0=-10.8, AZ1=1.1;
      var BX0=-9.4,  BX1=-0.7, BZ0=-15.5, BZ1=1.1;
      var CZ0=1.1,   CZ1=9.7,  VX0=-14.8, VX1=-11.0;
      var VZ0=2.3, VZ1=8.9;
      cap(AX0,AX1,AZ0,AZ1); cap(BX0,BX1,BZ0,BZ1); cap(AX0,BX1,CZ0,CZ1);
      fl(AX0,AX1,AZ0,AZ1); fl(BX0,BX1,BZ0,BZ1);
      fl(AX0,VX0,CZ0,CZ1); fl(VX1,BX1,CZ0,CZ1); fl(VX0,VX1,CZ0,VZ0); fl(VX0,VX1,VZ1,CZ1);
      w(AX0,AX0+T,AZ0,CZ1);
      w(AX0,AX1,AZ0,AZ0+T);
      w(BX0-.6,BX0,BZ0,BZ1);
      w(BX0,BX1,BZ0,BZ0+T);
      w(BX1-T,BX1,BZ0,CZ0);
      w(AX0,BX1,CZ1-T,CZ1);
      w(BX1-T,BX1,CZ0,3.6); w(BX1-T,BX1,6.0,CZ1);
      bx(T,2.3,2.4,mR,BX1-T/2,7.85,4.8);
      w(BX0,-7.0,-8.8,-8.2); w(-4.6,BX1,-8.8,-8.2);
      bx(2.4,2.5,T,mR,-5.8,7.75,-8.5);
      w(AX0,-14.0,CZ0-T,CZ0); w(-11.2,AX1,CZ0-T,CZ0);
      bx(2.8,2.5,T,mR,-12.6,7.75,CZ0-T/2);
      w(AX1,-9.0,CZ0-T,CZ0); w(-4.3,-3.7,CZ0-T,CZ0);
      bx(5.7,7.6,5.8,mM,-6.55,3.8,-1.8,false);
      bx(5.3,.5,.3,mC,-6.55,7.85,1.05,false);
      bx(.10,5.4,2.3,mC,-3.72,2.7,-1.8,false);
      bx(.30,7.0,4.6,mM,BX1-.14,3.5,4.8,false);
      bx(.16,6.3,4.0,gl,BX1-.04,3.55,4.8,false);
      bx(.18,6.3,.11,mM,BX1+.01,3.55,4.8,false);
      [3.9,5.7].forEach(function(q){ bx(.16,.14,.95,mM,BX1+.09,3.2,q,false); });
      bx(1.5,.40,6.4,mC,BX1+.62,8.12,4.8);
      bx(.9,.20,5.2,mT,BX1+.30,.10,4.8,false);
      bx(4.4,2.6,T,mR,-12.4,1.3,AZ0+T/2); bx(4.4,2.0,T,mR,-12.4,8.0,AZ0+T/2);
      bx(4.0,4.4,T*.5,gl,-12.4,4.8,AZ0+T*.25,false);
      bx(.1,4.5,T*.7,mM,-12.4,4.8,AZ0+T*.15,false);
      for(var lo=0;lo<4;lo++) bx(2.6,.10,T*.8,mC,-5.6,6.6+lo*.26,BZ0+T*.6,false);
      bx(2.0,2.9,8.6,mT,-14.0,1.45,-5.4,false);
      bx(2.2,.14,8.8,mW,-13.95,2.97,-5.4,false);
      bx(1.4,.16,2.0,mM,-14.1,2.98,-3.3,false);
      bx(.11,1.1,.11,mM,-14.6,3.6,-3.3,false); bx(.60,.11,.11,mM,-14.3,4.1,-3.3,false);
      bx(1.4,2.3,6.4,mW,-14.3,6.6,-6.4,false);
      bx(2.2,5.9,2.3,mW,-13.95,2.95,-0.7,false);
      bx(1.5,.09,5.6,mC,-13.6,H-.3,-5.4,false);
      bx(3.4,.14,2.2,san,-7.3,2.95,-13.7,false);
      bx(1.5,.5,1.4,san,-7.3,2.72,-13.7,false);
      bx(.11,1.0,.11,mM,-7.3,3.5,-14.5,false); bx(.55,.11,.11,mM,-7.3,3.95,-14.3,false);
      bx(3.0,2.9,.08,mM,-7.3,5.3,BZ0+T+.05,false);
      bx(1.5,1.35,2.0,san,-2.6,.78,-11.4,false);
      bx(1.1,2.6,.5,san,-2.0,1.4,-11.4,false);
      bx(.9,.09,2.6,mC,-5.4,H-.3,-11.6,false);
      bx(4.6,.08,3.2,mT,-3.0,.22,4.9,false);
      bx(VX1-VX0,.30,VZ1-VZ0,mM,(VX0+VX1)/2,-.14,(VZ0+VZ1)/2,false);
      for(var st=0;st<7;st++){
        bx(VX1-VX0-.1,.14,.92,mC,(VX0+VX1)/2,-st*.78,VZ0+.46+st*.92,false);
        bx(VX1-VX0-.1,.64,.09,mC,(VX0+VX1)/2,-st*.78-.39,VZ0+.92+st*.92,false); }
      [[VX0,-.05],[VX1,.05]].forEach(function(e){
        bx(.16,3.3,.16,mM,e[0]+e[1],1.65,VZ0-.1,false);
        bx(.12,.12,VZ1-VZ0+.2,mM,e[0]+e[1],3.1,(VZ0+VZ1)/2,false); });
      bx(2.4,.09,.5,mC,-7.0,H-.3,8.2,false);
    })();
    (function(){
      bx(9.7,.55,2.5,mC,-5.55,.27,-16.75);
      bx(9.1,.45,1.9,mP,-5.55,.62,-16.75,false);
    })();
    (function(){
      var gl=new THREE.MeshStandardMaterial({color:0xc3d5db,roughness:.07,metalness:0,transparent:true,
              opacity:.30,envMap:envTex||null,envMapIntensity:.6});
      var xf=4.6, z=-2.4, W=5.0, HH=7.0, f=-1;
      function p(d){ return xf+f*d; }
      bx(.55,HH+1.0,W+1.2,mC,p(.10),(HH+1.0)/2,z);
      bx(.30,HH,W,mM,p(.28),HH/2,z,false);
      bx(.16,HH-.7,W-.55,gl,p(.38),HH/2+.05,z,false);
      bx(.18,HH-.7,.11,mM,p(.42),HH/2+.05,z,false);
      [z+W*.18,z-W*.18].forEach(function(q){ bx(.16,.14,.95,mM,p(.48),HH*.46,q,false); });
      bx(1.5,.40,W+1.8,mC,p(.82),HH+1.12,z);
      bx(.9,.20,W+1.2,mT,p(.40),.10,z,false);
    })();
    [[-15.4,-40.1],[-15.4,-35.8]].forEach(function(t){
      cy(new THREE.CylinderGeometry(1.95,1.95,4.2,20),mC,t[0],2.1,t[1]);
      cy(new THREE.CylinderGeometry(2.0,2.0,.25,20),mM,t[0],4.3,t[1]); });
    (function(){ var px=-11.8, pz=-40.0, pr=1.45;
      cy(new THREE.CylinderGeometry(pr,pr,2.35,20),mM,px,1.18,pz);
      cy(new THREE.CylinderGeometry(pr-.03,pr-.03,.18,20),mC,px,2.40,pz);
      cy(new THREE.CylinderGeometry(pr*.62,pr*.62,.06,16),mM,px,2.52,pz);
      for(var fb=0;fb<4;fb++) bx(pr*1.15,.05,.09,mC,px,2.52,pz,false).rotation.y=fb*.785;
      for(var lv=0;lv<5;lv++) cy(new THREE.TorusGeometry(pr+.015,.035,6,20),mC,px,.42+lv*.42,pz)
        .rotation.x=Math.PI/2; })();
    (function(){ var sx=15.6, sz=-40.2, r=2.1, A0=1.15;
      cy(new THREE.CylinderGeometry(r+.42,r+.42,.22,32),mTD,sx,.11,sz);
      cy(new THREE.CylinderGeometry(r,r,.34,32),mM,sx,.06,sz);
      cy(new THREE.TorusGeometry(r+.21,.11,8,32),mC,sx,.26,sz).rotation.x=Math.PI/2;
      cy(new THREE.CylinderGeometry(.30,.34,9.4,16),mM,sx,-4.6,sz);
      for(var i=1;i<=12;i++){ var a=A0-i*.46, y=-i*.70, rr=r*.55;
        var t=bx(r*1.70,.13,.80,mM,sx+Math.cos(a)*rr,y,sz+Math.sin(a)*rr,false); t.rotation.y=-a;
        var ri=bx(r*1.70,.57,.07,mM,sx+Math.cos(a)*rr,y-.35,sz+Math.sin(a)*rr+.38,false);
        ri.rotation.y=-a; }
      for(var k=0;k<18;k++){ var b=A0+.30+k*.285;
        bx(.055,3.05,.055,mM,sx+Math.cos(b)*r,1.52,sz+Math.sin(b)*r,false); }
      var hr=cy(new THREE.TorusGeometry(r,.075,10,40,5.07),mM,sx,3.08,sz);
      hr.rotation.set(Math.PI/2,0,-(A0+.30));
      [A0+.30,A0+.30+5.07].forEach(function(b){
        bx(.14,3.25,.14,mM,sx+Math.cos(b)*r,1.62,sz+Math.sin(b)*r,false); }); })();
    (function(){
      var X0=-15.4, X1=17.9, Z0=18.1, Z1=38.3, B=2.08, S=1.25;
      var ZL=Z0, ZR=Z0;
      var MX0=-6.3, MX1=10.4;
      bx(X1-X0-B*2,.14,Z1-Z0-B,mG,(X0+X1)/2,.29,(Z0+Z1-B)/2,false);
      bx(MX1-MX0,.14,B,mG,(MX0+MX1)/2,.29,Z1-B/2,false);
      function run(x0,x1,z0,z1,dir){
        var w=x1-x0, d=z1-z0, cx=(x0+x1)/2, cz=(z0+z1)/2;
        bx(w,1.25,d,mC,cx,.63,cz);
        var sx=cx,sz=cz,sw=w,sd=d, px=cx,pz=cz,pw=w,pd=d;
        if(dir==="x+"){ sw=S; sx=x1-S/2; pw=w-S; px=x0+(w-S)/2; }
        if(dir==="x-"){ sw=S; sx=x0+S/2; pw=w-S; px=x1-(w-S)/2; }
        if(dir==="z-"){ sd=S; sz=z0+S/2; pd=d-S; pz=z1-(d-S)/2; }
        bx(sw+.3,.30,sd+.3,mT,sx,1.40,sz,false);
        bx(pw-.35,.55,pd-.35,mP,px,1.62,pz,false);
      }
      run(X0,X0+B,ZL,Z1,"x+");
      run(X1-B,X1,ZR,Z1,"x-");
      run(X0,MX0,Z1-B,Z1,"z-");
      run(MX1,X1,Z1-B,Z1,"z-");
    })();
    (function(){
      var H=3.4, X0=5.7, X1=14.4, Z0=7.7, Z1=12.6, D=1.7, O=.21, ZK=Z1-D;
      bx(D,       H, ZK-Z0, mC, X0+D/2,     H/2, (Z0+ZK)/2);
      bx(X1-X0,   H, D,     mC, (X0+X1)/2,  H/2, Z1-D/2);
      bx(D+O*2,  .22, ZK-Z0-O, mW, X0+D/2,    H+.11, (Z0-O+ZK-O)/2, false);
      bx(X1-X0+O*2,.22, D+O*2, mW, (X0+X1)/2, H+.11, Z1-D/2+O-O/2, false);
      bx(D-.3,  .42, ZK-Z0, mT, X0+D/2,    .21, (Z0+ZK)/2, false);
      bx(X1-X0-.3,.42, D-.3, mT, (X0+X1)/2, .21, Z1-D/2,   false);
      bx(.14, .13, ZK-Z0-O, mM, X0-O+.07, H+.17, (Z0-O+ZK-O)/2, false);
      bx(X1-X0+O*2,.13,.14, mM, (X0+X1)/2, H+.17, Z1+O-.07, false);
      var x0=5.5,x1=17.15,z0=9.6,z1=17.5,ph=9.2;
      [[x0,z0],[x1,z0],[x0,z1],[x1,z1]].forEach(function(p){ bx(.33,ph,.33,mC,p[0],ph/2,p[1]); });
      [z0,z1].forEach(function(z){ bx(x1-x0+1.2,.5,.55,mW,(x0+x1)/2,ph+.25,z); });
      var n=Math.round((z1-z0)/1.55);
      for(var i=0;i<=n;i++) bx(x1-x0+.4,.3,.26,mW,(x0+x1)/2,ph+.62,z0+(z1-z0)*i/n,false);
    })();
  })();
  mark("levels + interiors");
  var roofY=TOP+3.5, RO=BAL+3;
  (function(){
    var fx0=LEFTX-RO, fx1=BW/2+.8, fz0=FRONT-1.2, fz1=FRONT+RO, zr=-BD/2-RO+1, IN=LEFTX+1.4;
    [[fx0,fx1,fz0,fz1, 1,1,0,1],
     [fx0,IN, zr, fz0, 1,0,1,0]
    ].forEach(function(q){
      var x0=q[0],x1=q[1],z0=q[2],z1=q[3], ax=q[4],bx2=q[5],az=q[6],bz=q[7];
      var w=x1-x0, d=z1-z0, cx=(x0+x1)/2, cz=(z0+z1)/2, ry=roofY;
      function ebox(e,hh,y,mat,cast){
        var W=w+e*(ax+bx2), D=d+e*(az+bz),
            CX=((x0-e*ax)+(x1+e*bx2))/2, CZ=((z0-e*az)+(z1+e*bz))/2;
        return M(new THREE.BoxGeometry(W,hh,D),mat,function(o){ o.position.set(CX,y,CZ);
          if(cast) o.castShadow=true; o.receiveShadow=true; });
      }
      var wd=M(new THREE.BoxGeometry(w-.3,.4,d-.3),roofWood,function(o){o.position.set(cx,ry+.2,cz);o.receiveShadow=true;});
      var sl=ebox(0,.75,ry+.78,paraTrim,true);
      var s1=ebox(.35,.26,ry+.12,paraTrim,true);
      var s2=ebox(.14,.16,ry+.40,paraTrim,true);
      var lp=ebox(.20,.22,ry+1.26,paraTrim,true);
      var sf=soffit(building,roofSoffit,"front",w-.3,d-.3,cx,ry-.01); sf.position.z=cz; shell.push(sf);
      [wd,sl,s1,s2,lp].forEach(function(o){ building.add(o); shell.push(o); });
    });
  })();
  var CTX=new THREE.Group(); CTX.name="siteContext"; scene.add(CTX);
  (function(){
    var seed=7919; function R(){ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; }
    var FOGCOL=new THREE.Color(FOGC);
    function Acc(){ return {p:[],n:[],c:[],u:[]}; }
    var _m=new THREE.Matrix4(), _q=new THREE.Quaternion(), _p=new THREE.Vector3(), _s=new THREE.Vector3(), _e=new THREE.Euler();
    function addGeo(acc,geo,mt,col,vary){
      var g=geo.index?geo.toNonIndexed():geo.clone(); g.applyMatrix4(mt);
      var p=g.attributes.position.array,n=g.attributes.normal.array,u=g.attributes.uv?g.attributes.uv.array:null, k=1+(vary||0)*(R()-.5)*2, i, c, f=(typeof col==="function");
      for(i=0;i<p.length;i+=3){ acc.p.push(p[i],p[i+1],p[i+2]); acc.n.push(n[i],n[i+1],n[i+2]);
        c=f?col(p[i],p[i+1],p[i+2]):col; acc.c.push(c.r*k,c.g*k,c.b*k); }
      if(u) for(i=0;i<u.length;i++) acc.u.push(u[i]); else for(i=0;i<p.length/3*2;i++) acc.u.push(0);
      g.dispose(); }
    var UB=new THREE.BoxGeometry(1,1,1);
    function box(acc,w,h,d,x,y,z,col,vary){ _m.compose(_p.set(x,y,z),_q.identity(),_s.set(w,h,d)); addGeo(acc,UB,_m,col,vary); }
    function mesh(acc,mat,cast){ var g=new THREE.BufferGeometry();
      g.setAttribute("position",new THREE.Float32BufferAttribute(acc.p,3)); g.setAttribute("normal",new THREE.Float32BufferAttribute(acc.n,3));
      g.setAttribute("color",new THREE.Float32BufferAttribute(acc.c,3)); g.setAttribute("uv",new THREE.Float32BufferAttribute(acc.u,2));
      var o=new THREE.Mesh(g,mat); o.castShadow=!!cast; o.receiveShadow=true; CTX.add(o); return o; }
    function C(h,haze){ var c=new THREE.Color(h).multiplyScalar(.56); if(haze) c.lerp(FOGCOL,haze); return c; }
    var matH=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0,envMap:envTex||null,envMapIntensity:.45});
    function house(acc,o){
      var w=o.x1-o.x0, d=o.z1-o.z0, cx=(o.x0+o.x1)/2, cz=(o.z0+o.z1)/2, h=o.h, hz=o.haze||.08;
      var wall=C(o.col,hz), trim=C(o.trim||0xd9d2c4,hz), roof=C(0x5e5952,hz), glass=C(0x28323a,hz*.5), ppt=C(o.col,hz).multiplyScalar(.9);
      box(acc,w,h,d,cx,h/2,cz,wall,.02);
      box(acc,w-1.2,.4,d-1.2,cx,h+.2,cz,roof,0);
      var pt=.7, ph=3.1, py=h+ph/2;
      box(acc,w,ph,pt,cx,py,o.z0+pt/2,ppt); box(acc,w,ph,pt,cx,py,o.z1-pt/2,ppt);
      box(acc,pt,ph,d-2*pt,o.x0+pt/2,py,cz,ppt); box(acc,pt,ph,d-2*pt,o.x1-pt/2,py,cz,ppt);
      box(acc,w+.5,.35,d+.5,cx,h+ph+.17,cz,trim);
      var mx=o.x0+w*(.2+R()*.5), mz=o.z0+d*(.25+R()*.5);
      box(acc,7,7.5,8,mx,h+3.75,mz,wall.clone().multiplyScalar(.96)); box(acc,7.6,.4,8.6,mx,h+7.7,mz,trim);
      var tx=o.x0+w*(.15+R()*.7), tz=o.z0+d*(.15+R()*.7);
      box(acc,5,.8,5,tx,h+.8,tz,C(0x6e6a63,hz)); box(acc,4.6,4.4,4.6,tx,h+3.4,tz,C(0x1f2326,hz));
      o.faces.forEach(function(f){
        var ax=f.charAt(0), dir=f.charAt(1)==="+"?1:-1, L=(ax==="z")?w:d, c0=(ax==="z")?o.x0:o.z0, fc=(ax==="z")?(dir>0?o.z1:o.z0):(dir>0?o.x1:o.x0);
        function fb(bw,bh,bd,al,y,off,col,vary){ var dd=off+bd/2;
          if(ax==="z") box(acc,bw,bh,bd,al,y,fc+dir*dd,col,vary); else box(acc,bd,bh,bw,fc+dir*dd,y,al,col,vary); }
        var nf=Math.max(1,Math.floor((h-o.gf)/o.fh));
        for(var k=0;k<=nf;k++) fb(L+.4,.55,.3,c0+L/2,o.gf+k*o.fh-.1,0,trim);
        var n=Math.floor((L-5)/o.pitch), st=c0+(L-n*o.pitch)/2+o.pitch/2;
        for(var k2=0;k2<nf;k2++){ var yb=o.gf+k2*o.fh+(o.sill||3.1);
          for(var i=0;i<n;i++){ if(R()<(o.skip||.08)) continue;
            var al=st+i*o.pitch, ww=o.ww*(.9+R()*.2), gl=glass.clone().multiplyScalar(.8+R()*.5);
            if(R()<.14) gl=C(0x6d5f45,hz).multiplyScalar(.9);
            fb(ww+.6,o.wh+.6,.22,al,yb+o.wh/2,0,trim); fb(ww,o.wh,.3,al,yb+o.wh/2,0,gl);
            fb(ww+1,.3,.65,al,yb-.1,0,trim);
            if(R()<.18) fb(2.3,1.5,1.3,al+(R()<.5?-1:1)*(ww/2+1.4),yb+.4,0,C(0xc9c8c1,hz),.1); }
          if(o.balc&&k2===1){ var bl=n>1?o.pitch*(n-1)+o.ww+3:L-4; fb(bl,.5,3.4,c0+L/2,yb-.55,0,trim); fb(bl,2.6,.28,c0+L/2,yb+.9,3.2,ppt); } }
        fb(Math.min(10,L*.28),o.gf-1.8,.3,c0+L*.38,(o.gf-1.8)/2,0,C(0x2c2723,hz));
        fb(3.2,7,.3,c0+L*.72,3.5,0,C(0x3a2f26,hz));
      });
    }
    function wall(acc,x0,x1,z,h,col){ var w=x1-x0,cx=(x0+x1)/2; box(acc,w,h,.8,cx,h/2,z,col); box(acc,w+.3,.4,1.2,cx,h+.2,z,col.clone().multiplyScalar(1.1));
      for(var x=x0+.7;x<x1;x+=13) box(acc,1.5,h+1.1,1.5,x,(h+1.1)/2,z,col.clone().multiplyScalar(1.06)); }
    var H=Acc(), HZ=.1;
    house(H,{x0:-124,x1:-80,z0:130,z1:172,h:34,col:0x8f8a7f,faces:["z-"],pitch:7.2,ww:3.2,wh:4.2,fh:10.8,gf:9,haze:.12});
    house(H,{x0:62,x1:98,z0:130,z1:168,h:43,col:0x9d8a76,trim:0xcbbfa9,faces:["z-","x-"],pitch:6.4,ww:2.8,wh:4.6,fh:11.2,gf:9.6,haze:.12,balc:true});
    house(H,{x0:101,x1:140,z0:132,z1:176,h:31,col:0x8c8f8c,faces:["z-","x-"],pitch:7.4,ww:3.4,wh:4.0,fh:10.4,gf:9.2,haze:.16});
    wall(H,-124,-80,124,4.6,C(0x948a7a,.1)); wall(H,62,140,124,4.6,C(0x948a7a,.12));
    house(H,{x0:-150,x1:-96,z0:-176,z1:-134,h:40,col:0x9b8f80,faces:["z+","x+"],pitch:7,ww:3.2,wh:4.2,fh:10.8,gf:9.2,haze:.26});
    house(H,{x0:-232,x1:-170,z0:-182,z1:-136,h:48,col:0x8d8b86,faces:["z+","x+"],pitch:6.6,ww:3,wh:4.4,fh:11.2,gf:9.4,haze:.32});
    house(H,{x0:104,x1:158,z0:-178,z1:-136,h:36,col:0xa0917c,faces:["z+","x-"],pitch:7.2,ww:3.2,wh:4.2,fh:10.6,gf:9,haze:.26});
    house(H,{x0:172,x1:238,z0:-184,z1:-134,h:47,col:0x908a80,faces:["z+","x-"],pitch:6.6,ww:3,wh:4.4,fh:11.2,gf:9.4,haze:.32});
    wall(H,-96,100,-66.5,4.4,C(0x8f8576,.14));
    house(H,{x0:-186,x1:-140,z0:-38,z1:14,h:31,col:0x9a9283,faces:["z+","x+"],pitch:7,ww:3.1,wh:4.2,fh:10.6,gf:9,haze:.26});
    mesh(H,matH,false);
    var T=Acc(), K=Acc();
    var leafTex=sRGB(cv(256,256,function(x,w,h){ x.fillStyle="#c4c4bb"; x.fillRect(0,0,w,h);
      for(var i=0;i<2600;i++){ var v=95+Math.random()*160|0; x.fillStyle="rgba("+v+","+v+","+(v-8)+","+(.35+Math.random()*.4)+")";
        x.beginPath(); x.ellipse(Math.random()*w,Math.random()*h,1.5+Math.random()*3.5,.9+Math.random()*2,Math.random()*3,0,6.3); x.fill(); } }));
    leafTex.repeat.set(3,2);
    var matL=new THREE.MeshStandardMaterial({map:leafTex,vertexColors:true,roughness:.95,metalness:0,envMap:envTex||null,envMapIntensity:.3});
    var matT=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0});
    var matLC=new THREE.MeshStandardMaterial({map:texLeaf,vertexColors:true,roughness:.95,
      metalness:0,alphaTest:.42,side:THREE.DoubleSide,envMap:envTex||null,envMapIntensity:.3});
    var TCP=[],TCU=[],TCN=[],TCC=[];
    function leafCard(cx,cy,cz,sw,sh,yaw,col){
      var ca=Math.cos(yaw), sa=Math.sin(yaw), hw=sw/2, hh=sh/2;
      function pt(ox,oy){ return [cx+ox*ca, cy+oy, cz-ox*sa]; }
      var a=pt(-hw,-hh), b=pt(hw,-hh), c=pt(hw,hh), d=pt(-hw,hh);
      [[a,0,0],[b,1,0],[c,1,1],[a,0,0],[c,1,1],[d,0,1]].forEach(function(t){
        TCP.push(t[0][0],t[0][1],t[0][2]); TCU.push(t[1],t[2]);
        TCN.push(0,1,0);
        TCC.push(col[0],col[1],col[2]); });
    }
    var PAL=[[.095,.12,.04],[.06,.115,.045],[.125,.14,.045],[.075,.105,.065],[.085,.125,.035]];
    var ico=[1,2,3].map(function(sd){ var g=new THREE.IcosahedronGeometry(1,1), p=g.attributes.position;
      for(var i=0;i<p.count;i++){ var x=p.getX(i),y=p.getY(i),z=p.getZ(i), d=1+.2*Math.sin(x*4.1+sd*2.3)*Math.cos(y*3.7+sd)+.14*Math.sin(z*5.3+sd*1.3)*Math.sin(x*2.9); p.setXYZ(i,x*d,y*d,z*d); }
      return g; });
    var CYL=new THREE.CylinderGeometry(1,1,1,6,1), UPV=new THREE.Vector3(0,1,0);
    var BARK=new THREE.Color(.075,.055,.04);
    function limb(x0,y0,z0,x1,y1,z1,r0,r1){ var dv=new THREE.Vector3(x1-x0,y1-y0,z1-z0), len=dv.length();
      _q.setFromUnitVectors(UPV,dv.normalize()); _m.compose(_p.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),_q,_s.set(r0,len,r0));
      var g=new THREE.CylinderGeometry(r1,r0,1,6,1); addGeo(T,g,_m.compose(_p,_q,_s.set(1,len,1)),BARK,.25); g.dispose(); }
    function blobAt(cx,cy,cz,r,sy,base,lo){
      var a=ico[(R()*3)|0], s0=r; _q.setFromEuler(_e.set(R()*6,R()*6,R()*6));
      var tone=.8+R()*.35;
      _m.compose(_p.set(cx,cy,cz),_q,_s.set(s0*1.12,s0*sy,s0*1.12));
      addGeo(K,a,_m,function(x,y,z){ var t=Math.max(0,Math.min(1,(y-(cy-s0*sy))/(2*s0*sy))), v=lo+(1.15-lo)*t; return new THREE.Color(base[0]*v*tone,base[1]*v*tone,base[2]*v*tone); },0); }
    function tree(x,z,h,lx,lz,pi){
      var base=PAL[pi%PAL.length], r0=.45+h*.018, topY=h*(.46+R()*.08), tx=x+lx*topY, tz=z+lz*topY;
      limb(x,-.2,z,tx,topY,tz,r0,r0*.62);
      var nb=5+((R()*3)|0), spread=h*.22, cr=h*(.105+R()*.03);
      for(var i=0;i<nb;i++){ var a=(i/nb)*6.283+R()*.8, ex=tx+Math.cos(a)*spread*(.6+R()*.5), ez=tz+Math.sin(a)*spread*(.6+R()*.5), ey=topY+h*(.14+R()*.14);
        limb(tx,topY*.92,tz,ex,ey,ez,r0*.42,r0*.2);
        blobAt(ex,ey+cr*.55,ez,cr*(.9+R()*.3),.78,base,.62); }
      for(var j=0;j<7;j++){ var a2=R()*6.283; blobAt(tx+Math.cos(a2)*spread*.55,topY+h*.1+R()*h*.06,tz+Math.sin(a2)*spread*.55,cr*(1+R()*.25),.72,base,.5); }
      blobAt(tx,topY+h*.40,tz,cr*1.2,.8,base,.7); blobAt(tx+(R()-.5)*h*.12,topY+h*.5,tz+(R()-.5)*h*.12,cr*.95,.8,base,.78); blobAt(tx+(R()-.5)*h*.2,topY+h*.3,tz+(R()-.5)*h*.2,cr*1.1,.8,base,.66);
      var tint=[.78+base[0]*1.9, .86+base[1]*1.1, .70+base[2]*2.2];
      for(var ci=0;ci<11;ci++){
        var ca2=R()*6.283, rr=spread*(.25+R()*.75), cy2=topY+h*(.12+R()*.34), kk=.8+R()*.35;
        leafCard(tx+Math.cos(ca2)*rr, cy2, tz+Math.sin(ca2)*rr,
                 cr*(1.5+R()*.8), cr*(1.3+R()*.7), R()*3.1416,
                 [tint[0]*kk, tint[1]*kk, tint[2]*kk]);
      }
    }
    [].forEach(function(t){ tree(t[0],t[1],t[2],t[3],t[4],t[5]); });
    mesh(T,matT,true); mesh(K,matL,true);
    if(TCP.length){
      var tg=new THREE.BufferGeometry();
      tg.setAttribute("position",new THREE.Float32BufferAttribute(TCP,3));
      tg.setAttribute("uv",new THREE.Float32BufferAttribute(TCU,2));
      tg.setAttribute("normal",new THREE.Float32BufferAttribute(TCN,3));
      tg.setAttribute("color",new THREE.Float32BufferAttribute(TCC,3));
      var tcm=new THREE.Mesh(tg,matLC); tcm.castShadow=true; CTX.add(tcm);
    }
    var src=L[0].mats, cm={};
    ["blob","arch","tint","metal","plate","tyre","hub","glow","tail","paintA","paintB","paintC","paintD"].forEach(function(k){ cm[k]=src[k].clone(); });
    [["paintB",-52,55.7,Math.PI/2],["paintD",45,55.7,-Math.PI/2],["paintB",-30,88.6,Math.PI/2]].forEach(function(c){
      var g=new THREE.Group(); var car=putCar(g,cm,cm[c[0]],c[1],.04,c[2]); car.rotation.y=c[3];
      if(c[2]>70) g.traverse(function(o){ o.castShadow=false; });
      CTX.add(g); });
    var LP=Acc(), steel=C(0x2b2d2f);
    [[-76,50.6],[70,50.6],[-30,-62.2]].forEach(function(p){
      box(LP,.7,.7,.7,p[0],.4,p[1],steel); _m.compose(_p.set(p[0],11,p[1]),_q.identity(),_s.set(.55,22,.55)); addGeo(LP,CYL,_m,steel,0);
      box(LP,.45,.45,6,p[0],22,p[1]+3,steel); box(LP,1.1,.35,2.6,p[0],21.6,p[1]+5.4,C(0x9a9890)); });
    mesh(LP,matT,false);
  })();
  mark("site context");
  var ISO=0;
  var ALWAYS_T={glass:1,glassRail:1,pool:1,pierGlow:1};
  function fade(lv,on){
    var EF=(on&&ISO)?.28:1, PF=(on&&ISO)?1.55:1;
    if(lv.pools) lv.pools.forEach(function(o){ o.material.opacity=on?o.userData.o*(ISO?.18:1):o.userData.o*.12; });
    if(lv.lights) lv.lights.forEach(function(l){ l.intensity=on?l.userData.i*NGL*PF:l.userData.i*.08; });
    for(var k in lv.mats){ var mm=lv.mats[k];
      var op = (k==="pool") ? (on?POOLO*(ISO?.15:1):POOLO*.15)
             : on ? (k==="glassRail"?(DUSK?.26:.34)
                   :(k==="glass"?(NIGHT?.14:(DUSK?.28:.66)):1)) : .12;
      setOp(mm,op,ALWAYS_T[k]);
      if(k==="slit") mm.emissiveIntensity = on?2.2*NGL*EF:.15;
      if(k==="glow") mm.emissiveIntensity = on?1.9*NGL*EF:.1;
      if(k==="glowS")mm.emissiveIntensity = on?.62*NGL*EF:.05;
      if(k==="tail") mm.emissiveIntensity = on?.9*NGL:.1;
      if(k==="led")  mm.emissiveIntensity = on?1.45*NGL*EF:.12; }
  }
  function showAll(){
    if(post.aoDirty) post.aoDirty();
    L.forEach(function(lv){ fade(lv,true); lv.group.visible=true; });
    shell.forEach(function(o){ setOp(o.material,1); o.visible=true; });
  }
  (function(){
    var btn=document.getElementById("btnFull"); if(!btn) return;
    if(!(vp.requestFullscreen||vp.webkitRequestFullscreen)){ btn.hidden=true; return; }
    function isFull(){ return !!(document.fullscreenElement||document.webkitFullscreenElement); }
    btn.addEventListener("click",function(){
      if(isFull()){ (document.exitFullscreen||document.webkitExitFullscreen).call(document); }
      else { var r=vp.requestFullscreen||vp.webkitRequestFullscreen; if(r) r.call(vp); }
    });
    function sync(){ var f=isFull(); btn.textContent=f?"Exit fullscreen":"Fullscreen";
      btn.classList.toggle("is-on",f); resize(); }
    document.addEventListener("fullscreenchange",sync);
    document.addEventListener("webkitfullscreenchange",sync);
  })();
  var post={on:false}, composer=null, AOS=.5;
  (function(){
    if(!(THREE.EffectComposer&&THREE.RenderPass&&THREE.SAOPass&&THREE.UnrealBloomPass&&THREE.ShaderPass)) return;
    var sz=renderer.getSize(new THREE.Vector2()), pr=renderer.getPixelRatio();
    var rt=new THREE.WebGLRenderTarget(sz.x*pr,sz.y*pr,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,
             format:THREE.RGBAFormat,type:THREE.HalfFloatType,samples:QP.msaa});
    composer=new THREE.EffectComposer(renderer,rt);
    composer.addPass(new THREE.RenderPass(scene,camera));
    var AOENG=(location.search.match(/[?&]aoe=(sao|gtao|off)/)||[])[1] || "sao";
    if(AOENG==="gtao" && !THREE.GTAOPass) AOENG="sao";
    window.__aoe=AOENG;
    var aoDepth=null;
    if(AOENG==="gtao"){
      aoDepth=new THREE.DepthTexture(Math.max(1,Math.round(sz.x*pr)),Math.max(1,Math.round(sz.y*pr)));
      aoDepth.type=THREE.UnsignedIntType;
      aoDepth.minFilter=aoDepth.magFilter=THREE.NearestFilter;
      composer.renderTarget1.depthBuffer=composer.renderTarget2.depthBuffer=true;
      composer.renderTarget1.depthTexture=aoDepth;
      composer.renderTarget2.depthTexture=aoDepth;
    }
    var AOI=.030, aoq=(location.search.match(/[?&]ao=([0-9.]+)/)||[])[1];
    if(aoq!==undefined && isFinite(parseFloat(aoq))) AOI=parseFloat(aoq);
    var sao;
    if(AOENG==="gtao"){
      sao=new THREE.GTAOPass(scene,camera,Math.round(sz.x*pr*AOS),Math.round(sz.y*pr*AOS));
      sao.setGBuffer(aoDepth);
      sao.output=THREE.GTAOPass.OUTPUT.Default;
      sao.updateGtaoMaterial({radius:3.2,distanceExponent:1.6,thickness:2.2,scale:1,
                              samples:16,screenSpaceRadius:false,distanceFallOff:1});
      sao.updatePdMaterial({lumaPhi:8,depthPhi:2.2,normalPhi:3.2,radius:6,radiusExponent:1,rings:2,samples:12});
      sao.blendIntensity=Math.min(1.4,AOI*13.5);
      sao.params={saoIntensity:AOI};
    } else if(AOENG==="sao"){
      sao=new THREE.SAOPass(scene,camera);
      sao.params.output=THREE.SAOPass.OUTPUT.Default;
      sao.params.saoBias=.45; sao.params.saoIntensity=AOI; sao.params.saoScale=25; sao.params.saoKernelRadius=12;
      sao.params.saoMinResolution=0; sao.params.saoBlur=true; sao.params.saoBlurRadius=4; sao.params.saoBlurStdDev=2;
      sao.params.saoBlurDepthCutoff=.003;
      var saoRender=sao.render, aoHide=[];
      function aoCollect(o){ if(!(o.isMesh||o.isPoints||o.isSprite)||o===skyDome) return; var mm=Array.isArray(o.material)?o.material[0]:o.material;
        if(mm&&(mm.opacity<.2||(mm.transparent&&mm.depthWrite===false)||mm.colorWrite===false)) aoHide.push(o); }
      sao.render=function(){
        if(AOHOLD) return saoRender.apply(sao,arguments);
        aoHide.length=0; scene.traverseVisible(aoCollect);
        for(var i=0;i<aoHide.length;i++) aoHide[i].visible=false; skyDome.visible=false;
        try{ saoRender.apply(sao,arguments); }
        finally{ skyDome.visible=true; for(i=0;i<aoHide.length;i++) aoHide[i].visible=true; } };
    } else {
      sao={enabled:false,setSize:function(){},render:function(){},params:{saoIntensity:0}};
    }
    var AOHOLD=false, AOALT=false, aoKey=null, aoForce=3;
    function aoDirty(){ aoForce=3; }
    post.aoDirty=aoDirty;
    if(AOENG!=="off"){
      var holdRT = (AOENG==="gtao") ? [sao.gtaoRenderTarget,sao.pdRenderTarget]
                                    : [sao.normalRenderTarget,sao.saoRenderTarget,sao.blurIntermediateRenderTarget];
      var aoRP=sao._renderPass, aoRO=sao._renderOverride;
      sao._renderPass=function(r2,mat,target,cc,ca){
        if(AOHOLD&&holdRT.indexOf(target)>=0) return;
        return aoRP.call(this,r2,mat,target,cc,ca); };
      if(aoRO) sao._renderOverride=function(r2,mat,target,cc,ca){
        if(AOHOLD) return;
        return aoRO.call(this,r2,mat,target,cc,ca); };
      var aoRender=sao.render;
      sao.render=function(){
        var k=camera.position.x+","+camera.position.y+","+camera.position.z+","+
              controls.target.x+","+controls.target.y+","+controls.target.z+","+camera.aspect;
        if(aoForce>0){ AOHOLD=false; aoForce--; AOALT=false; }
        else if(k===aoKey){ AOHOLD=true; }
        else { AOHOLD=AOALT; AOALT=!AOALT; }
        if(!AOHOLD) aoKey=k;
        window.__aohold=AOHOLD;
        return aoRender.apply(sao,arguments); };
    }
    sao.enabled=QP.sao;
    composer.addPass(sao);
    var BLT=DUSK?1.0:1.6, blq=(location.search.match(/[?&]bloom=([0-9.]+)/)||[])[1];
    if(blq!==undefined&&isFinite(parseFloat(blq))) BLT=parseFloat(blq);
    var BLCSS=.62;
    function BLF(){ return Math.min(1,BLCSS/Math.max(.5,renderer.getPixelRatio())); }
    var bloom=new THREE.UnrealBloomPass(new THREE.Vector2(Math.round(sz.x*BLF()),Math.round(sz.y*BLF())),.34,.58,BLT);
    (function(){ var bset=bloom.setSize.bind(bloom);
      bloom.setSize=function(w,h){ var f=BLF(); bset(Math.max(2,Math.round(w*f)),Math.max(2,Math.round(h*f))); }; })();
    composer.addPass(bloom);
    var OUT=!!THREE.OutputPass; if(OUT) composer.addPass(new THREE.OutputPass());
    var gradeShader={
      uniforms:{tDiffuse:{value:null},uEnc:{value:OUT?0:1},uVig:{value:.17},uSat:{value:1.02},uCon:{value:.62},uBlk:{value:.013},uGrain:{value:.020},uCA:{value:.0016}},
      vertexShader:"varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader:[
        "uniform sampler2D tDiffuse; uniform float uEnc,uVig,uSat,uCon,uBlk,uGrain,uCA; varying vec2 vUv;",
        "vec3 toSRGB(vec3 c){ return mix(c*12.92, 1.055*pow(c,vec3(0.41666))-0.055, step(vec3(0.0031308),c)); }",
        "void main(){",
        "  vec2 dc=vUv-0.5;",
        "  vec3 raw=vec3(texture2D(tDiffuse,vUv+dc*uCA).r,",
        "               texture2D(tDiffuse,vUv).g,",
        "               texture2D(tDiffuse,vUv-dc*uCA).b);",
        "  vec3 lin=clamp(raw,0.0,1.0);",
        "  vec3 c=mix(lin,toSRGB(lin),uEnc);",
        "  float l=dot(c,vec3(0.2126,0.7152,0.0722));",
        "  c=max(vec3(0.0),c-uBlk)/(1.0-uBlk);",
        "  vec3 s=c*c*(3.0-2.0*c); c=mix(c,s,uCon);",
        "  c+=vec3(0.010,0.004,-0.012)*smoothstep(0.55,1.0,l)*0.8;",
        "  c+=vec3(-0.006,0.000,0.012)*(1.0-smoothstep(0.0,0.45,l));",
        "  float g=dot(c,vec3(0.2126,0.7152,0.0722)); c=mix(vec3(g),c,uSat);",
        "  float v=smoothstep(0.35,0.95,length(dc)*1.25); c*=1.0-uVig*v;",
        "  vec3 hp=fract(vec3(vUv.xyx)*0.1031); hp+=dot(hp,hp.yzx+33.33);",
        "  float gn=fract((hp.x+hp.y)*hp.z)-0.5;",
        "  c+=gn*uGrain*(1.0-0.65*smoothstep(0.55,1.0,dot(c,vec3(0.2126,0.7152,0.0722))));",
        "  gl_FragColor=vec4(clamp(c,0.0,1.0),1.0);",
        "}"].join("\n")};
    var grade=new THREE.ShaderPass(gradeShader);
    composer.addPass(grade);
    composer.setPixelRatio(pr); composer.setSize(sz.x,sz.y); sao.setSize(Math.round(sz.x*pr*AOS),Math.round(sz.y*pr*AOS));
    post={on:true,composer:composer,sao:sao,bloom:bloom,grade:grade,renderer:renderer,aoDirty:aoDirty,sky:function(){return skyDome;}};
  })();
  function applyPost(){
    var on=!!(post.on&&composer); skyDome.material.uniforms.uInv.value=on?1:0;
    scene.fog.color.setHex(FOGC);
  }
  post.apply=applyPost;
  window.__m=window.__m||{}; window.__m.post=post;
  function resize(){ var w=vp.clientWidth,h=vp.clientHeight; renderer.setSize(w,h,false); if(composer){ composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w,h); post.sao.setSize(Math.round(w*renderer.getPixelRatio()*AOS),Math.round(h*renderer.getPixelRatio()*AOS)); if(post.aoDirty) post.aoDirty(); } camera.aspect=w/h; camera.updateProjectionMatrix(); }
  if(window.ResizeObserver) new ResizeObserver(resize).observe(vp); else window.addEventListener("resize",resize);
  var CTXG, CTXM, CTXF;
  function ctxFade(d){
    if(CTXG===undefined){
      CTXG=scene.getObjectByName("siteContext")||null; CTXM=[];
      if(CTXG) CTXG.traverse(function(o){ if(!o.material) return;
        (Array.isArray(o.material)?o.material:[o.material]).forEach(function(mt){
          if(mt&&CTXM.indexOf(mt)<0){ mt.transparent=true; mt.needsUpdate=true; CTXM.push(mt); } }); });
    }
    if(!CTXG) return;
    var f=(190-d)/90; f=f<0?0:(f>1?1:f); f=f*f*(3-2*f);
    if(CTXF===undefined||Math.abs(f-CTXF)>.06){ CTXF=f; markShadows(2); }
    CTXG.visible=f>0.004;
    for(var i=0;i<CTXM.length;i++) setOp(CTXM[i],f);
  }
  var QSTEP=0, qFrames=[], qT0=0;
  function stepDown(){
    if(QSTEP>=2) return false;
    QSTEP++;
    if(QSTEP===1 && renderer.getPixelRatio()>1.001){
      renderer.setPixelRatio(1.0); resize();
    } else {
      QSTEP=2;
      var sp=post.sao; if(sp) sp.enabled=false;
      if(sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map=null; }
      sun.shadow.mapSize.set(1024,1024); markShadows(3);
    }
    window.__qstep=QSTEP; qFrames.length=0; qT0=0;
    return true;
  }
  window.__step=stepDown;
  var QREADY=0;
  function qWatch(now,dt){
    if(!QREADY){ QREADY=now+1200; return; }
    if(now<QREADY||document.hidden) return;
    if(dt>0&&dt<500) qFrames.push(dt);
    if(qFrames.length<45) return;
    qFrames.sort(function(a,b){return a-b;});
    var med=qFrames[Math.floor(qFrames.length*0.5)];
    if(med>34 && stepDown()) { QREADY=0; return; }
    qFrames.length=0;
  }
  var HUD=null, hudN=0, hudT=0, hudWorst=0;
  if(/[?&]fps\b/.test(location.search)){
    HUD=document.createElement("div");
    HUD.style.cssText="position:absolute;left:8px;top:8px;z-index:40;font:11px/1.45 ui-monospace,Menlo,monospace;"+
      "background:rgba(10,10,12,.82);color:#e8e4da;padding:6px 9px;border:1px solid rgba(255,255,255,.14);"+
      "border-radius:4px;white-space:pre;pointer-events:none";
    (vp||document.body).appendChild(HUD);
  }
  function hud(now){
    if(!HUD) return;
    hudN++;
    if(!hudT) hudT=now;
    var d=now-hudT;
    if(d>=500){
      var fps=1000*hudN/d, ms=d/hudN;
      if(fps>0&&(hudWorst===0||fps<hudWorst)) hudWorst=fps;
      HUD.textContent="fps "+fps.toFixed(1)+"   "+ms.toFixed(1)+" ms\n"+
        "worst "+hudWorst.toFixed(1)+"\n"+
        "dpr "+renderer.getPixelRatio()+"  "+renderer.domElement.width+"x"+renderer.domElement.height+"\n"+
        "post "+(post.on?"on":"off")+"  env "+(window.__hdri?"hdri":"baked");
      hudN=0; hudT=now;
    }
  }
  var PLALL=[], PLN=0, PLT=0;
  var PLV=new THREE.Vector3(), PLFR=new THREE.Frustum(), PLM=new THREE.Matrix4(), PLSP=new THREE.Sphere();
  function shown(o){ while(o){ if(!o.visible && !o.isPointLight) return false; o=o.parent; } return true; }
  function collectLights(){
    PLALL.length=0;
    scene.traverse(function(o){ if(o.isPointLight) PLALL.push(o); });
    PLN=Math.max(0,Math.min(QP.pl,PLALL.length));
    window.__pl={total:PLALL.length,live:PLN};
  }
  function cullLights(force){
    var n=PLALL.length; if(!n) return;
    var now=performance.now();
    if(!force && now-PLT<140) return;
    PLT=now;
    camera.updateMatrixWorld();
    PLM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    PLFR.setFromProjectionMatrix(PLM);
    var i,l,sc2=[];
    for(i=0;i<n;i++){ l=PLALL[i];
      l.getWorldPosition(PLV);
      var s;
      if(!shown(l.parent)) s=-1;
      else {
        PLSP.center.copy(PLV); PLSP.radius=l.distance||26;
        s = (PLFR.intersectsSphere(PLSP)?1e6:0)
          + (l.intensity>.05?1e4:0)
          + 1000/(1+PLV.distanceTo(camera.position))
          + (l.visible?150:0);
      }
      sc2.push([s,i]);
    }
    sc2.sort(function(a,b){ return b[0]-a[0]; });
    for(i=0;i<n;i++) PLALL[sc2[i][1]].visible = (i<PLN && sc2[i][0]>=0);
  }
  var RLIVE=0, RLAST=0, qLast=0, ONSCREEN=true;
  var COARSE=!!(window.matchMedia&&matchMedia("(pointer:coarse)").matches);
  if(window.IntersectionObserver) new IntersectionObserver(function(es){
    ONSCREEN=es[es.length-1].isIntersecting; if(ONSCREEN) wake(800); }).observe(vp);
  function wake(ms){ RLIVE=performance.now()+(ms||800); }
  controls.addEventListener("change",function(){ wake(800); });
  document.addEventListener("visibilitychange",function(){ if(!document.hidden) wake(1200); });
  ["focus","resize"].forEach(function(e){ window.addEventListener(e,function(){ wake(1200); }); });
  ["pointerdown","pointerup","wheel","keydown","click","touchstart"].forEach(function(e){
    window.addEventListener(e,function(){ wake(1000); },{passive:true}); });
  function loop(now){
    requestAnimationFrame(loop);
    if(document.hidden||!ONSCREEN) return;
    if(!(shadowDirty>0||HUD||now<RLIVE)){
      if(now-RLAST<((COARSE&&now-RLIVE>6000)?1000:100)) return;
    }
    RLAST=now;
    controls.update(); skyDome.position.copy(camera.position);
    ctxFade(camera.position.distanceTo(controls.target)); applyPost(); cullLights();
    if(shadowDirty>0){ renderer.shadowMap.needsUpdate=true; shadowDirty--; }
    hud(now); if(post.on) composer.render(); else renderer.render(scene,camera);
    qWatch(now, qLast?now-qLast:0); qLast=now;
  }
  wake(2500);
  mark("post + ui ready");
  resize(); camera.position.set(-96,74,166); controls.target.set(-4,TOP*.44,2);
  if(camera.aspect<1) camera.position.sub(controls.target).multiplyScalar(1.28).add(controls.target);
  loading.style.display="none";
  showAll();
  mark("scene built");
  window.__opaque = normaliseTransparency(scene);
  mark("transparency normalised");
  (function(){
    var keep=new Set();
    shell.forEach(function(o){ o.userData.shell=1; });
    var freedMats=dedupeMaterials(shell);
    var tot={before:0,after:0,merged:0};
    L.forEach(function(lv){ if(!lv||!lv.group) return;
      var r=batchGroup(lv.group,keep);
      tot.before+=r.before; tot.after+=r.after; tot.merged+=r.merged; });
    var cg=scene.getObjectByName("siteContext");
    if(cg){ var r2=batchGroup(cg,keep); tot.before+=r2.before; tot.after+=r2.after; tot.merged+=r2.merged; }
    (function(){
      var lk=new Set(keep);
      L.forEach(function(lv){ if(lv&&lv.group) lv.group.traverse(function(o){ if(o.isMesh) lk.add(o); }); });
      var r3=batchGroup(building,lk);
      tot.before+=r3.before; tot.after+=r3.after; tot.merged+=r3.merged;
    })();
    shell.length=0;
    scene.traverse(function(o){ if(o.isMesh&&o.userData&&o.userData.shell) shell.push(o); });
    tot.shell=shell.length; tot.matsFreed=freedMats;
    window.__batch=tot;
  })();
  mark("geometry batched");
  collectLights(); cullLights(true);
  mark("lights budgeted");
  markShadows(4);
  mark("first frame queued");
  requestAnimationFrame(function(n){ mark("first frame drawn");
    if(/[?&]perf\b/.test(location.search)) console.table(TMARK);
    loop(n); });
})();
