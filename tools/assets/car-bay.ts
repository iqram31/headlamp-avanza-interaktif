/**
 * Ruang mesin (disederhanakan): sekat, apron, menara suspensi, mesin 1.5 L, radiator, saringan udara, reservoir.
 * Ruang untuk aki dan kotak sekring disisakan di sisi kiri mobil (+X), sesuai materi.
 */
import { Part, box, cyl, extrude, finish, helix, join, lathe, lerp, loft, pipe, rrect, shape, smoothstep, sweepTube, table, torus, tube, xf } from './kit.ts';
import type { Geo, V2, V3 } from './kit.ts';
import { ring, soft } from './surface.ts';

const X = Math.PI / 2;

export function buildBay(final: boolean): Part[] {
  const hi = final ? 1 : 0;

  /* ---- Struktur bodi di dalam ruang mesin ---- */
  const st = new Part('bayStructure');
  // Sekat (firewall) dengan lekukan
  const wall: V3[][] = [];
  for (let k = 0; k <= 24; k++) {
    const x = lerp(-0.7, 0.7, k / 24), c = 0.05 * smoothstep(0.42, 0.18, Math.abs(x)), r = 0.006 * Math.cos(x * 40);
    wall.push([[x, 0.3, -0.6 - c], [x, 0.5, -0.585 - c + r], [x, 0.72, -0.575 - c - r], [x, 0.88, -0.565 - c * 0.5 + r], [x, 0.93, -0.53], [x, 0.955, -0.47], [x, 0.975, -0.385]]);
  }
  st.add('bayPaint', loft(wall, { closed: false, face: [0, 0, 1], angle: 50 }));
  // Apron + menara suspensi
  const apron = (y: number, z: number): number => { // jarak dari sumbu mobil
    const base = table([[-0.55, 0.6], [-0.3, 0.6], [0.35, 0.585], [0.62, 0.52]], z);
    const tower = 0.105 * smoothstep(0.2, 0.09, Math.abs(z + 0.02)) * smoothstep(0.3, 0.45, y);
    return base - tower + 0.05 * smoothstep(0.78, 0.9, y);
  };
  const ap: V3[][] = [];
  for (let k = 0; k <= 30; k++) { const z = lerp(-0.56, 0.3, k / 30); ap.push([0.3, 0.42, 0.54, 0.66, 0.78, 0.845, 0.875].map((y, j, l) => [apron(y, z) + (j === l.length - 1 ? 0.075 : 0), y, z] as V3)); }
  st.pair('bayPaint', loft(ap, { closed: false, face: [-1, 0, 0], angle: 60 }));
  st.pair('bayPaint', finish(lathe([[0.09, 0.74], [0.112, 0.775], [0.112, 0.805], [0.098, 0.818], [0.06, 0.822], [0.052, 0.814], [0, 0.814]], 36, 40), 40), { at: [0.565, 0, -0.02] });
  st.pair('steel', cyl(0.014, 0.024, 6, 0.002), { at: [0.565, 0.828, -0.02] }).pair('rubber', cyl(0.034, 0.012, 24), { at: [0.565, 0.821, -0.02] });
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.5; st.pair('steel', cyl(0.007, 0.012, 6, 0.001), { at: [0.565 + Math.cos(a) * 0.08, 0.826, -0.02 + Math.sin(a) * 0.08] }); }
  // Palang radiator, longeron, palang bemper
  st.add('bayPaint', join(xf(box(0.87, 0.045, 0.05, 0.008), { at: [0, 0.822, 0.575] }), xf(box(1.0, 0.05, 0.05, 0.008), { at: [0, 0.32, 0.53] }), xf(box(0.05, 0.5, 0.035, 0.008), { at: [0.43, 0.57, 0.545] }), xf(box(0.05, 0.5, 0.035, 0.008), { at: [-0.43, 0.57, 0.545] }), xf(box(0.035, 0.45, 0.03, 0.006), { at: [0, 0.6, 0.6] })));
  st.pair('bayPaint', box(0.075, 0.11, 1.12, 0.012), { at: [0.47, 0.39, 0.02] });
  st.add('alu', loft(Array.from({ length: 13 }, (_, k) => { const x = lerp(-0.56, 0.56, k / 12), z = 0.655 - 0.16 * x * x; return ([[0, 0.47], [0.018, 0.475], [0.022, 0.5], [0.018, 0.525], [0.022, 0.55], [0.018, 0.575], [0, 0.58], [-0.03, 0.578], [-0.03, 0.472]] as V2[]).map(([a, y]) => [x, y, z + a] as V3); }), { capStart: true, capEnd: true, angle: 40 }));
  // Kait kap mesin dan tiang penyangga
  st.add('steel', box(0.06, 0.05, 0.03, 0.006), { at: [0, 0.842, 0.59] }).add('steel', tube([[-0.55, 0.848, 0.55], [-0.2, 0.856, 0.56], [0.28, 0.852, 0.555], [0.33, 0.85, 0.52]], 0.0042, 24, 8));

  /* ---- Radiator & kipas ---- */
  const rd = new Part('radiator');
  rd.add('fins', box(0.7, 0.36, 0.028, 0.002), { at: [0, 0.575, 0.505] });
  for (let k = 0; k < (hi ? 25 : 13); k++) rd.add('alu', box(0.7, 0.0016, 0.031, 0.0004), { at: [0, 0.402 + (k * 0.346) / (hi ? 24 : 12), 0.505] });
  rd.pair('plastic', box(0.045, 0.385, 0.052, 0.01), { at: [0.372, 0.575, 0.505] });
  rd.add('plastic', cyl(0.022, 0.02, 20, 0.004), { at: [-0.31, 0.79, 0.5] }).add('cast', cyl(0.028, 0.012, 20, 0.003), { at: [-0.31, 0.803, 0.5] });
  rd.add('plastic', extrude(shape(rrect(0.66, 0.35, 0.02), [Array.from({ length: 40 }, (_, k) => { const a = (k / 40) * Math.PI * 2; return [Math.cos(a) * 0.155, Math.sin(a) * 0.155] as V2; })]), 0.03, 0.004), { at: [0, 0.575, 0.465] });
  rd.add('plastic', cyl(0.045, 0.05, 28, 0.006), { at: [0, 0.575, 0.44], rot: [X, 0, 0] });
  for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; rd.add('plastic', xf(xf(box(0.112, 0.05, 0.004, 0.001), { at: [0.094, 0, 0], rot: [0.5, 0, 0] }), { at: [0, 0.575, 0.462], rot: [0, 0, a] })); }
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4; rd.add('plastic', xf(xf(box(0.13, 0.014, 0.008, 0.002), { at: [0.1, 0, 0] }), { at: [0, 0.575, 0.443], rot: [0, 0, a] })); }

  /* ---- Mesin ---- */
  const en = new Part('engine');
  const E = (x: number, y: number, z: number): V3 => [x - 0.06, y, z - 0.07];
  en.add('alu', box(0.4, 0.2, 0.32, 0.02), { at: E(0, 0.46, 0) }).add('cast', box(0.42, 0.13, 0.34, 0.02), { at: E(0, 0.62, 0) });
  for (let k = -4; k <= 4; k++) en.add('alu', box(0.006, 0.17, 0.335, 0.002), { at: E(k * 0.045, 0.46, 0) });
  en.add('alu', box(0.39, 0.05, 0.29, 0.014), { at: E(0, 0.705, 0) });
  // Tutup mesin plastik dengan alur
  const cover = soft([ring(E(-0.215, 0.755, 0), [0, 0, 0.14], [0, 0.022, 0], 0.88), ring(E(-0.19, 0.768, 0), [0, 0, 0.158], [0, 0.036, 0], 0.9), ring(E(0, 0.775, 0), [0, 0, 0.162], [0, 0.041, 0], 0.9), ring(E(0.19, 0.768, 0), [0, 0, 0.158], [0, 0.036, 0], 0.9), ring(E(0.215, 0.755, 0), [0, 0, 0.14], [0, 0.022, 0], 0.88)], 2 + hi, 0.6);
  en.add('coverPlastic', cover);
  for (let k = -2; k <= 2; k++) if (k) en.add('chromeDark', box(0.006, 0.006, 0.2, 0.002), { at: E(k * 0.062, 0.8155, 0.01) });
  en.add('alu', extrude(rrect(0.1, 0.034, 0.012), 0.006, 0.002), { at: E(0, 0.8175, 0.02), rot: [-X, 0, 0] });
  en.add('plastic', cyl(0.024, 0.018, 24, 0.004), { at: E(0.135, 0.818, 0.09) }).add('amberCap', extrude(rrect(0.03, 0.009, 0.004), 0.014, 0.002), { at: E(0.135, 0.831, 0.09), rot: [X, 0, 0] });
  en.add('amberCap', torus(0.011, 0.003, 8, 24), { at: E(-0.17, 0.8, 0.165) }).add('steel', tube([E(-0.17, 0.79, 0.165), E(-0.175, 0.7, 0.18), E(-0.18, 0.55, 0.17)], 0.004, 12, 6));
  // Puli & sabuk di sisi kanan mesin, alternator di depan
  const pul = (y: number, z: number, r: number) => { en.add('cast', cyl(r, 0.026, 32, 0.003), { at: E(-0.232, y, z), rot: [0, 0, X] }).add('steel', cyl(r * 0.35, 0.034, 20, 0.003), { at: E(-0.232, y, z), rot: [0, 0, X] }); };
  pul(0.42, -0.01, 0.068); pul(0.6, 0.12, 0.034); pul(0.63, -0.03, 0.05); pul(0.5, 0.15, 0.03);
  en.add('rubber', tube([E(-0.232, 0.35, -0.01), E(-0.232, 0.41, -0.082), E(-0.232, 0.64, -0.084), E(-0.232, 0.684, -0.02), E(-0.232, 0.638, 0.13), E(-0.232, 0.59, 0.16), E(-0.232, 0.49, 0.184), E(-0.232, 0.38, 0.05)], 0.007, 60, 6, true));
  en.add('alu', cyl(0.062, 0.12, 32, 0.012), { at: E(-0.15, 0.6, 0.215), rot: [0, 0, X] });
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; en.add('cast', box(0.05, 0.004, 0.014, 0.001), { at: E(-0.15, 0.6 + Math.cos(a) * 0.063, 0.215 + Math.sin(a) * 0.063), rot: [a, 0, 0] }); }
  // Manifold hisap: empat pipa melengkung + ruang penampung
  en.add('plastic', cyl(0.042, 0.36, 28, 0.014), { at: E(0.0, 0.7, 0.225), rot: [0, 0, X] });
  for (let k = 0; k < 4; k++) en.add('plastic', tube([E(-0.13 + k * 0.088, 0.7, 0.235), E(-0.13 + k * 0.088, 0.62, 0.262), E(-0.13 + k * 0.088, 0.575, 0.21), E(-0.13 + k * 0.088, 0.6, 0.15)], 0.021, 20, 14));
  // Pelindung panas & knalpot
  en.add('steel', soft([ring(E(-0.15, 0.62, -0.2), [0, 0, 0.025], [0, 0.08, 0], 0.8), ring(E(0, 0.63, -0.215), [0, 0, 0.03], [0, 0.09, 0], 0.8), ring(E(0.15, 0.62, -0.2), [0, 0, 0.025], [0, 0.08, 0], 0.8)], 2, 0.5));
  // Transmisi
  en.add('alu', lathe([[0.0, -0.14], [0.09, -0.13], [0.12, -0.06], [0.155, 0.08], [0.16, 0.1], [0, 0.1]], 36, 30), { at: E(0.1, 0.42, -0.3), rot: [X, 0, 0] });

  /* ---- Saluran udara, saringan, reservoir ---- */
  const ac = new Part('bayParts');
  // Kotak saringan udara di sisi kanan (−X)
  ac.add('plastic', soft([ring([-0.46, 0.61, 0.27], [0.105, 0, 0], [0, 0, 0.12], 0.88), ring([-0.46, 0.7, 0.27], [0.108, 0, 0], [0, 0, 0.125], 0.88), ring([-0.46, 0.735, 0.27], [0.108, 0, 0], [0, 0, 0.125], 0.88)], 2, 1.2));
  ac.add('coverPlastic', soft([ring([-0.46, 0.742, 0.27], [0.112, 0, 0], [0, 0, 0.129], 0.88), ring([-0.46, 0.768, 0.27], [0.106, 0, 0], [0, 0, 0.122], 0.88), ring([-0.46, 0.79, 0.265], [0.085, 0, 0], [0, 0, 0.1], 0.86)], 2, 0.8));
  for (const [x, z] of [[-0.55, 0.385], [-0.37, 0.385], [-0.565, 0.18], [-0.355, 0.18]] as V2[]) ac.add('steel', box(0.02, 0.034, 0.006, 0.0015), { at: [x, 0.742, z] });
  const ribs = (t: number) => 0.036 + 0.0045 * Math.cos(t * Math.PI * 2 * 11);
  ac.add('rubber', sweepTube([[-0.4, 0.765, 0.19], [-0.36, 0.78, 0.11], [-0.33, 0.775, 0.06], [-0.3, 0.74, 0.1], [-0.245, 0.705, 0.155]], ribs, hi ? 110 : 66, 18));
  ac.add('steel', torus(0.0405, 0.0026, 8, 32), { at: [-0.392, 0.768, 0.18], rot: [0.2, 0.6, 0] });
  ac.add('plastic', sweepTube([[-0.46, 0.74, 0.39], [-0.44, 0.76, 0.46], [-0.36, 0.785, 0.53], [-0.27, 0.8, 0.56]], (t) => 0.032 + 0.006 * t, 24, 16));
  // Tabung cadangan air radiator + reservoir washer
  ac.add('milky', soft([ring([-0.52, 0.56, 0.5], [0.05, 0, 0.012], [0, 0, 0.045], 0.86), ring([-0.52, 0.64, 0.5], [0.052, 0, 0.012], [0, 0, 0.047], 0.86), ring([-0.52, 0.735, 0.5], [0.047, 0, 0.012], [0, 0, 0.042], 0.86)], 2, 1));
  ac.add('plastic', cyl(0.021, 0.02, 22, 0.004), { at: [-0.52, 0.752, 0.5] });
  ac.add('blueCap', cyl(0.024, 0.016, 22, 0.003), { at: [-0.62, 0.845, 0.28] }).add('milky', tube([[-0.62, 0.838, 0.28], [-0.62, 0.72, 0.27], [-0.6, 0.6, 0.28]], 0.017, 14, 14));
  // Booster rem + silinder master di sekat, sisi pengemudi (−X)
  ac.add('gloss', lathe([[0, -0.055], [0.06, -0.053], [0.108, -0.03], [0.116, 0], [0.114, 0.012], [0.1, 0.03], [0.05, 0.048], [0, 0.05]], 44, 34), { at: [-0.4, 0.78, -0.475], rot: [X, 0, 0] });
  ac.add('alu', cyl(0.018, 0.13, 20, 0.003), { at: [-0.4, 0.78, -0.375], rot: [X, 0, 0] });
  ac.add('milky', box(0.052, 0.05, 0.1, 0.01), { at: [-0.4, 0.825, -0.375] }).add('plastic', cyl(0.021, 0.018, 22, 0.003), { at: [-0.4, 0.858, -0.36] });
  // Selang radiator atas & bawah
  ac.add('rubber', tube([[0.3, 0.73, 0.48], [0.28, 0.75, 0.38], [0.2, 0.73, 0.26], [0.16, 0.7, 0.14]], 0.0185, 30, 14)).add('rubber', tube([[-0.29, 0.43, 0.47], [-0.27, 0.4, 0.36], [-0.2, 0.42, 0.22]], 0.0185, 20, 14));
  for (const [p, r] of [[[0.3, 0.732, 0.465], [X, 0, 0]], [[0.164, 0.704, 0.158], [X, 0, 0.3]]] as [V3, V3][]) ac.add('steel', pipe(0.021, 0.0188, 0.012, 24), { at: p, rot: r });
  // Pipa AC & rem
  ac.add('alu', tube([[-0.34, 0.5, 0.35], [-0.5, 0.62, 0.1], [-0.55, 0.8, -0.2], [-0.42, 0.86, -0.4], [-0.3, 0.86, -0.54]], 0.0065, 50, 8)).add('alu', tube([[-0.3, 0.48, 0.38], [-0.48, 0.58, 0.12], [-0.53, 0.76, -0.2], [-0.38, 0.83, -0.42], [-0.26, 0.83, -0.55]], 0.0095, 50, 8));
  // Baki dan penjepit aki
  ac.add('plastic', join(xf(box(0.262, 0.012, 0.182, 0.004), { at: [0.47, 0.576, 0.185] }), xf(box(0.262, 0.032, 0.008, 0.002), { at: [0.47, 0.592, 0.272] }), xf(box(0.262, 0.032, 0.008, 0.002), { at: [0.47, 0.592, 0.098] })));
  ac.add('bayPaint', join(xf(box(0.2, 0.02, 0.16, 0.004), { at: [0.49, 0.56, 0.185] }), xf(box(0.03, 0.15, 0.12, 0.004), { at: [0.56, 0.485, 0.185] })));
  // Braket kotak sekring
  ac.add('bayPaint', join(xf(box(0.26, 0.008, 0.05, 0.002), { at: [0.49, 0.772, -0.34] }), xf(box(0.26, 0.008, 0.05, 0.002), { at: [0.49, 0.772, -0.21] }), xf(box(0.012, 0.07, 0.24, 0.002), { at: [0.6, 0.74, -0.275] })));
  void helix;
  return [st, rd, en, ac];
}

