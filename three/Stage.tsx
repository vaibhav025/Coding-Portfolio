"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, advance, useFrame, useThree } from "@react-three/fiber";
import { Bloom, ChromaticAberration, EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, Effect, type BloomEffect, type EffectComposer as Composer } from "postprocessing";
import gsap from "gsap";
import { S, clamp, mix, smooth, update } from "@/lib/stage";
import { useStore } from "@/lib/store";
import { DIST, FOV, environment, ref } from "./util";
import { makeBackdrop } from "./backdrop";
import { Byte } from "./byte";
import { makeDusk } from "./dusk";
import { makeGallery } from "./gallery";
import { makeStudio } from "./studio";
import { Mirror } from "./Mirror";
import { makeNight } from "./night";
import { makeScreens } from "./screens";
import { makeShatter } from "./shatter";
import { makeWork } from "./work";
import { pose } from "./poses";

/** Exposure, white-out and vignette, all in one cheap full-screen step. */
class GradeEffect extends Effect {
  constructor() {
    super("Grade", /* glsl */ `uniform float uExp,uWhite,uVig,uAsp;
      void mainImage(const in vec4 c,const in vec2 uv,out vec4 o){
        vec2 p=(uv-.5)*vec2(mix(1.,uAsp/1.5,.35),1.); float v=smoothstep(.34,.82,length(p*vec2(1.02,.98)));
        vec3 k=c.rgb*uExp; k=mix(k,vec3(1.),uWhite); k*=1.-v*uVig*(1.-uWhite*.55); o=vec4(k,c.a); }`,
    { blendFunction: BlendFunction.NORMAL, uniforms: new Map<string, THREE.Uniform>([["uExp", new THREE.Uniform(1)], ["uWhite", new THREE.Uniform(0)], ["uVig", new THREE.Uniform(0.5)], ["uAsp", new THREE.Uniform(1.5)]]) });
  }
  update() {
    const g = (n: string) => this.uniforms.get(n)!;
    g("uExp").value = 1 + S.flash * 1.1; g("uWhite").value = S.flash * 0.93; g("uAsp").value = S.aspect;
    const gal = smooth(S.ab, 0.5, 1), stu = smooth(S.bc, 0.45, 0.55);
    const reading = S.read * (1 - smooth(S.bc, 0, 0.3));
    // the picture on the entrance tiles already has its vignette
    const wall = S.reduced || S.debug ? 1 : smooth(S.shatter, 0, 0.45);
    g("uVig").value = wall * mix(mix(mix(0.85, 1, gal), 0.5, reading), mix(0.75, 0.25, S.night), stu);
  }
}

/** How strongly the floor shows, 0 while it is hidden. */
const floorK = () => { const k = 1 - smooth(S.projects, 0, 0.7); return S.bc > 0.5 && S.cd < 0.12 && !(S.mobile && S.projects + S.sites > 0.5) && k > 0.01 ? k : 0; };
const noMirror = () => S.warm <= 0 && floorK() === 0; // drawn while warming up, so its shaders are ready

/** Lets the page breathe: scrolling and clicks get through between two pieces of work. */
const pause = () => new Promise<void>((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });

/** Builds every world, one short piece at a time. */
async function build(gl: THREE.WebGLRenderer) {
  const env = environment(gl); await pause();
  const back = makeBackdrop(), byte = new Byte(env); await pause();
  const work = makeWork(byte, gl); await pause();
  const dusk = makeDusk(env); await pause();
  const gallery = makeGallery(); await pause();
  const studio = makeStudio(); await pause();
  const night = makeNight(), screens = makeScreens(gl); await pause();
  return { back, byte, work, dusk, gallery, studio, night, screens, shatter: makeShatter() };
}
type Worlds = Awaited<ReturnType<typeof build>>;

function World({ low }: { low: boolean }) {
  const gl = useThree((s) => s.gl), [w, setW] = useState<Worlds | null>(null);
  useEffect(() => { let alive = true; build(gl).then((x) => { if (alive) setW(x); }); return () => { alive = false; }; }, [gl]);
  return w && <Scene w={w} low={low} />;
}

