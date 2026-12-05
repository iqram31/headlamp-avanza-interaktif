import { Bounds, OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import type { JSX } from 'react';
import type { ComponentId, SimOutput } from '../sim/types';
import { NAMES } from './layout';
import { Model } from './models';

export function ComponentViewer({ id, sim }: { id: ComponentId; sim: SimOutput }): JSX.Element {
  const rear = id === 'meter';
  return <Canvas key={id} aria-label={`Potongan ${NAMES[id]}`}
    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', background: '#0f1722' }}
    dpr={[1, 1.5]} camera={{ position: [2, 1.32, rear ? -2.8 : 2.8], fov: 37, near: 0.01, far: 40 }}>
    <color attach="background" args={['#0f1722']} />
    <hemisphereLight args={['#e0efff', '#364456', 2.25]} />
    <directionalLight position={[2, 4, 3]} color="#fff3e6" intensity={2.25} />
    <directionalLight position={[-2, 2, -3]} color="#86bcff" intensity={1.85} />
    {/* Bounds menyesuaikan jarak kamera agar model selalu memenuhi panel, apa pun ukurannya */}
    <Bounds fit clip observe margin={1.25}>
      <group position={id === 'comboSwitch' ? [-0.32, 0, 0] : undefined}>
        <Model id={id} sim={sim} detail />
      </group>
    </Bounds>
    <OrbitControls makeDefault autoRotate autoRotateSpeed={0.62} enableDamping enablePan={false}
      minDistance={0.2} maxDistance={8} minPolarAngle={0.27} maxPolarAngle={Math.PI * 0.66} />
  </Canvas>;
}
