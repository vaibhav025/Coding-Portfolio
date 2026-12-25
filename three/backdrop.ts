import * as THREE from "three";
import { S, smooth } from "@/lib/stage";
import { NOISE, PAL } from "./util";

/** Full-stage gradient behind everything. Every world is a slow blend of palette colours, never a flat fill. */
export function makeBackdrop() {
  const u = {
    uT: { value: 0 }, uAspect: { value: 1.5 }, uGal: { value: 0 }, uStu: { value: 0 }, uNight: { value: 0 }, uTint: { value: 0 }, uOff: { value: 1 },
    uMint: { value: PAL.mint }, uEm: { value: PAL.emerald }, uDeep: { value: PAL.deep }, uEver: { value: PAL.evergreen },
    uNi: { value: PAL.night }, uLift: { value: PAL.lift },
  };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}",
    fragmentShader: /* glsl */ `
      varying vec2 v; uniform float uT,uAspect,uGal,uStu,uNight,uTint,uOff; uniform vec3 uMint,uEm,uDeep,uEver,uNi,uLift;
      ${NOISE}
      void main(){
        vec2 p=(v-.5)*vec2(uAspect,1.);
        vec2 q=p+.16*vec2(sin(uT*.13+p.y*2.4),cos(uT*.11+p.x*2.));
        // dusk: a deep emerald heart falling to evergreen, with a slow drifting second light
        float r=length(q*vec2(.82,1.)-vec2(.0,.06));
        vec3 dusk=mix(uDeep*.62,uEver*.55,smoothstep(.0,.75,r));
        dusk+=uEm*.045*exp(-6.*dot(q-vec2(.5,.2),q-vec2(.5,.2)));
        dusk=mix(dusk,uEver*.22,smoothstep(.5,1.05,r));
        // mint: white-mint light sliding into emerald-tinted mint
        float g=fbm(q*1.1+vec2(uT*.03,-uT*.02));
        vec3 mint=mix(uMint,mix(uMint,uEm,.34),smoothstep(.35,.95,g*.75+.42*(p.x*.35-p.y*.55+.5)));
        mint=mix(mint,vec3(.93,1.,.975),.55*exp(-3.2*dot(q-vec2(-.12,.1),q-vec2(-.12,.1))));
        // studio: near black, a green breath behind the installation
        vec3 stu=vec3(.0009,.0024,.0018)+uDeep*.05*exp(-5.*dot(p*vec2(.8,1.),p*vec2(.8,1.)));
        stu+=uDeep*uTint*(.10*exp(-3.*dot(q-vec2(.55,.15),q-vec2(.55,.15)))+.06*exp(-4.*dot(q+vec2(.6,.25),q+vec2(.6,.25))));
        // night: a soft diagonal lift
        float d=smoothstep(-.7,.9,(-p.x*.55+p.y*.5)+.12*sin(uT*.1+p.x*1.5));
        vec3 ni=mix(uNi,uLift*1.5,d)+uDeep*.06*exp(-4.*dot(q-vec2(.3,.02),q-vec2(.3,.02)));
        stu*=uOff; vec3 c=mix(dusk,mint,uGal); c=mix(c,stu,uStu); c=mix(c,ni,uNight);
        // dither in display space, so dark gradients neither band nor sparkle
        c=pow(max(pow(max(c,0.),vec3(.4545))+(hash(gl_FragCoord.xy+fract(uT))-.5)/170.,0.),vec3(2.2));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false; m.renderOrder = -1000;
  return { mesh: m, update() {
    u.uT.value = S.t; u.uAspect.value = S.aspect;
    u.uGal.value = smooth(S.ab, 0.45, 0.92); u.uStu.value = smooth(S.bc, 0.45, 0.5); u.uNight.value = S.night;
    u.uTint.value = S.content; u.uOff.value = 1 - smooth(S.cd, 0.02, 0.14);
  } };
}
