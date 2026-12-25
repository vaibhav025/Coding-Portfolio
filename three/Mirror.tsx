"use client";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { extend, useFrame, useThree } from "@react-three/fiber";
import { BlurPass } from "@react-three/drei/materials/BlurPass";
import { MeshReflectorMaterial } from "@react-three/drei/materials/MeshReflectorMaterial";

extend({ MirrorMaterial: MeshReflectorMaterial });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Material = "mirrorMaterial" as any;

type Props = { floor: RefObject<THREE.Mesh | null>; skip: () => boolean; resolution: number; blur: [number, number]; mixBlur: number; mixStrength: number; alphaMap: THREE.Texture; color: string };

/**
 * The floor's mirror: drei's MeshReflectorMaterial (MIT), cut down to what this floor uses, plus `skip`. The original
 * draws the whole scene and blurs it on every frame even while the floor is hidden.
 */
export function Mirror({ floor, skip, resolution, blur, mixBlur, mixStrength, alphaMap, color }: Props) {
  const gl = useThree((s) => s.gl), camera = useThree((s) => s.camera), scene = useThree((s) => s.scene), hasBlur = blur[0] + blur[1] > 0;
  const v = useRef({ plane: new THREE.Plane(), n: new THREE.Vector3(), at: new THREE.Vector3(), eye: new THREE.Vector3(), rot: new THREE.Matrix4(), look: new THREE.Vector3(), clip: new THREE.Vector4(), view: new THREE.Vector3(), target: new THREE.Vector3(), q: new THREE.Vector4(), cam: new THREE.PerspectiveCamera() });
  const m = useMemo(() => {
    const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: THREE.HalfFloatType } as const, depth = new THREE.DepthTexture(resolution, resolution, THREE.UnsignedShortType);
    const from = new THREE.WebGLRenderTarget(resolution, resolution, { ...o, depthTexture: depth }), to = new THREE.WebGLRenderTarget(resolution, resolution, o);
    const pass = new BlurPass({ gl, resolution, width: blur[0], height: blur[1], minDepthThreshold: 0.9, maxDepthThreshold: 1, depthScale: 0, depthToBlurRatioBias: 0.25 });
    return { from, to, pass, matrix: new THREE.Matrix4() };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, resolution, blur[0], blur[1]]);
  useEffect(() => () => { m.from.dispose(); m.to.dispose(); }, [m]);

  useFrame(() => {
    const f = floor.current;
    if (!f || skip()) return;
    const { plane, n, at, eye, rot, look, clip, view, target, q, cam } = v.current;
    f.visible = false;
    at.setFromMatrixPosition(f.matrixWorld); eye.setFromMatrixPosition(camera.matrixWorld);
    n.set(0, 0, 1).applyMatrix4(rot.extractRotation(f.matrixWorld));
    view.subVectors(at, eye);
    if (view.dot(n) <= 0) {
      view.reflect(n).negate().add(at);
      rot.extractRotation(camera.matrixWorld);
      look.set(0, 0, -1).applyMatrix4(rot).add(eye);
      target.subVectors(at, look).reflect(n).negate().add(at);
      cam.position.copy(view); cam.up.set(0, 1, 0).applyMatrix4(rot).reflect(n); cam.lookAt(target);
      cam.far = (camera as THREE.PerspectiveCamera).far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix);
      m.matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse).multiply(f.matrixWorld);
      // clip everything below the floor (oblique near plane, http://www.terathon.com/lengyel/Lengyel-Oblique.pdf)
      plane.setFromNormalAndCoplanarPoint(n, at).applyMatrix4(cam.matrixWorldInverse);
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const e = cam.projectionMatrix.elements;
      q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
      clip.multiplyScalar(2 / clip.dot(q));
      e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w;
    }
    gl.setRenderTarget(m.from);
    gl.state.buffers.depth.setMask(true);
    if (!gl.autoClear) gl.clear();
    gl.render(scene, cam);
    if (hasBlur) m.pass.render(gl, m.from, m.to);
    f.visible = true;
    gl.setRenderTarget(null);
  });

  return (
    <Material
      attach="material" mirror={1} textureMatrix={m.matrix} mixBlur={mixBlur} mixStrength={mixStrength} mixContrast={1} tDiffuse={m.from.texture} tDepth={m.from.depthTexture} tDiffuseBlur={m.to.texture}
      hasBlur={hasBlur} minDepthThreshold={0.9} maxDepthThreshold={1} depthScale={0} depthToBlurRatioBias={0.25} distortion={1} defines-USE_BLUR={hasBlur ? "" : undefined}
      transparent alphaMap={alphaMap} color={color} metalness={0} roughness={1} />
  );
}
