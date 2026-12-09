"""Standalone EGL/GLES3 rest-projection check. This is GPU QA, not browser QA.
No Python GL package, browser control, installation, or source asset changes.
"""
import ctypes as C,ctypes.util,sys,json,gzip,struct,argparse
from pathlib import Path
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
E=C.CDLL('libEGL.so.1');G=C.CDLL('libGLESv2.so.2')
def bind(lib,name,restype,args):
 f=getattr(lib,name);f.restype=restype;f.argtypes=args;return f
ptr=C.c_void_p;I=C.c_int;U=C.c_uint;F=C.c_float;SZ=C.c_ssize_t
bind(E,'eglGetProcAddress',ptr,[C.c_char_p]);bind(E,'eglInitialize',U,[ptr,C.POINTER(I),C.POINTER(I)]);bind(E,'eglBindAPI',U,[U]);bind(E,'eglChooseConfig',U,[ptr,C.POINTER(I),C.POINTER(ptr),I,C.POINTER(I)]);bind(E,'eglCreatePbufferSurface',ptr,[ptr,ptr,C.POINTER(I)]);bind(E,'eglCreateContext',ptr,[ptr,ptr,ptr,C.POINTER(I)]);bind(E,'eglMakeCurrent',U,[ptr,ptr,ptr,ptr]);bind(E,'eglGetError',U,[])
def array(*values):return (I*len(values))(*values)
def check(ok,label):
 if not ok:raise RuntimeError(f'{label}: EGL error {hex(E.eglGetError())}')
def init(width,height):
 addr=E.eglGetProcAddress(b'eglGetPlatformDisplayEXT');check(addr,'Get platform display extension')
 display=C.CFUNCTYPE(ptr,U,ptr,C.POINTER(I))(addr)(0x31DD,None,array(0x3038));check(display,'Surfaceless display')
 a,b=I(),I();check(E.eglInitialize(display,C.byref(a),C.byref(b)),'eglInitialize');check(E.eglBindAPI(0x30A0),'Bind GLES')
 cfg=ptr();n=I();check(E.eglChooseConfig(display,array(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,24,0x3038),C.byref(cfg),1,C.byref(n)) and n.value,'Choose GLES3 RGBA8 depth24 pbuffer')
 surface=E.eglCreatePbufferSurface(display,cfg,array(0x3057,width,0x3056,height,0x3038));check(surface,'Pbuffer')
 context=E.eglCreateContext(display,cfg,None,array(0x3098,3,0x3038));check(context,'GLES3 context');check(E.eglMakeCurrent(display,surface,surface,context),'Make current')
 return display,surface,context
for name,ret,args in [
 ('glGetString',C.c_char_p,[U]),('glGetError',U,[]),('glViewport',None,[I,I,I,I]),('glClearColor',None,[F,F,F,F]),('glClear',None,[U]),('glEnable',None,[U]),('glDisable',None,[U]),('glDepthFunc',None,[U]),('glDepthMask',None,[U]),
 ('glCreateShader',U,[U]),('glShaderSource',None,[U,I,C.POINTER(C.c_char_p),C.POINTER(I)]),('glCompileShader',None,[U]),('glGetShaderiv',None,[U,U,C.POINTER(I)]),('glGetShaderInfoLog',None,[U,I,C.POINTER(I),C.c_char_p]),('glCreateProgram',U,[]),('glAttachShader',None,[U,U]),('glLinkProgram',None,[U]),('glGetProgramiv',None,[U,U,C.POINTER(I)]),('glGetProgramInfoLog',None,[U,I,C.POINTER(I),C.c_char_p]),('glUseProgram',None,[U]),
 ('glGenBuffers',None,[I,C.POINTER(U)]),('glBindBuffer',None,[U,U]),('glBufferData',None,[U,SZ,ptr,U]),('glGenVertexArrays',None,[I,C.POINTER(U)]),('glBindVertexArray',None,[U]),('glVertexAttribPointer',None,[U,I,U,U,I,ptr]),('glEnableVertexAttribArray',None,[U]),('glDrawElements',None,[U,I,U,ptr]),('glGenTextures',None,[I,C.POINTER(U)]),('glBindTexture',None,[U,U]),('glTexParameteri',None,[U,U,I]),('glTexImage2D',None,[U,I,I,I,I,I,U,U,ptr]),('glGetUniformLocation',I,[U,C.c_char_p]),('glUniform1i',None,[I,I]),('glUniform3f',None,[I,F,F,F]),('glUniformMatrix4fv',None,[I,I,U,ptr]),('glUniform3fv',None,[I,I,ptr]),('glReadPixels',None,[I,I,I,I,U,U,ptr]),('glFinish',None,[])]:bind(G,name,ret,args)
