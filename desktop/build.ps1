# 用 Windows 自带的 C# 编译器把 public 目录打成一个 exe，不用装任何东西
$ErrorActionPreference = 'Stop'; $root = Split-Path $PSScriptRoot; $pub = Join-Path $root 'public'; $out = Join-Path $pub 'download'
New-Item -ItemType Directory -Force $out | Out-Null
$res = Get-ChildItem $pub -Recurse -File | Where-Object { $_.FullName -notlike "$out*" -and $_.Name -ne 'sw.js' } | ForEach-Object { '/resource:"{0}",{1}' -f $_.FullName, $_.FullName.Substring($pub.Length + 1).Replace('\', '/') }
$rsp = [IO.Path]::GetTempFileName(); @('/nologo', '/target:winexe', '/optimize+', '/codepage:65001', '/r:System.Windows.Forms.dll', "/win32icon:`"$PSScriptRoot\icon.ico`"", "/out:`"$out\PunpunLighthouse.exe`"") + $res + "`"$PSScriptRoot\launcher.cs`"" | Set-Content -Encoding utf8 $rsp
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" "@$rsp"; $code = $LASTEXITCODE; Remove-Item $rsp; if ($code) { exit $code }
Get-Item "$out\PunpunLighthouse.exe" | Select-Object Name, Length
