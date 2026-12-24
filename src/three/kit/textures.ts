/** Tekstur label yang dilukis sendiri di kanvas: stiker aki, cetakan sekring dan relay, muka meter, peta tutup kotak. */
import * as THREE from 'three';

type Ctx = CanvasRenderingContext2D;
type Paint = (c: Ctx, w: number, h: number) => void;

const FONT = '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const text = (c: Ctx, s: string, x: number, y: number, px: number, fill: string, weight = 700, align: CanvasTextAlign = 'center') => {
  c.font = `${weight} ${px}px ${FONT}`; c.fillStyle = fill; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
};
const rr = (c: Ctx, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
};
const line = (c: Ctx, pts: [number, number][], w: number, color: string) => {
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
};

/** Simbol relay 4 kaki: koil 85–86 dan kontak 30–87. */
function relaySymbol(c: Ctx, x: number, y: number, s: number, color: string) {
  const w = s * 0.035;
  c.strokeStyle = color; c.lineWidth = w; c.strokeRect(x + s * 0.04, y + s * 0.34, s * 0.36, s * 0.3);
  line(c, [[x + s * 0.04, y + s * 0.64], [x + s * 0.4, y + s * 0.34]], w, color);
  line(c, [[x + s * 0.22, y + s * 0.12], [x + s * 0.22, y + s * 0.34]], w, color);
  line(c, [[x + s * 0.22, y + s * 0.64], [x + s * 0.22, y + s * 0.88]], w, color);
  line(c, [[x + s * 0.76, y + s * 0.12], [x + s * 0.76, y + s * 0.34]], w, color);
  line(c, [[x + s * 0.76, y + s * 0.88], [x + s * 0.76, y + s * 0.62], [x + s * 0.62, y + s * 0.37]], w, color);
  c.setLineDash([w * 1.6, w * 2]); line(c, [[x + s * 0.4, y + s * 0.49], [x + s * 0.68, y + s * 0.49]], w * 0.8, color); c.setLineDash([]);
  const f = s * 0.13;
  text(c, '86', x + s * 0.1, y + s * 0.13, f, color); text(c, '85', x + s * 0.1, y + s * 0.88, f, color);
  text(c, '87', x + s * 0.91, y + s * 0.13, f, color); text(c, '30', x + s * 0.91, y + s * 0.88, f, color);
}

/** Lambang lampu jauh: garis lurus mendatar dan reflektor. */
function highBeam(c: Ctx, x: number, y: number, s: number, color: string) {
  c.strokeStyle = color; c.lineWidth = s * 0.085; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x + s * 0.06, y - s * 0.31); c.bezierCurveTo(x + s * 0.56, y - s * 0.31, x + s * 0.56, y + s * 0.31, x + s * 0.06, y + s * 0.31);
  c.bezierCurveTo(x - s * 0.05, y + s * 0.12, x - s * 0.05, y - s * 0.12, x + s * 0.06, y - s * 0.31); c.stroke();
  for (const k of [-0.24, -0.08, 0.08, 0.24]) line(c, [[x - s * 0.48, y + s * k], [x - s * 0.12, y + s * k]], s * 0.08, color);
}

function gauge(c: Ctx, x: number, y: number, r: number, max: number, step: number, red: number, unit: string) {
  const a0 = 0.75 * Math.PI, a1 = 2.25 * Math.PI;
  const g = c.createRadialGradient(x, y, r * 0.1, x, y, r); g.addColorStop(0, '#1b2027'); g.addColorStop(1, '#07090c');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  c.lineCap = 'butt';
  if (red < max) { c.strokeStyle = '#d5262b'; c.lineWidth = r * 0.055; c.beginPath(); c.arc(x, y, r * 0.93, a0 + ((a1 - a0) * red) / max, a1); c.stroke(); }
  const n = Math.round(max / step);
  for (let k = 0; k <= n * 5; k++) {
    const a = a0 + ((a1 - a0) * k) / (n * 5), big = k % 5 === 0;
    line(c, [[x + Math.cos(a) * r * (big ? 0.8 : 0.88), y + Math.sin(a) * r * (big ? 0.8 : 0.88)], [x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95]], r * (big ? 0.026 : 0.012), '#eef3f8');
    if (big) text(c, String((k / 5) * step), x + Math.cos(a) * r * 0.63, y + Math.sin(a) * r * 0.63, r * (max > 20 ? 0.145 : 0.19), '#eef3f8', 600);
  }
  text(c, unit, x, y + r * 0.52, r * 0.115, '#9db0c4', 600);
}

