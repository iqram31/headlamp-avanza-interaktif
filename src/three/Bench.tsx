/** Adegan meja bongkar. Bisa berdiri sendiri (BenchStage) atau dipakai bergantian dengan adegan mobil pada kanvas yang sama. */
import { OrbitControls, useCursor } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { use, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitImpl } from 'three/addons/controls/OrbitControls.js';
import { partsOf } from '../content/parts';
import type { ComponentId, SimOutput } from '../sim/types';
import { loadLibrary } from './kit/assets';
import type { QualityPref } from './kit/quality';
import { makeStudio } from './kit/studio';
import { Stage, useStage } from './Stage';
import type { CameraHandle } from './CircuitScene';
import { BenchWorld } from './world/bench';
import type { TagSpec } from './world/labels';
import { NO_INSET, Rig } from './world/rig';
import type { Inset } from './world/rig';

export interface BenchProps {
  id: ComponentId;
  sim: SimOutput;
  /** 0 = dirakit, 1 = terurai penuh. */
  explode: number;
  active: number | null;
  onActive: (i: number | null) => void;
  labels: boolean;
  flow: boolean;
  spin?: boolean;
  /** Matikan zoom roda tetikus, untuk kanvas kecil di dalam panel yang bisa digulir. */
  calm?: boolean;
  inset?: Inset;
  handle?: React.RefObject<CameraHandle | null>;
}

const NEAR = 0.004;

export function BenchScene(p: BenchProps) {
  const lib = use(loadLibrary()), api = useStage();
  const { camera, size, gl, scene } = useThree();
  const world = useMemo(() => new BenchWorld(lib, p.id), [lib, p.id]);
  useEffect(() => () => world.dispose(), [world]);
  const controls = useRef<OrbitImpl>(null), rig = useRef<Rig | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  useCursor(hover !== null);
  const now = useRef(p); now.current = p;
  // Studio dengan lantai terang supaya sisi bawah logam tidak gelap
  useEffect(() => {
    const env = makeStudio(gl, 1, 0.42), car = scene.environment;
    scene.environment = env.texture;
    return () => { if (scene.environment === env.texture) scene.environment = car; env.dispose(); };
  }, [gl, scene]);
  const inset = p.inset ?? NO_INSET;
  const last = useRef<{ c: THREE.Vector3; far: number }>({ c: new THREE.Vector3(), far: 1 });

  const cam = camera as THREE.PerspectiveCamera;
  /** Jarak kamera untuk keadaan sekarang; label butuh ruang lebih di atas benda. */
  const frame = (c: THREE.Vector3) => {
    const i = now.current.inset ?? NO_INSET, t = Math.tan((cam.fov * Math.PI) / 360), room = now.current.labels ? 0.84 : 0.9;
    return world.frame(c, t * (size.width / size.height) * Math.max(0.3, 1 - i.left - i.right) * 0.9, t * Math.max(0.3, 1 - i.top - i.bottom) * room);
  };

  useEffect(() => {
    const near = cam.near;
    cam.near = NEAR; cam.updateProjectionMatrix();
    return () => { cam.near = near; cam.updateProjectionMatrix(); };
  }, [cam]);
  useEffect(() => {
    if (!controls.current) return;
    rig.current ??= new Rig(cam, controls.current);
    const c = last.current.c; last.current.far = frame(c);
    const eye = world.from.clone().multiplyScalar(last.current.far);
    rig.current.go(eye.clone().multiplyScalar(1.45).applyAxisAngle(UP, -0.5).add(c), c, { quick: true });
    rig.current.go(eye.add(c), c, { span: 1.3 });
  }, [world, cam]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { rig.current?.setInset(inset); }, [inset]);
  useEffect(() => {
    if (!p.handle) return;
    const h = p.handle;
    h.current = {
      nudge: (a, b, z) => rig.current?.push(a, b, z),
      home: () => { const c = new THREE.Vector3(), far = frame(c); rig.current?.go(world.from.clone().multiplyScalar(far).add(c), c); },
    };
    return () => { h.current = null; };
  }, [p.handle, world]); // eslint-disable-line react-hooks/exhaustive-deps

  const tags = useMemo(() => {
    const list: TagSpec[] = [];
    partsOf(p.id).forEach((part, i) => {
      if (!world.shown(i, p.sim)) return;
      const on = p.active === i;
      if (!on && !(p.labels && p.explode > 0.3)) return;
      list.push({ key: `part-${i}`, text: part.name, at: () => world.anchor(i), tone: on ? 'pick' : undefined, order: on ? 0 : 3, onClick: () => now.current.onActive(now.current.active === i ? null : i) });
    });
    return list;
  }, [world, p.id, p.active, p.labels, p.explode, p.sim]);
  useEffect(() => { api.labels.sync(tags); return () => api.labels.sync([]); }, [api, tags]);

  const shift = useMemo(() => new THREE.Vector3(), []), center = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }, raw) => {
    const dt = Math.min(raw, 0.1), s = now.current;
    world.update({ sim: s.sim, explode: s.explode, active: s.active, hover, flow: s.flow }, camera, dt, clock.elapsedTime);
    const far = frame(center);
    if (rig.current) {
      rig.current.carry(shift.copy(center).sub(last.current.c), far / last.current.far);
      last.current.c.copy(center); last.current.far = far;
      rig.current.drift = !!s.spin;
      rig.current.update(dt, size.width, size.height);
    }
    camera.updateMatrixWorld();
    api.room.value = 1;
    api.labels.top = (s.inset?.top ?? 0) * size.height; api.labels.right = (s.inset?.right ?? 0) * size.width;
    api.labels.layout(camera, size.width, size.height, dt);
  });

  const soft = world.unit.kind === 'headlamp' ? 0.3 : 1; // krom reflektor memantulkan lampu studio terlalu kuat
  const point = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); const i = world.pieceOf(e.object); setHover((h) => (h === i ? h : i)); };
  return (
    <>
      <group rotation-y={Math.atan2(world.from.x, world.from.z)}>
        <directionalLight position={[2.5, 4.5, 3]} color="#fff3e2" intensity={0.8 * soft} />
        <directionalLight position={[-3.4, 1.6, -2.4]} color="#8fd0ff" intensity={1.5 * soft} />
        <directionalLight position={[3.6, 0.6, -2]} color="#ffe2bd" intensity={0.8 * soft} />
      </group>
      <primitive
        object={world.root}
        onPointerMove={point} onPointerOut={() => setHover(null)}
        onClick={(e: ThreeEvent<MouseEvent>) => { if (e.delta > 6) return; const i = world.pieceOf(e.object); if (i === null) return; e.stopPropagation(); p.onActive(p.active === i ? null : i); }}
      />
      <OrbitControls
        ref={controls as never} enableZoom={!p.calm} enableDamping dampingFactor={0.09} enablePan={false} minDistance={world.size * 0.7} maxDistance={world.size * 16}
        minPolarAngle={0.15} maxPolarAngle={Math.PI / 2 + 0.12} onStart={() => rig.current?.release()}
      />
    </>
  );
}
const UP = new THREE.Vector3(0, 1, 0);

/** Kanvas kecil mandiri, dipakai di tab yang tidak menampilkan mobil. */
export function BenchStage({ quality, ...p }: BenchProps & { quality: QualityPref }) {
  use(loadLibrary());
  return <Stage quality={quality} label="Komponen tiga dimensi yang bisa diurai" onMiss={() => p.onActive(null)}><BenchScene {...p} /></Stage>;
}
export default BenchStage;
