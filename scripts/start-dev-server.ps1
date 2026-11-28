# start-dev-server.ps1
# Duenner Alias auf dev-server.ps1 - der Dev-Server-Lebenszyklus laeuft
# ausschliesslich ueber scripts/dev-server.ps1.
#
# Warum: Die alte Fassung pollte 60 s die Log-Datei auf die URL und riet
# damit. Die URL ist deterministisch (astro.config.mjs base: '/ep_website/'),
# also kein Log-Poll, kein Regex, keine Wartezeit.

param(
  [int]$Port = 4321
)

& (Join-Path $PSScriptRoot 'dev-server.ps1') start -Port $Port
exit $LASTEXITCODE
