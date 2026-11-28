# run-bounded.ps1
# Generischer Runner: fuehrt ein Kommando aus und kehrt garantiert nach
# -TimeoutSec zurueck. Bei Ueberschreitung wird der Prozessbaum gekillt,
# TIMEOUT gemeldet und der Exit-Code 124 geliefert.
#
# Warum: Agent-Shell-Aufrufe duerfen nie blockieren. Ein haengender
# Vordergrund-Daemon (Hypothese H1 in PROBE-FINDINGS.md) laesst den Aufrufer
# ewig auf einen Exit-Code warten, den ein Daemon nie liefert.
#
# Aufruf:
#   scripts/run-bounded.ps1 -TimeoutSec 10 -CommandLine "npm run build"
#   scripts/run-bounded.ps1 -TimeoutSec 5  -CommandLine "cmd /c exit 7"
#
# Warum -CommandLine statt Argumentliste: PowerShell 5.1 bindet Argumente,
# die mit '-' beginnen (z. B. node -e) nicht an einen Rest-Parameter - der
# Aufruf wuerde mit "Parameter nicht gefunden" abbrechen. Als eine
# Zeichenkette ist die Kommandozeile eindeutig.
#
# Exit-Code-Vertrag:
#   0    = Kommando erfolgreich (Exit-Code des Kindes, wenn 0)
#   124  = Timeout, Kindbaum wurde gekillt
#   1    = Startfehler (Kommando konnte nicht gestartet werden)
#   sonst = Exit-Code des Kindes

param(
  [Parameter(Mandatory = $true)]
  [ValidateRange(1, 2147483)]
  [int]$TimeoutSec,
  [string]$WorkDir = '',
  [string]$LogDir = '',
  [string]$CommandLine = '',
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$Command
)

$ErrorActionPreference = 'Stop'

if (-not $WorkDir) { $WorkDir = (Get-Location).Path }
# Log-Ablage im Arbeitsverzeichnis (globale AGENTS.md-Regel), nicht in %TEMP%.
if (-not $LogDir) { $LogDir = Join-Path (Split-Path $PSScriptRoot -Parent) '.logs' }

if (-not (Test-Path -LiteralPath $LogDir)) {
  New-Item -ItemType Directory -Path $LogDir -Force | Out-Null
}

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$outLog = Join-Path $LogDir "bounded-$stamp.out.log"
$errLog = Join-Path $LogDir "bounded-$stamp.err.log"

# Rest-Argumente (Kompatibilitaet mit "-- cmd /c ..."-Aufrufen) und
# -CommandLine zu einer Zeile zusammenfuehren.
$parts = @()
if ($CommandLine) { $parts += $CommandLine }
if ($Command) {
  foreach ($arg in $Command) {
    if ($arg -eq '--') { continue }
    $parts += $arg
  }
}
$line = ($parts -join ' ').Trim()
if ($line -eq '') {
  Write-Output 'ERROR: leeres Kommando'
  exit 1
}

function Write-Tail([string]$Path, [int]$Lines, [int]$MaxBytes) {
  # Tail zeilen- UND byte-begrenzt: eine minifizierte Datei in einer Zeile
  # darf nicht den ganzen Output in die Session ziehen.
  if (-not (Test-Path -LiteralPath $Path)) { return }
  try {
    $fs = [IO.File]::Open($Path, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::ReadWrite)
    try {
      $length = $fs.Length
      $offset = 0
      if ($length -gt $MaxBytes) { $offset = $length - $MaxBytes }
      $null = $fs.Seek($offset, [IO.SeekOrigin]::Begin)
      $buffer = New-Object byte[] ($length - $offset)
      $null = $fs.Read($buffer, 0, $buffer.Length)
      $text = [Text.Encoding]::UTF8.GetString($buffer)
      if ([string]::IsNullOrWhiteSpace($text)) { return }
      ($text -split "`r?`n") | Select-Object -Last $Lines
    }
    finally { $fs.Close() }
  }
  catch { }
}

# Start ueber cmd.exe: erhaelt den Exit-Code des Kindes und beherrscht
# redirection. Die Streams gehen in Dateien, der Parent haelt keine Pipe -
# das Tool wartet damit nicht auf das Kind.
$proc = $null
try {
  $proc = Start-Process -FilePath 'cmd.exe' `
    -ArgumentList '/c', $line `
    -WorkingDirectory $WorkDir -WindowStyle Hidden `
    -RedirectStandardOutput $outLog -RedirectStandardError $errLog -PassThru
  # Handle vormerken: ohne das liefert PS 5.1 nach dem Beenden kein ExitCode.
  $null = $proc.Handle
}
catch {
  Write-Output ("ERROR: Start fehlgeschlagen: {0}" -f $_.Exception.Message)
  exit 1
}

$exited = $proc.WaitForExit($TimeoutSec * 1000)

if (-not $exited) {
  # Nur der Baum des Ziel-PID wird gekillt, nie nach Prozessnamen gefiltert.
  taskkill.exe /PID $proc.Id /T /F 2>$null | Out-Null
  $null = $proc.WaitForExit(5000)
  Write-Output ("TIMEOUT after {0}s - process tree killed (pid {1})" -f $TimeoutSec, $proc.Id)
  Write-Output '--- stdout (tail)'; Write-Tail $outLog 40 4096
  Write-Output '--- stderr (tail)'; Write-Tail $errLog 40 4096
  Write-Output ("logs: {0} | {1}" -f $outLog, $errLog)
  exit 124
}

# Nachlauf ohne Argument: stellt sicher, dass die umgeleiteten Streams
# vollstaendig geflusht sind, bevor die Logdatei gelesen wird.
$proc.WaitForExit()

$code = $proc.ExitCode
$duration = -1
try { $duration = [Math]::Round(($proc.ExitTime - $proc.StartTime).TotalSeconds, 2) } catch { }
# InvariantCulture: die Zeitangabe ist maschinenlesbar (Punkt statt Komma).
$durationText = $duration.ToString('0.00', [Globalization.CultureInfo]::InvariantCulture)
Write-Output ("exit={0} time={1}s" -f $code, $durationText)
Write-Output '--- stdout (tail)'; Write-Tail $outLog 40 4096
if ((Test-Path $errLog) -and (Get-Item $errLog).Length -gt 0) {
  Write-Output '--- stderr (tail)'; Write-Tail $errLog 20 4096
}
Write-Output ("logs: {0} | {1}" -f $outLog, $errLog)
exit $code
