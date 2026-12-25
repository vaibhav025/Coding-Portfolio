import * as THREE from "three";
import { S } from "@/lib/stage";
import { NOISE, PAL, visH } from "./util";

/** The picture of the hero is really a wall of thick tiles. It swells and bursts past the camera. */
export function makeShatter() {
  const Z = 2.2, cols = S.aspect > 1 ? 12 : 7, h = visH(Z), w = h * S.aspect, tw = w / cols, rows = Math.max(6, Math.round(h / tw)), th = h / rows, n = cols * rows;
  const img = document.querySelector<HTMLImageElement>("#poster img"), pic = new THREE.Texture(img?.complete && img.naturalWidth ? img : null);
  pic.colorSpace = THREE.SRGBColorSpace; pic.generateMipmaps = false; pic.minFilter = THREE.LinearFilter; pic.needsUpdate = !!pic.image;
  const ia = img?.naturalWidth ? img.naturalWidth / img.naturalHeight : S.aspect; // fitted like object-fit: cover
  const box = new THREE.BoxGeometry(1, 1, 1), geo = new THREE.InstancedBufferGeometry();
  geo.index = box.index; geo.attributes.position = box.attributes.position; geo.attributes.normal = box.attributes.normal; geo.instanceCount = n;
  const at: number[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) at.push((i + 0.5) * tw - w / 2, (j + 0.5) * th - h / 2, Math.random(), Math.random());
  geo.setAttribute("iC", new THREE.InstancedBufferAttribute(new Float32Array(at), 4));
  const u = { uP: { value: 0 }, uTile: { value: new THREE.Vector3(tw, th, Math.min(tw, th) * 0.62) }, uR: { value: Math.hypot(w, h) / 2 }, uPic: { value: pic }, uFit: { value: new THREE.Vector2(Math.min(1, S.aspect / ia) / w, Math.min(1, ia / S.aspect) / h) }, uEm: { value: PAL.emerald }, uMint: { value: PAL.mint }, uDeep: { value: PAL.deep } };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */ `attribute vec4 iC; uniform float uP,uR; uniform vec2 uFit; uniform vec3 uTile; varying vec3 vN,vW; varying vec2 vI; varying float vF;
      mat3 rot(vec3 a,float t){float c=cos(t),s=sin(t),k=1.-c;return mat3(k*a.x*a.x+c,k*a.x*a.y+a.z*s,k*a.x*a.z-a.y*s,k*a.x*a.y-a.z*s,k*a.y*a.y+c,k*a.y*a.z+a.x*s,k*a.x*a.z+a.y*s,k*a.y*a.z-a.x*s,k*a.z*a.z+c);}
      void main(){ float d=length(iC.xy)/uR; float q=clamp((uP*1.55-d*.55),0.,1.6);
        float swell=smoothstep(0.,.35,uP)*(1.-d*d);
        vec3 ax=normalize(vec3(iC.z-.5,iC.w-.5,.35*(iC.z-iC.w))+.001); mat3 m=rot(ax,q*q*(2.2+3.*iC.w));
        vec3 loc=position*uTile*mix(1.,.93,smoothstep(0.,.12,uP)); vI=(iC.xy+position.xy*uTile.xy)*uFit+.5; vF=step(.5,normal.z);
        vec2 dir=normalize(iC.xy+vec2(.0001)); vec3 p=vec3(iC.xy,-uTile.z*.5)+m*loc;
        p.xy+=dir*(q*q*(1.6+iC.z*1.5)); p.z+=swell*.55+q*q*(1.5+iC.w*2.2);
        vN=m*normal; vW=p; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: /* glsl */ `varying vec3 vN,vW; varying vec2 vI; varying float vF; uniform sampler2D uPic; uniform vec3 uEm,uMint,uDeep; uniform float uP; ${NOISE}
      void main(){ vec3 N=normalize(vN); float k=.5+.5*sin(dot(N,vec3(2.1,1.7,.8))*2.2+vW.x*1.5+vW.y*1.1); vec3 c=mix(vec3(.97,1.,.99),uMint,smoothstep(.2,.45,k)); c=mix(c,uEm,smoothstep(.5,.72,k)); c=mix(c,uDeep,smoothstep(.82,1.,k));
        vec3 f=min(texture2D(uPic,vI).rgb,.97);
        gl_FragColor=vec4(mix(c,f,vF),1.);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.position.z = Z; mesh.frustumCulled = false; mesh.renderOrder = 50;
  return { mesh, update() { u.uP.value = S.shatter; mesh.visible = S.warm > 0 || S.shatter < 1 && !S.reduced && !S.debug; } };
}
