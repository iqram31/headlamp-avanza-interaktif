/**
 * Navigasi tombol panah untuk remote TV dan papan ketik.
 * Fokus berpindah menurut letak di layar, bukan urutan di dokumen. Tombol Kembali menutup lapisan teratas lebih dulu.
 */
import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

export type Dir = 'left' | 'right' | 'up' | 'down';
const ARROWS: Record<string, Dir> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Left: 'left', Right: 'right', Up: 'up', Down: 'down' };
const ARROW_CODES: Record<number, Dir> = { 37: 'left', 38: 'up', 39: 'right', 40: 'down' };
const BACK = new Set(['Escape', 'Backspace', 'GoBack', 'BrowserBack', 'XF86Back', 'Back']);
/** 461 = LG webOS, 10009 = Samsung Tizen, 166 = Android/Chrome. */
const BACK_CODES = new Set([461, 10009, 166]);
const CAN_FOCUS = 'button, a[href], input, select, summary, [tabindex="0"]';

type Box = { left: number; right: number; top: number; bottom: number };
type Focusable = HTMLElement | SVGElement;

const backs: (() => boolean | void)[] = [];
const captures: ((key: Dir | 'ok') => void)[] = [];
const memory = new WeakMap<Element, Focusable>();

function goBack(): boolean {
  for (let i = backs.length - 1; i >= 0; i--) if (backs[i]() !== false) return true;
  return false;
}

const clipOf = (el: Element): Element | null => { const p = el.parentElement?.closest('[data-scroll]'); return p ?? null; };
function reachable(el: Focusable, from: Element | null): boolean {
  if ((el as HTMLButtonElement).disabled || el.closest('[hidden], [aria-hidden="true"], .tags3d')) return false;
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return false;
  const clip = clipOf(el);
  if (clip && !(from && clip.contains(from))) { // terpotong di dalam wadah gulir lain
    const c = clip.getBoundingClientRect(), y = (r.top + r.bottom) / 2, x = (r.left + r.right) / 2;
    if (y < c.top || y > c.bottom || x < c.left || x > c.right) return false;
  }
  return getComputedStyle(el).visibility !== 'hidden';
}

const scope = (): Element => { const l = document.querySelectorAll('[data-layer]'); return l[l.length - 1] ?? document.body; };
const options = (root: Element, from: Element | null) => [...root.querySelectorAll<Focusable>(CAN_FOCUS)].filter((e) => reachable(e, from));

/** Jarak "terasa": sejajar lebih disukai daripada dekat tetapi menyerong. */
function cost(a: Box, b: Box, d: Dir): number {
  const flat = d === 'left' || d === 'right';
  const along = d === 'right' ? b.left - a.right : d === 'left' ? a.left - b.right : d === 'down' ? b.top - a.bottom : a.top - b.bottom;
  const mid = (r: Box, x: boolean) => (x ? (r.left + r.right) / 2 : (r.top + r.bottom) / 2);
  const step = (mid(b, flat) - mid(a, flat)) * (d === 'right' || d === 'down' ? 1 : -1);
  const room = flat ? Math.min(a.right - a.left, b.right - b.left) : Math.min(a.bottom - a.top, b.bottom - b.top);
  if (step <= 1 || along < -room * 0.5) return Infinity;
  const gap = flat ? Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom)) : Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right));
  return Math.max(0, along) + gap * 2.8 + Math.abs(mid(b, !flat) - mid(a, !flat)) * 0.22;
}

export function focusOn(el: Focusable | null | undefined) {
  if (!el) return;
  el.focus({ preventScroll: true });
  const g = el.closest('[data-group]');
  if (g) memory.set(g, el);
  const box = clipOf(el);
  if (box) { // gulir hanya wadahnya, bukan seluruh halaman
    const c = box.getBoundingClientRect(), r = el.getBoundingClientRect(), pad = c.height * 0.12;
    if (r.top < c.top + pad) box.scrollTop -= c.top + pad - r.top; else if (r.bottom > c.bottom - pad) box.scrollTop += Math.min(r.bottom - c.bottom + pad, r.top - c.top - pad);
    if (r.left < c.left) box.scrollLeft -= c.left - r.left + 24; else if (r.right > c.right) box.scrollLeft += r.right - c.right + 24;
  }
}

/** Fokus awal suatu lapisan: elemen yang ditandai, lalu pilihan aktif, lalu yang pertama. */
export function focusFirst(root: Element | null) {
  if (!root) return;
  const list = options(root, null);
  focusOn(list.find((e) => e.hasAttribute('data-start')) ?? list.find((e) => e.getAttribute('data-current') === 'true') ?? list[0]);
}

