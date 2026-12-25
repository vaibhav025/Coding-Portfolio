import * as THREE from "three";
import { FontLoader, type FontData } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { S, clamp, mix, smooth } from "@/lib/stage";
import { PAL, frac, narrow, ref, refSize, visH } from "./util";
import archivo from "./archivo.json";

const back = (t: number) => { const c = 1.35, x = clamp(t) - 1; return 1 + (c + 1) * x * x * x + c * x * x; };

// letter, reference px (x, y), height px, depth, rotation; then phone position as stage fractions and size
const LETTERS: [string, number, number, number, number, [number, number, number], [number, number, number]][] = [
  ["V", 62, 268, 290, -0.7, [0.05, 0.42, 0.2], [0.17, 0.13, 0.17]],
  ["A", 236, 196, 176, -1.5, [0.12, -0.32, -0.16], [0.5, 0.085, 0.12]],
  ["I", 246, 402, 150, -2.2, [-0.1, 0.5, 0.3], [0.8, 0.12, 0.13]],
  ["B", 392, 170, 138, -2.6, [0.08, 0.3, 0.14], [0.1, 0.33, 0.1]],
  ["H", 712, 186, 158, -1.9, [-0.08, -0.4, -0.18], [0.92, 0.32, 0.12]],
  ["A", 842, 340, 176, -1.4, [0.1, -0.46, 0.24], [0.16, 0.76, 0.13]],
  ["V", 975, 428, 176, -1.7, [0.05, -0.5, -0.14], [0.86, 0.74, 0.14]],
];

