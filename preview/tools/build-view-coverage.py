from pathlib import Path
import numpy as np,json,gzip,struct
from scipy.spatial import cKDTree
root=Path(__file__).resolve().parents[1]/'assets'/'garden'
b=gzip.decompress((root/'groom.bin.gz').read_bytes());count,nodes=struct.unpack_from('<II',b)
a=np.ndarray((count,),dtype=[('material','u1'),('positions','<i2',(nodes,3))],buffer=b,offset=8)
points=a['positions'].reshape(-1,3).astype(np.float32)/4096
m=json.loads((root/'manifest.json').read_text());b=gzip.decompress((root/'ornaments.bin.gz').read_bytes())
for g in m['groups']:
 p=np.frombuffer(b,'<f4',g['vertices']*3,g['offset']).reshape(-1,3)+g['origin'];points=np.concatenate([points,p])
cols,rows=128,192
x=np.linspace(-1.45,1.65,cols+1);y=np.linspace(-.055,4.595,rows+1)
xx,yy=np.meshgrid(x,y);xy=np.stack([xx.ravel(),yy.ravel()],axis=1)
dist,idx=cKDTree(points[:,:2]).query(xy,k=8,workers=4)
z=np.max(points[idx,2],axis=1)-.015
positions=np.stack([xy[:,0],xy[:,1],z],axis=1).astype('<f4')
indices=[]
for j in range(rows):
 for i in range(cols):
  a=j*(cols+1)+i;indices.extend([a,a+1,a+cols+1,a+1,a+cols+2,a+cols+1])
indices=np.asarray(indices,dtype='<u4')
payload=struct.pack('<II',len(positions),len(indices))+positions.tobytes()+indices.tobytes()
(root/'coverage.bin.gz').write_bytes(gzip.compress(payload,mtime=0))
print('Coverage surface',len(positions),'vertices',len(indices)//3,'triangles, actual projected depth range',float(z.min()),float(z.max()))
