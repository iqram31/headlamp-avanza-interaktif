import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { CatmullRomCurve3, Color, InstancedMesh, Object3D, Vector3 } from 'three';
import { WIRES, WIRE_KIND_COLOR } from '../sim/topology';
import type { WireDef } from '../sim/topology';
import type { SimOutput } from '../sim/types';
import { POSITIONS } from './layout';
import type { Point } from './layout';

const SEGMENTS = 64;
const MAX_DOTS = 20;
const lampPorts: Partial<Record<WireDef['kind'], number>> = {
  power: -0.17, low: -0.085, high: 0, tail: 0.085, ground: 0.17,
};

function terminal(id: WireDef['from'], wire: WireDef): Point {
  const [x, y, z] = POSITIONS[id];
  if (id === 'battery') return [x + (wire.kind === 'ground' ? 0.255 : -0.255), y + 0.31, z - 0.14];
  if (id === 'headlampLh' || id === 'headlampRh') return [x + (lampPorts[wire.kind] ?? 0), y, z - 0.12];
  if (id.startsWith('ground') || id.startsWith('junction')) return [x, y, z];
  return [x, y - 0.065, z];
}

function route(wire: WireDef, index: number) {
  const from = terminal(wire.from, wire);
  const to = terminal(wire.to, wire);
  const lane = (index % 7 - 3) * 0.043;
  const points: Point[] = [from];

  // Kabel lampu mengikuti penyangga depan, lalu berbelok ke ruang mesin.
  if (wire.id === 'bat_fl' || wire.id === 'bat_ground') {
    const edge = wire.kind === 'ground' ? -2.46 : -2.23;
    points.push([edge, 1.31, 1.02], [edge, 0.87, to[2] + 0.17]);
  } else if (wire.id === 'lampLh_ground' || wire.id === 'lampRh_ground') {
    points.push([(from[0] + to[0]) / 2, 0.91, 2.19]);
  } else if (from[2] > 2 || to[2] > 2) {
    const fromLamp = from[2] > 2;
    const lamp = fromLamp ? from : to;
    const other = fromLamp ? to : from;
    const forward: Point = [lamp[0], 0.78 + lane, 2.08];
    const across: Point = [other[0], 0.78 + lane, 1.85 + lane];
    if (fromLamp) points.push(forward, across);
    else points.push(across, forward);
    const branch: Point = [other[0] + lane, 0.77, other[2] + 0.23];
    if (fromLamp) points.push(branch);
    else points.splice(1, 0, branch);
  } else {
    const y = Math.min(from[1], to[1]) - 0.13 + lane * 0.43;
    points.push([from[0] + lane, y, from[2] - 0.06],
      [to[0] + lane, y, to[2] + 0.07]);
  }

  points.push(to);
  return new CatmullRomCurve3(points.map(point => new Vector3(...point)));
}

function Cable({ wire, index, sim, showFlow }: {
  wire: WireDef; index: number; sim: SimOutput; showFlow: boolean;
}) {
  const { live, current } = sim.wires[wire.id];
  const color = WIRE_KIND_COLOR[wire.kind];
  const curve = useMemo(() => route(wire, index), [wire, index]);
  const samples = useMemo(() => curve.getSpacedPoints(SEGMENTS), [curve]);
  const length = useMemo(() => curve.getLength(), [curve]);
  const rate = Math.log1p(current * 30);
  const count = Math.min(MAX_DOTS, Math.max(2, Math.round(length * (1 + rate * 1.35))));
  const particles = useRef<InstancedMesh>(null);
  const phase = useRef(0);
  const marker = useMemo(() => new Object3D(), []);
  const insulation = useMemo(() => new Color(color), [color]);
  const dim = useMemo(() => insulation.clone().multiplyScalar(0.28), [insulation]);
  const sparkle = useMemo(() => new Color(color).lerp(new Color('#ffffff'), 0.48).multiplyScalar(1.65), [color]);
  const active = showFlow && current > 0.005;

  useFrame((_, dt) => {
    const mesh = particles.current;
    if (!mesh) return;
    phase.current = (phase.current + dt * (0.22 + rate * 0.37) / length) % 1;
    for (let i = 0; i < count; i++) {
      const t = ((phase.current + i / count) % 1) * SEGMENTS;
      const step = Math.min(SEGMENTS - 1, Math.floor(t));
      marker.position.copy(samples[step]).lerp(samples[step + 1], t - step);
      marker.updateMatrix();
      mesh.setMatrixAt(i, marker.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return <>
    <mesh>
      <tubeGeometry args={[curve, SEGMENTS, 0.017, 6, false]} />
      <meshStandardMaterial color={live ? insulation : dim} emissive={color}
        emissiveIntensity={live ? 0.49 : 0} roughness={0.68} />
    </mesh>
    {active && <instancedMesh ref={particles} args={[undefined, undefined, MAX_DOTS]} count={count} frustumCulled={false}>
      <sphereGeometry args={[0.033, 7, 5]} />
      <meshBasicMaterial color={sparkle} toneMapped={false} />
    </instancedMesh>}
  </>;
}

export function Harness({ sim, showFlow }: { sim: SimOutput; showFlow: boolean }) {
  return <>
    {WIRES.map((wire, i) => <Cable key={wire.id} wire={wire} index={i} sim={sim} showFlow={showFlow} />)}
    {(['junctionHL', 'junctionHU'] as const).map((id, i) => <mesh key={id} position={POSITIONS[id]}>
      <sphereGeometry args={[0.063, 12, 8]} />
      <meshStandardMaterial color={WIRE_KIND_COLOR[i === 0 ? 'low' : 'high']} metalness={0.25} />
    </mesh>)}
  </>;
}
