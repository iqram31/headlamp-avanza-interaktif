// node tools/check-tv.mjs : pastikan hasil build tidak memakai sintaks atau fitur CSS yang belum dikenal peramban TV lama (Chromium 68).
import { readFileSync, readdirSync } from 'node:fs';
import { parseAst } from 'vite';
const dir = new URL('../dist/assets/', import.meta.url), bad = new Map(), uses = new Map();
const add = (m, k, f) => m.set(k, (m.get(k) ?? new Set()).add(f));
const API = ['at', 'flat', 'flatMap', 'replaceAll', 'matchAll', 'fromEntries', 'hasOwn', 'allSettled', 'any', 'findLast', 'findLastIndex', 'toSorted', 'toReversed', 'toSpliced', 'replaceChildren', 'groupBy', 'withResolvers', 'isWellFormed'];
const GLOBAL = ['globalThis', 'structuredClone', 'queueMicrotask', 'WeakRef', 'FinalizationRegistry', 'AggregateError', 'reportError', 'OffscreenCanvas'];
for (const f of readdirSync(dir)) {
  const src = readFileSync(new URL(f, dir), 'utf8');
  if (f.endsWith('.js')) {
    const walk = (n) => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { n.forEach(walk); return; }
      const t = n.type;
      if (t === 'ChainExpression') add(bad, 'optional chaining ?.', f);
      if (t === 'LogicalExpression' && n.operator === '??') add(bad, '??', f);
      if (t === 'AssignmentExpression' && /\?\?=|\|\|=|&&=/.test(n.operator)) add(bad, n.operator, f);
      if (t === 'PropertyDefinition') add(bad, 'class field', f);
      if (t === 'PrivateIdentifier') add(bad, '#private', f);
      if (t === 'StaticBlock') add(bad, 'static block', f);
      if (t === 'ExportAllDeclaration' && n.exported) add(bad, 'export * as', f);
      if (t === 'Literal' && typeof n.value === 'number' && /_/.test(n.raw ?? '')) add(bad, 'numeric separator', f);
      if (t === 'MemberExpression' && !n.computed && API.includes(n.property.name)) add(uses, `.${n.property.name}`, f);
      if (t === 'Identifier' && GLOBAL.includes(n.name)) add(uses, n.name, f);
      for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') walk(n[k]);
    };
    walk(parseAst(src).body);
  } else if (f.endsWith('.css')) for (const [k, re] of [['inset', /[;{]inset:/], ['min()/max()/clamp()', /:[^;}]*\b(min|max|clamp)\(/], [':focus-visible', /:focus-visible/], [':is()/:where()', /:(is|where)\(/], ['aspect-ratio', /aspect-ratio:/], ['color-mix', /color-mix\(/], ['dvh/svh', /\d(d|s)vh/]]) if (re.test(src)) add(bad, `css ${k}`, f);
}
const show = (m) => [...m].map(([k, s]) => `  ${k}: ${[...s].join(', ')}`).join('\n') || '  tidak ada';
console.log(`Sintaks yang belum dikenal Chromium 68:\n${show(bad)}\nFungsi baru yang dipakai (harus ada pelengkapnya di index.html):\n${show(uses)}`);
