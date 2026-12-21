// v127: fondali del campo Vulcano, disegnati al momento (nessuna immagine da scaricare): uno a caso a ogni partita
// A = eruzione col cielo rosso, B = notte di tempesta coi fulmini, D = grande vulcano innevato tipo Etna
import * as THREE from 'three';
export const VOLCANO_KINDS = ['A', 'B', 'D'];
export const VOLCANO_SKY = { A: [0x240a12, 0x7a2216, 0xd8541c], B: [0x040308, 0x140c16, 0x4a1410], D: [0x4a4a60, 0xa88a88, 0xe2b48c] };
export function volcanoCanvas(kind, px = 4096) { const W=1885,H=170,cv=document.createElement('canvas');cv.width=px;cv.height=px*3/16;const c=cv.getContext('2d');c.scale(cv.width/W,cv.height/H);
 let sd={A:7,B:21,D:51}[kind];const r=()=>((sd=(sd*16807)%2147483647)/2147483647);const Y=h=>H-10-h; // h = metri da terra
 const P={A:{far:'#4a1c1e',mid:'#33120f',near:'#1c0a0a',lit:'#7a2a1c',sm1:[255,120,50],sm2:[70,40,44]},B:{far:'#16121c',mid:'#0f0b12',near:'#080608',lit:'#2c1a22',sm1:[210,60,30],sm2:[34,30,42]},D:{far:'#6d6a78',mid:'#4a4650',near:'#2e2a2e',lit:'#8a7f86',sm1:[235,170,130],sm2:[120,112,120]}}[kind];
 const ridge=(col,b,a,fs,jag=0)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,H);const ph=fs.map(()=>r()*7),N=700;const jn=Array.from({length:N},()=>r()*jag);for(let i=0;i<=N;i++){let h=b;fs.forEach((f,k)=>h+=Math.sin(i/N*Math.PI*2*f+ph[k])*a/(k+1));c.lineTo(i/N*W,Y(Math.max(0,h+jn[i%N])));}c.lineTo(W,H);c.fill();};
 const wrap=(cx,hw,fn)=>{for(const o of [-W,0,W])if(cx+o+hw>0&&cx+o-hw<W){c.save();c.translate(cx+o,0);const s=sd;fn();if(o!==[-W,0,W].filter(q=>cx+q+hw>0&&cx+q-hw<W).pop())sd=s;c.restore();}};
 const blob=(x,y,R,col,a)=>{const g=c.createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(.5,`rgba(${col},${a*.55})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-R,y-R,2*R,2*R);};
 const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',');
 cv.craters=[]; const volcano=(cx,hw,h,cr,o={})=>{ cv.craters.push({ u: cx/W, h, cr, erupt: !!o.erupt, lean: o.lean||14 }); wrap(cx,hw*1.6+80,()=>{const prof=t=>h*Math.pow(1-t,1.75)*(1)+0; // t 0 cratere .. 1 base
  const lean=o.lean||14; const S=(sg,n=46)=>Array.from({length:n+1},(_,i)=>{const t=i/n;return [sg*(cr+(hw-cr)*t),Y(prof(t)+(i&&i<n?(r()-.5)*h*.035:0))]});
  // pennacchio di fumo
  if(o.smoke!==0){const n=o.smoke||46;for(let i=n;i>=0;i--){const t=i/n,x=Math.pow(t,1.35)*lean*5+(r()-.5)*(8+t*34),y=Y(h+2+t*(o.sh||70))+(r()-.5)*6;blob(x,y,7+t*30,mix(P.sm1,P.sm2,Math.min(1,t*2.1)),.5-.22*t);}}
  if(o.glow!==0){c.globalCompositeOperation='lighter';blob(0,Y(h+3),cr*5.5,'255,90,20',.75);blob(0,Y(h+1),cr*2.2,'255,200,90',.8);c.globalCompositeOperation='source-over';}
  const Lp=S(-1).reverse(),Rp=S(1);c.beginPath();c.moveTo(...Lp[0]);Lp.forEach(p=>c.lineTo(...p));for(let i=1;i<6;i++)c.lineTo(-cr+2*cr*i/6,Y(h-1.6-r()*2.2));Rp.forEach(p=>c.lineTo(...p));c.lineTo(hw,H);c.lineTo(-hw,H);c.closePath();
  const g=c.createLinearGradient(-hw*.6,0,hw*.6,0);g.addColorStop(0,o.col||P.mid);g.addColorStop(.42,P.lit);g.addColorStop(.6,o.col||P.mid);g.addColorStop(1,P.near);c.fillStyle=g;c.fill();c.save();c.clip();
  for(let i=0;i<70;i++){const a=(r()-.5)*2,x0=a*cr;c.strokeStyle=i%2?'rgba(0,0,0,.22)':'rgba(255,190,150,.07)';c.lineWidth=.8+r()*2.2;c.beginPath();c.moveTo(x0,Y(h));for(let k=1;k<=8;k++){const t=k/8;c.lineTo(a*(cr+(hw-cr)*t*.95)+(r()-.5)*5,Y(prof(t*.95)));}c.stroke();}
  if(o.snow){c.beginPath();c.moveTo(-cr-30,Y(h*.62));for(let i=0;i<=26;i++)c.lineTo(-hw*.4+hw*.8*i/26,Y(h*(.66+(i%2?.12:0)+r()*.05)));c.lineTo(hw,Y(h+20));c.lineTo(-hw,Y(h+20));c.fillStyle='rgba(235,232,240,.72)';c.fill();}
  // colate
  for(let s=0;s<(o.lava??3);s++){const a=o.dirs?o.dirs[s]:(r()-.5)*1.5,end=.35+r()*.6,pt=[];let w=0;for(let k=0;k<=22;k++){const t=k/22*end;w+=(r()-.5)*2.6;pt.push([a*(cr+(hw-cr)*t)*(k?1:.7)+w*Math.min(1,k/4),Y(prof(t)*.995-(1-Math.abs(a))*0)]);}
   c.lineJoin=c.lineCap='round';c.globalCompositeOperation='lighter';for(const [lw,co] of [[13,'rgba(255,50,0,.13)'],[7,'rgba(255,70,5,.28)']]){c.strokeStyle=co;c.lineWidth=lw;c.beginPath();pt.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();}
   c.globalCompositeOperation='source-over';for(const [lw,co] of [[3.2,'#ff4a08'],[1.7,'#ff9a1e'],[.7,'#fff0a0']]){c.strokeStyle=co;for(let i=1;i<pt.length;i++){c.lineWidth=lw*(1.15-.55*i/pt.length);c.beginPath();c.moveTo(...pt[i-1]);c.lineTo(...pt[i]);c.stroke();}}}
  c.restore();
  if(o.erupt){c.globalCompositeOperation='lighter';for(let i=0;i<95;i++){const v=.4+r()*.6,a=(r()-.5)*1.15,T=r()*1.25,x=Math.sin(a)*v*34*T,y=h+(Math.cos(a)*v*52*T-26*T*T);if(y<h*.55)continue;blob(x,Y(y),.9+r()*1.9,r()<.4?'255,230,140':'255,110,20',.95);}for(let i=0;i<16;i++)blob((r()-.5)*cr*1.3,Y(h+i*2.3),6.5-i*.25,i<7?'255,220,120':'255,120,30',.55);c.globalCompositeOperation='source-over';}}); };
 const low=(a,col='255,80,20')=>{c.globalCompositeOperation='lighter';const g=c.createLinearGradient(0,Y(34),0,Y(0));g.addColorStop(0,`rgba(${col},0)`);g.addColorStop(1,`rgba(${col},${a})`);c.fillStyle=g;c.fillRect(0,Y(34),W,60);c.globalCompositeOperation='source-over';};
 const embers=n=>{c.globalCompositeOperation='lighter';for(let i=0;i<n;i++)blob(r()*W,Y(10+r()*110),.4+r()*.9,'255,150,50',.8);c.globalCompositeOperation='source-over';};
 const U=u=>u*W;
 if(kind==='A'){ridge(P.far,20,7,[3,7,13],3);volcano(U(.6),130,60,9,{lava:3,col:P.far});volcano(U(.9),120,54,8,{lava:2,col:P.far});volcano(U(.25),140,62,9,{lava:3});volcano(U(.75),185,88,13,{lava:5,erupt:1,dirs:[-.7,-.3,.05,.4,.8],sh:62});volcano(U(.03),150,70,11,{lava:4,erupt:1});volcano(U(.47),160,74,11,{lava:4,erupt:1,lean:-14});low(.4);ridge(P.near,13,4,[5,11,23],3);embers(260);}
 if(kind==='B'){for(let i=0;i<150;i++)blob(r()*W,Y(85+r()*70),26+r()*34,r()<.3?'70,34,40':'30,27,38',.4);ridge(P.far,24,9,[4,9,17],8);volcano(U(.72),200,92,15,{lava:4,dirs:[-.6,-.1,.35,.75],lean:22,sh:60});volcano(U(.98),165,74,11,{lava:3,lean:-16});volcano(U(.48),170,78,12,{lava:3});volcano(U(.24),150,66,10,{lava:3});cv.bolts=[[.735,150,95],[.80,140,52],[.03,138,60],[.52,146,70],[.45,138,40]];low(.5,'255,50,10');ridge(P.near,15,4,[5,12,29],7);embers(200);}
 if(kind==='D'){ridge('#8a8694',17,6,[3,8,14],1);volcano(U(.75),330,104,13,{lava:2,dirs:[.12,-.3],snow:1,lean:26,smoke:60,sh:48});volcano(U(.02),210,66,10,{lava:1,smoke:30});volcano(U(.47),210,66,10,{lava:1,smoke:30});volcano(U(.25),200,60,10,{lava:1,smoke:26});ridge(P.near,13,4,[4,10,22],2);low(.12);}
 { const g=c.createLinearGradient(0,0,0,34);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(1,'rgba(0,0,0,0)');c.globalCompositeOperation='destination-out';c.fillStyle=g;c.fillRect(0,0,W,34);c.globalCompositeOperation='source-over'; } // sfuma in alto nel cielo
 return cv; }

// v127: fondali animati, leggeri: lava che pulsa (nel colore del fondale), lapilli, fumo e fulmini
const softTex = (() => { let t = null; return () => { if (t) return t; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return (t = new THREE.CanvasTexture(cv)); }; })();
function boltTex() { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const c = cv.getContext('2d'); c.lineJoin = c.lineCap = 'round';
  const go = (x, y, end, w, sub) => { const P = [[x, y]]; while (y < end) { x = Math.max(12, Math.min(116, x + (Math.random() - 0.5) * 26)); y += 8 + Math.random() * 14; P.push([x, y]); if (sub && Math.random() < 0.22) go(x, y, Math.min(250, y + 60), w * 0.5, false); }
    for (const [lw, col] of [[w * 7, 'rgba(140,120,255,.18)'], [w * 3, 'rgba(180,165,255,.45)'], [w, '#fbf8ff']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); P.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.stroke(); } };
  go(64, 4, 246, 2.4, true); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function volcanoMaterial() { const m = new THREE.MeshBasicMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false }); m.userData.t = { value: 0 }; m.userData.fl = { value: 0 };
  m.onBeforeCompile = s => { s.uniforms.uT = m.userData.t; s.uniforms.uFl = m.userData.fl; s.fragmentShader = 'uniform float uT; uniform float uFl;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  { float lv = smoothstep(0.35, 0.75, diffuseColor.r - diffuseColor.b * 1.3) * smoothstep(0.985, 1.0, diffuseColor.a); float w = 0.5 + 0.5 * sin(vMapUv.y * 34.0 + uT * 2.2 + sin(vMapUv.x * 120.0) * 1.6); diffuseColor.rgb *= 1.0 + lv * (w * 0.55 - 0.22 + 0.12 * sin(uT * 1.7)); diffuseColor.rgb += uFl * vec3(0.022, 0.020, 0.045); }`); }; return m; }
