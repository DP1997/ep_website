# dev-server.ps1
# Lebenszyklus des Astro-Dev-Servers: start | stop | restart | status.
# Jeder Aufruf kehrt hart begrenzt zurueck - nie blockierend.
#
# Warum: `npm run dev` ist ein Dauerlaeufer. Ein Vordergrund-Aufruf blockiert
# die Agent-Session (PROBE-FINDINGS.md, Hypothese H1). Start-Process mit
# Redirect erbt die stdout-Pipe des Aufrufers: eine nachgelagerte
# PowerShell-Pipe (`| Out-String`) wartet dann auf EOF der geerbten Pipe und
# blockiert bis zum Ende des Kindprozesses (gemessen: 6,3 s statt 0,2 s,
# PROBE-FINDINGS.md H7). `cmd /c start "" /b ...` erbt keine Handles - der
# Aufruf kehrt sofort zurueck und keine Pipe bleibt offen.
#
# Start-Modus: ASTRO_DEV_BACKGROUND=1 schaltet Astros Agent-Erkennung ab
# (sonst legt Astro den Server selbst in den Hintergrund und das Verhalten
# haengt an der Umgebung), --ignore-lock erlaubt Parallelinstanzen auf
# anderen Ports, ohne die Lock-Datei eines fremden Servers anzufassen.
#
# Aufruf:
#   scripts/dev-server.ps1 start   [-Port 4321]
#   scripts/dev-server.ps1 status  [-Port 4321] [-WaitSec 10]
#   scripts/dev-server.ps1 stop    [-Port 4321]
#   scripts/dev-server.ps1 restart [-Port 4321]

param(
  [Parameter(Position = 0)]
  [ValidateSet('start', 'stop', 'restart', 'status')]
  [string]$Action = 'status',
  [int]$Port = 4321,
  [int]$TimeoutSec = 20,
  [int]$WaitSec = 0
)

$ErrorActionPreference = 'Stop'

$root = Split-Path $PSScriptRoot -Parent
$pidFile = Join-Path $root ".dev-$Port.pid"
$logDir = Join-Path $env:TEMP 'opencode'
$worktreeName = Split-Path $root -Leaf
$outLog = Join-Path $logDir "dev-$worktreeName-$Port.out.log"
$errLog = Join-Path $logDir "dev-$worktreeName-$Port.err.log"
$url = "http://localhost:$Port/ep_website/"

if (-not (Test-Path -LiteralPath $logDir)) {
  New-Item -ItemType Directory -Path $logDir -Force | Out-Null
}

function Get-PortHasSocket([int]$PortNumber) {
  # Schneller Vorfilter: netstat braucht ~13 ms, Get-NetTCPConnection ~130 ms
  # bis 0,5 s. Nur der Port wird geprueft - die Status-Spalte ist lokalisiert
  # (LISTENING / ABHOEREN), deshalb nicht auswerten.
  $netstat = netstat.exe -ano 2>$null
  if ($netstat) {
    foreach ($line in $netstat) {
      if ($line -match '^\s*TCP\s+\S+:' + $PortNumber + '\s') { return $true }
    }
  }
  return $false
}

function Get-ListenerPid([int]$PortNumber) {
  # Autoritative Quelle: das Cmdlet liefert den Status als Enum und ist damit
  # unabhaengig von der Systemsprache. 0 = unbekannt (kein oder fremder
  # Listener) - der Aufrufer darf dann keinen PID killen.
  if (-not (Get-PortHasSocket $PortNumber)) { return 0 }
  try {
    $conn = Get-NetTCPConnection -LocalPort $PortNumber -State Listen -ErrorAction SilentlyContinue |
      Select-Object -First 1
    if ($conn) { return [int]$conn.OwningProcess }
  }
  catch { }
  return 0
}

function Get-ProcessCommandLine([int]$ProcessId) {
  try {
    $proc = Get-CimInstance Win32_Process -Filter "ProcessId = $ProcessId" -ErrorAction SilentlyContinue
    if ($proc) { return [string]$proc.CommandLine }
  }
  catch { }
  return ''
}

function Get-AstroPid([int]$PortNumber) {
  # PID des Astro-Kindprozesses per Kommandozeile finden (nur zur Anzeige und
  # als PID-Datei-Fallback; gekillt wird ausschliesslich der Listener-PID).
  try {
    $procs = Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" -ErrorAction SilentlyContinue
    foreach ($p in $procs) {
      if ($p.CommandLine -and $p.CommandLine -match 'astro\.mjs.+--port\s+' + $PortNumber + '(\s|$)') {
        return [int]$p.ProcessId
      }
    }
  }
  catch { }
  return 0
}

function Get-SavedPid {
  # Dateiformat: "<port> <pid>". Leere oder kaputte Datei -> 0, kein Fehler.
  if (-not (Test-Path -LiteralPath $pidFile)) { return 0 }
  $raw = Get-Content $pidFile -Raw -ErrorAction SilentlyContinue
  if ([string]::IsNullOrWhiteSpace($raw)) { return 0 }
  $raw = $raw.Trim()
  if ($raw -match '^(\d+)\s+(\d+)$') { return [int]$Matches[2] }
  return 0
}

function Save-Pid([int]$ProcessId) {
  Set-Content -LiteralPath $pidFile -Value ("{0} {1}" -f $Port, $ProcessId) -Encoding ASCII
}

function Clear-Pid {
  Remove-Item -LiteralPath $pidFile -Force -ErrorAction SilentlyContinue
}

