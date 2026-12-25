import * as THREE from "three";
import { S, clamp, damp, mix } from "@/lib/stage";
import { projects, websites } from "@/content/site";
import { NOISE, PAL, textTexture, track } from "./util";

const VS = "varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
const ART: Record<string, string> = {
  // one commit fans out into six explanations, each carrying pulses
  rosetta: /* glsl */ `vec3 art(vec2 v){ vec3 c=uDeep*.10*(1.-v.y)+uEver*.25; float x=v.x*1.0,y=v.y; 
    for(int i=0;i<6;i++){float fi=float(i),k=(fi-2.5)*.145; float bend=smoothstep(.80,.40,y); float px=.5+k*bend+.012*sin(y*9.+uT*.6+fi)*bend; float d=abs(x-px);
      float on=smoothstep(.93,.90,y)*smoothstep(.20,.26,y); vec3 col=mix(uEm,uMint,mod(fi,2.)*.8);
      c+=col*(smoothstep(.0045,.0012,d)*.9+exp(-d*70.)*.16)*on; float q=fract(uT*.13+fi*.37); float py=mix(.88,.26,q); c+=mix(col,vec3(1.),.5)*exp(-length(vec2(d,(y-py)*1.25))*85.)*2.2*on;
      float e=length(vec2(x-(.5+k),(y-.235)*1.25)); c+=col*(smoothstep(.030,.026,e)*.95+exp(-e*30.)*.25); }
    float h=length(vec2(x-.5,(y-.89)*1.25)); c+=vec3(1.)*smoothstep(.043,.038,h)+uEm*exp(-h*13.)*.8; return c; }`,
  // two orbits trade places: lend, borrow, return
  jugaadhub: /* glsl */ `vec3 art(vec2 v){ vec2 p=(v-vec2(.5,.60))*vec2(.92,1.15); vec3 c=mix(uEver*.55,uDeep*.16,v.y);
    for(int i=0;i<7;i++){float fi=float(i),s=mod(fi,2.)*2.-1.; vec2 o=vec2(s*.105,0.); float r=.12+fi*.034; vec2 q=p-o; float d=abs(length(q)-r); vec3 col=s>0.?uEm:uMint;
      float a=atan(q.y,q.x)+uT*(.25+.05*fi)*s; float arc=smoothstep(-.35,.75,sin(a*(1.+mod(fi,3.)))); c+=col*(smoothstep(.0055,.0016,d)*.95+exp(-d*55.)*.12)*arc;
      vec2 m=r*vec2(cos(-uT*(.25+.05*fi)*s+fi),sin(-uT*(.25+.05*fi)*s+fi)); c+=mix(col,vec3(1.),.6)*smoothstep(.0145,.010,length(q-m)); }
    c+=uEm*.32*exp(-length(p)*7.); return c; }`,
  // pincode heatmap with a scan passing over it
  shelfsense: /* glsl */ `vec3 art(vec2 v){ vec2 g=v*vec2(10.,12.5)+vec2(0.,uT*.05*0.),id=floor(g),f=fract(g)-.5; float n=fbm(id*.34+uT*.07),k=smoothstep(.28,.72,n);
    float box=smoothstep(.45,.41,max(abs(f.x),abs(f.y))); vec3 col=mix(uEver*.7,uDeep,smoothstep(.0,.4,k)); col=mix(col,uEm,smoothstep(.4,.72,k)); col=mix(col,uMint,smoothstep(.76,.98,k));
    float sc=exp(-pow((v.y-fract(uT*.09)*1.4+.2)*9.,2.)); float ring=smoothstep(.05,.02,abs(length(f)-.24))*step(.93,hash(id+2.)); 
    return col*box*(.62+.5*sc)+uMint*ring*.8+uEver*.12; }`,
};

function posterMaterial(id: string, name: string, i: number) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uT: { value: i * 11 }, uA: { value: 0 }, uHot: { value: 0 }, uAsp: { value: 0.8 }, uTitle: { value: textTexture([name.toUpperCase()], { w: 1024, h: 190, size: 200, pad: 10, stretch: true }) }, uEm: { value: PAL.emerald }, uMint: { value: PAL.mint }, uDeep: { value: PAL.deep }, uEver: { value: PAL.evergreen } },
    vertexShader: VS,
    fragmentShader: `varying vec2 v; uniform float uT,uA,uHot,uAsp; uniform sampler2D uTitle; uniform vec3 uEm,uMint,uDeep,uEver; ${NOISE} ${ART[id]}
      void main(){ vec3 c=art(v)*(1.+.35*uHot); vec2 t=(v-vec2(.06,.045))/vec2(.88,.88*.1855*uAsp); 
      float ink=(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.)?texture2D(uTitle,t).r:0.; c*=1.-.72*smoothstep(.27,.05,v.y); c=mix(c,vec3(.93,1.,.97),ink);
      float e=min(min(v.x,1.-v.x)*uAsp,min(v.y,1.-v.y)); c+=mix(uEm,uMint,uHot*.6)*(smoothstep(.0075,.004,e)*(1.1+uHot)+exp(-e*42.)*.24);
      gl_FragColor=vec4(c,uA);
      #include <colorspace_fragment>
      }`,
  });
}
function siteMaterial(tex: THREE.Texture) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uMap: { value: tex }, uImg: { value: 1.45 }, uAsp: { value: 1.5 }, uScroll: { value: 0 }, uA: { value: 0 }, uHot: { value: 0 }, uT: { value: 0 }, uEm: { value: PAL.emerald }, uMint: { value: PAL.mint } },
    vertexShader: VS,
    fragmentShader: `varying vec2 v; uniform sampler2D uMap; uniform float uImg,uAsp,uScroll,uA,uHot,uT; uniform vec3 uEm,uMint;
      void main(){ float bar=.055; vec3 c; vec2 p=v;
        if(v.y>1.-bar){ c=vec3(.006,.014,.011); vec2 q=vec2(v.x*uAsp,(v.y-(1.-bar*.5))); for(int i=0;i<3;i++){c=mix(c,mix(uEm,uMint,float(i)*.4),smoothstep(.0095,.0072,length(q-vec2(.032+float(i)*.030,0.))));}
          vec2 b=abs(q-vec2(uAsp*.5,0.))-vec2(uAsp*.18,.0); c=mix(c,vec3(.03,.06,.05),smoothstep(.0135,.0115,length(max(b,0.)))); }
        else { float y=(1.-bar-v.y)/(1.-bar); float vis=min(1.,uImg/(uAsp/(1.-bar))); c=texture2D(uMap,vec2(v.x,1.-(y*vis+uScroll*(1.-vis)))).rgb*(.9+.12*uHot); }
        float e=min(min(v.x,1.-v.x)*uAsp,min(v.y,1.-v.y)); c=mix(c,mix(uEm*.8,uMint*1.15,uHot),smoothstep(.0048,.0026,e));
        c+=uMint*.10*smoothstep(.10,.0,abs(v.x+v.y*.35-1.7+uHot*1.6)); 
        gl_FragColor=vec4(c,uA);
        #include <colorspace_fragment>
      }`,
  });
}

