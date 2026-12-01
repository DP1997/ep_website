// Einheitliche Werksortierung (absteigend, "neueste zuerst").
// Ein explizites `sortOrder` (Frontmatter, optional) dient als Primaerschluessel:
// Werte werden als effektives Jahr interpretiert und steuern die Sortierposition,
// ohne das sichtbare `date`-Feld zu veraendern. Ohne `sortOrder` greift der
// Fallback auf das Jahr aus `date`. Warum: einzelne Werke koennen eine gewollte
// Anzeige-Reihenfolge erhalten (z. B. "Bubble" vor "Grosse Kosmonautin"),
// waehrend das Datum fachlich korrekt bleibt.

interface HasData {
  data: {
    sortOrder?: number;
    date: string;
    variant_of?: string;
    canonical?: string;
    dim?: boolean;
  };
}

// Numerisches Jahr aus uneinheitlichem Datumsstring extrahieren
// (z. B. "1998", "2021-2022", "2007/2009", "1994/95", "t.b.d." -> 0).
export function yearNum(date: string): number {
  const m = date.match(/(\d{4})/);
  return m ? parseInt(m[1], 10) : 0;
}

// Effektive Sortierposition: sortOrder als Primaerschluessel, sonst date-Jahr.
function effectiveYear(w: HasData): number {
  return w.data.sortOrder ?? yearNum(w.data.date);
}

// Absteigend sortieren: hoeheres effektives Jahr steht weiter vorne.
export function compareWorks(a: HasData, b: HasData): number {
  return effectiveYear(b) - effectiveYear(a);
}
// Übersicht: A/B-Varianten desselben Werks bleiben als Paar zusammen.
// Gruppen werden nach dem Basiswerk (A) einsortiert, innerhalb der Gruppe
// steht A vor B. Das verändert nur die Reihenfolge, nicht die Werte.
export function sortWorksWithVariants<T extends HasData & { id: string }>(works: T[]): T[] {
  const keyOf = (w: T) => w.data.variant_of ?? w.id.split('/').pop() ?? w.id;
  const groups = new Map<string, T[]>();
  for (const work of works) {
    const key = keyOf(work);
    const group = groups.get(key) ?? [];
    group.push(work);
    groups.set(key, group);
  }

  const rank = (w: T) => w.data.canonical === 'K1' ? 0 : w.data.canonical === 'K2' ? 1 : w.data.canonical === 'K3' ? 2 : w.data.canonical === 'S' ? 3 : w.data.dim ? 1 : 0;
  const groupBase = (group: T[]) => group.find((w) => w.data.canonical === 'K1') ?? group.find((w) => !w.data.dim) ?? group[0];
  const ordered = [...groups.values()].sort((a, b) => compareWorks(groupBase(a), groupBase(b)));

  return ordered.flatMap((group) =>
    [...group].sort((a, b) => rank(a) - rank(b))
  );
}