/** Kabin (disederhanakan), setir kanan: pengemudi di sisi −X. */
export function buildCabin(final: boolean): Part[] {
  const lv = final ? 3 : 2;
  const dash = new Part('dashboard');
  // Dasbor: penampang disapu melintang, ada tonjolan pelindung meter di depan pengemudi
  const hood = (x: number) => Math.exp(-(((x + 0.37) / 0.17) ** 4));
  const rows: V3[][] = [];
  for (let k = 0; k <= 44; k++) {
    const x = lerp(-0.735, 0.735, k / 44), h = hood(x), c = Math.exp(-((x / 0.2) ** 4));
    rows.push([[x, 0.98, -0.5], [x, 1.0, -0.6], [x, 1.005 + 0.03 * h, -0.74], [x, 0.995 + 0.075 * h, -0.8 - 0.045 * h], [x, 0.975 + 0.072 * h, -0.835 - 0.04 * h], [x, 0.955 - 0.01 * h, -0.85 + 0.03 * h], [x, 0.87 - 0.03 * h, -0.862 + 0.03 * h - 0.015 * c], [x, 0.8, -0.85 - 0.02 * c], [x, 0.7, -0.81 - 0.03 * c], [x, 0.58, -0.74 - 0.05 * c], [x, 0.5, -0.66]]);
  }
  dash.add('dash', loft(rows, { closed: false, face: [0, 0.6, -1], angle: 38 }));
  dash.add('dashTrim', loft(Array.from({ length: 23 }, (_, k) => { const x = lerp(-0.12, 0.72, k / 22), z = -0.866 - 0.015 * Math.exp(-((x / 0.2) ** 4)); return [[x, 0.905, z + 0.002], [x, 0.903, z - 0.006], [x, 0.888, z - 0.007], [x, 0.886, z + 0.002]] as V3[]; }), { closed: false, face: [0, 0, -1] }));
  // Layar audio, ventilasi, AC
  dash.add('gloss', extrude(rrect(0.225, 0.135, 0.012), 0.02, 0.004), { at: [0.0, 0.905, -0.885], rot: [0.08, Math.PI, 0] }).add('screen', extrude(rrect(0.17, 0.1, 0.004), 0.002, 0.0005), { at: [0.0, 0.905, -0.8965], rot: [0.08, Math.PI, 0] });
  for (const x of [-0.68, -0.165, 0.165, 0.68]) { dash.add('gloss', extrude(shape(rrect(0.085, 0.07, 0.014), [rrect(0.07, 0.055, 0.009)]), 0.016, 0.003), { at: [x, 0.915, -0.87], rot: [0.05, Math.PI, 0] }); for (let j = -2; j <= 2; j++) dash.add('plastic', box(0.068, 0.0022, 0.014, 0.0006), { at: [x, 0.915 + j * 0.0105, -0.868], rot: [0.35, 0, 0] }); }
  for (const x of [-0.07, 0, 0.07]) dash.add('gloss', cyl(0.022, 0.022, 28, 0.004), { at: [x, 0.775, -0.885], rot: [X, 0, 0] }).add('chromeDark', torus(0.0225, 0.0018, 8, 32), { at: [x, 0.775, -0.893] });
  // Konsol tengah, tuas transmisi, rem tangan
  dash.add('dash', soft([ring([0, 0.6, -0.8], [0.1, 0, 0], [0, 0.1, 0], 0.88), ring([0, 0.5, -1.0], [0.1, 0, 0], [0, 0.08, 0], 0.88), ring([0, 0.44, -1.35], [0.095, 0, 0], [0, 0.08, 0], 0.88), ring([0, 0.44, -1.6], [0.09, 0, 0], [0, 0.07, 0], 0.88)], 2, 0.8));
  dash.add('chromeDark', tube([[-0.01, 0.56, -1.0], [-0.012, 0.64, -0.985], [-0.012, 0.69, -0.98]], 0.007, 10, 10)).add('gloss', soft([ring([-0.012, 0.69, -0.98], [0.016, 0, 0], [0, 0, 0.016]), ring([-0.012, 0.72, -0.98], [0.024, 0, 0], [0, 0, 0.022]), ring([-0.012, 0.745, -0.98], [0.018, 0, 0], [0, 0, 0.017])], 2));
  dash.add('dash', tube([[0.03, 0.54, -1.42], [0.03, 0.6, -1.3], [0.03, 0.62, -1.2]], 0.014, 14, 10));
  // Pedal
  for (const [x, w] of [[-0.32, 0.055], [-0.45, 0.04], [-0.22, 0.05]] as V2[]) dash.add('steel', tube([[x, 0.75, -0.62], [x, 0.55, -0.68], [x, 0.45, -0.76]], 0.006, 10, 8)).add('rubber', box(w, 0.06, 0.012, 0.004), { at: [x, 0.44, -0.765], rot: [0.55, 0, 0] });

  const seats = new Part('seats');
  const seat = (x: number, z: number, w: number, t: Part) => {
    const y = 0.56;
    t.add('fabric', soft([ring([x, y + 0.035, z + 0.27], [w * 0.92, 0, 0], [0, 0.045, 0], 0.9), ring([x, y + 0.045, z + 0.2], [w, 0, 0], [0, 0.07, 0], 0.9), ring([x, y + 0.02, z], [w, 0, 0], [0, 0.07, 0], 0.92), ring([x, y + 0.01, z - 0.2], [w * 0.95, 0, 0], [0, 0.07, 0], 0.9)], lv, 0.5, 0.0009));
    t.add('fabric', soft([ring([x, y + 0.03, z - 0.2], [w * 0.92, 0, 0], [0, 0.02, 0.075], 0.9), ring([x, y + 0.2, z - 0.235], [w, 0, 0], [0, 0.02, 0.075], 0.92), ring([x, y + 0.42, z - 0.3], [w * 0.96, 0, 0], [0, 0.015, 0.06], 0.9), ring([x, y + 0.6, z - 0.355], [w * 0.74, 0, 0], [0, 0.01, 0.045], 0.88)], lv, 0.4, 0.0009));
    t.add('fabric', soft([ring([x, y + 0.65, z - 0.37], [0.1, 0, 0], [0, 0, 0.035], 0.86), ring([x, y + 0.73, z - 0.38], [0.125, 0, 0], [0, 0, 0.045], 0.86), ring([x, y + 0.82, z - 0.385], [0.1, 0, 0], [0, 0, 0.03], 0.86)], 2, 0, 0.0009));
    for (const s of [-1, 1]) t.add('steel', cyl(0.006, 0.09, 10), { at: [x + s * 0.045, y + 0.62, z - 0.365] });
  };
  seat(-0.37, -1.28, 0.24, seats); seat(0.37, -1.28, 0.24, seats);
  const seatsR = new Part('seatsRear');
  for (const x of [-0.42, 0, 0.42]) seat(x, -2.12, 0.205, seatsR);
  for (const x of [-0.3, 0.3]) seat(x, -2.88, 0.25, seatsR);
  // Lantai, karpet, plafon, panel pintu
  const tub = new Part('cabinTub');
  tub.add('felt', box(1.44, 0.02, 2.75, 0.004), { at: [0, 0.4, -1.95] });
  tub.add('felt', box(1.42, 0.45, 0.02, 0.004), { at: [0, 0.6, -0.685] });
  tub.pair('dash', loft(Array.from({ length: 9 }, (_, k) => { const z = lerp(-0.7, -3.25, k / 8), b = z < -3 ? 0.07 : 0; return [[0.735 - b, 0.42, z], [0.74 - b, 0.62, z], [0.715 - b, 0.68, z], [0.745 - b, 0.75, z], [0.755 - b, 1.0, z]] as V3[]; }), { closed: false, face: [-1, 0, 0] }));
  tub.add('headliner', loft(Array.from({ length: 11 }, (_, k) => { const z = lerp(-1.16, -3.2, k / 10), y = table([[-3.2, 1.56], [-2.6, 1.625], [-1.9, 1.63], [-1.3, 1.565], [-1.16, 1.52]], z); return ([-0.56, -0.5, -0.25, 0, 0.25, 0.5, 0.56] as number[]).map((x) => [x, y + 0.012 - 0.12 * Math.abs(x) ** 3 - (Math.abs(x) > 0.55 ? 0.05 : 0), z] as V3); }), { closed: false, face: [0, -1, 0] }));
  tub.add('gloss', soft([ring([0.035, 1.44, -1.0], [0.004, 0, 0], [0, 0.02, 0.01]), ring([0.03, 1.445, -1.045], [0.1, 0, 0], [0, 0.03, 0], 0.85), ring([0.03, 1.445, -1.06], [0.1, 0, 0], [0, 0.03, 0], 0.85)], 2, 0.6)).add('mirror', extrude(rrect(0.19, 0.05, 0.014), 0.002, 0.0005), { at: [0.03, 1.445, -1.063] });
  return [dash, seats, seatsR, tub];
}