export function makeScreens() {
  const group = new THREE.Group(), plane = new THREE.PlaneGeometry(1, 1), box = new THREE.BoxGeometry(1, 1, 1);
  const halo = (c: THREE.Color) => new THREE.Mesh(plane, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: c }, uA: { value: 0 } }, vertexShader: VS,
    fragmentShader: "varying vec2 v; uniform vec3 uC; uniform float uA; void main(){vec2 d=max(abs(v-.5)-vec2(.27,.30),0.);gl_FragColor=vec4(uC*exp(-length(d)*19.)*uA*smoothstep(.5,.36,max(abs(v.x-.5),abs(v.y-.5))),1.);\n#include <colorspace_fragment>\n}",
  }));
  const shell = () => new THREE.MeshBasicMaterial({ color: "#020605", transparent: true });
  const loader = new THREE.TextureLoader();
  const make = (id: string, m: THREE.ShaderMaterial, k: number, c: THREE.Color) => {
    const g = new THREE.Group(), face = new THREE.Mesh(plane, m), b = new THREE.Mesh(box, shell()), h = halo(c);
    face.position.z = 0.032; b.scale.z = 0.06; h.position.z = -0.12; h.renderOrder = 3; b.renderOrder = 6; face.renderOrder = 7; g.add(h, b, face); group.add(g);
    return { g, face, b, h, m, id, k, hot: 0, sc: 0 };
  };
  const posters = projects.map((p, i) => make(`poster-${p.id}`, posterMaterial(p.id, p.name, i), i, PAL.emerald));
  const sites = websites.map((w, i) => {
    const t = loader.load(w.image, (x) => { m.uniforms.uImg.value = x.image.width / x.image.height; });
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = siteMaterial(t);
    return make(`site-${w.id}`, m, i, PAL.deep);
  });
  return { group, update() {
    const on = Math.max(S.projects, S.sites) > 0.001 && S.cd < 0.4;
    group.visible = on;
    if (!on) return;
    for (const s of [...posters, ...sites]) {
      const isSite = s.id.startsWith("site"), r = track(s.id);
      s.g.visible = !!r;
      if (!r) continue;
      s.hot = damp(s.hot, S.hover[s.id] ?? 0, 7, S.dt);
      const u = s.m.uniforms, side = isSite ? (s.k % 2 ? 1 : -1) : 1;
      const bob = Math.sin(S.t * 0.8 + s.k * 2) * 0.02;
      s.g.position.set(r.x, r.y + bob + s.hot * 0.05, s.hot * 0.22);
      if (isSite) {
        const away = clamp(r.v * 1.35, -1, 1) * (S.mobile ? 0.38 : 1); // swings to face you as it reaches the middle
        s.g.rotation.set(away * 0.42 - S.py * 0.05, (away * 1.0 + 0.13 * (1 - s.hot)) * -side * -1 + S.px * 0.06, away * -0.06 * side);
        const far = Math.abs(away); s.g.position.z -= far * 0.9; s.g.position.x += far * 0.25 * side;
        s.sc = damp(s.sc, s.hot > 0.4 ? 0.5 - 0.5 * Math.cos(S.t * 0.55) : 0, 2.2, S.dt); u.uScroll.value = s.sc;
      } else {
        s.g.rotation.set(-S.py * 0.05, -0.24 * (1 - s.hot * 0.7) - r.u * 0.55 + S.px * 0.06, 0.012);
        s.g.position.z -= Math.abs(r.u - 0.2) * 0.7;
      }
      const a = S.reduced ? 1 : clamp(1.35 - Math.abs(r.v) * 1.3);
      const vis = Math.min(1, isSite ? S.sites * 2 : S.projects * 2) * clamp(a * 1.6);
      s.face.scale.set(r.w, r.h, 1); s.b.scale.set(r.w * 1.012, r.h * 1.012, 0.06); s.h.scale.set(r.w * 1.85, r.h * 1.7, 1);
      u.uAsp.value = r.w / r.h; u.uA.value = vis; u.uHot.value = s.hot; u.uT.value += S.reduced ? 0 : S.dt * (1 + s.hot);
      (s.b.material as THREE.MeshBasicMaterial).opacity = vis;
      (s.h.material as THREE.ShaderMaterial).uniforms.uA.value = vis * mix(isSite ? 0.5 : 0.28, isSite ? 1 : 0.5, s.hot);
    }
  } };
}
