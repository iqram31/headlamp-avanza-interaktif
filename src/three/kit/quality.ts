/** Tingkat kualitas gambar: dipilih otomatis menurut perangkat, bisa diubah pengguna. */
export type QualityName = 'hemat' | 'seimbang' | 'maksimal';
export type QualityPref = 'auto' | QualityName;
export interface Quality { name: QualityName; bloom: boolean; msaa: number; /** kerapatan piksel tertinggi */ dpr: number; /** jumlah piksel terendah dan tertinggi (juta): layar 4K tidak digambar penuh */ pixels: [number, number]; mirror: boolean; tube: [number, number]; aniso: number }

const TIERS: Record<QualityName, Quality> = {
  hemat: { name: 'hemat', bloom: false, msaa: 0, dpr: 1.5, pixels: [0.4, 1.5], mirror: false, tube: [0.024, 5], aniso: 2 },
  seimbang: { name: 'seimbang', bloom: true, msaa: 4, dpr: 2, pixels: [0.45, 2.4], mirror: false, tube: [0.015, 7], aniso: 4 },
  maksimal: { name: 'maksimal', bloom: true, msaa: 4, dpr: 2, pixels: [0.95, 4.2], mirror: true, tube: [0.011, 9], aniso: 8 },
};
export const QUALITY_LABEL: Record<QualityPref, string> = { auto: 'Otomatis', hemat: 'Hemat', seimbang: 'Seimbang', maksimal: 'Maksimal' };

/** Peramban TV: prosesornya terbatas dan biasanya tanpa tetikus. */
export const TV_AGENT = /smart-?tv|smarttv|tizen|web0s|webos|netcast|hbbtv|bravia|viera|vidaa|aquos|appletv|googletv|android tv|crkey|aft[a-z]{1,2}\b|tv bro|philipstv|roku|dtv\b|opera tv|; tv\)/i;
export const isTvAgent = (): boolean => TV_AGENT.test(navigator.userAgent);

export function resolveQuality(pref: QualityPref): Quality {
  if (pref !== 'auto') return TIERS[pref];
  if (isTvAgent()) return TIERS.hemat;
  const cores = navigator.hardwareConcurrency ?? 4, mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 4;
  const phone = window.matchMedia('(pointer: coarse)').matches && Math.min(window.innerWidth, window.innerHeight) < 820;
  if (cores <= 4 || mem <= 2) return TIERS.hemat;
  return phone ? TIERS.seimbang : TIERS.maksimal;
}

/** Kerapatan piksel terendah dan tertinggi untuk panggung seluas w x h. */
export function dprRange(q: Quality, w: number, h: number): [number, number] {
  const area = Math.max(1, w * h) / 1e6, max = Math.min(window.devicePixelRatio || 1, q.dpr, Math.sqrt(q.pixels[1] / area));
  return [Math.min(max, Math.sqrt(q.pixels[0] / area)), max];
}

/** Peramban lama atau tanpa akselerasi grafis: panggung diganti diagram 2D. */
export const hasWebGL2 = (() => {
  let ok: boolean | null = null;
  return () => {
    if (ok === null) {
      try { const gl = document.createElement('canvas').getContext('webgl2'); ok = !!gl; gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { ok = false; }
    }
    return ok;
  };
})();
