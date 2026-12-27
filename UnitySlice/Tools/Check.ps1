param([ValidatePattern("^[A-Za-z0-9_-]+$")][string]$Balance,[ValidateRange(1,10)][int]$Samples=1,[ValidateRange(1,90000)][int]$FirstSeed=100,[string]$EditorData="C:/Program Files/Unity/Hub/Editor/6000.4.6f1/Editor/Data",[ValidateSet("Instant","Delayed","Lapses")][string]$Response="Instant")
# PowerShell ValidateSet is case-insensitive. Pass canonical names to the C# driver.
$Response = @("Instant","Delayed","Lapses") -eq $Response | Select-Object -First 1
$ErrorActionPreference="Stop"
$mono = "$EditorData/MonoBleedingEdge"
$managed = "$EditorData/Managed/UnityEngine"
$previous=$env:MONO_PATH
$test=Join-Path ([IO.Path]::GetTempPath()) ("Slo-"+[guid]::NewGuid().ToString("N")+".exe")
Push-Location "$PSScriptRoot/.."
try {
    & node Tools/Parity.cjs --check
    if ($LASTEXITCODE) { throw "Web inventory changed" }
    $env:MONO_PATH=$managed
    $pilot=Get-Content -Encoding UTF8 'Assets/SliceCheck.cs' -Raw
    $body=$pilot.Substring($pilot.IndexOf("public Orders Pilot("))
    $body=$body.Substring(0,$body.IndexOf("#endif"))
    $body=$body.Replace("Application.Quit(g.paid?0:2);","")
    [void][System.IO.Directory]::CreateDirectory((Join-Path $PWD.Path 'Library'))
    $out="Library/OfflinePilot.cs"
    Set-Content -Encoding utf8 -LiteralPath $out -Value ("using OriginOrbit;using UnityEngine;class PilotDriver{public bool assault;void Snap(string s,Voyage v){}void Note(string s){}"+$body)
    & "$mono/bin/mono.exe" "$mono/lib/mono/4.5/mcs.exe" -langversion:latest -r:Facades/netstandard.dll "-r:$managed/UnityEngine.CoreModule.dll" "-r:$managed/UnityEngine.JSONSerializeModule.dll" "-r:$managed/Newtonsoft.Json.dll" "-out:$test" Assets/OrbitCatalog.cs Assets/Voyage.cs Assets/Logbook.cs Assets/Salvage.cs Assets/Passage.cs Assets/SpaceWar.cs Assets/FlightSystems.cs Tools/FleetBalance.cs Tools/ReactionPilot.cs Tools/CampaignTests.cs Assets/PanelPhysics.cs Tools/ClothAcceptance.cs Tools/Acceptance.cs $out
    if ($LASTEXITCODE) { throw "Test compilation failed" }
    if ($Balance) { & "$mono/bin/mono.exe" $test $Balance $Samples $FirstSeed $Response } else { & "$mono/bin/mono.exe" $test }
    if ($LASTEXITCODE) { throw "Voyage failed" }
} finally {Pop-Location; $env:MONO_PATH=$previous; if(Test-Path -LiteralPath $test){Remove-Item -LiteralPath $test}}
