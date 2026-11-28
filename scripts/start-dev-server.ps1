# start-dev-server.ps1
# Startet den Astro-Dev-Server detached und kehrt SOFORT zurueck.
# Kein Polling, kein Warten auf URL/Log: Readiness separat pruefen.
#
# Warum: `npm run dev` laeuft dauerhaft. Ein synchroner Start oder ein
# Log-Poll blockiert die Agent-Session. cmd /c schreibt die Logs selbst;
# der Parent haelt keine Handles.

param(
  [string]$Worktree = (Get-Location).Path,
  [int]$Port = 4321
)

$logDir = Join-Path $env:TEMP "opencode"
if (-not (Test-Path $logDir)) { New-Item -ItemType Directory -Path $logDir -Force | Out-Null }
$name = [System.IO.Path]::GetFileName($Worktree)
$logFile = Join-Path $logDir "dev-server-$name.log"
$errFile = Join-Path $logDir "dev-server-$name-err.log"

Start-Process -FilePath "cmd.exe" `
  -ArgumentList "/c", "npm run dev -- --port $Port > `"$logFile`" 2> `"$errFile`"" `
  -WorkingDirectory $Worktree -WindowStyle Hidden

Write-Output "Dev-Server gestartet (detached) auf Port $Port."
Write-Output "URL: http://localhost:$Port/ep_website/"
Write-Output "Log: $logFile"
