export const HAIR_VERTEX=`
  uniform vec3 offsets[12];
  attribute vec2 reference;
  attribute float along;
  varying vec2 vUv;
  vec3 follow(float u) {
    float f=clamp(u,0.,1.)*11.;int a=int(floor(f));float t=fract(f);
    vec3 p0=offsets[max(0,a-1)],p1=offsets[a],p2=offsets[min(11,a+1)],p3=offsets[min(11,a+2)];
    return .5*((2.*p1)+(-p0+p2)*t+(2.*p0-5.*p1+4.*p2-p3)*t*t+(-p0+3.*p1-3.*p2+p3)*t*t*t);
  }
  void main(){vUv=reference;vec3 p=position+follow(along)*(1.-smoothstep(3.48,3.84,position.y));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}
`;
export const HAIR_FRAGMENT=`
  uniform sampler2D beauty;
  varying vec2 vUv;
  void main(){vec4 c=texture2D(beauty,vUv);if(c.a<.001)discard;gl_FragColor=vec4(c.rgb*c.a,c.a);}
`;
export const OBJECT_VERTEX=`
  attribute vec2 reference;varying vec2 vUv;
  void main(){vUv=reference;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
export const OBJECT_FRAGMENT=`
  uniform sampler2D beauty;varying vec2 vUv;
  void main(){vec4 c=texture2D(beauty,vUv);if(c.a<=0.)discard;gl_FragColor=vec4(c.rgb,1.);}
`;

export const BUTTERFLY_FRAGMENT=`
  uniform sampler2D beauty;
  uniform vec3 pastel;
  varying vec2 vUv;
  void main() {
    vec4 c=texture2D(beauty,vUv);
    if(c.a<=0.)discard;
    float lightness=dot(c.rgb,vec3(.2126,.7152,.0722));
    float wingMask=smoothstep(.12,.65,lightness);
    vec3 colour=mix(c.rgb,lightness*pastel,.8*wingMask);
    gl_FragColor=vec4(colour,1.);
  }
`;
