# test-bounded.ps1
# Selbsttest der gehaerteten Shell-Aufrufe. Exit 0 nur wenn alle vier
# Assertions gruen sind; je Fall eine Zeile Ausgabe.
#
# Aufruf:
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/test-bounded.ps1
#
# Testet:
#   1. schnelles Kommando      -> Exit 0, Dauer < 2 s
#   2. Exit-Code-Weitergabe     -> Exit 7
#   3. haengendes Kommando     -> Exit 124, Timeout gemeldet, PID tot
#   4. Dev-Server restart x3    -> je <= TimeoutSec + 12 s, danach running + HTTP 200

param(
  [int]$Port = 4399,
  [int]$TimeoutSec = 20
)

$ErrorActionPreference = 'Continue'

$root = Split-Path $PSScriptRoot -Parent
$runner = Join-Path $PSScriptRoot 'run-bounded.ps1'
$devServer = Join-Path $PSScriptRoot 'dev-server.ps1'
$failures = 0

function Invoke-Runner([int]$Seconds, [string]$CmdLine) {
  $sw = [Diagnostics.Stopwatch]::StartNew()
  $output = & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $runner -TimeoutSec $Seconds -CommandLine $CmdLine 2>&1 | Out-String
  $code = $LASTEXITCODE
  $sw.Stop()
  return [pscustomobject]@{ ExitCode = $code; Seconds = [Math]::Round($sw.Elapsed.TotalSeconds, 2); Output = $output }
}

function Assert-True([bool]$Condition, [string]$Message) {
  if ($Condition) { return $true }
  Write-Host ("FAIL: {0}" -f $Message)
  return $false
}

Write-Host '--- Fall 1: schnelles Kommando (Exit 0, < 2 s) ---'
$r1 = Invoke-Runner 5 'cmd /c exit 0'
# Der Runner misst die Kommando-Laufzeit selbst ("time=...s"). Die aeussere
# Stopwatch enthielte den Start des nested powershell.exe (~0,4-0,8 s) und
# wuerde den Runner statt des Kommandos messen.
$runnerTime = [regex]::Match($r1.Output, 'time=([0-9]+[.,]?[0-9]*)s')
$selfSeconds = -1
if ($runnerTime.Success) {
  $normalized = $runnerTime.Groups[1].Value.Replace(',', '.')
  $selfSeconds = [double]::Parse($normalized, [Globalization.CultureInfo]::InvariantCulture)
}
$ok1 = (Assert-True ($r1.ExitCode -eq 0) ("Exit-Code war {0}, erwartet 0" -f $r1.ExitCode))
$ok2 = (Assert-True ($selfSeconds -ge 0 -and $selfSeconds -lt 2) ("Kommando-Laufzeit war {0}s, erwartet < 2 s" -f $selfSeconds))
if ($ok1 -and $ok2) { Write-Host ("PASS 1: exit=0 kommando={0}s gesamt={1}s" -f $selfSeconds, $r1.Seconds) } else { $failures++ }

Write-Host '--- Fall 2: Exit-Code-Weitergabe (Exit 7) ---'
$r2 = Invoke-Runner 5 'cmd /c exit 7'
if (Assert-True ($r2.ExitCode -eq 7) ("Exit-Code war {0}, erwartet 7" -f $r2.ExitCode)) {
  Write-Host ("PASS 2: exit=7 dauer={0}s" -f $r2.Seconds)
}
else { $failures++ }

Write-Host '--- Fall 3: haengendes Kommando (Exit 124, PID weg) ---'
# Bewusst ohne > & | - cmd wuerde diese Zeichen als redirection/pipeline lesen.
$r3 = Invoke-Runner 3 'node -e "setInterval(function(){},1000)"'
$timeoutReported = $r3.Output -match 'TIMEOUT'
$pidMatch = [regex]::Match($r3.Output, 'pid\s+(\d+)')
$pidAlive = $false
if ($pidMatch.Success) {
  $hungPid = [int]$pidMatch.Groups[1].Value
  $pidAlive = [bool](Get-Process -Id $hungPid -ErrorAction SilentlyContinue)
}
# Grandchild: der node-Prozess im cmd-Baum muss ebenfalls weg sein.
$grandChildren = @(Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -and $_.CommandLine -match 'setInterval' })
$ok3a = (Assert-True ($r3.ExitCode -eq 124) ("Exit-Code war {0}, erwartet 124" -f $r3.ExitCode))
$ok3b = (Assert-True ($r3.Seconds -le 6) ("Dauer war {0}s, erwartet <= 6 s" -f $r3.Seconds))
$ok3c = (Assert-True $timeoutReported 'Ausgabe enthaelt kein TIMEOUT')
# Nicht vakuum: eine PID muss gemeldet worden sein UND weg sein.
$ok3d = (Assert-True $pidMatch.Success 'Es wurde keine PID gemeldet - Pruefung waere vakuum')
$ok3e = (Assert-True (-not $pidAlive) 'Kind-Prozess lebt nach dem Timeout noch')
$ok3f = (Assert-True ($grandChildren.Count -eq 0) ('Kind-Prozess lebt noch: {0} node-Prozess(e)' -f $grandChildren.Count))
if ($ok3a -and $ok3b -and $ok3c -and $ok3d -and $ok3e -and $ok3f) {
  Write-Host ("PASS 3: exit=124 dauer={0}s pid_tot kein_grandchild" -f $r3.Seconds)
}
else { $failures++ }

