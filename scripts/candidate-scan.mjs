/**
 * Scannt Layout-Kandidaten einer KAB-Seite: Fill + harte A2/A3-Checks.
 * Nutzt die Dev-Route /kabs-candidate/<slug>/?mode=<mode>.
 *
 * node scripts/candidate-scan.mjs <slug> [--dim] [--modes a,b,c]
 */
import { launch, openPage, evaluate } from './cdp.mjs';
import { readdirSync } from 'node:fs';
import { selectCandidateModes, patternForMode, NEW_SPECIAL_REQUIRED } from './layout-patterns.mjs';

const slug = process.argv[2];
const dim = process.argv.includes('--dim');
const modeArg = process.argv.indexOf('--modes');
let imageCount = 0;
try {
  imageCount = new Set(
    readdirSync(`src/assets/${slug.replace(/-dim$/, '')}`)
      .map((f) => f.match(/^(\d+)/)?.[1])
      .filter(Boolean)
  ).size;
} catch {}
const modes = modeArg > -1
  ? process.argv[modeArg + 1].split(',')
  : selectCandidateModes({ images: imageCount });

const base = `http://localhost:4321/ep_website/kabs/${encodeURIComponent(slug)}/`;
const cand = (m) => `http://localhost:4321/ep_website/kabs-candidate/${encodeURIComponent(slug)}/${encodeURIComponent(m)}/`;

const measure = () => {
  const root = document.querySelector('.wc');
  if (!root) return { error: 'kein .wc' };
  const rr = root.getBoundingClientRect();
  const imgs = [...root.querySelectorAll('.wc-fig img')]
    .map((i) => i.getBoundingClientRect()).filter((x) => x.width > 1 && x.height > 1);
  const boxes = [...root.querySelectorAll('.wc-meta, .wc-body')]
    .map((e) => ({ cls: e.className, r: e.getBoundingClientRect() }))
    .filter((x) => x.r.width > 1 && x.r.height > 1);
  const edge = (v, arr) => arr.some((x) => Math.abs(x - v) <= 3);
  const xs = [...new Set([rr.left, rr.right, ...imgs.flatMap((x) => [x.left, x.right])])];
  const bad = [];
  for (const b of boxes) {
    if (!edge(b.r.left, xs)) bad.push(`${b.cls}: links`);
    if (!edge(b.r.right, xs)) bad.push(`${b.cls}: rechts`);
    const sameRow = imgs.filter((x) => Math.min(b.r.bottom, x.bottom) - Math.max(b.r.top, x.top) > 1);
    if (sameRow.length) {
      const ys = sameRow.flatMap((x) => [x.top, x.bottom]);
      if (!edge(b.r.top, ys)) bad.push(`${b.cls}: oben`);
      if (!edge(b.r.bottom, ys)) bad.push(`${b.cls}: unten`);
    }
  }
  const meta = boxes.find((b) => b.cls.includes('wc-meta'));
  const body = boxes.find((b) => b.cls.includes('wc-body'));
  if (meta && body) {
    const vy = Math.min(meta.r.bottom, body.r.bottom) - Math.max(meta.r.top, body.r.top);
    if (vy > 1) {
      if (Math.abs(meta.r.top - body.r.top) > 3) bad.push('Meta/Body oben');
      if (Math.abs(meta.r.bottom - body.r.bottom) > 3) bad.push('Meta/Body unten');
    }
  }
  const hero = imgs[0];
  const maxRest = imgs.slice(1).reduce((m, x) => Math.max(m, x.width * x.height), 0);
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
    fill: +fill.toFixed(4),
    images: imgs.length,
    hero: maxRest ? +(hero.width * hero.height / maxRest).toFixed(2) : null,
    tooHigh: imgs.filter((x) => x.height > 953.5).length,
    hscroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    flush: [...new Set(bad)],
  };
};

const { proc, ws } = await launch();
const rows = [];
try {
  const urls = [['base', base], ...modes.map((m) => [m, cand(m)])];
  for (const [mode, url] of urls) {
    await openPage(ws, url, 1920, 953);
    const r = await evaluate(ws, `(${measure.toString()})()`);
    const bad = [];
    if (r.error) bad.push(r.error);
    else {
      if (r.hscroll > 0) bad.push(`hscroll ${r.hscroll}`);
      if (r.tooHigh) bad.push(`${r.tooHigh} >100svh`);
      if (r.hero != null && r.hero < 1.3) bad.push(`hero ${r.hero}`);
      if (r.fill < 0.70) bad.push(`fill ${r.fill}`);
      if (r.flush.length) bad.push(...r.flush);
    }
    rows.push({ mode, pattern: patternForMode(mode)?.id ?? 'CUSTOM', ...r, bad });
  }
} finally {
  ws.close();
  proc.kill();
  await new Promise((r) => setTimeout(r, 300));
}

const ok = rows.filter((r) => !r.bad.length).sort((a, b) => b.fill - a.fill);
for (const r of rows) {
  const flag = r.bad.length ? 'FAIL' : 'PASS';
  console.log(`${flag}  ${String(r.mode).padEnd(12)} ${String(r.pattern).padEnd(4)} fill ${String(r.fill ?? '—').padEnd(7)} imgs ${r.images ?? '—'} hero ${r.hero ?? '—'} ${r.bad.join(' | ')}`);
}
console.log(`\n${slug}${dim ? ' (B)' : ' (A)'}: ${ok.length} gueltig; best ${ok[0]?.mode ?? '—'} ${ok[0]?.fill ?? '—'}`);
if (!ok.length) console.log(NEW_SPECIAL_REQUIRED);
