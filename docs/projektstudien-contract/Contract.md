# Layout-Contract KAB — v4.0

**Status:** normativ  
**Gültigkeit:** alle Kunst-am-Bau-Seiten (`kabs`, `kabp`)  
**Grundsatz:** Wenige harte Regeln, klare Prioritäten, keine versteckten Ausnahmen.

---

## 0. Begriffe und Abkürzungen

| Kürzel | Bedeutung |
|---|---|
| **KAB** | Kunst am Bau |
| **K1** | Kanonisches Layout 1: Hero oben, Textband, Bildband |
| **K2** | Kanonisches Layout 2: Hero links, Detailspalte rechts, Textband unten |
| **K3** | Kanonisches Layout 3: Hero links, Textspalte rechts, Bildband unten |
| **S** | Sonderlayout; nur die in §5 genannten fünf Fälle |
| **A1–A14** | Axiome; dauerhafte Grundregeln |
| **H0** | Harte Viewport-Regel: Hero + Website-Titel + Untertitel im ersten Viewport |
| **A2** | Bündigkeit: Kanten, Raster, keine Überlappung |
| **A3** | Dichte; in v4.0 **Diagnose**, kein Hard-Fail |
| **fill** | Tinte / BBox; `0,70` bedeutet 70 % Füllung |
| **Ink/Tinte** | Summe der sichtbaren Bildflächen + Glyphenzeilen |
| **BBox** | kleinste Box um alle sichtbaren Inhalte |
| **Hero-Ratio** | Hero-Fläche geteilt durch die Fläche des größten anderen Bildes; `≥ 1,3` heißt mindestens 130 %; Diagnose, kein Hard-Fail |
| **svh** | Small Viewport Height; `100svh` ist die sichtbare Viewporthöhe |
| **vw** | Viewport Width; `82vw` sind 82 % der Viewportbreite |
| **cqw** | Container Query Width; `1cqw` ist 1 % der Blattbreite |
| **gap** | Abstand zwischen Spalten/Zeilen |
| **flush** | Kanten liegen auf derselben Linie; Toleranz 3 px |
| **H_chrome** | gemessene Höhe aus Header, Website-Titel, Untertitel und Abstand zum Blatt |
| **fitAR** | Fit-Faktor aus den Bildseitenverhältnissen; begrenzt die Blattbreite |
| **canonical** | kanonischer Layout-Tag: `K1`, `K2`, `K3` oder `S` |

### 0.1 Was `≥ 1,3` bedeutet

`Hero-Fläche ≥ 1,3 × Fläche des größten anderen Bildes` bedeutet:

- Hero mindestens **130 %** der Fläche des nächstgrößten Bildes.
- Beispiel: größtes Detailbild 100 000 px² → Hero muss mindestens 130 000 px² groß sein.

In v4.0 ist diese Regel **Diagnose**, kein Hard-Fail. H0 hat Vorrang.

### 0.2 Was `fill ≥ 0,70` bedeutet

`fill = Tinte / BBox`

- `0,70` = 70 % der umschließenden Fläche sind Bild- oder Textflächen.
- `0,78` = 78 %, das Ziel.
- In v4.0 ist `fill` **kein Abnahmekriterium**. Es wird berichtet und dient als Tie-Breaker zwischen gültigen Layouts.

---

## 1. Prioritäten (MUSS)

Bei Konflikt gilt diese Reihenfolge:

1. **H0 — Hero + Titel + Untertitel im Viewport.**
2. **A2 — Bündigkeit, kein Overlap, kein H-Scroll.**
3. **Gültiges kanonisches Layout K1/K2/K3 oder deklariertes S.**
4. **Bildintegrität, Lesbarkeit, Barrierefreiheit.**
5. **Hero-Ratio und Fill als Diagnose/Tie-Breaker.**

Nicht zulässig: Ein Layout, das H0 oder A2 bricht, nur um `fill` oder Hero-Ratio zu verbessern.

---

## 2. Axiome

### A1 — 2D-Raster

