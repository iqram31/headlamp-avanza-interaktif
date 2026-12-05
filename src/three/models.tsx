import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, CanvasTexture, CatmullRomCurve3, DoubleSide, Group, MathUtils, MeshBasicMaterial, MeshStandardMaterial, Shape, SpotLight, SRGBColorSpace, Vector3 } from 'three';
import type { ComponentId, LampState, SimOutput } from '../sim/types';
import type { Point } from './layout';

const metal = '#a6b5c3';
const dark = '#202b38';
const copper = '#bc682c';
const housingOptions = { depth: 0.29, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 2 };

export function Box({ at = [0, 0, 0], size, color, alpha = 1, metallic = 0, rotation }: {
  at?: Point; size: Point; color: string; alpha?: number; metallic?: number; rotation?: Point;
}) {
  return <mesh position={at} rotation={rotation}>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} metalness={metallic} roughness={0.44}
      transparent={alpha < 1} opacity={alpha} depthWrite={alpha === 1} />
  </mesh>;
}

function Disc({ at, radius, height, color, rotation }: {
  at: Point; radius: number; height: number; color: string; rotation?: Point;
}) {
  return <mesh position={at} rotation={rotation}>
    <cylinderGeometry args={[radius, radius, height, 16]} />
    <meshStandardMaterial color={color} metalness={0.32} roughness={0.4} />
  </mesh>;
}

export function Tag({ at, children, accent = '#cbd9e7' }: {
  at: Point; children: React.ReactNode; accent?: string;
}) {
  return <Html position={at} center zIndexRange={[20, 1]} style={{ pointerEvents: 'none' }}>
    <span style={{
      display: 'block', whiteSpace: 'nowrap', color: accent, background: '#101b28ed',
      border: '1px solid #476077', padding: '2px 5px', borderRadius: 4,
      font: '600 10px/1.2 system-ui, sans-serif', pointerEvents: 'none',
    }}>{children}</span>
  </Html>;
}

export function Print({ at, children }: { at: Point; children: string }) {
  const ink = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 48;
    const context = canvas.getContext('2d');
    if (context) {
      context.font = 'bold 34px system-ui, sans-serif';
      context.fillStyle = '#f2f6fb';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(children, 128, 24, 248);
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, [children]);
  useEffect(() => () => ink.dispose(), [ink]);
  return <mesh position={at} rotation={[-Math.PI / 2, 0, 0]} raycast={() => {}}>
    <planeGeometry args={children.length === 1 ? [0.65, 0.12] : [0.88, 0.16]} />
    <meshBasicMaterial map={ink} transparent depthWrite={false} alphaTest={0.12} />
  </mesh>;
}

function Battery({ sim, detail }: { sim: SimOutput; detail: boolean }) {
  return <>
    <Box size={[1.35, 0.78, 0.95]} color={dark} alpha={detail ? 0.27 : 1} />
    {!detail && <Box at={[0, 0.4, 0]} size={[1.38, 0.10, 0.98]} color="#364757" />}
    {Array.from({ length: 6 }, (_, i) => {
      const x = (i - 2.5) * 0.208;
      return detail ? <group key={i} position={[x, 0, 0]}>
        <Box at={[0, -0.14, 0]} size={[0.19, 0.43, 0.79]} color="#54a2c0" alpha={0.37} />
        <Box at={[-0.045, 0.02, 0]} size={[0.027, 0.54, 0.68]} color={copper} />
        <Box at={[0.045, 0.02, 0]} size={[0.027, 0.54, 0.68]} color={metal} />
      </group> : <Disc key={i} at={[x, 0.47, 0.12]} radius={0.07} height={0.045} color="#60788b" />;
    })}
    <Disc at={[-0.49, 0.51, -0.27]} radius={0.10} height={0.22} color="#df423b" />
    <Disc at={[0.49, 0.51, -0.27]} radius={0.10} height={0.22} color="#090d12" />
    {!detail && <>
      <Print at={[-0.49, 0.626, -0.27]}>+</Print>
      <Print at={[0.49, 0.626, -0.27]}>−</Print>
    </>}
    <Tag at={[0, -0.04, 0.55]}>{sim.batteryLoaded.toFixed(1)} V</Tag>
    {detail && <>
      <Tag at={[-0.49, 0.79, -0.27]} accent="#ff9386">Terminal +</Tag>
      <Tag at={[0.49, 0.72, -0.27]}>Terminal −</Tag>
      <Tag at={[0, -0.58, 0.37]}>6 sel · pelat + dan −</Tag>
    </>}
  </>;
}

