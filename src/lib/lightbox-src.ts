import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';

// Lightbox-Bild als grosse WebP-Rendition statt Roh-JPG: die Rohdateien
// (bis ~20 MB pro Bild) waren der groesste Posten im Deploy-Artefakt und
// trieben den GitHub-Pages-Deploy an den 10-Minuten-Timeout. 2560 px reichen
// fuer die Vollbild-Ansicht; kleinere Quellen werden nicht hochskaliert.
export async function lightboxSrc(img: ImageMetadata, maxWidth = 2560): Promise<string> {
  const width = Math.min(maxWidth, img.width);
  const optimized = await getImage({ src: img, width, format: 'webp', quality: 80 });
  return optimized.src;
}
