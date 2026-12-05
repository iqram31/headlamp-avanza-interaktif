import { RoundedBox } from '@react-three/drei';
import { Fragment } from 'react';
import { Box } from './models';
import type { Point } from './layout';

export function Vehicle({ xray }: { xray: boolean }) {
  const shell = xray ? 0.12 : 1;
  const panels: { at: Point; size: Point; radius: number; color?: string; rotation?: Point }[] = [
    { at: [0, 0.57, 2.25], size: [4.64, 0.55, 0.82], radius: 0.23 },
    { at: [0, 0.42, 0.25], size: [4.30, 0.29, 4.15], radius: 0.12 },
    { at: [0, 1.37, 1.14], size: [4.38, 0.19, 2.30], radius: 0.09, rotation: [0.09, 0, 0] },
    { at: [0, 2.58, -1.77], size: [3.85, 0.19, 1.39], radius: 0.09 },
    { at: [0, 2.03, -0.58], size: [3.84, 0.10, 1.48], radius: 0.047, color: '#567c94', rotation: [0.72, 0, 0] },
    { at: [0, 0.78, -1.46], size: [4.26, 0.58, 1.65], radius: 0.24 },
  ];
  return <>
    {panels.map(({ at, size, radius, color = '#becbd7', rotation }, i) =>
      <RoundedBox key={i} args={size} radius={radius} smoothness={2} position={at} rotation={rotation}>
        <meshStandardMaterial color={color} opacity={xray ? shell : i === 4 ? 0.78 : 1}
          transparent={xray || i === 4} depthWrite={!xray && i !== 4}
          metalness={i === 4 ? 0.26 : 0.61} roughness={0.31} />
      </RoundedBox>)}
    {[-1, 1].map(side => <Fragment key={side}>
      <Box at={[side * 2.12, 1.1, 1.24]} size={[0.50, 0.41, 2.24]} color="#b2bfca" alpha={shell} metallic={0.57} />
      <Box at={[side * 2.10, 1.23, -1.27]} size={[0.21, 0.69, 1.83]} color="#afbdc9" alpha={shell} metallic={0.57} />
      <Box at={[side * 1.88, 2.01, -0.58]} size={[0.14, 0.13, 1.51]} rotation={[0.73, 0, 0]}
        color="#b2bfca" alpha={shell} metallic={0.57} />
      <Box at={[side * 1.93, 2.05, -1.74]} size={[0.075, 0.92, 1.15]}
        color="#567c94" alpha={xray ? 0.12 : 0.68} metallic={0.33} />
      <Box at={[side * 1.94, 2.06, -2.20]} size={[0.13, 0.98, 0.12]} color="#b2bfca" alpha={shell} metallic={0.57} />
      <mesh position={[side * 2.13, 0.57, 1.10]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.56, 0.56, 0.40, 32]} />
        <meshStandardMaterial color="#171f28" transparent={xray} opacity={xray ? 0.24 : 1} depthWrite={!xray} />
      </mesh>
      <mesh position={[side * 2.34, 0.57, 1.10]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.32, 0.32, 0.022, 24]} />
        <meshStandardMaterial color="#8397a7" metalness={0.63} transparent={xray} opacity={shell} depthWrite={!xray} />
      </mesh>
    </Fragment>)}
    <Box at={[0, 1.00, 2.55]} size={[2.24, 0.30, 0.14]} color="#202c38" alpha={shell} />
    {[0.91, 0.99, 1.07].map(y => <Box key={y} at={[0, y, 2.63]} size={[2.10, 0.027, 0.035]}
      color="#8295a3" alpha={shell} metallic={0.7} />)}
    <Box at={[0, 0.52, 2.651]} size={[1.79, 0.22, 0.045]} color="#202c38" alpha={shell} />
    <Box at={[-1.30, 0.94, 0.145]} size={[1.50, 0.11, 0.72]} color="#263748" />
    <Box at={[-1.30, 1.34, 0.145]} size={[1.50, 0.065, 0.72]} color="#74a5c1" alpha={0.17} />
    {[-2.05, -0.55].map(x => <Box key={x} at={[x, 1.13, 0.145]} size={[0.045, 0.39, 0.72]}
      color="#537c96" alpha={0.22} />)}
  </>;
}
