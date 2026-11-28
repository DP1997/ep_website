param(
  [Parameter(Position = 0)]
  [ValidateSet('start', 'stop', 'status', 'restart')]
  [string]$Action = 'status',
  [int]$Port = 4321,
  [string]$NpmPath = 'C:\nvm4w\nodejs\npm.cmd'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$pidFile = Join-Path $root '.dev.pid'
$logFile = Join-Path $root 'dev.log'
$errFile = Join-Path $root 'dev.err.log'

function Get-Listener {
  Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
    Select-Object -First 1
}

function Get-StoredPid {
  if (-not (Test-Path -LiteralPath $pidFile)) { return $null }
  $value = Get-Content -LiteralPath $pidFile -ErrorAction SilentlyContinue | Select-Object -First 1
  $parsed = 0
  if ($value -and [int]::TryParse($value.Trim(), [ref]$parsed)) { return $parsed }
  return $null
}

function Wait-Port {
  param([int]$TimeoutMs = 5000)
  $iterations = [Math]::Ceiling($TimeoutMs / 250)
  for ($i = 0; $i -lt $iterations; $i++) {
    if (Get-Listener) { return $true }
    Start-Sleep -Milliseconds 250
  }
  return $false
}

function Show-Status {
  $listener = Get-Listener
  $storedPid = Get-StoredPid
  if ($listener) {
    $owner = $listener.OwningProcess
    if ($storedPid -ne $owner) {
      $owner | Set-Content -LiteralPath $pidFile -NoNewline
    }
    Write-Host "running port=$Port pid=$owner"
    return 0
  }
  if ($storedPid -and (Get-Process -Id $storedPid -ErrorAction SilentlyContinue)) {
    Write-Host "starting pid=$storedPid (port $Port not listening yet)"
    return 0
  }
  Write-Host "stopped port=$Port"
  return 1
}

function Stop-Server {
  $listener = Get-Listener
  $storedPid = Get-StoredPid
  $target = $null
  if ($listener) { $target = $listener.OwningProcess }
  elseif ($storedPid -and (Get-Process -Id $storedPid -ErrorAction SilentlyContinue)) { $target = $storedPid }

  if (-not $target) {
    Remove-Item -LiteralPath $pidFile -Force -ErrorAction SilentlyContinue
    Write-Host "stopped port=$Port"
    return 0
  }

  & taskkill.exe /PID $target /T /F 2>$null | Out-Null
  Remove-Item -LiteralPath $pidFile -Force -ErrorAction SilentlyContinue

  for ($i = 0; $i -lt 10; $i++) {
    if (-not (Get-Listener)) { break }
    Start-Sleep -Milliseconds 100
  }
  Write-Host "stopped port=$Port pid=$target"
  return 0
}

function Start-Server {
  $listener = Get-Listener
  if ($listener) {
    $listener.OwningProcess | Set-Content -LiteralPath $pidFile -NoNewline
    Write-Host "already running port=$Port pid=$($listener.OwningProcess)"
    return 0
  }

  if (-not (Test-Path -LiteralPath $NpmPath)) {
    throw "npm not found: $NpmPath"
  }

  Remove-Item -LiteralPath $pidFile -Force -ErrorAction SilentlyContinue
  $proc = Start-Process -FilePath $NpmPath `
    -ArgumentList 'run', 'dev', '--', '--port', "$Port" `
    -WorkingDirectory $root `
    -RedirectStandardOutput $logFile `
    -RedirectStandardError $errFile `
    -PassThru -WindowStyle Hidden
  $proc.Id | Set-Content -LiteralPath $pidFile -NoNewline

  # Kein Ready-Poll im Startpfad: der Aufruf kehrt sofort zurueck,
  # Readiness wird separat mit `status` geprueft.
  Write-Host "started port=$Port pid=$($proc.Id) log=$logFile"
  return 0
}

switch ($Action) {
  'start' { $code = Start-Server; exit $code }
  'stop' { $code = Stop-Server; exit $code }
  'status' { $code = Show-Status; exit $code }
  'restart' {
    Stop-Server | Out-Null
    $code = Start-Server
    exit $code
  }
}

