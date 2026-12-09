import * as T from './vendor/three.min.js';

// Every rest position comes from the approved Blender file. No procedural filler.
const host = document.querySelector('#stage');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const asset = new URL('./assets/garden/', import.meta.url);
const LOCKS = 24, NODES = 8;
let renderer;
async function uncompress(name) {
  const response = await fetch(new URL(name,asset));
  if (!response.ok) throw Error(`Garden asset ${response.status}`);
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
async function start() {
  renderer = new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.4:1.65));
  renderer.setClearColor(0xffffff,0);
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-hidden','true');
  renderer.domElement.addEventListener('webglcontextlost', e => {
    e.preventDefault(); host.classList.remove('is-ready');
    host.dispatchEvent(new CustomEvent('garden-error',{bubbles:true}));
  });
  const [manifest, hairBuffer, meshBuffer] = await Promise.all([
    fetch(new URL('manifest.json',asset)).then(r=>r.json()),
    uncompress('groom.bin.gz'), uncompress('ornaments.bin.gz'),
  ]);
  host.append(renderer.domElement);
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-1.55,1.55,2.325,-2.325,.1,30);
  camera.position.set(.1,2.27,10);camera.lookAt(.1,2.27,0);
  scene.add(new T.HemisphereLight(0xffffff,0xd4c1aa,2.2));
  const key=new T.DirectionalLight(0xfff4e7,2.3);key.position.set(-3,6,6);scene.add(key);
  const fill=new T.DirectionalLight(0xffffff,1.1);fill.position.set(3,3,5);scene.add(fill);
  const rim=new T.DirectionalLight(0xffe8cd,.6);rim.position.set(2,5,-4);scene.add(rim);
  const hairView=new DataView(hairBuffer),count=hairView.getUint32(0,true),nodes=hairView.getUint32(4,true);
  const rest=new Float32Array(count*nodes*3),shades=new Uint8Array(count);
  for(let i=0,p=8;i<count;i++) {
    shades[i]=hairView.getUint8(p++);
    for(let j=0;j<nodes*3;j++,p+=2)rest[i*nodes*3+j]=hairView.getInt16(p,true)/manifest.scale;
  }
  // Root neighbourhood binding keeps fibre offsets intact while nearby locks respond.
  const roots=Array.from({length:LOCKS},(_,i)=>{
    const strand=Math.floor(i*count/LOCKS);return new T.Vector3().fromArray(rest,strand*nodes*3);
  });
  const guides=Array.from({length:LOCKS*NODES},()=>new T.Vector3());
  const velocities=guides.map(()=>new T.Vector3());
  const guideRest=guides.map(()=>new T.Vector3());
  const bindings=new Uint8Array(count);
  const used=new Uint32Array(LOCKS);
  for(let i=0;i<count;i++) {
    const root=new T.Vector3().fromArray(rest,i*nodes*3);let nearest=0,best=Infinity;
    roots.forEach((r,k)=>{const d=r.distanceToSquared(root);if(d<best){best=d;nearest=k;}});
    bindings[i]=nearest;used[nearest]++;
    for(let j=0;j<NODES;j++)guideRest[nearest*NODES+j].add(new T.Vector3().fromArray(rest,(i*nodes+Math.round(j*(nodes-1)/(NODES-1)))*3));
  }
  guideRest.forEach((v,k)=>v.divideScalar(used[Math.floor(k/NODES)]||1));
  const offsets={value:guides};
  const shaderDeform=`uniform vec3 guideOffsets[192]; attribute float lock; attribute float along;
  vec3 bend(vec3 p){float f=along*7.;int a=int(floor(f));int b=min(7,a+1);float w=smoothstep(0.,1.,fract(f));vec3 off=mix(guideOffsets[int(lock)*8+a],guideOffsets[int(lock)*8+b],w);return p+off*smoothstep(.06,.28,along);}`;
  const geo=new T.BufferGeometry();
  const positions=new Float32Array(count*nodes*2*3),side=new Float32Array(count*nodes*2),along=new Float32Array(side.length),locks=new Float32Array(side.length),colors=new Float32Array(positions.length),indices=new Uint32Array(count*(nodes-1)*6);
  const palette=[0xc5a471,0xd4b788,0xdcc193,0xe3cba2,0xe8d3af].map(c=>new T.Color(c));
  for(let i=0;i<count;i++)for(let j=0;j<nodes;j++) {
    const v=(i*nodes+j)*2,src=(i*nodes+j)*3,t=j/(nodes-1);
    for(let s=0;s<2;s++) {
      positions.set(rest.subarray(src,src+3),(v+s)*3);side[v+s]=s*2-1;along[v+s]=t;locks[v+s]=bindings[i];
      const c=palette[shades[i]%palette.length];colors.set([c.r,c.g,c.b],(v+s)*3);
    }
    if(j<nodes-1)indices.set([v,v+1,v+2,v+1,v+3,v+2],(i*(nodes-1)+j)*6);
  }
  geo.setAttribute('position',new T.BufferAttribute(positions,3));geo.setAttribute('side',new T.BufferAttribute(side,1));geo.setAttribute('along',new T.BufferAttribute(along,1));geo.setAttribute('lock',new T.BufferAttribute(locks,1));geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.setIndex(new T.BufferAttribute(indices,1));
  const material=new T.ShaderMaterial({transparent:true,depthWrite:true,side:T.DoubleSide,vertexColors:true,uniforms:{guideOffsets:offsets},
    vertexShader:shaderDeform+`attribute float side; varying vec3 vShade; varying float vSide; varying float vAlong;
    void main(){vec3 p=bend(position);float width=.00128*mix(1.,.05,pow(along,5.));p.x+=side*width;vSide=side;vAlong=along;vShade=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 vShade;varying float vSide;varying float vAlong;void main(){float edge=1.-smoothstep(.55,1.,abs(vSide));float alpha=edge*mix(.93,.56,pow(vAlong,5.));if(alpha<.06)discard;vec3 c=vShade*(.97+.09*(1.-abs(vSide)));gl_FragColor=vec4(c,alpha);
    #include <colorspace_fragment>
    }`,});
  const hairMesh=new T.Mesh(geo,material);hairMesh.frustumCulled=false;scene.add(hairMesh);
  const objects=[];
  for(const data of manifest.groups) {
    let p=data.offset;const g=new T.BufferGeometry();
    for(const name of ['position','normal','color']){const arr=new Float32Array(meshBuffer,p,data.vertices*3);p+=data.vertices*12;g.setAttribute(name,new T.BufferAttribute(arr,3));}
    g.setIndex(new T.BufferAttribute(new Uint32Array(meshBuffer,p,data.indices),1));
    const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:0,side:T.DoubleSide});
    const mesh=new T.Mesh(g,m);mesh.position.fromArray(data.origin);scene.add(mesh);
    let closest=0,dist=Infinity;guideRest.forEach((v,k)=>{const d=v.distanceToSquared(mesh.position);if(d<dist){dist=d;closest=k;}});
    objects.push({mesh,data,base:mesh.position.clone(),guide:closest});
  }
  const attachment=new T.Vector3().fromArray(manifest.cord);
  const cord=new T.Line(new T.BufferGeometry().setFromPoints([attachment,new T.Vector3(attachment.x,20,attachment.z)]),new T.LineBasicMaterial({color:0x2d2c2a,transparent:true,opacity:.8}));scene.add(cord);
  const pointer=new T.Vector3(99,99,2),ndc=new T.Vector2();let interacting=false,visible=true,last=0,frames=0,elapsed=0;
  function resize(){const {width,height}=host.getBoundingClientRect();if(!width||!height)return;renderer.setSize(width,height,false);const aspect=width/height,vertical=Math.max(4.65,3.1/aspect);camera.top=vertical/2;camera.bottom=-vertical/2;camera.left=-vertical/2*aspect;camera.right=vertical/2*aspect;camera.updateProjectionMatrix();}
  new ResizeObserver(resize).observe(host);resize();
  function move(e){const r=host.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);pointer.set(ndc.x,ndc.y,0).unproject(camera);pointer.z=1;interacting=true;}
  host.addEventListener('pointermove',move,{passive:true});host.addEventListener('pointerleave',()=>{interacting=false;},{passive:true});
  host.addEventListener('pointerdown',move,{passive:true});host.addEventListener('pointerup',()=>{interacting=false;},{passive:true});
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;},{rootMargin:'100px'}).observe(host);
  function frame(now){requestAnimationFrame(frame);const dt=Math.min((now-last)/1000||.016,.033);last=now;if(!visible||document.hidden)return;const t=now/1000;
    if(!window.gardenPaused){
      for(let k=0;k<guides.length;k++) {
        const r=guideRest[k],o=guides[k],v=velocities[k],j=k%NODES;
        const dx=r.x+o.x-pointer.x,dy=r.y+o.y-pointer.y,d=Math.hypot(dx,dy),near=interacting?Math.max(0,1-d/.55):0;
        const wind=.0005*Math.sin(t*.65+k*.19)*j/7;
        const fx=near*(dx/(d+.08))*.38+wind,fy=near*dy/(d+.08)*.08;
        v.x+=(fx-o.x*20-v.x*7.5)*dt;v.y+=(fy-o.y*20-v.y*7.5)*dt;v.z+=(-o.z*20-v.z*7.5)*dt;
        o.addScaledVector(v,dt);o.clampLength(0,.065);
      }
      for(const item of objects){const {mesh,data,base,guide}=item;if(data.name==='Mannequin')continue;
        mesh.position.copy(base);
        if(data.butterfly){const phase=data.root.endsWith('01')?0:data.root.endsWith('02')?2:4;mesh.position.x+=Math.sin(t*.55+phase)*.018;mesh.position.y+=Math.sin(t*.8+phase)*.026;if(data.hinge)mesh.rotation.y=Math.sin(t*5.2+phase)*.24;}
        else mesh.position.add(guides[guide]);
      }
    }
    renderer.render(scene,camera);frames++;elapsed+=dt;
    if(elapsed>3&&frames/elapsed<25&&renderer.getPixelRatio()>1){renderer.setPixelRatio(1);resize();}if(elapsed>6){frames=0;elapsed=0;}
  }
  requestAnimationFrame(frame);host.classList.add('is-ready');host.dispatchEvent(new CustomEvent('garden-ready',{bubbles:true,detail:{strands:count}}));
}
start().catch(error=>{console.error('Hair garden:',error);host?.classList.add('garden-failed');host?.dispatchEvent(new CustomEvent('garden-error',{bubbles:true}));renderer?.dispose();});
