# Bounded Shell Plan

**Goal:** Jeder Agent-Shell-Aufruf, der hängen kann (besonders Dev-Server-Start/-Neustart), kehrt garantiert innerhalb eines harten Zeitlimits zurück — mit Timeout-Signal statt Blockade; die Ursache wird vorher belegt, nicht geraten.

**Category:** Bounded
**Review:** full-check

## Leitentscheidung

Zwei Ebenen, klar getrennt:
1. **Ursache belegen** (Messung, nicht Vermutung): welcher Aufruf blockiert warum —
   Kindprozess erbt die stdout-Pipe des Tools, Vordergrund-Daemon, `npx`/Daemon-IPC,
   `cmd /c`-Quoting, `-Wait`/`Get-Content -Wait`.
2. **Symptom hart begrenzen**: ein generischer Runner `scripts/run-bounded.ps1` mit
   `-TimeoutSec`, der nach Ablauf den Prozessbaum killt, `TIMEOUT` meldet, die
   Log-Tail ausgibt und mit **Exit-Code 124** zurückkehrt. Der Dev-Server-Lebenszyklus
   läuft ausschließlich über diesen Runner.

Bereits gemessene Fakten (Main-Repo, 23.11.2026, 41 ms/264 ms/531 ms):
`Start-Process -RedirectStandardOutput/-RedirectStandardError -PassThru -WindowStyle Hidden`
blockiert **nicht** (41 ms bei laufendem Kind); `cmd /c "npm --version > nul"`
kehrt zurück (264 ms); `Get-NetTCPConnection` kostet ~0,5 s. Der Hang kommt also
nicht aus der reinen Start-Process-Redirektion.

## Global Constraints

- Windows 11 / **PowerShell 5.1**. Kein `??`, kein Ternär, keine Pester-Abhängigkeit.
- **.ps1-Dateien ASCII-only** (PS 5.1 liest sonst ANSI/Umlaute kaputt; `ue/ae/oe` schreiben).
- Keine neuen Dependencies. Kein npm-Paket, kein Pester.
- **Nie** `npm run dev` / `astro dev` / `npx astro dev` im Vordergrund aufrufen.
- **Nie** `-Wait`, `Wait-Process`, `Get-Content -Wait` in Agent-Pfaden.
- Kill nur über den **Prozessbaum des Ziel-PID** (`taskkill /PID <pid> /T /F`);
  nie nach Prozessnamen filtern (`taskkill /IM node.exe`) und nie den eigenen Baum killen.
- Output immer begrenzen (Tail 40 Zeilen / 4 KB). Kein Full-Log in die Session.
- Exit-Code-Vertrag: `0` ok, `124` Timeout (Kind gekillt), sonst Exit-Code des Kindes
  (bzw. `1` bei Startfehler).

## Files

- Create: `scripts/run-bounded.ps1` (generischer, hart begrenzter Runner)
- Create: `scripts/dev-server.ps1` (`start|stop|restart|status`, gebounded, `.dev.pid` in `.gitignore`-freiem Temp-Pfad)
- Create: `scripts/test-bounded.ps1` (Selbsttest: Fast-Cmd, Hang-Cmd, Exit-Code, Restart x3)
- Modify: `scripts/start-dev-server.ps1` (dünner Alias auf `dev-server.ps1 start`, kein 60-s-Log-Poll)
- Modify: `.gitignore` (`.dev.pid`, `dev*.log`)
- Modify: `AGENTS.md` (Abschnitt "Shell-Aufrufe & Dev-Server": harte Regel + Timeout-Konvention)

## Task 1: Ursache belegen (Messskript, kein Produktivcode)

`scripts/probe-hang.ps1` (temporär, nach Befund wieder löschen) misst mit
`[Diagnostics.Stopwatch]` je Kandidat die Rückkehrzeit **und** ob das Tool-Level
blockiert. Zeitstempel vor/nach dem letzten Write machen sichtbar, ob die
Blockade *nach* dem Skriptende liegt (Pipe-Vererbung) oder im Skript.

Kandidaten (je isoliert, mit 10-s-Kind `node -e "setTimeout(()=>{},10000)"`):

1. `& npm run dev -- --port 4399` direkt (Vordergrund-Daemon) — erwartet: blockiert.
2. `Start-Process node -NoNewWindow` (kein Redirect) — erwartet: Skript kehrt zurück,
   **Tool** wartet, weil das Kind die Pipe erbt (Zeitstempel klaffen auseinander).
