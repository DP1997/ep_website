// Entfernt unbenutzte Dateien aus dist/_astro.
// Hintergrund: Vite/Astro emittiert fuer jede importierte Bilddatei eine
// Rohkopie (bei uns 198 JPGs, ~269 MB), auch wenn die Seite nur die
// generierten WebP-Renditionen referenziert. Diese Kopien blaehen das
// GitHub-Pages-Artefakt auf und treiben den Deploy in den Timeout.
//
// Sicherheit: Es wird nur geloescht, was in keiner Textdatei (HTML/CSS/JS/
// JSON/XML) von dist namentlich vorkommt. Loescht der Lauf mehr als 60 %
// der Dateien, bricht er ab (--force erzwingt).

import { readdir, readFile, stat, unlink } from 'node:fs/promises';
import { join } from 'node:path';

const DIST = 'dist';
const ASSETS = join(DIST, '_astro');
const TEXT_EXT = new Set(['.html', '.css', '.js', '.mjs', '.json', '.xml', '.txt', '.webmanifest']);

async function walk(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

const force = process.argv.includes('--force');

// WICHTIG: auch CSS/JS INNERHALB von _astro in den Haystack aufnehmen -
// Schrift- und Bilddateien werden oft nur aus dort liegenden Bundles
// referenziert (z. B. @font-face-url() in der gebundelten CSS). Wird _astro
// uebersprungen, gelten Fonts als "unbenutzt" und werden geloescht.
const textFiles = (await walk(DIST)).filter((f) => {
  const lower = f.toLowerCase();
  return [...TEXT_EXT].some((ext) => lower.endsWith(ext));
});

let haystack = '';
for (const file of textFiles) haystack += await readFile(file, 'utf8');

const assetFiles = await readdir(ASSETS, { withFileTypes: true });
const files = assetFiles.filter((e) => e.isFile()).map((e) => e.name);

const unused = [];
let freed = 0;
for (const name of files) {
  if (haystack.includes(name)) continue;
  const full = join(ASSETS, name);
  const info = await stat(full);
  unused.push(full);
  freed += info.size;
}

if (!unused.length) {
  console.log('prune-assets: nichts zu entfernen');
  process.exit(0);
}

const ratio = unused.length / files.length;
if (ratio > 0.6 && !force) {
  console.error(
    `prune-assets: ABBRUCH - ${unused.length}/${files.length} (${Math.round(ratio * 100)} %) unbenutzt. ` +
    'Das ist unerwartet; mit --force erzwingen.'
  );
  process.exit(1);
}

for (const file of unused) await unlink(file);
console.log(
  `prune-assets: ${unused.length}/${files.length} Dateien entfernt, ` +
  `${(freed / (1024 * 1024)).toFixed(1)} MB freigegeben`
);
