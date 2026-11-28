# PROBE-FINDINGS — Ursachenmessung Shell-Hang

**Datum:** 28.11.2026 · **Worktree:** `fix/bounded-shell` · **Astro:** 7.2.2 · **PS:** 5.1.19041
**Messskript:** `scripts/probe-hang.ps1` (temporaer, nach dem Befund geloescht).
**Methode:** Je Kandidat isoliert aufgerufen; der Aufrufer gibt nach dem Skript
`TOOL_RETURN=<Zeitstempel>` aus. Differenz `TOOL_RETURN - SCRIPT_END` = Blockade
**nach** Skriptende (Pipe-Vererbung). `SCRIPT_END - CASE begin` = Laufzeit im Skript.

## Uebersicht

| # | Kandidat | Skript-Laufzeit | Tool-Blockade | Befund |
|---|----------|-----------------|---------------|--------|
| 1 | `npm run dev` im Vordergrund (Agent-Erkennung AUS) | 5,13 s (Kind nach 5 s noch alive) | ja, unbegrenzt | **BLOCKIERT** |
| 1b | `npm run dev` (Agent-Erkennung AN) | 4,31 s | nein | kehrt zurueck (Astro legt Server selbst in den Hintergrund) |
| 2 | `Start-Process node` ohne Redirect | 0,06 s | **nein** | Pipe-Vererbung blockiert das Tool hier **nicht** |
| 3 | `Start-Process` mit Redirect (Dateien) + Hidden | 0,07 s | nein | kein Block |
| 4 | `cmd /c` mit Pfad mit Leerzeichen | 0,08 s | nein | Quotes unversehrt, Datei geschrieben (`x`) |
| 5 | `npx astro dev stop` bei laufendem Daemon | 2,22 s | nein | kein IPC-/Lock-Wartezeitproblem |
| 6 | `Get-Content <wachsendes Log> -Wait` | 3,31 s (nach 3 s noch alive) | ja, unbegrenzt | **BLOCKIERT** |

## Befund je Hypothese

**H1 — Vordergrund-Daemon blockiert (BESTAETIGT, Hauptursache).**
`npm run dev` im Vordergrund kehrt nie zurueck: nach 5 s lebt der Kindprozess
noch (`child_alive_after_5s=True`), der Aufruf wurde per `taskkill /T /F`
beendet. Das ist der klassische Hang: der Aufrufer wartet auf einen Exit-Code,
den ein Daemon nie liefert.

**H1b — Gegenprobe: Astro 7 verhaelt sich je nach Agent-Erkennung.**
Astro 7.2.2 erkennt eine Agent-Umgebung (`am-i-vibing`) und startet den
Dev-Server dann **selbst im Hintergrund** (`astro dev --background` intern):
`npm run dev` kehrt in 4,31 s mit `Dev server running at http://localhost:4399
(pid 22472)` zurueck, das Tool kehrt ebenfalls sofort zurueck. Ohne
Agent-Erkennung (`ASTRO_DEV_BACKGROUND=1`) laeuft derselbe Aufruf im
Vordergrund und blockiert (H1). **Die Blockade ist damit umgebungsabhaengig,
nicht astro-immanent** — der Runner muss beide Faelle abdecken.

**H2 — Pipe-Vererbung (NICHT bestaetigt, in dieser Umgebung).**
`Start-Process node -NoNewWindow` ohne Redirect: Skript kehrt nach 0,06 s
zurueck, das **Tool ebenfalls sofort** (`TOOL_RETURN` 33 ms nach Skriptstart),
obwohl das Kind 6 s weiterlief und die stdout-Pipe geerbt hatte. Das Tool
wartet hier auf den **Prozess**, nicht auf Pipe-EOF. Die Masseinheit
"Kind lebt 6 s, Tool nicht blockiert" schliesst H2 als Ursache aus. Konsequenz:
`Start-Process` **ohne** Redirect ist trotzdem unerwuenscht (Kind erbt das
Eltern-Konsolen-Handle, Ausgabe landet im Tool-Log), aber nicht der Hang.

