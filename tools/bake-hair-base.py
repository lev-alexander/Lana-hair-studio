"""Isolated Cycles appearance bakes. Changes exist only in memory; source is never saved.
Other objects remain in shadow/indirect rays; only camera-ray visibility is changed.
"""
import bpy,json
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1];out=root/'assets/garden/layers'
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=32
scene.render.resolution_x=1024;scene.render.resolution_y=1536;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.image_settings.color_depth='8';scene.render.film_transparent=True
scene.camera.location=(.1,-10,2.27);scene.camera.rotation_euler=(Vector((.1,0,2.27))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
# Keep the source lighting, colour management, denoiser, and all material nodes unchanged.
geometry=[o for o in scene.objects if o.type in {'MESH','CURVE','SURFACE','META','FONT','VOLUME','CURVES'} and not o.hide_render]
original={o.name:{k:getattr(o,k) for k in ['visible_camera','visible_shadow','visible_diffuse','visible_glossy','visible_transmission','visible_volume_scatter']} for o in geometry}
def ancestry(o):
 result=[]
 while o:
  result.append(o.name);o=o.parent
 return result
selectors={
 'butterflies':lambda o:any(n.startswith('Butterfly 0') for n in ancestry(o)),
 'flowers':lambda o:any(n.startswith(('Cosmos ·','Orchid ·')) for n in ancestry(o)),
 'mannequin':lambda o:any(n=='MANNEQUIN ASSEMBLY' for n in ancestry(o)),
}
selectors={'hair-all':lambda o:o.name=='FINISHED BLONDE GROOM','mannequin':lambda o:any(n=='MANNEQUIN ASSEMBLY' for n in ancestry(o))}
metadata={'source':'textured-hair-garden.blend','camera_position':list(scene.camera.location),'samples':scene.cycles.samples,'denoising':scene.cycles.use_denoising,'view_transform':scene.view_settings.view_transform,'look':scene.view_settings.look,'passes':{}}
for name,select in selectors.items():
 active=[]
 for o in geometry:
  o.visible_camera=bool(original[o.name]['visible_camera'] and select(o))
  for flag in ['visible_shadow','visible_diffuse','visible_glossy','visible_transmission','visible_volume_scatter']:
   assert getattr(o,flag)==original[o.name][flag]
  if o.visible_camera:active.append(o.name)
 assert active,name
 bpy.context.view_layer.update();scene.render.filepath=str(out/(name+'.png'))
 print('ISOLATED PASS',name,len(active),'camera-visible native objects',flush=True)
 bpy.ops.render.render(write_still=True)
 metadata['passes'][name]={'objects':active,'camera_visible_objects':len(active),'other_rays_unchanged':True}
 (out/'bake-metadata.json').write_text(json.dumps(metadata,indent=2))
print('All isolated bakes complete; source blend NOT saved.',flush=True)
