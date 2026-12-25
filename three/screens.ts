import * as THREE from "three";
import { S, clamp, damp, mix } from "@/lib/stage";
import { websites } from "@/content/site";
import { PAL, track } from "./util";

const VS = "varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
function siteMaterial(tex: THREE.Texture) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uMap: { value: tex }, uImg: { value: 1.45 }, uGot: { value: 0 }, uAsp: { value: 1.5 }, uScroll: { value: 0 }, uA: { value: 0 }, uHot: { value: 0 }, uT: { value: 0 }, uEm: { value: PAL.emerald }, uMint: { value: PAL.mint } },
    vertexShader: VS,
    fragmentShader: `varying vec2 v; uniform sampler2D uMap; uniform float uImg,uGot,uAsp,uScroll,uA,uHot,uT; uniform vec3 uEm,uMint;
      void main(){ float bar=.055; vec3 c; vec2 p=v;
        if(v.y>1.-bar){ c=vec3(.006,.014,.011); vec2 q=vec2(v.x*uAsp,(v.y-(1.-bar*.5))); for(int i=0;i<3;i++){c=mix(c,mix(uEm,uMint,float(i)*.4),smoothstep(.0095,.0072,length(q-vec2(.032+float(i)*.030,0.))));}
          vec2 b=abs(q-vec2(uAsp*.5,0.))-vec2(uAsp*.18,.0); c=mix(c,vec3(.03,.06,.05),smoothstep(.0135,.0115,length(max(b,0.)))); }
        else { float y=(1.-bar-v.y)/(1.-bar); float vis=min(1.,uImg/(uAsp/(1.-bar))); c=texture2D(uMap,vec2(v.x,1.-(y*vis+uScroll*(1.-vis)))).rgb*(.9+.12*uHot); c=mix(vec3(.004,.016,.011),c,uGot); }
        float e=min(min(v.x,1.-v.x)*uAsp,min(v.y,1.-v.y)); c=mix(c,mix(uEm*.8,uMint*1.15,uHot),smoothstep(.0048,.0026,e));
        c+=uMint*.10*smoothstep(.10,.0,abs(v.x+v.y*.35-1.7+uHot*1.6)); 
        gl_FragColor=vec4(c,uA);
        #include <colorspace_fragment>
      }`,
  });
}

export function makeScreens(gl: THREE.WebGLRenderer) {
  const group = new THREE.Group(), plane = new THREE.PlaneGeometry(1, 1), box = new THREE.BoxGeometry(1, 1, 1);
  const halo = (c: THREE.Color) => new THREE.Mesh(plane, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: c }, uA: { value: 0 } }, vertexShader: VS,
    fragmentShader: "varying vec2 v; uniform vec3 uC; uniform float uA; void main(){vec2 d=max(abs(v-.5)-vec2(.27,.30),0.);gl_FragColor=vec4(uC*exp(-length(d)*19.)*uA*smoothstep(.5,.36,max(abs(v.x-.5),abs(v.y-.5))),1.);\n#include <colorspace_fragment>\n}",
  }));
  const shell = () => new THREE.MeshBasicMaterial({ color: "#020605", transparent: true });
  const loader = new THREE.ImageLoader();
  const make = (id: string, m: THREE.ShaderMaterial, k: number, c: THREE.Color) => {
    const g = new THREE.Group(), face = new THREE.Mesh(plane, m), b = new THREE.Mesh(box, shell()), h = halo(c);
    face.position.z = 0.032; b.scale.z = 0.06; h.position.z = -0.12; h.renderOrder = 3; b.renderOrder = 6; face.renderOrder = 7; g.add(h, b, face); group.add(g);
    return { g, face, b, h, m, id, k, hot: 0, sc: 0, got: 0 };
  };
  const sites = websites.map((w, i) => {
    const t = new THREE.Texture();
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return { ...make(`site-${w.id}`, siteMaterial(t), i, PAL.deep), t, src: w.image };
  });
  /** The pictures are fetched one after the other while the reader is still a section or two away, and handed to the GPU at once. */
  let asked = false;
  const load = (i = 0) => {
    asked = true;
    const s = sites[i];
    if (s) loader.load(s.src, (img) => { s.t.image = img; s.t.needsUpdate = true; gl.initTexture(s.t); s.m.uniforms.uImg.value = img.width / img.height; s.got = 1; load(i + 1); }, undefined, () => load(i + 1));
  };
  return { group, update() {
    if (!asked && S.marks.skills && S.y > S.marks.skills.top - S.h) load();
    const on = S.sites > 0.001 && S.cd < 0.4;
    group.visible = on;
    if (!on) return;
    for (const s of sites) {
      const r = track(s.id);
      s.g.visible = !!r;
      if (!r) continue;
      s.m.uniforms.uGot.value = damp(s.m.uniforms.uGot.value, s.got, 6, S.dt); // an empty frame until its picture is here
      s.hot = damp(s.hot, S.hover[s.id] ?? 0, 7, S.dt);
      const u = s.m.uniforms, side = s.k % 2 ? 1 : -1;
      const bob = Math.sin(S.t * 0.8 + s.k * 2) * 0.02;
      s.g.position.set(r.x, r.y + bob + s.hot * 0.05, s.hot * 0.22);
      const away = clamp(r.v * 1.35, -1, 1) * (S.mobile ? 0.38 : 1); // swings to face you as it reaches the middle
      s.g.rotation.set(away * 0.42 - S.py * 0.05, (away * 1.0 + 0.13 * (1 - s.hot)) * side + S.px * 0.06, away * -0.06 * side);
      const far = Math.abs(away); s.g.position.z -= far * 0.9; s.g.position.x += far * 0.25 * side;
      s.sc = damp(s.sc, s.hot > 0.4 ? 0.5 - 0.5 * Math.cos(S.t * 0.55) : 0, 2.2, S.dt); u.uScroll.value = s.sc;
      const a = S.reduced ? 1 : clamp(1.35 - Math.abs(r.v) * 1.3);
      const vis = Math.min(1, S.sites * 2) * clamp(a * 1.6);
      s.face.scale.set(r.w, r.h, 1); s.b.scale.set(r.w * 1.012, r.h * 1.012, 0.06); s.h.scale.set(r.w * 1.85, r.h * 1.7, 1);
      u.uAsp.value = r.w / r.h; u.uA.value = vis; u.uHot.value = s.hot; u.uT.value += S.reduced ? 0 : S.dt * (1 + s.hot);
      (s.b.material as THREE.MeshBasicMaterial).opacity = vis;
      (s.h.material as THREE.ShaderMaterial).uniforms.uA.value = vis * mix(0.5, 1, s.hot);
    }
  } };
}
