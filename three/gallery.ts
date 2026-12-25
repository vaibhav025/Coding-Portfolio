import * as THREE from "three";
import { S, clamp, mix, smooth } from "@/lib/stage";
import { NOISE, PAL, frac, marqueeTexture, ref, refSize, textTexture, visH } from "./util";

const TILT = 0.21; // 12 degrees
/** Facets bend each colour channel by a different amount, then read a banded green world through it. */
function glass(facets: boolean, clearness: number) {
  return new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: !facets,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uClear: { value: clearness }, uMint: { value: PAL.mint }, uEm: { value: PAL.emerald }, uDeep: { value: PAL.deep }, uEver: { value: PAL.evergreen } },
    vertexShader: `varying vec3 vN,vP; varying vec3 vO; void main(){vN=normalMatrix*normal;vO=position;vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader: /* glsl */ `
      varying vec3 vN,vP,vO; uniform float uT,uA,uClear; uniform vec3 uMint,uEm,uDeep,uEver;
      ${NOISE}
      vec3 band(float x){ x=fract(x); vec3 c=mix(vec3(.96,1.,.985),uMint,smoothstep(.0,.2,x)); c=mix(c,uEm,smoothstep(.22,.38,x)); c=mix(c,uDeep,smoothstep(.40,.52,x)); c=mix(c,uEver*.35,smoothstep(.54,.64,x)); c=mix(c,uEm*1.1,smoothstep(.72,.80,x)); return mix(c,vec3(.96,1.,.985),smoothstep(.84,.97,x)); }
      void main(){
        vec3 V=normalize(vP);
        vec3 N=${facets ? "normalize(cross(dFdx(vP),dFdy(vP)))" : "normalize(vN)"};
        if(dot(N,V)>0.) N=-N;
        float f=pow(1.-abs(dot(N,V)),${facets ? "2.2" : "2.0"});
        vec3 r1=refract(V,N,.60),r2=refract(V,N,.655),r3=refract(V,N,.71);
        vec3 D=normalize(vec3(.62,.5,-.3)); float s=${facets ? "2.3" : "1.35"};
        float o=dot(vP,vec3(.5,.35,.2))*${facets ? ".9" : ".35"}+uT*.03;
        vec3 a=band(dot(r1,D)*s+o),b=band(dot(r2,D)*s+o),c=band(dot(r3,D)*s+o);
        vec3 col=vec3(a.r,b.g,c.b);
        { // keep the split, but fold every hue back into the palette
          float L=dot(col,vec3(.3,.5,.2)); vec3 pal=mix(uEver*.3,uDeep,smoothstep(.0,.16,L)); pal=mix(pal,uEm,smoothstep(.14,.42,L)); pal=mix(pal,uMint,smoothstep(.45,.75,L)); pal=mix(pal,vec3(.97,1.,.99),smoothstep(.8,.97,L)); col=mix(col,pal,.84); }
        float id=${facets ? "hash(floor(N.xy*23.)+floor(N.z*17.))" : "smoothstep(.62,.8,fbm(vO.xy*1.6+3.))"};
        float grain=(hash(gl_FragCoord.xy)-.5)*.04;
        float strong=${facets ? "smoothstep(.38,.62,id)" : "id"};
        float al=mix(uClear,.96,strong);
        col=mix(mix(vec3(.92,1.,.97),uMint,.4),col,mix(.25,1.,strong))+grain*strong;
        vec3 R=reflect(V,N); float sp=smoothstep(.90,.985,dot(R,normalize(vec3(-.3,.75,.6))));
        col+=sp*1.1; col=mix(col,vec3(1.),f*.75); al=clamp(max(al,max(f,sp)),0.,1.)*uA;
        gl_FragColor=vec4(col,al);
        #include <colorspace_fragment>
      }`,
  });
}

export function makeGallery() {
  const group = new THREE.Group(), wall = new THREE.Group();
  const z = -3.2;
  const { map, ratio } = marqueeTexture("AI / ML / WEB / LLM / ");
  const rowH = refSize(182, z) / 0.86; // texture height that gives the reference's cap height
  const W = 26;
  const row = (tex: THREE.Texture, r: number, h: number, color: THREE.Color, y: number, dir: number, a: number, dz = 0) => {
    const t = tex.clone(); t.needsUpdate = true; t.repeat.set(W / (h * r), 1);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uMap: { value: t }, uC: { value: color }, uA: { value: 0 }, uOff: { value: 0 }, uRep: { value: W / (h * r) } },
      vertexShader: "varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 v; uniform sampler2D uMap; uniform vec3 uC; uniform float uA,uOff,uRep;
        void main(){float k=texture2D(uMap,vec2(v.x*uRep+uOff,v.y)).r; gl_FragColor=vec4(uC,k*uA);
        #include <colorspace_fragment>
        }`,
    });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(W, h), m);
    o.position.set(0, y, dz); wall.add(o);
    return { o, u: m.uniforms, dir, a, y };
  };
  const pitch = refSize(214, z);
  const rows = [-3, -2, -1, 0, 1, 2, 3].map((i) => row(map, ratio, rowH, i % 2 ? PAL.evergreen : PAL.soft, -i * pitch + refSize(20, z), i % 2 ? 1 : -1, i % 2 ? 1 : 0.95, i % 2 ? 0.02 : 0));
  wall.position.z = z; wall.rotation.set(0, -0.13, TILT);
  const small = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.22), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uMap: { value: textTexture(["SHIPPED"], { w: 820, h: 180, size: 190, pad: 4 }) }, uA: { value: 0 } },
    vertexShader: "varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec2 v; uniform sampler2D uMap; uniform float uA; void main(){gl_FragColor=vec4(.001,.003,.002,texture2D(uMap,v).r*uA);\n#include <colorspace_fragment>\n}",
  }));
  small.renderOrder = 2;
  group.add(wall, small);

  // Cut stones: irregular double cones
  const stone = (sides: number, seed: number) => {
    const p: THREE.Vector3[] = [], rnd = (i: number) => 0.82 + 0.36 * (Math.abs(Math.sin(seed * 91.7 + i * 47.3) * 437.5) % 1);
    for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2; p.push(new THREE.Vector3(Math.cos(a) * rnd(i), Math.sin(a) * rnd(i + 9), 0.12 * Math.sin(i * 2.1))); }
    const f = new THREE.Vector3(0.12, -0.18, 0.62), b = new THREE.Vector3(-0.15, 0.1, -0.6), v: number[] = [];
    for (let i = 0; i < sides; i++) for (const t of [f, b]) for (const q of [p[i], p[(i + 1) % sides], t]) v.push(q.x, q.y, q.z);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
    return g;
  };
  const c1 = new THREE.Mesh(stone(8, 1), glass(true, 0.3)), c2 = new THREE.Mesh(stone(5, 3), glass(true, 0.3));
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.6, 0.235, 220, 36, 2, 3), glass(false, 0.5));
  for (const m of [c1, c2, knot]) { m.renderOrder = 5; group.add(m); }
  const glint = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), new THREE.ShaderMaterial({
    uniforms: { uEm: { value: PAL.emerald } }, side: THREE.DoubleSide,
    vertexShader: "varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec3 p; uniform vec3 uEm; void main(){float k=smoothstep(.0,.5,abs(p.x)); gl_FragColor=vec4(mix(uEm*.22,uEm*1.15,k),1.);\n#include <colorspace_fragment>\n}",
  }));
  group.add(glint);

  const v = new THREE.Vector3();
  let gx = 0;
  return { group, update() {
    const inn = smooth(S.ab, 0.2, 0.85), out = smooth(S.bc, 0.3, 0.47);
    group.visible = S.ab > 0.15 && S.bc < 0.49;
    if (!group.visible) return;
    const quiet = S.read * (1 - smooth(S.bc, 0, 0.25)); // step back while there is something to read
    const phone = S.aspect < 0.85, ws = phone ? 0.62 : 1;
    wall.scale.setScalar(ws);
    wall.position.y = mix(-3.2, 0, smooth(S.ab, 0.25, 0.9)) + S.py * 0.05; wall.position.x = -S.px * 0.06;
    rows.forEach((r) => {
      r.u.uOff.value = r.dir * (S.t * 0.012 + S.y / S.h * 0.11) + (r.dir > 0 ? 0.13 : 0.52);
      r.u.uA.value = r.a * mix(0, 1, inn) * mix(0.1 + 0.9 * smooth(S.ab, 0.55, 1), 1, 0) * (1 - quiet * (r.dir > 0 ? 0.93 : 0.72)) * (1 - out * 0.35);
    });
    const edge = Math.max(0.62, S.aspect / 1.505);
    const pop = (o: THREE.Mesh, p: THREE.Vector3, s: number, a: number, fade: number) => {
      o.position.copy(p); o.scale.setScalar(Math.max(0.0001, s * smooth(S.ab, a, a + 0.3) * (1 - out)));
      const u = (o.material as THREE.ShaderMaterial).uniforms; u.uT.value = S.t; u.uA.value = 1 - quiet * fade;
      o.visible = u.uA.value > 0.02;
    };
    if (phone) frac(0.14, 0.17, -1, v); else { v.copy(ref(146, 232, -1)); v.x *= edge; }
    v.y += Math.sin(S.t * 0.6) * 0.04 + S.read * 0.3;
    pop(c1, v, phone ? 0.4 : refSize(128, -1), 0.62, 1); c1.rotation.set(Math.sin(S.t * 0.2) * 0.3, S.t * 0.12, S.t * 0.07);
    if (phone) frac(0.88, 0.8, -0.4, v); else { v.copy(ref(806, 716, 0.3)); v.x *= edge; }
    v.y += Math.sin(S.t * 0.7 + 2) * 0.03 + S.read * 0.5;
    pop(c2, v, phone ? 0.2 : refSize(68, 0.3), 0.68, 1); c2.rotation.set(0.2, S.t * -0.15, S.t * 0.1);
    v.copy(ref(1004, 470, -0.7)); v.x *= edge; v.y += Math.sin(S.t * 0.5 + 1) * 0.04 + S.read * 0.6;
    pop(knot, v, phone ? 0.0001 : refSize(92, -0.7), 0.65, 1); knot.rotation.set(0.5 + S.t * 0.09, S.t * 0.13, 0.3);
    const k = small.material as THREE.ShaderMaterial; k.uniforms.uA.value = smooth(S.ab, 0.75, 1) * (1 - quiet) * (1 - out);
    small.position.copy(ref(905, 632, -1.4)); small.position.x *= edge; small.visible = !phone; small.scale.setScalar(refSize(320, -1.4));
    small.rotation.y = -0.1;
    // a thin green blade of light crosses every few seconds
    gx = (S.t * 0.11) % 1; const g = clamp(gx / 0.32), tr = S.bc > 0.1 ? smooth(S.bc, 0.1, 0.45) : -1;
    glint.visible = !S.reduced && ((gx < 0.32 && quiet < 0.5 && S.ab > 0.95) || tr > 0);
    const q = tr > 0 ? mix(0.25, 0.8, tr) : g;
    glint.position.set(mix(-1, 1, q) * visH(0.6) * S.aspect * 0.6, mix(-0.4, 0.55, q), 0.6);
    glint.scale.set(0.055, 0.62, 0.02); glint.rotation.set(0, S.t * 2.2, tr > 0 ? -0.02 : -0.35);
  } };
}
