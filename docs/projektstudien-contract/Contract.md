# Contract — Kunst-Layout-Vertrag

**Version:** 3.6.0 (normativ: Optimierung mit Nachweis; Hero optional und viewport-gebunden; Meta-Zentrierung nur zwischen Inhalt; Band-Copy-Spalten)
**Stand:** 22.11.2026
**Goldstandard:** 8 Projektstudien-Seiten (PDF-Rekonstruktion) + 16 KAB-Projekte (Inventar) + 3 Vertrags-Tests (Bademaxx, Aufbruch, Regenwald).
**Zweck:** ein generischer, maschinen- und menschenlesbarer Gestaltungsvertrag, mit dem KI oder Mensch **Kunst- und Bauprojekte** nach denselben Prinzipien layouten kann — nicht nur Projektstudien.

> **Hierarchie:** Axiome sind MUSS. **A2 (Bündigkeit) ist das primäre harte Kriterium; A3 (Dichte) wird innerhalb der Bündigkeit maximiert.** Eine unvollständige Kontur ist erlaubt, ein Bruch der besetzten Spalten/Zeilen nicht. Freiheitsgrade sind begrenzt und müssen deklariert werden; alles andere ist ein Fehler. **Unter den gültigen Layouts gewinnt das mit der höchsten Dichte (Optimierung, §19); Minimalerfüllung ist kein Ziel.**

**Verhältnis zur Spec `docs/specs/2026-09-09-projektstudien-design.md`:** Die Spec legt fest, dass jede Projektstudie ein **individuelles** Layout hat. Dieser Vertrag legt fest, welche **Grammatik** diese Layouts teilen. Individuell heißt nicht regellos.

**Goldstandard & Live-Stand:** Gemessen wurde im **Preview-Worktree** (8 PS-Seiten mit `--ps-frame-w`/`--ps-s`-Tokens). Die Live-PS-Seiten im Haupt-Repo sind (Stand 18.11.2026) noch die alte `cqw`-Implementierung ohne diese Tokens. Der Vertrag beschreibt den Zielzustand; ein Audit-Fail auf den Live-Seiten ist **Migrationsbedarf**, kein Vertragsfehler.

---

## 0. Vertragskonventionen

| Begriff | Bedeutung |
|---|---|
| **MUSS** | Axiom oder IRONCLAD-Regel. Verstoß = Fehler. Nur über `deviations` zulässig (§10). |
| **SOLLTE** | Empfehlung. Abweichung erlaubt, muss im Deskriptor begründet werden. |
| **DARF NICHT** | Anti-Pattern (§13). Auch mit Begründung nicht — dafür braucht es eine Vertragsrevision. |
| **observed** | An den Goldseiten gemessen (8 PS, 16 KAB, 3 Tests). |
| **provided** | Gesetzt/entschieden (Brief, Künstlerin, bewusste Design-Entscheidung). |
| **inferred** | Aus observed/provided abgeleitet, nicht direkt gemessen. |

1. **Jede Regel bindet an Token, Schwelle oder Beispiel.** Adjektive allein sind keine Regel („premium" ist keine Anweisung, „ein Petrol-Akzent, kein zweiter" ist eine).
2. **Eine Zahl, eine Quelle.** Es gibt keine zwei Wahrheiten: `ps-contract.json` ist die maschinenlesbare Fassung, `Contract.md` die normative; bei Abweichung gewinnt der Vertrag und das JSON wird korrigiert.
3. **Keine stillen Ausnahmen.** Jede bewusste Abweichung steht in `deviations` mit Regel, Seite, Grund und Ablaufdatum.
4. **Messen statt behaupten.** Geometrie wird am gerenderten DOM gemessen, nicht geschätzt. Ein „ja, sieht bündig aus" ist keine Verifikation (§10.5).
5. **Ein Dokument, mehrere Rollen.** `Contract.md` = normativ. `ps-contract.json` = Deskriptoren/Tokens. `ps-audit.js` = Prüfer. Der Skill = Prozess. Keine Regel wird in zwei Dateien unterschiedlich formuliert.

---

## 1. Axiome

**A1 — 2D-Raster.** Jede Komposition ist ein Rechteck aus Spalten und Zeilen. Jedes Bildelement und jeder Textblock liegt in genau einer Zelle (oder überspannt definierte Zellen).

**A2 — Bündigkeit.** Elemente derselben Spalte teilen linke und rechte Außenkante; Elemente derselben Zeile teilen obere und untere Außenkante. Toleranz: Flush ≤ 3 px (Ziel ≤ 1 px). Spalten und Zeilen sind gleichrangig; Copy-Zeilen übernehmen das Bildspaltenraster, Meta unter der schmaleren, Body unter der breiteren Spalte (§18.3).

**A3 — Dichte.** Innerhalb der durch A2 gesetzten Spalten und Zeilen ist die von den Außenkanten aufgespannte Fläche (BBox) dicht besiedelt: `fill = Σ Inhaltsflächen (Bilder + Glyphenzeilen) / BBox-Fläche ≥ 0,70` (Ziel 0,78). Lokale Lücken sind erlaubt (Balla: leere untere linke Ecke), solange die Gesamtdichte hält. Ein perfektes Rechteck ist **nicht** erforderlich; A2 (Bündigkeit) ist primär und darf für Dichte nicht gebrochen werden. Dichte wird durch kompakte Skalierung maximiert; unter mehreren gültigen Layouts wird das mit dem höchsten `fill` gewählt (§19). Meta-Ink ist Diagnose (Ziel 0,75); Flushness hat Vorrang (§18.4).

**A4 — Feld vor Glyphe.** Bündigkeitsreferenz ist das **Feld** (Element-Box). Der Glyphenrahmen (Tinte) darf durch Half-Leading um 1–2 px eingerückt sein; das ist kein Fehler.

**A5 — Typografie normiert.** Schriftgrößen kommen aus den Familien-Tokens (§4), nicht aus dem Viewport-Zufall. Kein Text unter 12 px; Body 12,5–18 px (Ziel 13–16 px für Werkseiten; die PS-Katalog-Familie liegt mit 12,78 px bewusst darunter); Zeilenlänge 60–75 Zeichen. KAB vw-normiert: Titel 1,2628 vw · Desc 0,93808 vw · Body/Key 0,902 vw · Wert 0,87494 vw · `line-height` 1,914 (§18.4).

**A6 — Lesbarkeit.** Kontrast ≥ 4,5:1 (Body), sichtbarer Fokus, Tastaturbedienung, Reduced Motion, semantische Struktur; 44×44-px-Touchziele, sobald interaktiv.

**A7 — Bildintegrität.** Bilder werden nie verzerrt. Standard ist das natürliche Seitenverhältnis. Ein Zuschnitt ist nur als **deklarierter** Crop erlaubt (§6). Jedes Bild muss bei 100 % Zoom vollständig in den Viewport passen (Höhe ≤ 100 svh); der Hero ist das flächengrößte Bild (§18.2/18.5).

**A8 — Keine Überlappung, kein H-Scroll.** Bei keiner Breite überlappen sichtbare Boxen; `document.scrollWidth == clientWidth`.

**A9 — Rahmen und Pfeile.** Blattbreite = `clientWidth − 2·(44 + 2·3 % client)`; Blattmitte = Clientmitte; Pfeile 44 px in den 3-%-Bändern; Inhalt mittig (Center-Toleranz 4 px).

**A10 — Footer.** Unter der tiefsten sichtbaren Kante (inkl. Caption) liegt `max(24 px, 3 % client)` Abstand, dann der Footer. Der Abstand wird aus der tiefsten sichtbaren Kante gemessen (ereignisgesteuert; ein letzter Lauf nach Font-Load als Sicherheitsnetz).

---

## 2. Basis, Einheit, Modi

