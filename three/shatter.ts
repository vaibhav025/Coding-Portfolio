import * as THREE from "three";
import { S } from "@/lib/stage";
import { NOISE, PAL, visH } from "./util";

export const ICON = "M30 34h40c12 0 20 8 20 20v14c0 12-8 20-20 20H30c-12 0-20-8-20-20V54c0-12 8-20 20-20ZM27 52h46c4 0 7 3 7 7v6c0 4-3 7-7 7H27c-4 0-7-3-7-7v-6c0-4 3-7 7-7ZM50 34c0-9 2-14 8-18M68 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z";

/** The black loading screen is really a wall of thick tiles. It swells and bursts past the camera. */
export function makeShatter() {
  const Z = 2.2, cols = S.aspect > 1 ? 12 : 7, h = visH(Z), w = h * S.aspect, tw = w / cols, rows = Math.max(6, Math.round(h / tw)), th = h / rows, n = cols * rows;
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const g = c.getContext("2d")!; g.scale(5.12, 5.12); g.strokeStyle = "#fff"; g.lineWidth = 1.9; g.stroke(new Path2D(ICON));
  g.fillStyle = "#fff"; for (const x of [36, 58]) { g.beginPath(); g.roundRect(x, 57, 5.4, 10, 2.7); g.fill(); }
  const box = new THREE.BoxGeometry(1, 1, 1), geo = new THREE.InstancedBufferGeometry();
  geo.index = box.index; geo.attributes.position = box.attributes.position; geo.attributes.normal = box.attributes.normal; geo.instanceCount = n;
  const at: number[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) at.push((i + 0.5) * tw - w / 2, (j + 0.5) * th - h / 2, Math.random(), Math.random());
  geo.setAttribute("iC", new THREE.InstancedBufferAttribute(new Float32Array(at), 4));
  const u = { uP: { value: 0 }, uTile: { value: new THREE.Vector3(tw, th, Math.min(tw, th) * 0.62) }, uR: { value: Math.hypot(w, h) / 2 }, uIcon: { value: new THREE.CanvasTexture(c) }, uIS: { value: (90 / S.stageH) * h * 1.11 }, uEm: { value: PAL.emerald }, uMint: { value: PAL.mint }, uDeep: { value: PAL.deep } };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */ `attribute vec4 iC; uniform float uP,uR,uIS; uniform vec3 uTile; varying vec3 vN,vW; varying vec2 vI; varying float vF;
      mat3 rot(vec3 a,float t){float c=cos(t),s=sin(t),k=1.-c;return mat3(k*a.x*a.x+c,k*a.x*a.y+a.z*s,k*a.x*a.z-a.y*s,k*a.x*a.y-a.z*s,k*a.y*a.y+c,k*a.y*a.z+a.x*s,k*a.x*a.z+a.y*s,k*a.y*a.z-a.x*s,k*a.z*a.z+c);}
      void main(){ float d=length(iC.xy)/uR; float q=clamp((uP*1.55-d*.55),0.,1.6);
        float swell=smoothstep(0.,.35,uP)*(1.-d*d);
        vec3 ax=normalize(vec3(iC.z-.5,iC.w-.5,.35*(iC.z-iC.w))+.001); mat3 m=rot(ax,q*q*(2.2+3.*iC.w));
        vec3 loc=position*uTile*mix(1.,.93,smoothstep(0.,.12,uP)); vI=(iC.xy+position.xy*uTile.xy)/uIS+.5; vF=step(.5,normal.z);
        vec2 dir=normalize(iC.xy+vec2(.0001)); vec3 p=vec3(iC.xy,-uTile.z*.5)+m*loc;
        p.xy+=dir*(q*q*(1.6+iC.z*1.5)); p.z+=swell*.55+q*q*(1.5+iC.w*2.2);
        vN=m*normal; vW=p; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: /* glsl */ `varying vec3 vN,vW; varying vec2 vI; varying float vF; uniform sampler2D uIcon; uniform vec3 uEm,uMint,uDeep; uniform float uP; ${NOISE}
      void main(){ vec3 N=normalize(vN); float k=.5+.5*sin(dot(N,vec3(2.1,1.7,.8))*2.2+vW.x*1.5+vW.y*1.1); vec3 c=mix(vec3(.97,1.,.99),uMint,smoothstep(.2,.45,k)); c=mix(c,uEm,smoothstep(.5,.72,k)); c=mix(c,uDeep,smoothstep(.82,1.,k));
        float ic=(vI.x>0.&&vI.x<1.&&vI.y>0.&&vI.y<1.)?texture2D(uIcon,vI).r:0.; vec3 f=uEm*ic;
        gl_FragColor=vec4(mix(c,f,vF),1.);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.position.z = Z; mesh.frustumCulled = false; mesh.renderOrder = 50;
  return { mesh, update() { u.uP.value = S.shatter; mesh.visible = S.shatter < 1 && !S.reduced && !S.debug; } };
}
