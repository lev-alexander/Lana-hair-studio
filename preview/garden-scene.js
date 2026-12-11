import * as T from './vendor/three.min.js';
import {LockPhysics,alongAtY} from './hair-physics.js';
import {HAIR_VERTEX,HAIR_FRAGMENT,OBJECT_VERTEX,OBJECT_FRAGMENT,BUTTERFLY_FRAGMENT} from './hair-shaders.js?v=pastel-6';

const host=document.querySelector('#stage');
const base=new URL('./assets/garden/',import.meta.url),layers=new URL('layers/',base);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const audit=new URLSearchParams(location.search).has('render-audit');
// Display-referred pastel tints keep the baked wing veins and darker bodies.
const butterflyPastels=[
 [1,.80,.90], [.78,.88,1], [.85,.81,1],
 [.79,1,.88], [1,.88,.75], [.98,.97,.77]
];
let renderer;
async function unpack(name){const r=await fetch(new URL(name,base));if(!r.ok)throw Error(name+': '+r.status);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();}
const textureCache=new Map();
function texture(name){if(!textureCache.has(name))textureCache.set(name,new T.TextureLoader().loadAsync(new URL(name,layers).href).then(t=>{t.colorSpace=T.NoColorSpace;t.minFilter=T.LinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t;}));return textureCache.get(name);}