Jede Komposition ist ein Rechteck aus Spalten und Zeilen. Jedes Bild und jeder Textblock liegt in einer Zelle oder überspannt deklarierte Zellen.

### A2 — Bündigkeit (hart)

1. Bilder derselben Zeile teilen Ober- und Unterkante.
2. Bilder derselben Spalte teilen linke und rechte Außenkante.
3. Textzeile: Die äußere Textbox schließt mit der Blattbreite oder der zugehörigen Bildzeile ab.
4. Textspalte (K3): Die Textspalte schließt rechts mit dem Blatt und oben/unten mit dem Hero ab.
5. Meta und Inhalt innerhalb einer Textzeile oder Textspalte dürfen eine eigene interne Trennlinie haben; diese interne Kante muss nicht auf einer Bildkante liegen.
6. Keine Überlappung zwischen Text und Bild.
7. Toleranz: 3 px; Ziel: 1 px.

### A3 — Dichte (Diagnose)

`fill = Tinte / BBox`.

- Ziel: 0,78.
- Berichtswert: 0,70.
- Kein Hard-Fail.
- Unter mehreren gültigen Layouts gewinnt das höhere `fill`.

### A4 — Feld vor Glyphe

Bündigkeitsreferenz ist die Element-Box. Glyphen dürfen durch Half-Leading 1–2 px eingerückt sein.

### A5 — Typografie

- Keine Schrift unter 12 px.
- Body 12,5–18 px.
- KAB: Titel 1,2628 vw; Beschreibung 0,93808 vw; Body/Key 0,902 vw; Wert 0,87494 vw; `line-height` 1,914.
- Keine dritte Schriftfamilie.

### A6 — Lesbarkeit und Bedienung

- Kontrast ≥ 4,5:1 für Body.
- Sichtbarer Fokus.
- Tastaturbedienung.
- Reduced Motion.
- Semantische Struktur.
- Touchziele 44 × 44 px.

### A7 — Bildintegrität

- Keine Verzerrung.
- Standard: natürliches Seitenverhältnis.
- Ausnahme K3-Bildband: zentrierter Füll-Crop ist zulässig, wenn nur so die Band-Spalten und die gemeinsame Zeilenunterkante bündig werden; der Crop wird im Audit ausgewiesen.
- Außerhalb dieser Ausnahme gilt: Crop nur, wenn ein kanonisches Layout ohne Crop nicht erzeugbar ist; dann Crop-Anforderung an den Nutzer zurückmelden (§7).
- Jedes Bild ≤ 100 svh.
- Hero ist das flächengrößte Bild. Ist das mit dem gewählten kanonischen Layout nicht erreichbar, wird das als Ausnahme zur ausdrücklichen Freigabe gemeldet.

### A8 — Kein Overlap, kein H-Scroll

`document.scrollWidth === document.clientWidth`; keine sichtbaren Überlappungen.

### A9 — Blatt und Navigation

- Blattbreite: `clientWidth − 2 × (44 + 2 × 3 % clientWidth)`.
- Blattmitte = Clientmitte.
- Pfeile: 44 px in den 3-%-Bändern.
- Center-Toleranz: 4 px.

### A10 — Footer

Unter der tiefsten sichtbaren Kante: `max(24 px, 3 % clientWidth)` Abstand, dann Footer.

### A11 — Width first

- Zuerst Breite, dann Höhe.
- Die konkrete Anordnung von Hero, Details und Text ergibt sich aus K1/K2/K3, nicht aus einem festen „Hochformat-Hero links“-Satz.
- Die Blattbreite wird nur so weit reduziert, wie es die Bild-Constraints und das kanonische Layout tatsächlich erzwingen.

### A12 — Hero-Viewport

- H0 gilt für jedes Projekt mit Hero.
- Der Hero wird innerhalb des verfügbaren Viewports so groß wie möglich skaliert; die Hero-Größe ist ein Optimierungsziel, kein Selbstzweck.
- Die Skalierung ist der Bündigkeit und der Erzeugbarkeit eines kanonischen Layouts untergeordnet.
- Hero-Ratio ist Diagnose, kein Hard-Fail.
- Ist Hero ≥ 1,3 × größtes Detailbild mit dem kanonischen Layout nicht erreichbar, wird das zur ausdrücklichen Freigabe gemeldet.

