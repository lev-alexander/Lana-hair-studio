"""Render production lock shaders with EGL/GLES3. No browser automation."""
import importlib.util,ctypes as C,re,json,gzip,sys,math,argparse
from pathlib import Path
import numpy as np
from PIL import Image
repo=Path(__file__).resolve().parents[1];assets=repo/'assets/garden';layers=assets/'layers';out=repo/'qa-output';out.mkdir(exist_ok=True)
spec=importlib.util.spec_from_file_location('eglcheck',repo/'tools/gpu-render-check.py');egl=importlib.util.module_from_spec(spec);spec.loader.exec_module(egl);G=egl.G;U=egl.U
for name,ret,args in [('glBlendFunc',None,[U,U]),('glUniform1f',None,[C.c_int,C.c_float])]:egl.bind(G,name,ret,args)
shader=(repo/'hair-shaders.js').read_text()
def source(name):return re.search(r'export const '+name+r'=`(.*?)`;',shader,re.S).group(1)
def program(v,f):
 egl.VERT='#version 300 es\nprecision highp float;precision highp int;layout(location=0) in vec3 position;uniform mat4 projectionMatrix;uniform mat4 modelViewMatrix;\n'+source(v).replace('attribute vec2 reference;','layout(location=1) in vec2 reference;').replace('attribute float along;','layout(location=2) in float along;').replace('varying ','out ')
 egl.FRAG='#version 300 es\nprecision highp float;precision highp int;out vec4 outputColor;\n'+source(f).replace('varying ','in ').replace('texture2D(','texture(').replace('gl_FragColor','outputColor')
 return egl.program()
def upload(p,ix,ref,along=None):
 if along is None:along=np.zeros(len(p),np.float32)
 v=np.ascontiguousarray(np.concatenate([p,ref,along[:,None]],axis=1),np.float32);ix=np.ascontiguousarray(ix,np.uint32);vao=U();G.glGenVertexArrays(1,C.byref(vao));G.glBindVertexArray(vao);buf=(U*2)();G.glGenBuffers(2,buf);G.glBindBuffer(0x8892,buf[0]);G.glBufferData(0x8892,v.nbytes,v.ctypes.data,0x88E4)
 for loc,size,offset in [(0,3,0),(1,2,12),(2,1,20)]:G.glEnableVertexAttribArray(loc);G.glVertexAttribPointer(loc,size,0x1406,0,24,C.c_void_p(offset))
 G.glBindBuffer(0x8893,buf[1]);G.glBufferData(0x8893,ix.nbytes,ix.ctypes.data,0x88E4);return vao,len(ix)
def texture(path):
 rgba=np.asarray(Image.open(path).convert('RGBA'));pixels=np.ascontiguousarray(rgba[::-1]);t=U();G.glGenTextures(1,C.byref(t));G.glBindTexture(0x0DE1,t)
 for n,v in [(0x2801,0x2601),(0x2800,0x2601),(0x2802,0x812F),(0x2803,0x812F)]:G.glTexParameteri(0x0DE1,n,v)
 G.glTexImage2D(0x0DE1,0,0x1908,rgba.shape[1],rgba.shape[0],0,0x1908,0x1401,pixels.ctypes.data);return t

def along_y(y,guide):
 a=np.ones(len(y),np.float32);a[y>=guide[2][1]]=.16
 for i in range(2,len(guide)-1):
  sel=(y<=guide[i][1])&(y>=guide[i+1][1]);a[sel]=(i+(guide[i][1]-y[sel])/max(1e-5,guide[i][1]-guide[i+1][1]))/(len(guide)-1)
 return a