function Get-AstroBin {
  $bin = Join-Path $root 'node_modules\astro\bin\astro.mjs'
  if (Test-Path -LiteralPath $bin) { return $bin }
  return $null
}

function Start-Server {
  $listener = Get-ListenerPid $Port
  if ($listener -gt 0) {
    Write-Host "already running port=$Port pid=$listener url=$url"
    return 0
  }

  $astroBin = Get-AstroBin
  if (-not $astroBin) {
    Write-Host "ERROR: astro nicht gefunden (node_modules\astro\bin\astro.mjs fehlt) - erst 'npm install' ausfuehren"
    return 1
  }
  $nodeExe = (Get-Command node.exe -ErrorAction SilentlyContinue).Source
  if (-not $nodeExe) { $nodeExe = 'node' }

  Remove-Item $outLog, $errLog -Force -ErrorAction SilentlyContinue

  # `start "" /b` erbt keine Handles von cmd.exe - der Aufruf kehrt sofort
  # zurueck und hinterlaesst keine offene Pipe (gemessen: 0,2 s).
  $cmdLine = 'start "" /b "{0}" "{1}" dev --port {2} --ignore-lock > "{3}" 2> "{4}"' -f `
    $nodeExe, $astroBin, $Port, $outLog, $errLog

  $envBefore = $env:ASTRO_DEV_BACKGROUND
  $env:ASTRO_DEV_BACKGROUND = '1'
  try {
    $null = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', $cmdLine `
      -WorkingDirectory $root -WindowStyle Hidden
  }
  finally {
    if ($null -eq $envBefore) { Remove-Item Env:\ASTRO_DEV_BACKGROUND -ErrorAction SilentlyContinue }
    else { $env:ASTRO_DEV_BACKGROUND = $envBefore }
  }

  # PID ermitteln: der Node-Prozess braucht wenige hundert ms, bis er im
  # Prozessbild auftaucht - deshalb kurz und begrenzt pollen (max. 2 s).
  $serverPid = 0
  for ($i = 0; $i -lt 8; $i++) {
    $serverPid = Get-AstroPid $Port
    if ($serverPid -gt 0) { break }
    Start-Sleep -Milliseconds 250
  }
  if ($serverPid -gt 0) { Save-Pid $serverPid }
  Write-Host "started port=$Port pid=$serverPid url=$url"
  Write-Host ("logs: {0} | {1}" -f $outLog, $errLog)
  return 0
}

function Stop-Server {
  $listener = Get-ListenerPid $Port
  $target = $listener
  $source = 'listener'
  if ($target -le 0) { $target = Get-SavedPid; $source = 'pidfile' }
  if ($target -le 0) {
    Write-Host "stopped port=$Port (kein Server gestartet)"
    Clear-Pid
    return 0
  }

  # Sicherheitspruefung: nur ein Astro/Node-Prozess wird beendet. Ein
  # fremder Prozess, der den Port uebernommen hat, wird NICHT gekillt.
  $cmdLine = Get-ProcessCommandLine $target
  if ($cmdLine -notmatch 'astro\.mjs' -and $cmdLine -notmatch 'node') {
    Write-Host "ABGELEHNT port=$Port pid=$target (fremder Prozess, nicht beendet)"
    return 1
  }

  # Nur der Baum des Ziel-PID wird gekillt - nie nach Prozessnamen filtern.
  taskkill.exe /PID $target /T /F 2>$null | Out-Null

  # Nachlauf: begrenzt warten, bis der Port frei ist.
  for ($i = 0; $i -lt 20; $i++) {
    if (-not (Get-PortHasSocket $Port)) { break }
    Start-Sleep -Milliseconds 250
  }

  $still = Get-ListenerPid $Port
  Clear-Pid
  if ($still -gt 0) {
    Write-Host "TIMEOUT port=$Port pid=$still (Port weiter belegt)"
    return 1
  }
  Write-Host "stopped port=$Port pid=$target ($source)"
  return 0
}

function Get-Status {
  $listener = Get-ListenerPid $Port
  if ($listener -gt 0) {
    Write-Host "running port=$Port pid=$listener url=$url"
    return 0
  }
  Write-Host "stopped port=$Port"
  return 1
}

function Wait-Ready([int]$MaxSeconds) {
  # Readiness gedeckelt pollen: max. 20 x 250 ms.
  $iterations = [Math]::Min(20, [Math]::Max(1, [int]($MaxSeconds * 4)))
  for ($i = 0; $i -lt $iterations; $i++) {
    if ((Get-ListenerPid $Port) -gt 0) { return $true }
    Start-Sleep -Milliseconds 250
  }
  return (Get-ListenerPid $Port) -gt 0
}

$exitCode = 0

switch ($Action) {
  'start' {
    $exitCode = Start-Server
  }
  'stop' {
    $exitCode = Stop-Server
  }
  'restart' {
    $stopCode = Stop-Server
    if ($stopCode -ne 0) {
      Write-Host "restart abgebrochen (stop fehlgeschlagen, port=$Port)"
      $exitCode = 1
    }
    else {
      $exitCode = Start-Server
      if ($exitCode -eq 0) {
        # Readiness wartet hoechstens TimeoutSec (Default 20 s).
        $null = Wait-Ready $TimeoutSec
        $exitCode = Get-Status
      }
    }
  }
  'status' {
    if ($WaitSec -gt 0) { $null = Wait-Ready $WaitSec }
    $exitCode = Get-Status
  }
}

exit $exitCode