export function makeDusk(env: THREE.Texture) {
  const group = new THREE.Group();
  const font = new FontLoader().parse(archivo as unknown as FontData);
  const white = new THREE.MeshStandardMaterial({ color: "#f3fbf8", roughness: 0.62, envMap: env, envMapIntensity: 0.42 });
  const side = new THREE.MeshStandardMaterial({ color: "#9fb8ae", roughness: 0.7, envMap: env, envMapIntensity: 0.3 });
  const letters = LETTERS.map(([ch, x, y, h, z, rot, m]) => {
    const g = new TextGeometry(ch, { font, size: 1, depth: 0.24, curveSegments: 14, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.018, bevelSegments: 4 });
    g.computeBoundingBox();
    const b = g.boundingBox!, c = b.getCenter(new THREE.Vector3());
    g.translate(-c.x, -c.y, -c.z);
    const k = 1 / (b.max.y - b.min.y); g.scale(k, k, k);
    const o = new THREE.Mesh(g, [white, side]); o.rotation.set(...rot); group.add(o);
    return { o, x, y, h, z, rot, m };
  });

  const sphereU = { uMint: { value: PAL.mint }, uEm: { value: PAL.emerald }, uEver: { value: PAL.evergreen } };
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.ShaderMaterial({
    uniforms: sphereU,
    vertexShader: "varying vec3 n; void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: /* glsl */ `varying vec3 n; uniform vec3 uMint,uEm,uEver;
      void main(){ vec3 N=normalize(n); float l=dot(N,normalize(vec3(.55,.12,.8)));
        vec3 c=mix(uEver*.5,uEm*.95,smoothstep(-.35,.45,l)); c=mix(c,uMint,smoothstep(.35,.72,l)); c=mix(c,vec3(.97,1.,.99),smoothstep(.72,.95,l));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }));
  const gloss = new THREE.MeshPhysicalMaterial({ color: "#040807", roughness: 0.12, clearcoat: 1, envMap: env, envMapIntensity: 0.55 });
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.62, 0.23, 180, 28, 2, 3), gloss);
  const cube = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 8, 0.18), gloss);
  group.add(sphere, knot, cube);

  const gridU = { uFade: { value: 1 }, uEm: { value: PAL.emerald }, uDeep: { value: PAL.deep }, uT: { value: 0 } };
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(60, 26), new THREE.ShaderMaterial({
    uniforms: gridU, transparent: true, depthWrite: false,
    vertexShader: "varying vec3 w; void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
    fragmentShader: /* glsl */ `varying vec3 w; uniform float uFade,uT; uniform vec3 uEm,uDeep;
      void main(){ vec2 g=vec2(w.x,w.z+uT*.05)/.72; vec2 d=fwidth(g); vec2 a=abs(fract(g-.5)-.5)/d;
        float line=1.-min(min(a.x,a.y)/1.15,1.); float near=1.-smoothstep(1.5,12.5,-w.z);
        float glow=exp(-min(a.x*d.x,a.y*d.y)*16.)*.10;
        float k=(line*(1.-smoothstep(.25,.9,max(d.x,d.y)))+glow)*near*near*uFade*(1.-smoothstep(4.,11.,abs(w.x)));
        gl_FragColor=vec4(mix(uDeep*1.3,uEm,near*.55),k*.62);
        #include <colorspace_fragment>
      }`,
  }));
  grid.rotation.x = -Math.PI / 2; grid.position.set(0, -1.32, -7);
  group.add(grid);

  const shard = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color("#D1F2EB").multiplyScalar(1.5) }));
  shard.scale.set(0.05, 0.9, 0.03); group.add(shard);

  const v = new THREE.Vector3();
  return { group, update() {
    group.visible = S.ab < 0.995;
    if (!group.visible) return;
    const phone = S.aspect < 0.85, out = smooth(S.ab, 0.1, 0.8), wide = S.aspect / 1.505, n = narrow();
    const inn = (a: number, b: number) => (S.reduced ? 1 : back(clamp((S.intro - a) / (b - a))));
    const drift = S.y / S.h; // camera eases in as the page starts to move
    const place = (o: THREE.Object3D, p: THREE.Vector3, size: number, i: number, a: number) => {
      // on the way out props shrink toward the character, as in the reference
      const k = inn(a, a + 0.45), s = size * (1 - out) * Math.max(0, k);
      const pull = mix(1, 0.52, out);
      o.position.set(p.x * pull * (1 + drift * 0.05 * (1 - out)) + S.px * 0.05 * (i % 2 ? 1 : 0.6), mix(p.y, p.y * 0.4 - 0.1, out) - S.py * 0.04, p.z - (1 - k) * 9 - out * 1.5);
      o.scale.setScalar(Math.max(0.0001, s));
    };
    letters.forEach((l, i) => {
      if (phone) frac(l.m[0], l.m[1], l.z, v); else { v.copy(ref(l.x, l.y, l.z)); v.x *= wide > 1 ? wide : n; }
      place(l.o, v, phone ? l.m[2] * visH(l.z) : refSize(l.h, l.z) * n, i, 0.2 + i * 0.05);
      const t = S.t * 0.5 + i * 1.7, spin = (1 - clamp(inn(0.2 + i * 0.05, 0.65 + i * 0.05))) * 1.6;
      l.o.rotation.set(l.rot[0] + Math.sin(t) * 0.035 + spin, l.rot[1] + Math.cos(t * 0.8) * 0.05 + spin, l.rot[2] + Math.sin(t * 0.7) * 0.025);
    });
    if (phone) frac(0.04, 0.9, -0.3, v); else { v.copy(ref(75, 676, -0.3)); v.x *= Math.max(1, wide) * (wide < 1 ? n : 1); }
    place(sphere, v, phone ? 0.42 : refSize(123, -0.3) * n, 0, 0); 
    if (phone) frac(0.9, 0.2, -1, v); else { v.copy(ref(935, 238, -1)); v.x *= wide > 1 ? wide : n; }
    place(knot, v, phone ? 0.2 : refSize(44, -1), 1, 0.08); knot.rotation.set(S.t * 0.16 + 0.6, S.t * 0.22, 0.4);
    if (phone) frac(1.0, 0.52, -1.2, v); else { v.copy(ref(1084, 440, -0.9)); v.x *= wide > 1 ? wide : n; }
    place(cube, v, phone ? 0.34 : refSize(104, -0.9), 0, 0.14); cube.rotation.set(0.35 + S.t * 0.08, -0.5 + S.t * 0.11, 0.2);
    gridU.uT.value = S.t; gridU.uFade.value = (1 - smooth(S.ab, 0.55, 0.95)) * clamp(S.intro * 2 + (S.reduced ? 1 : 0));
    const f = clamp((S.intro - 0.35) / 0.4);
    shard.visible = f > 0 && f < 1 && !S.reduced;
    shard.position.set(mix(-4, 4.5, f), mix(-1.2, 1.5, f), 1); shard.rotation.z = -1.05;
  } };
}