def draw(vao,n,tex):G.glBindTexture(0x0DE1,tex);G.glBindVertexArray(vao);G.glDrawElements(0x0004,n,0x1405,None)

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--frame',type=int,default=0);a=ap.parse_args();W,H=1024,1536;handles=egl.init(W,H);print(G.glGetString(0x1F01).decode())
 hp=program('HAIR_VERTEX','HAIR_FRAGMENT');op=program('OBJECT_VERTEX','OBJECT_FRAGMENT')
 near,far=.1,30.;projection=np.array([[1/1.55,0,0,0],[0,1/2.325,0,0],[0,0,-2/(far-near),-(far+near)/(far-near)],[0,0,0,1]],np.float32);view=np.eye(4,dtype=np.float32);view[:3,3]=[-.1,-2.27,-10.]
 for p in [hp,op]:
  G.glUseProgram(p)
  for name,m in [('projectionMatrix',projection),('modelViewMatrix',view)]:v=np.ascontiguousarray(m.T);G.glUniformMatrix4fv(G.glGetUniformLocation(p,name.encode()),1,0,v.ctypes.data)
 meta=json.loads((layers/'locks.json').read_text());m=json.loads((assets/'manifest.json').read_text());raw=gzip.decompress((assets/'ornaments.bin.gz').read_bytes())
 poses=json.loads((out/'stroke-frames.json').read_text());frame=next(f for f in poses['frames'] if f['frame']==a.frame);offset=np.array([[[o['x'],0,o['z']] for o in l] for l in frame['offsets']],np.float32)
 tx={k:texture(layers/('butterflies-rgb.webp' if k=='butterflies' else 'native-approved.webp')) for k in ['flowers','butterflies','mannequin']}
 G.glViewport(0,0,W,H);G.glDisable(0x0B44);G.glDisable(0x0BD0);G.glEnable(0x0B71);G.glDepthFunc(0x0203);G.glDepthMask(1);G.glClearColor(0,0,0,0);G.glClear(0x4000|0x0100);G.glDisable(0x0BE2);G.glUseProgram(op)
 flower_draws=[]
 for g in m['groups']:
  p=np.frombuffer(raw,'<f4',g['vertices']*3,g['offset']).reshape(-1,3).copy()+g['origin'];ref=np.stack([(p[:,0]+1.45)/3.1,(p[:,1]+.055)/4.65],axis=1)
  if not g['butterfly'] and g['name']!='Mannequin' and a.frame:
   best=min(range(8),key=lambda k:abs(np.interp(g['origin'][1],np.array(meta['locks'][k]['guide'])[::-1,1],np.array(meta['locks'][k]['guide'])[::-1,0])-g['origin'][0]));f=along_y(np.array([g['origin'][1]]),meta['locks'][best]['guide'])[0]*11;i=min(10,int(f));t=f-i;p+=offset[best,i]*(1-t)+offset[best,i+1]*t
  if g['butterfly'] and a.frame:
   i=int(g['root'][-2:])-1;roll=[-.42,.6,-.32][i];axis=np.array([-math.sin(roll),math.cos(roll)*math.sin(math.pi/2+.15),-math.cos(roll)*math.cos(math.pi/2+.15)]);time=a.frame/60;intro=min(1,time/1.1);phase=i*2.3
   if g['hinge']:
    hingeNum=0 if g['name']=='Butterfly · wing hinge' else int(g['name'].split('.')[-1]);side=1 if hingeNum%2==0 else -1;angle=side*.48*(math.sin(time*(12+i)+phase)-math.sin(phase))*intro;q=p-g['origin'];p=q*math.cos(angle)+np.cross(axis,q)*math.sin(angle)+np.outer(q@axis,axis)*(1-math.cos(angle))+g['origin']
   q=p-g['origin'];angle=.10*math.sin(time*.7+phase)*intro;c,s=math.cos(angle),math.sin(angle);q[:,[0,1]]=q[:,[0,1]]@np.array([[c,s],[-s,c]]);p=q+g['origin'];p+=np.array([(math.sin(time*.62+phase)-math.sin(phase))*.09,(math.cos(time*.79+phase)-math.cos(phase))*.10,math.sin(time*.45)*.08])*intro
  if g['butterfly']:p[:,2]+=.55
  ix=np.frombuffer(raw,'<u4',g['indices'],g['offset']+g['vertices']*36);vao,n=upload(p,ix,ref);kind='butterflies' if g['butterfly'] else 'mannequin' if g['name']=='Mannequin' else 'flowers'
  if kind=='flowers':flower_draws.append((vao,n,tx[kind]))
  else:draw(vao,n,tx[kind])
 raw=gzip.decompress((layers/'lock-surfaces.bin.gz').read_bytes());G.glUseProgram(hp);G.glEnable(0x0BE2);G.glBlendFunc(1,0x0303);G.glDepthMask(0)
 for k in sorted(range(8),key=lambda k:meta['locks'][k]['meanDepth']):
  l=meta['locks'][k];p=np.frombuffer(raw,'<f4',l['vertices']*3,l['offset']).reshape(-1,3);ix=np.frombuffer(raw,'<u4',l['indices'],l['offset']+l['vertices']*12);ref=np.stack([(p[:,0]+1.45)/3.1,(p[:,1]+.055)/4.65],axis=1);along=along_y(p[:,1],l['guide']);vao,n=upload(p,ix,ref,along);v=np.ascontiguousarray(offset[k]);G.glUniform3fv(G.glGetUniformLocation(hp,b'offsets[0]'),12,v.ctypes.data);draw(vao,n,texture(layers/l['texture']))
 G.glUseProgram(op);G.glDisable(0x0BE2);G.glDepthMask(1)
 for vao,n,tex in flower_draws:draw(vao,n,tex)
 G.glFinish();error=G.glGetError();assert not error,hex(error);rgba=np.empty((H,W,4),np.uint8);G.glReadPixels(0,0,W,H,0x1908,0x1401,rgba.ctypes.data);rgba=rgba[::-1];rgb=np.clip(rgba[:,:,:3].astype(float)+(255-rgba[:,:,3:4]),0,255).astype(np.uint8);Image.fromarray(rgb).save(out/('layered-frame-%03d.png'%a.frame));print('Rendered',a.frame)
if __name__=='__main__':main()