- **Einheit `s`:** 1 s = 1 % der Blattbreite (Frame). In CSS: `--ps-s: calc(var(--ps-frame-w) / 100)`. Alle Abstände/Token in `s` (`calc(1.5 * var(--ps-s))`), nicht in Prozent der Innenfläche. Prozent-der-Innenfläche ist die häufigste Fehlerquelle (z. B. 1,09 s statt 1,5 s auf schmaleren Blättern).
- **Frame:** `client = document.documentElement.clientWidth`; `sheet = client − 2·(44 + 2·3 % client)`; `sheet.center = client / 2`.
- **Implementierung (MUSS):** Das Layout-Skript setzt `--ps-frame-w` und die Breite von `.ps-detail` auf `avail` (die Blattbreite). Der Prüfer misst `.ps-detail.clientWidth` als s-Referenz; weicht `.ps-detail` von der Blattbreite ab, sind die Erwartungswerte ungültig.
- **Höhe:** Inhalt bestimmt die Höhe (Scrollen erlaubt); kurze Viewports (`innerHeight ≤ 800`) dürfen das Blatt auf `0,802 · client` begrenzen.
- **Modi:**
  - `composition` — ≥ 1360 px. Volle Axiome + Muster.
  - `stack` — < 1360 px. Fallback; validiert werden Sheet/Margin/Center, Footer, Typo, Caption, Bildintegrität, Overlap, H-Scroll. Tablet (901–1359) ist dieser Modus.
  - `mobile` — ≤ 900 px. Eigener Modus, noch nicht definiert. Bis dahin läuft Mobile als `stack`; 768/390 sind **Smoke-Checks**, keine Vertragsmatrix.
- **Desktop-Matrix:** 1920×1080, 1440×900, 1366×768.
- **Stack-Matrix:** 1200×900, 1024×768. Alles > 1920 ist außerhalb des Vertrags (§17).

---

## 3. Raster-Grammatik

**3.0 Spatial Thesis (MUSS, vor dem Layouten).** Fünf Sätze, die jede Seite vor dem ersten CSS beantwortet:
1. Primärer Lesepfad (was zuerst, was danach).
2. Was gehört zusammen, was muss sich trennen.
3. Welches Element führt, welches stützt.
4. Beabsichtigte Dichte und Abstands-Rhythmus.
5. Wie ändert sich die Struktur über Container, Viewports und Inhalts-Extremfälle.

**Glossar (aus `layout-grid`, auf unsere Begriffe abgebildet):**
- **Spalte:** vertikale Achse; Breiten kommen aus Inhalten und Bildformaten, nicht aus einem 12er-Dogma.
- **Zeile:** horizontale Achse; Höhe ist fit-gebunden.
- **Modul:** Schnittpunkt aus Spalte × Zeile = **Zelle**.
- **Compound:** Überlagerung nur als deklarierter Span (§3.4).

**Regeln:**
1. **Spalten:** 2–4 Hauptspalten, Breiten aus Inhalt und Bildformaten; Abstand zwischen Hauptspalten = **1,5 s** (Toleranz 1 px; @1440 ≈ 17,4 px).
2. **Zeilen:** Höhen sind fit-gebunden (Inhalt/Bilder); Zeilenabstand = 1–1,5 s (Slack 2:1), sofern nicht durch Bündigkeit bestimmt.
3. **Zellen:** Jede besetzte Rasterzelle ist zugewiesen (Bild, Text, Meta oder bewusster Span). Unbesetzte Bereiche sind erlaubt, solange die Gesamtdichte (A3) hält; ein bewusster Span über mehrere Zellen ist zulässig (Band, Meta über zwei Zeilen).
4. **Spans:** Bilder/Text dürfen Zellen überspannen (z. B. ein Band über alle Spalten, ein Meta-Block über zwei Zeilen).
5. **Flushness:** Die deklarierten Spalten/Zeilen werden als Layout-Deskriptor hinterlegt (§10) und geprüft: linke/rechte bzw. obere/untere Kanten ≤ 3 px.
6. **Keine absoluten Pixelpositionen** außerhalb des Deskriptors; die Positionen ergeben sich aus Raster + Spans.
7. **Intentional Grid-Breaking** (SOLLTE): Ein bewusster Bruch ist erlaubt, aber nur deklariert (Grund + erwartete Wirkung). Nicht als Rettungsmittel für ein kaputtes Raster.

---

## 4. Tokens — zwei Familien, eine Rollenlogik

| Rolle | Projektstudien (s / px@1440) | Werkseiten (s / px@1440) | Gewicht | Ausrichtung | Zeilenhöhe |
|---|---|---|---|---|---|
| Body | 1,1 / 12,78 | 1,291 / 15 | 500 | justify | PS 1,24 · Werk 1,5 |
| Titel | 1,54 / 17,89 | 2,583 / 30 | 700 | left | PS 1,15 · Werk 1,1 |
| Beschreibung | 1,144 / 13,29 | 1,463 / 17 | 700 | justify | PS 1,25 · Werk 1,35 |
| Label | 1,1 / 12,78 | 1,119 / 13 | 700 (small-caps) | left | 1,0 |
| Wert | 1,067 / 12,4 | 1,1 / 12,78 | 400 (Serif) | left | 1,2 |
| Caption | 1,25 / 14,52 | 1,119 / 13 | 400 (Sans) | left | 1,0 |

- **Provenienz:** PS-Spalte = **observed** (an den 8 Projektstudien gemessen, 1440). Werk-Spalte = **provided** (Preview-Entscheidung, §15). Die Rollenlogik ist in beiden identisch.
- **Rollenverhältnisse (Werk):** Titel 2,0× Body, Desc 1,133×, Label 0,867×, Wert 0,852×, Caption 0,867×. Verhältnisse sind stabiler als Absolutgrößen — wer den Body ändert, ändert die anderen mit.
- **Content dominiert:** Der Werk-/Seitentitel ist größer als die Chrome. Werk-Previews: Wortmarke 1,4 rem (22,4 px), Nav 1,3 rem (20,8 px), Subtitle 0,8 rem (12,8 px), Content-Titel 30 px. Die Projektstudien behalten die brand-first-Wortmarke (3 rem) als PDF-Katalog-Familie.
- **Floor:** `max(12 px, Token)`; Labels/Werte dürfen in der Werk-Familie unter 12 px nur dann fallen, wenn der Mobile-Modus sie später separat definiert. Body nie unter 12 px.
- **Familien:** Zwei **Rollen-Familien** (PS, Werk). Innerhalb einer Familie genau eine Sans (League Spartan) und eine Serif (EB Garamond). Keine dritte Schriftfamilie.
- **Spacing-Leiter (MUSS):** Abstände kommen aus der Leiter `0 · 0,1 (Text-Gap) · 0,5 (Caption) · 1,0 (min. Zeilen-Gap) · 1,5 (Spalten/Hauptgap) s`. Größere Abstände nur als Summe dieser Stufen. Keine Ad-hoc-Pixel.
- **Farben:** Papier/Hintergrund, Basistext, Petrol-Akzent, dezente Linien; Kontrast ≥ 4,5:1.
- **Keine Varianz innerhalb einer Familie** — zwei Familien (PS/Werk) mit derselben Rollenlogik sind erlaubt und gewollt.

---

## 5. Meta-Block (Titel · Beschreibung · Labels)

- Reihenfolge: Titel → Beschreibung → Labels (Ort, Jahr, Auftraggeber).
- **Feldbreite = Spaltenbreite.** Der Meta-Block füllt seine Spalte; der Glyphenrahmen darf kürzer sein (A4). Keine künstliche Wortstreckung nur zum Füllen.
- **Strecken (Freiheit F1):** Wenn die Zeilenhöhe visuell gefüllt werden soll, wird die Resthöhe **gleichmäßig** auf `desc → Label 1` und alle Label-Abstände verteilt (± 1 px). Ein einzelner Großabstand ist unzulässig. Felder, die über mehrere Zeilen spannen, werden gestreckt und oben/unten bündig (§18.4).
- **Labels:** einzeilig bevorzugt; Umbruch erlaubt. **Key/Value** darf über die Spaltenbreite gespreizt werden, wenn es ein Bündigkeitsproblem löst (Freiheit F6) — dann konsequent für alle Labels.
- **Werte:** Serif, 400; Keys: Sans, 700, small-caps; keine erfundenen Werte.
- **Nachbarschaft:** `stacked` (Meta über Body) → vertikaler `text.gap` ≤ 0,1 s; `beside` (Meta neben Body) → horizontaler Gap 1,5 s. Beides ist gültig; der Deskriptor deklariert `adjacency`.

---

## 6. Bilder

