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
   Lock-Datei, nicht einen Namensfilter), `.dev.pid` nur als Fallback.
4. `Get-Content -Wait`, `-Wait`, `Wait-Process` bleiben verboten.
