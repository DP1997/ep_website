/**
 * KAB A2/A3-Gate: prueft gerenderte Werkseiten gegen die harten Regeln
 * aus Contract §18/§20. Kein Ersatz fuer die visuelle Abnahme, aber ein
 * harter Filter vor jeder Dichtemessung.
 *
 * node scripts/kab-audit.mjs [--dir kabs|kabp] [--only slug1,slug2] [--json]
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { launch, openPage, evaluate } from './cdp.mjs';
import { patternForMode } from './layout-patterns.mjs';

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : def;
};
const DIR = arg('dir', 'kabs');
const ONLY = new Set((arg('only', '') || '').split(',').filter(Boolean));
const VIEW = [1920, 953];

function mdFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    return d.isDirectory() ? mdFiles(p) : d.name.endsWith('.md') ? [p] : [];
  });
}
function meta(file) {
  const text = readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const fm = m ? m[1] : '';
  const one = (key) => {
    const r = fm.match(new RegExp(`^${key}:\\s*['"]?([^'"\\r\\n]+)`, 'm'));
    return r ? r[1].trim() : null;
  };
  const list = fm.match(/^exclude_images:\s*\[([^\]]*)\]/m);
  return {
    dir: one('image_dir'),
    exclude: list ? list[1].split(',').map((s) => Number(s.trim())).filter(Number.isFinite) : [],
    dim: /^dim:\s*true/m.test(fm),
    mode: one('dim_layout') ?? one('layout_mode') ?? 'base',
  };
}
function expectedCount(imageDir, exclude) {
  if (!imageDir) return null;
  try {
    const idx = new Set();
    for (const f of readdirSync(join('src', 'assets', imageDir))) {
      const m = f.match(/^(\d+)(?:-(?:16x|4x))?\.jpe?g$/i);
      if (m) idx.add(Number(m[1]));
    }
    for (const n of exclude) idx.delete(n);
    return idx.size;
  } catch {
    return null;
  }
}

const files = mdFiles(join('src', 'content', 'works', DIR)).filter((f) => {
  const slug = basename(f, '.md');
  return ONLY.size === 0 || ONLY.has(slug);
});

const { proc, ws } = await launch();
const rows = [];
try {
  for (const file of files) {
    const slug = basename(file, '.md');
    const fm = meta(file);
    const want = expectedCount(fm.dir, fm.exclude);
    const url = `http://localhost:4321/ep_website/${DIR}/${encodeURIComponent(slug)}/`;
    await openPage(ws, url, VIEW[0], VIEW[1]);
    const r = await evaluate(ws, `(() => {
      const root = document.querySelector('.wc');
      if (!root) return { error: 'kein .wc' };
      const rr = root.getBoundingClientRect();
      const imgs = [...root.querySelectorAll('.wc-fig img')]
        .map((i) => i.getBoundingClientRect())
        .filter((x) => x.width > 1 && x.height > 1);
      const boxes = [...root.querySelectorAll('.wc-meta, .wc-body')]
        .map((e) => ({ cls: e.className, r: e.getBoundingClientRect() }))
        .filter((x) => x.r.width > 1 && x.r.height > 1);
      const edge = (v, arr) => arr.some((x) => Math.abs(x - v) <= 3);
      const xs = [...new Set([rr.left, rr.right, ...imgs.flatMap((x) => [x.left, x.right])])];
      const overlaps = [];
      for (let i = 0; i < imgs.length; i++) for (let j = i + 1; j < imgs.length; j++) {
        const a = imgs[i], b = imgs[j];
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (w > 1 && h > 1) overlaps.push([i, j, Math.round(w * h)]);
      }
      const bad = [];
      for (const b of boxes) {
        if (!edge(b.r.left, xs)) bad.push(b.cls + ': links nicht am Raster');
        if (!edge(b.r.right, xs)) bad.push(b.cls + ': rechts nicht am Raster');
        const sameRow = imgs.filter((x) => {
          const h = Math.min(b.r.bottom, x.bottom) - Math.max(b.r.top, x.top);
          return h > 1;
        });
        if (sameRow.length) {
          const ys = sameRow.flatMap((x) => [x.top, x.bottom]);
          if (!edge(b.r.top, ys)) bad.push(b.cls + ': Oberkante nicht an Bildzeile');
          if (!edge(b.r.bottom, ys)) bad.push(b.cls + ': Unterkante nicht an Bildzeile');
        }
      }
      const meta = boxes.find((x) => x.cls.includes('wc-meta'));
      const body = boxes.find((x) => x.cls.includes('wc-body'));
      if (meta && body) {
        const vy = Math.min(meta.r.bottom, body.r.bottom) - Math.max(meta.r.top, body.r.top);
        if (vy > 1) {
          if (Math.abs(meta.r.top - body.r.top) > 3) bad.push('Meta/Body: Oberkanten nicht bündig');
          if (Math.abs(meta.r.bottom - body.r.bottom) > 3) bad.push('Meta/Body: Unterkanten nicht bündig');
        }
        const partial = body.r.width > 1 && body.r.left > rr.left + 3 && body.r.right < rr.right - 3 &&
          imgs.some((x) => Math.abs(x.left - body.r.left) <= 3) &&
          imgs.some((x) => Math.abs(x.right - body.r.right) <= 3) &&
          !(body.r.left <= rr.left + 3 && body.r.right >= rr.right - 3);
        if (partial) bad.push('Body: Teilspan über mehrere Bildspalten');
      }
      const hero = imgs[0];
      const rest = imgs.slice(1);
      const heroArea = hero ? hero.width * hero.height : 0;
      const maxRest = rest.reduce((m, x) => Math.max(m, x.width * x.height), 0);
      const heroRatio = maxRest ? heroArea / maxRest : null;
      const tooHigh = imgs.filter((x) => x.height > 953.5).length;
      const header = document.querySelector('.site-head');
      const headerRect = header ? header.getBoundingClientRect() : null;
      const h0Header = headerRect ? headerRect.bottom <= window.innerHeight + 1 : false;
      const h0Hero = hero ? hero.bottom <= window.innerHeight + 1 : false;
      const h0 = h0Header && h0Hero;
      const cr = meta && body ? {
        l: Math.min(meta.r.left, body.r.left),
        r: Math.max(meta.r.right, body.r.right),
        t: Math.min(meta.r.top, body.r.top),
        b: Math.max(meta.r.bottom, body.r.bottom),
      } : (meta ? meta.r : body ? body.r : null);
      const tol = 6;
      const copyBelow = cr ? cr.t >= hero.bottom - tol : false;
      const copyRight = cr ? cr.l >= hero.right - tol : false;
      const allRight = rest.length > 0 && rest.every((x) => x.left >= hero.right - tol);
      const allBelow = rest.length > 0 && rest.every((x) => x.top >= hero.bottom - tol);
      const family = copyBelow && (rest.length === 0 || rest.every((x) => x.top >= cr.b - tol)) && !allRight
        ? 'K1'
        : allRight && copyBelow && !copyRight
          ? 'K2'
          : copyRight && (rest.length === 0 || allBelow)
            ? 'K3'
            : 'CUSTOM';
      const all = [...imgs, ...boxes.map((b) => b.r)];
      const bb = all.reduce((a, x) => ({
        l: Math.min(a.l, x.left), t: Math.min(a.t, x.top),
        r: Math.max(a.r, x.right), b: Math.max(a.b, x.bottom),
      }), { l: 1e9, t: 1e9, r: -1e9, b: -1e9 });
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const rects = []; let node;
      while ((node = walker.nextNode())) {
        if (!node.textContent.trim()) continue;
        const p = node.parentElement;
        if (!p || p.closest('svg')) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const q of range.getClientRects()) if (q.width > 1 && q.height > 1) rects.push(q);
      }
      const ink = imgs.reduce((s, x) => s + x.width * x.height, 0) +
        rects.reduce((s, x) => s + x.width * x.height, 0);
      const fill = ink / ((bb.r - bb.l) * (bb.b - bb.t));
      return {
        images: imgs.length,
        tooHigh,
        overlaps,
        hscroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        heroRatio: heroRatio == null ? null : +heroRatio.toFixed(2),
        fill: +fill.toFixed(4),
        flushErrors: [...new Set(bad)],
        h0,
        heroBottom: hero ? +hero.bottom.toFixed(0) : null,
        viewportHeight: window.innerHeight,
        family,
      };
    })()`);
    const errors = [];
    if (r.error) errors.push(r.error);
    else {
      if (r.hscroll > 0) errors.push(`H-Scroll ${r.hscroll}px`);
      if (r.overlaps.length) errors.push(`${r.overlaps.length} Bild-Overlaps`);
      if (r.tooHigh) errors.push(`${r.tooHigh} Bild(er) > 100svh`);
      if (!r.h0) errors.push(`H0: Hero/Titel nicht im Viewport (${r.heroBottom}/${r.viewportHeight})`);
      if (r.flushErrors.length) errors.push(...r.flushErrors);
      if (want != null && r.images !== want) errors.push(`Bilder ${r.images}/${want}`);
    }
    const pattern = fm.mode === 'base' ? (r.family ?? 'CUSTOM') : (patternForMode(fm.mode)?.id ?? 'CUSTOM');
    rows.push({ slug, mode: fm.mode, pattern, dim: fm.dim, ...r, errors });
  }
} finally {
  ws.close();
  proc.kill();
  await new Promise((r) => setTimeout(r, 300));
}

for (const x of rows) {
  if (x.error) console.log(`FAIL  ${x.slug.padEnd(22)} ${x.error}`);
  else if (x.errors.length) console.log(`FAIL  ${x.slug.padEnd(22)} ${x.errors.join(' | ')}`);
  else console.log(`PASS  ${x.slug.padEnd(22)} ${String(x.pattern).padEnd(6)} fill ${x.fill.toFixed(3)} hero ${x.heroRatio ?? '—'}`);
}
const fail = rows.filter((x) => x.errors.length).length;
console.log(`\nKAB-Audit ${DIR}: ${rows.length - fail} pass, ${fail} fail`);
if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 1));
if (fail) process.exit(1);