**H3 — Redirect blockiert (WIDERLEGT).**
`Start-Process` mit `-RedirectStandardOutput/-RedirectStandardError` und
`-WindowStyle Hidden`: 0,07 s, kein Tool-Block. Deckt sich mit der
Vorabmessung im Plan (41 ms). Ursache des urspruenglichen Hangs ist also
**nicht** die Redirect-Technik.

**H4 — cmd-Quoting (NICHT reproduzierbar).**
`Start-Process cmd.exe -ArgumentList '/c', 'echo x > "C:\...\path with space\a.log"'`
→ Datei angelegt, Inhalt `x`. PS 5.1 hat die Quotes nicht verstuemmelt.
Konsequenz: Der Runner darf Pfade mit Leerzeichen *trotzdem* nicht ungeprueft
weiterreichen (Argumentliste mit Spaces bricht) — Logpfade liegen daher ohne
Leerzeichen unter `%TEMP%\opencode`.

**H5 — npx/Daemon-IPC (NICHT bestaetigt).**
`npx astro dev stop` bei laufendem Dev-Server: 2,22 s, Exit-Code 0,
Port danach frei (`Stopped dev server (pid 22472)`). Kein Warten auf Lock oder
IPC-Socket. `astro dev status` liest nur die Lock-Datei `.astro/dev.json`.

**H6 — `Get-Content -Wait` (BESTAETIGT).**
`Get-Content <wachsendes Log> -Wait` laeuft nach 3 s noch, der Aufruf kehrt
nie zurueck. Verboten in allen Agent-Pfaden.

## H7 — Pipe-Erbe in einer PowerShell-Pipe (BESTAETIGT, zweiter Kontext)

H2 gilt fuer den **Agent-Tool-Aufruf** (Warten auf den Prozess). In einer
**PowerShell-Kette** (`& powershell.exe ... | Out-String`) wartet der Leser
auf EOF der geerbten Pipe — und der geerbte Handle haengt am Kindprozess.
Gemessen (Start-Varianten, Kind lebt 6 s, Eltern liest seine eigene
stdout-Pipe):

| Start-Variante | Rueckkehr des Lesers |
|---|---|
| `Start-Process node` (Redirect auf Dateien) | **6,26 s** (Pipe bleibt offen) |
| `cmd /c start "" /b node ...` | **0,20 s** |
| `astro dev --background` (Node spawn, stdio ignore) | **0,21 s** |

Konsequenz: `Start-Process` ist fuer langlebige Kindprozesse ungeeignet,
weil der Kindprozess den Pipe-Handle des Aufrufers erbt. `cmd /c start "" /b`
und Astros eigener Background-Modus erben keine Handles.

## H8 — `netstat`-Status ist lokalisiert (NEBENBEFUND)

`netstat -ano` schreibt die Status-Spalte in der Systemsprache: auf diesem
Host `ABHOEREN` (de-DE) statt `LISTENING` (en-US). Ein Regex auf `LISTENING`
liefert hier **0 Treffer** bei 43 offenen Sockets — der Zweig waere toter
Code, der Plan-Text nannte aber `Get-NetTCPConnection` als Primaerpfad.

Konsequenz: `netstat` nur als schneller **Vorfilter** auf den Port
(13 ms), die **autoritative** PID liefert `Get-NetTCPConnection -State Listen`
(Enum, sprachunabhaengig, ~130 ms). Messung danach: `status` auf leerem Port
0,31 s, auf belegtem Port 0,76 s.

## H9 — `.dev.pid` mit leerem Inhalt (NEBENBEFUND)

`(Get-Content $file -Raw).Trim()` wirft bei leerer Datei einen **terminierenden**
Fehler (`$null.Trim()` bei `$ErrorActionPreference = 'Stop'`). Eine
abgerissene PID-Datei (Prozess mitten im Schreiben beendet) haette `stop`
mit Stack-Trace statt Statusmeldung abbrechen lassen.