function Scene({ w, low }: { w: Worlds; low: boolean }) {
  const { gl, scene, camera, get } = useThree();
  const floor = useRef<THREE.Mesh>(null);
  const grade = useMemo(() => new GradeEffect(), []);
  const horizon = useMemo(() => { // the floor dissolves into the dark instead of ending in a line
    const c = document.createElement("canvas"); c.width = 4; c.height = 128;
    const g = c.getContext("2d")!, l = g.createLinearGradient(0, 0, 0, 128);
    l.addColorStop(0, "#000"); l.addColorStop(0.55, "#222"); l.addColorStop(0.8, "#fff");
    g.fillStyle = l; g.fillRect(0, 0, 4, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  const lights = useMemo(() => {
    const hemi = new THREE.HemisphereLight("#ffffff", "#012016", 0.7), key = new THREE.DirectionalLight("#ffffff", 1.5), rim = new THREE.DirectionalLight("#D1F2EB", 3);
    key.position.set(4.2, 2.4, 3.2); rim.position.set(4, 2, -3);
    return { hemi, key, rim };
  }, []);

  useEffect(() => {
    let alive = true;
    // Compile every world up front so the first scroll into each one is smooth.
    const groups = [w.back.mesh, w.byte.root, w.dusk.group, w.gallery.group, w.studio.group, w.night.group, w.screens.group, w.work.group, w.work.tunnel.mesh, w.shatter.mesh];
    groups.forEach((g) => (g.visible = true));
    // Shaders depend on where they draw to, so compile for a buffer like the composer's, not for the screen.
    const like = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    const compile = async () => {
      const all: Promise<unknown>[] = [];
      for (const g of groups) {
        if (!alive) return;
        const was = gl.getRenderTarget();
        gl.setRenderTarget(like); all.push(gl.compileAsync(g, camera, scene)); gl.setRenderTarget(was);
        await pause();
      }
      await Promise.all(all);
    };
    const done = () => {
      if (!alive) return;
      S.warm = 3; // draw everything once, so textures are on the GPU before they are needed
    };
    Promise.race([compile(), new Promise((r) => setTimeout(r, 6000))]).then(done, done);
    return () => { alive = false; like.dispose(); };
  }, [w, gl, scene, camera]);

  // The bloom blurs across the whole picture, so a single broken pixel would black out everything. Such pixels are
  // dropped before the blur. This is a callback ref because the composer creates its effects a render later than World.
  const guard = useCallback((bloom: BloomEffect | null) => {
    const m = bloom?.luminanceMaterial, read = "vec4 texel=texture2D(inputBuffer,vUv);";
    if (!m || !m.fragmentShader.includes(read)) return;
    m.fragmentShader = m.fragmentShader.replace(read, `vec4 texel = texture2D(inputBuffer, vUv);
      if (any(equal(floatBitsToUint(texel.rgb) & 0x7f800000u, uvec3(0x7f800000u)))) texel = vec4(0.); // infinite or not a number
    `);
    m.needsUpdate = true;
  }, []);

  // Drive the frame from GSAP's clock, straight after Lenis, so page and canvas never disagree.
  useEffect(() => {
    void get;
    let last = 0;
    const tick = (time: number) => {
      update(last ? time - last : 0.016);
      last = time;
      advance(time * 1000);
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [get]);

  // Nothing reads the scene's depth after it is drawn, so do not copy it out of the multisampled buffer on every frame.
  const tune = useCallback((c: Composer | null) => { if (c) c.inputBuffer.resolveDepthBuffer = false; }, []);

  useFrame(() => {
    if (S.warm === 1) useStore.getState().set({ ready: true });
    w.back.mesh.visible = true; w.back.update(); w.dusk.update(); w.gallery.update(); w.studio.update(); w.night.update(); w.screens.update(); w.shatter.update();
    const p = pose();
    w.work.before(p);
    const look = smooth(S.ab, 0.12, 0.5) + smooth(S.ab, 0.48, 0.88) + smooth(S.bc, 0.04, 0.4) + smooth(w.work.on, 0.1, 0.8);
    w.byte.look(look);
    if (S.reduced && S.bc > 0.4 && S.bc < 0.52) p.s *= 0.0001;
    w.byte.pose(p);
    w.byte.root.visible = p.s > 0.004 && Math.abs(p.y) < 3.2;
    // lights out, then Byte is wiped back in from the feet up
    const cut = smooth(S.cd, 0.04, 0.12), wipe = smooth(S.cd, 0.14, 0.34);
    w.byte.u.uWipe.value = cut > 0 && wipe < 1 ? mix(99, p.y - 1.1 * p.s + wipe * 2.9 * p.s, cut > 0.98 ? 1 : 0) : 99;
    if (cut > 0.5 && wipe <= 0) w.byte.root.visible = false;
    w.work.after();
    const gal = smooth(look, 1, 2) * (1 - smooth(look, 2, 3)), blk = smooth(look, 2, 3);
    lights.hemi.intensity = mix(mix(0.5, 0.7, gal), 0.12, blk);
    lights.key.intensity = mix(mix(2.5, 0.8, gal), 0.22, blk);
    lights.rim.intensity = mix(mix(3.2, 1.6, gal), 1.5, blk) * (1 - 0.7 * smooth(w.work.on, 0.1, 0.8));
    if (floor.current) {
      const k = floorK();
      floor.current.visible = k > 0; (floor.current.material as THREE.Material).opacity = k;
      if ((S.mobile ? S.projects : w.work.on) > 0.995) w.back.mesh.visible = w.studio.group.visible = false; // fully covered by the tunnel
    }
    if (S.warm > 0) {
      S.warm--;
      for (const g of [w.dusk.group, w.gallery.group, w.studio.group, w.night.group, w.screens.group, w.work.group, w.work.tunnel.mesh]) g.traverse((o) => { o.visible = true; });
      if (floor.current) floor.current.visible = true;
    }
  });

  return (
    <>
      <primitive object={w.back.mesh} />
      <primitive object={lights.hemi} /><primitive object={lights.key} /><primitive object={lights.rim} />
      <primitive object={w.dusk.group} /><primitive object={w.gallery.group} /><primitive object={w.studio.group} />
      <primitive object={w.night.group} /><primitive object={w.screens.group} />
      <primitive object={w.work.tunnel.mesh} /><primitive object={w.work.group} />
      <primitive object={w.byte.root} />
      <primitive object={w.shatter.mesh} />
      <mesh ref={floor} rotation-x={-Math.PI / 2} position={[0, ref(0, 684, -1.6).y, -2.5]}>
        <planeGeometry args={[26, 9]} />
        <Mirror floor={floor} skip={noMirror} resolution={low ? 256 : 512} blur={low ? [0, 0] : [140, 50]} mixBlur={low ? 0 : 0.8} mixStrength={11} alphaMap={horizon} color="#cfe0da" />
      </mesh>
      <EffectComposer ref={tune} multisampling={low ? 0 : 4} enableNormalPass={false}>
        {low ? <></> : <Bloom ref={guard} mipmapBlur luminanceThreshold={0.98} luminanceSmoothing={0.12} intensity={0.6} radius={0.72} />}
        <primitive object={grade} />
        {low ? <></> : <ChromaticAberration offset={new THREE.Vector2(0.0006, 0.0005)} radialModulation modulationOffset={0.32} />}
      </EffectComposer>
    </>
  );
}

/** Lower the pixel ratio if the machine cannot keep up; raise it again when it can. */
function Adaptive({ max }: { max: number }) {
  const setDpr = useThree((s) => s.setDpr);
  const a = useRef({ n: 0, sum: 0, dpr: max });
  useFrame(() => {
    const k = a.current;
    if (document.hidden || S.debug || S.warm > 0) return;
    k.sum += S.dt; k.n++;
    if (k.n < 75) return;
    const fps = k.n / k.sum; k.n = 0; k.sum = 0;
    const next = fps < 45 ? Math.max(0.75, k.dpr - 0.25) : k.dpr;
    if (next !== k.dpr) { k.dpr = next; setDpr(next); }
  });
  return null;
}

export default function Stage() {
  const max = clamp(typeof window === "undefined" ? 1 : window.devicePixelRatio, 1, S.low ? 1.25 : 1.75);
  return (
    <Canvas
      flat frameloop="never" dpr={max} gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: FOV, position: [0, 0, DIST], near: 0.1, far: 60 }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); window.dispatchEvent(new Event("stage-lost")); });
      }}
    >
      <World low={S.low} />
      <Adaptive max={max} />
    </Canvas>
  );
}
