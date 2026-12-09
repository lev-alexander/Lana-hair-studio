// Independent source-groom locks. Stroke velocity, not a screen-space radial warp,
// supplies the impulse. Coupled nodes carry that impulse down hanging lengths.
export class LockPhysics {
  constructor(locks) {
    this.locks=locks; this.nodes=locks[0].guide.length;this.count=locks.length;
    this.offsets=locks.map(()=>Array.from({length:this.nodes},()=>({x:0,y:0,z:0})));
    this.velocities=locks.map(()=>Array.from({length:this.nodes},()=>({x:0,z:0})));
    this.time=0;this.lastStroke=-99;
  }
  stroke(from,to,seconds=.016) {
    const dx=to.x-from.x,dy=to.y-from.y,len2=dx*dx+dy*dy;
    const speedX=Math.max(-7,Math.min(7,dx/Math.max(seconds,.008)));
    const speed=Math.min(8,Math.hypot(dx,dy)/Math.max(seconds,.008));
    if(speed<.015)return;
    for(let k=0;k<this.count;k++)for(let n=3;n<this.nodes;n++) {
      const p=this.locks[k].guide[n],o=this.offsets[k][n],v=this.velocities[k][n];
      const x=p[0]+o.x,y=p[1];
      const t=len2>1e-9?Math.max(0,Math.min(1,((x-from.x)*dx+(y-from.y)*dy)/len2)):1;
      const cx=from.x+t*dx,cy=from.y+t*dy;
      const d=Math.hypot((x-cx)*1.15,y-cy),radius=.42;
      const hit=Math.max(0,1-d/radius)**2;
      const part=Math.tanh((x-cx)*12);
      // Horizontal strokes carry locks with the brush; vertical strokes part them.
      const push=Math.abs(speedX)>.18?speedX*.32:part*speed*.20;
      const rootWeight=Math.min(1,(n-2)/3);
      v.x+=Math.max(-2.1,Math.min(2.1,push))*hit*rootWeight*Math.min(1,seconds*35);
      v.z+=Math.min(.5,speed*.07)*hit*rootWeight*Math.min(1,seconds*35);
    }
    this.lastStroke=this.time;
  }
  step(dt) {
    dt=Math.min(Math.max(dt,0),.04);this.time+=dt;
    // Small fixed substeps remain stable under dropped frames on phones.
    const steps=Math.max(1,Math.ceil(dt/.008)),h=dt/steps;
    for(let step=0;step<steps;step++) {
      for(let k=0;k<this.count;k++) {
        const a=this.offsets[k],v=this.velocities[k];
        const force=[];
        for(let n=0;n<this.nodes;n++) {
          if(n<3){force.push([0,0]);continue;}
          const prev=a[n-1],next=a[Math.min(n+1,this.nodes-1)],o=a[n];
          const stiffness=21-5*n/(this.nodes-1)+(k%3)*1.2,damping=4.8;
          const coupling=38;
          force.push([-stiffness*o.x-damping*v[n].x+coupling*((prev.x+next.x)*.5-o.x),
                      -stiffness*o.z-damping*v[n].z+coupling*((prev.z+next.z)*.5-o.z)]);
        }
        for(let n=3;n<this.nodes;n++) {
          v[n].x+=force[n][0]*h;v[n].z+=force[n][1]*h;
          a[n].x+=v[n].x*h;a[n].z+=v[n].z*h;
          const limit=.19*(n-2)/(this.nodes-3);
          if(Math.abs(a[n].x)>limit){a[n].x=Math.sign(a[n].x)*limit;v[n].x*=-.18;}
          a[n].z=Math.max(-.045,Math.min(.07,a[n].z));
        }
      }
    }
  }
  at(k,along) {
    const f=Math.max(0,Math.min(1,along))*(this.nodes-1),i=Math.floor(f),t=f-i;
    const a=this.offsets[k][Math.max(0,i-1)],b=this.offsets[k][i],c=this.offsets[k][Math.min(i+1,this.nodes-1)],d=this.offsets[k][Math.min(i+2,this.nodes-1)];
    const sample=key=>.5*(2*b[key]+(-a[key]+c[key])*t+(2*a[key]-5*b[key]+4*c[key]-d[key])*t*t+(-a[key]+3*b[key]-3*c[key]+d[key])*t*t*t);
    return {x:sample('x'),y:0,z:sample('z')};
  }
  reset(){for(const a of this.offsets)for(const p of a)p.x=p.y=p.z=0;for(const a of this.velocities)for(const p of a)p.x=p.z=0;}
}
export function alongAtY(y,guide) {
  if(y>=guide[2][1])return .16;
  for(let i=2;i<guide.length-1;i++)if(y<=guide[i][1]&&y>=guide[i+1][1]){
    return (i+(guide[i][1]-y)/Math.max(1e-5,guide[i][1]-guide[i+1][1]))/(guide.length-1);
  }
  return 1;
}