### A13 — Textzeile und Textspalte

**Textzeile** (K1/K2): Meta und Inhalt dürfen nebeneinander **oder** untereinander stehen; beides ist gültig. Die Textzeile übernimmt die Spalten der zugehörigen Bildzeile oder die Blattbreite.

**Textspalte** (K3): Meta und Inhalt stehen **immer untereinander**. Nebeneinander ist in der Textspalte nicht zulässig.

Für beide gilt: Die Unterkante der Textzeile bzw. Textspalte ist bündig mit der zugehörigen Bildzeile oder dem Hero. Die allgemeinen A2-Regeln gelten; es braucht keine separaten Unterkanten-Regeln.

### A14 — Meta-Abstände

- Titel → Beschreibung, Beschreibung → Label 1 und alle Label-Gaps haben denselben Wert `--meta-space`.
- Streuung ≤ 1 px.
- Bei nebeneinanderliegendem Meta/Inhalt: Meta-Unterkante = Body-Unterkante.
- Bei untereinanderliegendem Meta/Inhalt: Meta → Body = `2 × --meta-space`.
- Kein einzelner Großabstand.

---

## 3. Kanonische Layouts

Es gibt genau drei kanonische Layouts. Jede KAB-Seite trägt **genau einen** canonical-Tag: `K1`, `K2` oder `K3`.

### K1 — Hero oben / Textband / Bildband

```
┌──────────────────────────────┐
│            HERO              │
├──────────────────────────────┤
│   Meta        │    Body      │
├──────────────────────────────┤
│ Detail │ Detail │ Detail │ … │
└──────────────────────────────┘
```

- Hero oben, volle Blattbreite.
- Darunter Textzeile: Meta/Inhalt nebeneinander oder untereinander.
- Darunter **eine** Bildband-Zeile mit allen Detailbildern.
- K1 ist auch für Seiten ohne Detailbilder gültig (Bildband entfällt).

### K2 — Hero links / Details rechts / Textband unten

```
┌──────────────┬──────────────┐
│              │   Detail 1   │
│    HERO      ├──────────────┤
│              │   Detail 2   │
│              ├──────────────┤
│              │   Detail 3   │
├──────────────┴──────────────┤
│   Meta        │    Body      │
└─────────────────────────────┘
```

- Hero links, Details rechts in einer Spalte.
- Detailspalte füllt die Hero-Höhe.
- Textzeile darunter, volle Blattbreite; Meta/Inhalt nebeneinander oder untereinander.
- K2 braucht mindestens ein Detailbild.

### K3 — Hero links / Textspalte rechts / Bildband unten

```
┌──────────────┬──────────────┐
│              │     Meta     │
│    HERO      │              │
│              │     Body     │
├──────────────┴──────────────┤
│ Detail │ Detail │ Detail │ … │
└─────────────────────────────┘
```

- Hero links, Textspalte rechts.
- Textspalte rechts: Meta/Inhalt immer untereinander.
- Bildband darunter, volle Blattbreite.
- K3 braucht mindestens ein Detailbild.

### K3-Bildband — verbindliche Ausgestaltung

- Das Bildband ist **eine Zeile** und erstreckt sich über die **gesamte Blattbreite**.
- Die Bildspalten des Bands sind an die Top-Zeile gekoppelt:
  - Bilder unter dem Hero füllen gemeinsam die Hero-Breite.
  - Bilder unter der Textspalte füllen die Textspaltenbreite.
  - Die Gruppenkante liegt exakt auf der Hero-Rechtskante bzw. Textspalten-Linkskante; dazwischen gilt `--gap`.
- Bei gemischten Formaten gilt als Standard:
  - Querformat unter dem Hero,
  - Hochformat unter der Textspalte.
  - Zwei Detailbilder unter dem Hero werden über ihre Seitenverhältnisse auf die Hero-Breite verteilt.