function Fuse({ id, sim, detail }: {
  id: keyof SimOutput['fuses']; sim: SimOutput; detail: boolean;
}) {
  const main = id === 'fusibleLink';
  const blown = sim.fuses[id] === 'blown';
  const width = main ? 1.28 : 1;
  const strip = main ? 0.17 : 0.07;
  return <>
    <Box size={[width, 0.62, 0.36]} color={main ? '#ecad55' : '#ef302e'} alpha={0.4} />
    {[-0.31, 0.31].map(x => <Box key={x} at={[x, -0.3, 0]} size={[0.15, 0.64, 0.105]} color={metal} metallic={0.55} />)}
    {blown ? <>
      {[-0.19, 0.19].map(x => <Box key={x} at={[x, 0.042, 0]} size={[0.24, strip, 0.102]} color={copper} />)}
      <Box at={[0, 0.11, -0.065]} size={[0.17, 0.22, 0.035]} color="#231412" />
    </> : <Box at={[0, 0.042, 0]} size={[0.62, strip, 0.105]} color={copper} metallic={0.46} />}
    {detail && <Tag at={[0, 0.42, 0.16]}>{main ? 'MAIN' : '10'}</Tag>}
  </>;
}

function Relay({ id, sim, open, detail }: {
  id: 'relayHead' | 'relayTail'; sim: SimOutput; open: boolean; detail: boolean;
}) {
  const head = id === 'relayHead';
  const closed = head ? sim.relayHeadOn : sim.relayTailOn;
  const energized = sim.wires[head ? 'fuseHead_headCoil' : 'fuseHead_tailCoil'].current > 0;
  const arm = useRef<Group>(null);
  const spring = useMemo(() => new CatmullRomCurve3(Array.from({ length: 61 }, (_, i) => {
    const angle = i * Math.PI / 6;
    return new Vector3(Math.cos(angle) * 0.075, i * 0.005, Math.sin(angle) * 0.075);
  })), []);
  useFrame((_, dt) => {
    if (arm.current) arm.current.rotation.z = MathUtils.damp(arm.current.rotation.z, closed ? 0 : 0.29, 13, dt);
  });
  return <>
    <Box at={[0, -0.43, 0]} size={[1.04, 0.16, 0.9]} color="#121820" />
    <Box at={[0, 0.04, 0]} size={[1.01, 0.82, 0.86]} color={open ? '#6791a9' : '#141923'} alpha={open ? 0.18 : 1} />
    {open && <>
      <Disc at={[-0.22, -0.1, 0]} radius={0.135} height={0.48} color="#647380" />
      {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[-0.22, -0.25 + i * 0.035, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.16, 0.023, 6, 18]} />
        <meshStandardMaterial color={copper} emissive="#ff6418" emissiveIntensity={energized ? 1.35 : 0} metalness={0.45} />
      </mesh>)}
      <Box at={[0.31, -0.17, 0]} size={[0.13, 0.40, 0.15]} color={copper} />
      <Disc at={[0.31, 0.05, 0]} radius={0.075} height={0.055} color={metal} />
      <group ref={arm} position={[-0.39, 0.12, 0]} rotation={[0, 0, 0.29]}>
        <Box at={[0.35, 0.016, 0]} size={[0.76, 0.08, 0.22]} color={metal} metallic={0.6} />
        <Disc at={[0.70, -0.03, 0]} radius={0.068} height={0.032} color={metal} />
      </group>
      <Box at={[0.06, -0.29, 0.07]} size={[0.16, 0.30, 0.17]} color="#425363" />
      <mesh position={[0.06, -0.15, 0.07]}>
        <tubeGeometry args={[spring, 36, 0.014, 6, false]} />
        <meshStandardMaterial color={metal} metalness={0.65} />
      </mesh>
    </>}
    {[-0.29, 0.29].flatMap(x => [-0.23, 0.23].map(z =>
      <Box key={`${x}/${z}`} at={[x, -0.62, z]} size={[0.14, 0.25, 0.055]} color={metal} metallic={0.6} />))}
    {detail && <>
      <Tag at={[-0.36, -0.15, 0.52]}>Koil</Tag>
      <Tag at={[-0.11, 0.5, 0]}>Armature</Tag>
      <Tag at={[0.06, -0.29, 0.54]}>Pegas</Tag>
      <Tag at={[0.52, 0.15, 0.46]}>Kontak</Tag>
      <Tag at={[0.26, -0.78, 0.28]}>Terminal</Tag>
    </>}
  </>;
}

