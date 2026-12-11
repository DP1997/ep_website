import type { ImageMetadata } from 'astro';
import { aspect as arOf, groupRows, heroSidePlan, villaDimFractions } from './work-rows';
import { getImage } from './work-images';

// Abgenommene Layouts: diese Seiten bleiben unverändert. (Siehe WorkBody-
// Kommentar; hier zentral, damit Einzelseite und Kombiseite dieselbe
// Layout-/Fit-Entscheidung treffen.)
const KEEP_LAYOUT = new Set([
  'schichtungen', 'maria', 'nimm', 'quell', 'glied', 'ernte', 'atem', 'lot',
  'säulen', 'bademaxx', 'bildungsspirale', 'platine', 'regenwald',
  'paragraph',
  'dornenkrone-dim', 'schwelle-dim', 'ecce_homo-dim', 'himmelspforten-dim',
  'himmelsband-dim', 'weite-dim', 'christophorus-dim',
  'scribere-dim', 'impuls-dim', 'gleiten-dim'
]);

const gapFrac = 0.015;

export interface WorkMetricsInput {
  frontmatter: any;
  heroImg: ImageMetadata | null;
  gallery: { img: ImageMetadata; index: number }[];
  slug?: string;
  /** ?layout_mode-Query (nur DEV-Layout-Vorschau). ComposeLayout: null. */
  layoutModeQuery?: string | null;
}

export interface WorkMetrics {
  dim: boolean;
  keep: boolean;
  heroAR: number;
  fitAR: number;
  C: number;
  galleryAR: number[];
  colsTemplate: string;
  heroSpan: number;
  copySpan: number;
  stackTemplate: string;
  stackSFrac: number;
  stackMFrac: number;
  dimBand: boolean;
  isAufbruch: boolean;
  isBademaxx: boolean;
  isSaeulen: boolean;
  tallImg: ImageMetadata | null;
}

