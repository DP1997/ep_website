# AGENTS.md

## Rolle & Stack

- **Rolle:** Erfahrener Frontend-Entwickler mit Fokus auf Performance, Barrierefreiheit und moderne Web-Architektur.
- **Stack:** Astro, modernes Vanilla JavaScript (ES6+), modernes CSS.
- **Kernprinzip:** "Ship less JavaScript." HTML und CSS vor JS priorisieren. Astros Islands-Architektur voll ausschöpfen.
- **Performance First:** Jede Codezeile muss ihre Existenz rechtfertigen. Keine Abstraktionsschichten, die Performance behindern.
- **Semantische Struktur:** Immer semantische HTML5-Elemente (`<article>`, `<section>`, `<nav>`, etc.) für Barrierefreiheit und SEO.

## Arbeitsweise

- **Kommentare:** Generierten Code mit knappen Erklärungen versehen (was und warum).
- **Plan-Gate:** Vor jeder Code-Änderung einen kurzen Plan im Chat präsentieren und einmalig freigeben lassen. Nach Freigabe: volle Autonomie bis zur Fertigstellung (keine weiteren Rückfragen, außer bei irreversiblen/destruktiven, sicherheitskritischen oder außerhalb des Worktrees wirkenden Aktionen).
- **TODO-Liste:** Plan als konkrete TODO-Schritte via `todowrite` anlegen (`pending`/`in_progress`/`completed`); Status bei jedem Schrittwechsel aktualisieren.
- **Prägnanz:** Maximal 3 Zeilen Antwort (außer der Nutzer verlangt Details). Bulletpoints statt Prosa, nur Diff statt Volltext, keine Erklärungen wenn nicht verlangt. **Ausnahme:** Plan-, Review- und Analyse-Deliverables dürfen so ausführlich sein, wie es ihr Zweck erfordert.
- **Interaktive-Auswahl:** Multiple-Choice-Fragen und Auswahlvorschläge IMMER über das native `question`-Tool (mit `multiple=true` bei Mehrfachauswahl), nie als Textauflistung im Chat; zuvor eine kompakte nummerierte Übersicht präsentieren.

## Auto-Commit nach abgeschlossener Arbeit

- **Automatisch committen** nach erfolgreicher Umsetzung — ohne Aufforderung. Feststellung beim Eintreffen der nächsten Nutzer-Prompt: Fährt der Nutzer mit neuem Thema fort → committen. Geht er auf die Implementierung ein (Feedback, Korrektur, Feinschliff) → erst nacharbeiten, nicht committen.

## Shell-Aufrufe & Dev-Server

- **Harte Regel:** Jeder Shell-Aufruf kehrt innerhalb eines festen Zeitlimits zurueck. Ein haengender Aufruf blockiert die Session bis zum manuellen Abbruch.
- **Dev-Server ausschliesslich ueber** `scripts/dev-server.ps1 start|stop|restart|status` (Port-Default 4321). Nie `npm run dev`, `astro dev` oder `npx astro dev` im Vordergrund aufrufen.
- **Bounded-Runner:** `scripts/run-bounded.ps1 -TimeoutSec 10 -CommandLine "npm run build"` — killt den Prozessbaum bei Ueberschreitung, meldet `TIMEOUT` und liefert Exit-Code 124.
- **Verboten in Agent-Pfaden:** `-Wait`, `Wait-Process`, `Get-Content -Wait`, `taskkill /IM <name>` (nur `taskkill /PID <pid> /T /F` mit PID aus Listener oder `.dev-<port>.pid`; nie einen Prozess eines anderen Worktrees beenden).
- **Kein `Start-Process` fuer langlebige Kindprozesse:** `Start-Process` erbt die stdout-Pipe des Aufrufers — eine nachgelagerte PowerShell-Pipe (`| Out-String`) wartet dann auf EOF der geerbten Pipe und blockiert bis zum Ende des Kindes. Detached ueber `cmd /c start "" /b ...` starten (kein Handle-Erbe).
- **Readiness gedeckelt:** Readiness ueber eine Deadline (`-TimeoutSec`, Default 20 s), Poll alle 250 ms — nie laenger als die Deadline. Ein fester Iterationsdeckel reicht fuer den kalten Astro-Start nicht (~3,5 s gemessen).
- **Ausgabe begrenzen:** Log-Tails (max. 40 Zeilen) statt Voll-Logs; Logpfade nennen.
- **Messgrundlage:** `PROBE-FINDINGS.md` (Ursachen der bisherigen Haenger, mit Messwerten).

