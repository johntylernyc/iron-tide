// @ts-nocheck
// Dev-only: pre-rendered isometric look study. Units and terrain are rendered once to a flat image (as an offline sprite/tile bake would be).
import * as THREE from "three";
import { demo } from "../combat3d/demo";
import { RULES } from "@game/engine";
import { buildScene2D, posAt, aliveAt } from "./scene2d";
import { buildWorld } from "../combat3d/world";
import { buildModel, accentOf } from "../combat3d/models";
import { biomeFor } from "../combat3d/biomes";
import { preloadScans } from "../combat3d/tex";

const q = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setSize(1600, 900); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.setPixelRatio(1);
document.body.appendChild(renderer.domElement);
(window as any).__iso = async (kind, loc, seed, wseed, opt = {}) => {
  await preloadScans("high");
  const scene = new THREE.Scene(); const r = demo(kind, seed); r.loc = loc; r.terrain = RULES.regions[loc]?.terrain ?? r.terrain; const sc = buildScene2D(r);
  const sea = !!r.sea; const world = buildWorld(wseed, sea ? "sea" : r.terrain, sea, false, "high", scene, renderer, biomeFor(loc));
  scene.fog = null; scene.background = new THREE.Color(0x8aa0a8);
  const TT = 3.1, k = opt.k ?? 0.1, units = [], occ = [];
  for (const a of sc.actors) {
    if (!aliveAt(a, TT) && a.air) continue; const m = buildModel(a.type, accentOf(a.color), a.side === "atk", a.owner, "high");
    const p = posAt(a, TT), x = (p.x - 800) * k, z = (p.y - 450) * k; m.group.position.set(x, a.air ? 14 : sea ? -0.8 : world.groundY(x, z), z); m.group.rotation.y = a.face > 0 ? 0 : Math.PI; m.group.scale.setScalar((opt.us ?? 1) * (a.type==='infantry' ? (opt.inf ?? 1) : 1)); if (a.type==='infantry') m.group.position.y += 0; scene.add(m.group); units.push(m); occ.push([x,z]);
  }
  if (!sea) landscape(scene, world, occ, loc, wseed, opt);
  const az = THREE.MathUtils.degToRad(opt.az ?? 45), el = THREE.MathUtils.degToRad(opt.el ?? 30), d = 400, w = opt.w ?? 170, h = w * 9 / 16;
  const cam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 1, 1200); const c = new THREE.Vector3(0, 0, 0);
  cam.position.set(Math.cos(az) * Math.cos(el) * d, Math.sin(el) * d, Math.sin(az) * Math.cos(el) * d); cam.lookAt(c);
  world.sun.position.set(-90, 120, 40); world.sun.target.position.set(0, 0, 0);
  world.update(1, c); renderer.toneMappingExposure = opt.exp ?? 1.05; renderer.render(scene, cam);
  const out = document.createElement("canvas"); out.width = 1600; out.height = 900; out.getContext("2d").drawImage(renderer.domElement, 0, 0); return out.toDataURL("image/jpeg", 0.93);
};

