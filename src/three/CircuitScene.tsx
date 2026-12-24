/** Adegan utama: mobil dengan rangkaian headlamp yang hidup mengikuti simulasi. */
import { OrbitControls, useCursor } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { use, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitImpl } from 'three/addons/controls/OrbitControls.js';
import { WIRE_BY_ID } from '../sim/topology';
import type { ComponentId, SimOutput, WireId } from '../sim/types';
import { BenchScene } from './Bench';
import type { BenchProps } from './Bench';
import { loadLibrary } from './kit/assets';
import type { QualityPref } from './kit/quality';
import { COMPONENT_IDS, FOCUS, IN_BOX, NAMES, VIEWS } from './layout';
import type { View, ViewName } from './layout';
import { Stage, useStage } from './Stage';
import type { TagSpec } from './world/labels';
import { NO_INSET, Rig } from './world/rig';
import type { Inset } from './world/rig';
import { BEHIND_DASH, UNDER_HOOD, World } from './world/world';

/** Kendali dari luar kanvas: remote TV dan tombol di layar. */
export interface CameraHandle { nudge(dTheta: number, dPhi: number, zoom: number): void; home(): void }

export interface CircuitSceneProps {
  sim: SimOutput;
  selected: ComponentId | null;
  onSelect: (id: ComponentId | null) => void;
  showLabels: boolean;
  showFlow: boolean;
  xray: boolean;
  hood: boolean;
  highlightFaults: boolean;
  view: ViewName;
  /** Sudut pandang khusus (tur); mengalahkan `view` dan komponen terpilih. */
  shot?: View | null;
  focusWires?: ReadonlySet<WireId> | null;
  /** Tampilkan dinding uji pola sorot. */
  wall?: boolean;
  quality: QualityPref;
  inset?: Inset;
  drift?: boolean;
  handle?: React.RefObject<CameraHandle | null>;
  /** Bila diisi, meja bongkar menggantikan mobil. */
  bench?: Omit<BenchProps, 'inset' | 'handle'> | null;
  onReady?: () => void;
  /** false = panggung tersembunyi (tab lain terbuka). */
  active?: boolean;
}

const V = (p: readonly number[]) => new THREE.Vector3(p[0], p[1], p[2]);
const nf = (v: number, d: number) => v.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });

