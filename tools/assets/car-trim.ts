/** Aksesori luar: gril, lampu kabut, roda, spion, wiper, gagang pintu, spoiler, pelat, kolong. */
import { Part, box, cyl, disc, extrude, finish, helix, join, lathe, lerp, loft, mirrorX, pipe, plane, rrect, shape, smoothstep, sphere, table, torus, tube, v3, xf } from './kit.ts';
import type { Geo, V2, V3 } from './kit.ts';
import { WHEEL, planAt } from './car-body.ts';
import type { Surface } from './car-body.ts';
import { ring, soft } from './surface.ts';

/** Sapukan penampang (keluar, atas) mengikuti garis denah bodi. */
function along(s0: number, s1: number, n: number, inset: (s: number) => number, y: (s: number) => number, sect: (s: number) => V2[], caps = true): Geo {
  const rows: V3[][] = [];
  for (let k = 0; k <= n; k++) {
    const s = lerp(s0, s1, k / n), q = planAt(s), d = inset(s), h = y(s);
    rows.push(sect(s).map(([o, u]) => [q.x + q.nx * (o - d), h + u, q.z + q.nz * (o - d)] as V3));
  }
  return loft(rows, { capStart: caps, capEnd: caps, angle: 50 });
}

export function buildTrim(sf: Surface, final: boolean): Part[] {
  const parts: Part[] = [];
  const seg = final ? 28 : 16;

  /* ---- Gril ---- */
  const gr = new Part('grille');
  const half = (y: number) => table([[0.34, 0.62], [0.455, 0.6], [0.468, 0.415], [0.505, 0.41], [0.627, 0.474], [0.706, 0.513], [0.79, 0.468]], y);
  const sectAt = (y: number) => table([[0.34, 0.012], [0.45, 0], [0.7, 0.008], [0.79, 0.02]], y);
  for (let k = 0; k < 5; k++) {
    const y0 = 0.742 - k * 0.0515, w = half(y0) - 0.006;
    const g = along(-w, w, seg, () => sectAt(y0) + 0.012, (s) => y0 + 0.012 * (s / w) ** 2, () => [[0.004, -0.002], [0.002, 0.004], [-0.01, 0.009], [-0.04, 0.0105], [-0.04, 0.0045], [-0.01, -0.0055]]);
    gr.add('gloss', g);
    gr.add('chromeDark', along(-w, w, seg, () => sectAt(y0) + 0.0105, (s) => y0 + 0.0052 + 0.012 * (s / w) ** 2, () => [[0.002, -0.0012], [0, 0.0022], [-0.012, 0.0045], [-0.011, 0.0008]]));
  }
  for (let k = -9; k <= 9; k++) { // rusuk tegak di belakang bilah
    const s = k * 0.05, q = planAt(s), top = 0.775, bot = 0.51;
    if (Math.abs(s) > half(bot + 0.05)) continue;
    gr.add('plastic', box(0.0045, top - bot, 0.03, 0.001), { at: [q.x - q.nx * 0.062, (top + bot) / 2, q.z - q.nz * 0.062] });
  }
  const back = (y0: number, y1: number, inset: number, w0: number, w1: number): Geo => {
    const rows: V3[][] = [];
    for (let k = 0; k <= 20; k++) { const u = lerp(-1, 1, k / 20); rows.push([[y0, w0], [y1, w1]].map(([y, w]) => { const q = planAt(u * w); return [q.x - q.nx * inset, y, q.z - q.nz * inset] as V3; })); }
    return loft(rows, { closed: false, face: [0, 0, 1] });
  };
  gr.add('void', back(0.46, 0.8, 0.09, 0.43, 0.52));
  gr.add('plastic', along(-0.41, 0.41, seg, () => 0.02, () => 0.492, () => [[0.002, -0.026], [0.006, 0.002], [0.002, 0.02], [-0.05, 0.026], [-0.05, -0.03]])); // dudukan pelat
  for (const y0 of [0.378, 0.414]) gr.add('gloss', along(-0.6, 0.6, seg + 6, () => 0.02 + 0.01, (s) => y0 + 0.022 * smoothstep(0.2, 0.62, Math.abs(s)), () => [[0.003, -0.004], [0.003, 0.004], [-0.03, 0.008], [-0.03, -0.003]]));
  gr.add('void', back(0.33, 0.47, 0.075, 0.64, 0.6));
  for (let k = -5; k <= 5; k++) { const q = planAt(k * 0.105); gr.add('plastic', box(0.005, 0.1, 0.03, 0.001), { at: [q.x - q.nx * 0.05, 0.4, q.z - q.nz * 0.05] }); }
  // Pelat nomor (tulisan netral, dibuat sebagai tekstur di browser)
  const pz = planAt(0).z + 0.012;
  gr.add('plastic', extrude(shape(rrect(0.452, 0.156, 0.012), [rrect(0.424, 0.129, 0.006)]), 0.016, 0.003), { at: [0, 0.47, pz + 0.006], rot: [-0.05, 0, 0] });
  gr.add('plate', plane(0.43, 0.135), { at: [0, 0.47, pz + 0.007], rot: [-0.05, 0, 0] });
  gr.add('plastic', box(0.44, 0.145, 0.006, 0.002), { at: [0, 0.47, pz + 0.001], rot: [-0.05, 0, 0] });
  // Lencana oval netral
  const bz = planAt(0).z - 0.001;
  gr.add('chrome', finish(xf(torus(0.05, 0.0075, 10, 44), { scale: [1.12, 0.86, 1] }), 80), { at: [0, 0.783, bz + 0.003], rot: [-0.1, 0, 0] });
  gr.add('gloss', xf(soft([ring([0, 0, -0.006], [0.05, 0, 0], [0, 0.038, 0]), ring([0, 0, 0.004], [0.046, 0, 0], [0, 0.034, 0]), ring([0, 0, 0.009], [0.026, 0, 0], [0, 0.019, 0])], 2), { at: [0, 0.783, bz - 0.002], rot: [-0.1, 0, 0] }));
  gr.add('chrome', finish(xf(torus(0.024, 0.0042, 8, 36), { scale: [1.15, 0.8, 1] }), 80), { at: [0, 0.783, bz + 0.008], rot: [-0.1, 0, 0] });
  parts.push(gr);

  /* ---- Lampu kabut ---- */
  const fog = new Part('fogLamp');
  const FC: V2 = [0.671, 0.442];
  const pocket: V2[] = [[0.598, 0.468], [0.722, 0.612], [0.74, 0.572], [0.748, 0.388], [0.66, 0.37], [0.578, 0.362], [0.582, 0.452]];
  const N = 64;
  const onPoly = (ang: number): V2 => { // titik poligon pada sudut tertentu dari pusat lampu
    const dx = Math.cos(ang), dy = Math.sin(ang);
    let best = 0.2;
    for (let i = 0, j = pocket.length - 1; i < pocket.length; j = i++) {
      const [ax, ay] = pocket[j], ex = pocket[i][0] - ax, ey = pocket[i][1] - ay, det = dx * ey - dy * ex;
      if (Math.abs(det) < 1e-9) continue;
      const t = ((ax - FC[0]) * ey - (ay - FC[1]) * ex) / det, u = ((ax - FC[0]) * dy - (ay - FC[1]) * dx) / det;
      if (t > 0 && u >= 0 && u <= 1) best = Math.min(best, t);
    }
    return [FC[0] + dx * best, FC[1] + dy * best];
  };
  const c0 = sf.at(FC[0], FC[1]);
  const axis = v3.norm([c0.n[0] * 0.35, 0, 1]);
  const side = v3.norm(v3.cross([0, 1, 0], axis));
  const circle = (r: number, d: number): V3[] => Array.from({ length: N }, (_, k) => { const a = (k / N) * Math.PI * 2; return v3.add(v3.mad(c0.p, axis, -d), [side[0] * Math.cos(a) * r, Math.sin(a) * r, side[2] * Math.cos(a) * r]); });
  const outer = (d: number): V3[] => Array.from({ length: N }, (_, k) => { const a = (k / N) * Math.PI * 2, [s, y] = onPoly(a), q = sf.at(s, y); return v3.mad(q.p, q.n, -d); });
  const o1 = outer(0.022), c1 = circle(0.064, 0.03);
  const midr = o1.map((p, k) => v3.mix(p, c1[k], 0.62)).map((p) => v3.mad(p, axis, 0.006));
  fog.pair('plastic', loft([outer(0.004), o1, midr, c1, circle(0.05, 0.036), circle(0.046, 0.075)], { angle: 38, face: axis }));
  const place = (g: Geo, d: number): Geo => { const p = v3.mad(c0.p, axis, -d); return xf(xf(g, { rot: [Math.PI / 2, 0, 0] }), { at: p, rot: [0, Math.atan2(axis[0], axis[2]), 0] }); };
  fog.pair('chrome', place(pipe(0.0475, 0.043, 0.006, 40), 0.045));
  fog.pair('reflector', place(lathe([[0.006, -0.04], [0.02, -0.036], [0.034, -0.022], [0.0435, 0]], 32, 80), 0.05));
  fog.pair('bulb', place(cyl(0.005, 0.02, 12), 0.066));
  parts.push(fog);
  const fogLens = new Part('fogLens', { occlude: false, ao: false });
  fogLens.pair('lens', place(lathe([[0.0445, -0.004], [0.043, 0.002], [0.03, 0.007], [0.015, 0.0095], [0, 0.0102]], 32, 80), 0.045));
  parts.push(fogLens);

  /* ---- Spion ---- */
  const mir = new Part('mirrors');
  const M: V3 = [0.955, 1.115, -0.665];
  const mr = (z: number, w: number, h: number, dx = 0, dy = 0): V3[] => ring([M[0] + dx, M[1] + dy, M[2] + z], [w, 0, -w * 0.18], [0, h, 0], 0.8);
  mir.pair('paint', soft([mr(0.085, 0.03, 0.02, 0.0, -0.004), mr(0.07, 0.078, 0.046), mr(0.025, 0.106, 0.07, 0.004), mr(-0.035, 0.112, 0.074, 0.006), mr(-0.05, 0.108, 0.07, 0.006)], final ? 3 : 2, 2));
  mir.pair('plastic', soft([ring([0.945, 1.05, -0.655], [0.036, 0, 0], [0, 0, 0.03]), ring([0.9, 1.035, -0.67], [0.04, 0.02, 0], [0, 0, 0.034]), ring([0.83, 1.05, -0.69], [0.004, 0.034, 0], [0, 0, 0.045])], 2));
  mir.pair('mirror', xf(extrude(rrect(0.19, 0.115, 0.035), 0.003, 0.001), { at: [M[0] + 0.006, M[1], M[2] - 0.052], rot: [0, 0.18, 0] }));
  mir.pair('amber', soft([ring([1.035, 1.128, -0.632], [0.02, 0, -0.008], [0, 0.0045, 0]), ring([1.062, 1.13, -0.665], [0.01, 0, -0.016], [0, 0.005, 0])], 2));
  parts.push(mir);

  /* ---- Gagang pintu, moulding, wiper, antena, spoiler ---- */
  const tr = new Part('bodyTrim'), trR = new Part('bodyTrimRear');
  for (const [hz, t] of [[-1.31, tr], [-2.17, trR]] as [number, Part][]) {
    const y = hz > -1.5 ? 0.925 : 0.945, q = sf.near([0.83, y, hz]).p;
    t.pair('plastic', soft([ring([q[0] - 0.004, y - 0.004, hz + 0.055], [0, 0.012, 0], [0.004, 0, 0]), ring([q[0] - 0.002, y - 0.004, hz], [0, 0.026, 0], [0.004, 0, 0]), ring([q[0] - 0.004, y - 0.004, hz - 0.055], [0, 0.012, 0], [0.004, 0, 0])], 2));
    t.pair('paint', soft([ring([q[0] + 0.004, y, hz + 0.098], [0, 0.011, 0], [0.012, 0, 0]), ring([q[0] + 0.026, y + 0.002, hz + 0.065], [0, 0.0135, 0], [0.008, 0, 0]), ring([q[0] + 0.03, y + 0.002, hz], [0, 0.0145, 0], [0.007, 0, 0]), ring([q[0] + 0.026, y + 0.002, hz - 0.065], [0, 0.0135, 0], [0.008, 0, 0]), ring([q[0] + 0.004, y, hz - 0.098], [0, 0.011, 0], [0.012, 0, 0])], final ? 2 : 1));
  }
  const strip = (z0: number, z1: number, t: Part, tip: number) => {
    const rows: V3[][] = [];
    for (let k = 0; k <= 14; k++) {
      const u = k / 14, z = lerp(z0, z1, u), open = tip > 0 ? smoothstep(-0.02, 0.22, u) : tip < 0 ? smoothstep(1.02, 0.9, u) : 1;
      const lo = 0.455 + 0.02 * u * (tip < 0 ? 1.6 : 1), hi = lo + lerp(0.012, 0.075 + (tip > 0 ? smoothstep(0.25, 0.42, u) * 0.014 : 0.014), open);
      const e = (y: number) => sf.near([0.83, y, z]).p[0];
      const d = 0.013 * (0.35 + 0.65 * open);
      rows.push([[e(lo) - 0.004, lo, z], [e(lo) + d * 0.8, lo + 0.005, z], [e((lo + hi) / 2) + d, lerp(lo, hi, 0.55), z], [e(hi) + d * 0.75, hi - 0.006, z], [e(hi) - 0.004, hi, z]]);
    }
    t.pair('paint', loft(rows, { closed: false, angle: 35, face: [1, 0, 0] }));
  };
  strip(-0.5, -1.445, tr, 1); strip(-1.495, -2.1, trR, -1);
  // Wiper (setir kanan: tuas pengemudi di sisi −X)
  for (const [px, len, a] of [[-0.46, 0.62, 0.03], [0.1, 0.45, 0.05]] as [number, number, number][]) {
    const base = sf.near([px, 1.06, -0.36]).p, dir = 1;
    const at = (u: number, h = 0): V3 => { const x = px + dir * u * len, q = sf.near([x, 1.115 + a * u + 0.012, -0.42 + 0.03 * (x * x)]); return v3.mad(q.p, q.n, h); };
    tr.add('plastic', cyl(0.016, 0.03, 16), { at: [base[0], base[1] + 0.012, base[2]] });
    tr.add('sash', tube([[base[0], base[1] + 0.028, base[2]], v3.mad(at(0.15, 0.02), [0, 0, 1], 0.012), at(0.38, 0.02), at(0.55, 0.018)], 0.0052, 18, 6));
    tr.add('rubber', loft(Array.from({ length: 15 }, (_, k) => { const u = k / 14, q = at(u, 0.002), t2 = at(u, 0.013); return [v3.add(q, [0, 0, 0.0015]), v3.add(q, [0, 0, -0.0015]), v3.add(t2, [0, 0.003, -0.0055]), v3.add(t2, [0, -0.003, 0.0055])]; }), { capStart: true, capEnd: true }));
  }
  trR.add('paint', soft([ring([0, 1.672, -2.93], [0.018, 0, 0], [0, 0.008, 0]), ring([0, 1.694, -3.0], [0.02, 0, 0], [0, 0.026, 0]), ring([0, 1.705, -3.06], [0.012, 0, 0], [0, 0.034, 0]), ring([0, 1.69, -3.085], [0.007, 0, 0], [0, 0.03, 0])], 2));
  const sp: V3[][] = [];
  for (let k = 0; k <= 16; k++) { const u = lerp(-1, 1, k / 16), x = u * 0.56, c = 1 - Math.abs(u) ** 3; sp.push([[x, 1.545 + 0.055 * c, -3.24], [x, 1.572 + 0.05 * c, -3.17], [x, 1.578 + 0.052 * c, -3.25], [x, 1.57 + 0.05 * c, -3.375 + 0.05 * u * u], [x, 1.562 + 0.05 * c, -3.378 + 0.05 * u * u], [x, 1.548 + 0.05 * c, -3.33 + 0.05 * u * u]]); }
  trR.add('paint', loft(sp, { capStart: true, capEnd: true, angle: 50 }));
  trR.add('tailLamp', box(0.24, 0.012, 0.01, 0.003), { at: [0, 1.606, -3.372] });
  // Belakang: garnis krom, pelat, pemantul
  const rear = (x: number, y: number, d = 0) => { const q = sf.near([x, y, -3.46]); return v3.mad(q.p, q.n, d); };
  trR.add('chrome', loft(Array.from({ length: 21 }, (_, k) => { const x = lerp(-0.46, 0.46, k / 20); return [rear(x, 0.968, -0.004), rear(x, 0.972, 0.016), rear(x, 1.012, 0.02), rear(x, 1.02, -0.004)]; }), { closed: false, face: [0, 0, -1] }));
  const rp = rear(0, 0.86, 0.004);
  trR.add('plastic', extrude(shape(rrect(0.452, 0.156, 0.012), [rrect(0.424, 0.129, 0.006)]), 0.012, 0.003), { at: [0, 0.86, rp[2]], rot: [0, Math.PI, 0] });
  trR.add('plate', plane(0.43, 0.135), { at: [0, 0.86, rp[2] - 0.002], rot: [0, Math.PI, 0] });
  trR.pair('tailLamp', loft(Array.from({ length: 7 }, (_, k) => { const x = lerp(0.56, 0.7, k / 6); return [rear(x, 0.485, -0.003), rear(x, 0.488, 0.007), rear(x, 0.512, 0.007), rear(x, 0.515, -0.003)]; }), { closed: false, face: [0, 0, -1] }));
  parts.push(tr, trR);

  /* ---- Kolong & rumah roda ---- */
  const un = new Part('underbody');
  const well = (z: number, inner: number) => {
    const rows: V3[][] = [];
    for (let k = 0; k <= 26; k++) {
      const a = lerp(-0.35, Math.PI + 0.35, k / 26), r = 0.362, cz = z + Math.cos(a) * r, cy = 0.325 + Math.sin(a) * r;
      rows.push([[0.805, cy, cz], [inner + 0.03, cy, cz], [inner, 0.325 + Math.sin(a) * (r - 0.03), z + Math.cos(a) * (r - 0.03)], [inner, 0.325, z]]);
    }
    const g = loft(rows, { closed: false, angle: 60, face: [0, -1, 0] });
    un.pair('felt', g);
  };
  well(WHEEL.zf, 0.53); well(WHEEL.zr, 0.53);
  un.add('felt', box(1.02, 0.03, 1.05, 0.01), { at: [0, 0.235, 0.12] });
  un.add('felt', box(1.56, 0.03, 1.88, 0.01), { at: [0, 0.262, -1.33] });
  un.add('felt', box(1.02, 0.03, 0.8, 0.01), { at: [0, 0.3, -2.66] });
  un.add('felt', box(1.4, 0.03, 0.36, 0.01), { at: [0, 0.32, -3.2] });
  for (const z of [0.32, -0.34, -2.33, -2.99]) un.add('felt', box(1.5, 0.05, 0.05, 0.01), { at: [0, 0.27, z] });
  un.pair('rubber', box(0.17, 0.2, 0.006, 0.002), { at: [0.72, 0.24, -0.395], rot: [0.08, 0, 0] }).pair('rubber', box(0.17, 0.2, 0.006, 0.002), { at: [0.72, 0.27, -3.045], rot: [0.08, 0, 0] });
  un.add('steel', tube([[0.3, 0.27, -2.2], [0.42, 0.26, -2.9], [0.45, 0.25, -3.3], [0.45, 0.245, -3.46]], 0.02, 24, 12));
  un.add('steel', cyl(0.07, 0.46, 24, 0.02), { at: [0.42, 0.26, -3.08], rot: [Math.PI / 2, 0, 0] });
  parts.push(un);
  return parts;
}

