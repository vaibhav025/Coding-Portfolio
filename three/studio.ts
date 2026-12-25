import * as THREE from "three";
import { S, clamp, damp, mix, range, smooth } from "@/lib/stage";
import { skills } from "@/content/site";
import { NOISE, PAL, frac, marqueeTexture, ref, refSize, textTexture, track, visH } from "./util";

const VS = "varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";

/** Lightbox face: off-white, black type, TV static, and a channel-split slice glitch. */
export function signMaterial(map: THREE.Texture, seed: number, snow = 0) {
  return new THREE.ShaderMaterial({
    uniforms: { uMap: { value: map }, uOn: { value: 0 }, uLit: { value: 1 }, uGl: { value: 0 }, uSnow: { value: snow }, uT: { value: 0 }, uSeed: { value: seed }, uAsp: { value: 1 }, uEm: { value: PAL.emerald }, uMint: { value: PAL.mint } },
    vertexShader: VS,
    fragmentShader: /* glsl */ `varying vec2 v; uniform sampler2D uMap; uniform float uOn,uLit,uGl,uSnow,uT,uSeed,uAsp; uniform vec3 uEm,uMint;
      ${NOISE}
      float ink(vec2 p){return texture2D(uMap,clamp(p,.0,1.)).r;}
      void main(){
        float tk=floor(uT*22.); vec2 p=v; float sl=floor(v.y*mix(9.,17.,hash(vec2(tk,uSeed))));
        float j=(hash(vec2(sl,tk+uSeed))-.5); j*=step(.35,abs(j)*2.);
        p.x+=j*.34*uGl+sin(v.y*26.+uT*40.)*.012*uGl;
        float sp=.035*uGl;
        float a=ink(p+vec2(sp,0.)),b=ink(p),c=ink(p-vec2(sp,0.));
        float lamp=.74+.3*exp(-3.*dot((v-.5)*vec2(1.,.9),(v-.5)*vec2(1.,.9)));
        vec3 face=vec3(.80,.86,.835)*lamp;
        float n=hash(floor(v*vec2(150.*uAsp,150.))+floor(uT*18.)*vec2(3.1,7.7));
        face=mix(face,vec3(n*n*.62),uSnow);
        vec3 col=face*(1.-b*(1.-uSnow*.15));
        col=mix(col,uEm*1.2,clamp(a-b,0.,1.)*uGl); col=mix(col,uMint*1.1,clamp(c-b,0.,1.)*uGl);
        float ln=step(.965,hash(vec2(floor(v.y*42.),tk+uSeed)))*uGl; col=mix(col,mix(uEm,uMint,hash(vec2(sl,tk)))*1.1,ln);
        float e=min(min(v.x*uAsp,(1.-v.x)*uAsp),min(v.y,1.-v.y)); col*=smoothstep(.0,.035,e)*.94+.06;
        gl_FragColor=vec4(col*uOn*uLit+vec3(.0016,.0028,.0024),1.);
        #include <colorspace_fragment>
      }`,
  });
}

/** Neon outlines drawn as distance fields: a white-hot core, a coloured halo. */
const NEON_FRAG = /* glsl */ `
  float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
  float tri(vec2 p,vec2 a,vec2 b,vec2 c){return min(seg(p,a,b),min(seg(p,b,c),seg(p,c,a)));}
  float split(vec2 p){return min(tri(p,vec2(-.62,.70),vec2(.70,.70),vec2(.70,-.52)),tri(p,vec2(-.70,.52),vec2(-.70,-.70),vec2(.62,-.70)));}
  float hexa(vec2 p){p=abs(p);return abs(max(p.x*.866+p.y*.5,p.y)-.6);}
  float dia(vec2 p){p=abs(p);return min(abs(p.x+p.y-.75)*.707,abs(p.x+p.y-.3)*.707);}
  float brk(vec2 p){float t=tri(p,vec2(0.,.42),vec2(.38,-.26),vec2(-.38,-.26));vec2 q=vec2(abs(p.x),p.y);
    return min(t,min(min(seg(q,vec2(.5,.75),vec2(.75,.75)),seg(q,vec2(.75,.75),vec2(.75,.5))),min(seg(q,vec2(.5,-.7),vec2(.75,-.7)),seg(q,vec2(.75,-.7),vec2(.75,-.45)))));}
`;

