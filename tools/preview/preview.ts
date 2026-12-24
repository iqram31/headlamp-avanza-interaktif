/**
 * Pratinjau aset saat pengembangan: http://localhost:5179/tools/preview/?m=body&views=f34,side,front,r34
 * &cam=x,y,z,tx,ty,tz,fov untuk kamera bebas; &hide=hood,glassFront untuk menyembunyikan bagian; &wire=1; &clay=1
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { applyMaterials } from '../../src/three/kit/materials.ts';
import { makeStudio } from '../../src/three/kit/studio.ts';

const q = new URLSearchParams(location.search);
const models = (q.get('m') ?? 'body').split(',');
const hide = new Set((q.get('hide') ?? '').split(',').filter(Boolean));
const only = new Set((q.get('only') ?? '').split(',').filter(Boolean));
const VIEWS: Record<string, number[]> = {
  f34: [3.4, 1.55, 3.6, 0.1, 0.72, -0.9, 32], front: [0, 0.75, 4.6, 0, 0.72, 0, 26], side: [8.5, 1.0, -1.35, 0, 0.8, -1.35, 30], r34: [3.4, 1.7, -6.0, 0, 0.8, -1.8, 32],
  rear: [0, 1.0, -8.4, 0, 0.85, -3, 26], top: [0.01, 8.5, -1.35, 0, 0.5, -1.35, 32], face: [1.35, 0.95, 1.95, 0.42, 0.72, 0.55, 30], lamp: [1.35, 0.95, 1.35, 0.72, 0.86, 0.45, 24],
  lampF: [1.25, 0.95, 1.15, 0.7, 0.86, 0.43, 22], lampB: [0.35, 1.1, -0.35, 0.68, 0.86, 0.35, 30], lampO: [1.5, 1.35, 0.35, 0.68, 0.84, 0.36, 24],
  bay: [0.9, 2.0, 1.4, 0.1, 0.7, 0.1, 40], hero: [2.7, 1.2, 2.9, 0.15, 0.7, -0.3, 34],
};
/** shots=relay@x,y,z,tx,ty,tz,fov;fuse@... : satu petak per komponen */
const shots = q.get('shots')?.split(';').map((s) => s.split('@')) ?? null;
const cams = shots ? shots.map((s) => s[1].split(',').map(Number)) : q.get('cam') ? [q.get('cam')!.split(',').map(Number)] : (q.get('views') ?? 'f34,front,side,r34').split(',').map((v) => VIEWS[v] ?? VIEWS.f34);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(devicePixelRatio);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = Number(q.get('exp') ?? 1);
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(q.get('bg') ? `#${q.get('bg')}` : '#5d6875');
const studio = makeStudio(renderer);
scene.environment = studio.texture;
const key = new THREE.DirectionalLight('#fff4e4', 1.6); key.position.set(3, 6, 4); scene.add(key);
if (q.get('floor') !== '0') {
  const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3a434d', roughness: 0.9 }));
  scene.add(floor);
}
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
let tris = 0, calls = 0;
await Promise.all(models.map(async (m) => {
  const g = await loader.loadAsync(`/models/${m}.glb`);
  g.scene.traverse((o) => {
    if (o.parent && (hide.has(o.name) || (only.size && o.parent === g.scene && !only.has(o.name)))) o.visible = false;
    if ((o as THREE.Mesh).isMesh) { tris += ((o as THREE.Mesh).geometry.index?.count ?? 0) / 3; calls++; }
  });
  applyMaterials(g.scene);
  if (q.get('clay')) g.scene.traverse((o) => { const k = o as THREE.Mesh; if (k.isMesh) k.material = new THREE.MeshStandardMaterial({ color: '#b9bec4', roughness: 0.55, vertexColors: true, wireframe: !!q.get('wire'), side: THREE.DoubleSide }); });
  if (q.get('dir')) g.scene.traverse((o) => { const k = o as THREE.Mesh; if (k.isMesh) k.material = new THREE.MeshNormalMaterial(); });
  if (m === 'components') {
    const slots: Record<string, [number, number, number]> = { battery: [-0.45, 0, 0], relay: [-0.22, 0.03, 0.02], fuse: [-0.12, 0.006, 0.05], fusibleLink: [-0.06, 0.012, 0.05], fuseBox: [0.12, 0, -0.02], comboSwitch: [0.44, 0.09, 0], meter: [0.75, 0, 0], ground: [-0.12, 0, 0.13], plug: [-0.03, 0.02, 0.13] };
    const show = (q.get('part') ?? '').split(',').filter(Boolean);
    for (const o of [...g.scene.children]) { const k = o.name.split(':')[0].replace(/_.*$/, ''); const s = Object.entries(slots).find(([n]) => k.startsWith(n))!; if (show.length || shots) { if (show.length && !show.includes(s[0])) o.visible = false; } else o.position.add(new THREE.Vector3(...s[1])); if (/Blown|corrosion/.test(o.name) && !q.get('bad')) o.visible = false; }
  }
  if (m === 'wheel' && models.length > 1) {
    for (const [x, z, ry] of [[0.715, 0, 0], [-0.715, 0, Math.PI], [0.715, -2.655, 0], [-0.715, -2.655, Math.PI]]) { const c = g.scene.clone(); c.position.set(x, 0.311, z); c.rotation.y = ry; scene.add(c); }
  } else if (m === 'headlamp' && models.includes('car')) { scene.add(g.scene); const r = g.scene.clone(); r.scale.x = -1; scene.add(r); }
  else scene.add(g.scene);
}));
const compRoot = scene.children.find((o) => o.children.some((k) => k.name.startsWith('battery_')));
const hidden = new Set((q.get('hidep') ?? '').split(',').filter(Boolean));
function draw() {
  renderer.setSize(innerWidth, innerHeight);
  renderer.setScissorTest(true);
  const n = cams.length, cols = n === 1 ? 1 : n <= 4 ? 2 : n <= 6 ? 3 : 4, rows = Math.ceil(n / cols);
  cams.forEach((c, k) => {
    const w = innerWidth / cols, h = innerHeight / rows, x = (k % cols) * w, y = innerHeight - (Math.floor(k / cols) + 1) * h;
    const cam = new THREE.PerspectiveCamera(c[6] ?? 32, w / h, 0.02, 60);
    cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]);
    renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h);
    if (shots && compRoot) for (const o of compRoot.children) { const want = shots[k][0].split('+'); o.position.sub((o.userData.off ??= new THREE.Vector3())); o.visible = want.includes(o.name.split('_')[0]) && !hidden.has(o.name) && !(/Blown|corrosion|rotor/.test(o.name) && !q.get('bad')) && !(q.get('bad') && /elementOk/.test(o.name)); }
    renderer.render(scene, cam);
  });
}
draw();
addEventListener('resize', draw);
document.title = `siap ${Math.round(tris)} segitiga ${calls} mesh`;
(window as unknown as { ready: string }).ready = document.title;
