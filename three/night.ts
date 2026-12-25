import * as THREE from "three";
import { S, mix, smooth } from "@/lib/stage";
import { PAL, ref, refSize, track } from "./util";

const SNOISE = /* glsl */ `
vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453);}
float gn(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}
`;
export function makeNight() {
  const group = new THREE.Group();
  const u = { uT: { value: 0 }, uA: { value: 0 }, uMint: { value: PAL.mint }, uEm: { value: PAL.emerald }, uDeep: { value: PAL.deep }, uEver: { value: PAL.evergreen } };
  const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(1, S.low ? 28 : 56), new THREE.ShaderMaterial({
    uniforms: u, transparent: true,
    vertexShader: `varying vec3 vN,vP,vO; uniform float uT; ${SNOISE}
      float R(vec3 n){return 1.+.36*gn(n*.85+vec3(0.,uT*.22,uT*.13))+.035*gn(n*1.7-uT*.2);}
      void main(){vec3 n=normalize(position),t=normalize(cross(n,vec3(.31,.93,.17))),b=cross(n,t);float e=.02;
      vec3 p=n*R(n),a=normalize(n+t*e),c=normalize(n+b*e);vec3 N=normalize(cross(a*R(a)-p,c*R(c)-p));if(dot(N,n)<0.)N=-N;
      vN=normalMatrix*N;vO=p;vec4 q=modelViewMatrix*vec4(p,1.);vP=q.xyz;gl_Position=projectionMatrix*q;}`,
    fragmentShader: /* glsl */ `varying vec3 vN,vP,vO; uniform float uT,uA; uniform vec3 uMint,uEm,uDeep,uEver;
      void main(){ vec3 N=normalize(vN),V=normalize(-vP); float nv=clamp(dot(N,V),0.,1.),f=1.-nv;
        vec3 r=refract(-V,N,.7);
        // clear dark core with soft coloured shapes refracted inside
        vec3 c=vec3(.0015,.006,.0045);
        float s1=smoothstep(.40,.30,length((r.xy-vec2(.20,.16)-.04*sin(uT*.4))*vec2(1.1,1.35))),s2=smoothstep(.55,.2,length((r.xy-vec2(.10,-.42))*vec2(.7,1.35)));
        c+=mix(uDeep*.42,uEm*.30,r.y*.5+.5)*s1*.42; c+=mix(uDeep,uEm,.55)*s2*.20;
        c*=1.-.75*smoothstep(.10,.06,abs(r.x*.8+r.y*.55+.10))*smoothstep(.5,.0,length(r.xy));
        // iridescent rim running through the palette
        float ph=atan(N.y,N.x)*.9+f*5.+uT*.25; vec3 ir=mix(uEm,uMint,.5+.5*sin(ph)); ir=mix(ir,uDeep*1.7,.5+.5*sin(ph*1.7+2.));
        c+=ir*pow(f,2.6)*1.1+uMint*pow(f,6.)*.9;
        // one bright streak
        vec3 R=reflect(-V,N); vec2 h=vec2(dot(R,normalize(vec3(.95,-.28,0.))),dot(R,normalize(vec3(.28,.95,.1))))-vec2(-.42,.36);
        c+=vec3(1.)*smoothstep(.13,.03,abs(h.x))*smoothstep(.42,.08,abs(h.y))*step(0.,R.z)*1.05;
        gl_FragColor=vec4(c,mix(.86,1.,f)*uA);
        #include <colorspace_fragment>
      }`,
  }));
  const shU = { uA: { value: 0 }, uC: { value: new THREE.Color("#2f5a49") } };
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: shU, transparent: true, depthWrite: false, vertexShader: "varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec2 v; uniform float uA; uniform vec3 uC; void main(){float d=length(v-.5)*2.;gl_FragColor=vec4(uC,pow(smoothstep(1.,.0,d),1.4)*uA);\n#include <colorspace_fragment>\n}",
  }));
  const lnU = { uP: { value: 0 }, uSolid: { value: 0 }, uA: { value: 0 }, uC: { value: PAL.emerald } };
  const line = new THREE.Mesh(new THREE.PlaneGeometry(refSize(1.6), refSize(302)), new THREE.ShaderMaterial({
    uniforms: lnU, transparent: true, depthWrite: false, vertexShader: "varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec2 v; uniform float uP,uSolid,uA; uniform vec3 uC; void main(){float y=1.-v.y; float d=max(step(.5,fract(y*24.)),step(y,uSolid)); gl_FragColor=vec4(uC,step(y,uP)*d*uA*.8);\n#include <colorspace_fragment>\n}",
  }));
  line.position.copy(ref(364, 368)); line.rotation.z = -0.095;
  group.add(blob, shadow, line);
  return { group, update() {
    group.visible = S.cd > 0.3; // set every frame, because Stage hides every world before the mirror pass
    lnU.uP.value = smooth(S.cd, 0.36, 0.64); lnU.uSolid.value = smooth(S.cd, 0.55, 0.8); lnU.uA.value = 1 - smooth(S.cd, 0.84, 0.97);
    line.visible = S.cd > 0.3 && S.cd < 0.99; line.position.x = ref(364, 0).x * Math.min(1, S.aspect / 1.1);
    const p = S.cd > 0.6 ? track("blob") : null;
    blob.visible = shadow.visible = !!p;
    if (!p) return;
    const rise = smooth(1 - p.v, 0.25, 0.95), float = Math.sin(S.t * 0.9) * 0.045, r = p.w / 2 / 1.02;
    u.uT.value = S.t; u.uA.value = smooth(rise, 0.05, 0.5);
    blob.position.set(p.x + S.px * 0.04, p.y - (1 - rise) * 0.7 + float + S.py * -0.03, 0); blob.scale.setScalar(Math.max(0.001, r * mix(0.7, 1, rise))); blob.rotation.set(S.t * 0.05, S.t * 0.08 + S.px * 0.2, 0);
    shadow.position.set(p.x, p.y - p.h / 2 - p.w * 0.43, -0.2);
    const k = mix(1.5, 1, rise) - float * 1.6; shadow.scale.set(p.w * 1.16 * k, p.w * 0.17 * k, 1); shU.uA.value = 0.62 * rise * (1 - float * 3);
  } };
}
