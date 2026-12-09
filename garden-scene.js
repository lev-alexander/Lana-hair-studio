import * as T from './vendor/three.min.js';

// Fixed-camera Cycles appearance cache on the original 3D groom and meshes.
// The source image is never relit. All overlapping geometry shares one spatial
// spring field so baked flower shadows and their hair stay registered in motion.
const host = document.querySelector('#stage');
const asset = new URL('./assets/garden/', import.meta.url);
const parameters = new URLSearchParams(location.search);
const audit = parameters.has('render-audit');
const FIELD_X = 8, FIELD_Y = 16;
let renderer;

async function unpack(name) {
  const response = await fetch(new URL(name, asset));
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

async function start() {
  renderer = new T.WebGLRenderer({alpha:true, premultipliedAlpha:true, antialias:true, preserveDrawingBuffer:audit});
  renderer.debug.onShaderError = (gl,program) => { throw new Error('Garden shader: '+gl.getProgramInfoLog(program)); };
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 2));
  renderer.setClearColor(0xffffff, 0);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.NoToneMapping;
  renderer.domElement.setAttribute('aria-hidden','true');
  renderer.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault(); host.classList.remove('is-ready');
    host.dispatchEvent(new CustomEvent('garden-error',{bubbles:true}));
  });
  const [manifest, hairBuffer, meshBuffer, radiusBuffer, coverageBuffer, beauty] = await Promise.all([
    fetch(new URL('manifest.json',asset)).then(r=>r.json()),
    unpack('groom.bin.gz'), unpack('ornaments.bin.gz'), unpack('radii.bin.gz'), unpack('coverage.bin.gz'),
    new T.TextureLoader().loadAsync(new URL('poster.png',asset).href),
  ]);
  beauty.colorSpace = T.NoColorSpace; // Already display-referred by Blender; sample it unchanged.
  beauty.generateMipmaps = false;
  beauty.minFilter = T.LinearFilter;
  beauty.magFilter = T.LinearFilter;
  beauty.needsUpdate = true;

  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1.55,1.55,2.325,-2.325,.1,30);
  camera.position.set(.1,2.27,10); camera.lookAt(.1,2.27,0);
  const field = Array.from({length:FIELD_X*FIELD_Y},()=>new T.Vector3());
  const velocity = field.map(()=>new T.Vector3());
  const fieldRest = field.map((_,i)=>new T.Vector2(-1.45+(i%FIELD_X)*3.1/(FIELD_X-1),-.055+Math.floor(i/FIELD_X)*4.65/(FIELD_Y-1)));
  const uniforms = {beauty:{value:beauty},deformation:{value:field}};
  const material = new T.ShaderMaterial({
    uniforms, side:T.DoubleSide, transparent:false, blending:T.NoBlending,
    depthWrite:true, depthTest:true, toneMapped:false,
    vertexShader:`
      uniform vec3 deformation[128];
      varying vec2 referenceUV;
      vec3 bend(vec3 p, vec2 uv) {
        vec2 f=clamp(uv,0.,1.)*vec2(7.,15.);
        ivec2 a=ivec2(floor(f)),b=min(a+ivec2(1),ivec2(7,15));
        vec2 w=smoothstep(vec2(0.),vec2(1.),fract(f));
        vec3 off=mix(mix(deformation[a.y*8+a.x],deformation[a.y*8+b.x],w.x),
                     mix(deformation[b.y*8+a.x],deformation[b.y*8+b.x],w.x),w.y);
        // Crown, scalp, mannequin and cord are held; lengths return to rest.
        float pin=1.-smoothstep(3.55,3.86,p.y);
        return p+off*pin;
      }
      void main(){
        referenceUV=vec2((position.x+1.45)/3.1,(position.y+.055)/4.65);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(bend(position,referenceUV),1.);
      }`,
    fragmentShader:`
      uniform sampler2D beauty;
      varying vec2 referenceUV;
      void main(){
        if(any(lessThan(referenceUV,vec2(0.)))||any(greaterThan(referenceUV,vec2(1.))))discard;
        vec4 baked=texture2D(beauty,referenceUV);
        if(baked.a<=0.)discard;
        gl_FragColor=baked;
        // No repeated translucent depth writes: one premultiplied colour per
        // visible pixel, including the approved wispy coverage at the ends.
        gl_FragColor.rgb*=gl_FragColor.a;
      }`,
  });

  const h = new DataView(hairBuffer), count=h.getUint32(0,true),nodes=h.getUint32(4,true);
  const radius = new Uint16Array(radiusBuffer);
  const hairPositions = new Float32Array(count*nodes*6);
  const hairIndices = new Uint32Array(count*(nodes-1)*6);
  for(let i=0,p=8;i<count;i++) {
    p++; // Source material slot; appearance is supplied by Cycles, not a palette.
    for(let j=0;j<nodes;j++) {
      const x=h.getInt16(p,true)/manifest.scale,y=h.getInt16(p+2,true)/manifest.scale,z=h.getInt16(p+4,true)/manifest.scale;p+=6;
      const v=(i*nodes+j)*2,r=.00135*radius[i*nodes+j]/65535;
      hairPositions.set([x-r,y,z,x+r,y,z],v*3);
      if(j<nodes-1)hairIndices.set([v,v+1,v+2,v+1,v+3,v+2],(i*(nodes-1)+j)*6);
    }
  }
  function add(positions,indices,name) {
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(positions,3));g.setIndex(new T.BufferAttribute(indices,1));
    const mesh=new T.Mesh(g,material);mesh.name=name;mesh.frustumCulled=false;scene.add(mesh);return mesh;
  }
  add(hairPositions,hairIndices,'Approved groom · 15,600 original fibres');
  for(const group of manifest.groups) {
    const original=new Float32Array(meshBuffer,group.offset,group.vertices*3);
    const p=new Float32Array(original.length);
    for(let i=0;i<original.length;i++)p[i]=original[i]+group.origin[i%3];
    const indices=new Uint32Array(meshBuffer,group.offset+group.vertices*36,group.indices);
    add(p,indices,group.name);
  }
  // A depth-derived coverage surface fills subpixel raster gaps. It sits behind
  // the real fibres; both use identical rest projection and deformation.
  const c=new DataView(coverageBuffer),vertices=c.getUint32(0,true),indices=c.getUint32(4,true);
  add(new Float32Array(coverageBuffer,8,vertices*3),new Uint32Array(coverageBuffer,8+vertices*12,indices),'Cycles subpixel coverage · actual groom depth');

  const attachment=new T.Vector3().fromArray(manifest.cord);
  const cord=new T.Line(new T.BufferGeometry().setFromPoints([attachment,new T.Vector3(attachment.x,20,attachment.z)]),new T.LineBasicMaterial({color:0x777166}));
  cord.position.z=-2;scene.add(cord); // Extends only the cord above the camera crop on tall screens.
  host.append(renderer.domElement);
  function resize(){
    const {width,height}=host.getBoundingClientRect();if(!width||!height)return;
    renderer.setSize(width,height,false);
    const aspect=width/height,vertical=Math.max(4.65,3.1/aspect);
    camera.top=vertical/2;camera.bottom=-vertical/2;camera.left=-vertical/2*aspect;camera.right=vertical/2*aspect;camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host);resize();
  const pointer=new T.Vector3(99,99,0);let interacting=false,visible=true,last=0;
  function move(event){
    const r=host.getBoundingClientRect();
    pointer.set((event.clientX-r.left)/r.width*2-1,1-(event.clientY-r.top)/r.height*2,0).unproject(camera);
    interacting=true;
  }
  host.addEventListener('pointermove',move,{passive:true});
  host.addEventListener('pointerdown',move,{passive:true});
  for(const name of ['pointerleave','pointercancel','pointerup'])host.addEventListener(name,()=>{interacting=false;},{passive:true});
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;},{rootMargin:'100px'}).observe(host);
  const diagnostics={mode:'cycles-projection-on-3d-groom',strands:count,nodes,meshes:manifest.groups.length,coverageVertices:vertices,frame:0,maxDisplacement:0};
  window.gardenDiagnostics=diagnostics;
  window.addEventListener('garden-rest',()=>{field.forEach(v=>v.set(0,0,0));velocity.forEach(v=>v.set(0,0,0));interacting=false;stir=0;renderer.render(scene,camera);});
  let stir=0,stirTime=0,firstFrame=0;
  window.addEventListener('garden-stir',()=>{stir=1;stirTime=performance.now()/1000;});
  function frame(now){
    requestAnimationFrame(frame);const dt=Math.min((now-last)/1000||.016,.033);last=now;
    if(!visible||document.hidden)return;
    if(!firstFrame)firstFrame=now;
    const time=(now-firstFrame)/1000;
    if(!window.gardenPaused&&!audit){
      for(let i=0;i<field.length;i++){
        const r=fieldRest[i],o=field[i],v=velocity[i],dx=r.x-pointer.x,dy=r.y-pointer.y,d=Math.hypot(dx,dy);
        const influence=interacting?Math.max(0,1-d/.8)**2:0;
        const entrance=Math.min(1,Math.max(0,(time-1)/2));
        const idle=.0035*Math.sin(time*.72+r.y*.65)*entrance;
        const pulse=stir*Math.exp(-Math.max(0,now/1000-stirTime)*1.5)*Math.sin((now/1000-stirTime)*5.5-r.y*.55)*.045;
        const fx=influence*dx/(d+.06)*2.0+28*(idle+pulse),fy=influence*dy/(d+.06)*.25;
        v.x+=(fx-28*o.x-8*v.x)*dt;v.y+=(fy-28*o.y-8*v.y)*dt;
        o.addScaledVector(v,dt);o.clampLength(0,.035);
      }
    }
    renderer.render(scene,camera);diagnostics.frame++;diagnostics.maxDisplacement=Math.max(...field.map(v=>v.length()));
  }
  renderer.render(scene,camera);requestAnimationFrame(frame);
  host.classList.add('is-ready');host.dataset.renderMode=diagnostics.mode;
  host.dispatchEvent(new CustomEvent('garden-ready',{bubbles:true,detail:diagnostics}));
}
start().catch(error=>{console.error('Hair garden:',error);host?.classList.add('garden-failed');host?.dispatchEvent(new CustomEvent('garden-error',{bubbles:true}));renderer?.dispose();});