function CarScene(p: CircuitSceneProps) {
  const lib = use(loadLibrary());
  const api = useStage();
  const { camera, size, gl } = useThree();
  const world = useMemo(() => new World(lib, api.quality), [lib, api]);
  const controls = useRef<OrbitImpl>(null);
  const rig = useRef<Rig | null>(null);
  const [hovered, setHovered] = useState<ComponentId | null>(null);
  const [wire, setWire] = useState<{ id: WireId; at: THREE.Vector3 } | null>(null);
  const active = !p.bench;
  useCursor(active && (hovered !== null || wire !== null));
  const now = useRef(p);
  now.current = p;
  const inset = p.inset ?? NO_INSET;
  const wall = p.wall ?? (!p.selected && !p.shot && p.view === 'sorot');

  /* ---- Kamera ---- */
  const goal = useMemo<{ eye: THREE.Vector3; aim: THREE.Vector3 }>(() => {
    const k = Rig.fit(size.width, size.height, inset);
    if (p.shot) { const aim = V(p.shot.aim); return { aim, eye: V(p.shot.eye).sub(aim).multiplyScalar(k).add(aim) }; }
    if (p.selected) {
      const f = FOCUS[p.selected], aim = V(f.at);
      return { aim, eye: V(f.from).normalize().multiplyScalar(f.dist * k).add(aim) };
    }
    const v = VIEWS[p.view], aim = V(v.aim), inside = p.view === 'kabin';
    return { aim, eye: V(v.eye).sub(aim).multiplyScalar(inside ? Math.min(1.25, k) : k).add(aim) };
  }, [p.shot, p.selected, p.view, size.width, size.height, inset]);

  useEffect(() => {
    if (!controls.current || !active) return;
    if (!rig.current) { rig.current = new Rig(camera as THREE.PerspectiveCamera, controls.current); rig.current.go(goal.eye.clone().multiplyScalar(1.5), goal.aim, { quick: true }); rig.current.go(goal.eye, goal.aim, { span: 2.2 }); }
    else rig.current.go(goal.eye, goal.aim);
  }, [goal, camera, active]);
  // Kembali dari meja bongkar: mulai dari titik yang sedikit lebih jauh supaya terasa "mundur" ke mobil
  const wasActive = useRef(active);
  useEffect(() => {
    if (active && !wasActive.current && rig.current) { rig.current.go(goal.eye.clone().sub(goal.aim).multiplyScalar(1.35).add(goal.aim), goal.aim, { quick: true }); rig.current.go(goal.eye, goal.aim, { span: 1.1 }); }
    wasActive.current = active;
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { rig.current?.setInset(inset); }, [inset]);
  useEffect(() => { if (rig.current) rig.current.drift = !!p.drift; }, [p.drift]);
  useEffect(() => {
    if (!p.handle || !active) return;
    const h = p.handle;
    h.current = { nudge: (a, b, z) => rig.current?.push(a, b, z), home: () => rig.current?.go(goal.eye, goal.aim) };
    return () => { h.current = null; };
  }, [p.handle, goal, active]);

  /* ---- Arahkan ke kabel ---- */
  useEffect(() => {
    const el = gl.domElement, ray = new THREE.Raycaster(), at = new THREE.Vector2();
    const probe = (e: PointerEvent | MouseEvent) => {
      const r = el.getBoundingClientRect();
      at.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(at, camera);
      const px = (e as PointerEvent).pointerType === 'mouse' ? 9 : 20;
      return world.harness.pick(ray.ray, (px * 2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360)) / r.height);
    };
    const usable = () => !now.current.bench && (now.current.xray || now.current.hood);
    let next = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.buttons || performance.now() < next) return;
      next = performance.now() + 45;
      const hit = usable() ? probe(e) : null;
      setWire((w) => (hit ? (w?.id === hit.id && w.at.distanceTo(hit.point) < 0.05 ? w : { id: hit.id, at: hit.point }) : null));
    };
    const tap = (e: MouseEvent) => { if (!usable()) return; const hit = probe(e); setWire(hit ? { id: hit.id, at: hit.point } : null); };
    const leave = () => setWire(null);
    el.addEventListener('pointermove', move); el.addEventListener('click', tap); el.addEventListener('pointerleave', leave);
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('click', tap); el.removeEventListener('pointerleave', leave); };
  }, [gl, camera, world]);

  /* ---- Label ---- */
  const closeUp = p.selected !== null || p.view === 'kotak';
  const canSee = (id: ComponentId) => p.xray || p.selected === id || (p.hood ? !BEHIND_DASH.has(id) : !UNDER_HOOD.has(id) && !BEHIND_DASH.has(id));
  const tags = useMemo(() => {
    const list: TagSpec[] = [];
    if (!active) return list;
    const add = (id: ComponentId, order: number) => {
      const f = FOCUS[id], pick = p.selected === id, bad = p.highlightFaults && p.sim.faultyComponents.includes(id);
      list.push({ key: id, text: NAMES[id], at: V([f.at[0], f.at[1] + f.size[1] / 2, f.at[2]]), tone: pick ? 'pick' : bad ? 'fault' : undefined, order, onClick: () => now.current.onSelect(id) });
    };
    const tour = !!p.focusWires || !!p.shot, nearBox = !tour && closeUp && (p.view === 'kotak' || IN_BOX.includes(p.selected as ComponentId));
    for (const id of COMPONENT_IDS) {
      if (!canSee(id)) continue;
      const pick = p.selected === id || hovered === id, bad = p.highlightFaults && p.sim.faultyComponents.includes(id);
      if (pick || bad) { add(id, 0); continue; }
      if (tour) { if (p.focusWires && [...p.focusWires].some((w) => WIRE_BY_ID[w].from === id || WIRE_BY_ID[w].to === id)) add(id, 2); continue; }
      if (!p.showLabels) continue;
      if (IN_BOX.includes(id)) { if (nearBox) add(id, 3); continue; }
      if (nearBox || p.view === 'sorot') continue;
      if (p.selected && FOCUS[p.selected].dist < 0.7) continue;
      add(id, id.startsWith('ground') ? 6 : 2);
    }
    if (p.showLabels && !tour && !nearBox && !p.selected && p.view !== 'sorot' && (p.xray || p.hood)) list.push({ key: 'box', text: 'Kotak Sekring & Relay', at: V([0.49, 0.905, -0.3]), tone: 'group', order: 1 });
    if (p.showLabels && p.sim.input.fog && !tour && !nearBox && !p.selected && p.view !== 'sorot') list.push({ key: 'fog', text: 'Lampu Kabut', at: V([world.fog.at.x, world.fog.at.y + 0.045, world.fog.at.z]), order: 1 });
    if (wire) {
      const w = WIRE_BY_ID[wire.id], s = p.sim.wires[wire.id];
      list.push({ key: 'wire', text: w.label, sub: `${nf(s.voltage, 2)} V · ${nf(s.current, 2)} A · kabel ${w.color}`, at: wire.at, tone: 'wire', order: -1 });
    }
    return list;
  }, [active, p.selected, p.xray, p.hood, p.showLabels, p.highlightFaults, p.sim, p.view, p.shot, p.focusWires, hovered, wire, closeUp]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (active) api.labels.sync(tags); }, [api, tags, active]);

  useFrame(({ clock }, raw) => {
    world.root.visible = active;
    if (!active) return;
    const dt = Math.min(raw, 0.1), s = now.current;
    rig.current?.update(dt, size.width, size.height);
    camera.updateMatrixWorld();
    world.update({
      sim: s.sim, xray: s.xray, hood: s.hood, selected: s.selected, hovered, wire: wire?.id ?? null, flow: s.showFlow, faults: s.highlightFaults,
      focusWires: s.focusWires ?? null, wall, cabin: !s.shot && s.view === 'kabin',
    }, camera, dt, clock.elapsedTime);
    api.room.value = world.room;
    api.labels.top = (s.inset?.top ?? 0) * size.height; api.labels.right = (s.inset?.right ?? 0) * size.width;
    api.labels.layout(camera, size.width, size.height, dt);
  });

  return (
    <>
      <directionalLight position={[3.5, 6, 4]} color="#fff3e2" intensity={active ? 0.35 : 0} />
      <primitive object={world.root} />
      {active && COMPONENT_IDS.map((id) => {
        const f = FOCUS[id];
        if (!canSee(id)) return null;
        return (
          <mesh
            key={id} position={f.at} visible={false}
            onPointerOver={(e) => { e.stopPropagation(); setHovered(id); }}
            onPointerOut={() => setHovered((h) => (h === id ? null : h))}
            onClick={(e) => { if (e.delta > 6) return; e.stopPropagation(); p.onSelect(id); }}
          >
            <boxGeometry args={f.size} />
          </mesh>
        );
      })}
      <OrbitControls
        ref={controls as never} enabled={active} enableDamping dampingFactor={0.09} enablePan={false} minDistance={0.16} maxDistance={11}
        minPolarAngle={0.12} maxPolarAngle={Math.PI / 2 - 0.02} onStart={() => rig.current?.release()}
      />
    </>
  );
}

export function CircuitScene(props: CircuitSceneProps) {
  use(loadLibrary()); // tahan di luar kanvas: panggung baru dipasang setelah model siap
  const { bench } = props;
  return (
    <Stage quality={props.quality} active={props.active} label="Rangkaian headlamp tiga dimensi" onReady={props.onReady} onMiss={() => (bench ? bench.onActive(null) : props.onSelect(null))}>
      <CarScene {...props} />
      {bench && <BenchScene key={bench.id} {...bench} inset={props.inset} handle={props.handle} />}
    </Stage>
  );
}
export default CircuitScene;