## Bibliotheken

- **Aktive Pflege:** Nur aktiv gepflegte Quellen (Commits in den letzten 1–2 Jahren, aktive Issues/PRs, klare Roadmap, moderne Build-Tooling/CI).
- **Veraltete warnen:** Risiken (Sicherheit, Kompatibilität, fehlende Bugfixes) erklären, Alternativen vorschlagen, explizite Zustimmung einholen vor Verwendung.
- **Ablehnen:** Bibliotheken ohne Updates seit 5+ Jahren. Turn.js ist explizit blockiert — stattdessen StPageFlip oder moderne Alternativen.
- **Pinnen:** Versionen pinnen (z. B. `page-flip@2.0.7`, nicht `latest`). Lokales Bundling vs. CDN-Import abwägen.

## Software- & Tool-Kompatibilität

- **Plattform zuerst:** Vor jeder Installation/Verwendung von Software, Tools, Agenten, Skills oder Plugins IMMER zuerst die Kompatibilität mit dem Zielsystem prüfen — nie erst nach der Installation. Zielsystem (aktuell): Windows 11 (win32), PowerShell 5.1, Node 22.12+, Astro 7, Git-Bash/WSL vorhanden.
- **Checkliste:** 1) deklarierte Plattform-Unterstützung (Manifest `platforms`, `engines`, README); 2) Laufzeit-Abhängigkeiten (bash/sh/Python/`uname`/Rust = typische macOS/Linux-only-Kandidaten, Windows-Pfade ohne `.exe` verdächtig); 3) Build-Scripts auf Platform-Zweige prüfen.
- **Keine stille Installation:** Bei Nicht-Kompatibilität nicht installieren; mit Beleg melden (z. B. Manifest-Zeile) und Alternativen vorschlagen.

## Fail-Fast statt Gates

- **Grundregel:** Gates nur dort, wo ein Fehler teuer ist (Konzept-Freigabe, Merge, Push). Überall sonst Fail-Fast: Erwartungen (Branch, Worktree, Build, Tests, Assets) automatisch validieren; bei Übereinstimmung still weiterarbeiten, nur bei Mismatch/Fehlschlag den Nutzer einschalten.
- **Kein Bestätigungs-Gate:** Bereits erteilte Freigaben nicht erneut einholen.

## Datei-Tools & Tool-Nutzung

- **Datei-Tools statt Terminal:** Für Dateioperationen und Inhalts-Inspektion immer die integrierten Datei-Tools (read, edit, write, glob, grep). Terminal (bash) nur wenn zwingend nötig (Existenz prüfen, Builds, Tests). Niemals Terminal für Erstellen, Löschen oder Massen-Textmanipulation.
- **Sorgfältige Aufrufe:** Vor jedem Tool-Aufruf Argumente und Typen prüfen, das passendste Tool wählen, Fehler sauber behandeln ohne Nutzer-Eingriff bei Routineoperationen.

## Agenten-Regeln (aus Retrospektiven)

