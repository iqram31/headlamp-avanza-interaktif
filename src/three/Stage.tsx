/** Panggung WebGL bersama: cahaya studio, efek pendar, dan resolusi yang menyesuaikan kemampuan perangkat. */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { createContext, use, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { dprRange, resolveQuality } from './kit/quality';
import type { Quality, QualityPref } from './kit/quality';
import { makeStudio } from './kit/studio';
import { LabelLayer } from './world/labels';

export interface StageApi { quality: Quality; labels: LabelLayer; /** kecerahan studio 0..1 */ room: { value: number }; /** kerapatan piksel yang sedang dipakai */ dpr: number }
export const StageContext = createContext<StageApi | null>(null);
export const useStage = (): StageApi => use(StageContext)!;

function Renderer({ api, onReady }: { api: StageApi; onReady?: () => void }) {
  const { gl, scene, camera, size, setDpr } = useThree();
  const q = api.quality;
  const dpr = useThree((s) => s.viewport.dpr);
  const go = useRef(false), drawn = useRef(0), told = useRef(onReady);
  told.current = onReady;

  useEffect(() => {
    const env = makeStudio(gl);
    scene.environment = env.texture;
    return () => { scene.environment = null; env.dispose(); };
  }, [gl, scene]);

  const fx = useMemo(() => {
    if (!q.bloom) return null;
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.msaa });
    const composer = new EffectComposer(gl, target);
    const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.46, 0.55, 1.45);
    // Pengaman terakhir: nilai tak sah tidak boleh masuk ke penyebaran cahaya.
    const pick = bloom.materialHighPassFilter;
    pick.fragmentShader = pick.fragmentShader.replace('texture2D( tDiffuse, vUv )', 'clamp( texture2D( tDiffuse, vUv ), 0.0, 500.0 )');
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    return composer;
  }, [gl, scene, camera, q]);
  // Siapkan semua shader di belakang layar dulu, supaya gambar pertama tidak tersendat. Sasaran gambarnya harus sama
  // dengan yang dipakai nanti (kanvas atau penyangga efek); kalau berbeda, three.js membuat ulang semua shader.
  useEffect(() => {
    let alive = true;
    const start = () => { if (alive) go.current = true; };
    const late = setTimeout(start, 15000);
    gl.setRenderTarget(fx ? fx.readBuffer : null);
    const job = gl.compileAsync(scene, camera);
    gl.setRenderTarget(null);
    job.then(start, start);
    return () => { alive = false; clearTimeout(late); };
  }, [gl, scene, camera, fx]);

  useEffect(() => { fx?.setPixelRatio(dpr); fx?.setSize(size.width, size.height); api.labels.invalidate(); }, [fx, size, dpr, api]);
  useEffect(() => () => fx?.dispose(), [fx]);
  if (import.meta.env.DEV) Object.assign(window, { __stage: { gl, scene, camera, fx, THREE } });

  // Resolusi menyesuaikan: turun bila tersendat, naik lagi bila longgar. Dihitung sebelum menggambar, sebab mengubah ukuran
  // kanvas mengosongkan isinya dan layar akan berkedip. Nilainya disimpan di api karena <Canvas> memasang ulang dpr tiap render.
  const pace = useRef({ sum: 0, n: 0, calm: 0, last: 0, wait: 0, raised: 0, cap: Infinity });
  useEffect(() => { pace.current.cap = Infinity; }, [size, q]);
  const adapt = (dt: number) => {
    const p = pace.current;
    if (dt > 1) return;
    p.sum += dt; p.n++;
    if (p.n < 50 && p.sum < 1.6) return;
    const avg = p.sum / p.n, [min, top] = dprRange(q, size.width, size.height), max = Math.max(min, Math.min(top, p.cap));
    p.sum = 0; p.n = 0; p.raised--;
    let next = dpr;
    if (dpr > top * 1.02) next = top;
    else if (p.wait > 0) p.wait--;
    else if (avg > 1 / 40 && dpr > min + 0.01) {
      if (p.last && avg > p.last * 0.93) { p.wait = 6; p.last = 0; return; } // menurunkan resolusi tidak menolong, coba lagi nanti
      if (p.raised > 0) p.cap = dpr * 0.95; // baru saja dinaikkan dan ternyata berat: jangan diulang
      p.last = avg; p.calm = 0;
      next = Math.max(min, dpr * Math.min(0.9, Math.max(0.6, Math.sqrt(1 / 46 / avg))));
    } else if (avg < 1 / 55 && dpr < max - 0.01) {
      p.last = 0;
      if (++p.calm >= 4) { p.calm = 0; p.raised = 4; next = Math.min(max, dpr * 1.1); }
    } else p.last = 0;
    if (next === dpr) return;
    api.dpr = next; setDpr(next);
    fx?.setPixelRatio(next); fx?.setSize(size.width, size.height);
  };
  useFrame((_, dt) => {
    scene.environmentIntensity = 0.08 + 0.62 * api.room.value;
    if (!go.current) return;
    if (drawn.current > 5) adapt(dt);
    if (fx) fx.render(dt); else gl.render(scene, camera);
    if (++drawn.current === 5) told.current?.(); // beberapa gambar pertama sudah benar-benar sampai ke layar
  }, 1);
  return null;
}

interface StageProps { quality: QualityPref; label: string; /** false = panggung sedang tidak terlihat, gambar dihentikan */ active?: boolean; children: ReactNode; onMiss?: () => void; onReady?: () => void; fov?: number; background?: string }

export function Stage({ quality, label, active = true, children, onMiss, onReady, fov = 34, background = '#070b11' }: StageProps) {
  const q = useMemo(() => resolveQuality(quality), [quality]);
  // Wadah label dibuat sekali dan tidak bergantung pada pasang-lepas elemen oleh React.
  const [host] = useState(() => { const d = document.createElement('div'); d.className = 'tags3d'; d.setAttribute('aria-hidden', 'true'); return d; });
  const api = useMemo<StageApi>(() => ({ quality: q, labels: new LabelLayer(host), room: { value: 1 }, dpr: dprRange(q, window.innerWidth, window.innerHeight)[1] }), [host, q]);
  return (
    <div className="stage-gl" style={{ background }} ref={(el) => { el?.append(host); }}>
      <Canvas
        key={q.name} aria-label={label} role="img" frameloop={active ? 'always' : 'never'} dpr={api.dpr}
        gl={{ antialias: !q.bloom, powerPreference: 'high-performance', stencil: false }}
        camera={{ fov, near: 0.02, far: 90, position: [3, 2, 4] }}
        onCreated={({ gl }) => { gl.debug.checkShaderErrors = import.meta.env.DEV; gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.05; }}
        onPointerMissed={onMiss}
      >
        <StageContext value={api}>{children}<Renderer api={api} onReady={onReady} /></StageContext>
      </Canvas>
    </div>
  );
}
