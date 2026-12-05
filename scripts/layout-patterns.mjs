/**
 * Musterbibliothek KAB: drei kanonische Layouts + deklarierte Sonderfaelle.
 * Wird von der Kandidatengenerierung (candidate-scan.mjs) als geordnete
 * Kandidatenliste genutzt. Modi entsprechen den Dim-/Layout-Modi der Website.
 */
export const LAYOUT_PATTERNS = [
  { id: 'K1', label: 'Hero oben / Textband / Bildband', modes: ['brow'], canonical: true, minImages: 0 },
  { id: 'K2', label: 'Hero links / Details rechts / Textband unten', modes: ['stack'], canonical: true, minImages: 1 },
  {
    id: 'K3',
    label: 'Hero links / Text rechts / spaltentreues Bildband',
    modes: ['heroleft'],
    canonical: true,
    minImages: 1,
    preferred: true,
    heroRows: 2,
    detailBand: {
      fullWidth: true,
      alignedWithTopColumns: true,
      order: 'landscape-under-hero, portrait-under-text',
      heroShare: 'max H0, ca. 0.64',
      fillCrop: 'center'
    }
  },
  { id: 'S1', label: 'K1 mit mehreren Detailzeilen', modes: ['brow2'], minImages: 3 },
  { id: 'S2', label: 'Hero + Details in einer Zeile, Text darunter', modes: ['quad', 'band'], minImages: 1 },
  { id: 'S3', label: 'Mosaic 4', modes: ['mosaic4'], minImages: 3 },
  { id: 'S4', label: 'Reihen / Mehrzeilen-Band', modes: ['reihen'], minImages: 2 },
  { id: 'S5', label: 'Portrait-Grid', modes: ['portraitgrid'], minImages: 3 },
];

export function patternForMode(mode) {
  return LAYOUT_PATTERNS.find((p) => p.modes.includes(mode)) ?? null;
}

/** Kanonische zuerst, Sonderfaelle nur wenn Bildanzahl/Text es zulassen. */
export function selectCandidateModes({ images = 0 } = {}) {
  const result = [];
  for (const pattern of LAYOUT_PATTERNS) {
    if (images < (pattern.minImages ?? 0)) continue;
    for (const mode of pattern.modes) if (!result.includes(mode)) result.push(mode);
  }
  return result;
}

/** Beschreibung fuer den Fall, dass kein Kandidat das Gate besteht. */
export const NEW_SPECIAL_REQUIRED = 'K1-K3 und Sonderfaelle ungueltig: neuer Sonderfall noetig';
