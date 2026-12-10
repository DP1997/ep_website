import type { ImageMetadata } from 'astro';

// Alle Bilder des Worktrees (fuer Massangaben und Lightbox). Zentral, damit
// WorkLayout (Einzelseite) und ComposeLayout (Kombi-Seite) dieselbe
// Bildermittlung teilen: pro Index eine Datei, Prioritaet 16x > 4x > Original.
const allImages = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/**/*.{jpg,jpeg,JPG}',
  { eager: true }
);

// Einzelnes Bild mit deklarierter Nummer (z. B. fuer den Aufbruch-Tall).
export function getImage(dir: string, num: number): ImageMetadata | null {
  const find = (suffix: string) => {
    const key = Object.keys(allImages).find((k) =>
      new RegExp(`/${dir}/${num}-${suffix}\\.jpe?g$`, 'i').test(k)
    );
    return key ? allImages[key].default : null;
  };
  return (
    find('16x') ??
    find('4x') ??
    (() => {
      const key = Object.keys(allImages).find((k) =>
        new RegExp(`/${dir}/${num}\\.jpe?g$`, 'i').test(k)
      );
      return key ? allImages[key].default : null;
    })()
  );
}

export interface WorkImage {
  index: number;
  img: ImageMetadata;
}

// Alle Bilder eines Werkordners sammeln: pro Nummer genau eine Datei,
// bevorzugt die hochskalierte Variante (-16x, dann -4x, sonst Original).
// So werden geupscalte und Originaldateien nie doppelt gezeigt. Ergebnis
// aufsteigend sortiert; heroImg = Bild 1 (bzw. erstes), gallery = Rest.
export function collectWorkImages(
  dir: string,
  excludeImages?: number[]
): { ordered: WorkImage[]; heroImg: ImageMetadata | null; gallery: WorkImage[] } {
  const prefix = `/src/assets/${dir}/`;
  const fileRe = /^(\d+)(?:-(16x|4x))?\.(jpe?g)$/i;
  const byIndex = new Map<number, { img: ImageMetadata; priority: number }>();
  for (const [key, mod] of Object.entries(allImages)) {
    if (!key.startsWith(prefix)) continue;
    const file = key.slice(prefix.length);
    if (file.includes('/')) continue;
    const m = file.match(fileRe);
    if (!m) continue;
    const index = parseInt(m[1], 10);
    const priority = m[2] === '16x' ? 3 : m[2] === '4x' ? 2 : 1;
    const existing = byIndex.get(index);
    if (!existing || priority > existing.priority) {
      byIndex.set(index, { img: mod.default, priority });
    }
  }

  const ordered = [...byIndex.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([index, v]) => ({ index, img: v.img }));
  const visible = ordered.filter((e) => !excludeImages?.includes(e.index));
  const heroEntry = visible.find((e) => e.index === 1) ?? visible[0] ?? null;
  const heroImg = heroEntry?.img ?? null;
  const gallery = visible
    .filter((e) => e !== heroEntry)
    .map(({ index, img }) => ({ img, index }));

  return { ordered, heroImg, gallery };
}
