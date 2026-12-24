/**
 * Cahaya lampu: berkas di udara, lantai, dan dinding uji memakai satu pola sorot yang sama.
 * Pola LO punya batas gelap-terang yang naik di sisi kiri (lalu lintas jalur kiri seperti di Indonesia);
 * pola HI memusat dan mendatar; lampu kabut rendah, lebar, pendek, dan terpotong rata. Bentuknya ilustrasi, bukan hasil ukur fotometri.
 */
import * as THREE from 'three';
import { LAMP } from '../layout';
import { HALOGEN } from './fog';

/** x = LO kiri, y = HI kiri, z = LO kanan, w = HI kanan (0..1). */
export type LampPower = THREE.Vector4;

const PATTERN = /* glsl */ `
  uniform vec4 uPower;
  const vec3 LAMP_L = vec3(${LAMP.lo.map((v) => v.toFixed(4)).join(', ')});
  const vec3 LAMP_R = vec3(${[-LAMP.lo[0], LAMP.lo[1], LAMP.lo[2]].map((v) => v.toFixed(4)).join(', ')});
  float cutLine(float h) { return -0.013 + clamp(h, 0.0, 0.2) * 0.268; }
  float lowBeam(float h, float v) {
    float c = cutLine(h), below = c - v;
    float edge = smoothstep(-0.006, 0.016, below);
    float body = exp(-h * h / 0.17) * exp(-max(below, 0.0) / 0.15);
    float spot = exp(-pow((h - 0.03) / 0.16, 2.0)) * exp(-pow((below - 0.022) / 0.04, 2.0));
    return edge * (body * 0.85 + spot * 1.1) + 0.012 * exp(-h * h / 0.25 - v * v / 0.06);
  }
  float highBeam(float h, float v) {
    float core = exp(-h * h / 0.012 - v * v / 0.0035);
    float wide = exp(-h * h / 0.075 - pow(v - 0.004, 2.0) / 0.016);
    return core * 2.4 + wide * 0.9;
  }
  /** Intensitas ke arah d (dari lampu), lo/hi = daya. */
  float beam(vec3 d, float lo, float hi) {
    if (d.z <= 0.02) return 0.0;
    float h = d.x / d.z, v = d.y / d.z;
    return lo * lowBeam(h, v) + hi * highBeam(h, v);
  }
  uniform float uFog; uniform vec3 uFogAt;
  #define FOG_RIGHT vec3(-uFogAt.x, uFogAt.yz)
  /** Lampu kabut ke arah d: terpotong rata sedikit di bawah garis datar supaya kabut di depan mata tidak ikut terang. */
  float fogBeam(vec3 d) {
    if (d.z <= 0.02) return 0.0;
    float h = d.x / d.z, below = -0.028 - d.y / d.z;
    return smoothstep(-0.004, 0.02, below) * exp(-pow(abs(h) / 0.9, 2.4)) * (0.95 * exp(-max(below, 0.0) / 0.11) + 0.3 * exp(-max(below, 0.0) / 0.34));
  }
`;
const TONE = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

/** Jarak dinding uji dari as roda depan. */
export const WALL_Z = 6.2;
const HAZE_FAR = 9.5;
const LED_WHITE = 'vec3(0.86, 0.93, 1.0)';
const WARM = `vec3(${HALOGEN.toArray().map((v) => v.toFixed(3)).join(', ')})`;

export class LightField {
  readonly root = new THREE.Group();
  readonly power: LampPower = new THREE.Vector4();
  /** Kecerahan lampu kabut 0..1. */
  readonly fog = { value: 0 };
  readonly floor: THREE.Mesh;
  private readonly haze: THREE.Mesh;
  private readonly hazeMat: THREE.ShaderMaterial;
  private readonly wall: THREE.Mesh;
  private readonly wallMat: THREE.ShaderMaterial;
  private readonly floorMat: THREE.ShaderMaterial;
  private readonly box = new THREE.Box3(new THREE.Vector3(-3.6, 0, 0.5), new THREE.Vector3(3.6, 2.3, HAZE_FAR));
  private readonly wallOn = { value: 0 };
  private readonly room = { value: 1 };