// Layout-Kennzahlen und Bild-Fit-Wert eines Werks. Reine Funktion aus
// Frontmatter + Bildern; identisch zur früheren WorkLayout-Frontmatter-Logik.
// ComposeLayout nutzt dieselbe Funktion, um den gemeinsamen (kleinsten)
// fitAR mehrerer Abschnitte zu bestimmen und alle auf gleiche Blattbreite zu
// bringen.
export function computeWorkMetrics({
  frontmatter,
  heroImg,
  gallery,
  slug,
  layoutModeQuery = null,
}: WorkMetricsInput): WorkMetrics {
  const dim = frontmatter.dim === true;
  const keep = !frontmatter.layout_mode && KEEP_LAYOUT.has(`${slug ?? ''}${dim ? '-dim' : ''}`);
  const dir = frontmatter.image_dir;

  const C = gallery.length;
  const galleryAR = gallery.map((g) => arOf(g.img));
  const colsTemplate = galleryAR.map((a) => `${a}fr`).join(' ');
  const heroSpan = Math.max(1, Math.ceil(C / 2));
  const copySpan = Math.max(0, C - heroSpan);

  const heroAR = heroImg ? arOf(heroImg) : 1;

  const isAufbruch = slug === 'aufbruch' || frontmatter.variant_of === 'aufbruch';
  const isBademaxx = slug === 'bademaxx' || frontmatter.variant_of === 'bademaxx';
  const isSaeulen = slug === 'säulen' || frontmatter.variant_of === 'säulen';
  const tallImg = isAufbruch ? (gallery[3]?.img ?? getImage(dir, 5)) : null;

  const stackSumInv = gallery.reduce((s, g) => s + 1 / arOf(g.img), 0);
  const colGapFrac = gapFrac / (1 - gapFrac);
  const stackExact = C >= 1
    ? (1 / heroAR - colGapFrac * (C - 1)) / (stackSumInv + 1 / heroAR)
    : 0;
  const stackSFrac = C >= 1 ? Math.max(0.12, Math.min(0.6, stackExact)) : 0;
  const stackMFrac = 1 - stackSFrac;
  const dimBand =
    heroAR >= 2.5 ||
    (C === 1 && stackExact > 0.6) ||
    stackExact < 0.12;
  const stackTemplate = `grid-template-columns: ${stackMFrac}fr ${stackSFrac}fr; grid-template-rows: repeat(${C}, auto) auto;`;

  const fitLimits: number[] = [];
  const fitAdd = (ar: number, k: number, m: number) => {
    const eff = k - gapFrac * m;
    if (Number.isFinite(ar) && ar > 0 && eff > 0.0001) fitLimits.push(ar / eff);
  };

  const sidePlan = frontmatter.hero_side === true && heroImg
    ? heroSidePlan(heroAR, gallery, 0.4, gapFrac)
    : null;
  const sideUsable = sidePlan !== null && sidePlan.factor > 0.02;
  const dimLayoutMode = (import.meta.env.DEV ? layoutModeQuery : null)
    ?? frontmatter.layout_mode
    ?? (dim ? frontmatter.dim_layout : undefined);

  if (!keep && dimLayoutMode === 'mosaic4') {
    if (heroImg) fitLimits.push(heroAR);
  } else if (!keep && dimLayoutMode === 'threecol') {
    const portrait = gallery.find((g) => arOf(g.img) < 1);
    const others = gallery.filter((g) => arOf(g.img) >= 1);
    if (portrait && others.length) {
      const inv = others.reduce((s, g) => s + 1 / arOf(g.img), 0);
      const hFrac =
        (1 + gapFrac / inv - 2 * gapFrac) /
        (arOf(portrait.img) + 1 / inv + heroAR);
      if (hFrac > 0) fitLimits.push(1 / hFrac);
    }
  } else if (!keep && dimLayoutMode === 'underhero') {
    const sumAR = galleryAR.reduce((a, b) => a + b, 0);
    if (sumAR > 0) {
      fitLimits.push(1 / (0.45 / heroAR + 0.45 / sumAR + gapFrac));
    }
  } else if (!keep && dimLayoutMode === 'heroleft') {
    if (heroImg) fitAdd(heroAR, 0.67, 0.67);
    fitAdd(galleryAR.reduce((a, b) => a + b, 0), 1, gallery.length - 1);
  } else if (!keep && dimLayoutMode === 'band') {
    fitAdd(
      heroAR + galleryAR.reduce((a, b) => a + b, 0),
      1,
      gallery.length
    );
  } else if (!keep && dimLayoutMode === 'kompakt') {
    const sortedFit = [...gallery].sort((a, b) => arOf(b.img) - arOf(a.img));
    const orderedFit = frontmatter.gallery_swap ? [...sortedFit].reverse() : sortedFit;
    for (const row of groupRows(orderedFit, 3).rows) {
      fitAdd(row.reduce((s, g) => s + arOf(g.img), 0), 1, row.length - 1);
    }
  } else if (!keep && dimLayoutMode === 'stack') {
    const heroStackAR = frontmatter.hero_crop ?? heroAR;
    const galleryStackAR = gallery.map(
      (g) => frontmatter.dim_crops?.[String(g.index)] ?? arOf(g.img)
    );
    const sumInv = galleryStackAR.reduce((s, a) => s + 1 / a, 0);
    const colGf = gapFrac / (1 - gapFrac);
    const exact =
      (1 / heroStackAR - colGf * (gallery.length - 1)) /
      (sumInv + 1 / heroStackAR);
    const sFrac = Math.max(0.12, Math.min(0.6, exact));
    const mFrac = 1 - sFrac;
    if (heroImg) fitAdd(heroStackAR, mFrac, mFrac);
    for (const ar of galleryStackAR) fitAdd(ar, sFrac, sFrac);
  } else if (!keep && dimLayoutMode === 'reihen') {
    if (heroImg) fitAdd(heroAR, 1, 0);
    for (const ar of galleryAR) fitAdd(ar, 1, 0);
  } else if (!keep && frontmatter.impuls === true && heroImg && gallery.length) {
    const portraitAR = arOf(gallery[0].img);
    fitLimits.push(
      dim
        ? heroAR * 0.93
        : (heroAR + portraitAR) / (1 - gapFrac)
    );
  } else if (!keep && frontmatter.villa === true && heroImg) {
    const dimFrac = villaDimFractions(
      heroAR,
      gallery.reduce((s, g) => s + 1 / arOf(g.img), 0),
      gapFrac
    );
    fitLimits.push(dim ? heroAR / dimFrac.heroFrac : (2 * heroAR) / (1 - gapFrac));
  } else if (!keep && sideUsable) {
    const landRows = groupRows(
      [...sidePlan!.landscapes].sort((a, b) => arOf(b.img) - arOf(a.img)),
      3
    ).rows;
    const topCols = 2 + sidePlan!.portraits.length;
    const bottomRow =
      frontmatter.hero_side_align === 'bottom' &&
      landRows[0] &&
      landRows[0].length === topCols
        ? landRows[0]
        : null;
    if (bottomRow) {
      const sum = bottomRow.reduce((s, g) => s + arOf(g.img), 0);
      if (heroImg) fitAdd(heroAR, arOf(bottomRow[0].img) / sum, 0);
      sidePlan!.portraits.forEach((g, i) =>
        fitAdd(arOf(g.img), arOf(bottomRow[i + 2].img) / sum, 0)
      );
    } else {
      fitLimits.push(1 / sidePlan!.factor);
    }
    for (const row of landRows) {
      fitAdd(row.reduce((s, g) => s + arOf(g.img), 0), 1, row.length - 1);
    }
  } else if (!keep) {
    const perRow = dim ? 3 : 2;
    const sortedFit = [...gallery].sort((a, b) => arOf(b.img) - arOf(a.img));
    const orderedFit = frontmatter.gallery_swap ? [...sortedFit].reverse() : sortedFit;
    const copyNum = frontmatter.copy_image ?? null;
    const copyH = frontmatter.copy_image_h ?? null;
    const hasCopy =
      copyNum !== null && copyH !== null && orderedFit.some((g) => g.index === copyNum);

    if (heroImg) fitAdd(heroAR, 1, 0);

    if (hasCopy && copyH) {
      fitLimits.push(1 / copyH);
      const stripArs = orderedFit.filter((g) => g.index !== copyNum).map((g) => arOf(g.img));
      fitAdd(stripArs.reduce((a, b) => a + b, 0), 1, stripArs.length - 1);
    } else {
      const { rows: fitRows, asideImg } = groupRows(orderedFit, perRow);
      for (const row of fitRows) {
        fitAdd(row.reduce((s, g) => s + arOf(g.img), 0), 1, row.length - 1);
      }
      if (asideImg && fitRows[0]) {
        const firstSum = fitRows[0].reduce((s, g) => s + arOf(g.img), 0);
        fitAdd(firstSum + arOf(asideImg.img), 1, fitRows[0].length);
      }
    }
  } else if (dim) {
    if (heroImg) {
      if (dimBand) fitAdd(heroAR, 1, 0);
      else fitAdd(heroAR, stackMFrac, stackMFrac);
    }
    if (dimBand) {
      fitAdd(galleryAR.reduce((a, b) => a + b, 0), 1, gallery.length - 1);
    } else {
      for (const ar of galleryAR) fitAdd(ar, stackSFrac, stackSFrac);
    }
  } else if (isBademaxx) {
    if (heroImg) fitAdd(heroAR, 0.6, 0.4);
    for (const ar of galleryAR) fitAdd(ar, 0.2, 0.8);
  } else if (C >= 3) {
    const sum = galleryAR.reduce((a, b) => a + b, 0);
    if (heroImg) {
      const spanSum = galleryAR.slice(0, heroSpan).reduce((a, b) => a + b, 0);
      const k = spanSum / sum;
      fitAdd(heroAR, k, (C - 1) * k - (heroSpan - 1));
    }
    fitAdd(sum, 1, C - 1);
  } else if (C === 2) {
    const sum = galleryAR[0] + galleryAR[1] + 1;
    if (heroImg) {
      const k = (galleryAR[0] + galleryAR[1]) / sum;
      fitAdd(heroAR, k, 2 * k - 1);
    }
    fitAdd(sum, 1, 2);
  } else if (C === 1) {
    if (heroImg) fitAdd(heroAR, 0.5, 0.5);
    fitAdd(galleryAR[0], 0.5, 0.5);
  } else if (heroImg) {
    fitAdd(heroAR, 0.5, 0.5);
  }

  const fitAR = fitLimits.length ? Math.min(...fitLimits) : 1;

  return {
    dim,
    keep,
    heroAR,
    fitAR,
    C,
    galleryAR,
    colsTemplate,
    heroSpan,
    copySpan,
    stackTemplate,
    stackSFrac,
    stackMFrac,
    dimBand,
    isAufbruch,
    isBademaxx,
    isSaeulen,
    tallImg,
  };
}