export function makeStudio() {
  const group = new THREE.Group(), rig = new THREE.Group();
  group.add(rig);
  const box = new THREE.BoxGeometry(1, 1, 1), plane = new THREE.PlaneGeometry(1, 1);
  const shell = new THREE.MeshBasicMaterial({ color: "#050807" });
  type Sign = { o: THREE.Group; m: THREE.ShaderMaterial; next: number; until: number; at: number; k: number };
  const signs: Sign[] = [];
  const sign = (lines: string[], px: number, py: number, w: number, h: number, z: number, o: { rz?: number; ry?: number; snow?: number; size?: number; at: number; vertical?: boolean; parent?: THREE.Object3D }) => {
    const long = o.vertical ? h : w, short = o.vertical ? w : h, tw = 1024, th = Math.max(64, Math.round((1024 * short) / long));
    const map = textTexture(lines, { w: tw, h: th, size: o.size ?? Math.min(th * 0.62 / Math.max(1, lines.length * 0.72), 330), pad: 60 });
    const m = signMaterial(map, signs.length * 7.3 + 1, o.snow);
    m.uniforms.uAsp.value = long / short;
    const g = new THREE.Group(), W = refSize(w, z), H = refSize(h, z);
    const face = new THREE.Mesh(plane, m); face.scale.set(o.vertical ? H : W, o.vertical ? W : H, 1); face.position.z = 0.101;
    if (o.vertical) face.rotation.z = -Math.PI / 2;
    const b = new THREE.Mesh(box, shell); b.scale.set(W * 1.035, H * 1.05, 0.2);
    g.add(b, face); g.position.copy(ref(px, py, z)); g.rotation.set(0, o.ry ?? 0, o.rz ?? 0);
    (o.parent ?? rig).add(g);
    const s = { o: g, m, next: 1 + Math.random() * 3, until: 0, at: o.at, k: 1 };
    signs.push(s);
    return s;
  };
  sign(["BUILD IT"], 487, 228, 90, 70, -2.0, { at: 0.72, rz: 0.01 });
  sign(["VAIBHAV"], 451, 325, 198, 108, -1.9, { at: 0.6, rz: 0.07, ry: 0.08 });
  sign(["SELECTED", "WORK"], 538, 478, 276, 196, -2.0, { at: 0.55 });
  sign(["AI / LLM"], 756, 535, 98, 282, -1.75, { at: 0.66, rz: 0.1, ry: -0.32, vertical: true });
  sign(["WEB APPS"], 477, 624, 374, 106, -1.6, { at: 0.5, size: 200 });
  sign(["SHIP IT"], 873, 632, 78, 78, -1.6, { at: 0.75, snow: 0.55, ry: -0.12 });
  sign([" "], 304, 600, 116, 158, -2.2, { at: 0.7, snow: 1, rz: 0.05, ry: 0.35 });
  sign([" "], 700, 548, 44, 260, -2.15, { at: 0.68, snow: 1, rz: 0.03 });

  // Poster with a hypnotic spiral of tiles
  const posterU = { uT: { value: 0 }, uOn: { value: 0 }, uGrey: { value: 0 }, uEm: { value: PAL.emerald }, uMint: { value: PAL.mint }, uDeep: { value: PAL.deep } };
  const poster = new THREE.Mesh(plane, new THREE.ShaderMaterial({
    uniforms: posterU, vertexShader: VS,
    fragmentShader: /* glsl */ `varying vec2 v; uniform float uT,uOn,uGrey; uniform vec3 uEm,uMint,uDeep;
      ${NOISE}
      void main(){ vec2 p=(v-vec2(.56,.47))*vec2(1.,1.42); float r=length(p),a=atan(p.y,p.x);
        a+=.55*sin(r*9.-uT*.5); float l=log(r+.02);
        float arm=a/6.2832*9.+l*2.6-uT*.12; float seg=l*7.+a*.7+uT*.35;
        vec2 id=vec2(floor(arm),floor(seg+.4*sin(arm*3.))); vec2 f=vec2(fract(arm),fract(seg+.4*sin(arm*3.)));
        float tile=smoothstep(.04,.12,f.x)*smoothstep(.62,.5,f.x)*smoothstep(.05,.2,f.y)*smoothstep(.95,.8,f.y);
        float lit=.25+.75*hash(id); float shade=.5+.5*f.y; float sh=smoothstep(.62,.8,f.x)*.18;
        vec3 c=mix(uDeep,mix(uEm,uMint,step(.62,hash(id+3.))),step(.3,hash(id+9.)))*tile*lit*shade+uDeep*sh;
        c=mix(c,vec3(dot(c,vec3(.33)))*1.1,uGrey); c*=smoothstep(.0,.05,r)*1.05;
        float e=min(min(v.x,1.-v.x),min(v.y,1.-v.y)); c*=smoothstep(0.,.012,e);
        gl_FragColor=vec4(c*uOn+vec3(.0012,.002,.0017),1.);
        #include <colorspace_fragment>
      }`,
  }));
  poster.position.copy(ref(657, 246, -2.5)); poster.scale.set(refSize(176, -2.5), refSize(252, -2.5), 1); poster.rotation.z = -0.005; rig.add(poster);
  const pb = new THREE.Mesh(box, shell); pb.position.copy(poster.position); pb.position.z -= 0.1; pb.scale.set(poster.scale.x * 1.02, poster.scale.y * 1.02, 0.18); rig.add(pb);

  // Tubes
  const tubes = ([[272, 250, 158, 0.53, 0.52], [899, 290, 176, -0.22, 0.56], [84, 358, 62, -0.86, 0.62], [1112, 344, 100, 0.62, 0.64]] as const).map(([x, y, w, r, at]) => {
    const m = new THREE.MeshBasicMaterial({ color: "#000" });
    const o = new THREE.Mesh(box, m); o.position.copy(ref(x, y, -1.9)); o.scale.set(refSize(w, -1.9), refSize(17, -1.9), 0.09); o.rotation.z = r; rig.add(o);
    return { m, at, o, x: o.position.x };
  });

  // Cables: drops from the ceiling and slack loops
  const cable = new THREE.MeshBasicMaterial({ color: "#1c2623" });
  const wires = new THREE.Group(); rig.add(wires);
  const wire = (pts: [number, number, number][]) => wires.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => ref(x, y, z))), 60, 0.006, 5), cable));
  for (const x of [98, 126, 150, 170, 206, 795, 965, 978, 1004, 1030, 1056, 1082]) { const b = 330 + ((x * 37) % 290), s = ((x * 13) % 40) - 20; wire([[x, 40, -2.4], [x + s * 0.3, b * 0.6, -2.4], [x + s, b, -2.4]]); }
  wire([[170, 230, -2.3], [196, 330, -2.3], [262, 385, -2.3], [330, 350, -2.3], [350, 300, -2.3]]);
  wire([[180, 380, -2.2], [230, 440, -2.2], [320, 474, -2.2], [400, 455, -2.2]]);
  wire([[112, 460, -2.2], [130, 560, -2.2], [190, 645, -2.2], [270, 670, -2.2]]);
  wire([[748, 262, -2.2], [800, 340, -2.2], [870, 420, -2.2], [960, 458, -2.2]]);
  wire([[806, 470, -2.2], [870, 500, -2.2], [950, 490, -2.2], [1040, 420, -2.2], [1060, 330, -2.2]]);
  wire([[915, 640, -2], [980, 630, -2], [1030, 570, -2], [1045, 480, -2]]);

  const ringM = new THREE.MeshBasicMaterial({ color: "#50C878", transparent: true });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.0035, 6, 160), ringM); ring.position.copy(ref(585, 480, -0.7)); ring.rotation.set(1.18, 0.35, 0.3); rig.add(ring);

  // Marquee
  const mq = marqueeTexture("WE BUILD / TEST / SHIP / REPEAT / ");
  const mU = { uMap: { value: mq.map }, uA: { value: 0 }, uOff: { value: 0 }, uRep: { value: 1 }, uGl: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Color("#f2fffb") } };
  const mqMat = new THREE.ShaderMaterial({
    uniforms: mU, transparent: true, depthWrite: false, vertexShader: VS,
    fragmentShader: `varying vec2 v; uniform sampler2D uMap; uniform float uA,uOff,uRep,uGl,uT; uniform vec3 uC; ${NOISE}
      void main(){float sl=floor(v.y*9.); vec2 p=vec2(v.x*uRep+uOff+(hash(vec2(sl,floor(uT*20.)))-.5)*.02*uGl,v.y);
      float cut=1.-uGl*.8*step(.86,hash(vec2(floor(v.x*uRep*42.),floor(uT*9.))))*step(.45,v.y);
      gl_FragColor=vec4(uC,texture2D(uMap,p).r*uA*cut);
      #include <colorspace_fragment>
      }`,
  });
  const mz = -2.9, mh = refSize(64, mz) / 0.82, mw = 22; mU.uRep.value = mw / (mh * mq.ratio);
  const marquee = new THREE.Mesh(new THREE.PlaneGeometry(mw, mh), mqMat); marquee.position.copy(ref(555, 398, mz)); marquee.rotation.z = -0.012; group.add(marquee);

  // Big neon squares that fly out of the dark and past the camera
  const flyU = () => ({ uC: { value: PAL.emerald.clone() }, uA: { value: 0 }, uW: { value: 0.012 } });
  const flies = [0, 1].map((i) => {
    const u = flyU();
    const o = new THREE.Mesh(plane, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, depthTest: i === 1, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: VS,
      fragmentShader: `varying vec2 v; uniform vec3 uC; uniform float uA,uW; ${NEON_FRAG}
        void main(){float d=split((v-.5)*2.2); float core=smoothstep(uW,uW*.35,d),h=exp(-d*20.)*.85+exp(-d*5.5)*.20;
        float e=smoothstep(1.1,.86,max(abs(v.x-.5),abs(v.y-.5))*2.2);
        gl_FragColor=vec4((uC*h*1.7+mix(uC,vec3(1.),.82)*core*2.4)*uA*e,1.);
        #include <colorspace_fragment>
        }`,
    }));
    o.renderOrder = 20; group.add(o);
    return { o, u, off: i * 0.5 };
  });

  // Small drifting glyphs, one instanced draw
  const N = S.low ? 24 : 60, gg = new THREE.InstancedBufferGeometry();
  gg.index = plane.index; gg.setAttribute("position", plane.attributes.position); gg.setAttribute("uv", plane.attributes.uv); gg.instanceCount = N;
  const ip: number[] = [], ia: number[] = [], ic: number[] = [];
  const R = (i: number, k: number) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
  for (let i = 0; i < N; i++) {
    ip.push((R(i, 1) - 0.5) * 7.4, (R(i, 2) - 0.5) * 4, mix(-3, 1.3, R(i, 3)));
    ia.push(i % 7 === 0 ? 0.3 : mix(0.06, 0.14, R(i, 4)), i % 4, R(i, 5) * 6.28, R(i, 6));
    const c = [PAL.emerald, PAL.deep, PAL.mint, PAL.emerald][i % 4].clone().multiplyScalar(i % 4 === 1 ? 2.4 : i % 7 === 0 ? 1.7 : 0.8); ic.push(c.r, c.g, c.b);
  }
  gg.setAttribute("iP", new THREE.InstancedBufferAttribute(new Float32Array(ip), 3)); gg.setAttribute("iA", new THREE.InstancedBufferAttribute(new Float32Array(ia), 4)); gg.setAttribute("iC", new THREE.InstancedBufferAttribute(new Float32Array(ic), 3));
  const gU = { uT: { value: 0 }, uA: { value: 0 }, uX: { value: 1 }, uS: { value: 0 } };
  const glyphs = new THREE.Mesh(gg, new THREE.ShaderMaterial({
    uniforms: gU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 iP,iC; attribute vec4 iA; varying vec2 v; varying vec3 c; varying float k,f; uniform float uT,uX,uS;
      void main(){v=uv;c=iC;k=iA.y;float t=uT*(.12+.2*iA.w);vec3 p=iP;p.x*=uX;p.y=mod(p.y+t*.35+uS*(.4+iA.w)+2.4,4.8)-2.4;p.x+=sin(t*1.7+iA.z)*.18;
      float a=iA.z+t*(iA.w-.5)*3.;mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));f=.55+.45*step(.12,fract(uT*(.3+iA.w)+iA.z));
      vec3 q=vec3(m*position.xy*iA.x*1.5,0.);float y=t*1.3+iA.z;q=vec3(q.x*cos(y),q.y,q.x*sin(y));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p+q,1.);}`,
    fragmentShader: `varying vec2 v; varying vec3 c; varying float k,f; uniform float uA; ${NEON_FRAG}
      void main(){vec2 p=(v-.5)*2.1;float d=k<.5?split(p):k<1.5?hexa(p):k<2.5?dia(p):brk(p);float w=max(.05,fwidth(d)*1.1);
      gl_FragColor=vec4(c*(smoothstep(w,w*.3,d)*1.5+exp(-d*9.)*.28)*smoothstep(1.05,.9,max(abs(p.x),abs(p.y)))*uA*f,1.);
      #include <colorspace_fragment>
      }`,
  })); glyphs.frustumCulled = false; glyphs.renderOrder = 15; group.add(glyphs);

  // Skill signs: one lightbox per category
  const skillRig = new THREE.Group(); group.add(skillRig);
  const first = signs.length;
  const LAY: [number, number, number, number, number, number][] = [[850, 158, 300, 84, 0.05, -0.2], [782, 262, 316, 84, -0.035, -0.12], [900, 366, 268, 88, 0.03, -0.24], [786, 474, 280, 84, 0.045, -0.12], [866, 580, 224, 90, -0.03, -0.22]];
  skills.forEach((s, i) => { const [x, y, w, h, rz, ry] = LAY[i]; sign([s.sign], x, y, w, h, -0.9 - (i % 2) * 0.3, { at: 0, rz, ry, parent: skillRig }); });
  const lit = skills.map(() => 0);

  const flick = (p: number, seed: number) => (p <= 0 ? 0 : p >= 1 ? 1 : (Math.sin(p * 61 + seed) > 0.1 - p * 1.1 ? 1 : 0.12) * Math.min(1, p * 1.6));
  const v = new THREE.Vector3();
  return { group, update() {
    group.visible = S.bc > 0.05 && S.cd < 0.92;
    if (!group.visible) return;
    const t = S.t, off = 1 - smooth(S.cd, 0.02, 0.16), after = smooth(S.content, 0, 0.55), arrive = smooth(S.content, 0.5, 1); // the old signs leave before the new ones light
    const media = S.marks.projects ? smooth(S.y, S.marks.projects.top - 0.8 * S.h, S.marks.projects.top) : 0, dark = S.bc < 0.49; // before the flash only the first glyphs may show
    const power = (at: number, seed: number) => flick(range(S.bc, at + 0.02, at + 0.2), seed) * off;
    const cine = 1 - after;
    rig.visible = !dark && after < 0.98 && off > 0;
    const fit = clamp(S.aspect / 1.18, 0.42, 1);
    rig.scale.setScalar(fit * (1 - after * 0.12)); rig.position.set(S.px * -0.05, S.py * 0.03 + (fit < 0.8 ? 0.1 : 0), -after * 2.4);
    const dim = mix(1, 0, after);
    signs.forEach((s, i) => {
      const u = s.m.uniforms; u.uT.value = t;
      if (t > s.next) { s.until = t + 0.15 + Math.random() * 0.15; s.next = t + 2.5 + Math.random() * 6; }
      const born = S.bc < 1 && S.bc > 0.5 ? 1 - range(S.bc, s.at + 0.2, s.at + 0.3) : 0;
      u.uGl.value = S.reduced ? 0 : t < s.until ? 1 : i < first ? born * 0.8 : 0;
      if (i < first) { u.uOn.value = power(s.at, i); u.uLit.value = dim * 0.92; }
    });
    skillRig.visible = S.skills > 0.01 && arrive > 0.01;
    if (skillRig.visible) {
      const slot = S.aspect < 0.95 ? track("skills-slot") : null;
      if (S.aspect < 0.95 && !slot) skillRig.visible = false;
      if (slot) { const k = Math.min(slot.w / refSize(440, 0), slot.h / refSize(620, 0)); skillRig.scale.setScalar(k); skillRig.position.set(slot.x - ref(826, 0).x * k, slot.y - ref(0, 370).y * k, 0); }
      else { const e = Math.max(0.72, Math.min(1, S.aspect / 1.4)); skillRig.scale.setScalar(e); skillRig.position.set((S.aspect / 1.505 - 1) * 1.25 + S.px * 0.05 + (1 - e) * 1.2, S.py * -0.04 - (1 - S.skills) * 0.7, 0); }
      skills.forEach((_, i) => {
        lit[i] = damp(lit[i], S.skill === i ? 1 : 0, 9, S.dt);
        const s = signs[first + i], u = s.m.uniforms;
        u.uOn.value = smooth(Math.min(arrive, S.skills), i * 0.1, 0.5 + i * 0.1) * off; u.uLit.value = mix(0.045, 1.04, lit[i]);
        s.o.position.z = -0.9 - (i % 2) * 0.3 + lit[i] * 0.28;
        s.o.scale.setScalar(Math.max(0.0001, 1 - smooth(S.projects, i * 0.05, 0.4 + i * 0.05))); // gone before the light of the Projects chapter can show them as dark boxes
        if (lit[i] > 0.15 && lit[i] < 0.5 && S.skill === i && !S.reduced) u.uGl.value = 0.8;
      });
    }
    posterU.uT.value = t; posterU.uOn.value = power(0.64, 3) * dim; posterU.uGrey.value = damp(posterU.uGrey.value, Math.sin(t * 0.35) > 0.45 ? 1 : 0, 6, S.dt);
    const spread = Math.max(1, S.aspect / 1.505);
    tubes.forEach((k, i) => { k.o.position.x = k.x * spread; const p = power(k.at - 0.02, i * 5); k.m.color.setRGB(0.93, 1, 0.97).multiplyScalar(p * mix(1.25, 0, after)); });
    wires.scale.x = spread; cable.color.setRGB(0.012, 0.02, 0.017).multiplyScalar(smooth(S.bc, 0.6, 0.9) * off * mix(2, 0.6, after));
    ringM.opacity = power(0.7, 9) * 0.7 * cine; ring.rotation.z = 0.3 + t * 0.06;
    // the marquee also makes one last dim pass across the top as the lights go out
    const sweep = S.cd > 0.45;
    mU.uT.value = t; mU.uOff.value = t * 0.02 + S.y / S.h * 0.05; mU.uGl.value = Math.sin(t * 1.3) > 0.93 || (S.bc < 1 && S.bc > 0.6) ? 1 : 0;
    if (S.reduced) mU.uGl.value = 0;
    mU.uA.value = sweep ? 0.16 * smooth(S.cd, 0.5, 0.62) * (1 - smooth(S.cd, 0.78, 0.9)) : power(0.62, 4) * mix(1, 0.0, after);
    marquee.position.y = sweep ? mix(1.55, 3, smooth(S.cd, 0.6, 0.92)) : ref(0, 398, mz).y; marquee.scale.setScalar(sweep ? 1.5 : fit < 0.8 ? 0.8 : 1);
    flies.forEach((f, i) => {
      const cyc = 7.5, k = ((t / cyc + f.off) % 1), e = k * k;
      f.o.visible = !S.reduced && S.bc > 0.9 && S.cd < 0.1 && after < 0.6;
      const z = mix(-9, 5, e); f.o.position.set(Math.sin(i * 3 + Math.floor(t / cyc + f.off)) * 0.45 + mix(-0.2, 0.25, e), 0.12 + (i ? 0.3 : 0), z);
      f.o.scale.setScalar(S.aspect < 0.85 ? 1.15 : 2.1); f.o.rotation.set(0.05, mix(-0.3, 0.16, e), 0.06 + (i ? 1.2 * (1 - e) : 0));
      f.u.uA.value = smooth(k, 0.12, 0.4) * (1 - smooth(z, S.aspect < 0.85 ? 1.6 : 2.6, S.aspect < 0.85 ? 3.4 : 4.7)) * (1 - after / 0.6) * off; f.u.uW.value = 0.017;
    });
    gU.uT.value = t; gU.uX.value = spread; gU.uS.value = S.y / S.h * 0.25;
    gU.uA.value = smooth(S.bc, 0.15, 0.7) * off * mix(1, mix(S.mobile ? 0.06 : 0.1, 0.05, media), after); // faint once there is text to read
    frac(0, 0, 0, v); void visH;
  } };
}