3. `Start-Process ... -RedirectStandardOutput/-Error -WindowStyle Hidden` — erwartet: kein Block (bereits bestätigt).
4. `Start-Process cmd.exe -ArgumentList '/c', "echo x > `"C:\path with space\a.log`""` —
   prüfen, ob PS 5.1 die Quotes verstümmelt (Datei fehlt / cmd hängt).
5. `npx astro dev stop` bei laufendem und bei totem Daemon — prüfen, ob IPC/Lock wartet.
6. `Get-Content <wachsendes log> -Wait` — erwartet: blockiert dauerhaft.

Deliverable: kurzer Befund im Plan-Abschnitt "Ursache" (Datei `PROBE-FINDINGS.md`
im Worktree-Root), 3-6 Zeilen pro Hypothese mit Messwert. Der Fix (Task 2/3) darf
davon abhängen, ist aber bereits so gebaut, dass er alle sechs Fälle abdeckt.

## Task 2: `scripts/run-bounded.ps1`

```powershell
param(
  [Parameter(Mandatory=$true)][int]$TimeoutSec,
  [string]$WorkDir = (Get-Location).Path,
  [string]$LogDir = (Join-Path $env:TEMP 'opencode'),
  [Parameter(Mandatory=$true, ValueFromRemainingArguments=$true)][string[]]$Command
)
$ErrorActionPreference = 'Stop'
if (-not (Test-Path $LogDir)) { New-Item -ItemType Directory -Path $LogDir -Force | Out-Null }
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$outLog = Join-Path $LogDir "bounded-$stamp.out.log"
$errLog = Join-Path $LogDir "bounded-$stamp.err.log"

$proc = Start-Process -FilePath 'cmd.exe' `
  -ArgumentList '/c', ($Command -join ' ') `
  -WorkingDirectory $WorkDir -WindowStyle Hidden `
  -RedirectStandardOutput $outLog -RedirectStandardError $errLog -PassThru

if (-not $proc.WaitForExit($TimeoutSec * 1000)) {
  taskkill.exe /PID $proc.Id /T /F 2>$null | Out-Null
  $null = $proc.WaitForExit(5000)
  Write-Output "TIMEOUT after ${TimeoutSec}s - process tree killed (pid $($proc.Id))"
  Write-Output "--- stdout (tail)"; Get-Content $outLog -Tail 40 -ErrorAction SilentlyContinue
  Write-Output "--- stderr (tail)"; Get-Content $errLog -Tail 40 -ErrorAction SilentlyContinue
  exit 124
}

Write-Output "exit=$($proc.ExitCode) time=$([Math]::Round(($proc.ExitTime - $proc.StartTime).TotalSeconds,2))s"
Write-Output "--- stdout (tail)"; Get-Content $outLog -Tail 40 -ErrorAction SilentlyContinue
if ((Get-Item $errLog).Length -gt 0) {
  Write-Output "--- stderr (tail)"; Get-Content $errLog -Tail 20 -ErrorAction SilentlyContinue
}
exit $proc.ExitCode
```

Regeln, die der Runner einhalten muss:
- Beide Streams in **Dateien** (kein Handle im Parent) + `-WindowStyle Hidden`.
- Harte Wartezeit nur über `$proc.WaitForExit(ms)`; danach `taskkill /T /F` + Nachwarten 5 s.
- Nie `-Wait`, nie `Get-Content -Wait`.
- Ausgabe-Tail begrenzt; Logpfade werden genannt (Agent kann gezielt nachlesen).
- Bei `exit 124` ist der Kindbaum garantiert weg (nachprüfen: PID existiert nicht mehr).

## Task 3: `scripts/dev-server.ps1`

```powershell
param(
  [Parameter(Position=0)][ValidateSet('start','stop','restart','status')][string]$Action='status',
  [int]$Port = 4321,
  [int]$TimeoutSec = 20
)
```

- `Get-Listener`: `Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue`
  mit **Fallback** `netstat -ano | findstr LISTENING` falls das Cmdlet fehlt/langsam.
- `start`: wenn Listener existiert → `already running port=… pid=…` (exit 0), sonst
  `run-bounded.ps1 -TimeoutSec 15 -- cmd /c "npm run dev -- --port $Port > <log> 2>&1"`?
  **Nein** — der Dev-Server lebt weiter; `start` startet ihn direkt
  (`Start-Process cmd /c "npm run dev -- --port N > log 2>&1"`, beide Streams in Dateien,
  `-WindowStyle Hidden`), schreibt `.dev.pid` und kehrt in <2 s zurück. **Kein Readiness-Poll.**
- `status [-Wait N]`: Port prüfen; mit `-Wait` gebounded 20×250 ms pollen (nie länger).
- `stop`: Ziel-PID = Listener-OwningProcess, sonst `.dev.pid`; `taskkill /PID <pid> /T /F`
  mit 5-s-Nachlauf; danach Port erneut prüfen und Ergebnis melden (exit 0 = gestoppt).
- `restart`: `stop` → `start` → `status -Wait 10`; Gesamtzeit hart ≤ `TimeoutSec + 12` s.
- Ausgabe immer einzeilig-plus-Tail: `running|stopped|started|TIMEOUT port=… pid=… url=…`.

## Task 4: `start-dev-server.ps1` entschärfen

Nur noch:
```powershell
& (Join-Path $PSScriptRoot 'dev-server.ps1') start -Port $Port
```
Kein 60-s-Log-Poll, kein Regex auf die URL (die URL ist deterministisch:
`http://localhost:$Port/ep_website/`).