function Beam({ at, length, radius, drop, level, cone }: {
  at: Point; length: number; radius: number; drop: number;
  level: React.RefObject<number>; cone: React.RefObject<MeshBasicMaterial | null>;
}) {
  const light = useRef<SpotLight>(null);
  const target = useMemo(() => {
    const spotTarget = new Group();
    spotTarget.position.set(0, drop, length);
    return spotTarget;
  }, [drop, length]);
  const axisLength = Math.hypot(length, drop);
  useFrame(() => {
    if (light.current) light.current.intensity = level.current * (length > 5 ? 85 : 48);
    if (cone.current) cone.current.opacity = level.current * 0.075;
  });
  return <group position={at}>
    <primitive object={target} />
    <spotLight ref={light} target={target} color="#e1edff" intensity={0} distance={length * 1.55}
      angle={Math.atan(radius / axisLength)} penumbra={0.88} />
    <mesh position={[0, drop / 2, length / 2]} rotation={[-Math.atan2(length, -drop), 0, 0]} raycast={() => {}}>
      <coneGeometry args={[radius, axisLength, 24, 1, true]} />
      <meshBasicMaterial ref={cone} color="#b6d8ff" blending={AdditiveBlending}
        transparent opacity={0} depthWrite={false} side={DoubleSide} forceSinglePass />
    </mesh>
  </group>;
}

function Headlamp({ state, detail, mirror }: { state: LampState; detail: boolean; mirror: number }) {
  const low = useRef(0);
  const high = useRef(0);
  const levels = useRef({ until: 0, flicker: 1 });
  const lowMaterial = useRef<MeshStandardMaterial>(null);
  const highMaterial = useRef<MeshStandardMaterial>(null);
  const guide = useRef<MeshStandardMaterial>(null);
  const lowCone = useRef<MeshBasicMaterial>(null);
  const highCone = useRef<MeshBasicMaterial>(null);
  const housing = useMemo(() => {
    const shape = new Shape();
    shape.moveTo(-0.86, -0.15);
    shape.lineTo(0.65, -0.21);
    shape.lineTo(0.89, 0.21);
    shape.lineTo(-0.84, 0.18);
    shape.closePath();
    return shape;
  }, []);
  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    if (state.flicker && time >= levels.current.until) {
      levels.current.until = time + 0.033 + Math.random() * 0.09;
      levels.current.flicker = Math.random() < 0.43 ? 0.06 : 0.65 + Math.random() * 0.35;
    }
    const factor = state.flicker ? levels.current.flicker : 1;
    low.current = state.low * factor;
    high.current = state.high * factor;
    if (lowMaterial.current) lowMaterial.current.emissiveIntensity = low.current * 3.2;
    if (highMaterial.current) highMaterial.current.emissiveIntensity = high.current * 4.3;
    if (guide.current) guide.current.emissiveIntensity = state.position * factor * 2.7;
  });
  return <group scale={[mirror, 1, 1]}>
    <mesh position={[0, 0, -0.11]}>
      <extrudeGeometry args={[housing, housingOptions]} />
      <meshStandardMaterial color="#172430" transparent={detail} opacity={detail ? 0.25 : 1} depthWrite={!detail} />
    </mesh>
    <Disc at={[0.39, -0.024, 0.227]} radius={0.151} height={0.09} rotation={[Math.PI / 2, 0, 0]} color={metal} />
    <mesh position={[0.39, -0.024, 0.28]} scale={[1, 1, 0.49]}>
      <sphereGeometry args={[0.109, 18, 10]} />
      <meshStandardMaterial ref={lowMaterial} color="#638297" emissive="#d3ecff" emissiveIntensity={0} />
    </mesh>
    {[-0.54, -0.34, -0.14].map(x => <Box key={x} at={[x, -0.035, 0.215]} size={[0.17, 0.19, 0.082]} color="#8595a0" metallic={0.52} />)}
    <mesh position={[-0.34, -0.026, 0.263]}>
      <boxGeometry args={[0.53, 0.056, 0.02]} />
      <meshStandardMaterial ref={highMaterial} color="#9daebd" emissive="#e8f3ff" emissiveIntensity={0} />
    </mesh>
    <mesh position={[-0.015, 0.116, 0.238]} rotation={[0, 0, 0.024]}>
      <boxGeometry args={[1.54, 0.036, 0.035]} />
      <meshStandardMaterial ref={guide} color="#abbec7" emissive="#f2f7ff" emissiveIntensity={0} />
    </mesh>
    {detail && <>
      <Box at={[0.21, 0, -0.18]} size={[0.72, 0.39, 0.062]} color="#267454" />
      {[-0.06, 0.08, 0.22, 0.36, 0.50].map(x =>
        <Box key={x} at={[x, 0.01, -0.30]} size={[0.06, 0.34, 0.18]} color={metal} metallic={0.7} />)}
      <Box at={[-0.52, 0, -0.25]} size={[0.51, 0.22, 0.23]} color="#344859" />
      {['+B', 'HL', 'HU', 'TAIL', 'E'].map((pin, i) => {
        const x = -0.71 + 0.095 * i;
        return <group key={pin}>
          <Box at={[x, 0, -0.39]} size={[0.042, 0.045, 0.14]} color={copper} />
          <Tag at={[x, -0.24 - (i % 2) * 0.16, -0.5]}>{pin}</Tag>
        </group>;
      })}
      <Tag at={[0.51, 0.33, 0.32]}>Proyektor LO</Tag>
      <Tag at={[-0.54, -0.30, 0.30]}>LED HI</Tag>
      <Tag at={[-0.38, 0.29, 0.28]}>Pemandu cahaya senja</Tag>
      <Tag at={[0.46, 0.26, -0.42]}>Pendingin dan papan driver</Tag>
    </>}
    {!detail && <>
      <Beam at={[0.39, -0.024, 0.33]} length={4.2} radius={1.66} drop={-0.87} level={low} cone={lowCone} />
      <Beam at={[-0.34, -0.024, 0.33]} length={7.5} radius={1.23} drop={-0.19} level={high} cone={highCone} />
    </>}
  </group>;
}

