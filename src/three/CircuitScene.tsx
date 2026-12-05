import { OrbitControls, useCursor } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Mesh, MeshBasicMaterial, Vector3 } from 'three';
import type { ComponentId, SimOutput } from '../sim/types';
import { Harness } from './Harness';
import { COMPONENTS, NAMES, POSITIONS, SCALES } from './layout';
import type { Point } from './layout';
import { Model, Print, Tag } from './models';
import { Vehicle } from './Vehicle';

export interface CircuitSceneProps {
  sim: SimOutput;
  selected: ComponentId | null;
  onSelect: (id: ComponentId | null) => void;
  showLabels: boolean;
  showFlow: boolean;
  xray: boolean;
  highlightFaults: boolean;
}

const overview: Point = [4.25, 4.0, 7.15];
const center: Point = [0, 0.95, 0.25];
const markings: Partial<Record<ComponentId, string>> = {
  fusibleLink: 'MAIN',
  fuseHead: 'HEAD · 10 A',
  fuseTail: 'TAIL · 10 A',
  fuseHlpLh: 'H-LP LH · 10 A',
  fuseHlpRh: 'H-LP RH · 10 A',
  relayHead: 'Relay HEAD',
  relayTail: 'Relay TAIL',
};

// Komponen kecil yang berdempetan di kotak sekring: labelnya hanya muncul saat hover/dipilih
// (nama sudah tercetak di badan komponen), agar tampilan tidak bertumpuk.
const COMPACT = new Set<ComponentId>(['fusibleLink', 'fuseHead', 'fuseTail', 'fuseHlpLh', 'fuseHlpRh', 'groundSwitch', 'groundBattery']);
const FUSE_BOX_LABEL: Point = [-1.28, 1.62, 0.15];

function Ring({ radius, fault = false, selected = false }: { radius: number; fault?: boolean; selected?: boolean }) {
  const ring = useRef<Mesh>(null);
  const paint = useRef<MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (!fault || !ring.current || !paint.current) return;
    const pulse = 0.5 + 0.5 * Math.sin(clock.elapsedTime * 6);
    ring.current.scale.setScalar(1 + pulse * 0.15);
    paint.current.opacity = 0.43 + pulse * 0.54;
  });
  return <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.11, 0]} raycast={() => {}}>
    <torusGeometry args={[radius, fault || selected ? 0.022 : 0.013, 8, 44]} />
    <meshBasicMaterial ref={paint} color={fault ? '#ff414f' : selected ? '#58e3ff' : '#d8f3ff'}
      transparent opacity={0.89} depthWrite={false} depthTest={false} />
  </mesh>;
}

function CameraControls({ selected }: { selected: ComponentId | null }) {
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  // Mulai dengan animasi agar kamera menyesuaikan rasio layar sejak awal.
  const moving = useRef(true);
  // Layar tegak (HP): bidang pandang horizontal sempit, jadi kamera dimundurkan.
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  const zoomOut = aspect < 1.3 ? Math.min(2.3, 1.3 / aspect) : 1;
  useEffect(() => { moving.current = true; }, [selected, zoomOut]);
  const destination = useMemo(() => {
    if (!selected) {
      const aim = new Vector3(...center);
      return { aim, eye: new Vector3(...overview).sub(aim).multiplyScalar(zoomOut).add(aim) };
    }
    const aim = new Vector3(...POSITIONS[selected]);
    const scale = SCALES[selected];
    const offset = (1.5 + scale * 3.2) * zoomOut;
    const fromCabin = selected === 'meter' || selected === 'comboSwitch';
    const eye = aim.clone().add(new Vector3(offset * 0.49, offset * 0.65, offset * (fromCabin ? -0.85 : 0.85)));
    return { aim, eye };
  }, [selected, zoomOut]);
  useFrame(({ camera }, dt) => {
    const orbit = controls.current;
    if (!orbit || !moving.current) return;
    const blend = 1 - Math.exp(-5.5 * dt);
    camera.position.lerp(destination.eye, blend);
    orbit.target.lerp(destination.aim, blend);
    if (camera.position.distanceToSquared(destination.eye) < 0.0001 && orbit.target.distanceToSquared(destination.aim) < 0.0001) {
      camera.position.copy(destination.eye);
      orbit.target.copy(destination.aim);
      moving.current = false;
    }
    orbit.update();
  });
  return <OrbitControls ref={controls} target={center} makeDefault enableDamping dampingFactor={0.08}
    minDistance={0.51} maxDistance={17} minPolarAngle={0.20} maxPolarAngle={Math.PI / 2 - 0.055}
    enablePan={false} onStart={() => { moving.current = false; }} />;
}

function Circuit({ sim, selected, onSelect, showLabels, showFlow, xray, highlightFaults }: CircuitSceneProps) {
  const [hovered, setHovered] = useState<ComponentId | null>(null);
  useCursor(hovered !== null);
  return <>
    <color attach="background" args={['#0f1722']} />
    <fog attach="fog" args={['#0f1722', 13, 32]} />
    <hemisphereLight args={['#dceeff', '#354254', 1.85]} />
    <directionalLight position={[4, 7, 4]} color="#f0f6ff" intensity={2.25} />
    <directionalLight position={[-4, 3, -4]} color="#9cceff" intensity={1.4} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.028, 0]}>
      <planeGeometry args={[80, 80]} />
      <meshStandardMaterial color="#182432" roughness={0.83} />
    </mesh>
    <gridHelper args={[48, 48, '#35465b', '#213044']} position={[0, -0.022, 0]} />
    <Vehicle xray={xray} />
    <Harness sim={sim} showFlow={showFlow} />
    {COMPONENTS.map(id => {
      const active = selected === id;
      const hover = hovered === id;
      const fault = highlightFaults && sim.faultyComponents.includes(id);
      const scale = SCALES[id];
      const radius = scale * (id.startsWith('headlamp') ? 0.91 : 0.71);
      const marking = markings[id];
      return <group key={id} position={POSITIONS[id]}>
        <group scale={scale}
          onPointerOver={(event) => { event.stopPropagation(); setHovered(id); }}
          onPointerOut={() => setHovered(current => current === id ? null : current)}
          onClick={(event) => { event.stopPropagation(); onSelect(id); }}>
          <Model id={id} sim={sim} selected={active} />
          {marking && <Print at={[0, id.startsWith('relay') ? 0.456 : 0.316, 0]}>{marking}</Print>}
        </group>
        {(active || hover) && <Ring radius={radius} selected={active} />}
        {fault && <Ring radius={radius * 1.25} fault />}
        {((showLabels && !COMPACT.has(id)) || hover || active) && <Tag at={[0, marking ? 0.31 : scale * 0.7 + 0.065, 0]}
          accent={active || hover ? '#a8f0ff' : undefined}>{NAMES[id]}</Tag>}
      </group>;
    })}
    {showLabels && !selected && <Tag at={FUSE_BOX_LABEL} accent="#ffc23d">Kotak Sekring &amp; Relay (Engine Room R/B)</Tag>}
    <CameraControls selected={selected} />
  </>;
}

export function CircuitScene(props: CircuitSceneProps) {
  return <Canvas style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', background: '#0f1722' }}
    aria-label="Rangkaian headlamp tiga dimensi" dpr={[1, 1.5]}
    camera={{ position: overview, fov: 43, near: 0.05, far: 75 }}
    onPointerMissed={() => props.onSelect(null)}>
    <Circuit {...props} />
  </Canvas>;
}

export default CircuitScene;