const PAINT: Record<string, [number, number, Paint]> = {
  plate: [860, 270, (c, w, h) => {
    c.fillStyle = '#0b0c0e'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#dfe3e6'; c.lineWidth = 7; rr(c, 14, 14, w - 28, h - 28, 22); c.stroke();
    text(c, 'LAB SMK', w / 2, h * 0.43, 128, '#eef1f3', 800);
    text(c, 'MEDIA PEMBELAJARAN', w / 2, h * 0.79, 40, '#c3c9ce', 700);
    for (const x of [60, w - 60]) { c.fillStyle = '#7d8388'; c.beginPath(); c.arc(x, h * 0.42, 10, 0, 7); c.fill(); }
  }],
  labelBattery: [760, 400, (c, w, h) => {
    c.fillStyle = '#12304f'; c.fillRect(0, 0, w, h);
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#f2b631'); g.addColorStop(1, '#e8862b'); c.fillStyle = g; c.fillRect(0, h * 0.62, w, h * 0.06);
    text(c, 'AKI 12 V', 40, h * 0.27, 96, '#ffffff', 800, 'left');
    text(c, 'TIMBAL–ASAM · 6 SEL', 42, h * 0.5, 36, '#cfe1f3', 600, 'left');
    text(c, '+', w - 178, h * 0.27, 110, '#ff5a52', 800); text(c, '−', w - 66, h * 0.27, 110, '#ffffff', 800);
    const icon = (x: number, draw: () => void) => { c.save(); c.translate(x, h * 0.84); c.strokeStyle = '#f7d154'; c.fillStyle = '#f7d154'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, -46); c.lineTo(50, 38); c.lineTo(-50, 38); c.closePath(); c.stroke(); draw(); c.restore(); };
    icon(90, () => { c.beginPath(); c.moveTo(4, -22); c.lineTo(-12, 10); c.lineTo(0, 8); c.lineTo(-5, 32); c.lineTo(14, 0); c.lineTo(2, 2); c.closePath(); c.fill(); });
    icon(220, () => { c.beginPath(); c.moveTo(0, -24); c.quadraticCurveTo(20, 2, 14, 18); c.arc(0, 16, 14, 0, Math.PI); c.quadraticCurveTo(-16, 2, 0, -24); c.fill(); });
    icon(350, () => { c.fillRect(-5, -20, 10, 32); c.beginPath(); c.arc(0, 24, 6, 0, 7); c.fill(); });
    text(c, 'ASAM KUAT', w - 34, h * 0.8, 30, '#ffffff', 700, 'right'); text(c, 'JAUHKAN DARI API', w - 34, h * 0.89, 26, '#cfe1f3', 600, 'right');
  }],
  labelTen: [170, 110, (c, w, h) => { c.clearRect(0, 0, w, h); text(c, '10', w / 2, h * 0.54, 104, '#ffffff', 800); }],
  labelMain: [300, 130, (c, w, h) => { c.clearRect(0, 0, w, h); text(c, 'MAIN', w / 2, h * 0.54, 98, '#ffffff', 800); }],
  labelRelay: [460, 340, (c, w, h) => { c.clearRect(0, 0, w, h); relaySymbol(c, w * 0.16, h * 0.02, h * 0.96, '#f2f5f7'); }],
  relayTopHEAD: [440, 440, (c, w, h) => relayTop(c, w, h, 'HEAD')],
  relayTopTAIL: [440, 440, (c, w, h) => relayTop(c, w, h, 'TAIL')],
  labelLid: [1075, 850, (c, w, h) => {
    c.fillStyle = '#e9ecee'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#2b3138'; c.lineWidth = 5; c.strokeRect(16, 16, w - 32, h - 32);
    text(c, 'KOTAK SEKRING & RELAY', w / 2, 64, 44, '#1b2026', 800);
    const X = (x: number) => w / 2 + x * 3900, Y = (z: number) => h * 0.545 + z * 3350;
    const cell = (x: number, z: number, cw: number, ch: number, a: string, b: string, fill: string, ink = '#ffffff') => {
      c.fillStyle = fill; rr(c, X(x) - cw / 2, Y(z) - ch / 2, cw, ch, 10); c.fill();
      text(c, a, X(x), Y(z) - (b ? 14 : 0), 29, ink, 800); if (b) text(c, b, X(x), Y(z) + 20, 25, ink, 600);
    };
    cell(-0.092, 0.068, 150, 190, 'MAIN', 'F/L', '#1d6f8f');
    cell(-0.041, 0.074, 146, 92, 'HEAD', '10 A', '#c4242a'); cell(0.001, 0.074, 146, 92, 'TAIL', '10 A', '#c4242a');
    cell(0.043, 0.074, 146, 92, 'H-LP', 'LH 10 A', '#c4242a'); cell(0.085, 0.074, 146, 92, 'H-LP', 'RH 10 A', '#c4242a');
    cell(-0.064, -0.034, 250, 210, 'HEAD', 'RELAY', '#2b3138'); cell(0.026, -0.034, 250, 210, 'TAIL', 'RELAY', '#2b3138');
    for (let k = 0; k < 5; k++) { c.strokeStyle = '#9aa2a9'; c.lineWidth = 4; rr(c, X(0.096) - 60, Y(-0.092 + k * 0.0235) - 30, 120, 58, 8); c.stroke(); }
    text(c, 'Skema disederhanakan untuk pembelajaran', w / 2, h - 46, 28, '#4a535c', 600);
  }],
  labelStalk: [360, 145, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = '#e9eef2'; c.lineWidth = 9; c.beginPath(); c.arc(70, h / 2, 26, 0, 7); c.stroke();
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; line(c, [[70 + Math.cos(a) * 40, h / 2 + Math.sin(a) * 40], [70 + Math.cos(a) * 56, h / 2 + Math.sin(a) * 56]], 9, '#e9eef2'); }
    text(c, 'LAMPU', 150, h / 2 + 3, 58, '#e9eef2', 700, 'left');
  }],
  labelKnob: [170, 110, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#e9eef2'; c.lineWidth = 9; c.beginPath(); c.arc(w * 0.45, h / 2, 26, 0, 7); c.stroke(); for (const s of [-1, 1]) line(c, [[w * 0.45 + 44, h / 2 + s * 18], [w * 0.45 + 66, h / 2 + s * 28]], 9, '#e9eef2'); line(c, [[w * 0.45 + 48, h / 2], [w * 0.45 + 74, h / 2]], 9, '#e9eef2'); }],
  meterFace: [1506, 678, (c, w, h) => {
    c.fillStyle = '#090b0e'; c.fillRect(0, 0, w, h);
    const px = w / 0.251, y = h / 2;
    gauge(c, w / 2 - 0.069 * px, y, 0.0485 * px, 8, 1, 6.4, '×1000 r/min');
    gauge(c, w / 2 + 0.069 * px, y, 0.0485 * px, 180, 20, 999, 'km/jam');
    c.fillStyle = '#10161d'; rr(c, w / 2 - 96, h * 0.42, 192, 190, 16); c.fill();
    text(c, 'ODO', w / 2, h * 0.48, 26, '#7f93a8', 600); text(c, '012 345', w / 2, h * 0.55, 40, '#cfe3f5', 600); text(c, 'km', w / 2, h * 0.62, 26, '#7f93a8', 600);
  }],
  hiIcon: [256, 200, (c, w, h) => { c.clearRect(0, 0, w, h); highBeam(c, w * 0.5, h / 2, 190, '#ffffff'); }],
};

function relayTop(c: Ctx, w: number, h: number, name: string) {
  c.clearRect(0, 0, w, h);
  text(c, name, w / 2, h * 0.2, 118, '#ffffff', 800);
  text(c, 'RELAY 12 V', w / 2, h * 0.41, 50, '#d8e0e6', 700);
  relaySymbol(c, w * 0.26, h * 0.49, h * 0.48, '#e8eef2');
}

const done = new Map<string, THREE.Texture>();
export function labelTexture(name: string): THREE.Texture | null {
  const have = done.get(name);
  if (have) return have;
  const spec = PAINT[name];
  if (!spec) return null;
  const el = document.createElement('canvas');
  [el.width, el.height] = spec;
  spec[2](el.getContext('2d')!, spec[0], spec[1]);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.flipY = true;
  done.set(name, t);
  return t;
}