  /** `fogAt`: muka lensa lampu kabut kiri. */
  constructor(samples: number, mirror: boolean, fogAt: THREE.Vector3) {
    const shared = { uPower: { value: this.power }, uFog: this.fog, uFogAt: { value: fogAt }, uWall: this.wallOn, uRoom: this.room };
    const VS = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';

    /* Langit-langit studio yang menyatu dengan lantai */
    const dome = new THREE.Mesh(new THREE.SphereGeometry(42, 40, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: { uRoom: this.room },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uRoom; varying vec3 vD; void main(){ vec3 d = normalize(vD); float y = d.y;
        vec3 low = vec3(0.014, 0.020, 0.030), mid = vec3(0.022, 0.033, 0.050), top = vec3(0.005, 0.008, 0.014);
        vec3 c = mix(low, mid, smoothstep(-0.02, 0.14, y)); c = mix(c, top, smoothstep(0.12, 0.75, y));
        c += vec3(0.020, 0.031, 0.047) * exp(-pow(d.x * 1.2, 2.0) - pow((y - 0.18) * 4.2, 2.0)) * smoothstep(0.0, 0.12, y);
        gl_FragColor = vec4(c * uRoom, 1.0); ${TONE} }`,
    }));
    dome.renderOrder = -10;
    this.root.add(dome);

    /* Lantai: bayangan mobil, garis bantu, dan genangan cahaya lampu */
    this.floorMat = new THREE.ShaderMaterial({
      uniforms: { ...shared, uAlpha: { value: 1 } }, vertexShader: VS, transparent: mirror,
      fragmentShader: `${PATTERN} uniform float uRoom; uniform float uWall; uniform float uAlpha; varying vec3 vW;
        float soft(vec2 p, vec2 c, vec2 h, float s) { vec2 q = abs(p - c) - h; return smoothstep(s, -s, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0)); }
        float spot(vec2 p, vec2 c, vec2 r) { vec2 q = (p - c) / r; return exp(-dot(q, q)); }
        void main() {
          vec2 p = vW.xz; float r = length(p - vec2(0.0, -0.9));
          vec3 far = vec3(0.014, 0.020, 0.030), near = vec3(0.050, 0.064, 0.085);
          vec3 c = mix(near, far, smoothstep(1.2, 9.5, r));
          vec2 g = abs(fract(p * 1.0 + 0.5) - 0.5) / fwidth(p); float line = 1.0 - min(min(g.x, g.y), 1.0);
          c += vec3(0.020, 0.030, 0.044) * line * smoothstep(8.0, 1.5, r);
          float shade = 0.80 * soft(p, vec2(0.0, -1.42), vec2(0.60, 1.86), 0.42) + 0.30 * soft(p, vec2(0.0, -1.42), vec2(0.9, 2.2), 0.7);
          for (int k = 0; k < 4; k++) { vec2 t = vec2((k < 2) ? 0.71 : -0.71, (k == 0 || k == 2) ? 0.0 : -2.655); shade += 0.55 * spot(p, t, vec2(0.16, 0.24)); }
          c *= 1.0 - min(shade, 0.97);
          c *= uRoom;
          // lampu di lantai: hukum kuadrat jarak dan sudut datang
          float e = 0.0;
          vec3 dl = vW - LAMP_L, dr = vW - LAMP_R; float ql = dot(dl, dl), qr = dot(dr, dr);
          e += beam(dl, uPower.x, uPower.y) * (-dl.y / sqrt(ql)) / ql;
          e += beam(dr, uPower.z, uPower.w) * (-dr.y / sqrt(qr)) / qr;
          e *= smoothstep(0.62, 1.05, vW.z);
          if (uWall > 0.0) e *= mix(1.0, step(vW.z, ${WALL_Z.toFixed(2)}), uWall);
          c += ${LED_WHITE} * e * 15.0;
          if (uFog > 0.001) {
            vec3 fl = vW - uFogAt, fr = vW - FOG_RIGHT; float a = dot(fl, fl), b = dot(fr, fr);
            float w = fogBeam(fl) * (-fl.y / sqrt(a)) / a + fogBeam(fr) * (-fr.y / sqrt(b)) / b;
            if (uWall > 0.0) w *= mix(1.0, step(vW.z, ${WALL_Z.toFixed(2)}), uWall);
            c += ${WARM} * w * uFog * smoothstep(0.62, 1.05, vW.z) * 9.0;
          }
          c = mix(c, far * uRoom, smoothstep(8.0, 20.0, r));
          gl_FragColor = vec4(c, mix(1.0, uAlpha, smoothstep(5.5, 1.5, r)));
          ${TONE}
        }`,
    });
    this.floor = new THREE.Mesh(new THREE.CircleGeometry(40, 72).rotateX(-Math.PI / 2), this.floorMat);
    this.floor.renderOrder = -5;
    this.root.add(this.floor);

    /* Dinding uji pola sorot dengan garis H–V */
    this.wallMat = new THREE.ShaderMaterial({
      uniforms: shared, vertexShader: VS, transparent: true, side: THREE.DoubleSide,
      fragmentShader: `${PATTERN} uniform float uWall; uniform float uRoom; varying vec3 vW;
        float rule(float a, float w) { return 1.0 - smoothstep(w, w + fwidth(a) * 1.2, abs(a)); }
        void main() {
          vec3 c = vec3(0.055, 0.065, 0.080) * (0.35 + 0.65 * uRoom);
          vec3 dl = vW - LAMP_L, dr = vW - LAMP_R;
          float e = beam(dl, uPower.x, uPower.y) * dl.z / pow(dot(dl, dl), 1.5) + beam(dr, uPower.z, uPower.w) * dr.z / pow(dot(dr, dr), 1.5);
          c += ${LED_WHITE} * e * 7.5;
          if (uFog > 0.001) { vec3 fl = vW - uFogAt, fr = vW - FOG_RIGHT; c += ${WARM} * uFog * 6.0 * (fogBeam(fl) * fl.z / pow(dot(fl, fl), 1.5) + fogBeam(fr) * fr.z / pow(dot(fr, fr), 1.5)); }
          float h = vW.y - LAMP_L.y;
          vec2 g = abs(fract(vec2(vW.x, h) * 2.0 + 0.5) - 0.5) / (fwidth(vW.xy) * 2.0);
          float grid = 1.0 - min(min(g.x, g.y), 1.0);
          c += vec3(0.10, 0.16, 0.22) * grid * 0.35;
          float dash = step(0.5, fract(vW.x * 5.0));
          c = mix(c, vec3(1.0, 0.62, 0.12), rule(h, 0.006) * 0.85);
          c = mix(c, vec3(0.25, 0.75, 1.0), max(rule(vW.x - LAMP_L.x, 0.005), rule(vW.x - LAMP_R.x, 0.005)) * step(0.5, fract(vW.y * 6.0)) * 0.7);
          c = mix(c, vec3(1.0, 0.35, 0.3), rule(h + 0.013 * ${(WALL_Z - LAMP.lo[2]).toFixed(3)}, 0.004) * dash * 0.8);
          vec2 q = abs(vec2(vW.x, vW.y - 1.12)) - vec2(2.7, 1.06);
          float a = smoothstep(0.02, -0.02, max(q.x, q.y));
          gl_FragColor = vec4(c, a * uWall);
          ${TONE}
        }`,
    });
    this.wall = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.3).translate(0, 1.13, WALL_Z), this.wallMat);
    this.wall.renderOrder = 2;
    this.root.add(this.wall);

    /* Berkas cahaya di udara: hamburan tunggal dengan sampel sama-sudut, tanpa tekstur kedalaman */
    this.hazeMat = new THREE.ShaderMaterial({
      uniforms: { ...shared, uEnd: { value: HAZE_FAR }, uTime: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: VS,
      fragmentShader: `${PATTERN} uniform float uEnd; varying vec3 vW;
        const int N = ${samples}; const int M = ${Math.max(4, samples - 3)};
                float glow(vec3 ro, vec3 rd, float a, float b, vec3 lamp, float lo, float hi) {
          float tc = dot(lamp - ro, rd); float h = max(length(ro + rd * tc - lamp), 0.02);
          float ta = atan((a - tc) / h), tb = atan((b - tc) / h), s = 0.0;
          for (int k = 0; k < N; k++) {
            float t = tc + h * tan(mix(ta, tb, (float(k) + 0.5) / float(N)));
            vec3 d = ro + rd * t - lamp;
            s += beam(d, lo, hi) * smoothstep(uEnd, uEnd * 0.35, d.z) * smoothstep(0.02, 0.22, d.z);
          }
          return s * (tb - ta) / (h * float(N));
        }
        /** Sisakan bagian garis pandang dengan at + slope * t > 0. */
        bool clip(float at, float slope, inout float a, inout float b) {
          if (abs(slope) < 1e-5) return at > 0.0;
          if (slope > 0.0) a = max(a, -at / slope); else b = min(b, -at / slope);
          return b > a;
        }
        /** Hanya bagian yang terang yang dihitung, dan titiknya dirapatkan ke batas terang, jadi sedikit titik pun sudah halus. */
        float fogGlow(vec3 ro, vec3 rd, float a, float b, vec3 lamp) {
          vec3 o = ro - lamp; float cut = -rd.y - 0.024 * rd.z;
          if (!clip(o.z - 0.02, rd.z, a, b) || !clip(-o.y - 0.024 * o.z, cut, a, b)) return 0.0;
          float tc = dot(lamp - ro, rd); float h = max(length(ro + rd * tc - lamp), 0.02);
          float ta = atan((a - tc) / h), tb = atan((b - tc) / h), s = 0.0;
          float from = cut > 0.0 ? ta : tb, to = cut > 0.0 ? tb : ta;
          for (int k = 0; k < M; k++) {
            float u = (float(k) + 0.5) / float(M);
            vec3 p = ro + rd * (tc + h * tan(mix(from, to, u * u))), d = p - lamp;
            s += 2.0 * u * fogBeam(d) * (1.0 - smoothstep(uEnd * 0.16, uEnd * 0.72, d.z)) * smoothstep(0.02, 0.22, d.z) * (1.0 - smoothstep(2.2, 3.6, abs(p.x)));
          }
          return s * (tb - ta) / (h * float(M));
        }
        void main() {
          vec3 ro = cameraPosition, rd = normalize(vW - cameraPosition);
          vec3 lo = vec3(-3.6, 0.0, 0.5), hi = vec3(3.6, 2.3, uEnd);
          vec3 inv = 1.0 / rd, t0 = (lo - ro) * inv, t1 = (hi - ro) * inv;
          vec3 mn = min(t0, t1), mx = max(t0, t1);
          float a = max(max(mn.x, mn.y), max(mn.z, 0.0)), b = min(mx.x, min(mx.y, mx.z));
          if (b <= a) discard;
          float g = 0.0;
          if (uPower.x + uPower.y > 0.001) g += glow(ro, rd, a, b, LAMP_L, uPower.x, uPower.y);
          if (uPower.z + uPower.w > 0.001) g += glow(ro, rd, a, b, LAMP_R, uPower.z, uPower.w);
          vec3 c = ${LED_WHITE} * g * 0.062;
          if (uFog > 0.001) c += ${WARM} * uFog * 0.05 * (fogGlow(ro, rd, a, b, uFogAt) + fogGlow(ro, rd, a, b, FOG_RIGHT));
          gl_FragColor = vec4(c / (1.0 + 0.55 * c), 1.0);
          ${TONE}
        }`,
    });
    const size = this.box.getSize(new THREE.Vector3()), mid = this.box.getCenter(new THREE.Vector3());
    this.haze = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z).translate(mid.x, mid.y, mid.z), this.hazeMat);
    this.haze.renderOrder = 8;
    this.root.add(this.haze);
  }

  /** `mirror` 0..1: seberapa tembus lantai untuk pantulan. */
  update(camera: THREE.Camera, room: number, wall: number, mirror: number) {
    this.room.value = room;
    this.wallOn.value = wall;
    this.wall.visible = wall > 0.005;
    this.floorMat.uniforms.uAlpha.value = 1 - mirror;
    this.hazeMat.uniforms.uEnd.value = wall > 0.5 ? WALL_Z - 0.02 : HAZE_FAR;
    const p = this.power;
    this.haze.visible = p.x + p.y + p.z + p.w + this.fog.value > 0.002;
    const inside = this.box.containsPoint(camera.position);
    this.hazeMat.side = inside ? THREE.BackSide : THREE.FrontSide;
    this.hazeMat.depthTest = !inside;
  }
}