VERT='''#version 300 es
precision highp float;
layout(location=0) in vec3 position;
uniform vec3 displacement;
out vec2 restUV;
void main(){restUV=vec2((position.x-.1)/3.1+.5,(position.y-2.27)/4.65+.5);float w=1.-smoothstep(2.5,4.1,position.y);vec3 p=position+displacement*w;gl_Position=vec4((p.x-.1)/1.55,(p.y-2.27)/2.325,2.*(10.-p.z-.1)/29.9-1.,1.);}
'''
FRAG='''#version 300 es
precision highp float;
uniform sampler2D beauty;
in vec2 restUV;out vec4 outputColor;
void main(){if(any(lessThan(restUV,vec2(0.)))||any(greaterThan(restUV,vec2(1.))))discard;vec4 c=texture(beauty,restUV);if(c.a<.003)discard;outputColor=vec4(c.rgb*c.a,c.a);}
'''
def program():
 p=G.glCreateProgram()
 for kind,source in [(0x8B31,VERT),(0x8B30,FRAG)]:
  shader=G.glCreateShader(kind);src=C.c_char_p(source.encode());G.glShaderSource(shader,1,C.byref(src),None);G.glCompileShader(shader);ok=I();G.glGetShaderiv(shader,0x8B81,C.byref(ok))
  if not ok.value:
   log=C.create_string_buffer(4096);G.glGetShaderInfoLog(shader,4096,None,log);raise RuntimeError(log.value.decode())
  G.glAttachShader(p,shader)
 G.glLinkProgram(p);ok=I();G.glGetProgramiv(p,0x8B82,C.byref(ok))
 if not ok.value:
  log=C.create_string_buffer(4096);G.glGetProgramInfoLog(p,4096,None,log);raise RuntimeError(log.value.decode())
 G.glUseProgram(p);return p

def upload_mesh(verts,indices):
 verts=np.ascontiguousarray(verts,dtype=np.float32);indices=np.ascontiguousarray(indices,dtype=np.uint32);vao=U();G.glGenVertexArrays(1,C.byref(vao));G.glBindVertexArray(vao);buffers=(U*2)();G.glGenBuffers(2,buffers)
 G.glBindBuffer(0x8892,buffers[0]);G.glBufferData(0x8892,verts.nbytes,verts.ctypes.data,0x88E4);G.glEnableVertexAttribArray(0);G.glVertexAttribPointer(0,3,0x1406,0,12,None)
 G.glBindBuffer(0x8893,buffers[1]);G.glBufferData(0x8893,indices.nbytes,indices.ctypes.data,0x88E4)
 return vao,len(indices)