## Task 5: Selbsttest `scripts/test-bounded.ps1`

Vier harte Assertions, Exit 0 nur wenn alle grün (Ausgabe je Fall eine Zeile):
1. Schnell: `run-bounded.ps1 -TimeoutSec 5 -- cmd /c "exit 0"` → exit 0, Dauer < 2 s.
2. Exit-Code: `-- cmd /c "exit 7"` → exit 7.
3. Hang: `-- node -e "setInterval(()=>{},1000)"` mit `-TimeoutSec 3` → exit 124,
   Dauer ≤ 6 s, gemeldete PID existiert danach **nicht** mehr, Ausgabe enthält `TIMEOUT`.
4. Dev-Server: `restart` ×3 hintereinander, jeder Aufruf ≤ `TimeoutSec + 12` s,
   danach `status` = running und `Invoke-WebRequest http://localhost:<port>/ep_website/` = 200.
   Port für den Test frei wählen (z. B. 4399), damit der laufende Agent-Server unberührt bleibt.

## Verification

- `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-bounded.ps1` → exit 0.
- `powershell -NoProfile -File scripts/dev-server.ps1 restart` im Worktree-Kontext →
  kehrt in < 5 s zurück, Server erreichbar.
- Gegenprobe: alter Pfad (`npm run dev` im Vordergrund) läuft in den Runner gesteckt
  (`run-bounded.ps1 -TimeoutSec 5 -- cmd /c "npm run dev -- --port 4399"`) → exit 124 in ≤ 7 s,
  kein verwaister Prozess.
- `Get-Process -Id <gekillte pid>` → nicht gefunden.
- `git diff --check` (keine Whitespace-Fehler), `npm run build` exit 0 (Scripts dürfen den Build nicht brechen).
- ASCII-Check: `Select-String -Path scripts/*.ps1 -Pattern '[^\x00-\x7F]'` → keine Treffer.

## Rollout (wichtig)

Der Schmerz sitzt im **Projektstudien-Worktree**, dessen `scripts/dev-server.ps1`
und `scripts/start-dev-server.ps1` lokale, nicht committete Varianten sind.
Nach dem Merge dieses Features: im Projektstudien-Worktree
`git merge main` (oder die zwei Dateien aus `main` übernehmen), alte lokale
Varianten löschen, dann `scripts/dev-server.ps1 restart` benutzen.
AGENTS.md-Regel gilt damit in jedem Worktree, der von main abzweigt.

## Risiken

- `taskkill /T /F` auf einem falschen PID kann die Agent-Session selbst treffen →
  PID **nur** aus Listener oder `.dev.pid`, nie aus Namensfiltern.
- `.dev.pid` kann veralten (Port von fremdem Prozess belegt) → Listener gewinnt immer.
- PS 5.1-Argument-Quoting bei `cmd /c` ist fragil (Hypothese 4): Runner baut die
  Kommandozeile deshalb aus `$Command -join ' '` und schreibt Pfade ohne Leerzeichen
  in die Logs (LogDir = `%TEMP%\opencode`).
- Der Build darf nicht von den Scripts abhängen: nichts in `package.json` ändern.