function move(d: Dir) {
  const root = scope(), now = document.activeElement as Focusable | null;
  if (!now || now === document.body || !root.contains(now)) { focusFirst(root); return; }
  // wadah bacaan: gulir dulu sampai habis, baru pindah
  if (now.hasAttribute('data-scroll') && (d === 'up' || d === 'down')) {
    const left = d === 'down' ? now.scrollHeight - now.clientHeight - now.scrollTop : now.scrollTop;
    if (left > 4) { now.scrollBy({ top: (d === 'down' ? 1 : -1) * Math.min(left, now.clientHeight * 0.45), behavior: 'smooth' }); return; }
  }
  const a = now.getBoundingClientRect(), list = options(root, now).filter((e) => e !== now && !e.contains(now) && !(now.hasAttribute('data-scroll') && now.contains(e) && d !== 'down'));
  let best: Focusable | null = null, low = Infinity;
  for (const e of list) { const c = cost(a, e.getBoundingClientRect(), d); if (c < low) { low = c; best = e; } }
  if (!best) return;
  // masuk ke kelompok lain: kembali ke pilihan yang aktif atau yang terakhir disinggahi
  const g = best.closest('[data-group]');
  if (g && !g.contains(now)) {
    const mine = g.querySelector<Focusable>('[data-current="true"]') ?? memory.get(g);
    if (mine && g.contains(mine) && reachable(mine, null)) best = mine;
  }
  focusOn(best);
}

const setInput = (kind: 'keys' | 'pointer') => { if (document.documentElement.dataset.input !== kind) document.documentElement.dataset.input = kind; };

/** Pasang sekali di akar tampilan TV. */
export function useRemote() {
  useEffect(() => {
    let guard = false; // satu entri riwayat supaya tombol Kembali pada TV tidak langsung menutup halaman
    const arm = () => { if (!guard) { guard = true; window.history.pushState({ tv: 1 }, ''); } };
    const down = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement && e.target.type !== 'range' && e.target.type !== 'checkbox';
      const d = ARROWS[e.key] ?? ARROW_CODES[e.keyCode];
      if (d || e.key === 'Enter' || e.key === 'Tab') setInput('keys');
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      arm();
      const hold = captures[captures.length - 1];
      if (hold && (d || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); hold(d ?? 'ok'); return; }
      if (d) { e.preventDefault(); move(d); return; }
      if ((BACK.has(e.key) || BACK_CODES.has(e.keyCode)) && !(typing && e.key === 'Backspace') && goBack()) { e.preventDefault(); e.stopPropagation(); }
    };
    const point = (e: PointerEvent) => { if (e.type === 'pointerdown' || Math.abs(e.movementX) + Math.abs(e.movementY) > 2) setInput('pointer'); };
    const tap = () => arm();
    const pop = () => { guard = false; if (goBack()) arm(); };
    window.addEventListener('keydown', down, true);
    window.addEventListener('pointermove', point); window.addEventListener('pointerdown', point); window.addEventListener('pointerup', tap);
    window.addEventListener('popstate', pop);
    return () => {
      window.removeEventListener('keydown', down, true);
      window.removeEventListener('pointermove', point); window.removeEventListener('pointerdown', point); window.removeEventListener('pointerup', tap);
      window.removeEventListener('popstate', pop);
      delete document.documentElement.dataset.input;
    };
  }, []);
}

/** Tombol Kembali: `fn` mengembalikan false bila tidak menanganinya. */
export function useBack(fn: () => boolean | void, on = true) {
  const now = useRef(fn); now.current = fn;
  useEffect(() => {
    if (!on) return;
    const f = () => now.current();
    backs.push(f);
    return () => { backs.splice(backs.indexOf(f), 1); };
  }, [on]);
}

/** Ambil alih tombol panah dan OK, misalnya untuk memutar kamera. */
export function useCapture(fn: (key: Dir | 'ok') => void, on: boolean) {
  const now = useRef(fn); now.current = fn;
  useEffect(() => {
    if (!on) return;
    const f = (k: Dir | 'ok') => now.current(k);
    captures.push(f);
    return () => { captures.splice(captures.indexOf(f), 1); };
  }, [on]);
}

/** Pindahkan fokus ke dalam `ref` saat `key` berubah, dan kembalikan ke tombol pembukanya saat ditutup. */
export function useFocusHome(ref: RefObject<HTMLElement | null>, key: unknown) {
  useEffect(() => {
    const from = document.activeElement as Focusable | null;
    focusFirst(ref.current);
    return () => { if (from && from.isConnected && from !== document.body) setTimeout(() => { if (!document.activeElement || document.activeElement === document.body) focusOn(from); }, 0); };
  }, [ref, key]);
}
