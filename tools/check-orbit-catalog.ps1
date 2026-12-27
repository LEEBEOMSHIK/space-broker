param([Parameter(Mandatory=$true)][string]$EditorData)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$mono = Join-Path $EditorData 'MonoBleedingEdge'
$runtime = Join-Path $mono 'bin/mono.exe'
$compiler = Join-Path $mono 'lib/mono/4.5/mcs.exe'
$managed = Join-Path $EditorData 'Managed/UnityEngine'
$refs = @('UnityEngine.CoreModule','UnityEngine.JSONSerializeModule','Newtonsoft.Json') |
    ForEach-Object { '-r:' + (Join-Path $managed "$_.dll") }
$out = Join-Path ([IO.Path]::GetTempPath()) ("orbit-check-" + [Guid]::NewGuid().ToString('N') + '.exe')
$prior = $env:MONO_PATH
try {
    & $runtime $compiler -langversion:latest -r:Facades/netstandard.dll @refs "-out:$out" (Join-Path $root 'handoff/OrbitCatalog.cs') (Join-Path $PSScriptRoot 'CheckOrbitCatalog.cs')
    if ($LASTEXITCODE) { throw 'Catalog compilation failed' }
    $env:MONO_PATH = $managed
    & $runtime $out (Join-Path $root 'handoff/OrbitCatalog.json')
    if ($LASTEXITCODE) { throw 'Catalog validation failed' }
} finally {
    $env:MONO_PATH = $prior
    if (Test-Path -LiteralPath $out) { Remove-Item -LiteralPath $out }
}