function Switch({ sim, detail }: { sim: SimOutput; detail: boolean }) {
  const stalk = useRef<Group>(null);
  const tip = useRef<Group>(null);
  const contact = useRef<Group>(null);
  const setting = ['OFF', 'TAIL', 'HEAD'].indexOf(sim.input.lightSwitch);
  // Pada setir kanan, tuas kiri mengarah ke tengah kendaraan (+X).
  const tilt = sim.input.dimmer === 'HI' ? -0.29 : sim.input.dimmer === 'FLASH' ? 0.29 : 0;
  useFrame((_, dt) => {
    if (stalk.current) stalk.current.rotation.y = MathUtils.damp(stalk.current.rotation.y, tilt, 11, dt);
    if (tip.current) tip.current.rotation.x = MathUtils.damp(tip.current.rotation.x, setting * 0.84, 11, dt);
    if (contact.current) contact.current.position.z = MathUtils.damp(contact.current.position.z, tilt * 0.48, 11, dt);
  });
  return <>
    <Box size={[0.49, 0.33, 0.53]} color={dark} alpha={detail ? 0.22 : 1} />
    {!detail && <>
      <mesh position={[-0.13, 0.29, -0.32]} rotation={[-0.42, 0, 0]}>
        <torusGeometry args={[0.48, 0.052, 8, 32]} />
        <meshStandardMaterial color="#223140" />
      </mesh>
      <Box at={[-0.13, 0.29, -0.32]} size={[0.82, 0.1, 0.08]} color={dark} />
    </>}
    <group ref={stalk}>
      <Disc at={[0.52, 0.02, 0]} radius={0.065} height={0.91} rotation={[0, 0, Math.PI / 2]} color="#425363" />
      <group ref={tip} position={[0.94, 0.02, 0]}>
        <Disc at={[0, 0, 0]} radius={0.123} height={0.33} rotation={[0, 0, Math.PI / 2]} color="#19222d" />
        <Box at={[0, 0.121, 0]} size={[0.14, 0.025, 0.042]} color="#cce9ff" />
      </group>
    </group>
    {detail && <>
      <Box at={[0, -0.1, 0]} size={[0.39, 0.07, 0.42]} color="#84613a" />
      {[-0.14, 0, 0.14].map(z => <Box key={z} at={[0.02, -0.05, z]} size={[0.29, 0.028, 0.055]} color={copper} />)}
      <group ref={contact}><Box at={[0.09, -0.003, 0]} size={[0.12, 0.055, 0.09]} color="#e5bb65" /></group>
      <Tag at={[0.24, 0.20, 0.32]}>Kontak geser</Tag>
    </>}
    <Tag at={[0.88, 0.22, 0]} accent="#a2eaff">{detail ? 'OFF · TAIL · HEAD | ' : ''}{sim.input.lightSwitch} · {sim.input.dimmer}</Tag>
  </>;
}

