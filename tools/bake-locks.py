import bpy,json,gzip,struct,sys,time
import numpy as np
from pathlib import Path
from scipy.spatial import cKDTree
out=Path(__file__).resolve().parents[1]/'assets/garden/layers';out.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene;source=bpy.data.objects['FINISHED BLONDE GROOM'];splines=list(source.data.splines)
# The master groom was authored as 32 sections: four depth layers x eight columns.
# Keep all original positions/materials/radii, regrouping only the ownership.
locks=[];arrays=[];worlds=[];guides=[]
for k in range(8):
 d=bpy.data.curves.new('Motion lock %02d'%k,'CURVE')
 for attr in ['dimensions','resolution_u','render_resolution_u','bevel_depth','bevel_resolution','fill_mode','twist_mode','resolution_u']:
  try:setattr(d,attr,getattr(source.data,attr))
  except (AttributeError,TypeError):pass
 for mat in source.data.materials:d.materials.append(mat)
 obj=bpy.data.objects.new('Motion lock %02d'%k,d);scene.collection.objects.link(obj);obj.matrix_world=source.matrix_world.copy();locks.append(obj)
 coords=[]
 for i in range(k,len(splines),8):
  s=splines[i];new=d.splines.new('POLY');new.points.add(len(s.points)-1);new.material_index=s.material_index
  co=np.empty(len(s.points)*4,dtype=np.float32);s.points.foreach_get('co',co);new.points.foreach_set('co',co)
  radii=np.empty(len(s.points),dtype=np.float32);s.points.foreach_get('radius',radii);new.points.foreach_set('radius',radii)
  coords.append(co.reshape(-1,4)[:,:3])
 a=np.stack(coords);arrays.append(a);world=np.stack([a[:,:,0],a[:,:,2],-a[:,:,1]],axis=-1);worlds.append(world)
 guides.append(world.mean(axis=0)[np.round(np.linspace(0,world.shape[1]-1,12)).astype(int)].tolist())
 obj.visible_camera=False
 print('Built lock',k,len(coords),'fibres',flush=True)
source.hide_render=True
# Other geometry stays in shadows / indirect illumination, but never in hair alpha.
for o in scene.objects:
 if o.type in ['MESH','CURVE','CURVES','SURFACE','FONT','META'] and o not in locks:o.visible_camera=False
scene.cycles.samples=32;scene.render.resolution_percentage=100
scene.render.resolution_x=1024;scene.render.resolution_y=1536;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=True
cols,rows=96,144;xx,yy=np.meshgrid(np.linspace(-1.45,1.65,cols+1),np.linspace(-.055,4.595,rows+1));xy=np.stack([xx.ravel(),yy.ravel()],axis=1)
indices=[]
for j in range(rows):
 for i in range(cols):
  q=j*(cols+1)+i;indices.extend([q,q+1,q+cols+1,q+1,q+cols+2,q+cols+1])
indices=np.asarray(indices,dtype='<u4')
meshes=bytearray();meta=[]
for k,w in enumerate(worlds):
 points=w.reshape(-1,3);dist,idx=cKDTree(points[:,:2]).query(xy,k=8,workers=4);z=np.max(points[idx,2],axis=1)
 pos=np.stack([xy[:,0],xy[:,1],z],axis=1).astype('<f4');offset=len(meshes);meshes.extend(pos.tobytes());meshes.extend(indices.tobytes());meta.append({'name':'Lock %02d'%k,'offset':offset,'vertices':len(pos),'indices':len(indices),'guide':guides[k],'meanDepth':float(points[:,2].mean()),'fibres':len(w),'texture':'lock-%02d.png'%k})
(out/'lock-surfaces.bin.gz').write_bytes(gzip.compress(meshes,mtime=0));(out/'locks.json').write_text(json.dumps({'locks':meta,'nodes':12,'source':'textured-hair-garden.blend','method':'8 original groom columns, unchanged fibres, isolated Cycles camera visibility'},separators=(',',':')))
for k,obj in enumerate(locks):
 if (out/('lock-%02d.png'%k)).exists():
  print('RETAINED LOCK',k,flush=True);continue
 obj.visible_camera=True;scene.render.filepath=str(out/('lock-%02d.png'%k));bpy.ops.render.render(write_still=True);obj.visible_camera=False
 print('BAKED LOCK',k,flush=True)
