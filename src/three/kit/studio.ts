/** Pencahayaan studio buatan sendiri: panel cahaya di sekitar mobil, diubah menjadi peta lingkungan (PMREM). */
import * as THREE from 'three';

interface Panel { at: [number, number, number]; size: [number, number]; look?: [number, number, number]; power: number; color?: string }

const PANELS: Panel[] = [
  { at: [0, 9, -1], size: [7, 16], power: 3.10 }, // softbox atap
  { at: [-5.2, 7.2, 0], size: [2.2, 15], power: 2.24 },
  { at: [5.2, 7.2, 0], size: [2.2, 15], power: 2.24 },
  { at: [11, 2.6, 5], size: [6, 3.4], power: 2.02, color: '#fff1de' },
  { at: [-11, 2.6, 3], size: [6, 3.4], power: 1.79, color: '#dbe9ff' },
  { at: [2.5, 2.4, 13], size: [9, 1.5], power: 1.90 },
  { at: [-6, 1.6, 12], size: [3, 2.6], power: 1.34, color: '#dbe9ff' },
  { at: [0, 3, -13], size: [10, 1.6], power: 1.68 },
];

/** `floor`: kecerahan pantulan dari bawah (0 = lantai gelap). */
export function makeStudio(renderer: THREE.WebGLRenderer, level = 1, floor = 0): THREE.WebGLRenderTarget {
  const scene = new THREE.Scene();
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { k: { value: level }, f: { value: floor } },
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float k; uniform float f; varying vec3 d;
        void main(){ float y = normalize(d).y;
          vec3 c = mix(vec3(0.27,0.31,0.36), vec3(0.56,0.62,0.72), smoothstep(-0.02,0.75,y));
          c = mix(c, vec3(0.085,0.095,0.11) + f * vec3(0.9,0.98,1.1) * (0.35 + 0.65 * smoothstep(-0.1,-0.8,y)), smoothstep(0.03,-0.12,y));
          gl_FragColor = vec4(c*k,1.0); }`,
    }),
  );
  scene.add(room);
  for (const p of PANELS) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(...p.size), new THREE.MeshBasicMaterial({ color: new THREE.Color(p.color ?? '#ffffff').multiplyScalar(p.power * level), side: THREE.DoubleSide }));
    m.position.set(...p.at);
    m.lookAt(...(p.look ?? [0, 0.6, -1]));
    scene.add(m);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.015, 0.1, 60, { position: new THREE.Vector3(0, 0.9, 0) });
  pmrem.dispose();
  scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
  return target;
}
