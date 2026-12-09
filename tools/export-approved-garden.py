"""Browser export of the approved, unchanged Blender groom and botanical meshes."""
import bpy, gzip, struct, json, math
from pathlib import Path
from mathutils import Vector,Matrix
out=Path(__file__).resolve().parents[1]/'assets'/'garden';out.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene;bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get()
def cv(v):return (v.x,v.z,-v.y)
hair=bpy.data.objects['FINISHED BLONDE GROOM'];splines=hair.data.splines;nodes=49
payload=bytearray(struct.pack('<II',len(splines),nodes))
for s in splines:
 payload.extend(struct.pack('<B',s.material_index))
 for pt in list(s.points)[::2]:
  p=hair.matrix_world@Vector(pt.co[:3]);payload.extend(struct.pack('<hhh',*[round(x*4096) for x in cv(p)]))
(out/'groom.bin.gz').write_bytes(gzip.compress(payload,compresslevel=9,mtime=0))
# Atlas colours are baked into vertex colours, retaining the actual editable petal meshes.
img=next(i for i in bpy.data.images if 'petal-tissue-atlas' in i.name);pixels=list(img.pixels);iw,ih=img.size
roots=[o for o in scene.objects if o.type=='EMPTY' and o.name.startswith(('Cosmos ·','Orchid ·','Butterfly 0'))]
groups={}
for o in scene.objects:
 if o.hide_render or o.name==hair.name or o.type not in ['MESH','CURVE']:continue
 if o.name=='Suspension cord':continue
 root=o
 while root.parent and root.parent.name!='MANNEQUIN ASSEMBLY':root=root.parent
 if root.name=='MANNEQUIN ASSEMBLY' or (root.parent and root.parent.name=='MANNEQUIN ASSEMBLY'):key='Mannequin';origin=Vector((0,0,0))
 elif root in roots:
  hinge=o
  while hinge.parent and not hinge.name.startswith('Butterfly · wing hinge'):hinge=hinge.parent
  key=hinge.name if hinge.name.startswith('Butterfly · wing hinge') else root.name
  origin=(hinge if key==hinge.name else root).matrix_world.translation.copy()
 else:continue
 if key not in groups:groups[key]={'name':key,'root':root.name,'origin':cv(origin),'positions':[],'normals':[],'colors':[],'indices':[],'butterfly':root.name.startswith('Butterfly 0'),'hinge':key.startswith('Butterfly · wing hinge')}
 g=groups[key];obj=o.evaluated_get(dg);mesh=obj.to_mesh();mesh.calc_loop_triangles();offset=len(g['positions'])//3
 mat=o.data.materials[0] if o.data.materials else None;col=mat.diffuse_color[:3] if mat else (.1,.1,.1)
 if mat and mat.use_nodes:
  bs=mat.node_tree.nodes.get('Principled BSDF')
  if bs:col=bs.inputs['Base Color'].default_value[:3]
 colors=mesh.color_attributes.get('BotanicalColor');uv=mesh.uv_layers.get('Petal photographic UV');uvs={}
 if uv:
  for loop in mesh.loops:uvs[loop.vertex_index]=uv.data[loop.index].uv.copy()
 normalmatrix=obj.matrix_world.to_3x3().inverted().transposed()
 for v in mesh.vertices:
  pos=obj.matrix_world@v.co-origin;n=(normalmatrix@v.normal).normalized();c=list(colors.data[v.index].color[:3]) if colors else list(col)
  if uv and v.index in uvs:
   u,w=uvs[v.index];ix=min(iw-1,max(0,int(u*iw)));iy=min(ih-1,max(0,int(w*ih)));tex=pixels[(iy*iw+ix)*4:(iy*iw+ix)*4+3]
   c=[c[j]*(.4+.6*tex[j]) for j in range(3)]
  g['positions'].extend(cv(pos));g['normals'].extend(cv(n));g['colors'].extend(c)
 for tri in mesh.loop_triangles:g['indices'].extend(offset+i for i in tri.vertices)
 obj.to_mesh_clear()
# Binary mesh sections avoid slow JSON parsing and large text payloads.
manifest={'groups':[],'source':'textured-hair-garden.blend','strands':len(splines),'nodes':nodes,'scale':4096,'camera':{'position':[.1,2.27,10],'target':[.1,2.27,0],'height':4.65}}
binary=bytearray()
for g in groups.values():
 meta={k:g[k] for k in ['name','root','origin','butterfly','hinge']};meta['vertices']=len(g['positions'])//3;meta['indices']=len(g['indices']);meta['offset']=len(binary)
 for name in ['positions','normals','colors']:binary.extend(struct.pack('<'+'f'*len(g[name]),*g[name]))
 binary.extend(struct.pack('<'+'I'*len(g['indices']),*g['indices']));manifest['groups'].append(meta)
cord=bpy.data.objects['Cord attachment · plate local'];manifest['cord']=cv(cord.matrix_world.translation)
(out/'ornaments.bin.gz').write_bytes(gzip.compress(binary,compresslevel=9,mtime=0));(out/'manifest.json').write_text(json.dumps(manifest,separators=(',',':')))
print('EXPORT',len(splines),'fibres',len(groups),'groups',len(binary),'mesh bytes')

# Preserve the authored taper, rather than guessing a new tip profile in JS.
radii=bytearray()
for spline in splines:
 for point in list(spline.points)[::2]:radii.extend(struct.pack("<H",round(max(0,min(1,point.radius))*65535)))
(out/"radii.bin.gz").write_bytes(gzip.compress(radii,mtime=0))