- Alle Bilder der Bandzeile teilen Ober- und Unterkante (A2). Ein zentrierter Füll-Crop (`object-fit: cover`) ist **nur hierfür** zulässig, wenn die Formate sonst keine gemeinsame Zeilenhöhe ergeben; der Crop wird im Audit als solcher ausgewiesen.
- Die Hero-Breite ist nicht fest. Sie wird so groß wie möglich gewählt, solange H0 erfüllt bleibt; 64 % ist ein geprüfter Beispielwert, kein Kanon.
- Hero der Top-Zeile: Seine Oberkante liegt auf der Meta-Oberkante, seine Unterkante auf der Body-Unterkante. Der Hero spannt damit Meta- und Body-Zeile gemeinsam; ein Hero, der nur bis zur Meta-Unterkante reicht, ist ungültig.
- Hover-Motion ist einheitlich: `transform` und Schatten laufen mit `0.5s ease` bzw. `0.3s ease`; bei Crop-Rahmen transformiert der Rahmen, nicht das intern beschnittene Bild.

### 3.1 Kanonische Regeln

- **K1, K2 und K3 sind die einzigen kanonischen Familien.**

- Die konkrete Seitenzahl/URL ist Implementierungsdetail.
- Ein Projekt darf mehrere kanonische Seiten haben: K1, K2, K3.

---

## 4. Sonderlayouts

Sonderlayouts sind **nur** diese fünf:

| ID | Seite | Grund |
|---|---|---|
| **S-Durchbruch** | Durchbruch | K1-Reihenfolge, aber zwei Detailzeilen |
| **S-Aufbruch** | Aufbruch | Textspalte rechts, Details nicht vollständig darunter |
| **S-Impuls** | Impuls | 2×2-Raster |
| **S-Villa** | Villa Fuss | Villa-Split mit großer Detailkarte zwischen Meta und Body |
| **S-Lebensbaum** | Lebensbaum | K1-Reihenfolge, aber vier Detailzeilen |

Regeln:

1. S-Seiten bleiben als Sonderlayout erhalten.
2. S-Seiten werden **nicht** in K1/K2/K3 gezwungen.
3. Neue Sonderfälle brauchen einen Eintrag in dieser Tabelle.
4. S-Seiten müssen H0 und A2 erfüllen.

---

## 5. Hero und Viewport H0

**H0 (hart):**

Website-Titel + Untertitel + Hero müssen bei 100 % Zoom vollständig im ersten Viewport sichtbar sein.

**Ziel:** Der Hero soll die verfügbare Breite bzw. Höhe möglichst weit ausnutzen. Meistens begrenzt die Höhe (Titel + Untertitel + Hero) die Skalierung; dann bleibt rechts oder unten Platz für Details/Text. Die Hero-Größe ist ein Optimierungsziel, kein harter Anschlag:

- 80 % der maximalen Hero-Größe können richtig sein, wenn dadurch ein gültiges K1/K2/K3-Layout entsteht.
- Hero-Maximierung ist der Bündigkeit und der kanonischen Layout-Erzeugbarkeit untergeordnet.
- Kein Bild oder Text oberhalb des Hero.

Formel:

```
W = min(82vw, (100svh − H_chrome) × fitAR)
```

- `H_chrome`: gemessene Headerhöhe + Abstand zum Blatt.
- `fitAR`: Minimum aller Fit-Faktoren der Bildrollen.
- Ziel-Viewports: 1920 × 953, 1440 × 900, 1366 × 768.
- Das gesamte Blatt skaliert mit `W`.

---

## 6. Textfelder und Meta

- Meta: Titel → Beschreibung → Ort → Jahr → Auftraggeber.
- Textzeile oder Textspalte gemäß K1/K2/K3.
- Meta/Inhalt nebeneinander oder untereinander.
- Abstände nach A14.
- Keine künstliche Wortstreckung.
- Label-Keys: Sans, 700, small-caps; Werte: Serif, 400.

