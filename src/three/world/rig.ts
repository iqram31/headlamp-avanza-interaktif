/** Kamera: perpindahan halus antar sudut pandang, menyesuaikan rasio layar dan panel yang menutupi panggung. */
import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/** Bagian panggung yang tertutup panel (0..1 dari lebar/tinggi). */
export interface Inset { left: number; right: number; top: number; bottom: number }
export const NO_INSET: Inset = { left: 0, right: 0, top: 0, bottom: 0 };

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export class Rig {
  private readonly from = new THREE.Spherical();
  private readonly to = new THREE.Spherical();
  private readonly aimFrom = new THREE.Vector3();
  private readonly aimTo = new THREE.Vector3();
  private readonly s = new THREE.Spherical();
  private readonly v = new THREE.Vector3();
  private t = 1; private span = 1; private arc = 0;
  private inset: Inset = { ...NO_INSET };
  private shift: Inset = { ...NO_INSET };
  private shownKey = '';
  private readonly glide = [0, 0, 0];
  /** Putaran pelan saat didiamkan. */
  drift = false;

  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  constructor(camera: THREE.PerspectiveCamera, controls: OrbitControls) { this.camera = camera; this.controls = controls; }

  get moving() { return this.t < 1; }

  /** Terbang ke sudut pandang baru. `quick` untuk langsung pindah tanpa animasi. */
  go(eye: THREE.Vector3, aim: THREE.Vector3, opt: { quick?: boolean; span?: number } = {}) {
    this.aimFrom.copy(this.controls.target); this.aimTo.copy(aim);
    this.from.setFromVector3(this.v.copy(this.camera.position).sub(this.aimFrom));
    this.to.setFromVector3(this.v.copy(eye).sub(aim));
    let d = this.to.theta - this.from.theta;
    d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
    this.to.theta = this.from.theta + d;
    // menjauh sedikit di tengah jalan supaya tidak menembus bodi
    const travel = Math.abs(d) + this.aimFrom.distanceTo(aim) * 0.6;
    this.arc = Math.min(1.1, travel * 0.36);
    this.span = opt.span ?? THREE.MathUtils.clamp(0.75 + travel * 0.42, 0.8, 2.1);
    this.t = opt.quick ? 1 : 0;
    if (opt.quick) { this.camera.position.copy(eye); this.controls.target.copy(aim); this.controls.update(); }
  }
  /** Dipanggil saat pengguna memegang kamera sendiri. */
  release() { this.t = 1; }

  setInset(i: Inset) { this.inset = i; }

  /** Putar atau dekatkan dari tombol remote/papan ketik. */
  nudge(dTheta: number, dPhi: number, zoom: number) {
    this.release();
    const c = this.controls;
    this.s.setFromVector3(this.v.copy(this.camera.position).sub(c.target));
    this.s.theta += dTheta;
    this.s.phi = THREE.MathUtils.clamp(this.s.phi + dPhi, c.minPolarAngle, c.maxPolarAngle);
    this.s.radius = THREE.MathUtils.clamp(this.s.radius * zoom, c.minDistance, c.maxDistance);
    this.camera.position.setFromSpherical(this.s).add(c.target);
  }

  /** Seperti nudge, tetapi gerakannya meluncur halus (untuk tombol remote yang ditekan berulang). */
  push(dTheta: number, dPhi: number, zoom: number) { this.release(); this.glide[0] += dTheta; this.glide[1] += dPhi; this.glide[2] += Math.log(zoom); }

  /** Ikuti subjek yang bergeser atau membesar, misalnya saat komponen diurai. */
  carry(shift: THREE.Vector3, scale: number) {
    const c = this.controls;
    this.camera.position.sub(c.target).multiplyScalar(scale);
    c.target.add(shift); this.camera.position.add(c.target);
    this.aimFrom.add(shift); this.aimTo.add(shift); this.from.radius *= scale; this.to.radius *= scale;
  }

  update(dt: number, w: number, h: number) {
    if (this.t < 1) {
      this.t = Math.min(1, this.t + dt / this.span);
      const k = ease(this.t), bump = Math.sin(Math.PI * this.t) * this.arc;
      this.controls.target.lerpVectors(this.aimFrom, this.aimTo, k);
      this.s.set(THREE.MathUtils.lerp(this.from.radius, this.to.radius, k) + bump, THREE.MathUtils.lerp(this.from.phi, this.to.phi, k) - bump * 0.1, THREE.MathUtils.lerp(this.from.theta, this.to.theta, k));
      this.s.phi = Math.max(0.12, this.s.phi);
      this.camera.position.setFromSpherical(this.s).add(this.controls.target);
      this.camera.lookAt(this.controls.target);
    } else {
      const g = this.glide;
      if (Math.abs(g[0]) + Math.abs(g[1]) + Math.abs(g[2]) > 1e-4) { const k = 1 - Math.exp(-9 * dt); this.nudge(g[0] * k, g[1] * k, Math.exp(g[2] * k)); for (let i = 0; i < 3; i++) g[i] *= 1 - k; }
      if (this.drift) this.nudge(dt * 0.07, 0, 1);
      this.controls.update();
    }
    const a = 1 - Math.exp(-6 * dt);
    for (const k of ['left', 'right', 'top', 'bottom'] as const) this.shift[k] += (this.inset[k] - this.shift[k]) * a;
    const x = Math.round(((this.shift.right - this.shift.left) / 2) * w), y = Math.round(((this.shift.bottom - this.shift.top) / 2) * h);
    const key = `${w}x${h}:${x},${y}`;
    if (key !== this.shownKey) { this.shownKey = key; if (x || y) this.camera.setViewOffset(w, h, x, y, w, h); else this.camera.clearViewOffset(); }
  }

  /** Faktor mundur supaya subjek tetap utuh pada layar tegak atau panggung yang tertutup panel. */
  static fit(w: number, h: number, i: Inset): number {
    const free = Math.max(0.35, 1 - i.left - i.right), tall = Math.max(0.35, 1 - i.top - i.bottom);
    const aspect = (w * free) / Math.max(1, h * tall);
    return (aspect < 1.45 ? Math.min(2.5, Math.pow(1.45 / aspect, 0.86)) : 1) * Math.pow(1 / tall, 0.7);
  }
}