export function volcanoFx(cv, kind) { // cv: il fondale appena disegnato, con crateri e punti dei fulmini
  const gr = new THREE.Group(), RD = 294, at = (u, y, r = RD) => [Math.sin(u * Math.PI * 2) * r, y, Math.cos(u * Math.PI * 2) * r], M = 1885 / (2 * Math.PI * 300);
  const er = cv.craters.filter(k => k.erupt), parts = []; const col = new THREE.Color(kind === 'D' ? 0xb8a8ac : kind === 'B' ? 0x5a4450 : 0x7a4238);
  const big = cv.craters.filter(k => k.h > 58), smoke = [];
  for (const k of big) for (let i = 0; i < 6; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: col, transparent: true, depthWrite: false, fog: false, opacity: 0 })); sp.renderOrder = -7; gr.add(sp); smoke.push({ sp, k, ph: i / 6 }); }
  let pts = null; if (er.length || kind !== 'A') { const src = er.length ? er : cv.craters.slice(-1).concat(big).slice(0, 2), n = 46 * src.length, pos = new Float32Array(n * 3).fill(-999), c3 = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) parts.push({ k: src[i % src.length], t: Math.random() * 2.4, T: 0 });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(c3, 3));
    pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 4.2, map: softTex(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); pts.frustumCulled = false; pts.renderOrder = -6; gr.add(pts); }
  const bolts = (cv.bolts || []).map(([u, a, b]) => { const h = a - b, m = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.6, h), new THREE.MeshBasicMaterial({ map: boltTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, opacity: 0 })); m.position.set(...at(u, (a + b) / 2)); m.lookAt(0, (a + b) / 2, 0); m.renderOrder = -6; gr.add(m); return m; });
  let T = 0, next = 1.5, bt = 9, bi = 0; const pw = kind === 'A' ? 1 : 0.55;
  return { gr, dispose() { gr.traverse(o => { if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.material) { if (o.material.map && o.material.map !== softTex()) o.material.map.dispose(); o.material.dispose(); } }); },
    tick(dt, mat) { T += dt; mat.userData.t.value = T; if (!bolts.length) mat.userData.fl.value = 0;
      for (const s of smoke) { const t = (T / 14 + s.ph) % 1, sz = 12 + t * 46; s.sp.position.set(...at(s.k.u + (s.k.lean * 4.2 * t ** 1.3) / 1885, s.k.h + 6 + t * 58, RD - 1)); s.sp.scale.set(sz, sz * 0.8, 1); s.sp.material.opacity = Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.34; }
      if (pts) { const p = pts.geometry.attributes.position, c = pts.geometry.attributes.color; parts.forEach((q, i) => { q.t += dt; if (q.t > q.T) { q.t = 0; q.T = 1.4 + Math.random() * 1.3; const a = (Math.random() - 0.5) * 1.1, v = (17 + Math.random() * 17) * pw; q.vx = Math.sin(a) * v * 0.8; q.vy = Math.cos(a) * v; }
          const y = q.k.h + 2 + q.vy * q.t - 11 * q.t * q.t, f = Math.max(0, 1 - q.t / q.T), xyz = at(q.k.u + q.vx * q.t / 1885, y); p.setXYZ(i, ...xyz); c.setXYZ(i, f, f * (0.25 + 0.55 * f), f * f * 0.35); }); p.needsUpdate = c.needsUpdate = true; }
      if (bolts.length) { bt += dt; if ((next -= dt) <= 0) { next = 2.2 + Math.random() * 5; bt = 0; bi = Math.floor(Math.random() * bolts.length); bolts[bi].scale.x = Math.random() < 0.5 ? -1 : 1; }
        const on = bt < 0.4 ? (bt < 0.09 ? 1 : bt < 0.15 ? 0.15 : bt < 0.24 ? 0.9 : Math.max(0, 1 - (bt - 0.24) / 0.16) * 0.7) : 0; bolts.forEach((m, i) => { m.material.opacity = i === bi ? on : 0; m.visible = i === bi && on > 0; }); mat.userData.fl.value = on; } } };
}