Konsequenz: PID-Datei immer auf Leerstring pruefen; zusaetzlich eine Datei
pro Port (`.dev-<port>.pid`), damit `stop` nicht die PID eines anderen
Ports treffen kann.

## Astro-7-Sonderbefund: Lock-Datei

`astro dev` verwaltet eine Lock-Datei `.astro/dev.json`
(`pid`, `port`, `url`, `background`, `startedAt`). Folgen:

- Ein **zweiter** Dev-Server im selben Worktree ist nur mit `--ignore-lock`
  moeglich — und `--ignore-lock` verlangt den Vordergrund-Modus (im
  Agent-Modus lehnt Astro es ab: *"`--ignore-lock` cannot be used together
  with an auto-detected AI agent environment"*).
- `astro dev stop` beendet nur die Instanz aus der Lock-Datei.
- `npm run dev` bei bereits laufender Instanz kehrt mit
  *"Dev server already running at http://localhost:4322 (pid 27024)"* zurueck
  und blockiert **nicht**.

## H10 — Zwei Astro-Instanzen teilen den Content-Store (BEKANNTE EINSCHRAENNKUNG)

Der Selbsttest startet eine zweite Astro-Instanz (Port 4399) im **selben
Projektroot** (Worktree). Beide Instanzen teilen `.astro/data-store.json`
und `.astro/collections`. Messung: die Session-Instanz (4322) meldet
danach *"Astro config changed → Clearing content store → Re-optimizing
dependencies"* und startet den Content-Layer neu — sie bleibt lauffaehig,
verliert aber kurz den Cache.

Konsequenz: Der Selbsttest ist technisch korrekt (5/5 gruen), aber er
beruehrt den Cache der Session-Instanz. Astro bietet keine CLI-Option fuer
einen eigenen `cacheDir` pro Instanz; eine Isolation gaenge nur ueber ein
eigenes Projekt-Root (Kopie + Junction auf `node_modules`). Bewusst nicht
umgesetzt: der Aufwand (Projektkopie im Test) steht nicht im Verhaeltnis zum
Nutzen (Cache wird neu aufgebaut, keine Fehlfunktion).

Zusaetzlich: Laufzeit-Logs des Dev-Servers liegen **ausserhalb** des
Projektroots (`%TEMP%\opencode`), damit der Astro-Watcher nicht auf jede
Logzeile reagiert. Der Bounded-Runner legt seine (kurzlebigen) Logs dagegen
in `.logs/` im Arbeitsverzeichnis ab - globale AGENTS.md-Regel
("Arbeitsverzeichnis = Standardablage, nicht in %TEMP%").

## Konsequenz fuer den Fix


1. Der generische Runner (`scripts/run-bounded.ps1`) muss **jede** Kommandozeile
   hart begrenzen (Exit 124) — unabhaengig davon, ob der Aufruf im Skript oder
   im Tool haengt. Das deckt H1, H1b und H6 ab.
2. Der Dev-Server wird **detached im Vordergrund-Modus** gestartet
   (`ASTRO_DEV_BACKGROUND=1` + `--ignore-lock`), damit:
   - die PID des gestarteten Prozesses die PID des Servers selbst ist
     (sauberes `taskkill /PID <pid> /T /F`),
   - Parallele Instanzen auf anderen Ports moeglich sind (Selbsttest 4399
     neben dem Session-Server 4322),
   - die Lock-Datei eines fremden Astro-Servers nicht veraendert wird.
3. `status`/`stop` lesen den **Listener-PID** des Zielports (nicht die
   Lock-Datei, nicht einen Namensfilter), `.dev-<port>.pid` nur als Fallback.
   Vor dem Kill wird die Kommandozeile des Ziels geprueft — ein fremder
   Prozess, der den Port uebernommen hat, wird nicht beendet.
4. `Get-Content -Wait`, `-Wait`, `Wait-Process` bleiben verboten.
5. Detach nur ueber `cmd /c start "" /b` (kein Handle-Erbe, H7) — nie
   `Start-Process` fuer langlebige Kindprozesse.