/** Satu roda, menghadap +X, berpusat di titik asal. Dipasang empat kali di browser. */
export function buildWheel(final: boolean): Part[] {
  const R = WHEEL.r, W = WHEEL.w / 2;
  const turn = (g: Geo) => xf(g, { rot: [0, 0, -Math.PI / 2] }); // sumbu Y → +X
  const tyre = new Part('tyre');
  // Penampang ban: bahu, dinding samping, bibir pelek
  const prof: V2[] = [[0.192, -W * 0.8], [0.205, -W * 0.93], [0.235, -W * 1.0], [0.262, -W * 0.98], [0.283, -W * 0.93], [0.297, -W * 0.85], [0.3055, -W * 0.72], [0.3085, -W * 0.6]];
  const mid: V2[] = [];
  for (const c of [-0.42, 0, 0.42]) mid.push([0.31, W * (c - 0.045)], [0.3025, W * (c - 0.035)], [0.3025, W * (c + 0.035)], [0.31, W * (c + 0.045)]);
  const full: V2[] = [...prof, ...mid, ...prof.slice().reverse().map(([r, y]) => [r, -y] as V2)];
  const seg = final ? 108 : 54;
  const g: Geo = { p: [], n: [], i: [] };
  for (let k = 0; k < seg; k++) {
    const a = (k / seg) * Math.PI * 2, notch = k % 3 === 0;
    full.forEach(([r, y], j) => { const sh = (j >= 5 && j <= 7) || (j >= full.length - 8 && j <= full.length - 6); const rr = r - (notch && sh ? 0.0055 : 0) * (j === 5 || j === full.length - 6 ? 0.5 : 1) + (R - 0.311); g.p.push(Math.sin(a) * rr, y, Math.cos(a) * rr); g.n.push(0, 0, 0); });
  }
  const m = full.length;
  for (let k = 0; k < seg; k++) for (let j = 0; j < m - 1; j++) { const A = k * m + j, B = ((k + 1) % seg) * m + j; g.i.push(A, B, B + 1, A, B + 1, A + 1); }
  tyre.add('rubber', turn(finish(g, 32)));
  for (const r of [0.222, 0.268]) tyre.add('rubber', turn(lathe([[r - 0.0015, W * 0.965], [r, W * 1.012], [r + 0.0015, W * 0.965]], 72)));

  const rim = new Part('rim');
  rim.add('alloy', turn(lathe([[0.176, -W * 0.75], [0.2, -W * 0.8], [0.2, -W * 0.72], [0.182, -W * 0.6], [0.176, W * 0.2], [0.182, W * 0.62], [0.196, W * 0.7], [0.2005, W * 0.8], [0.1985, W * 0.86], [0.1925, W * 0.85], [0.187, W * 0.72], [0.176, W * 0.62], [0.168, W * 0.2], [0.166, -W * 0.7]], final ? 72 : 40, 34)));
  const spoke = (dir: number): Geo => {
    const rows = ([[0.034, 0.0165, 0.05, 0.03], [0.06, 0.0125, 0.064, 0.026], [0.095, 0.0105, 0.069, 0.022], [0.135, 0.0105, 0.0665, 0.02], [0.165, 0.0125, 0.06, 0.022], [0.18, 0.0165, 0.056, 0.03]] as number[][]).map(([r, w, x, t]) => {
      const off = dir * (0.006 + 0.012 * smoothstep(0.05, 0.17, r));
      return [[x - t, -w * 0.8], [x - 0.004, -w], [x, -w * 0.45], [x, w * 0.45], [x - 0.004, w], [x - t, w * 0.8]].map(([ax, q]) => [ax, r, q + off] as V3);
    });
    return loft(rows, { angle: 40 });
  };
  for (let k = 0; k < 8; k++) for (const d of [-1, 1]) rim.add('alloy', spoke(d), { rot: [(k / 8) * Math.PI * 2, 0, 0] });
  rim.add('alloy', turn(lathe([[0, 0.01], [0.046, 0.016], [0.052, 0.03], [0.05, 0.05], [0.036, 0.062], [0.0315, 0.0635], [0.0315, 0.058], [0, 0.058]], 40, 30)));
  rim.add('gloss', turn(lathe([[0, 0.0665], [0.02, 0.066], [0.029, 0.0635], [0.0305, 0.058], [0, 0.057]], 32, 60)));
  for (let k = 0; k < 5; k++) { const a = ((k + 0.5) / 5) * Math.PI * 2; rim.add('steel', turn(cyl(0.0085, 0.02, 6, 0.0015)), { at: [0.056, Math.cos(a) * 0.043, Math.sin(a) * 0.043] }); }

  const brake = new Part('brake');
  brake.add('disc', turn(lathe([[0.05, -0.012], [0.128, -0.012], [0.128, 0.0], [0.075, 0.0], [0.07, 0.03], [0.03, 0.032], [0.03, 0.026], [0.05, 0.024]], 48, 30)));
  brake.add('cast', box(0.055, 0.12, 0.06, 0.012), { at: [-0.006, 0.02, -0.105] });
  brake.add('felt', turn(lathe([[0.02, -0.05], [0.12, -0.03], [0.14, -0.022], [0.12, -0.018], [0.02, -0.02]], 32, 40)));
  return [tyre, rim, brake];
}

export { disc, helix, join, mirrorX, sphere };
