import * as THREE from "three";
import { S } from "@/lib/stage";
import { PAL } from "./util";

const BEAMS = /* glsl */ `
      vec3 h3(float n){ return fract(sin(vec3(n*12.9898,n*78.233,n*37.719)+1.7)*43758.5453); }
      // n soft beams round the circle, each with its own width, strength and slow breath
      float beams(float a,float n,float seed,float wide){
        float x=a*n,id=floor(x),f=x-id,s=0.;
        for(int k=-1;k<=1;k++){ vec3 h=h3(mod(id+float(k),n)+seed); float c=float(k)+.5+(h.x-.5)*.75,w=mix(.10,.46,h.y*h.y)*wide,d=(f-c)/w;
          s+=exp(-d*d)*mix(.22,1.,h.z)*(.76+.24*sin(uT*(.22+.3*h.x)+h.y*20.)); }
        return s; }
`;

/** Soft beams of light opening out from behind the fingertip, over a dark green well. */
export function makeTunnel(acc: THREE.Color, gl: THREE.WebGLRenderer) {
  // The beams depend only on the angle, so each frame works them out once along a single row of pixels, not at every pixel of the stage.
  const row = new THREE.WebGLRenderTarget(4096, 1, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, depthBuffer: false }), bake = new THREE.Scene(), eye = new THREE.Camera();
  const u = { uT: { value: 0 }, uA: { value: 0 }, uRow: { value: row.texture }, uAsp: { value: 2 }, uC: { value: new THREE.Vector2(0.68, 0.58) }, uText: { value: 1 }, uAcc: { value: acc }, uMint: { value: PAL.mint }, uDeep: { value: PAL.deep }, uEver: { value: PAL.evergreen } };
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uT: u.uT }, depthTest: false, depthWrite: false, vertexShader: "varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}",
    fragmentShader: `varying vec2 v; uniform float uT; ${BEAMS} void main(){ gl_FragColor=vec4(beams(v.x,13.,5.,.72),beams(v.x,24.,31.,.55),beams(v.x,21.,77.,.16),1.); }`,
  }));
  strip.frustumCulled = false; bake.add(strip);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    // blended by hand, so it stays in the opaque pass. Drawn last there, at the very back, so it only fills what the solid things leave open
    uniforms: u, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false,
    vertexShader: "varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}",
    fragmentShader: /* glsl */ `
      varying vec2 v; uniform float uT,uA,uAsp,uText; uniform vec2 uC; uniform vec3 uAcc,uMint,uDeep,uEver; uniform sampler2D uRow;
      void main(){
        vec2 p=(v-uC)*vec2(uAsp,1.); float r=length(p);
        float a=atan(p.y,p.x+1e-5)/6.2831853+.10*exp(-r*5.5)+uT*.0035; a=fract(a);
        float far=smoothstep(.04,.42,r);
        float b=texture2D(uRow,vec2(a,.5)).r+texture2D(uRow,vec2(fract(a+.03*sin(uT*.05)),.5)).g*.30*smoothstep(.10,.7,r);
        // a few faint threads curl into the centre
        float th=texture2D(uRow,vec2(fract(a+.20*exp(-r*4.6)),.5)).b*exp(-r*7.)*smoothstep(.03,.14,r)*.13;
        vec3 tint=mix(uAcc,uMint,.42);
        vec3 c=mix(vec3(.0009,.0036,.0026),uEver*.36,exp(-r*1.9));
        c+=uDeep*.26*exp(-3.4*dot(p-vec2(.06,-.24),p-vec2(.06,-.24)))+uAcc*.030*exp(-r*2.6);
        float quiet=mix(1.,mix(.34,1.,smoothstep(-.02,.62,v.x)),uText); // calmer behind the text
        c+=tint*(b*far*.185*(1.-.30*smoothstep(.8,1.7,r))+th)*quiet;
        c*=mix(1.,.72+.28*quiet,uText);
        c=pow(max(pow(max(c,0.),vec3(.4545))+(fract(sin(dot(gl_FragCoord.xy+fract(uT),vec2(12.9898,78.233)))*43758.5453)-.5)/150.,0.),vec3(2.2));
        gl_FragColor=vec4(c,uA);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 100;

  // fine dust drifting in the light
  const n = 150, pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 9; pos[i * 3 + 1] = (Math.random() - 0.5) * 4.6; pos[i * 3 + 2] = Math.random() * 3.6 - 1.8; seed[i] = Math.random(); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
  const du = { uT: u.uT, uA: u.uA, uAcc: u.uAcc, uMint: u.uMint, uPx: { value: 1 } };
  const dust = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: du, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float seed; uniform float uT,uPx; varying float k; void main(){ vec3 p=position; p.x+=sin(uT*.11+seed*40.)*.22; p.y+=mod(p.y+2.3+uT*(.02+.04*seed),4.6)-2.3-p.y; p.x+=.1*cos(uT*.2+seed*9.);
      vec4 m=modelViewMatrix*vec4(p,1.); k=(.35+.65*sin(uT*(.4+seed)+seed*30.))*step(.0,1.); gl_Position=projectionMatrix*m; gl_PointSize=uPx*(1.2+2.6*seed*seed)*5.7/-m.z; }`,
    fragmentShader: `uniform vec3 uAcc,uMint; uniform float uA; varying float k; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(mix(uAcc,uMint,.6)*smoothstep(.5,.0,d)*max(k,0.)*.75*uA,1.);
      #include <colorspace_fragment>
      }`,
  }));
  dust.frustumCulled = false; dust.renderOrder = 2;
  return { mesh, dust, update(on: number, cx: number, cy: number) {
    mesh.visible = dust.visible = on > 0.002;
    u.uA.value = on; u.uT.value = S.t; u.uAsp.value = S.aspect; u.uText.value = S.mobile ? 0 : 1;
    u.uC.value.set(cx / S.w, 1 - cy / S.stageH); du.uPx.value = S.stageH / 780;
    mesh.material.blending = on > 0.9995 ? THREE.NoBlending : THREE.CustomBlending;
    if (on > 0.002 || S.warm > 0) { const was = gl.getRenderTarget(); gl.setRenderTarget(row); gl.render(bake, eye); gl.setRenderTarget(was); }
  } };
}
