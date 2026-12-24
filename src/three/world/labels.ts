/** Label yang menempel pada titik 3D: ditulis sebagai elemen HTML supaya tajam di layar besar dan bisa diklik. */
import * as THREE from 'three';

export interface TagSpec {
  key: string;
  text: string;
  sub?: string;
  at: THREE.Vector3 | (() => THREE.Vector3);
  tone?: 'pick' | 'fault' | 'group' | 'wire';
  /** Angka kecil lebih dulu mendapat tempat. */
  order?: number;
  onClick?: () => void;
}
type Box = [x0: number, y0: number, x1: number, y1: number];
interface Live { spec: TagSpec; box: HTMLElement; pin: HTMLElement; w: number; h: number; lift: number; slide: number; /** tempat yang dituju */ goX: number; goUp: number; /** 0..1, memudar bila tidak kebagian tempat */ vis: number; shown: boolean; x: number; y: number }

/** Lapisan yang terakhir menulis di suatu wadah; lapisan lama tidak meninggalkan label yatim. */
const owner = new WeakMap<HTMLElement, LabelLayer>();

export class LabelLayer {
  private readonly live = new Map<string, Live>();
  private readonly v = new THREE.Vector3();
  private unit = 16;
  private stale = true;
  /** Panel di atas panggung (elemen ber-atribut data-cover), dalam piksel panggung. */
  private covers: Box[] = [];
  private age = 0;
  /** Tinggi tombol di tepi atas panggung (piksel); label tidak naik ke area itu. */
  top = 0;
  /** Lebar panel di tepi kanan (piksel); label tidak masuk ke bawahnya. */
  right = 0;

  private readonly host: HTMLElement;
  constructor(host: HTMLElement) { this.host = host; }

  /** Samakan isi label; elemen lama dipakai ulang. */
  sync(tags: TagSpec[]) {
    if (owner.get(this.host) !== this) { if (!tags.length) return; this.host.textContent = ''; this.live.clear(); owner.set(this.host, this); }
    const keep = new Set(tags.map((t) => t.key));
    for (const [k, l] of this.live) if (!keep.has(k)) { l.box.remove(); l.pin.remove(); this.live.delete(k); }
    for (const t of tags) {
      let l = this.live.get(t.key);
      if (!l) {
        const box = document.createElement(t.onClick ? 'button' : 'div'), pin = document.createElement('i');
        box.className = 'tag3d'; pin.className = 'tag3d-pin';
        if (t.onClick) { box.setAttribute('tabindex', '-1'); (box as HTMLButtonElement).type = 'button'; }
        this.host.append(pin, box);
        l = { spec: t, box, pin, w: 0, h: 0, lift: 0, slide: 0, goX: 0, goUp: 0, vis: 1, shown: true, x: 0, y: 0 };
        box.addEventListener('click', (e) => { e.stopPropagation(); this.live.get(t.key)?.spec.onClick?.(); });
        this.live.set(t.key, l);
        this.fill(l, null);
      } else { const old = l.spec; l.spec = t; this.fill(l, old); }
    }
  }
  private fill(l: Live, old: TagSpec | null) {
    const { text, sub, tone } = l.spec;
    if (old && old.text === text && old.sub === sub && old.tone === tone) return;
    l.box.textContent = '';
    l.box.append(text);
    if (sub) { const s = document.createElement('small'); s.textContent = sub; l.box.append(s); }
    l.box.dataset.tone = tone ?? ''; l.pin.dataset.tone = tone ?? '';
    this.stale = true;
  }
  /** Panggil setelah ukuran huruf atau panggung berubah. */
  invalidate() { this.stale = true; }

