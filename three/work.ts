import * as THREE from "three";
import { S, clamp, damp, mix, smooth } from "@/lib/stage";
import { N, W, aim } from "@/lib/work";
import { projects } from "@/content/site";
import { PAL } from "./util";
import { F, at, back, px, sp, spring } from "./frame";
import { Pointer } from "./pointer";
import { Ribbon, makeTiles } from "./tiles";
import { makeTunnel } from "./tunnel";
import type { Byte } from "./byte";

type Pose = { x: number; y: number; z: number; s: number; yaw: number; pitch: number; roll: number; stretch: number; eye: number };
// Byte's head, hand and reach, in design pixels, for wide screens and for phones. bow: which way the elbow hangs
const DESK = { head: [1446, 556], width: 272, hand: 316, arm: 200, hz: -0.42, bow: [-0.1, -1, 0.42] }, PHONE = { head: [304, 200], width: 138, hand: 176, arm: 128, hz: -0.3, bow: [1, -0.5, 0.1] };

function makeSpark(acc: THREE.Color) {
  const u = { uA: { value: 0 }, uP: { value: 0 }, uT: { value: 0 }, uAcc: { value: acc }, uMint: { value: PAL.mint } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 v; void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: /* glsl */ `varying vec2 v; uniform float uA,uP,uT; uniform vec3 uAcc,uMint;
      float ray(float a,float w,float l){ vec2 d=vec2(cos(a),sin(a)); return exp(-abs(v.x*d.y-v.y*d.x)*w)*exp(-abs(dot(v,d))*l); }
      void main(){ float r=length(v),f=smoothstep(.5,.32,r),b=.92+.08*sin(uT*3.1);
        float core=exp(-r*58.)*3.4+exp(-r*20.)*.34,g=exp(-r*7.5)*.16;
        float rays=ray(-.10,330.,8.5)*1.05+ray(1.30,360.,11.)*.7+ray(.62,420.,13.)*.5+ray(2.35,420.,14.)*.45+ray(1.86,460.,16.)*.35+ray(-.52,480.,17.)*.3;
        vec3 c=(vec3(1.)*core+mix(uMint,vec3(1.),.35)*rays*(1.+1.3*uP)+mix(uAcc,uMint,.3)*(g*(1.+2.2*uP)+uP*.5*smoothstep(.03,.0,abs(r-.36*(1.-uP*uP)))))*b;
        gl_FragColor=vec4(c*f*uA,1.);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = 12;
  return { mesh, u };
}

export function makeWork(byte: Byte, gl: THREE.WebGLRenderer) {
  const group = new THREE.Group(), acc = new THREE.Color(projects[0].accent), goal = acc.clone();
  const air = acc.clone(), tunnel = makeTunnel(air, gl), tiles = makeTiles(), rig = new Pointer(byte), spark = makeSpark(acc);
  const strands = [0, 1, 2].map(() => new Ribbon(44, acc)), hand = new THREE.Group();
  // two small square handles, like the ones on a vector curve
  const sq = new THREE.BufferGeometry().setFromPoints([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const lineM = new THREE.LineBasicMaterial({ color: PAL.mint, transparent: true, opacity: 0.8 }), handles = [0, 1].map(() => { const l = new THREE.Line(sq, lineM); l.renderOrder = 9; hand.add(l); return l; });
  group.add(tunnel.dust, tiles.group, rig.group, spark.mesh, hand, ...strands.map((s) => s.mesh));

  const tx = sp(1125), ty = sp(412), tz = sp(0.45), lean = sp(-0.25), twist = sp(0), bx = sp(), by = sp(), yaw = sp(-0.4), pitch = sp(0), roll = sp(0.08), gx = sp(), gy = sp();
  const f = [0, 0, 0, 0], v = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), tip = new THREE.Vector3();
  let on = 0, near = 0, fade = 1, handFade = 1, aimed = -1, shown = -1, pullX = 0, pullY = 0, lead = 0, slotEls: HTMLElement[] = [], still = true;

  /** Where the design space sits on the stage right now. */
  function place() {
    if (S.mobile) {
      if (!slotEls.length || !slotEls[0].isConnected) slotEls = [...document.querySelectorAll<HTMLElement>(".wslot")];
      const r = slotEls[W.active]?.getBoundingClientRect();
      if (!r || !r.width || (W.active === 0 && r.top > S.h - S.bottom)) return 0; // Skills keeps Byte until the first picture is on screen
      F.u = Math.min(r.width / 390, r.height / 440);
      F.ox = r.left + r.width / 2 - 195 * F.u; F.oy = r.top - S.top + r.height / 2 - 220 * F.u;
      const c = (r.top + r.height / 2 - S.top - S.stageH / 2) / S.stageH;
      return Math.abs(c) < 1.1 ? 1 : 0;
    }
    const past = -W.gap - W.len;
    F.u = Math.min(S.w / 1900, S.stageH / 872);
    F.ox = S.w * 0.68 - 1292 * F.u; F.oy = S.stageH * 0.5 - 541 * F.u + (W.gap > 0 ? Math.min(W.gap, S.h) * 0.6 : past > 0 ? -Math.min(past, S.h) * 0.92 : 0);
    return S.projects;
  }

  return {
    group, tunnel,
    get on() { return on; },
    /** Before Byte is posed: carousel, springs, and where the head goes. Blends `p` from the small companion to the pointing pose. */
    before(p: Pose) {
      on = place();
      group.visible = on > 0.004;
      goal.set(projects[W.active].accent); acc.lerp(goal, 1 - Math.exp(-6.5 * S.dt)); air.copy(acc).lerp(PAL.emerald, 0.42); // the beams stay green even when the accent is pale
      const cy = F.oy + (S.mobile ? 190 : 424) * F.u, cx = F.ox + (S.mobile ? 215 : 1292) * F.u;
      tunnel.update(S.mobile ? S.projects : on, cx, S.mobile ? clamp(cy, -S.stageH * 0.4, S.stageH * 1.4) : cy);
      if (!group.visible) { still = true; byte.gaze.k = 0; byte.glove = 0; byte.tuck = 0; return; }
      const dt = S.dt, A = S.mobile ? PHONE : DESK;
      aim(dt);

      // the carousel follows the active step through four soft filters: smooth both ways and at any interruption
      const jump = still || (S.mobile && shown !== W.active);
      if (S.reduced) { fade = shown === W.active ? Math.min(1, fade + dt / 0.2) : 0; f.fill(W.active); }
      else if (jump) f.fill(W.active);
      else { const k = 1 - Math.exp(-dt / 0.045); let to = W.active; for (let i = 0; i < 4; i++) { f[i] += (to - f[i]) * k; to = f[i]; } }
      shown = W.active;
      // every notch of the wheel shows at once: the ring leans a little towards the step the reader is scrolling to
      const lean1 = S.mobile || S.reduced || jump ? 0 : 0.05 * clamp(2 * (clamp(W.v - 0.5, 0, N - 1) - f[3]), -1, 1);
      lead = jump ? 0 : lead + (lean1 - lead) * (1 - Math.exp(-dt / 0.05));
      tiles.update(f[3] + lead, on, S.reduced ? fade : 1);
      const flying = Math.min(1, Math.abs(f[3] - W.active) * 2);

      // the finger's target
      const k = W.focus, T = tiles.tiles[k];
      if (S.reduced) { handFade = aimed === k && shown === W.active && fade === 1 ? Math.min(1, handFade + dt / 0.2) : 0; aimed = k; } // no travel: the hand fades in at the new place
      tiles.contact(k, v);
      const c = back(v), rest = tiles.rest();
      // while a tile is still flying in, the hand waits near the place where it will stop and only leans towards it
      const wait = k === W.active ? 0.76 * Math.min(1, flying * 1.4) : 0, aimTo = mix(T.aim, rest.aim, wait);
      c.x = mix(c.x, rest.x, wait); c.y = mix(c.y, rest.y, wait); v.z = mix(v.z, rest.z, wait);
      const base = Math.hypot(tx.x - c.x, ty.x - c.y);
      let gX = c.x, gY = c.y;
      near = damp(near, W.mx >= 0 && W.mx > S.w * 0.42 ? 1 : 0, 5, dt);
      const mx = (W.mx - F.ox) / F.u, my = (W.my - S.top - F.oy) / F.u;
      if (near > 0.01 && W.mx >= 0 && k === W.active && W.hover < 0) { // lean a quarter of the way to the cursor, but stay close to the tile
        const dx = (mx - c.x) * 0.25, dy = (my - c.y) * 0.25, l = Math.hypot(dx, dy) || 1, m = Math.min(1, 46 / l) * near * (1 - flying);
        gX += dx * m; gY += dy * m;
      }
      const lift = 0.3 * smooth(base, 40, 260); // clear of the tiles while travelling
      const snapTo = still || S.reduced || jump;
      const go = (s: typeof tx, to: number, w: number, z: number) => { if (snapTo) { s.x = to; s.v = 0; } else spring(s, to, w, z, dt); return s.x; };
      go(tx, gX, 17, 0.78); go(ty, gY, 17, 0.78); go(tz, v.z + lift, 15, 0.88);
      go(lean, aimTo, 12, 0.82); go(twist, W.twist + (aimTo - rest.aim) * -0.25, 10, 0.85);
      W.goal.x = F.ox + c.x * F.u; W.goal.y = S.top + F.oy + c.y * F.u;
      W.wrist.x = W.goal.x - Math.sin(aimTo) * A.hand * F.u; W.wrist.y = W.goal.y + Math.cos(aimTo) * A.hand * F.u; W.wrist.r = A.hand * 0.22 * F.u;

      // the head: leans into the reach, looks where the finger goes or at the cursor
      const hx = A.head[0], hy = A.head[1], restX = rest.x, restY = rest.y, r1 = S.mobile ? 0.07 : 0.085;
      go(bx, clamp((gX - restX) * r1, -40, 60) + pullX, 5.6, 0.78); go(by, clamp((gY - restY) * r1 * 0.8, -34, 34) + pullY, 5.6, 0.78);
      const X = hx + bx.x, Y = hy + by.x, look = W.mx >= 0 && k === W.active && W.hover < 0 ? near * 0.75 : 0, lx = mix(tx.x, mx, look), ly = mix(ty.x, my, look), span = S.mobile ? 330 : 640;
      go(yaw, clamp((lx - X) / span, -0.72, 0.6) * 0.92, 7, 0.82); go(pitch, clamp((ly - Y) / (span * 1.5), -0.34, 0.3) + 0.03, 7, 0.82); go(roll, clamp((X - tx.x) / (span * 4.4), -0.1, 0.14), 6, 0.75);
      go(gx, clamp((lx - X) / (span * 0.7), -1, 1), 16, 0.9); go(gy, clamp((Y - ly) / (span * 0.55), -1, 1), 16, 0.9);

      const e = S.mobile ? 1 : smooth(on, 0.05, 0.95), z = A.hz;
      at(X, Y, z, v2);
      p.x = mix(p.x, v2.x, e); p.y = mix(p.y, v2.y, e); p.z = mix(p.z, z, e); p.s = mix(p.s, px(A.width, z) / 2.24, e);
      p.yaw = mix(p.yaw, yaw.x, e); p.pitch = mix(p.pitch, pitch.x, e); p.roll = mix(p.roll, roll.x, e); p.stretch = 1; p.eye = mix(p.eye, 2.05, e);
      byte.gaze.x = gx.x; byte.gaze.y = gy.x; byte.gaze.k = e; byte.glove = smooth(e, 0.1, 0.4);
      byte.tuck = damp(byte.tuck, gX > hx + A.width * 0.5 ? 1 : 0, 6, dt); // the other hand makes room when the arm crosses over
      W.face.x = F.ox + X * F.u; W.face.y = S.top + F.oy + Y * F.u; W.face.r = A.width * 0.46 * F.u;
      if (W.blink) { W.blink = false; byte.blinkNow(); }
      still = false;
    },
    /** After Byte is posed: the arm hangs from where the head really is. */
    after() {
      if (!group.visible) return;
      const A = S.mobile ? PHONE : DESK, g = S.mobile ? 1 : smooth(on, 0.12, 0.92), bob = S.reduced ? 0 : Math.sin((S.t * Math.PI * 2) / 5) * 4 * (1 - Math.min(1, Math.abs(W.back)));
      at(tx.x, ty.x, tz.x, tip);
      if (g < 1) tip.lerp(byte.rest(v), 1 - g);
      const size = px(A.hand, tz.x) * mix(0.24, 1, g) * 1.05;
      const reach = rig.solve({ tip, lean: lean.x + bob * 0.0022, deep: mix(0.1, 0.34, g), twist: twist.x, flip: W.flip, size, arm: px(A.arm, 0.2) * mix(0.3, 1, g), bow: A.bow, draw: W.back, on: g });
      // if the arm would be over-stretched the whole body comes along
      const w = back(rig.wrist), over = clamp(reach - 0.96, 0, 0.6), h = back(byte.root.position);
      pullX = damp(pullX, over * (w.x - h.x) * 1.4, 5, S.dt); pullY = damp(pullY, over * (w.y - h.y) * 0.8, 5, S.dt);
      const sc = back(rig.tip); W.tip.x = F.ox + sc.x * F.u; W.tip.y = S.top + F.oy + sc.y * F.u;
      rig.hand.visible = g > 0.02;

      // spark, parented to the fingertip
      const P = W.pulse * W.pulse, a = g * (S.reduced ? handFade : 1);
      if (S.reduced) rig.fade(handFade);
      spark.mesh.position.copy(rig.tip); spark.mesh.position.z += px(16, rig.tip.z);
      spark.mesh.scale.setScalar(px(S.mobile ? 190 : 330, rig.tip.z) * (1 + 0.35 * P));
      spark.u.uA.value = a; spark.u.uP.value = P; spark.u.uT.value = S.t;
      rig.tipMat.color.copy(PAL.mint).lerp(acc, 0.25).multiplyScalar(1.12 + 1.6 * P); rig.ringMat.color.copy(PAL.emerald).multiplyScalar(1.15 + 0.5 * P);

      // fine lines from the tile to the fingertip; they open into waves when the hand is away from it
      const t0 = tiles.tiles[W.active]; v2.set(0.5, 0.02, 0.06).applyMatrix4(t0.root.matrixWorld);
      const d = v2.distanceTo(rig.tip), far = smooth(d, px(60, 0), px(260, 0)), orn = t0.orna * g * (S.reduced ? handFade : 1);
      strands.forEach((s, i) => {
        s.m.uniforms.uA.value = far * orn * (i ? 0.5 : 0.75); s.mesh.visible = far * orn > 0.01;
        if (s.mesh.visible) s.set((t, o) => { o.lerpVectors(v2, rig.tip, t); o.y += Math.sin(t * Math.PI) * Math.sin(t * 9 + i * 2.1 - S.t * 1.6) * px(20 + i * 5, 0); o.z += 0.05 - 1.3 * Math.sin(t * Math.PI) * smooth(d, px(300, 0), px(560, 0)); }, px(1.3, 0)); // long ones run behind the head
      });
      // resting: one curve from the ornament down to the fingertip, with its handles
      if (strands[0].mesh.visible === false && t0.orn && orn > 0.02) {
        const s = strands[0]; s.mesh.visible = true; s.m.uniforms.uA.value = 0.9 * orn;
        v.copy(t0.orn.g.position); v.x += px(S.mobile ? 58 : 108, 0); v.y += px(S.mobile ? 10 : 22, 0);
        v3.copy(rig.tip).add(v2.set(px(S.mobile ? 26 : 58, 0), px(S.mobile ? 34 : 104, 0), 0));
        s.set((t, o) => { const u = 1 - t; o.set(0, 0, 0).addScaledVector(v, u * u).addScaledVector(v3, 2 * u * t).addScaledVector(rig.tip, t * t); }, px(1.4, 0));
        handles[0].position.copy(v); handles[1].position.copy(v).lerp(v3, 0.62); hand.visible = true;
        handles.forEach((l, i) => { l.scale.setScalar(px(S.mobile ? 3.4 : 5.4, 0)); l.rotation.z = i * 0.3 + S.t * 0.12; }); lineM.opacity = 0.85 * orn; lineM.color.copy(acc).lerp(PAL.mint, 0.5);
      } else hand.visible = false;
    },
  };
}