/** Roda kemudi sebagai node tersendiri (sumbu putar miring). */
export function buildSteering(final: boolean): Part {
  const s = new Part('steering', { pivot: [-0.37, 0.93, -1.05] });
  const tilt = 0.42;
  const put = (g: Geo): Geo => xf(g, { at: [-0.37, 0.93, -1.05], rot: [tilt, 0, 0] });
  s.add('leather', put(torus(0.183, 0.0145, final ? 16 : 10, final ? 80 : 48)));
  s.add('dash', put(soft([ring([0, 0, 0.055], [0.05, 0, 0], [0, 0.045, 0], 0.85), ring([0, -0.004, 0.02], [0.078, 0, 0], [0, 0.066, 0], 0.85), ring([0, -0.006, -0.006], [0.074, 0, 0], [0, 0.062, 0], 0.85), ring([0, -0.006, -0.016], [0.05, 0, 0], [0, 0.04, 0], 0.85)], 3)));
  for (const [a, l] of [[0, 1], [Math.PI, 1], [-X - 0.0, 0.92]] as V2[]) s.add('dashTrim', put(xf(soft([ring([0.06, 0, 0.008], [0, 0.03, 0], [0, 0, 0.01], 0.8), ring([0.12 * l, 0, 0.004], [0, 0.017, 0], [0, 0, 0.008], 0.8), ring([0.178 * l, 0, 0], [0, 0.021, 0], [0, 0, 0.009], 0.8)], 2), { rot: [0, 0, a] })));
  s.add('chromeDark', put(xf(torus(0.017, 0.003, 8, 32), { at: [0, -0.004, -0.018], scale: [1.2, 0.85, 1] })));
  return s;
}