  layout(camera: THREE.Camera, w: number, h: number, dt: number) {
    if (this.stale) {
      this.unit = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      for (const l of this.live.values()) { l.w = l.box.offsetWidth; l.h = l.box.offsetHeight; }
      this.stale = false;
    }
    if ((this.age -= dt) <= 0) { this.age = 0.4; this.measure(); }
    const list = [...this.live.values()], base = this.unit * 2.1, gap = this.unit * 0.3, pad = this.unit * 0.4;
    const edge = w - this.right, roof = this.top + pad;
    for (const l of list) {
      const p = typeof l.spec.at === 'function' ? l.spec.at() : l.spec.at;
      this.v.copy(p).project(camera);
      l.x = (this.v.x * 0.5 + 0.5) * w; l.y = (-this.v.y * 0.5 + 0.5) * h;
      const show = this.v.z < 1 && this.v.z > -1 && l.x > -20 && l.x < edge + 20 && l.y > this.top && l.y < h + 10
        && !this.covers.some(([x0, y0, x1, y1]) => l.x > x0 && l.x < x1 && l.y > y0 && l.y < y1);
      if (show !== l.shown) { l.shown = show; l.box.style.visibility = l.pin.style.visibility = show ? '' : 'hidden'; }
    }
    const placed: Box[] = this.covers.slice();
    list.sort((p, q) => (p.spec.order ?? 5) - (q.spec.order ?? 5) || q.y - p.y);
    for (const l of list) {
      if (!l.shown) continue;
      const home = Math.max(pad, Math.min(edge - l.w - pad, l.x - l.w / 2));
      const hits = (x: number, y: number) => placed.some(([x0, y0, x1, y1]) => x < x1 + gap && x + l.w > x0 - gap && y < y1 + gap && y + l.h > y0 - gap);
      const low = Math.max(this.unit * 0.6, Math.min(l.spec.tone === 'wire' ? base * 0.7 : base, l.y - l.h - roof));
      let left = home, lift = low, fits = !hits(home, l.y - low - l.h);
      if (!fits) {
        // Terhalang: coba naik ke atas penghalang atau geser ke sampingnya (garis penunjuk boleh miring), pilih yang terdekat.
        const reach = l.w * 0.5 + this.unit * 9, xs = [home], ups = [low];
        for (const [x0, y0, x1] of placed) {
          const p = x0 - gap - l.w - 0.5, q = x1 + gap + 0.5, up = l.y - y0 + gap + 0.5;
          if (home - p <= reach && p >= pad && p < home) xs.push(p);
          if (q - home <= reach && q + l.w <= edge - pad && q > home) xs.push(q);
          if (up > low && l.y - up - l.h >= roof) ups.push(up);
        }
        let best = Infinity;
        for (const up of ups) for (const x of xs) {
          const same = Math.abs(x - home - l.goX) < 6 && Math.abs(up - l.goUp) < 6; // tetap di tempat lama lebih disukai, supaya tidak meloncat-loncat
          const cost = Math.abs(x - home) * 1.6 + (up - low) - (same ? this.unit * 1.2 : 0);
          if (cost < best && !hits(x, l.y - up - l.h)) { best = cost; left = x; lift = up; fits = true; }
        }
      }
      l.goX = left - home; l.goUp = lift;
      l.vis += ((fits ? 1 : 0) - l.vis) * (1 - Math.exp(-9 * dt));
      const seen = l.vis > 0.98 ? 1 : l.vis < 0.02 ? 0 : l.vis;
      l.box.style.opacity = seen === 1 ? '' : seen.toFixed(2); l.box.style.pointerEvents = fits ? '' : 'none';
      l.pin.style.display = seen > 0.5 ? '' : 'none';
      if (fits) {
        const ease = Math.exp(-11 * dt);
        l.lift = l.lift === 0 ? lift : lift + (l.lift - lift) * ease;
        l.slide = (left - home) + (l.slide - (left - home)) * ease;
        placed.push([left, l.y - lift - l.h, left + l.w, l.y - lift]);
      }
      const x = home + l.slide, foot = l.y - l.lift;
      l.box.style.transform = `translate(${x.toFixed(1)}px, ${(foot - l.h).toFixed(1)}px)`;
      const from = Math.max(x + pad * 1.4, Math.min(x + l.w - pad * 1.4, l.x)), dx = l.x - from;
      l.pin.style.transform = `translate(${from.toFixed(1)}px, ${foot.toFixed(1)}px) rotate(${Math.atan2(-dx, l.lift).toFixed(4)}rad) scaleY(${Math.max(1, Math.hypot(dx, l.lift)).toFixed(1)})`;
    }
  }
  private measure() {
    const o = this.host.getBoundingClientRect();
    this.covers = [...document.querySelectorAll('[data-cover]')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0 && r.bottom > o.top && r.top < o.bottom).map((r): Box => [r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]);
  }
  clear() { this.sync([]); }
}