Write-Host ("--- Fall 4: Dev-Server restart x3 auf Port {0} ---" -f $Port)
$maxRestart = $TimeoutSec + 12
$restartOk = $true
for ($i = 1; $i -le 3; $i++) {
  $sw = [Diagnostics.Stopwatch]::StartNew()
  $out = & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $devServer restart -Port $Port 2>&1 | Out-String
  $sw.Stop()
  $secs = [Math]::Round($sw.Elapsed.TotalSeconds, 2)
  if ($secs -gt $maxRestart) {
    Write-Host ("FAIL: restart {0} dauerte {1}s, erlaubt {2}s" -f $i, $secs, $maxRestart)
    $restartOk = $false
  }
  else {
    Write-Host ("  restart {0}: {1}s" -f $i, $secs)
  }
}
$statusOut = & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $devServer status -Port $Port 2>&1 | Out-String
$running = $statusOut -match 'running'
$httpOk = $false
try {
  $response = Invoke-WebRequest -Uri ("http://localhost:{0}/ep_website/" -f $Port) -UseBasicParsing -TimeoutSec 10
  $httpOk = ($response.StatusCode -eq 200)
}
catch { $httpOk = $false }

# Test-Artefakt aufraeumen: der Test-Server wird nicht stehen gelassen.
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $devServer stop -Port $Port 2>&1 | Out-Null

$ok4a = (Assert-True $restartOk 'Mindestens ein restart war zu langsam')
$ok4b = (Assert-True $running 'status meldet keinen laufenden Server')
$ok4c = (Assert-True $httpOk 'HTTP-Request auf /ep_website/ lieferte kein 200')
if ($ok4a -and $ok4b -and $ok4c) {
  Write-Host ("PASS 4: restart x3 ok, status=running, HTTP 200 auf Port {0}" -f $Port)
}
else { $failures++ }

Write-Host '--- Fall 5: Gegenprobe Vordergrund-Dev-Server im Runner (Exit 124) ---'
# ASTRO_DEV_BACKGROUND=1 erzwingt Astros Vordergrund-Modus - ohne diese
# Variable legt Astro den Server in Agent-Umgebungen selbst in den
# Hintergrund und der Aufruf kehrt sofort zurueck (PROBE-FINDINGS.md H1b).
$env:ASTRO_DEV_BACKGROUND = '1'
try {
  $r5 = Invoke-Runner 5 ('npm run dev -- --port {0} --ignore-lock' -f $Port)
}
finally {
  Remove-Item Env:\ASTRO_DEV_BACKGROUND -ErrorAction SilentlyContinue
}
# Der gekillte Baum braucht kurz zum Abbauen, sonst flaket der Waisen-Check.
Start-Sleep -Milliseconds 750
$orphans = @(Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -and $_.CommandLine -match ('--port\s+' + $Port + '(\s|$)') })
$ok5a = (Assert-True ($r5.ExitCode -eq 124) ("Exit-Code war {0}, erwartet 124" -f $r5.ExitCode))
$ok5b = (Assert-True ($r5.Seconds -le 10) ("Dauer war {0}s, erwartet <= 10 s" -f $r5.Seconds))
$ok5c = (Assert-True ($orphans.Count -eq 0) ('Verwaister Dev-Server: {0} Prozess(e)' -f $orphans.Count))
if ($ok5a -and $ok5b -and $ok5c) {
  Write-Host ("PASS 5: exit=124 dauer={0}s kein_verwaister_server" -f $r5.Seconds)
}
else { $failures++ }

if ($failures -gt 0) {
  Write-Host ("SELBSTTEST FEHLGESCHLAGEN: {0} Fall(e) fehlgeschlagen" -f $failures)
  exit 1
}
Write-Host 'SELBSTTEST OK (5/5)'
exit 0