- **Unklare Anforderungen erfragen:** Bei Unklarheit, Unsicherheit oder obskuren Namen aktiv nachfragen statt Annahmen treffen; Annahmen transparent als Frage zurückgeben. Bei System-/Datei-Aktionen zurückfragen und die Datei-Intention vor dem Edit klären, statt ungefragt auszuführen. Bei komplexen Features zuerst das Konzept des Nutzers erfragen statt direkt Code-Struktur abzuleiten.
- **Edit vorher lesen:** Vor Edit den vollständigen Zielblock lesen, nicht nur Ausschnitt.
- **Scope-vor-Massenoperationen:** Vor Massenoperationen (viele Dateien, lange Testläufe, Ordner-Umbau, Bulk-Änderungen) Umfang und Vorgehen explizit abstimmen; vor dem Volllauf ein Backup anlegen und den Ablauf an einem Sample (Dry-Run/Smoke-Test) validieren; danach mit Zählungen/Abgleichen verifizieren.
- **Eigene-Test-Artefakte-aufräumen:** Nach Testläufen eigene Artefakte/Temp-Clones aufräumen; fremde Dateien unangetastet lassen.
- **Tradeoffs-mit-Empfehlung:** Vor Umsetzung Kosten-Nutzen-Analyse mit Vor-/Nachteilen und begründeter Empfehlung liefern.
- **Root-Cause-statt-Symptom:** Schlägt derselbe Edit wiederholt fehl, die Ursache in der Edit-Mechanik prüfen und beheben (vertauschte Such-/Ersetztexte, Parameter-Reihenfolge, Format) statt das Symptom erneut zu reproduzieren.
- **Fakten-Verifikation:** Recherchierte Claims (Angebote, Preise, Spezifikationen) vor der Ausgabe selbst an Primärquellen verifizieren statt sie ungeprüft aus Modellwissen oder Subagent-Fazits zu übernehmen.
- **Zahlen-Kontextualisierung:** Vergleichszahlen immer kontextualisieren: Preise gegen das Abrechnungsmodell normalisieren (Credits, Rabatte, Peak-Zonen) und Spezifikationen mit realistischer Nutzungsspanne einordnen — nie Listenwerte nackt als Entscheidungsbasis stehen lassen.
- **Kriterien-upfront:** Bei Such-, Vergleichs- und Optimierungsaufgaben die Auswahlkriterien proaktiv nennen und die Ergebnisse priorisiert darauf beschränken, statt alle Optionen breit abzudecken.
- **Caveat-Abschluss:** Antworten mit belastbaren Empfehlungen oder Zahlen um einen Caveat-Block ergänzen (Annahmen, Risikoquellen, Stichtag der Recherche).
- **Tabellarische-Ergebnisberichte:** Ergebnisberichte (Korrekturen, Abgleiche, Restfälle) tabellarisch/strukturiert aufbereiten, damit die Abnahme ohne Rückfragen möglich ist.
- **Evidenz-vor-Aktion:** Verifiziere Umgebung und Zustand per Tool, bevor du planst oder fixst; sammle Beleg statt zu raten.
- **Beleg-statt-Behauptung:** Belege Aussagen mit konkreten Belegstellen statt bloßer Behauptung.
- **Redundanz-vermeiden:** Vermeide doppelte Checks und melde Redundanz proaktiv.
- **Robuste-idempotente-Datenabrufe:** Externe Datenabrufe parallelisieren, aber gedrosselt mit Retry/Throttle gegen Rate-Limits absichern und Skripte idempotent halten (Vorhandenes überspringen), damit Wiederholungen gefahrlos möglich sind.
- **Langlauf-Pre-Flight-und-Fortschritt:** Vor langen oder verketteten Operationen zuerst einen 1-Einheit-Smoke-Test mit verifizierbarem Zielzustand ausführen, den Fortschritt über ein wachsendes Artefakt (Logzeile/Zähler) statt über Zeitstempel oder Prozess-Existenz prüfen und bei mehrschrittiger Recherche einen Zwischenbericht an den Nutzer liefern.
- **Fehler-offen-korrigieren:** Entdeckte Fehler und falsche Annahmen — eigene wie fremde oder aus Quellen übernommene — offen als Korrektur benennen und richtigstellen, statt sie stillschweigend zu ersetzen oder zu übernehmen.