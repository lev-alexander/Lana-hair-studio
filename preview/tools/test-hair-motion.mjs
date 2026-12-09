import fs from 'node:fs';
import {LockPhysics} from '../hair-physics.js';
const locks=JSON.parse(fs.readFileSync(new URL('../assets/garden/layers/locks.json',import.meta.url))).locks;
const solver=new LockPhysics(locks),frames=[];let peaks=locks.map(()=>0),peakFrames=locks.map(()=>0),old={x:-.8,y:2.55};
for(let i=0;i<360;i++){
 if(i>=12&&i<=35){const p={x:-.8+(i-12)/23*1.6,y:2.55+.09*Math.sin((i-12)/23*Math.PI)};solver.stroke(old,p,1/60);old=p;}
 solver.step(1/60);
 for(let k=0;k<locks.length;k++){const m=Math.max(...solver.offsets[k].map(p=>Math.abs(p.x)));if(m>peaks[k]){peaks[k]=m;peakFrames[k]=i;}}
 if(i%8===0||[24,35,45,60,90,120,150,180,240,359].includes(i))frames.push({frame:i,offsets:structuredClone(solver.offsets)});
}
const rootMax=Math.max(...solver.offsets.flatMap(a=>a.slice(0,3).map(p=>Math.abs(p.x))));
const settled=Math.max(...solver.offsets.flat().map(p=>Math.abs(p.x)));
if(rootMax!==0||Math.max(...peaks)>.191||Math.max(...peaks)<.04||settled>.001)throw Error(JSON.stringify({peaks,rootMax,settled}));
if(new Set(peakFrames).size<4)throw Error('Locks did not receive travelling stroke at different times');
fs.mkdirSync(new URL('../qa-output/',import.meta.url),{recursive:true});
fs.writeFileSync(new URL('../qa-output/stroke-frames.json',import.meta.url),JSON.stringify({locks:locks.length,nodes:12,peaks,peakFrames,rootMax,settled,frames}));
console.log(JSON.stringify({peaks,peakFrames,rootMax,settled}));
