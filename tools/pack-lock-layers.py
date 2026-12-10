from pathlib import Path
import json
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt,binary_dilation
root=Path(__file__).resolve().parents[1]/'assets/garden/layers'
beauty=np.asarray(Image.open(root/'hair-all.png').convert('RGBA')).copy()
canonical=np.asarray(Image.open(root.parent/'poster.png').convert('RGBA'))
# Preserve the approved hair radiance and coverage wherever no independent object
# crosses it. In the occluded regions, the clean hair-only bake supplies the hidden hair.
foreground=np.zeros(beauty.shape[:2],bool)
for name in ['flowers','butterflies','mannequin']:foreground|=np.asarray(Image.open(root/(name+'.png')).convert('RGBA'))[:,:,3]>0
foreground=binary_dilation(foreground,iterations=2)
visible_hair=(~foreground)&(beauty[:,:,3]>0)
beauty[visible_hair]=canonical[visible_hair]
target=beauty[:,:,3].astype(np.float32)/255
alpha=np.stack([np.asarray(Image.open(root/('lock-%02d.png'%i)).convert('RGBA'))[:,:,3].astype(np.float32)/255 for i in range(8)])
density=-np.log1p(-np.minimum(alpha,.999999));total=density.sum(axis=0);wanted=-np.log1p(-np.minimum(target,.999999));ratio=np.divide(wanted,total,out=np.zeros_like(total),where=total>1e-8)
calibrated=-np.expm1(-density*ratio[None])
missing=(total<1e-8)&(target>0)
if np.any(missing):
 x=np.broadcast_to(np.arange(target.shape[1]),target.shape);col=np.clip(((x/target.shape[1]*3.1-1.45+.60)/1.2*8).astype(int),0,7)
 for i in range(8):sel=missing&(col==i);calibrated[i,sel]=target[sel]
for i in range(8):
 rgba=beauty.copy();rgba[:,:,3]=np.round(calibrated[i]*255).astype(np.uint8);rgba[rgba[:,:,3]==0,:3]=0
 Image.fromarray(rgba).save(root/('lock-%02d.webp'%i),lossless=True,method=6)
for name in ['flowers','butterflies','mannequin']:
 rgba=np.asarray(Image.open(root/(name+'.png')).convert('RGBA'));valid=rgba[:,:,3]>1;indices=distance_transform_edt(~valid,return_distances=False,return_indices=True);rgb=rgba[:,:,:3].copy();rgb[~valid]=rgb[indices[0][~valid],indices[1][~valid]]
 Image.fromarray(rgb).save(root/(name+'-rgb.webp'),lossless=True,method=6)
meta=json.loads((root/'locks.json').read_text())
for i,l in enumerate(meta['locks']):l['texture']='lock-%02d.webp'%i
meta['appearanceCalibration']='Each source lock alpha, optical-depth normalised to complete hair-only Cycles alpha; shared approved hair-only radiance at rest. Independent 3D deformation after input.'
(root/'locks.json').write_text(json.dumps(meta,separators=(',',':')))
actual=1-np.prod(1-np.round(calibrated*255)/255,axis=0)
print('Layer alpha mean absolute error after quantisation',float(np.abs(actual-target).mean()),'visible',float(np.abs(actual-target)[target>.01].mean()),'missing original samples',int(missing.sum()))
print('Web assets bytes',sum(p.stat().st_size for p in root.glob('*.webp')))