async function start(){
 renderer=new T.WebGLRenderer({alpha:true,premultipliedAlpha:true,antialias:true,preserveDrawingBuffer:audit});
 renderer.debug.onShaderError=(gl,p)=>{throw Error('Garden shader: '+gl.getProgramInfoLog(p));};
 renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.5:2));renderer.setClearColor(0xffffff,0);renderer.toneMapping=T.NoToneMapping;
 renderer.domElement.setAttribute('aria-hidden','true');
 renderer.domElement.style.touchAction='pan-y';
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();host.classList.remove('is-ready');host.dispatchEvent(new CustomEvent('garden-error',{bubbles:true}));});
 const [meta,manifest,surfaces,ornaments,flowersMap,butterfliesMap,headMap]=await Promise.all([
  fetch(new URL('locks.json',layers)).then(r=>r.json()),fetch(new URL('manifest.json',base)).then(r=>r.json()),
  unpack('layers/lock-surfaces.bin.gz'),unpack('ornaments.bin.gz'),texture('native-approved.webp'),texture('butterflies-rgb.webp'),texture('native-approved.webp')
 ]);
 const maps=await Promise.all(meta.locks.map(l=>texture(l.texture)));
 const solver=new LockPhysics(meta.locks),scene=new T.Scene();
 const camera=new T.OrthographicCamera(-1.55,1.55,2.325,-2.325,.1,30);camera.position.set(.1,2.27,10);camera.lookAt(.1,2.27,0);
 const vectors=meta.locks.map(()=>Array.from({length:12},()=>new T.Vector3()));
 const native=[];const insects=new Map();
 const objectMaterial=map=>new T.ShaderMaterial({uniforms:{beauty:{value:map}},vertexShader:OBJECT_VERTEX,fragmentShader:OBJECT_FRAGMENT,side:T.DoubleSide,transparent:false,depthWrite:true,toneMapped:false});
 const nativeMaterials={flowers:objectMaterial(flowersMap),head:objectMaterial(headMap)};
 function butterflyMaterial(index){
  return new T.ShaderMaterial({
   uniforms:{beauty:{value:butterfliesMap},pastel:{value:new T.Vector3(...butterflyPastels[index])}},
   vertexShader:OBJECT_VERTEX,fragmentShader:BUTTERFLY_FRAGMENT,
   side:T.DoubleSide,transparent:false,depthWrite:true,toneMapped:false
  });
 }
 // The approved flower cache already includes crossing foreground fibres.
 // Draw it after the hair shells so those shadows are not applied a second time.
 nativeMaterials.flowers.transparent=true;nativeMaterials.flowers.premultipliedAlpha=true;
 const reference=(p,origin=[0,0,0])=>{const uv=new Float32Array(p.length/3*2);for(let i=0;i<p.length/3;i++){uv[i*2]=(p[i*3]+origin[0]+1.45)/3.1;uv[i*2+1]=(p[i*3+1]+origin[1]+.055)/4.65;}return uv;};
 function geometry(p,ix,uv){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('reference',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(ix,1));return g;}
 function nearestLock(anchor){let best=0,d=Infinity;meta.locks.forEach((l,k)=>{const f=alongAtY(anchor[1],l.guide)*11,a=Math.min(10,Math.floor(f)),t=f-a;const x=l.guide[a][0]*(1-t)+l.guide[a+1][0]*t;const q=(x-anchor[0])**2;if(q<d){d=q;best=k;}});return best;}
 for(const g of manifest.groups){
  const p=new Float32Array(ornaments,g.offset,g.vertices*3),ix=new Uint32Array(ornaments,g.offset+g.vertices*36,g.indices);
  const geo=geometry(p,ix,reference(p,g.origin));
  const kind=g.butterfly?'butterflies':g.name==='Mannequin'?'head':'flowers';
  const mesh=new T.Mesh(geo,g.butterfly?butterflyMaterial(Number(g.root.slice(-2))-1):nativeMaterials[kind]);mesh.name=g.name;mesh.frustumCulled=false;if(kind==='flowers')mesh.renderOrder=100;
  if(g.butterfly){
   let insect=insects.get(g.root);
   if(!insect){const rig=new T.Group();rig.position.fromArray(g.origin);scene.add(rig);const i=Number(g.root.slice(-2))-1,roll=[-.42,.60,-.32][i];insect={rig,base:rig.position.clone(),wings:[],index:i,axis:new T.Vector3(-Math.sin(roll),Math.cos(roll)*Math.sin(Math.PI/2+.15),-Math.cos(roll)*Math.cos(Math.PI/2+.15)).normalize()};insects.set(g.root,insect);}
   insect.rig.add(mesh);if(g.hinge)insect.wings.push(mesh);
  }else{
   mesh.position.fromArray(g.origin);scene.add(mesh);
   if(kind==='flowers'){const lock=nearestLock(g.origin);native.push({mesh,base:mesh.position.clone(),lock,along:alongAtY(g.origin[1],meta.locks[lock].guide)});}
  }
 }
 // Each copy retains the native meshes, reference UVs and the source wing hinges.
 const extraButterflies=[
  {source:'Butterfly 01',position:[1.12,3.58,.06],scale:.90},
  {source:'Butterfly 02',position:[-1.07,2.86,.04],scale:1.02},
  {source:'Butterfly 03',position:[1.08,1.46,.05],scale:.92}
 ];
 for(const [extraIndex,placement] of extraButterflies.entries()){
  const source=insects.get(placement.source),index=extraIndex+3;
  const rig=source.rig.clone(true);
  rig.name='Pastel butterfly '+(index+1);
  rig.position.fromArray(placement.position);rig.scale.setScalar(placement.scale);
  const wings=[];
  rig.children.forEach((mesh,childIndex)=>{
   mesh.material=mesh.material.clone();
   mesh.material.uniforms.pastel.value.set(...butterflyPastels[index]);
   if(source.wings.includes(source.rig.children[childIndex]))wings.push(mesh);
  });
  scene.add(rig);
  insects.set(rig.name,{rig,base:rig.position.clone(),wings,index,axis:source.axis.clone()});
 }
 const order=meta.locks.map((l,i)=>({i,z:l.meanDepth})).sort((a,b)=>a.z-b.z).map(x=>x.i);
 for(let k=0;k<meta.locks.length;k++){
  const l=meta.locks[k],p=new Float32Array(surfaces,l.offset,l.vertices*3),ix=new Uint32Array(surfaces,l.offset+l.vertices*12,l.indices);
  const geo=geometry(p,ix,reference(p));const a=new Float32Array(l.vertices);for(let i=0;i<l.vertices;i++)a[i]=alongAtY(p[i*3+1],l.guide);geo.setAttribute('along',new T.BufferAttribute(a,1));
  const mat=new T.ShaderMaterial({uniforms:{beauty:{value:maps[k]},offsets:{value:vectors[k]}},vertexShader:HAIR_VERTEX,fragmentShader:HAIR_FRAGMENT,side:T.DoubleSide,transparent:true,premultipliedAlpha:true,blending:T.NormalBlending,depthWrite:false,depthTest:true,toneMapped:false});
  const mesh=new T.Mesh(geo,mat);mesh.name=l.name+' · independently lit original groom section';mesh.renderOrder=10+order.indexOf(k);mesh.frustumCulled=false;scene.add(mesh);
 }
 const attachment=new T.Vector3().fromArray(manifest.cord),cord=new T.Line(new T.BufferGeometry().setFromPoints([attachment,new T.Vector3(attachment.x,20,attachment.z)]),new T.LineBasicMaterial({color:0x777166}));scene.add(cord);
 host.append(renderer.domElement);
 function resize(){const {width,height}=host.getBoundingClientRect();if(!width||!height)return;renderer.setSize(width,height,false);const aspect=width/height,vertical=Math.max(4.65,3.1/aspect);camera.top=vertical/2;camera.bottom=-vertical/2;camera.left=-vertical/2*aspect;camera.right=vertical/2*aspect;camera.updateProjectionMatrix();}
 new ResizeObserver(resize).observe(host);resize();
 let previous=null,visible=true,last=0,time=0;
 function pointer(e){if(audit)return;const r=host.getBoundingClientRect(),p=new T.Vector3((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2,0).unproject(camera),now=e.timeStamp/1000;
  if(previous&&now-previous.time<.18){const dt=Math.max(.008,now-previous.time);solver.stroke(previous.p,p,dt);}
  previous={p:{x:p.x,y:p.y},time:now};
 }
 host.addEventListener('pointermove',pointer,{passive:true});host.addEventListener('pointerdown',e=>{previous=null;pointer(e);},{passive:true});
 for(const n of ['pointerleave','pointerup','pointercancel'])host.addEventListener(n,()=>{previous=null;},{passive:true});
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;},{rootMargin:'80px'}).observe(host);
 const diagnostics={mode:'independent-layered-lock-springs',locks:8,nodesPerLock:12,sourceFibres:15600,butterflies:insects.size,butterflyPastels,butterflyPositions:[...insects.values()].map(insect=>insect.base.toArray()),frame:0,maxDisplacement:0,pointerStrokes:0};window.gardenDiagnostics=diagnostics;
 const originalStroke=solver.stroke.bind(solver);solver.stroke=(...args)=>{diagnostics.pointerStrokes++;originalStroke(...args);};
 function frame(now){requestAnimationFrame(frame);const dt=Math.min((now-last)/1000||.016,.04);last=now;if(!visible||document.hidden)return;if(!audit){time+=dt;solver.step(dt);}
  for(let k=0;k<8;k++)for(let n=0;n<12;n++){const p=solver.offsets[k][n];vectors[k][n].set(p.x,0,p.z);}
  for(const item of native){const d=solver.at(item.lock,item.along);item.mesh.position.copy(item.base).add(new T.Vector3(d.x,0,d.z));}
  for(const insect of insects.values()){
   const {rig,base,wings,index:i,axis}=insect,phase=i*2.3,quiet=reduced.matches||audit,t=quiet?0:time,intro=quiet?0:Math.min(1,t/1.1);
   rig.position.copy(base);rig.position.x+=(Math.sin(t*.62+phase)-Math.sin(phase))*.09*intro;rig.position.y+=(Math.cos(t*.79+phase)-Math.cos(phase))*.10*intro;rig.position.z+=.55+Math.sin(t*.45)*.08*intro;
   rig.rotation.z=.10*Math.sin(t*.7+phase)*intro;
   const flutter=.48*(Math.sin(t*(12+i)+phase)-Math.sin(phase))*intro;
   wings.forEach((wing,j)=>wing.quaternion.setFromAxisAngle(axis,(j===0?1:-1)*flutter));
  }
  renderer.render(scene,camera);diagnostics.frame++;diagnostics.maxDisplacement=Math.max(...solver.offsets.flat().map(p=>Math.abs(p.x)));
 }
 renderer.render(scene,camera);requestAnimationFrame(frame);host.classList.add('is-ready');host.dataset.renderMode=diagnostics.mode;host.dispatchEvent(new CustomEvent('garden-ready',{bubbles:true,detail:diagnostics}));
}
start().catch(error=>{console.error('Hair garden:',error);host?.classList.add('garden-failed');host?.dispatchEvent(new CustomEvent('garden-error',{bubbles:true}));renderer?.dispose();});