def hair_mesh(path):
 raw=gzip.decompress(path.read_bytes());count,nodes=struct.unpack_from('<II',raw);rec=np.frombuffer(raw,offset=8,dtype=np.dtype([('shade','u1'),('points','<i2',(nodes,3))]));points=rec['points'].astype(np.float32)/4096
 # Same ribbon topology/width as current browser; approved beauty supplies shading.
 verts=np.repeat(points,2,axis=1);t=np.linspace(0,1,nodes,dtype=np.float32);radii_path=path.with_name('radii.bin.gz');width=(np.frombuffer(gzip.decompress(radii_path.read_bytes()),dtype='<u2').reshape(count,nodes).astype(np.float32)/65535*.00135) if radii_path.exists() else .00128*(1-.95*t**5);verts[:,0::2,0]-=width;verts[:,1::2,0]+=width
 start=(np.arange(count)[:,None]*nodes*2+np.arange(nodes-1)[None,:]*2).reshape(-1);inds=(start[:,None]+np.array([0,1,2,1,3,2])).reshape(-1)
 return verts.reshape(-1,3),inds

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--assets',type=Path,default=ROOT/'assets/garden');ap.add_argument('--out',type=Path,default=Path(__file__).parent);ap.add_argument('--init-only',action='store_true');ap.add_argument('--proxy',type=Path);ap.add_argument('--shift',type=float,default=0.);ap.add_argument('--production-shader',action='store_true');ap.add_argument('--pointer',action='store_true');args=ap.parse_args();args.out.mkdir(exist_ok=True,parents=True)
 width,height=1024,1536;handles=init(width,height);info={k:G.glGetString(v).decode() for k,v in [('vendor',0x1F00),('renderer',0x1F01),('version',0x1F02),('shading_language',0x8B8C)]};print(json.dumps(info))
 if args.init_only:return
 if args.production_shader:
  import re,hashlib
  global VERT,FRAG
  scene_source=(ROOT/'garden-scene.js').read_text()
  vertex=re.search(r'vertexShader:`(.*?)`',scene_source,re.S).group(1)
  fragment=re.search(r'fragmentShader:`(.*?)`',scene_source,re.S).group(1)
  VERT='#version 300 es\nprecision highp float;precision highp int;layout(location=0) in vec3 position;uniform mat4 projectionMatrix;uniform mat4 modelViewMatrix;\n'+vertex.replace('varying ','out ')
  FRAG='#version 300 es\nprecision highp float;precision highp int;out vec4 outputColor;\n'+fragment.replace('varying ','in ').replace('texture2D(','texture(').replace('gl_FragColor','outputColor')
  info['production_shader_sha256']=hashlib.sha256((vertex+fragment).encode()).hexdigest()
 p=program()
 if args.production_shader:
  near,far=.1,30.
  projection=np.array([[1/1.55,0,0,0],[0,1/2.325,0,0],[0,0,-2/(far-near),-(far+near)/(far-near)],[0,0,0,1]],np.float32)
  view=np.eye(4,dtype=np.float32);view[:3,3]=[-.1,-2.27,-10.]
  for name,matrix in [('projectionMatrix',projection),('modelViewMatrix',view)]:
   data=np.ascontiguousarray(matrix.T);G.glUniformMatrix4fv(G.glGetUniformLocation(p,name.encode()),1,0,data.ctypes.data)
  field=np.zeros((128,3),np.float64);velocity=field.copy();grid=np.array([[-1.45+(i%8)*3.1/7,-.055+(i//8)*4.65/15] for i in range(128)]);pointer=np.array([-.45,2.9]);dt=1/60
  if args.pointer:
   for step in range(120):
    delta=grid-pointer;d=np.linalg.norm(delta,axis=1);influence=np.maximum(0,1-d/.65)**2
    fx=influence*delta[:,0]/(d+.06)*.32;fy=influence*delta[:,1]/(d+.06)*.06
    velocity[:,0]+=(fx-35*field[:,0]-10*velocity[:,0])*dt;velocity[:,1]+=(fy-35*field[:,1]-10*velocity[:,1])*dt
    field+=velocity*dt;length=np.linalg.norm(field,axis=1);field*=np.minimum(1,.016/np.maximum(length,1e-30))[:,None]
  displacement=np.ascontiguousarray(field.astype(np.float32));G.glUniform3fv(G.glGetUniformLocation(p,b'deformation[0]'),128,displacement.ctypes.data)
  info['maximum_field_displacement_world']=float(np.linalg.norm(field,axis=1).max());info['pointer_world']=pointer.tolist() if args.pointer else None;info['simulated_frames']=120 if args.pointer else 0
  assert info['maximum_field_displacement_world']<=.016000001
 rgba=np.asarray(Image.open(args.assets/'poster.png').convert('RGBA'));assert rgba.shape==(height,width,4)
 # Exact 1:1 rest sampling: GL texture origin is bottom-left.
 pixels=np.ascontiguousarray(rgba[::-1]);tex=U();G.glGenTextures(1,C.byref(tex));G.glBindTexture(0x0DE1,tex);G.glTexParameteri(0x0DE1,0x2801,0x2601);G.glTexParameteri(0x0DE1,0x2800,0x2601);G.glTexParameteri(0x0DE1,0x2802,0x812F);G.glTexParameteri(0x0DE1,0x2803,0x812F);G.glTexImage2D(0x0DE1,0,0x8058,width,height,0,0x1908,0x1401,pixels.ctypes.data);G.glUniform1i(G.glGetUniformLocation(p,b'beauty'),0);G.glUniform3f(G.glGetUniformLocation(p,b'displacement'),args.shift,0,0)
 meshes=[upload_mesh(*hair_mesh(args.assets/'groom.bin.gz'))];manifest=json.loads((args.assets/'manifest.json').read_text());raw=gzip.decompress((args.assets/'ornaments.bin.gz').read_bytes())
 for g in manifest['groups']:
  verts=np.frombuffer(raw,dtype='<f4',count=g['vertices']*3,offset=g['offset']).reshape(-1,3)+np.array(g['origin']);inds=np.frombuffer(raw,dtype='<u4',count=g['indices'],offset=g['offset']+g['vertices']*36);meshes.append(upload_mesh(verts,inds))
 if args.proxy:
  raw=gzip.decompress(args.proxy.read_bytes());n,m=struct.unpack_from('<II',raw);verts=np.frombuffer(raw,dtype='<f4',offset=8,count=n*3).reshape(-1,3);inds=np.frombuffer(raw,dtype='<u4',offset=8+n*12,count=m);assert len(raw)==8+n*12+m*4;meshes.append(upload_mesh(verts,inds));info['proxy_vertices']=n
 G.glViewport(0,0,width,height);G.glDisable(0x0BE2);G.glDisable(0x0B44);G.glDisable(0x0BD0);G.glEnable(0x0B71);G.glDepthFunc(0x0203);G.glDepthMask(1);G.glClearColor(0,0,0,0);G.glClear(0x4000|0x0100)
 for vao,count in meshes:G.glBindVertexArray(vao);G.glDrawElements(0x0004,count,0x1405,None)
 G.glFinish();error=G.glGetError();assert not error,f'GL error {hex(error)}';render=np.empty((height,width,4),np.uint8);G.glReadPixels(0,0,width,height,0x1908,0x1401,render.ctypes.data);render=render[::-1].copy();rgb=render[...,:3].astype(float)+(255-render[...,3:4]);expected=rgba[...,:3].astype(float)*(rgba[...,3:4]/255)+(255-rgba[...,3:4]);error=np.abs(rgb-expected);mask=rgba[...,3]>.01*255
 info.update({'width':width,'height':height,'meshes':len(meshes),'shift_world':args.shift,'mean_abs_rgb_white':float(error.mean()),'foreground_mean_abs_rgb_white':float(error[mask].mean()),'p99_abs_rgb_white':float(np.percentile(error,99)),'max_abs_rgb_white':float(error.max()),'pixels_error_gt_3_fraction':float((error.max(axis=2)>3).mean()),'mean_abs_alpha':float(np.abs(render[...,3].astype(float)-rgba[...,3]).mean()),'max_abs_alpha':float(np.abs(render[...,3].astype(float)-rgba[...,3]).max()),'expected_visible_pixels':int(mask.sum()),'render_visible_pixels':int((render[...,3]>2).sum())})
 suffix='-proxy' if args.proxy else '';suffix+='-shift' if args.shift else '';suffix+=('-production-hover' if args.pointer else '-production-rest') if args.production_shader else '';Image.fromarray(np.clip(rgb,0,255).astype('uint8')).save(args.out/('gpu-white'+suffix+'.png'));Image.fromarray(np.clip(error*5,0,255).astype('uint8')).save(args.out/('gpu-difference'+suffix+'.png'));(args.out/('gpu-result'+suffix+'.json')).write_text(json.dumps(info,indent=2));print(json.dumps(info,indent=2))
if __name__=='__main__':
 try:main()
 except Exception as e:print(f'GPU CHECK FAILED: {e}',file=sys.stderr);sys.exit(1)