function Meter({ active, detail }: { active: boolean; detail: boolean }) {
  const color = active ? '#54baff' : '#28465e';
  return <group rotation={[0, Math.PI, 0]}>
    <Box size={[1.24, 0.56, 0.30]} color="#273649" alpha={detail ? 0.62 : 1} />
    {[-0.37, 0.37].map(x => <mesh key={x} position={[x, 0, 0.166]}>
      <torusGeometry args={[0.17, 0.013, 6, 24]} />
      <meshStandardMaterial color="#8da1b6" />
    </mesh>)}
    <mesh position={[0.09, 0, 0.175]} rotation={[0, 0, -Math.PI / 2]}>
      <ringGeometry args={[0.088, 0.109, 24, 1, 0, Math.PI]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={active ? 2 : 0} />
    </mesh>
    <Box at={[0.09, 0, 0.179]} size={[0.018, 0.20, 0.016]} color={color} />
    {[-0.064, -0.023, 0.023, 0.064].map(y => <mesh key={y} position={[-0.042, y, 0.176]}>
      <boxGeometry args={[0.102, 0.015, 0.018]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={active ? 2 : 0} />
    </mesh>)}
    {detail && <Tag at={[0, 0.41, 0.14]}>Lampu jauh · {active ? 'menyala' : 'padam'}</Tag>}
  </group>;
}

function Ground({ rust, detail }: { rust: boolean; detail: boolean }) {
  const finish = rust ? '#a8582e' : metal;
  return <>
    <Box at={[0, -0.22, 0]} size={[0.92, 0.10, 0.74]} color="#617789" metallic={0.44} />
    <Box at={[0.25, -0.10, 0]} size={[0.48, 0.095, 0.24]} color={finish} />
    <Disc at={[0, -0.11, 0]} radius={0.26} height={0.09} color={finish} />
    <mesh position={[0, 0.009, 0]}>
      <cylinderGeometry args={[0.15, 0.15, 0.16, 6]} />
      <meshStandardMaterial color={finish} metalness={rust ? 0.14 : 0.6} roughness={rust ? 0.9 : 0.33} />
    </mesh>
    <Disc at={[0.53, -0.09, 0]} radius={0.093} height={0.38} rotation={[0, 0, Math.PI / 2]} color="#27313c" />
    {detail && <Tag at={[0, 0.26, 0]}>Baut · ring · terminal{rust ? ' berkarat' : ' massa'}</Tag>}
  </>;
}

export function Model({ id, sim, detail = false, selected = false }: {
  id: ComponentId; sim: SimOutput; detail?: boolean; selected?: boolean;
}) {
  switch (id) {
    case 'battery': return <Battery sim={sim} detail={detail} />;
    case 'fusibleLink':
    case 'fuseHead':
    case 'fuseTail':
    case 'fuseHlpLh':
    case 'fuseHlpRh': return <Fuse id={id} sim={sim} detail={detail} />;
    case 'relayHead':
    case 'relayTail': return <Relay id={id} sim={sim} open={detail || selected} detail={detail} />;
    case 'headlampLh':
    case 'headlampRh': return <Headlamp state={sim.lamps[id === 'headlampLh' ? 'lh' : 'rh']}
      detail={detail} mirror={!detail && id === 'headlampRh' ? -1 : 1} />;
    case 'comboSwitch': return <Switch sim={sim} detail={detail} />;
    case 'meter': return <Meter active={sim.highIndicator} detail={detail} />;
    case 'groundLh':
    case 'groundRh':
    case 'groundSwitch':
    case 'groundBattery': return <Ground rust={id === 'groundLh' && sim.input.faults.includes('groundLhCorroded')} detail={detail} />;
  }
}
