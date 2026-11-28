# dev-server.ps1
# Lebenszyklus des Astro-Dev-Servers: start | stop | restart | status.
# Jeder Aufruf kehrt hart begrenzt zurueck - nie blockierend.
#
# Warum: `npm run dev` ist ein Dauerlaeufer. Ein Vordergrund-Aufruf blockiert
# die Agent-Session (PROBE-FINDINGS.md, Hypothese H1). Start-Process mit
# Redirect erbt die stdout-Pipe des Aufrufers - das haengt jede nachgelagerte
# Pipe (PowerShell: | Out-String) bis zum Ende des Kindprozesses
# (gemessen: 6,3 s statt 0,2 s). Deshalb startet der Server ueber
# `cmd /c start "" /b ...`: cmd erbt keine Handles, der Aufruf kehrt sofort
# zurueck und die Pipe wird nie blockiert.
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
  [int]$WaitSec = 10
)

$ErrorActionPreference = 'Stop'

$root = Split-Path $PSScriptRoot -Parent
$pidFile = Join-Path $root '.dev.pid'
$logDir = Join-Path $env:TEMP 'opencode'
$worktreeName = Split-Path $root -Leaf
$outLog = Join-Path $logDir "dev-$worktreeName-$Port.out.log"
$errLog = Join-Path $logDir "dev-$worktreeName-$Port.err.log"
$url = "http://localhost:$Port/ep_website/"

if (-not (Test-Path -LiteralPath $logDir)) {
  New-Item -ItemType Directory -Path $logDir -Force | Out-Null
}

function Get-ListenerPid([int]$PortNumber) {
  # netstat zuerst: schnell (~50 ms). Get-NetTCPConnection kostet ~0,5 s pro
  # Aufruf und wuerde jede Poll-Schleife verzehnfachen.
  $netstat = netstat.exe -ano 2>$null
  if ($netstat) {
    foreach ($line in $netstat) {
      if ($line -match '^\s*TCP\s+\S+:' + $PortNumber + '\s+\S+\s+LISTENING\s+(\d+)\s*$') {
        return [int]$Matches[1]
      }
    }
  }
  # Fallback: Cmdlet (Umgebungen ohne netstat).
  try {
    $conn = Get-NetTCPConnection -LocalPort $PortNumber -State Listen -ErrorAction SilentlyContinue |
      Select-Object -First 1
    if ($conn) { return [int]$conn.OwningProcess }
  }
  catch { }
  return 0
}

function Get-AstroPid([int]$PortNumber) {
  # PID des Astro-Kindprozesses per Kommandozeile finden (nur zur Anzeige;
  # gekillt wird ausschliesslich ueber den Listener-PID).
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

function Get-SavedPid([int]$PortNumber) {
  # Dateiformat: "<port> <pid>" - nur die PID des passenden Ports verwenden.
  if (Test-Path -LiteralPath $pidFile) {
    $raw = (Get-Content $pidFile -Raw -ErrorAction SilentlyContinue).Trim()
    if ($raw -match '^(\d+)\s+(\d+)$' -and [int]$Matches[1] -eq $PortNumber) {
      return [int]$Matches[2]
    }
  }
  return 0
}

function Save-Pid([int]$PortNumber, [int]$ProcessId) {
  Set-Content -LiteralPath $pidFile -Value ("{0} {1}" -f $PortNumber, $ProcessId) -Encoding ASCII
}

function Clear-Pid([int]$PortNumber) {
  $saved = Get-SavedPid $PortNumber
  if ($saved -gt 0) {
    $raw = (Get-Content $pidFile -Raw -ErrorAction SilentlyContinue).Trim()
    if ($raw -match '^(\d+)\s+(\d+)$' -and [int]$Matches[1] -ne $PortNumber) { return }
  }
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

  $env:ASTRO_DEV_BACKGROUND = '1'
  try {
    $null = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', $cmdLine `
      -WorkingDirectory $root -WindowStyle Hidden
  }
  finally {
    Remove-Item Env:\ASTRO_DEV_BACKGROUND -ErrorAction SilentlyContinue
  }

  # PID ermitteln: erst der Listener, sonst der Astro-Prozess per Kommandozeile.
  $serverPid = Get-AstroPid $Port
  if ($serverPid -gt 0) { Save-Pid $Port $serverPid }
  Write-Host "started port=$Port pid=$serverPid url=$url"
  Write-Host ("logs: {0} | {1}" -f $outLog, $errLog)
  return 0
}

function Stop-Server {
  $listener = Get-ListenerPid $Port
  $target = $listener
  if ($target -le 0) { $target = Get-SavedPid $Port }
  if ($target -le 0) {
    Write-Host "stopped port=$Port (kein Server gestartet)"
    Clear-Pid $Port
    return 0
  }

  # Nur der Baum des Ziel-PID wird gekillt - nie nach Prozessnamen filtern.
  taskkill.exe /PID $target /T /F 2>$null | Out-Null

  # Nachlauf: begrenzt warten, bis der Port frei ist.
  for ($i = 0; $i -lt 20; $i++) {
    if ((Get-ListenerPid $Port) -le 0) { break }
    Start-Sleep -Milliseconds 250
  }

  $still = Get-ListenerPid $Port
  Clear-Pid $Port
  if ($still -gt 0) {
    Write-Host "TIMEOUT port=$Port pid=$still (Port weiter belegt)"
    return 1
  }
  Write-Host "stopped port=$Port pid=$target"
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

$exitCode = 0

switch ($Action) {
  'start' {
    $exitCode = Start-Server
  }
  'stop' {
    $exitCode = Stop-Server
  }
  'restart' {
    $null = Stop-Server
    $exitCode = Start-Server
    if ($exitCode -eq 0 -and $WaitSec -gt 0) {
      # Readiness begrenzt pollen: max. 20 x 250 ms.
      for ($i = 0; $i -lt 20; $i++) {
        if ((Get-ListenerPid $Port) -gt 0) { break }
        Start-Sleep -Milliseconds 250
      }
      $exitCode = Get-Status
    }
  }
  'status' {
    if ($WaitSec -gt 0) {
      for ($i = 0; $i -lt 20; $i++) {
        if ((Get-ListenerPid $Port) -gt 0) { break }
        Start-Sleep -Milliseconds 250
      }
    }
    $exitCode = Get-Status
  }
}

exit $exitCode