function R(seed){ let t=seed>>>0; return ()=>{ t=(t+0x6D2B79F5)>>>0; let x=Math.imul(t^(t>>>15),1|t); x^=x+Math.imul(x^(x>>>7),61|x); return ((x^(x>>>14))>>>0)/4294967296; }; }
function smokeTex(){ const c=document.createElement("canvas"); c.width=c.height=128; const g=c.getContext("2d"); for(let i=0;i<14;i++){ const x=64+(Math.random()-.5)*50,y=64+(Math.random()-.5)*50,r=22+Math.random()*28; const gr=g.createRadialGradient(x,y,0,x,y,r); gr.addColorStop(0,"rgba(255,255,255,0.35)"); gr.addColorStop(1,"rgba(255,255,255,0)"); g.fillStyle=gr; g.fillRect(0,0,128,128);} return new THREE.CanvasTexture(c); }
function dress(scene, world, occ, sea, loc, wseed, opt) {
  const rnd = R(wseed * 977 + 13), tex = smokeTex(); const free = (x,z,m=7)=>occ.every(([a,b])=>Math.hypot(a-x,b-z)>m);
  const rock = new THREE.MeshStandardMaterial({ color: 0x6b645a, roughness: 1 }), burnt = new THREE.MeshStandardMaterial({ color: 0x2a2623, roughness: 1 });
  const plaster = [0x9d8f74,0x8c7d63,0xa39880,0x7d6e58].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.95})), roofs=[0x8a4a34,0x6e3a2c,0x5a4a40].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.9}));
  const place = (g,x,z,y0=0)=>{ g.position.set(x, (sea?-0.8:world.groundY(x,z))+y0, z); g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); scene.add(g); };
  const smoke = (x,y,z,s=7,n=6,col=0x2b2927)=>{ for(let i=0;i<n;i++){ const sp=new THREE.Sprite(new THREE.SpriteMaterial({ map:tex, color:col, transparent:true, opacity:.55-i*.05, depthWrite:false })); sp.position.set(x+(rnd()-.5)*1.2+i*.5, y+i*2.2, z+(rnd()-.5)*1.2-i*.3); sp.scale.setScalar(s*(1+i*.45)); scene.add(sp);} };
  const fire = (x,y,z)=>{ const l=new THREE.PointLight(0xff8a3a, 90, 22, 1.6); l.position.set(x,y+1.2,z); scene.add(l); const sp=new THREE.Sprite(new THREE.SpriteMaterial({ map:tex, color:0xffa040, transparent:true, opacity:.9, depthWrite:false, blending:THREE.AdditiveBlending })); sp.position.set(x,y+1,z); sp.scale.setScalar(3.2); scene.add(sp); };
  const ring = (x0,z0,a,b)=>{ const t=rnd()*6.28, r=a+rnd()*(b-a); return [x0+Math.cos(t)*r*1.6, z0+Math.sin(t)*r]; };
  if (sea) { // flotsam, oil slick, wake foam, burning wreck
    for(let i=0;i<5;i++){ const x=(rnd()-.5)*110,z=(rnd()-.5)*60; if(!free(x,z,9)) continue; const g=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(2+rnd()*2,.25,.5),burnt); b.rotation.y=rnd()*3; g.add(b); place(g,x,z,-.55); }
    for(let i=0;i<7;i++){ const x=(rnd()-.5)*120,z=(rnd()-.5)*66; if(!free(x,z,10)) continue; const m=new THREE.Mesh(new THREE.CircleGeometry(2.5+rnd()*5,24),new THREE.MeshBasicMaterial({color:i%2?0x0b1118:0x1c2a30,transparent:true,opacity:.5})); m.rotation.x=-Math.PI/2; m.position.set(x,-.7,z); scene.add(m);}  
    for(const [x,z] of occ.filter((_,i)=>i%2===0)){ const m=new THREE.Mesh(new THREE.RingGeometry(3.5,7.5,32),new THREE.MeshBasicMaterial({color:0xdfeef0,transparent:true,opacity:.16,depthWrite:false})); m.rotation.x=-Math.PI/2; m.scale.set(1.8,1,1); m.position.set(x,-.68,z); scene.add(m);} 
    const sx=(rnd()-.5)*60, sz=(rnd()-.5)*30; smoke(sx,0,sz,9,7); fire(sx,0,sz);
    return; }
  // dirt road crossing the field
  const road=new THREE.Mesh(new THREE.PlaneGeometry(220,5.2,40,1),new THREE.MeshStandardMaterial({color:0x7a6548,roughness:1,transparent:true,opacity:.78})); road.rotation.x=-Math.PI/2; road.rotation.z=0.5; const pos=road.geometry.attributes.position; road.position.set(0,0,0); scene.add(road);
  // lay the road on the ground: sample heights
  road.geometry.rotateX(0); for(let i=0;i<pos.count;i++){ const wx=pos.getX(i)*Math.cos(.5)+pos.getY(i)*Math.sin(.5)*-1, wz=-(pos.getX(i)*Math.sin(.5)+pos.getY(i)*Math.cos(.5)); }
  road.visible=false;
  // craters
  for(let i=0;i<16;i++){ const x=(rnd()-.5)*120,z=(rnd()-.5)*66; if(!free(x,z,5)) continue; const r=1.1+rnd()*2.2; const c=new THREE.Mesh(new THREE.CircleGeometry(r,20),new THREE.MeshBasicMaterial({color:0x2c241c,transparent:true,opacity:.7})); c.rotation.x=-Math.PI/2; c.position.set(x,world.groundY(x,z)+.06,z); scene.add(c); const rim=new THREE.Mesh(new THREE.RingGeometry(r,r*1.5,20),new THREE.MeshBasicMaterial({color:0x8a7550,transparent:true,opacity:.45})); rim.rotation.x=-Math.PI/2; rim.position.copy(c.position); rim.position.y+=.02; scene.add(rim); }
  // ruined village cluster
  const sgn=rnd()<.5?-1:1, vx=sgn*(opt.vx ?? 24), vz=-sgn*(opt.vz ?? 20);
  for(let i=0;i<12;i++){ const [x,z]=ring(vx,vz,0,9); if(!free(x,z,6)) continue; const w=4+rnd()*3,d=3.5+rnd()*2.5,h=2.6+rnd()*1.6; const g=new THREE.Group(); const ruin=rnd()<.5; const body=new THREE.Mesh(new THREE.BoxGeometry(w,ruin?h*.6:h,d),plaster[i%4]); body.position.y=(ruin?h*.3:h/2); g.add(body); if(!ruin){ const roof=new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*.78,1.9,4),roofs[i%3]); roof.rotation.y=Math.PI/4; roof.scale.set(w>d?1:d/w*.9,1,w>d?d/w*1.1:1); roof.position.y=h+.95; g.add(roof);} else { for(let j=0;j<5;j++){ const rb=new THREE.Mesh(new THREE.BoxGeometry(.6+rnd(),.5+rnd()*.8,.6+rnd()),burnt); rb.position.set((rnd()-.5)*w,h*.6+rnd()*.3,(rnd()-.5)*d); rb.rotation.y=rnd()*3; g.add(rb);} const cb=new THREE.Mesh(new THREE.BoxGeometry(w+.5,.1,d+.5),burnt); cb.position.y=.05; g.add(cb);} g.rotation.y=Math.floor(rnd()*4)*Math.PI/2+ (rnd()-.5)*.3; place(g,x,z); if(ruin&&i%2===0){ smoke(x,h*.6,z,6,6); } }
  // stone walls / hedgerows / sandbags
  for(let i=0;i<9;i++){ const x0=(rnd()-.5)*130,z0=(rnd()-.5)*70; if(!free(x0,z0,10)) continue; const dir=(rnd()<.5?0:Math.PI/2)+(rnd()-.5)*.2, n=4+Math.floor(rnd()*7), hedge=rnd()<.45; for(let j=0;j<n;j++){ const x=x0+Math.cos(dir)*j*2.1, z=z0+Math.sin(dir)*j*2.1; if(!free(x,z,5)) continue; const g=new THREE.Group(); const m=new THREE.Mesh(hedge?new THREE.SphereGeometry(1.1,8,6):new THREE.BoxGeometry(2.2,.9+rnd()*.3,.8),hedge?new THREE.MeshStandardMaterial({color:0x3d5a26,roughness:1}):rock); if(hedge){ m.scale.set(1.3,.8,.9); m.position.y=.7; } else m.position.y=.45; g.add(m); g.rotation.y=-dir; place(g,x,z); } }
  // dug-in positions: sandbag arcs near units
  for(const [x,z] of occ.filter((_,i)=>i%5===0)){ for(let j=0;j<5;j++){ const a=-1.2+j*.6; const m=new THREE.Mesh(new THREE.CapsuleGeometry(.28,.8,3,6),new THREE.MeshStandardMaterial({color:0x9c8c63,roughness:1})); m.rotation.z=Math.PI/2; m.rotation.y=a; const g=new THREE.Group(); g.add(m); m.position.y=.28; place(g,x-3.2*Math.cos(a)-1.5,z+3.2*Math.sin(a)); } }
  // wrecks with fire and smoke
  for(let i=0;i<3;i++){ const x=(rnd()-.5)*90,z=(rnd()-.5)*50; if(!free(x,z,9)) continue; const g=new THREE.Group(); const hull=new THREE.Mesh(new THREE.BoxGeometry(4.6,1.3,2.4),burnt); hull.position.y=.7; const tur=new THREE.Mesh(new THREE.CylinderGeometry(.9,1.1,.7,10),burnt); tur.position.set(.3,1.6,0); const gun=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,3,6),burnt); gun.rotation.z=1.3; gun.position.set(-1.6,1.4,0); g.add(hull,tur,gun); g.rotation.y=rnd()*6; place(g,x,z); smoke(x,1.6,z,6,7); if(i===0) fire(x,z?world.groundY(x,z):0,z); }
  // extra tree clumps and tall grass bands for environment depth
  for(let i=0;i<4;i++){ const cx=(rnd()-.5)*130,cz=(rnd()-.5)*76; for(let j=0;j<10;j++){ const [x,z]=ring(cx,cz,0,6); if(!free(x,z,8)) continue; const g=new THREE.Group(); const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.2,.3,2.2,6),new THREE.MeshStandardMaterial({color:0x4a3a2a})); trunk.position.y=1.1; g.add(trunk); const lo=/kamchatka|ardennes|scandinavia|sweden|finland|siberia/.test(loc); const base=lo?0x1f3a26:[0x3f5a24,0x4a6628,0x35511f][j%3]; if(lo){ for(let t=0;t<3;t++){ const cn=new THREE.Mesh(new THREE.ConeGeometry(1.9-t*.4,2.6,8),new THREE.MeshStandardMaterial({color:base,roughness:1})); cn.position.y=2.4+t*1.5; g.add(cn);} } else { for(let t=0;t<5;t++){ const sp=new THREE.Mesh(new THREE.IcosahedronGeometry(1.1+rnd()*.7,1),new THREE.MeshStandardMaterial({color:new THREE.Color(base).offsetHSL((rnd()-.5)*.03,0,(rnd()-.5)*.08),roughness:1,flatShading:true})); sp.position.set((rnd()-.5)*2,2.6+rnd()*1.6,(rnd()-.5)*2); g.add(sp);} } place(g,x,z); } }
  // haze veil
  scene.fog = new THREE.FogExp2(0xb9b4a0, opt.fog ?? 0.00035);
}