- **Rollen:** `hero` (größtes Bild, dominant), `band` (sehr breit, ≥ 2,3:1), `main` (Hauptwerk), `detail` (Ausschnitt/Nahaufnahme), `portrait` (hoch), `strip` (Reihe gleichartiger Bilder).
- **Format-Signaturen (observed):** Portrait < 0,9 · Querformat 0,9–1,9 · Breitband ≥ 1,9. Sie steuern die Musterwahl (§8), sind aber keine Zwangsklassen.
- **Natürlich:** Standard; keine Verzerrung.
- **Deklarierter Crop (Freiheit F7):** `object-fit: cover` ist nur erlaubt, wenn der Crop im Deskriptor deklariert ist: Zielformat, Fokuspunkt (`object-position`), Grund (z. B. „PDF-Referenz zeigt quadratische Detailkacheln"). Der Prüfer akzeptiert deklarierte Crops und meldet undeklarierte.
- **Upscaling:** gerenderte Breite ≤ 1,5 × natürliche Breite; Ausnahmen (kleine Quellbilder) müssen deklariert werden.
- **Captions:** Sans 1,25 s, 400; direkt unter dem Bild; zählen zum Footer-Low, nicht zur Spalten-Flushness.
- **Hero:** größtes Bild ≥ 1,3 × Fläche des zweitgrößten (Ziel 1,4×). Jedes Bild muss bei 100 % Zoom vollständig in den Viewport passen (Höhe ≤ 100 svh); der Hero darf dafür kompakt skaliert werden. Eine reine Bandzeile ist nur zulässig, wenn der Hero darin die größte Fläche hat (§18.2).

---

## 7. Freiheitsgrade (normierte Kniffe)

Erlaubt und dokumentiert — keine stillen Abweichungen. Jeder Einsatz wird im Deskriptor vermerkt.

- **F1 — Meta strecken:** Resthöhe gleichmäßig in `desc → Label 1` + Label-Abstände verteilen (± 1 px); Felder über mehrere Zeilen werden gestreckt und flush (§18.4). Grenze: Labels bleiben als Gruppe erkennbar.
- **F2 — Wortabstände:** Eine kurze, einzeilige Beschreibung darf per `text-align-last: justify` auf die Spaltenbreite gestreckt werden. Grenze: nur Desktop, nur wenn die Wortabstände nicht ausfransen; sonst kürzere Zeile.
- **F3 — Leading-Ausgleich:** Ein Textfeld darf per `line-height` + `transform` so justiert werden, dass die Glyphenkante visuell mit der Zelle schließt. Grenze: Feldgeometrie bleibt, nur die Glyphen wandern.
- **F4 — Half-Leading:** 1–2 px Differenz zwischen Feld und Glyphen ist toleriert; nicht „wegoptimieren".
- **F5 — Lokale Leerfläche:** Text startet oben bündig; die Leerfläche darunter ist erlaubt, solange die Gesamtdichte (A3) ≥ 0,70 bleibt. Der Prüfer meldet `free.<cell>` weiterhin als **Diagnose** (Budget 30 % der Zellhöhe), aber der Hard-Fail ist die Dichte, nicht die einzelne Zelle.
- **F6 — Key/Value-Labels:** Keys links, Werte rechts auf Spaltenbreite, wenn die Meta-Rechtskante sonst nicht schließt. Nur wenn die Werte kurz und die Spalte breit genug ist.
- **F7 — Deklarierter Crop:** siehe §6; immer mit Fokuspunkt und Grund.
- **F8 — Spaltenbreite vs. Wortstreckung:** Wenn ein Meta-Block deutlich schmaler ist als der Body, ist die sauberste Lösung, die Spalte auf die Meta-Breite zu verengen und das Bild wachsen zu lassen — nicht Wörter extrem zu spreizen. Abwägung dokumentieren.
- **F9 — Caption-Ausnahmen:** Captions dürfen aus der Flushness fallen (sie stehen unter dem Bild), zählen aber zum Footer-Low.
- **F10 — Label-Umbruch:** Labels dürfen umbrechen, wenn die Spalte es erzwingt; Einzeiligkeit ist Ziel, nicht Pflicht.

---

## 8. Musterbibliothek — 4 Familien (SOLLTE, kein Zwang)

| Familie | Werke (16 KAB) | Bilder / Formate | Muster |
|---|---|---|---|
| **Portrait-geführt** | Aufbruch, Bildungsspirale, Christophorus, Impuls, Marathon, Paragraph, Platine, Scribere, Säulen, Villa Fuss (10) | 2–5; P 0,54–0,84 + L 1,15–1,78 | 3-Spalter Portrait · Meta · Body, darunter Strip; Solver für den Strip |
| **Querformat-geführt** | Arche, Bademaxx, Regenwald (3) | 3–6; alle 0,9–1,9 | Hero + Copy + Strip (gestapelte Copy) |
| **Breitband** | Gleiten, Glut, Lebensbaum (3) | 2–6; W 2,38–4,14 | Band + Copy/Stack; Solver für die Bandhöhen |
| **Zwei Bilder** | Sonderfall, keine eigene Primärzählung (Impuls, Glut) | 2 | 2-Spalter / Hero+Detail |

**Ordnungsvarianten (für 4–6 Bilder, SOLLTE):**
- **3-Spalten-Strip-Ordnung:** Die Spaltenbreiten sind die Aspekte der drei Strip-Bilder; Hero spannt Spalte 1–2, Text sitzt in Spalte 3. Beispiele: Regenwald, Bildungsspirale, Platine, Säulen.
- **5-Spalten-Ordnung:** Fünf gleiche Detailspalten; Hero spannt Spalte 1–3, Text Spalte 4–5. Beispiel: Bademaxx.
- **3-Spalten-Band-Ordnung:** Band aus drei Bildern; darunter Hero, ein höhengleiches Detail und der Text in denselben drei Spalten. Beispiel: Aufbruch.

- **Zuordnung:** Jedes Werk hat genau **eine Primärfamilie** (10 + 3 + 3 = 16). Die **Zwei-Bilder-Familie** ist ein Sonderfall, keine vierte Primärzählung: Sie gilt für Impuls und Glut, wenn das Muster mit genau zwei Bildern schlanker ist als die Primärfamilie; die Wahl wird im Deskriptor begründet.
- **Musterwahl-Matrix (SOLLTE):**
  1. Portrait vorhanden **und** ≥ 3 Bilder → Portrait-3-Spalter + Strip.
  2. Alle Bilder 0,9–1,9 **und** 3–6 Bilder → Hero + Copy + Strip.
  3. Mindestens ein Bild ≥ 1,9 **und** ≤ 3 Bilder → Breitband + Copy/Stack.
  4. Genau 2 Bilder → 2-Spalter oder Hero + Detail.
  5. Gemischte Formate → zuerst Spaltenbreiten aus den Aspekten lösen, dann Zeilenhöhen.
  6. Immer: Hero = größte Fläche; nie ein Bild verzerren, um ein Muster zu retten.
- **Strip-Solver:** `H = (Blattbreite − (n−1)·1,5 s) / Σ Aspekte`; `Breite_i = H · Aspekt_i`. Damit sind alle Bilder einer Zeile höhengleich und die Summe + Gaps = Blattbreite.
- **Breitband-Solver:** Bandhöhe aus der Summe der Breiten; Copy/Stack daneben; keine erzwungene dritte Spalte bei 3,9:1 — leere Zelle vermeiden.
- **Solver = Rechenregel, nicht Automat:** Bis ein Generator existiert, wird die Formel manuell/im Sheet angewandt; die Automatisierung ist außerhalb des Vertrags (§17).
- **KAB-Muster v3.3 (MUSS-Bausteine):** Hero-Side, Band, Stack, Hero-Left + Band, Villa-Split. Definitionen und Solver in §18.6/§18.7; Hero-Dominanz (§18.2), Copy-Spaltenraster (§18.3), Meta/Text-Flush (§18.4), Viewport-Constraint sind verbindlich. Die Muster sind **Heuristiken**, nicht das Ziel — optimiert wird nach §19.
- **Matrix ist SOLLTE:** Der Deskriptor nennt die gewählte Familie und die Begründung; Abweichungen laufen über `deviations`. Kein starres Template.
- **Die 16 KAB-Projekte** clustern in 10 portrait-, 3 quer- und 3 breitband-geführt; die Varianz ist real, aber mit 4 Familien + Solver abgedeckt.

---

## 9. Content-Schema

```json
{
  "title": "string",
  "description": "string",
  "meta": { "Ort": "string", "Jahr": "string", "Auftraggeber": "string" },
  "body": ["string"],
  "images": [
    { "src": "asset", "role": "hero|band|main|detail|portrait|strip", "caption": "string?", "alt": "string", "crop": null }
  ]
}
```

Bildrollen bestimmen die Musterwahl; `crop` ist nur bei deklariertem Crop gesetzt (`{ "fit": "cover", "position": "50% 50%", "reason": "…" }`). Die natürlichen Aspekte werden gemessen, nicht geschätzt — sie sind Solver-Eingabe.

---

## 10. Layout-Deskriptor & Validator

Jede Seite liefert einen Deskriptor (Beispiel; pro Seite in `ps-contract.json`):

```json
{
  "mode": "composition",
  "adjacency": "stacked | beside",
  "columns": [{ "name": "c1", "selectors": ["..."], "edges": ["l","r"] }],
  "rows":    [{ "name": "r1", "selectors": ["..."], "edges": ["t","b"] }],
  "gaps":    [{ "a": "selector", "b": "selector", "expected": 1.5 }],
  "cells":   [{ "name": "r1c1", "selectors": ["..."], "text": true }],
  "declaredCrops": [],
  "declaredUpscales": []
}
```

**Harte Checks (composition):** Sheet/Margin/Center, Content-Center, Footer-Gap, Typo/Gewicht/Ausrichtung, Caption, **Spalten-/Zeilen-Flushness**, **Spalten-Gaps = 1,5 s** (Zeilen fit-gebunden), **Zellzuweisung**, **Dichte (`fill ≥ 0,70`)**, Bild-Aspekt/Crop-Deklaration, Upscaling, Overlap, H-Scroll, Hero-Anteil (hart nur bei Dichte < 0,70), Hero-Sichtbarkeit (solange das Blatt im Viewport liegt).
**Harte Checks (stack):** Sheet/Margin/Center, Footer-Gap, Typo, Caption, Bild-Aspekt/Crop, Overlap, H-Scroll.
**Soft:** Labels einzeilig/fit (Puffer 4 px), At-a-glance (`max(sheet.b, footer.b) ≤ min(780 px, viewport.h)`), Dichte-Ziel (`fill ≥ 0,78`), Hero-Sichtbarkeit bei scrollenden Seiten, **Leerflächen-Diagnose** (`free.<cell>` ≤ 30 % der Zellhöhe).

**Nachbarschaft:** `stacked` → Meta über Body, geprüft wird der vertikale `text.gap`; `beside` → Meta neben Body, geprüft wird der horizontale Gap (1,5 s) und die Zeilen-Flushness; der vertikale Check entfällt dort.
**Tokens pro Familie:** Projektstudien nutzen `tokens`, Werkseiten `tokensWork` (`pageFamilies`); gleiche Rollenlogik, andere Skala.

**Toleranzen (MUSS):**

| Größe | Toleranz |
|---|---|
| Flush (Kante) | ≤ 3 px (Ziel ≤ 1) |
| Sheet-/Content-Center | ≤ 4 px |
| Footer-Gap | ≤ 2 px |
| Gap | ≤ 1 px |
| Typo | ≤ 0,05 px |
| Aspekt | ≤ 0,1 % |
| Overlap / H-Scroll | 0 |

**Abweichungen:** nur über eine `deviations`-Registry (Regel, Seite, Grund, Ablaufdatum). Keine stillen Ausnahmen.

**Messbasis (MUSS):** Text wird als **Glyphenbox** gemessen (`Range.getClientRects`), Bilder als Figure-/Img-Box. Die Feldkante bleibt die Bündigkeitsreferenz (A4); Captions sind aus der Flushness ausgenommen und im Footer-Low enthalten.

### 10.5 Audit-Protokoll (MUSS)

**Zwei getrennte Pässe, in dieser Reihenfolge:**
1. **Qualitativ (gerendert):** Reading Order (Squint), Grouping (Nähe vor Containern), Rhythm (bewusste Kadenz statt ein Wert überall), Structure (sind gleiche Karten wirklich gleichwertig?), Density, Adaptation (DOM-/Fokus-Reihenfolge = visuelle Reihenfolge), Extremes (langer Text, leere Zustände, Overlays, Sticky, Zoom).
2. **Mechanisch:** `PSAudit.run(contract)` im Browser, pro Viewport. Mechanische Evidenz nicht in Pass 1 mischen; erst nach Pass 2 synthetisieren.

**Regeln:**
- Jede Pass-1-Antwort wird mit gerendertem Wert oder Selektor belegt. **Kein bloßes „ja" als Verifikation.**
- Ein sauberer Scan beweist keine Hierarchie — er beweist nur die geprüften Axiome.
- Bericht: `summary.failed` (MUSS 0), Soft-Checks separat, Zahlen zitieren (z. B. „Gap 17,41 px, Budget 17,4").
- Zusätzlich prüfen, was der Prüfer nicht kann: Overflow, `object-position`, Container-Verhalten, Zoom 200 %, Lokalisierung.

---

## 11. Prozess für ein neues Projekt

1. **Inhalt erfassen** (§9): Titel, Beschreibung, Meta, Body, Bildrollen, **natürliche Aspekte messen**.
2. **Plan schreiben (MUSS, 4 Teile):**
   - Farben: 4–6 benannte Werte.
   - Typo: Familien, Rollen, Verhältnisse.
   - Layout: ein Satz + **ASCII-Wireframe** (alternativ zwei Varianten vergleichen).
   - Prinzipien: was diese Seite besonders macht.
3. **Plan gegen den Vertrag reviewen:** Liest sich ein Teil wie der generische Default (Cream+Serif, Acid-Accent, SaaS-Cards, ALL-CAPS-Eyebrow)? Dann ändern und begründen — erst danach bauen.
4. **Muster + Deskriptor:** Familie wählen (§8), Spatial Thesis (§3.0), Spalten aus Aspekten, Zeilen fit-gebunden, Gaps 1,5 s, Zellen zuweisen, `adjacency` setzen.
5. **Bauen:** Astro, Tokens, CSS Grid; kein Ad-hoc-Pixel.
6. **Audit:** Zwei Pässe (§10.5), Desktop-Matrix + Stack.
7. **Screenshot-Kritik:** „Spend your boldness in one place" — ein Element ist die Erinnerung, alles andere bleibt ruhig. Danach „remove one accessory": ein Dekor entfernen, das nicht dient.
8. **P0-Gate** (§16) abhaken; Abweichungen deklarieren.
9. **Mensch-Review** (Gestaltung, A11y, Marke); dann veröffentlichen.

---

## 12. A11y & Performance

- Kontrast 4,5:1; Fokus sichtbar; Tastatur; `prefers-reduced-motion`; Alt-Texte; semantische Überschriften/Figures.
- **Tastatur-, DOM- und Fokus-Reihenfolge stimmen mit der visuellen Reihenfolge überein** (MUSS).
- Keine Hover-only-Informationen; Touch-Ziele ≥ 44 px.
- Zoom 200 % und lange/leere Inhalte dürfen die Struktur nicht brechen.
- Bilder über `astro:assets` mit `widths`/`sizes`, lazy unterhalb der Falz, `width`/`height` gegen CLS.
- JS minimal; keine Animationsbibliothek ohne zwingenden Grund; Motion 150–300 ms, aus unter Reduced Motion.

---

## 13. Anti-Patterns (DARF NICHT als Default)

- Kein Crop ohne Deklaration (F7); keine Verzerrung; kein Upscale > 1,5× ohne Deklaration.
- Keine dritte Schriftfamilie; keine Schrift < 12 px; keine Ad-hoc-Pixel außerhalb der s-Leiter.
- Keine unzugewiesenen Zellen; kein H-Scroll; keine überlappenden Boxen.
- Keine stillen Ausnahmen (kein „nur hier" ohne `deviations`).
- Keine ALL-CAPS-**Eyebrow über jeder Überschrift** als Default. Kleine Labels in small-caps sind ein gemessenes Markenmittel und bleiben erlaubt.
- Kein Bruch der Spalten-/Zeilenbündigkeit für mehr Dichte. Eine unvollständige Kontur ist erlaubt; ein verschobenes Bild- oder Textfeld nicht.
- Kein SaaS-Card-Kit: identische Radien + derselbe weiche Schatten für alles, Gradient-Washes als Dekoration.
- Kein `→` an jedem Link/Button; keine Mittelpunkt-Meta-Strings als Standard; keine „WORD — fragment"-Labels als Muster.
- Keine Cream+Terracotta- oder Near-Black+Acid-Accent-Defaults, wenn der Brief nichts davon verlangt.
- Kein 12-Spalten-Dogma; keine erzwungene dritte Spalte, nur um ein Muster zu erfüllen.
- Kein Dark-Mode-Zwang (Nicht-Ziel, Anhang A).
- Keine Motion ohne Reduced-Motion-Pfad; keine Hover-only-Information.

> Diese Liste stammt teils aus `frontend-design`/`impeccable`, ist aber **prosaisch** formuliert: Sie ist Review-Leitfaden, kein Audit-Check. Nur die Punkte mit Token/Schwelle prüft `ps-audit.js`.

---

## 14. Bekannte Toleranzen (Referenzstand)

| Fall | Regel | Status |
|---|---|---|
| Balla Zeile 2 | 2,3 px Half-Leading | Toleranz (A4) |
| Balla Zeile 3 | Text oben bündig, Leerfläche darunter | Freiheit F5 |
| Sportler Meta | Feld = 430 px = Body; Glyphen 377 px | Feld bündig (A4) |
| Bubbles Desc | Blocksatz mit Wortlücken (2 Zeilen, 185 px) | bewusst, Freiheit F1 |
| Störche Desc | Desktop gestreckt | Freiheit F2 |
| Bubbles Details | quadratische Kacheln, deklarierter Crop (PDF) | Freiheit F7 |
| Bubbles Details | 169-px-Quelle, rendert 229–300 px | deklariertes Upscaling |
| Dschungel-Text | Leading-Ausgleich | Freiheit F3 |
| Werk-Previews | eigene Werk-Tokens (Body 15, Titel 30, Labels 13, Wortmarke 22,4) | Familie Werk (zwei Familien) |
| Aufbruch | Meta/Body 61 % Leerfläche in der Portrait-Zeile | Soft-Budget `free.meta/body` (F5) |
| Bademaxx/Regenwald | Copy-Leerfläche ≤ 30 % | Soft-Budget eingehalten |
| Werk-Previews | `page.glance` 851–1.388 px | soft (scrollende Werkseiten) |

**Dichte-Referenz (1440, Glyphenzeilen + Bildboxen, Stand 18.11.2026):**

| Seite | fill | Seite | fill |
|---|---|---|---|
| Balla | 0,721 | Stadttor | 0,846 |
| Bubbles | 0,867 | Störche | 0,885 |
| Dschungel | 0,881 | Bademaxx | 0,758 |
| Entwicklung | 0,898 | Aufbruch | 0,833 |
| Skydance | 0,894 | Regenwald | 0,843 |
| Sportler | 0,763 | Bildungsspirale | 0,854 |
| Platine | 0,796 | Säulen | 0,823 |

Balla (0,721) ist der Referenzfall für eine erlaubte lokale Lücke; die harte Schwelle 0,70 liegt knapp darunter, das Ziel 0,78 darüber.

---

## 15. Test des Vertrags

Drei Werk-Previews (Bademaxx, Aufbruch, Regenwald) wurden in einem **Preview-Klon** gebaut und geprüft; die Seiten selbst liegen nicht in diesem Repo. Die zugehörigen Deskriptoren stehen in `ps-contract.json` (`layouts.bademaxx`, `.aufbruch`, `.regenwald`) und sind die Referenz für Nachbauten. Ergebnisse:

- **Bademaxx:** 5-Spalten-Ordnung; Hero spannt Spalte 1–3, Text Spalte 4–5; darunter fünf gleiche Detailbilder (das 3:2-Bild deklariert auf 4:3 beschnitten) — `fill` 0,758, 0 hart.
- **Aufbruch:** 3-Spalten-Ordnung; Band aus 4-3-2, darunter Hero 1 + das auf 0,662 beschnittene Detail 5 + Text — `fill` 0,833, 0 hart; Hero-Anteil 1,01 ist soft, weil die Dichte ≥ 0,70 liegt.
- **Regenwald:** 3-Spalten-Ordnung; Hero spannt Spalte 1–2, Text sitzt in Spalte 3, Strip 2-3-4 füllt dieselben Spalten — `fill` 0,843, 0 hart.
- **Bildungsspirale:** 3-Spalten-Strip-Ordnung; Hero 1 (1,359) spannt 1–2, Text in 3, darunter drei Portraits (0,75/0,836/0,749) — `fill` 0,854, 0 hart.
- **Platine:** 3-Spalten-Strip-Ordnung; Hero 1 (1,333) spannt 1–2, Text in 3, darunter 2-3-4 (1,34/0,7/1,428) — `fill` 0,796, 0 hart.
- **Säulen:** 3-Spalten-Strip-Ordnung; Hero 1 (1,776) spannt 1–2, auf 1,519 beschnitten (erste Zeile unterkantengleich), Text in 3, darunter 2-3-4 (0,563/1,471/1,51) — `fill` 0,823, 0 hart.

Verifiziert bei 1440 (composition) **nach** `document.fonts.ready` und Bildload. Spalten/Zeilen der sechs Layouts sind bündig (Aufbruch: c1–c3; Regenwald/Bildungsspirale/Platine/Säulen: c3; Bademaxx: fünf gleiche Strip-Spalten). Der Footer-Gap kann im MCP-Browser um den 4/3-`vw`-Faktor abweichen; bei DPR 1 entspricht `3vw` der Vertragsformel. 1920/1366 und Stack sind für die neuen Layouts noch nicht nachgemessen.

---

## 16. P0-Gate & QA-Checkliste

**P0 (MUSS — ohne diese Punkte keine Abgabe):**
- [ ] Familie (PS/Werk) und Tokens gewählt; keine dritte Familie.
- [ ] Spatial Thesis (5 Sätze) und Musterwahl im Deskriptor; `adjacency` gesetzt.
- [ ] Content-Schema vollständig; alle Bild-Aspekte gemessen.
- [ ] `PSAudit.run(contract)` bei 1920/1440/1366 und 1200/1024 **nach Font- und Bildload**: `summary.failed == 0`.
- [ ] Dichte `fill ≥ 0,70` hart geprüft; `density.target` (0,78) soft berichtet.
- [ ] Soft-Checks berichtet (`free.*`, `page.glance`, Labels), nicht verschwiegen.
- [ ] `deviations` leer oder vollständig begründet.
- [ ] A11y: Fokus, Kontrast, Reduced Motion, Alt-Texte, Touch-Ziele, Reihenfolge.
- [ ] Screenshot-Kritik durchgeführt; genau eine Kühnheit.

**Quality Bar (beantwortet der Vertrag diese fünf Fragen?):**
1. Welche Oberfläche/Familie ist es?
2. Was bleibt aus den Referenzen erhalten?
3. Was darf nicht kopiert werden?
4. Welche Tokens, Gaps und Muster sind bindend?
5. Was würde das erste Artefakt im Review durchfallen lassen?

**Abnahme-Satz:** Ein zweiter Agent kann das erste Artefakt bauen, **ohne nachzufragen**.

---

## 17. Außerhalb des Vertrags (vorerst)

- Mobile-Modus (≤ 900 px) als eigener Modus; 768/390 sind bis dahin Smoke-Checks.
- 2560 px / Ultra-Wide / 4K; Bild-Upscaling oberhalb 1,5×.
- Automatischer Solver/Generator (die Solver-Formeln gelten, die Automatisierung nicht).
- Dark Mode, Motion-System, i18n.
- Inhaltsredaktion, neue Assets, andere Site-Seiten.

---

## 18. KAB-Amendment v3.3 — Width first, Viewport, Hero-Dominanz (normativ)

Gilt für alle KAB-Seiten (`kabp`, `kabs`, Basis **und** Dim). Ergänzt A2/A3/A5/A7; bei Konflikt gilt die strengere Regel. Alles aus v3.2 bleibt gültig.

### 18.1 A11 — Width first (Desktop)
- Zuerst Breite, dann Höhe. Das Blatt wird nur so weit verengt, wie ein Bild-Constraint es erzwingt (i. d. R. ein Hochformat).
- Hochformat-Hero: Hero links, Copy rechts; Details als dritte Spalte oder in Zeilen darunter. Kein full-width-Hero, der das Blatt unter ~60 vw drückt, wenn Side-by-Side möglich ist.
- Schmale Blätter (< 60 vw) nur, wenn A12 (Hero-Dominanz) es erzwingt; im Deskriptor deklarieren.

### 18.2 A12 — Hero-Dominanz & Viewport
- Der Hero ist das **flächengrößte** Bild: Hero-Fläche ≥ 1,3 × jedes andere Bild (Ziel 1,4×).
- **Hero ist optional:** Ein Werk darf ohne Hero layouten; dann tragen die Details und die Copy die Komposition.
- **Hero-Viewport-Fit (MUSS):** Wenn ein Hero vorhanden ist, wird seine Fläche maximiert, solange **Hero + Titel + Subtitel (Description)** gleichzeitig im Ziel-Viewport (1920×953) sichtbar bleiben. Der Hero darf dafür kompakt skaliert werden; kein Crop, keine Verzerrung.
- Der Hero darf kompakt skaliert werden; Dichte hat Vorrang vor „Hero füllt den Viewport".
- **Viewport (MUSS):** Jedes Bild passt bei 100 % Zoom vollständig in den Viewport (gerenderte Höhe ≤ 100 svh).
- `hero_fit` ist Default: `W = min(82vw, 100svh · fitAR)`; `fitAR` = Minimum über alle Bildrollen (Hero, Zeilen, `copy_image`).
- Eine reine Bandzeile (alle Bilder höhengleich) ist nur zulässig, wenn der Hero darin die größte Fläche hat; sonst Stack / Hero-Left.

### 18.3 A13 — Bündigkeit der Copy-Zeile
- Copy-Zeilen übernehmen exakt das Spaltenraster der referenzierten Bildzeile: `grid-template-columns =` Aspekte dieser Bildzeile. Meta in Spalte 1, Body in den übrigen.
- Meta steht unter der **schmaleren**, Body unter der **breiteren** Spalte. Keine freien Prozentwerte (z. B. 34/66), wenn Bildspalten darüber existieren.
- Bei nur einem Detailbild braucht die Copy-Zeile **zwei** Spalten (1:2), sonst kollabiert Meta auf 0 px.
- Copy-Unterkante = Unterkante der zugehörigen Bildzeile (Hero bzw. Zeile).
- **Flush (MUSS):** Jedes Copy-Feld ist links/rechts bündig mit genau einer Spalte. Ein Span über mehrere Spalten ist nur zulässig, wenn er an der linken Kante der ersten und der rechten Kante der letzten Spalte flush ist (voller Span). Ein 1,5-Spalten-Span ist ein Fehler.
- **Lesefluss (SOFT):** Meta steht links vom Body; ist das nicht realisierbar, steht Meta über dem Body. Meta nie rechts vom oder unter dem Body.

### 18.4 A14 — Meta-/Text-Flush und Abstandsverteilung
- **MUSS:** Meta- und Textfeld sind mit ihrer Zeile/Zelle **oben und unten bündig**. Spannt ein Feld über mehrere Zeilen (z. B. Mosaik), wird es gestreckt; F5 (Leerfläche unter dem Text) entfällt.
- Benötigter Vertikalraum wird **gleichmäßig** auf `Desc → Label 1` und alle `Label → Label`-Gaps verteilt (± 1 px). Kein einzelner Großabstand. Der Text kann dafür `justify-content: space-between` nutzen.
- `ink = Σ Höhen(Titel, Desc, Labels) / Meta-Höhe` ist **Diagnose** (Ziel 0,75), kein Hard-Fail: bei gespannten Feldern ist die gleichmäßige Verteilung wichtiger als ein hoher Ink-Wert.
- **Horizontale Zentrierung (nur zwischen Inhalt):** Ein Textfeld wird nur horizontal zentriert, wenn **links und rechts davon befüllte Inhaltsspalten** stehen (z. B. Marathon/Säulen-Mosaik: Bild | Meta | Bilder). Ist das Feld am Rand — nur eine Seite befüllt — bleibt der Tintenblock **linksbündig** (z. B. Glut, Christophorus-Band).
- **Vertikale Bündigkeit:** Das Textfeld füllt die Zeilenhöhe; seine Unterkante ist bündig mit der maßgeblichen Bild-/Zeilenunterkante (Glut: Panorama; Säulen: Hochformat der ersten Spalte; Band: Bildzeile). Gestreckt wird über Feldhöhe/Flex, nicht durch Verschieben des Feldes.
- **Band-Copy:** Meta steht in der Spalte, deren Bildbreite zur Meta-Breite passt; Body spannt die übrigen Spalten (mind. 2). Passt die Breite nicht, wird die **Bildreihenfolge deklariert getauscht** (z. B. Querformat vor Hero), statt freie Prozentwerte zu verwenden. Copy-Felder sind in dieser Zeile oben/unten bündig und vertikal zentriert.
- Copy-Felder stehen als **Band in EINER Zeile** (Meta | Body), damit die Rechteckdichte maximiert wird. Gestapelt (Meta über Body) nur als deklarierte Ausnahme, wenn der Body es erzwingt und die Dichte (A3) gehalten wird.
- `wc-desc` darf nach einem Komma umbrechen (`white-space: pre-line`), wenn die Maßangabe sonst die Zeile sprengt.

### 18.5 A15 — Deklarierte Crops / Konfliktregel
- Crops nur über `declared.crops` (Seite, Selektor, Ziel-Aspekt, Grund, Freigabe).
- Crops sind das erlaubte Mittel, wenn Zeilen- und Spaltenbündigkeit mit natürlichen Aspekten unvereinbar sind (z. B. Hochformat auf Hero-Höhe 0,57; Hero auf 0,9).
- Kein Crop als Rettungsmittel für ein schlechtes Raster; kein undeklarierter Crop.

### 18.6 KAB-Muster (verbindliche Beispiele)
- **Hero-Side:** Hero | Copy (Meta/Body) in Zeile 1; Details in Spalte 3 (Hochformate) und/oder Zeilen darunter. Copy-Unterkante = Hero-Unterkante.
- **Band:** Hero + Details in einer Aspekt-Zeile (höhengleich), Copy-Zeile darunter; Copy-Spalten = Bandspalten, Meta unter der passenden Bildspalte, Body über die übrigen; bei Breiten-Mismatch Bildreihenfolge deklariert tauschen (§18.4).
- **Stack:** Hero links über alle Detailzeilen, Details rechts in EINER Spalte gestapelt, Copy darunter. Hero-Höhe = Σ Detailhöhen + Gaps; erste Detail-Oberkante = Hero-Oberkante, letzte Detail-Unterkante = Hero-Unterkante.
- **Hero-Left + Band:** Hero | Copy oben; alle Details als Band darunter; Blatt bleibt breit.
- **Villa-Split:** Zwei gleiche Spalten; Meta/Bild/Body in Spalte 2; Bild zwischen Meta und Text; `W ≤ 100svh · 2 · heroAR / (1 − gap)`.
- **Dim:** muss sich in Zeilen- und/oder Spaltenzahl signifikant von der Basis unterscheiden; dieselben Constraints gelten.

### 18.7 Fit-Solver (verbindlich)
- Zeile: `rowFactor = Σ ar_i / (1 − gapFrac · (n−1))`.
- Stack: `s = (1/heroAR − gapFrac/(1−gapFrac) · (C−1)) / (Σ 1/ar_i + 1/heroAR)`; `fit = min( heroAR/((1−s)(1−gapFrac)), ar_i/(s(1−gapFrac)) )`.
- `copy_image`: `fit = min(…, 1 / copy_image_h)`.
- `W = min(82vw, 100svh · fit)`; `document.scrollWidth == clientWidth`.
- Messwerte: Kanten ≤ 3 px; Hero flächengrößtes Bild; jedes Bild ≤ 100 svh; Meta/Text oben/unten bündig; Label-Gap-Streuung ≤ 1 px; Meta-Ink als Diagnose.

### 18.8 Audit-Checkliste (MUSS je Seite)
1. Jedes Bild ≤ 100 svh, kein H-Scroll, keine Überlappung.
2. Spalten: linke/rechte Kanten ≤ 3 px; Zeilen: obere/untere Kanten ≤ 3 px.
3. Hero-Fläche ≥ 1,3 × jedes andere Bild.
4. Meta/Text oben/unten bündig; Label-Gaps gleichmäßig; Meta-Ink nur berichten.
5. Dim ≠ Basis in Zeilen-/Spaltenzahl.
6. Crops vollständig deklariert.

---

## 19. Optimierung — das beste gültige Layout, nicht das erste (MUSS)

**Ziel:** Unter allen harten Constraints (§1, §18) wird das Layout mit dem höchsten Nutzwert gesucht. Ein bloß „gerade noch gültiges" Layout ist eine Abgabe-Verletzung.

### 19.1 Zielfunktion (lexikografisch)
1. **Filter:** Alle harten Constraints (§1, §18, A1–A14) prüfen; sie werden nie für die Zielfunktion gebrochen.
2. **Primär:** A3 `fill = Tinte / BBox` maximieren. Tinte = Σ Bildboxen + Σ Glyphenzeilen; BBox = Union der Inhaltskanten. Keine Blockboxen, Polster oder leeren Zellen zählen.
3. **Tie-Breaker in dieser Reihenfolge:** (a) höherer Hero-Anteil, sofern A12 erfüllt; (b) kleinere Label-Gap-Streuung; (c) kleinere lokale Leerfläche; (d) höherer Meta-Ink (Diagnose); (e) einfacheres Muster (weniger deklarierte Spans).
- Ein Kandidat, der nur durch Verletzung von Lesbarkeit, Aspekt, Crop, Overlap oder A2 gewinnt, ist ungültig.

### 19.2 Suchraum (endliches Raster)
- **Struktur:** alle Muster (§8, §18.6) und deklarierten Spans; Spalten 3–6; Zeilen 2–6; Copy links/rechts/oben/unten; Meta/Body-Reihenfolge; Hoch-/Querformat-Reihenfolge; Hero-Anteil.
- **Feinraster:** Spaltenbreiten, Fraktionen und Splits in 5-%-Schritten; Alignment top/center/bottom; deklarierte Crops bleiben fix.
- **Prüfpflicht:** pro Musterfamilie mindestens ein strukturell anderer Kandidat; zusätzlich alle 1-Nachbarn des aktuell besten Kandidaten (genau eine Parameteränderung), bis keine Verbesserung mehr eintritt (lokales Optimum). Bei budgetiertem Abbruch wird `stopReason` dokumentiert.
- Musterbibliothek und Solver (§18.7) sind **Kandidaten-Generatoren/Heuristiken**, nicht das Ergebnis.

### 19.3 Nachweis (MUSS)
- Jede Seite trägt im Deskriptor (Frontmatter) einen `optimization`-Block:
  - `status: optimized`, `viewport: [w, h]`.
  - `candidates`: mindestens 3, davon mindestens 1 strukturell anders; je `{ id, pattern, fill, heroShare?, chosen? }`; genau ein `chosen: true`.
  - `search: { grid, evaluated, exhausted, stopReason? }`; `evaluated ≥ candidates.length`.
- `chosen.fill` muss der gemessenen A3-Dichte der gerenderten Seite auf ±0,01 entsprechen und das Maximum der Kandidaten sein.
- Ohne vollständigen Block: **keine Abnahme** (hart). Ausnahme nur als deklarierte Legacy-Seite in `ps-contract.json.optimization.legacyPages`; eine Legacy-Seite muss bei der nächsten Layout-Änderung migriert werden.
- `summary.failed == 0` ist notwendig, aber **nicht hinreichend**: ohne Optimierungsnachweis ist die Seite nicht abgenommen.

### 19.4 Viewports
- Ziel-Viewport 1920×953; zusätzlich 1440×900 auf Gültigkeit prüfen. Ist das Optimum viewportabhängig, wird der Ziel-Viewport deklariert und die Abweichung begründet.

### 19.5 Anti-Gaming
- Dichte wird nur aus tatsächlicher Tinte (Bildboxen + Glyphenzeilen) berechnet; keine Blockboxen, Polster, Skalierungs- oder Crop-Tricks.
- Bilder dürfen nicht beschnitten, verzerrt oder hochskaliert werden, um `fill` zu erhöhen; A12/Hero und Lesbarkeit bleiben hart.

### 19.6 Durchsetzung
- `npm run audit:optimization` prüft alle Werk-Deskriptoren: fehlender Block (außer Legacy), <3 Kandidaten, `chosen` nicht Maximum, unvollständige Suche oder `fill` außerhalb der Toleranz → Exit 1.
- `npm run measure:fill -- <slug>` misst die A3-Dichte der gerenderten Seite und vergleicht sie mit `chosen.fill` (±0,01) → Exit 1 bei Abweichung.
- Vor jedem Commit einer Layout-Änderung müssen beide Audits für die geänderte Seite grün sein.

---

## Anhang A — Herkunft & Nicht-Ziele (Research, Stand 17.11.2026)

**Übernommen (Struktur/Sprache/Prozess):**

| Quelle | Übernommen | Nicht übernommen |
|---|---|---|
| `nexu-io/open-design@reference-design-contract` | Evidenz-Konfidenz (`observed/provided/inferred`), Keep/Change/Do-not-copy, eine Stance, P0-Gate „zweiter Agent baut ohne Nachfragen", Handoff-Kürze | Stil-Ableitung aus fremden Screenshots |
| `anthropics/skills@frontend-design` | Plan (4 Teile + ASCII-Wireframe), Review vor Build, „boldness in one place", Screenshot-Kritik | AI-Tells als Prüfkriterium, Copywriting |
| `bergside/awesome-design-skills@editorial` | „jede Regel an Token/Schwelle/Beispiel", MUSS/SOLLTE, QA-Checkliste | Fonts, Farben, Component-States |
| `julianoczkowski/designer-skills@design-tokens` | Token-Namensschema, Spacing-Formel-Idee, Line-Height-Bereiche, „Bestand scannen, dann erweitern" | Dark-Mode-Pflicht, Radii/Shadows/Motion |
| `owl-listener/designer-skills@layout-grid` | Glossar (Modular/Compound), „Grid dokumentieren", intentional grid-breaking | 12-Spalten-Dogma |
| `pbakaus/impeccable` (lokal, `reference/layout.md`) | Zwei-Pass-Audit, Spatial Thesis (5 Punkte), „kein bloßes Ja", Verify-Liste | Squint-Automatisierung (nur qualitativ übernommen), CSS-Heuristik-Detector |
| `arvindrk/extract-design-system` | `raw → normalized → Artefakt`, „nichts inferieren" | Fremde Sites, Projektdateien schreiben |

**Nicht-Ziele (bewusst):** Dark Mode, Motion-System, Component-Bibliothek, AI-Layout-Generierung als Ersatz für Solver/Validator, 12-Spalten-Raster, visuelle Regression über Screenshot-Diffs (noch nicht).

**Fazit:** ~70 % sind gelöste Räder (Tokens, Skala, Grid, A11y, Prozess) und werden wiederverwendet. ~30 % sind custom und bleiben hier: Flushness mit Toleranz, **Dichte (Ink/BBox)**, No-Crop-Invariante, Hero-Anteil, bildgetriebene Muster, Strip/Band-Solver, Playwright-Geometrieaudit. Die Dichte-Metrik liefert kein geprüftes Skill; sie kommt aus dem Balla-Befund (hohe Füllung trotz leerer Ecke).

---

## Anhang B — Werkzeuge

| Datei | Rolle |
|---|---|
| `docs/projektstudien-contract/Contract.md` | normativ (dieses Dokument) |
| `docs/projektstudien-contract/ps-contract.json` | Tokens, Toleranzen, Seiten-Deskriptoren, `deviations` |
| `docs/projektstudien-contract/ps-audit.js` | Browser-Prüfer; exponiert `PSAudit.run(contract)` und `PSAudit.measure(contract)` |
| `.opencode/skills/projektstudien-contract/SKILL.md` | Prozess-Skill: Trigger, Ablauf, P0-Gate; verweist hierher |

**Audit-Aufruf:** Seite im Browser laden → `page.addScriptTag({ path: 'docs/projektstudien-contract/ps-audit.js' })` → pro Viewport `page.evaluate(() => PSAudit.run(contract))`. Der Prüfer erwartet die `ps-*`-Struktur: Root `.ps-detail`, darin ein direktes `div[class^="ps-"]` als Blatt, Text in `[class*="-text"]`, Seiten in `[class*="-side"]`, plus `.site-foot`. Neue Templates übernehmen diesen Wrapper; Spalten/Zeilen/Zellen kommen aus dem Deskriptor, der Root nicht.

**Caveat:** Die Skill-Recherche hat den Stichtag 17.11.2026. `pbakaus/impeccable@layout` existiert nicht als eigenes Paket; bewertet wurde die lokal installierte Referenz. Die Werk-Tokens sind `provided`, nicht an echten Werkseiten gemessen.

---

## 20. KAB-Amendment v3.7 - A2 als Gate, A/B als eigenstaendige Raster (MUSS)

Gilt fuer alle KAB-Seiten (`kabp`, `kabs`, Basis und Dim). Verschaerft §18/§19; bei Konflikt gilt die strengere Regel.

1. **A2 ist ein Filter, keine Kennzahl.** Jeder Kandidat wird vor der Dichtemessung gegen A2 geprueft: Flush <= 3 px, Copy-Zeile = Spaltenraster der Bildzeile, Meta/Body an genau einer Spalte (Span nur voller Span), Bild <= 100 svh, kein Overlap/H-Scroll. Ein Kandidat mit A2-Fehler ist ungueltig; `fill` wird fuer ihn nicht verglichen.
2. **Deskriptor Pflicht.** Jede KAB-Seite deklariert ihr Raster (`layout: { rows, cols, copyRow, metaCol, bodyCol, family }`). Der Pruefer (`scripts/kab-audit.mjs`) misst das gerenderte DOM gegen diese Deklaration.
3. **A/B sind eigenstaendig.** Dim muss sich in Zeilen- und/oder Spaltenzahl sowie Copy-Position signifikant von der Basis unterscheiden; die gleiche Anordnung mit anderem Modusnamen ist kein B.
4. **Meta-Abstaende normiert.** Titel->Beschreibung, Beschreibung->Label 1 und alle Label-Gaps haben denselben Wert `--meta-space` (Streuung <= 1 px). Bei nebeneinanderliegenden Feldern wird die Resthoehe ueber diese gleichen Abstaende verteilt, sodass Meta-Unterkante = Body-Unterkante; bei gestapelter Copy ist Meta->Body exakt `2 * --meta-space`.
5. **Keine Kanten-Hacks.** `align-self`, negative Margins oder Transform duerfen keine Flush-Kante erzeugen. Kanten entstehen aus Raster + Spans.
6. **Hochformate brauchen Desktop-Raster.** Ein Layout, das nur aus einer schmalen vertikalen Spalte besteht, ist fuer Mobile zulaessig, auf Desktop aber ungueltig (A11: Width first; mindestens zwei Hauptspalten, ausser A12 erzwingt es und es ist deklariert).
7. **Vollstaendigkeit.** Alle Bilder der Galerie werden gerendert; `groupRows`-Restbilder (`asideImg`) und `duo`-Slices duerfen nicht verschwinden.
8. **Durchsetzung.** `npm run audit:kab` muss 0 Fehler liefern; `optimization-audit` bleibt Metadatencheck, ersetzt A2 nicht.
---

## 21. KAB-Amendment v3.8 - Hero und Website-Titel im ersten Viewport (MUSS)

Gilt fuer alle KAB-Seiten (`kabs`, `kabp`, Basis und Dim). Verschaerft §18/§20; bei Konflikt gilt die strengere Regel.

1. **Harter Viewport-Constraint H0.** Bei 100 % Zoom muss das Hero-Bild zusammen mit dem Website-Titel und dem Untertitel vollstaendig im ersten Viewport sichtbar sein, ohne Scrollen. Ziel-Viewports: 1920x953 und 1440x900; zusaetzlich 1366x768 pruefen.
2. **Fit-Formel.** Fuer KAB gilt `W = min(82vw, (100svh - H_chrome) * fitAR)`; `H_chrome` ist die gemessene Hoehe aus Header (Titel + Untertitel) und Abstand zum Blatt (aktuell 160 px). Das gesamte Blatt skaliert mit `W`; Bilder, Gaps und Spalten bleiben proportional.
3. **Konsequenz fuer das Raster.** Ein Hochformat-Hero wird hoehenbegrenzt, ein Querformat-Hero breitenbegrenzt. Detailbilder und Text duerfen deshalb nur noch **links oder rechts vom Hero** oder **unter dem Hero** stehen. Keine Bild- oder Textzeile oberhalb des Hero.
4. **Erlaubte Strukturfamilien (KAB).**
   - **F1 Hero + Details links + Text unten**
   - **F2 Hero + Details rechts + Text unten**
   - **F3 Hero + Text links + Details unten**
   - **F4 Hero + Text rechts + Details unten**
   - **F5 Hero + Textband unten + Details darunter** (z. B. Schichtungen A)
   Meta/Body **nebeneinander** oder **untereinander** ist eine Copy-Variante, keine neue Strukturfamilie. Die Wahl richtet sich nach Laenge von Meta-Beschreibung und Body.
5. **A/B-Eigenstaendigkeit bleibt.** Dim muss sich in Strukturfamilie, Zeilen-/Spaltenzahl oder Copy-Position signifikant von der Basis unterscheiden. Reine Bildreihenfolge oder nur ein anderer Modusname ist kein B.
6. **Audit.** `npm run audit:kab` prueft zusaetzlich: `headerBottom + heroHeight <= viewportHeight` (Toleranz 1 px) und keine Inhalte oberhalb des Hero. Ein Kandidat, der H0 verletzt, ist ungueltig, unabhaengig von `fill` oder Hero-Anteil.
7. **Analysepflicht.** Vor dem Umbau wird jede KAB-Seite einer der Familien F1-F5 zugeordnet; Seiten ausserhalb dieser Familien werden als deklarierte Ausnahme oder als Umbaukandidat gefuehrt.
---

## 22. Audit-Synchronisierung v3.9 - Musterbibliothek, Viewport, Dichte (MUSS)

Ergaenzt §18/§21; bei Konflikt gilt diese Regel.

1. **H0 ist hart.** `audit:kab` prueft: Website-Titel + Untertitel + Hero liegen bei 100 % Zoom im Ziel-Viewport (`hero.bottom <= innerHeight`, `header.bottom <= innerHeight`). H0 schlaegt die alte Hero-Anteil-Regel.
2. **A2 bleibt hart.** Flushness, Spalten-/Zeilenkanten, Meta/Body-Buendigkeit und Overlap bleiben Fehler. A2 wird nie fuer Dichte oder Hero gebrochen.
3. **Dichte ist Diagnose, kein Gate.** `fill` wird weiter gemessen und als Optimierungsziel berichtet, ist aber kein Hard-Fail, solange das Layout einem gueltigen Bibliotheksmuster entspricht.
4. **Hero-Anteil ist Diagnose.** `hero < 1,3` ist kein Fehler mehr. Ausnahmen sind zulaessig fuer S2/S3/S5 (gleich grosse Bilder, Mosaic, Portraitgrid) und fuer Muster, bei denen H0 den Hero begrenzt.
5. **Musterfamilie wird mitgefuehrt.** Der Audit ordnet jede Seite einer Familie aus `scripts/layout-patterns.mjs` zu: K1, K2, K3 oder S1-S5. Unbekannte Modi sind `CUSTOM` und muessen als neuer Sonderfall deklariert werden.
6. **Kandidatengenerierung.** Kanonische Muster K1-K3 werden zuerst getestet; Sonderfaelle folgen nur, wenn ihre Mindest-Bildanzahl erfuellt ist. Kein gueltiger Kandidat => `NEW_SPECIAL_REQUIRED`.
7. **Ausgabe.** `npm run audit:kab` zeigt pro Seite Muster, Fill, Hero-Ratio und die Fehlerklassen (H0, A2/Flush, Overlap, H-Scroll, >100svh, Bildanzahl).