---

## 7. Bilder

- Rollen: Hero, Detail, Portrait, Strip, Band.
- Keine Verzerrung.
- Kein automatischer Crop. Wenn ein kanonisches Layout nur durch einen Crop eines Bildes erzeugbar ist, wird das zurückgemeldet und der Nutzer muss manuell croppen.
- Die Rückmeldung nennt den gewünschten Crop-Typ: Hochformat, Querformat oder annähernd quadratisch.
- Upscaling nur deklariert.
- Jedes Bild ≤ 100 svh.
- Captions zählen nicht zur Flushness, aber zum Footer-Abstand.

---

## 8. Varianten und Sortierung

- Ein Projekt kann die Seiten K1, K2 und K3 haben.
- Sortierung pro Projekt: **K1 → K2 → K3**.
- Badge = canonical-Tag (K1, K2 oder K3).
- Sonderfälle werden separat geführt.
- Ein Projekt mit nur einem Bild hat nur K1; K2/K3 sind dort nicht sinnvoll.

---

## 9. Audit

### 9.1 Hard-Fails

- H0 verletzt.
- A2 verletzt: Flush, Overlap, Teilspan, H-Scroll.
- Bild > 100 svh.
- Undeklarierter Crop/Upscale.
- Bildanzahl falsch.

### 9.2 Diagnose

- `fill`
- Hero-Ratio
- Meta-Ink
- lokale Leerflächen

### 9.3 Ausgabe

Der Audit berichtet pro Seite:

```
slug | canonical | fill | hero-ratio | H0 | A2 | Overlap | H-Scroll | Bilder
```

---

## 10. Content-Schema

```json
{
  "title": "string",
  "canonical": "K1 | K2 | K3 | S",
  "description": "string",
  "meta": { "Ort": "string", "Jahr": "string", "Auftraggeber": "string" },
  "body": ["string"],
  "images": [
    { "src": "asset", "role": "hero|detail|portrait|strip|band", "caption": "string?" }
  ]
}
```

- `canonical` ist Pflicht.
- `S` nur für die fünf Sonderfälle.


---

## 11. Prozess

1. Inhalte und Bildaspekte erfassen.
2. Kanonisches Layout wählen: K1, K2 oder K3.
3. H0 prüfen.
4. A2 prüfen.
5. Fill/Hero nur als Diagnose berichten.
6. Audit ausführen.
7. Erst dann veröffentlichen.

---

## 12. Messung und Toleranzen

| Größe | Toleranz |
|---|---|
| Flush | ≤ 3 px |
| Center | ≤ 4 px |
| Footer-Gap | ≤ 2 px |
| Gap | ≤ 1 px |
| Typografie | ≤ 0,05 px |
| Overlap/H-Scroll | 0 |

Text wird als Glyphenbox gemessen; Bilder als Figure-/Img-Boxen.

---

## 13. Anti-Patterns

- Kein Kanten-Hack über `transform`, negative Margins oder `align-self`.
- Kein Crop als Rettung für ein schlechtes Raster.
- Keine Dichte-Erhöhung durch Beschnitt oder Verzerrung.
- Keine freien Prozentwerte, wenn ein Bildspaltenraster existiert.
- Keine Sonderfälle ohne Eintrag in §4.

---

## 14. Aktueller Implementierungsstand

- Kanonische Modi: `brow` = K1, `stack` = K2, `heroleft` = K3.
- Sonderfälle: gemäß §4.
- Hero-only: Dornenkrone und Schwelle → nur K1.
- Audit: `npm run audit:kab` (Sakral), `npm run audit:kab -- --dir kabp` (Profan).
- Kandidatengenerierung: `scripts/candidate-scan.mjs` + `scripts/layout-patterns.mjs`.
- Das K3-Muster führt `detailBand` mit: volle Blattbreite, Spaltenbindung an Hero/Text, Querformat unter Hero, Hochformat unter Text, zentrierter Füll-Crop nur für die Bandzeile.