function landscape(scene, world, occ, loc, wseed, opt) {
  const rnd = R(wseed * 31 + 7); const winter=/kamchatka|siberia|scandinavia|ardennes/.test(loc), dry=/sahara|libya|egypt|arabia/.test(loc);
  const free = (x,z,m)=>occ.every(([a,b])=>Math.hypot(a-x,b-z)>m);
  const M=(c,r=1)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
  const add=(o,x,z,y=0)=>{ o.position.x=x; o.position.z=z; o.position.y=world.groundY(x,z)+y; o.traverse(q=>{if(q.isMesh){q.castShadow=true;q.receiveShadow=true;}}); scene.add(o); };
  // hills at the far corners of the frame (screen top and sides)
  let gm=null; world.group.traverse(o=>{ if(o.isMesh&&o.material&&o.material.map&&!gm&&o.geometry.attributes.position.count>5000) gm=o.material; });
  const T=(c,rep=5)=>{ if(!gm) return M(c); const m=gm.clone(); m.vertexColors=false; m.color=new THREE.Color(c); for(const k of ['map','normalMap','roughnessMap','aoMap']) if(m[k]){ m[k]=m[k].clone(); m[k].repeat.set(rep,rep); m[k].needsUpdate=true; } return m; };
  const gc = winter?0xcfd6df:dry?0xa88f62:0x6d7a45;
  for(let i=0;i<7;i++){ const a=rnd()*6.28, d=70+rnd()*30; const x=Math.cos(a)*d*1.2, z=Math.sin(a)*d*.8; if(!free(x,z,30)) continue; const r=14+rnd()*16; const h=new THREE.Mesh(new THREE.SphereGeometry(r,40,20),T(new THREE.Color(gc).offsetHSL((rnd()-.5)*.03,0,(rnd()-.5)*.08).multiplyScalar(1.1),4)); h.scale.set(1.5+rnd(),.14+rnd()*.07,1); h.rotation.y=rnd()*3; add(h,x,z,-r*.04); }
  // river ribbon through the far/side area
  const pts=[]; const ang=rnd()*.8+.3; for(let t=-120;t<=120;t+=6){ const x=t*Math.cos(ang)+Math.sin(t*.07+wseed)*9+30, z=t*Math.sin(ang)-35+Math.cos(t*.05)*7; pts.push([x,z]); }
  if(!/sahara/.test(loc)){ for(let i=0;i<pts.length-1;i++){ const [x0,z0]=pts[i],[x1,z1]=pts[i+1]; const xm=(x0+x1)/2,zm=(z0+z1)/2; if(!free(xm,zm,16)) continue; const len=Math.hypot(x1-x0,z1-z0)+.6; const w=7+Math.sin(i*.4)*1.4; const seg=new THREE.Mesh(new THREE.PlaneGeometry(len,w),new THREE.MeshStandardMaterial({color:winter?0x8ea3ae:0x2d4f5c,roughness:.18,metalness:.35})); seg.rotation.x=-Math.PI/2; seg.rotation.z=-Math.atan2(z1-z0,x1-x0); seg.position.set(xm,world.groundY(xm,zm)+.12,zm); scene.add(seg); const bank=new THREE.Mesh(new THREE.PlaneGeometry(len,w+3.4),T(winter?0xe9edf2:0x7a6a4a,10)); bank.rotation.x=-Math.PI/2; bank.rotation.z=seg.rotation.z; bank.position.set(xm,world.groundY(xm,zm)+.07,zm); scene.add(bank); } }
  // patchwork fields
  if(!winter&&!dry){ const cols=[0x8e9446,0x73863a,0xa8964a,0x5f7a30,0x82723c]; for(let i=0;i<9;i++){ const x=(rnd()-.5)*190,z=(rnd()-.5)*120; if(!free(x,z,22)) continue; const w=14+rnd()*16,d=9+rnd()*10; const f=new THREE.Mesh(new THREE.PlaneGeometry(w,d),T(new THREE.Color(cols[i%5]).multiplyScalar(.8),6)); f.rotation.x=-Math.PI/2; f.rotation.z=(rnd()-.5)*.5; f.position.set(x,world.groundY(x,z)+.05,z); f.receiveShadow=true; scene.add(f); for(let r=0;r<Math.floor(d/1.6);r++){ const row=new THREE.Mesh(new THREE.PlaneGeometry(w,.25),M(new THREE.Color(cols[i%5]).multiplyScalar(.82))); row.rotation.x=-Math.PI/2; row.rotation.z=f.rotation.z; const lz=-d/2+r*1.6+.8; row.position.set(x-Math.sin(f.rotation.z)*lz,world.groundY(x,z)+.07,z+Math.cos(f.rotation.z)*lz); scene.add(row);} } }
  // forest belts
  const cfr=winter||/ardennes|vistula|kamchatka|scandinavia/.test(loc);
  for(let b=0;b<4;b++){ const cx=(rnd()-.5)*200,cz=(rnd()-.5)*130; if(!free(cx,cz,26)) continue; for(let j=0;j<46;j++){ const t=rnd()*6.28,r=rnd()*15; const x=cx+Math.cos(t)*r*1.7, z=cz+Math.sin(t)*r; if(!free(x,z,9)) continue; const g=new THREE.Group(); const sc=.8+rnd()*.7; if(cfr||dry===false&&rnd()<.4){ for(let k=0;k<4;k++){ const c=new THREE.Mesh(new THREE.ConeGeometry(2.2-k*.4,2.6,9),M(winter?(k%2?0xe8eef2:0x2b4a35):new THREE.Color(0x24401f).offsetHSL(0,0,rnd()*.05))); c.position.y=2+k*1.5; g.add(c);} } else { const tr=new THREE.Mesh(new THREE.CylinderGeometry(.25,.35,2.4,6),M(0x4a3a2a)); tr.position.y=1.2; g.add(tr); for(let k=0;k<6;k++){ const sp=new THREE.Mesh(new THREE.IcosahedronGeometry(1.3+rnd()*.8,1),M(new THREE.Color(dry?0x7d7a3e:0x3c5a22).offsetHSL((rnd()-.5)*.04,0,(rnd()-.5)*.1),1)); sp.position.set((rnd()-.5)*2.6,3+rnd()*1.8,(rnd()-.5)*2.6); g.add(sp);} } g.scale.setScalar(sc); add(g,x,z); } }
  // boulders and scrub scatter
  for(let i=0;i<30;i++){ const x=(rnd()-.5)*200,z=(rnd()-.5)*130; if(!free(x,z,8)) continue; const m=new THREE.Mesh(new THREE.DodecahedronGeometry(.8+rnd()*1.6,0),M(0x7a7266)); m.scale.y=.6; add(m,x,z,.3); }
}
